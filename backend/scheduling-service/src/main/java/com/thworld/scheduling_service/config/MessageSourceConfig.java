package com.thworld.scheduling_service.config;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.context.MessageSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.support.ReloadableResourceBundleMessageSource;
import org.springframework.util.StringUtils;
import org.springframework.web.servlet.LocaleResolver;
import org.springframework.web.servlet.i18n.AcceptHeaderLocaleResolver;

import java.util.List;
import java.util.Locale;

@Configuration
public class MessageSourceConfig {
    private static final Locale LOCALE_VI_VN = Locale.of("vi", "VN");
    private static final Locale LOCALE_VI_LANG = Locale.of("vi");
    private static final List<Locale> LOCALES = List.of(LOCALE_VI_LANG, LOCALE_VI_VN, Locale.ENGLISH);
    private static final String UTF_8 = "UTF-8";

    @Bean
    public MessageSource messageSource() {
        ReloadableResourceBundleMessageSource messageSource =
                new ReloadableResourceBundleMessageSource();
        messageSource.setBasename("classpath:messages");
        messageSource.setDefaultEncoding(UTF_8);
        messageSource.setDefaultLocale(LOCALE_VI_VN);
        messageSource.setCacheSeconds(3600);
        return messageSource;
    }

    @Bean
    public LocaleResolver localeResolver() {
        AcceptHeaderLocaleResolver resolver = new AcceptHeaderLocaleResolver() {
            @Override
            public Locale resolveLocale(HttpServletRequest request) {
                String headerLang = request.getHeader("Accept-Language");
                if (!StringUtils.hasText(headerLang)) {
                    return LOCALE_VI_VN;
                }
                try {
                    List<Locale.LanguageRange> languageRanges = Locale.LanguageRange.parse(headerLang);
                    Locale matched = Locale.lookup(languageRanges, LOCALES);
                    return matched != null ? matched : LOCALE_VI_VN;
                } catch (IllegalArgumentException e) {
                    return LOCALE_VI_VN;
                }
            }
        };
        resolver.setSupportedLocales(LOCALES);
        resolver.setDefaultLocale(LOCALE_VI_VN);
        return resolver;
    }
}

