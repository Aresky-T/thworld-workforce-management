package com.thworld.common_service.converter;

import com.thworld.common_service.enumerate.ApiMethod;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class ApiMethodConverter implements AttributeConverter<ApiMethod, String> {
    @Override
    public String convertToDatabaseColumn(ApiMethod apiMethod) {
        return apiMethod == null ? null : apiMethod.getId();
    }

    @Override
    public ApiMethod convertToEntityAttribute(String s) {
        return s == null ? null : ApiMethod.fromId(s);
    }
}
