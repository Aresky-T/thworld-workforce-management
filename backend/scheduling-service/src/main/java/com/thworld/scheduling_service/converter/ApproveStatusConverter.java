package com.thworld.scheduling_service.converter;

import com.thworld.scheduling_service.enumerate.ApproveStatus;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class ApproveStatusConverter implements AttributeConverter<ApproveStatus, String> {
    @Override
    public String convertToDatabaseColumn(ApproveStatus attribute) {
        return attribute == null ? null : attribute.getId();
    }

    @Override
    public ApproveStatus convertToEntityAttribute(String dbData) {
        return dbData == null ? null : ApproveStatus.fromId(dbData);
    }
}
