package com.thworld.common_service.service.staticcategory;

import com.thworld.common_service.dto.request.staticcategory.StaticCategoryCreateForm;
import com.thworld.common_service.dto.request.staticcategory.StaticCategoryFilter;
import com.thworld.common_service.dto.request.staticcategory.StaticCategoryUpdateForm;
import com.thworld.common_service.dto.response.staticcategory.StaticCategoryDetails;
import com.thworld.common_service.dto.response.staticcategory.StaticCategoryResponse;
import com.thworld.common_service.entity.StaticCategory;
import com.thworld.common_service.exception.CommonException;
import com.thworld.common_service.repository.StaticCategoryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class StaticCategoryServiceImp implements StaticCategoryService {

    private final StaticCategoryRepository staticCategoryRepository;

    @Override
    public Page<StaticCategoryResponse> getAll(Pageable pageable, StaticCategoryFilter filter) {
        log.info("Getting static categories with pagination: page={}, size={}", pageable.getPageNumber(), pageable.getPageSize());
        Specification<StaticCategory> spec = buildSpecification(filter);
        Page<StaticCategory> pageResult = staticCategoryRepository.findAll(spec, pageable);
        return pageResult.map(StaticCategoryResponse::toDTO);
    }

    private Specification<StaticCategory> buildSpecification(StaticCategoryFilter filter) {
        return (root, query, criteriaBuilder) -> {
            if (filter == null) {
                return criteriaBuilder.conjunction();
            }

            List<jakarta.persistence.criteria.Predicate> predicates = new ArrayList<>();

            if (StringUtils.hasText(filter.getType())) {
                predicates.add(criteriaBuilder.equal(
                        root.get("type"),
                        filter.getType()
                ));
            }

            if (StringUtils.hasText(filter.getCode())) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("code")),
                        "%" + filter.getCode().toLowerCase() + "%"
                ));
            }

            if (StringUtils.hasText(filter.getName())) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("name")),
                        "%" + filter.getName().toLowerCase() + "%"
                ));
            }

            return criteriaBuilder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }

    @Override
    public StaticCategoryDetails getById(UUID id) {
        log.info("Getting static category by id: {}", id);
        StaticCategory staticCategory = staticCategoryRepository.findById(id)
                .orElseThrow(() -> new CommonException("StaticCategory not found with id: " + id));
        return StaticCategoryDetails.toDTO(staticCategory);
    }

    @Override
    public StaticCategoryResponse create(StaticCategoryCreateForm form) {
        log.info("Creating static category with code: {}", form.getCode());
        StaticCategory staticCategory = StaticCategoryCreateForm.toEntity(form);
        StaticCategory saved = staticCategoryRepository.save(staticCategory);
        return StaticCategoryResponse.toDTO(saved);
    }

    @Override
    public StaticCategoryResponse update(UUID id, StaticCategoryUpdateForm form) {
        log.info("Updating static category with id: {}", id);
        StaticCategory staticCategory = staticCategoryRepository.findById(id)
                .orElseThrow(() -> new CommonException("StaticCategory not found with id: " + id));

        if (form.getName() != null) {
            staticCategory.setName(form.getName());
        }
        if (form.getParentId() != null) {
            StaticCategory parent = staticCategoryRepository.findById(java.util.UUID.fromString(form.getParentId()))
                    .orElseThrow(() -> new CommonException("Parent StaticCategory not found with id: " + form.getParentId()));
            staticCategory.setParent(parent);
        }
        if (form.getDescription() != null) {
            staticCategory.setDescription(form.getDescription());
        }

        StaticCategory saved = staticCategoryRepository.save(staticCategory);
        return StaticCategoryResponse.toDTO(saved);
    }

    @Override
    public void delete(UUID id) {
        log.info("Deleting static category with id: {}", id);
        if (!staticCategoryRepository.existsById(id)) {
            throw new CommonException("StaticCategory not found with id: " + id);
        }
        staticCategoryRepository.deleteById(id);
    }
}
