package com.thworld.common_service.service.wffunction;

import com.thworld.common_service.dto.request.wffunction.WfFunctionCreateForm;
import com.thworld.common_service.dto.request.wffunction.WfFunctionFilter;
import com.thworld.common_service.dto.request.wffunction.WfFunctionUpdateForm;
import com.thworld.common_service.dto.response.wffunction.WfFunctionDetails;
import com.thworld.common_service.dto.response.wffunction.WfFunctionResponse;
import com.thworld.common_service.entity.WfFunction;
import com.thworld.common_service.exception.CommonException;
import com.thworld.common_service.repository.WfFunctionRepository;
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
public class WfFunctionServiceImp implements WfFunctionService {

    private final WfFunctionRepository wfFunctionRepository;

    @Override
    public Page<WfFunctionResponse> getAll(Pageable pageable, WfFunctionFilter filter) {
        log.info("Getting wf functions with pagination: page={}, size={}", pageable.getPageNumber(), pageable.getPageSize());
        Specification<WfFunction> spec = buildSpecification(filter);
        Page<WfFunction> pageResult = wfFunctionRepository.findAll(spec, pageable);
        return pageResult.map(WfFunctionResponse::toDTO);
    }

    private Specification<WfFunction> buildSpecification(WfFunctionFilter filter) {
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
    public WfFunctionDetails getById(UUID id) {
        log.info("Getting wf function by id: {}", id);
        WfFunction wfFunction = wfFunctionRepository.findById(id)
                .orElseThrow(() -> new CommonException("WfFunction not found with id: " + id));
        return WfFunctionDetails.toDTO(wfFunction);
    }

    @Override
    public WfFunctionResponse create(WfFunctionCreateForm form) {
        log.info("Creating wf function with code: {}", form.getCode());
        WfFunction wfFunction = WfFunctionCreateForm.toEntity(form);
        WfFunction saved = wfFunctionRepository.save(wfFunction);
        return WfFunctionResponse.toDTO(saved);
    }

    @Override
    public WfFunctionResponse update(UUID id, WfFunctionUpdateForm form) {
        log.info("Updating wf function with id: {}", id);
        WfFunction wfFunction = wfFunctionRepository.findById(id)
                .orElseThrow(() -> new CommonException("WfFunction not found with id: " + id));

        if (form.getName() != null) {
            wfFunction.setName(form.getName());
        }
        if (form.getDetailUrl() != null) {
            wfFunction.setDetailUrl(form.getDetailUrl());
        }
        if (form.getStatus() != null) {
            wfFunction.setStatus(com.thworld.common_service.enumerate.ActiveStatus.fromId(form.getStatus()));
        }
        if (form.getDescription() != null) {
            wfFunction.setDescription(form.getDescription());
        }

        WfFunction saved = wfFunctionRepository.save(wfFunction);
        return WfFunctionResponse.toDTO(saved);
    }

    @Override
    public void delete(UUID id) {
        log.info("Deleting wf function with id: {}", id);
        if (!wfFunctionRepository.existsById(id)) {
            throw new CommonException("WfFunction not found with id: " + id);
        }
        wfFunctionRepository.deleteById(id);
    }
}
