package com.thworld.common_service.converter;

import com.thworld.common_service.enumerate.ShiftType;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class ShiftTypeConverter implements AttributeConverter<ShiftType, String> {

    @Override
    public String convertToDatabaseColumn(ShiftType shiftType) {
        return shiftType == null ? null : shiftType.getId();
    }

    @Override
    public ShiftType convertToEntityAttribute(String s) {
        return s == null ? null : ShiftType.fromId(s);
    }
}
