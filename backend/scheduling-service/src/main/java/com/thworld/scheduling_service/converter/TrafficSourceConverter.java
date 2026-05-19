package com.thworld.scheduling_service.converter;

import com.thworld.scheduling_service.enumerate.TrafficSource;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class TrafficSourceConverter implements AttributeConverter<TrafficSource, String> {
    @Override
    public String convertToDatabaseColumn(TrafficSource attribute) {
        return attribute == null ? null : attribute.getId();
    }

    @Override
    public TrafficSource convertToEntityAttribute(String dbData) {
        return dbData == null ? null : TrafficSource.fromId(dbData);
    }
}
