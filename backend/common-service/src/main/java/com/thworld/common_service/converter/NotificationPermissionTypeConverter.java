package com.thworld.common_service.converter;

import com.thworld.common_service.enumerate.NotificationPermissionType;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class NotificationPermissionTypeConverter implements AttributeConverter<NotificationPermissionType, String> {
    @Override
    public String convertToDatabaseColumn(NotificationPermissionType type) {
        return type == null ? null : type.getId();
    }

    @Override
    public NotificationPermissionType convertToEntityAttribute(String dbData) {
        return dbData == null ? null : NotificationPermissionType.fromId(dbData);
    }
}
