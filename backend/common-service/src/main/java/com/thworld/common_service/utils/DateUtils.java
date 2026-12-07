package com.thworld.common_service.utils;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Date;

public class DateUtils {
    public static final DateTimeFormatter INSTANT_FORMATTER = DateTimeFormatter.ISO_INSTANT;
    public static final DateTimeFormatter LOCAL_DATE_FORMATTER = DateTimeFormatter.ISO_LOCAL_DATE;
    public static final DateTimeFormatter DDMMYYYY_FORMATTER = DateTimeFormatter.ofPattern("dd-MM-yyyy");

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

    public static String formatDate(LocalDate date, DateTimeFormatter formatter){
        return date == null ? null : formatter.format(date);
    }

    public static String format(ZonedDateTime date, DateTimeFormatter formatter){
        return date == null ? null : formatter.format(date);
    }

    public static String formatDDMMYYYY(LocalDate date) {
        return date == null ? null : formatDate(date, DDMMYYYY_FORMATTER);
    }

    public static LocalDate toLocalDate(Date date){
        return date == null ? null : date.toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
    }
}
