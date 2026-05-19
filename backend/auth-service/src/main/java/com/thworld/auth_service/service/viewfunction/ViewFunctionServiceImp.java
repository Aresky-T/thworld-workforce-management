package com.thworld.auth_service.service.viewfunction;

import com.thworld.auth_service.dto.viewfunction.*;
import com.thworld.auth_service.entity.ViewFunction;
import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.auth_service.repository.ViewFunctionRepository;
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
public class ViewFunctionServiceImp implements ViewFunctionService {

    private final ViewFunctionRepository viewFunctionRepository;

    @Override
    public Page<ViewFunctionResponse> getAll(Pageable pageable, ViewFunctionFilter filter) {
        log.info("Getting wf functions with pagination: page={}, size={}", pageable.getPageNumber(), pageable.getPageSize());
        Specification<ViewFunction> spec = buildSpecification(filter);
        Page<ViewFunction> pageResult = viewFunctionRepository.findAll(spec, pageable);
        return pageResult.map(ViewFunctionResponse::toDTO);
    }

    private Specification<ViewFunction> buildSpecification(ViewFunctionFilter filter) {
        return (root, query, criteriaBuilder) -> {
            if (filter == null) {
                return criteriaBuilder.conjunction();
            }

            List<jakarta.persistence.criteria.Predicate> predicates = new ArrayList<>();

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

            if (StringUtils.hasText(filter.getStatus())) {
                predicates.add(criteriaBuilder.equal(
                        root.get("status"),
                        filter.getStatus()
                ));
            }

            return criteriaBuilder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }

    @Override
    public ViewFunctionDetails getById(UUID id) {
        log.info("Getting wf function by id: {}", id);
        ViewFunction viewFunction = viewFunctionRepository.findById(id)
                .orElseThrow(() -> new AuthException("ViewFunction not found with id: " + id));
        return ViewFunctionDetails.toDTO(viewFunction);
    }

    @Override
    public ViewFunctionDetails create(ViewFunctionCreateForm form) {
        log.info("Creating wf function with code: {}", form.getCode());
        ViewFunction viewFunction = ViewFunctionCreateForm.toEntity(form);
        ViewFunction saved = viewFunctionRepository.save(viewFunction);
        return ViewFunctionDetails.toDTO(saved);
    }

    @Override
    public ViewFunctionDetails update(UUID id, ViewFunctionUpdateForm form) {
        log.info("Updating wf function with id: {}", id);
        ViewFunction viewFunction = viewFunctionRepository.findById(id)
                .orElseThrow(() -> new AuthException("ViewFunction not found with id: " + id));

        if (form.getName() != null) {
            viewFunction.setName(form.getName());
        }
        if (form.getDetailUrl() != null) {
            viewFunction.setDetailUrl(form.getDetailUrl());
        }
        if (form.getStatus() != null) {
            viewFunction.setStatus(ActiveStatus.fromId(form.getStatus()));
        }
        if (form.getDescription() != null) {
            viewFunction.setDescription(form.getDescription());
        }

        ViewFunction saved = viewFunctionRepository.save(viewFunction);
        return ViewFunctionDetails.toDTO(saved);
    }

    @Override
    public void delete(UUID id) {
        log.info("Deleting wf function with id: {}", id);
        if (!viewFunctionRepository.existsById(id)) {
            throw new AuthException("ViewFunction not found with id: " + id);
        }
        viewFunctionRepository.deleteById(id);
    }
}
