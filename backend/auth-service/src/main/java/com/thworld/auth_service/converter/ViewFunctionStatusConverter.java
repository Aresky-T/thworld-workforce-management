package com.thworld.auth_service.converter;

import com.thworld.auth_service.enumerate.ViewFunctionStatus;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class ViewFunctionStatusConverter implements AttributeConverter<ViewFunctionStatus, String> {
    @Override
    public String convertToDatabaseColumn(ViewFunctionStatus attribute) {
        return attribute == null ? null : attribute.getId();
    }

    @Override
    public ViewFunctionStatus convertToEntityAttribute(String dbData) {
        return dbData == null ? null : ViewFunctionStatus.fromId(dbData);
    }
}
