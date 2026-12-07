package com.thworld.auth_service.service.mail;

public interface MailService {
    void sendMailWithHtmlTemplate(String recipient, String subject, String plainText, String htmlBody);
    void sendMailWithHtmlTemplate(String recipient, String subject, String body);
}
