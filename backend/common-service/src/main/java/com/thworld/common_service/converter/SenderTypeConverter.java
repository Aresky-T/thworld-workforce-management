package com.thworld.common_service.converter;

import com.thworld.common_service.enumerate.SenderType;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class SenderTypeConverter implements AttributeConverter<SenderType, String> {
    @Override
    public String convertToDatabaseColumn(SenderType attribute) {
        return attribute == null ? null : attribute.getId();
    }

    @Override
    public SenderType convertToEntityAttribute(String dbData) {
        return dbData == null ? null : SenderType.fromId(dbData);
    }
}
