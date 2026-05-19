package com.thworld.scheduling_service.converter;

import com.thworld.scheduling_service.enumerate.ShiftSwapType;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class ShiftSwapTypeConverter implements AttributeConverter<ShiftSwapType, String> {
    @Override
    public String convertToDatabaseColumn(ShiftSwapType attribute) {
        return attribute == null ? null : attribute.getId();
    }

    @Override
    public ShiftSwapType convertToEntityAttribute(String dbData) {
        return dbData == null ? null : ShiftSwapType.fromId(dbData);
    }
}
