package com.vikashandloom.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vikashandloom.config.AppProps;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;

/**
 * Sends email through Resend's HTTPS API when RESEND_API_KEY is set (works on hosts that block SMTP,
 * such as Render's free plan), otherwise through SMTP (MAIL_HOST etc.).
 */
@Service
public class MailService {
    private final AppProps props;
    private final ObjectProvider<JavaMailSender> smtp;
    private final ObjectMapper json;
    private final String smtpHost;
    private final String smtpUser;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();

    public MailService(AppProps props, ObjectProvider<JavaMailSender> smtp, ObjectMapper json,
                       @Value("${spring.mail.host:}") String smtpHost, @Value("${spring.mail.username:}") String smtpUser) {
        this.props = props; this.smtp = smtp; this.json = json; this.smtpHost = smtpHost; this.smtpUser = smtpUser;
    }

    private boolean useResend() { return notBlank(props.resendApiKey()); }

    private String from() {
        if (notBlank(props.mailFrom())) return props.mailFrom().trim();
        return useResend() ? null : (notBlank(smtpUser) ? smtpUser.trim() : null);
    }

    public boolean configured() {
        if (from() == null) return false;
        return useResend() || (notBlank(smtpHost) && smtp.getIfAvailable() != null);
    }

    public void send(String to, String subject, String text) throws Exception {
        if (useResend()) {
            String body = json.writeValueAsString(Map.of("from", from(), "to", List.of(to), "subject", subject, "text", text));
            HttpRequest req = HttpRequest.newBuilder(URI.create("https://api.resend.com/emails"))
                    .timeout(Duration.ofSeconds(15))
                    .header("Authorization", "Bearer " + props.resendApiKey().trim())
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body)).build();
            HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() / 100 != 2) throw new IllegalStateException("Resend returned " + res.statusCode() + ": " + res.body());
            return;
        }
        SimpleMailMessage m = new SimpleMailMessage();
        m.setFrom(from());
        m.setTo(to);
        m.setSubject(subject);
        m.setText(text);
        smtp.getObject().send(m);
    }

    private static boolean notBlank(String s) { return s != null && !s.isBlank(); }
}
