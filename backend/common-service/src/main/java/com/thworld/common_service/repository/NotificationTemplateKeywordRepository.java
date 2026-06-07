package com.thworld.common_service.repository;

import com.thworld.common_service.entity.NotificationTemplateKeyword;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface NotificationTemplateKeywordRepository extends JpaRepository<NotificationTemplateKeyword, UUID> {
    
    @Query("SELECT k FROM NotificationTemplateKeyword k WHERE k.template.id = :templateId")
    List<NotificationTemplateKeyword> findByTemplateId(@Param("templateId") UUID templateId);
    
    @Modifying
    @Query("DELETE FROM NotificationTemplateKeyword k WHERE k.template.id = :templateId")
    void deleteByTemplateId(@Param("templateId") UUID templateId);
}
