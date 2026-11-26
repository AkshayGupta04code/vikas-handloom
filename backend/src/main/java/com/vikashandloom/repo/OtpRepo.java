package com.vikashandloom.repo;

import com.vikashandloom.model.AdminOtp;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.Optional;

public interface OtpRepo extends JpaRepository<AdminOtp, Long> {
    Optional<AdminOtp> findFirstByUserIdAndUsedFalseOrderByCreatedAtDesc(Long userId);
    Optional<AdminOtp> findByResetTokenHash(String resetTokenHash);
    long countByUserIdAndCreatedAtAfter(Long userId, Instant after);

    @Modifying @Query("update AdminOtp o set o.used = true where o.userId = :userId and o.used = false")
    int invalidateAll(Long userId);

    @Modifying @Query("delete from AdminOtp o where o.expiresAt < :cutoff")
    int deleteExpiredBefore(Instant cutoff);
}
