package com.thworld.auth_service.util;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Date;

public class DateUtils {
    public static final DateTimeFormatter INSTANT_FORMATTER = DateTimeFormatter.ISO_INSTANT;
    public static final DateTimeFormatter LOCAL_DATE_FORMATTER = DateTimeFormatter.ISO_LOCAL_DATE;
    public static final DateTimeFormatter TIME_HH_MM_FORMATTER = DateTimeFormatter.ofPattern("HH:mm");
    public static final DateTimeFormatter TIME_HH_MM_SS_FORMATTER = DateTimeFormatter.ofPattern("HH:mm:ss");
    public static final String HH_MM_SS_DDMMYYY = "HH:MM:SS dd/MM/yyyy";
    public static final String HH_MM_DDMMYYY = "HH:mm dd/MM/yyyy";

    public static String formatDateTime(ZonedDateTime date){
        return date == null ? null : INSTANT_FORMATTER.format(date);
    }

    public static String formatDateTime(LocalDateTime date){
        return date == null ? null : INSTANT_FORMATTER.format(date.atZone(ZoneId.systemDefault()));
    }

    public static String formatDateTime(Date date){
        return date == null ? null : INSTANT_FORMATTER.format(date.toInstant());
    }

    public static String formatDate(Date date){
        return date == null ? null : LOCAL_DATE_FORMATTER.format(new java.sql.Date(date.getTime()).toLocalDate());
    }

    public static String formatDate(LocalDate date){
        return date == null ? null : date.format(LOCAL_DATE_FORMATTER);
    }

    public static String format(ZonedDateTime date, DateTimeFormatter formatter){
        return date == null ? null : formatter.format(date);
    }

    public static String format(LocalDateTime date, DateTimeFormatter formatter){
        return date == null ? null : formatter.format(date);
    }

    public static LocalDate toLocalDate(Date date){
        return date == null ? null : date.toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
    }

    public static LocalDateTime toLocalDateTime(Date date) {
        return date == null ? null : LocalDateTime.ofInstant(
                date.toInstant(),
                ZoneId.systemDefault()
        );
    }

    public static String formatTime(LocalDateTime datetime) {
        return datetime.format(TIME_HH_MM_FORMATTER);
    }
}
