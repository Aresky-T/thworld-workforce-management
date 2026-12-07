package com.thworld.auth_service.converter;

import com.thworld.auth_service.enumerate.DeviceType;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class DeviceTypeConverter implements AttributeConverter<DeviceType, String> {
    @Override
    public String convertToDatabaseColumn(DeviceType attribute) {
        return attribute == null ? DeviceType.UNKNOWN.getId() : attribute.getId();
    }

    @Override
    public DeviceType convertToEntityAttribute(String dbData) {
        return DeviceType.fromId(dbData);
    }
}
