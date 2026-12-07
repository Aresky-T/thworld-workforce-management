package com.thworld.auth_service.service.mail;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.io.UnsupportedEncodingException;

@Slf4j
@Service
@RequiredArgsConstructor
public class MailServiceImp implements MailService {

    private final JavaMailSender javaMailSender;

    @Value("${spring.mail.username}")
    private String email;

    @Override
    public void sendMailWithHtmlTemplate(
            String recipient, String subject,
            String plainText, String htmlBody
    ) {
        try {
            MimeMessage message = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(
                    message, MimeMessageHelper.MULTIPART_MODE_MIXED_RELATED, "UTF-8");

            helper.setTo(recipient);
            helper.setFrom(email, "TH World");
            helper.setSubject(subject);
            helper.setText(plainText, htmlBody);
            // helper.setReplyTo("no-reply@thworld.com");

            javaMailSender.send(message);

        } catch (MessagingException | UnsupportedEncodingException ex) {
            log.error("Failed to send email to {}: {}", recipient, ex.getMessage(), ex);
            throw new RuntimeException("Mail sending failed", ex); // để caller biết mà handle
        }
    }

    @Override
    public void sendMailWithHtmlTemplate(String recipient, String subject, String body) {
        try {
            MimeMessage message = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(
                    message, MimeMessageHelper.MULTIPART_MODE_MIXED_RELATED, "UTF-8");
            helper.setTo(recipient);
            helper.setFrom(email, "TH World");
            helper.setSubject(subject);
            helper.setText(body, true);
            // helper.setReplyTo("no-reply@thworld.com");

            javaMailSender.send(message);
        } catch (MessagingException | UnsupportedEncodingException ex) {
            ex.printStackTrace(System.err);
            throw new RuntimeException("Mail sending failed", ex);
        }
    }
}
