package com.thworld.common_service.converter;

import com.thworld.common_service.enumerate.LocationLevel;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class LocationLevelConverter implements AttributeConverter<LocationLevel, String> {
    @Override
    public String convertToDatabaseColumn(LocationLevel attribute) {
        return attribute == null ? null : attribute.getId();
    }

    @Override
    public LocationLevel convertToEntityAttribute(String dbData) {
        return dbData == null ? null : LocationLevel.fromId(dbData);
    }
}
