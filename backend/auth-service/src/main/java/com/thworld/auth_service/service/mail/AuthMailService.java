package com.thworld.auth_service.service.mail;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthMailService {

    private final MailService mailService;
    private final TemplateEngine templateEngine;

    @Value("${thworld.front-end.redirect-url}")
    private String frontendUrl;

    @org.springframework.scheduling.annotation.Async("mailTaskExecutor")
    public void sendOnboardEmail(String to, String fullName, String username, String password) {
        try {
            Context context = new Context();
            context.setVariable("fullName", fullName);
            context.setVariable("usname", username);
            context.setVariable("uspass", password);
            context.setVariable("loginUrl", frontendUrl + "/login");

            String htmlContent = templateEngine.process("welcome-onboard-template", context);
            mailService.sendMailWithHtmlTemplate(to, "TH World - Thông tin tài khoản làm việc của bạn", htmlContent);
            log.info("Sent welcome onboard email to {} for username {}", to, username);
        } catch (Exception e) {
            log.error("Failed to send welcome onboard email to {}", to, e);
        }
    }

    @org.springframework.scheduling.annotation.Async("mailTaskExecutor")
    public void sendAccountInfoEmail(String to, String fullName, String username) {
        try {
            Context context = new Context();
            context.setVariable("fullName", fullName);
            context.setVariable("username", username);
            context.setVariable("email", to);
            context.setVariable("loginUrl", frontendUrl + "/login");

            String htmlContent = templateEngine.process("account-info-template", context);
            mailService.sendMailWithHtmlTemplate(to, "TH World - Thông tin tài khoản hệ thống", htmlContent);
            log.info("Sent account info email to {} for username {}", to, username);
        } catch (Exception e) {
            log.error("Failed to send account info email to {}", to, e);
        }
    }

    @org.springframework.scheduling.annotation.Async("mailTaskExecutor")
    public void sendForgotPasswordEmail(String to, String fullName, String resetLink) {
        try {
            Context context = new Context();
            context.setVariable("fullName", fullName);
            context.setVariable("resetLink", resetLink);

            String htmlContent = templateEngine.process("forgot-password-template", context);
            mailService.sendMailWithHtmlTemplate(to, "TH World - Yêu cầu đặt lại mật khẩu", htmlContent);
            log.info("Sent forgot password email to {}", to);
        } catch (Exception e) {
            log.error("Failed to send forgot password email to {}", to, e);
        }
    }
}
