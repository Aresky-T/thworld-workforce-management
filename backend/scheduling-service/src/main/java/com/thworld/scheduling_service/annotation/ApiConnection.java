package com.thworld.scheduling_service.annotation;

import java.lang.annotation.*;

@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Documented
public @interface ApiConnection {
    String service() default "SCHEDULING_SERVICE";
    String module() default "";
    String method() default "";
    String endpoint() default "";
    String description() default "";
}
