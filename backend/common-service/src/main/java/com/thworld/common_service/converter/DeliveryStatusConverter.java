package com.thworld.common_service.converter;

import com.thworld.common_service.enumerate.DeliveryStatus;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class DeliveryStatusConverter implements AttributeConverter<DeliveryStatus, String> {
    @Override
    public String convertToDatabaseColumn(DeliveryStatus attribute) {
        return attribute == null ? null : attribute.getId();
    }

    @Override
    public DeliveryStatus convertToEntityAttribute(String dbData) {
        return dbData == null ? null : DeliveryStatus.fromId(dbData);
    }
}
