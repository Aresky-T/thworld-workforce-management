package com.thworld.common_service.converter;

import com.thworld.common_service.enumerate.Channel;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class ChannelConverter implements AttributeConverter<Channel, String> {
    @Override
    public String convertToDatabaseColumn(Channel attribute) {
        return attribute == null ? null : attribute.getId();
    }

    @Override
    public Channel convertToEntityAttribute(String dbData) {
        return dbData == null ? null : Channel.fromId(dbData);
    }
}
