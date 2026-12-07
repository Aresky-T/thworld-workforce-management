package com.thworld.common_service.repository;

import com.thworld.common_service.entity.Staff;
import com.thworld.common_service.enumerate.ActiveStatus;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface StaffRepository extends JpaRepository<Staff, UUID>, JpaSpecificationExecutor<Staff> {

    @Override
    @EntityGraph(attributePaths = {"branch", "position"})
    Page<Staff> findAll(Specification<Staff> spec, Pageable pageable);

    @Override
    @EntityGraph(attributePaths = {"branch", "position"})
    Optional<Staff> findById(UUID id);

    @EntityGraph(attributePaths = {"branch"})
    Optional<Staff> findByIdOrAccountId(UUID id, UUID accountId);

    Optional<Staff> findByCode(String code);

    boolean existsByCode(String code);

    Optional<Staff> findByEmail(String email);

    boolean existsByEmail(String email);

    Optional<Staff> findByPhone(String phone);

    boolean existsByPhone(String phone);

    Optional<Staff> findByAccountId(UUID accountId);

    boolean existsByAccountId(UUID accountId);

    @EntityGraph(attributePaths = {"branch"})
    List<Staff> findByBranchId(UUID branchId);

    List<Staff> findAllByBranchIdAndStatusIsAndAccountIdIsNotNull(UUID branchId, ActiveStatus status);

    List<Staff> findByStatus(ActiveStatus status);

    long countByCodeLike(String code);

    @Query(value = "select e from Staff e where e.code like :code order by e.code desc")
    List<Staff> findByCodeLikeOrderByCode(@Param("codeLike") String codeLike, Pageable pageable);

    Optional<Staff> findTopByCodeStartingWithOrderByCodeDesc(String codePrefix);

    @Query(value = """
            SELECT COALESCE(MAX(CAST(SUBSTRING(code FROM LENGTH(:prefix) + 1) AS INTEGER)), 0)
            FROM staffs s WHERE code LIKE CONCAT(:prefix, '%') AND code <> :prefix
    """, nativeQuery = true)
    int findMaxSuffix(@Param("prefix") String prefix);

    Page<Staff> findAllByPositionId(UUID positionId, Pageable pageable);

    List<Staff> findAllByIdInAndStatus(Collection<UUID> ids, ActiveStatus status);

    List<Staff> findAllByCodeInAndStatus(Collection<String> codes, ActiveStatus status);

    List<Staff> findAllByAccountIdIn(Collection<UUID> accountIds);
}
