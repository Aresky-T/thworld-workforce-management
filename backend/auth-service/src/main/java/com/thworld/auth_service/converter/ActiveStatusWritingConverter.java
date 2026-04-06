package com.thworld.auth_service.converter;

import com.thworld.auth_service.enumerate.ActiveStatus;
import org.springframework.core.convert.converter.Converter;
import org.springframework.data.convert.WritingConverter;
import org.springframework.stereotype.Component;

@Component
@WritingConverter
public class ActiveStatusWritingConverter implements Converter<ActiveStatus, String> {

    @Override
    public String convert(ActiveStatus source) {
        return source.getId();
    }

}
