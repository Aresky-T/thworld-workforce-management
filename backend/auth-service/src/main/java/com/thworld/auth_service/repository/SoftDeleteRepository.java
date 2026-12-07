package com.thworld.auth_service.repository;

import com.thworld.auth_service.entity.SoftDeletable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.NoRepositoryBean;

@NoRepositoryBean
public interface SoftDeleteRepository <E extends SoftDeletable, ID> extends JpaRepository<E, ID> {
}
