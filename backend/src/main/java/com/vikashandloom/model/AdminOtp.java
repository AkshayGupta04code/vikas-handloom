package com.vikashandloom.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/** One admin password-reset attempt. The code and reset token are stored only as hashes. */
@Entity
@Table(name = "admin_otps", indexes = {@Index(columnList = "userId"), @Index(columnList = "resetTokenHash")})
@Getter @Setter @NoArgsConstructor
public class AdminOtp {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false)
    private Long userId;
    @Column(nullable = false, length = 100)
    private String codeHash;
    @Column(length = 64)
    private String resetTokenHash;
    @Column(nullable = false)
    private Instant createdAt;
    @Column(nullable = false)
    private Instant expiresAt;
    private int attempts;
    private boolean verified;
    private boolean used;
}
