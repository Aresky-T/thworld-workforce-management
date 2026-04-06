package com.thworld.auth_service.converter;

import com.thworld.auth_service.enumerate.ActiveStatus;
import org.springframework.core.convert.converter.Converter;
import org.springframework.data.convert.ReadingConverter;
import org.springframework.stereotype.Component;

@Component
@ReadingConverter
public class ActiveStatusReadingConverter implements Converter<String, ActiveStatus> {

    @Override
    public ActiveStatus convert(String source) {
        return ActiveStatus.fromId(source);
    }

}
