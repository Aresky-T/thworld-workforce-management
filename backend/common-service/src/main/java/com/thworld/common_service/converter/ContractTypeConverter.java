package com.thworld.common_service.converter;

import com.thworld.common_service.enumerate.ContractType;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class ContractTypeConverter implements AttributeConverter<ContractType, String> {

    @Override
    public String convertToDatabaseColumn(ContractType contractType) {
        return contractType == null ? null : contractType.getId();
    }

    @Override
    public ContractType convertToEntityAttribute(String s) {
        return s == null ? null : ContractType.fromId(s);
    }
}
