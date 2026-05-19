package com.thworld.scheduling_service.converter;

import com.thworld.scheduling_service.enumerate.DayType;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class DayTypeConverter implements AttributeConverter<DayType, String> {
    @Override
    public String convertToDatabaseColumn(DayType attribute) {
        return attribute == null ? null : attribute.getId();
    }

    @Override
    public DayType convertToEntityAttribute(String dbData) {
        return dbData == null ? null : DayType.fromId(dbData);
    }
}
