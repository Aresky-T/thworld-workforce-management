package com.thworld.scheduling_service.converter;

import com.thworld.scheduling_service.enumerate.ActiveStatus;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class ActiveStatusConverter implements AttributeConverter<ActiveStatus, String> {
    @Override
    public String convertToDatabaseColumn(ActiveStatus attribute) {
        return attribute == null ? null : attribute.getId();
    }

    @Override
    public ActiveStatus convertToEntityAttribute(String dbData) {
        return dbData == null ? null : ActiveStatus.fromId(dbData);
    }
}
