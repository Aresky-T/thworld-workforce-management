package com.thworld.common_service.converter;

import com.thworld.common_service.enumerate.Gender;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class GenderConverter implements AttributeConverter<Gender, String> {

    @Override
    public String convertToDatabaseColumn(Gender gender) {
        return gender == null ? null : gender.getId();
    }

    @Override
    public Gender convertToEntityAttribute(String s) {
        return s == null ? null : Gender.fromId(s);
    }
}
