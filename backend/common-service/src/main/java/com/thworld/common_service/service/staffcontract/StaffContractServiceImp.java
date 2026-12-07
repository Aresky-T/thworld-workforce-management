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
import com.thworld.common_service.utils.JpaSpecUtils;
import com.thworld.common_service.utils.Messages;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Set;
import java.util.UUID;

import static com.thworld.common_service.utils.JpaSpecUtils.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class StaffContractServiceImp implements StaffContractService {

    private final StaffContractRepository staffContractRepository;
    private final StaffRepository staffRepository;
    private final Messages messages;

    private static final Set<String> ALLOWED_CONTRACT_SORT_FIELDS = Set.of(
            "id", "contractNumber", "contractType", "effectiveFrom", "effectiveTo",
            "maxHoursPerWeek", "minHoursPerWeek", "status",
            "createdAt", "createdBy", "modifiedAt", "modifiedBy"
    );

    @Value("${thworld.config.pageable.max-page-size:100}")
    private Integer MAX_PAGE_SIZE;

    @Override
    public Page<StaffContractResponse> getAll(Pageable pageable, StaffContractFilter filter) {
        Pageable safePageable = sanitizePageable(
                pageable,
                ALLOWED_CONTRACT_SORT_FIELDS,
                Sort.by(Sort.Direction.DESC, "modifiedAt", "createdAt"),
                MAX_PAGE_SIZE
        );
        log.info("Getting staff contracts with pagination: page={}, size={}", safePageable.getPageNumber(), safePageable.getPageSize());
        Specification<StaffContract> spec = buildSpecification(filter);
        Page<StaffContract> pageResult = staffContractRepository.findAll(spec, safePageable);
        return pageResult.map(StaffContractResponse::toDTO);
    }

    @Override
    public StaffContractDetails getById(UUID id) {
        log.info("Getting staff contract by id: {}", id);
        StaffContract contract = staffContractRepository.findById(id)
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.staff_contract_not_found", id)));
        return StaffContractDetails.toDTO(contract);
    }

    @Override
    public StaffContractResponse create(StaffContractCreateForm form) {
        log.info("Creating staff contract for staff: {}", form.getStaffId());
        UUID staffId = UUID.fromString(form.getStaffId());
        Staff staff = staffRepository.findById(staffId)
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.staff_not_found", form.getStaffId())));

        StaffContract contract = StaffContractCreateForm.toEntity(form);

        if (contract.getContractType() == null) {
            throw new CommonException(messages.get("com.thworld.common_service/error.staff_contract_type_not_found", form.getContractType()));
        }

        if (contract.getMinHoursPerWeek() != null && contract.getMaxHoursPerWeek() != null) {
            if (contract.getMinHoursPerWeek().compareTo(contract.getMaxHoursPerWeek()) > 0) {
                throw new CommonException(messages.get("com.thworld.common_service/error.staff_contract_hours_invalid"));
            }
        } else if (contract.getMinHoursPerWeek() == null) {
            contract.setMinHoursPerWeek(BigDecimal.valueOf(8 * 4)); // 32h
        } else {
            contract.setMaxHoursPerWeek(BigDecimal.valueOf(8 * 6)); // 48h
        }

        if (contract.getEffectiveFrom().isBefore(LocalDate.now())) {
            throw new CommonException(messages.get("com.thworld.common_service/error.staff_contract_effective_date_invalid"));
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
        throw new IllegalStateException(messages.get("com.thworld.common_service/error.staff_contract_generation_failed"));
    }

    @Override
    public StaffContractResponse update(UUID id, StaffContractUpdateForm form) {
        log.info("Updating staff contract with id: {}", id);
        StaffContract contract = staffContractRepository.findById(id)
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.staff_contract_not_found", id)));

        contract.setEffectiveFrom(form.getEffectiveFrom());
        contract.setEffectiveTo(form.getEffectiveTo());
        contract.setMaxHoursPerWeek(form.getMaxHoursPerWeek());
        contract.setMinHoursPerWeek(form.getMinHoursPerWeek());

        ContractType contractType = ContractType.fromId(form.getContractType());
        if (contractType == null) {
            throw new CommonException(messages.get("com.thworld.common_service/error.staff_contract_type_not_found", form.getContractType()));
        }
        contract.setContractType(contractType);

        ContractStatus status = ContractStatus.fromId(form.getStatus());
        if (status == null) {
            throw new CommonException(messages.get("com.thworld.common_service/error.staff_contract_status_invalid", form.getStatus()));
        }
        contract.setStatus(status);

        StaffContract saved = staffContractRepository.save(contract);
        return StaffContractResponse.toDTO(saved);
    }

    @Override
    public StaffContractResponse updateContractStatus(UUID contractId, String statusId) {
        log.info("Updating staff contract with id: {}", contractId);
        StaffContract contract = staffContractRepository.findById(contractId)
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.staff_contract_not_found", contractId)));

        ContractStatus status = ContractStatus.fromId(statusId);
        if (status == null) {
            throw new CommonException(messages.get("com.thworld.common_service/error.staff_contract_status_invalid", statusId));
        }

        contract.setStatus(status);
        StaffContract saved = staffContractRepository.save(contract);
        return StaffContractResponse.toDTO(saved);
    }

    @Override
    public void delete(UUID id) {
        log.info("Deleting staff contract with id: {}", id);
        if (!staffContractRepository.existsById(id)) {
            throw new CommonException(messages.get("com.thworld.common_service/error.staff_contract_not_found", id));
        }
        staffContractRepository.deleteById(id);
    }

    private Specification<StaffContract> buildSpecification(StaffContractFilter filter) {
        return JpaSpecUtils.buildSpecification(filter, (root, query, cb, f, where) -> {
            addIfHasText(where, f.getContractNumber(), val -> containsIgnoreCase(cb, root.get("contractNumber"), val));
            addIfHasText(where, f.getContractType(), val -> {
                ContractType contractType = ContractType.fromId(val);
                if (contractType == null) {
                    throw new CommonException(messages.get("com.thworld.common_service/error.staff_contract_type_not_found", val));
                }
                return cb.equal(root.get("contractType"), contractType);
            });
            addIfHasText(where, f.getStatus(), val -> {
                ContractStatus contractStatus = ContractStatus.fromId(val);
                if (contractStatus == null) {
                    throw new CommonException(messages.get("com.thworld.common_service/error.staff_contract_status_not_found", val));
                }
                return cb.equal(root.get("status"), contractStatus);
            });
            addIfHasText(where, f.getStaffId(), val -> cb.equal(root.get("staff").get("id"), UUID.fromString(val)));
        });
    }
}
