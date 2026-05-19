package com.thworld.scheduling_service.converter;

import com.thworld.scheduling_service.enumerate.TrafficLevel;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class TrafficLevelConverter implements AttributeConverter<TrafficLevel, String> {
    @Override
    public String convertToDatabaseColumn(TrafficLevel attribute) {
        return attribute == null ? null : attribute.getId();
    }

    @Override
    public TrafficLevel convertToEntityAttribute(String dbData) {
        return dbData == null ? null : TrafficLevel.fromId(dbData);
    }
}
