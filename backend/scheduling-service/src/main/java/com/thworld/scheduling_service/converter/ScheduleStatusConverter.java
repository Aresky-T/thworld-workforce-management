package com.thworld.scheduling_service.converter;

import com.thworld.scheduling_service.enumerate.ScheduleStatus;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class ScheduleStatusConverter implements AttributeConverter<ScheduleStatus, String> {
    @Override
    public String convertToDatabaseColumn(ScheduleStatus attribute) {
        return attribute == null ? null : attribute.getId();
    }

    @Override
    public ScheduleStatus convertToEntityAttribute(String dbData) {
        return dbData == null ? null : ScheduleStatus.fromId(dbData);
    }
}
