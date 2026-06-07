package com.thworld.common_service.converter;

import com.thworld.common_service.enumerate.NotificationStatus;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class NotificationStatusConverter implements AttributeConverter<NotificationStatus, String> {
    @Override
    public String convertToDatabaseColumn(NotificationStatus attribute) {
        return attribute == null ? null : attribute.getId();
    }

    @Override
    public NotificationStatus convertToEntityAttribute(String dbData) {
        return dbData == null ? null : NotificationStatus.fromId(dbData);
    }
}
