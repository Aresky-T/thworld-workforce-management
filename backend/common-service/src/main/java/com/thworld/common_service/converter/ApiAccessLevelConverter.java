package com.thworld.common_service.converter;

import com.thworld.common_service.enumerate.ApiAccessLevel;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class ApiAccessLevelConverter implements AttributeConverter<ApiAccessLevel, String> {
    @Override
    public String convertToDatabaseColumn(ApiAccessLevel attribute) {
        return attribute == null ? null : attribute.getId();
    }

    @Override
    public ApiAccessLevel convertToEntityAttribute(String dbData) {
        return dbData == null ? null : ApiAccessLevel.fromId(dbData);
    }
}
