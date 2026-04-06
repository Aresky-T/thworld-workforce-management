package com.thworld.common_service.converter;

import com.thworld.common_service.enumerate.ActiveStatus;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class ActiveStatusConverter implements AttributeConverter<ActiveStatus, String> {

    @Override
    public String convertToDatabaseColumn(ActiveStatus activeStatus) {
        return activeStatus == null ? null : activeStatus.getId();
    }

    @Override
    public ActiveStatus convertToEntityAttribute(String s) {
        return s == null ? null : ActiveStatus.fromId(s);
    }
}
