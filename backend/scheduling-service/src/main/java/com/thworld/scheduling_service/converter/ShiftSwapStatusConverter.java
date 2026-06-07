package com.thworld.scheduling_service.converter;

import com.thworld.scheduling_service.enumerate.ShiftSwapStatus;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class ShiftSwapStatusConverter implements AttributeConverter<ShiftSwapStatus, String> {
    @Override
    public String convertToDatabaseColumn(ShiftSwapStatus attribute) {
        return attribute != null ? attribute.getId() : null;
    }
    @Override
    public ShiftSwapStatus convertToEntityAttribute(String dbData) {
        return dbData != null ? ShiftSwapStatus.fromId(dbData) : null;
    }
}
