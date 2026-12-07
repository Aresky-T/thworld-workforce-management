package com.thworld.scheduling_service.utils;

import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.Date;
import java.util.Objects;

public class DateUtils {
    public static final DateTimeFormatter INSTANT_FORMATTER = DateTimeFormatter.ISO_INSTANT;
    public static final DateTimeFormatter LOCAL_DATE_FORMATTER = DateTimeFormatter.ISO_LOCAL_DATE;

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

    public static LocalDate toLocalDate(Date date){
        return date == null ? null : date.toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
    }

    public static boolean isOverlap(
            LocalDate aStart, LocalDate aEnd,
            LocalDate bStart, LocalDate bEnd
    ) {
        // Fail-fast: không check nếu input không hợp lệ
        Objects.requireNonNull(aStart, "aStart must not be null");
        Objects.requireNonNull(aEnd,   "aEnd must not be null");
        Objects.requireNonNull(bStart, "bStart must not be null");
        Objects.requireNonNull(bEnd,   "bEnd must not be null");

        return aStart.isBefore(bEnd) && bStart.isBefore(aEnd);
    }

    public static boolean isOverlap(
            LocalDateTime aStart, LocalDateTime aEnd,
            LocalDateTime bStart, LocalDateTime bEnd
    ) {
        // Fail-fast: không check nếu input không hợp lệ
        Objects.requireNonNull(aStart, "aStart must not be null");
        Objects.requireNonNull(aEnd,   "aEnd must not be null");
        Objects.requireNonNull(bStart, "bStart must not be null");
        Objects.requireNonNull(bEnd,   "bEnd must not be null");

        return aStart.isBefore(bEnd) && bStart.isBefore(aEnd);
    }

    public static boolean isOverlapWithNullable(
            LocalDate aStart, LocalDate aEnd,
            LocalDate bStart, LocalDate bEnd
    ) {
        return aStart != null && aEnd != null
                && bStart != null && bEnd != null
                && aStart.isBefore(bEnd) && bStart.isBefore(aEnd);
    }

    public static boolean isOverlapWithNullable(
            LocalTime aStart, LocalTime aEnd,
            LocalTime bStart, LocalTime bEnd
    ) {
        return aStart != null && aEnd != null
                && bStart != null && bEnd != null
                && aStart.isBefore(bEnd) && bStart.isBefore(aEnd);
    }

    public static boolean isInRange(LocalDate date, LocalDate start, LocalDate end) {
        Objects.requireNonNull(date,  "date must not be null");
        Objects.requireNonNull(start, "start must not be null");
        Objects.requireNonNull(end,   "end must not be null");

        return !date.isBefore(start) && !date.isAfter(end);
    }

    public static void validateDateWindow(LocalDate startDate, LocalDate endDate, long maxDays) {
        if (startDate == null || endDate == null) {
            throw new com.thworld.scheduling_service.exception.SchedulingException(
                    org.springframework.http.HttpStatus.BAD_REQUEST,
                    "INVALID_DATE_RANGE",
                    "Yêu cầu ngày bắt đầu và ngày kết thúc."
            );
        }
        if (endDate.isBefore(startDate)) {
            throw new com.thworld.scheduling_service.exception.SchedulingException(
                    org.springframework.http.HttpStatus.BAD_REQUEST,
                    "INVALID_DATE_RANGE",
                    "Ngày bắt đầu không được lớn hơn ngày kết thúc."
            );
        }
        long span = java.time.temporal.ChronoUnit.DAYS.between(startDate, endDate);
        if (span > maxDays) {
            throw new com.thworld.scheduling_service.exception.SchedulingException(
                    org.springframework.http.HttpStatus.BAD_REQUEST,
                    "DATE_RANGE_EXCEEDED",
                    "Khoảng thời gian truy vấn tối đa là %d ngày.".formatted(maxDays)
            );
        }
    }
}
