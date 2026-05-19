package com.thworld.scheduling_service.converter;

import com.thworld.scheduling_service.enumerate.LeaveType;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class LeaveTypeConverter implements AttributeConverter<LeaveType, String> {
    @Override
    public String convertToDatabaseColumn(LeaveType attribute) {
        return attribute == null ? null : attribute.getId();
    }

    @Override
    public LeaveType convertToEntityAttribute(String dbData) {
        return dbData == null ? null : LeaveType.fromId(dbData);
    }
}
