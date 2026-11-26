package com.vikashandloom.service;

import com.vikashandloom.config.AppProps;
import com.vikashandloom.model.AdminOtp;
import com.vikashandloom.model.AppUser;
import com.vikashandloom.model.Role;
import com.vikashandloom.repo.OtpRepo;
import com.vikashandloom.repo.SessionRepo;
import com.vikashandloom.repo.UserRepo;
import com.vikashandloom.security.LoginLimiter;
import com.vikashandloom.web.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;

/** Admin password reset by a 6-digit code emailed to ADMIN_EMAIL. */
@Service
public class PasswordResetService {
    private static final Logger log = LoggerFactory.getLogger(PasswordResetService.class);
    public static final int OTP_MINUTES = 10;
    private static final int MAX_ATTEMPTS = 5;
    private static final int MAX_CODES_PER_HOUR = 5;
    private static final long RESEND_WAIT_SECONDS = 60;
    public static final String SENT_MESSAGE =
            "If this email belongs to the admin, a 6-digit code has been sent. It expires in " + OTP_MINUTES + " minutes.";

    private final SecureRandom random = new SecureRandom();
    private final UserRepo users;
    private final OtpRepo otps;
    private final SessionRepo sessions;
    private final PasswordEncoder encoder;
    private final MailService mail;
    private final AppProps props;
    private final LoginLimiter limiter;

    public PasswordResetService(UserRepo users, OtpRepo otps, SessionRepo sessions, PasswordEncoder encoder,
                                MailService mail, AppProps props, LoginLimiter limiter) {
        this.users = users; this.otps = otps; this.sessions = sessions; this.encoder = encoder;
        this.mail = mail; this.props = props; this.limiter = limiter;
    }

    @Transactional
    public void requestCode(String email, String ip) {
        if (!mail.configured() || props.adminEmail() == null || props.adminEmail().isBlank())
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Password reset by email is not set up on the server yet.");
        String key = "otp-request|" + ip;
        if (limiter.blocked(key)) throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Too many requests. Try again in 15 minutes.");
        limiter.failure(key);

        AppUser admin = adminFor(email);
        if (admin == null) return;
        Instant now = Instant.now();
        if (otps.countByUserIdAndCreatedAtAfter(admin.getId(), now.minus(1, ChronoUnit.HOURS)) >= MAX_CODES_PER_HOUR) return;
        Optional<AdminOtp> last = otps.findFirstByUserIdAndUsedFalseOrderByCreatedAtDesc(admin.getId());
        if (last.isPresent() && last.get().getCreatedAt().isAfter(now.minusSeconds(RESEND_WAIT_SECONDS))) return;

        otps.invalidateAll(admin.getId());
        String code = String.format("%06d", random.nextInt(1_000_000));
        AdminOtp o = new AdminOtp();
        o.setUserId(admin.getId());
        o.setCodeHash(encoder.encode(code));
        o.setCreatedAt(now);
        o.setExpiresAt(now.plus(OTP_MINUTES, ChronoUnit.MINUTES));
        otps.save(o);
        try {
            mail.send(props.adminEmail().trim(), "VIKAS HANDLOOM admin password reset code",
                    "Your one-time code is: " + code + "\n\n"
                    + "It expires in " + OTP_MINUTES + " minutes and works only once.\n"
                    + "If you did not ask to reset the admin password, ignore this email. Your password has not changed.");
            log.info("Admin password reset code sent.");
        } catch (Exception e) {
            log.error("Could not send admin password reset email: {}", e.getMessage());
        }
    }

    @Transactional(noRollbackFor = ApiException.class)
    public String verifyCode(String email, String code, String ip) {
        String key = "otp-verify|" + ip;
        if (limiter.blocked(key)) throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Too many wrong codes. Try again in 15 minutes.");
        Instant now = Instant.now();
        AppUser admin = adminFor(email);
        AdminOtp o = admin == null ? null : otps.findFirstByUserIdAndUsedFalseOrderByCreatedAtDesc(admin.getId()).orElse(null);
        if (o == null || o.isVerified() || !now.isBefore(o.getExpiresAt()) || o.getAttempts() >= MAX_ATTEMPTS) {
            limiter.failure(key);
            throw new ApiException(HttpStatus.BAD_REQUEST, "This code is invalid or has expired. Please request a new one.");
        }
        if (!encoder.matches(code, o.getCodeHash())) {
            o.setAttempts(o.getAttempts() + 1);
            int left = MAX_ATTEMPTS - o.getAttempts();
            if (left <= 0) o.setUsed(true);
            otps.save(o);
            limiter.failure(key);
            throw new ApiException(HttpStatus.BAD_REQUEST, left > 0
                    ? "Incorrect code. " + left + (left == 1 ? " try" : " tries") + " left."
                    : "Too many wrong tries. Please request a new code.");
        }
        byte[] raw = new byte[32];
        random.nextBytes(raw);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        o.setVerified(true);
        o.setResetTokenHash(sha256(token));
        o.setExpiresAt(now.plus(OTP_MINUTES, ChronoUnit.MINUTES));
        otps.save(o);
        limiter.success(key);
        return token;
    }

    @Transactional
    public void resetPassword(String resetToken, String newPassword) {
        checkStrength(newPassword);
        Instant now = Instant.now();
        AdminOtp o = otps.findByResetTokenHash(sha256(resetToken))
                .filter(x -> x.isVerified() && !x.isUsed() && now.isBefore(x.getExpiresAt()))
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "This reset session has expired. Please start again."));
        AppUser admin = users.findById(o.getUserId()).filter(u -> u.getRole() == Role.ADMIN)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "This reset session has expired. Please start again."));
        admin.setPasswordHash(encoder.encode(newPassword));
        admin.setPasswordChangedAt(now);
        users.save(admin);
        o.setUsed(true);
        otps.save(o);
        otps.invalidateAll(admin.getId());
        sessions.revokeAllForUser(admin.getId());
        log.info("Admin password changed by email code.");
    }

    @Scheduled(fixedDelay = 3_600_000)
    @Transactional
    public void purgeOldCodes() {
        otps.deleteExpiredBefore(Instant.now().minus(1, ChronoUnit.DAYS));
    }

    private AppUser adminFor(String email) {
        String configured = props.adminEmail();
        if (configured == null || configured.isBlank() || email == null || !configured.trim().equalsIgnoreCase(email.trim())) return null;
        return users.findByUsername(props.adminUsername()).filter(u -> u.getRole() == Role.ADMIN && u.isEnabled()).orElse(null);
    }

    private static void checkStrength(String pw) {
        if (pw == null || pw.length() < 10 || pw.length() > 128 || !pw.matches(".*[A-Za-z].*") || !pw.matches(".*\\d.*"))
            throw new ApiException(HttpStatus.BAD_REQUEST, "Password must be 10 to 128 characters and contain at least one letter and one number.");
    }

    private static String sha256(String s) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
