package com.thworld.common_service.converter;

import com.thworld.common_service.enumerate.EntityType;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class EntityTypeConverter implements AttributeConverter<EntityType, String> {
    @Override
    public String convertToDatabaseColumn(EntityType attribute) {
        return attribute == null ? null : attribute.getId();
    }

    @Override
    public EntityType convertToEntityAttribute(String dbData) {
        return dbData == null ? null : EntityType.fromId(dbData);
    }
}
