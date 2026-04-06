package com.thworld.common_service.service.apiconnection;

import com.thworld.common_service.dto.request.apiconnection.ApiConnectionCreateForm;
import com.thworld.common_service.dto.request.apiconnection.ApiConnectionFilter;
import com.thworld.common_service.dto.request.apiconnection.ApiConnectionUpdateForm;
import com.thworld.common_service.dto.response.apiconnection.ApiConnectionDetails;
import com.thworld.common_service.dto.response.apiconnection.ApiConnectionResponse;
import com.thworld.common_service.entity.ApiConnection;
import com.thworld.common_service.exception.CommonException;
import com.thworld.common_service.repository.ApiConnectionRepository;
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
public class ApiConnectionServiceImp implements ApiConnectionService {

    private final ApiConnectionRepository apiConnectionRepository;

    @Override
    public Page<ApiConnectionResponse> getAll(Pageable pageable, ApiConnectionFilter filter) {
        log.info("Getting api connections with pagination: page={}, size={}", pageable.getPageNumber(), pageable.getPageSize());
        Specification<ApiConnection> spec = buildSpecification(filter);
        Page<ApiConnection> pageResult = apiConnectionRepository.findAll(spec, pageable);
        return pageResult.map(ApiConnectionResponse::toDTO);
    }

    private Specification<ApiConnection> buildSpecification(ApiConnectionFilter filter) {
        return (root, query, criteriaBuilder) -> {
            if (filter == null) {
                return criteriaBuilder.conjunction();
            }

            List<jakarta.persistence.criteria.Predicate> predicates = new ArrayList<>();

            if (StringUtils.hasText(filter.getEndpoint())) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("endpoint")),
                        "%" + filter.getEndpoint().toLowerCase() + "%"
                ));
            }

            if (StringUtils.hasText(filter.getAccessLevel())) {
                predicates.add(criteriaBuilder.equal(
                        root.get("accessLevel"),
                        filter.getAccessLevel()
                ));
            }

            if (StringUtils.hasText(filter.getMethod())) {
                predicates.add(criteriaBuilder.equal(
                        root.get("method"),
                        filter.getMethod()
                ));
            }

            return criteriaBuilder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }

    @Override
    public ApiConnectionDetails getById(UUID id) {
        log.info("Getting api connection by id: {}", id);
        ApiConnection apiConnection = apiConnectionRepository.findById(id)
                .orElseThrow(() -> new CommonException("ApiConnection not found with id: " + id));
        return ApiConnectionDetails.toDTO(apiConnection);
    }

    @Override
    public ApiConnectionResponse create(ApiConnectionCreateForm form) {
        log.info("Creating api connection with endpoint: {}", form.getEndpoint());
        ApiConnection apiConnection = ApiConnectionCreateForm.toEntity(form);
        ApiConnection saved = apiConnectionRepository.save(apiConnection);
        return ApiConnectionResponse.toDTO(saved);
    }

    @Override
    public ApiConnectionResponse update(UUID id, ApiConnectionUpdateForm form) {
        log.info("Updating api connection with id: {}", id);
        ApiConnection apiConnection = apiConnectionRepository.findById(id)
                .orElseThrow(() -> new CommonException("ApiConnection not found with id: " + id));

        if (form.getEndpoint() != null) {
            apiConnection.setEndpoint(form.getEndpoint());
        }
        if (form.getAccessLevel() != null) {
            apiConnection.setAccessLevel(com.thworld.common_service.enumerate.ApiAccessLevel.fromId(form.getAccessLevel()));
        }
        if (form.getMethod() != null) {
            apiConnection.setMethod(com.thworld.common_service.enumerate.ApiMethod.fromId(form.getMethod()));
        }
        if (form.getDescription() != null) {
            apiConnection.setDescription(form.getDescription());
        }

        ApiConnection saved = apiConnectionRepository.save(apiConnection);
        return ApiConnectionResponse.toDTO(saved);
    }

    @Override
    public void delete(UUID id) {
        log.info("Deleting api connection with id: {}", id);
        if (!apiConnectionRepository.existsById(id)) {
            throw new CommonException("ApiConnection not found with id: " + id);
        }
        apiConnectionRepository.deleteById(id);
    }
}
