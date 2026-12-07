package com.thworld.auth_service.converter;

import com.thworld.auth_service.enumerate.AccessLevel;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class AccessLevelConverter implements AttributeConverter<AccessLevel, String> {
    @Override
    public String convertToDatabaseColumn(AccessLevel attribute) {
        return attribute == null ? null : attribute.getId();
    }

    @Override
    public AccessLevel convertToEntityAttribute(String dbData) {
        return dbData == null ? null : AccessLevel.fromId(dbData);
    }
}
