package com.thworld.common_service.converter;

import com.thworld.common_service.enumerate.BranchLevel;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class BranchLevelConverter implements AttributeConverter<BranchLevel, String> {

    @Override
    public String convertToDatabaseColumn(BranchLevel branchLevel) {
        return branchLevel == null ? null : branchLevel.getId();
    }

    @Override
    public BranchLevel convertToEntityAttribute(String s) {
        return s == null ? null : BranchLevel.fromId(s);
    }
}
