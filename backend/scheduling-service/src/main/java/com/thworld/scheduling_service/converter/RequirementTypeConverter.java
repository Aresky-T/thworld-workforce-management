package com.thworld.scheduling_service.converter;

import com.thworld.scheduling_service.enumerate.RequirementType;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class RequirementTypeConverter implements AttributeConverter<RequirementType, String> {

    @Override
    public String convertToDatabaseColumn(RequirementType attribute) {
        if (attribute == null) {
            return null;
        }
        return attribute.getId();
    }

    @Override
    public RequirementType convertToEntityAttribute(String dbData) {
        if (dbData == null || dbData.isEmpty()) {
            return null;
        }
        return RequirementType.fromId(dbData);
    }
}
