package com.tangnurse.ai.qa.controller;

import com.tangnurse.ai.qa.error.GlobalExceptionHandler;
import com.tangnurse.ai.qa.security.CurrentUser;
import com.tangnurse.ai.qa.security.JwtService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 演示账号登录入口。
 * 生产环境应替换为 tb_app_user 表 + 注册 / 密码管理流程；此处仅保留 PasswordEncoder.matches 的标准校验路径。
 */
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    public record LoginRequest(@NotBlank String username, @NotBlank String password) {
    }

    public record LoginResponse(String token, long userId, String username, long expiresIn) {
    }

    public record MeResponse(long userId, String username) {
    }

    private final JwtService jwtService;
    private final CurrentUser currentUser;
    private final PasswordEncoder passwordEncoder;
    private final String demoUsername;
    private final String demoPasswordHash;

    public AuthController(JwtService jwtService,
                          CurrentUser currentUser,
                          PasswordEncoder passwordEncoder,
                          @Value("${tangnurse.security.demo.username}") String demoUsername,
                          @Value("${tangnurse.security.demo.password}") String demoPassword) {
        this.jwtService = jwtService;
        this.currentUser = currentUser;
        this.passwordEncoder = passwordEncoder;
        this.demoUsername = demoUsername;
        this.demoPasswordHash = passwordEncoder.encode(demoPassword);
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        if (!demoUsername.equals(request.username())
                || !passwordEncoder.matches(request.password(), demoPasswordHash)) {
            return ResponseEntity.status(401)
                    .body(new GlobalExceptionHandler.ApiError(401, "用户名或密码错误"));
        }
        long userId = 1001L;
        return ResponseEntity.ok(new LoginResponse(
                jwtService.issue(userId, request.username()), userId, request.username(), jwtService.ttlSeconds()));
    }

    @GetMapping("/me")
    public MeResponse me() {
        return new MeResponse(currentUser.userId(), currentUser.username());
    }
}
