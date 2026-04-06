package com.thworld.common_service.service.group;

import com.thworld.common_service.dto.request.group.GroupCreateForm;
import com.thworld.common_service.dto.request.group.GroupFilter;
import com.thworld.common_service.dto.request.group.GroupUpdateForm;
import com.thworld.common_service.dto.response.group.GroupDetails;
import com.thworld.common_service.dto.response.group.GroupResponse;
import com.thworld.common_service.entity.Group;
import com.thworld.common_service.exception.CommonException;
import com.thworld.common_service.repository.GroupRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class GroupServiceImp implements GroupService {

    private final GroupRepository groupRepository;

    @Override
    public Page<GroupResponse> getAll(Pageable pageable, GroupFilter filter) {
        log.info("Getting groups with pagination: page={}, size={}", pageable.getPageNumber(), pageable.getPageSize());
        Specification<Group> spec = buildSpecification(filter);
        Page<Group> pageResult = groupRepository.findAll(spec, pageable);
        return pageResult.map(GroupResponse::toDTO);
    }

    private Specification<Group> buildSpecification(GroupFilter filter) {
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
    public GroupDetails getById(UUID id) {
        log.info("Getting group by id: {}", id);
        Group group = groupRepository.findById(id)
                .orElseThrow(() -> new CommonException("Group not found with id: " + id));
        return GroupDetails.toDTO(group);
    }

    @Transactional
    @Override
    public GroupResponse create(GroupCreateForm form) {
        log.info("Creating group with code: {}", form.getCode());
        
        // Check if code already exists
        Group existing = groupRepository.findByCode(form.getCode()).orElse(null);
        if (existing != null) {
            throw new CommonException("Group code already exists: " + form.getCode());
        }
        
        Group group = GroupCreateForm.toEntity(form);
        Group saved = groupRepository.save(group);
        return GroupResponse.toDTO(saved);
    }

    @Transactional
    @Override
    public GroupResponse update(UUID id, GroupUpdateForm form) {
        log.info("Updating group with id: {}", id);
        Group group = groupRepository.findById(id)
                .orElseThrow(() -> new CommonException("Group not found with id: " + id));

        if (form.getName() != null) {
            group.setName(form.getName());
        }
        if (form.getDescription() != null) {
            group.setDescription(form.getDescription());
        }
        if (form.getStatus() != null) {
            group.setStatus(form.getStatus());
        }

        group.setFullAccessApi(form.isFullAccessApi());
        group.setFullAccessView(form.isFullAccessView());
        Group saved = groupRepository.save(group);
        return GroupResponse.toDTO(saved);
    }

    @Transactional
    @Override
    public void delete(UUID id) {
        log.info("Deleting group with id: {}", id);
        if (!groupRepository.existsById(id)) {
            throw new CommonException("Group not found with id: " + id);
        }
        groupRepository.deleteById(id);
    }
}
