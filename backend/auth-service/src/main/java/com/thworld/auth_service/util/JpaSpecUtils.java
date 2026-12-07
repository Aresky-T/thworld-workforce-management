package com.thworld.auth_service.util;

import jakarta.persistence.criteria.*;
import lombok.AccessLevel;
import lombok.NoArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;

@NoArgsConstructor(access = AccessLevel.PRIVATE)
public class JpaSpecUtils {
    public static final char ESCAPE_CHAR = '\\';

    /**
     * Escape các ký tự wildcard (%, _, \) và bọc %...% phục vụ tìm kiếm LIKE an toàn.
     */
    public static String toContainsLikePattern(String rawInput) {
        if (rawInput == null) {
            return "%";
        }
        String escaped = rawInput
                .trim().toLowerCase()
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
        return "%" + escaped + "%";
    }

    /**
     * Tạo Predicate LIKE không phân biệt hoa thường và có escape character '\'.
     */
    public static Predicate containsIgnoreCase(
            CriteriaBuilder cb,
            Expression<String> path,
            String rawInput
    ) {
        return cb.like(cb.lower(path), toContainsLikePattern(rawInput), ESCAPE_CHAR);
    }

    /**
     * Thêm predicate vào {@code where} chỉ khi {@code value} có text ({@link StringUtils#hasText(String)}).
     */
    public static void addIfHasText(
            List<Predicate> where, String value, Function<String, Predicate> predicateFactory
    ) {
        if (StringUtils.hasText(value)) {
            where.add(predicateFactory.apply(value));
        }
    }

    /**
     * Thêm predicate vào {@code where} chỉ khi {@code value} khác null ({@link Objects#nonNull(Object)}).
     */
    public static <V> void addIfNonNull(
            List<Predicate> where, V value, Function<V, Predicate> predicateFactory
    ) {
        if (Objects.nonNull(value)) {
            where.add(predicateFactory.apply(value));
        }
    }

    /**
     * Chỉ giữ lại các trường Sort nằm trong danh sách allowedFields, giới hạn max pageSize.
     */
    public static Pageable sanitizePageable(
            Pageable pageable,
            Set<String> allowedSortFields,
            Sort defaultSort,
            int maxPageSize
    ) {
        if (pageable == null || pageable.isUnpaged()) {
            return pageable;
        }

        int safeSize = Math.clamp(pageable.getPageSize(), 1, Math.max(maxPageSize, 1));
        int safePage = Math.max(pageable.getPageNumber(), 0);

        List<Sort.Order> safeOrders = pageable.getSort().stream()
                .filter(order -> allowedSortFields != null && allowedSortFields.contains(order.getProperty()))
                .toList();

        Sort fallbackSort = defaultSort != null ? defaultSort : Sort.unsorted();
        Sort safeSort = safeOrders.isEmpty() ? fallbackSort : Sort.by(safeOrders);
        return PageRequest.of(safePage, safeSize, safeSort);
    }

    @FunctionalInterface
    public interface PredicateCollector<T> {
        void collect(Root<T> root, CriteriaQuery<?> query, CriteriaBuilder cb, List<Predicate> where);
    }

    @FunctionalInterface
    public interface FilterPredicateCollector<T, F> {
        void collect(Root<T> root, CriteriaQuery<?> query, CriteriaBuilder cb, F filter, List<Predicate> where);
    }

    @SuppressWarnings("unused")
    public static <T> Specification<T> buildSpecification(PredicateCollector<T> collector) {
        return (root, query, criteriaBuilder) -> {
            List<jakarta.persistence.criteria.Predicate> predicates = new ArrayList<>();
            collector.collect(root, query, criteriaBuilder, predicates);
            return criteriaBuilder.and(predicates.toArray(jakarta.persistence.criteria.Predicate[]::new));
        };
    }

    @SuppressWarnings("unused")
    public static <T, F> Specification<T> buildSpecification(F filter, FilterPredicateCollector<T, F> collector) {
        return (root, query, criteriaBuilder) -> {
            if (filter == null) {
                return criteriaBuilder.conjunction();
            }
            List<jakarta.persistence.criteria.Predicate> predicates = new ArrayList<>();
            collector.collect(root, query, criteriaBuilder, filter, predicates);
            return criteriaBuilder.and(predicates.toArray(jakarta.persistence.criteria.Predicate[]::new));
        };
    }
}
