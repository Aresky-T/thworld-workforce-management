package com.thworld.common_service.service.sysvar;

import com.thworld.common_service.dto.request.sysvar.SysvarCreateForm;
import com.thworld.common_service.dto.request.sysvar.SysvarFilter;
import com.thworld.common_service.dto.request.sysvar.SysvarUpdateForm;
import com.thworld.common_service.dto.response.sysvar.SysvarDetails;
import com.thworld.common_service.dto.response.sysvar.SysvarResponse;
import com.thworld.common_service.entity.Sysvar;
import com.thworld.common_service.exception.CommonException;
import com.thworld.common_service.repository.SysvarRepository;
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
public class SysvarServiceImp implements SysvarService {

    private final SysvarRepository sysvarRepository;

    @Override
    public Page<SysvarResponse> getAll(Pageable pageable, SysvarFilter filter) {
        log.info("Getting sysvars with pagination: page={}, size={}", pageable.getPageNumber(), pageable.getPageSize());
        Specification<Sysvar> spec = buildSpecification(filter);
        Page<Sysvar> pageResult = sysvarRepository.findAll(spec, pageable);
        return pageResult.map(SysvarResponse::toDTO);
    }

    private Specification<Sysvar> buildSpecification(SysvarFilter filter) {
        return (root, query, criteriaBuilder) -> {
            if (filter == null) {
                return criteriaBuilder.conjunction();
            }

            List<jakarta.persistence.criteria.Predicate> predicates = new ArrayList<>();

            if (StringUtils.hasText(filter.getVarName())) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("varName")),
                        "%" + filter.getVarName().toLowerCase() + "%"
                ));
            }

            return criteriaBuilder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }

    @Override
    public SysvarDetails getById(UUID id) {
        log.info("Getting sysvar by id: {}", id);
        Sysvar sysvar = sysvarRepository.findById(id)
                .orElseThrow(() -> new CommonException("Sysvar not found with id: " + id));
        return SysvarDetails.toDTO(sysvar);
    }

    @Override
    public SysvarResponse create(SysvarCreateForm form) {
        log.info("Creating sysvar with varName: {}", form.getVarName());
        Sysvar sysvar = SysvarCreateForm.toEntity(form);
        Sysvar saved = sysvarRepository.save(sysvar);
        return SysvarResponse.toDTO(saved);
    }

    @Override
    public SysvarResponse update(UUID id, SysvarUpdateForm form) {
        log.info("Updating sysvar with id: {}", id);
        Sysvar sysvar = sysvarRepository.findById(id)
                .orElseThrow(() -> new CommonException("Sysvar not found with id: " + id));

        if (form.getVarValue() != null) {
            sysvar.setVarValue(form.getVarValue());
        }
        if (form.getVarDescription() != null) {
            sysvar.setVarDescription(form.getVarDescription());
        }

        Sysvar saved = sysvarRepository.save(sysvar);
        return SysvarResponse.toDTO(saved);
    }

    @Override
    public void delete(UUID id) {
        log.info("Deleting sysvar with id: {}", id);
        if (!sysvarRepository.existsById(id)) {
            throw new CommonException("Sysvar not found with id: " + id);
        }
        sysvarRepository.deleteById(id);
    }
}
