# Stage 1: Building
FROM gradle:jdk21-corretto AS building
WORKDIR /app

COPY build.gradle settings.gradle ./
COPY gradle ./gradle

# ✅ Chỉ download dependencies, không cần src
RUN gradle dependencies --no-daemon

# Copy source và build thật
COPY src ./src
RUN gradle build --no-daemon -x test

# Stage 2: Running
FROM amazoncorretto:21 AS running
WORKDIR /app
COPY --from=building /app/build/libs/*.jar app.jar
ENV TZ=Asia/Ho_Chi_Minh
ENTRYPOINT [ "java", "-jar", "app.jar" ]
LABEL authors="aresky"
