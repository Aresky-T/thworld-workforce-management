package com.thworld.auth_service.service.softdelete;

import com.thworld.auth_service.entity.SoftDeletable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SoftDeleteService <E extends SoftDeletable, ID, R extends JpaRepository<E, ID>> {
    // Lấy các entity đã xóa
    E findDeletedById(ID id);
    List<E> findAllDeleted();

    // Xóa theo ID — deletedBy resolve từ SecurityContext
    void delete(ID id);

    // Xóa theo ID — deletedBy explicit (cho system job, scheduler...)
    void delete(ID id, String deletedBy);

    // Xóa entity đã có trong tay
    void delete(E entity);

    // Batch
    void deleteAll(Iterable<ID> ids);

    // Hard delete — bypass soft delete (admin only)
    void hardDelete(ID id);

    // Restore
    void restore(ID id);
}
