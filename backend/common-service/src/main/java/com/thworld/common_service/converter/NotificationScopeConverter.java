package com.thworld.common_service.converter;

import com.thworld.common_service.enumerate.NotificationScope;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class NotificationScopeConverter implements AttributeConverter<NotificationScope, String> {
    @Override
    public String convertToDatabaseColumn(NotificationScope scope) {
        return scope == null ? null : scope.getId();
    }

    @Override
    public NotificationScope convertToEntityAttribute(String scopeId) {
        return scopeId == null ? null : NotificationScope.fromId(scopeId);
    }
}
