package com.thworld.common_service.converter;

import com.thworld.common_service.enumerate.BranchLevel;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class BranchLevelConverter implements AttributeConverter<BranchLevel, String> {
    @Override
    public String convertToDatabaseColumn(BranchLevel attribute) {
        return attribute == null ? null : attribute.getId();
    }

    @Override
    public BranchLevel convertToEntityAttribute(String dbData) {
        return dbData == null ? null : BranchLevel.fromId(dbData);
    }
}
