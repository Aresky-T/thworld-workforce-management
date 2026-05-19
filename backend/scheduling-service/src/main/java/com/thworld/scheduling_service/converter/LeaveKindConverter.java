package com.thworld.scheduling_service.converter;

import com.thworld.scheduling_service.enumerate.LeaveKind;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class LeaveKindConverter implements AttributeConverter<LeaveKind, String> {
    @Override
    public String convertToDatabaseColumn(LeaveKind attribute) {
        return attribute == null ? null : attribute.getId();
    }

    @Override
    public LeaveKind convertToEntityAttribute(String dbData) {
        return dbData == null ? null : LeaveKind.fromId(dbData);
    }
}
