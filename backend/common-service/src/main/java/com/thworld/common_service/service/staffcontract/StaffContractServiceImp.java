package com.thworld.common_service.service.staffcontract;

import com.thworld.common_service.dto.staffcontract.StaffContractCreateForm;
import com.thworld.common_service.dto.staffcontract.StaffContractFilter;
import com.thworld.common_service.dto.staffcontract.StaffContractUpdateForm;
import com.thworld.common_service.dto.staffcontract.StaffContractDetails;
import com.thworld.common_service.dto.staffcontract.StaffContractResponse;
import com.thworld.common_service.entity.Staff;
import com.thworld.common_service.entity.StaffContract;
import com.thworld.common_service.enumerate.ContractStatus;
import com.thworld.common_service.enumerate.ContractType;
import com.thworld.common_service.exception.CommonException;
import com.thworld.common_service.repository.StaffContractRepository;
import com.thworld.common_service.repository.StaffRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class StaffContractServiceImp implements StaffContractService {

    private final StaffContractRepository staffContractRepository;
    private final StaffRepository staffRepository;

    @Override
    public Page<StaffContractResponse> getAll(Pageable pageable, StaffContractFilter filter) {
        log.info("Getting staff contracts with pagination: page={}, size={}", pageable.getPageNumber(), pageable.getPageSize());
        Specification<StaffContract> spec = buildSpecification(filter);
        Page<StaffContract> pageResult = staffContractRepository.findAll(spec, pageable);
        return pageResult.map(StaffContractResponse::toDTO);
    }

    @Override
    public StaffContractDetails getById(UUID id) {
        log.info("Getting staff contract by id: {}", id);
        StaffContract contract = staffContractRepository.findById(id)
                .orElseThrow(() -> new CommonException("Staff contract not found with id: " + id));
        return StaffContractDetails.toDTO(contract);
    }

    @Override
    public StaffContractResponse create(StaffContractCreateForm form) {
        log.info("Creating staff contract for staff: {}", form.getStaffId());
        UUID staffId = UUID.fromString(form.getStaffId());
        Staff staff = staffRepository.findById(staffId)
                .orElseThrow(() -> new CommonException("Staff not found with id: " + form.getStaffId()));

        StaffContract contract = StaffContractCreateForm.toEntity(form);

        if (contract.getContractType() == null) {
            throw new CommonException("Contract type not found with id: " + form.getContractType());
        }

        if (contract.getMinHoursPerWeek() != null && contract.getMaxHoursPerWeek() != null) {
            if (contract.getMinHoursPerWeek().compareTo(contract.getMaxHoursPerWeek()) > 0) {
                throw new CommonException("Contract min hours per week must be less than or equal to max hours per week");
            }
        } else if (contract.getMinHoursPerWeek() == null) {
            contract.setMinHoursPerWeek(BigDecimal.valueOf(8 * 4)); // 32h
        } else {
            contract.setMaxHoursPerWeek(BigDecimal.valueOf(8 * 6)); // 48h
        }

        if (contract.getEffectiveFrom().isBefore(LocalDate.now())) {
            throw new CommonException("Effective date cannot be before current date");
        }

        String contractNumber = generateContractNumber(contract.getContractType(), staff);
        contract.setContractNumber(contractNumber);

        StaffContract saved = staffContractRepository.save(contract);
        return StaffContractResponse.toDTO(saved);
    }

    private String generateContractNumber(ContractType contractType, Staff staff) {
        for (int i = 0; i < 5; i ++) {
            long timestamp = System.currentTimeMillis();
            String randomString = String.format("%05d", timestamp % 100000);
            String[] staffNameParts = staff.getFullNameNormalized().split("\\s+");

            String contractNumber = String.format(
                    "%s.HDDV.THWORLD.%s.%s",
                    randomString,
                    contractType.getId(),
                    String.join("", staffNameParts)
            );

            if (staffContractRepository.existsByContractNumber(contractNumber)) {
                log.warn("Contract number [{}] already exists, re-gen", contractNumber);
                continue;
            }

            return contractNumber;
        }
        throw new IllegalStateException("Failed to generate unique contract number");
    }

    @Override
    public StaffContractResponse update(UUID id, StaffContractUpdateForm form) {
        log.info("Updating staff contract with id: {}", id);
        StaffContract contract = staffContractRepository.findById(id)
                .orElseThrow(() -> new CommonException("Staff contract not found with id: " + id));

        contract.setEffectiveFrom(form.getEffectiveFrom());
        contract.setEffectiveTo(form.getEffectiveTo());
        contract.setMaxHoursPerWeek(form.getMaxHoursPerWeek());
        contract.setMinHoursPerWeek(form.getMinHoursPerWeek());

        ContractType contractType = ContractType.fromId(form.getContractType());
        if (contractType == null) {
            throw new CommonException("Contract type not found with id: " + form.getContractType());
        }
        contract.setContractType(contractType);

        ContractStatus status = ContractStatus.fromId(form.getStatus());
        if (status == null) {
            throw new CommonException("Invalid status value: " + form.getStatus());
        }
        contract.setStatus(status);

        StaffContract saved = staffContractRepository.save(contract);
        return StaffContractResponse.toDTO(saved);
    }

    @Override
    public StaffContractResponse updateContractStatus(UUID contractId, String statusId) {
        log.info("Updating staff contract with id: {}", contractId);
        StaffContract contract = staffContractRepository.findById(contractId)
                .orElseThrow(() -> new CommonException("Staff contract not found with id: " + contractId));

        ContractStatus status = ContractStatus.fromId(statusId);
        if (status == null) {
            throw new CommonException("Invalid status value: " + statusId);
        }

        contract.setStatus(status);
        StaffContract saved = staffContractRepository.save(contract);
        return StaffContractResponse.toDTO(saved);
    }

    @Override
    public void delete(UUID id) {
        log.info("Deleting staff contract with id: {}", id);
        if (!staffContractRepository.existsById(id)) {
            throw new CommonException("Staff contract not found with id: " + id);
        }
        staffContractRepository.deleteById(id);
    }

    private Specification<StaffContract> buildSpecification(StaffContractFilter filter) {
        return (root, query, criteriaBuilder) -> {
            if (filter == null) {
                return criteriaBuilder.conjunction();
            }

            List<jakarta.persistence.criteria.Predicate> predicates = new ArrayList<>();

            if (StringUtils.hasText(filter.getContractNumber())) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("contractNumber")),
                        "%" + filter.getContractNumber().toLowerCase() + "%"
                ));
            }

            if (StringUtils.hasText(filter.getContractType())) {
                ContractType contractType = ContractType.fromId(filter.getContractType());
                if (contractType == null) {
                    throw new CommonException("Contract type not found with id: " + filter.getContractType());
                }
                predicates.add(criteriaBuilder.equal(root.get("contractType"), contractType));
            }

            if (StringUtils.hasText(filter.getStatus())) {
                ContractStatus contractStatus = ContractStatus.fromId(filter.getStatus());
                if (contractStatus == null) {
                    throw new CommonException("Contract status not found with id: " + filter.getStatus());
                }
                predicates.add(criteriaBuilder.equal(root.get("status"), contractStatus));
            }

            if (StringUtils.hasText(filter.getStaffId())) {
                predicates.add(criteriaBuilder.equal(root.get("staff").get("id"), UUID.fromString(filter.getStaffId())));
            }

            return criteriaBuilder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }
}
