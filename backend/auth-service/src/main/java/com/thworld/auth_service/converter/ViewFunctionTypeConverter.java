package com.thworld.auth_service.converter;

import com.thworld.auth_service.enumerate.ViewFunctionType;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class ViewFunctionTypeConverter implements AttributeConverter<ViewFunctionType, String> {
    @Override
    public String convertToDatabaseColumn(ViewFunctionType attribute) {
        return attribute == null ? null : attribute.getId();
    }

    @Override
    public ViewFunctionType convertToEntityAttribute(String dbData) {
        return dbData == null ? null : ViewFunctionType.fromId(dbData);
    }
}
