package com.thworld.common_service.converter;

import com.thworld.common_service.enumerate.Proficiency;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class ProficiencyConverter implements AttributeConverter<Proficiency, String> {

    @Override
    public String convertToDatabaseColumn(Proficiency proficiency) {
        return proficiency == null ? null : proficiency.getId();
    }

    @Override
    public Proficiency convertToEntityAttribute(String s) {
        return s == null ? null : Proficiency.fromId(s);
    }
}
