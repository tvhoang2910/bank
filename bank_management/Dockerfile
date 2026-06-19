FROM maven:3.9.11-eclipse-temurin-21 AS build
WORKDIR /app

COPY pom.xml ./
COPY src ./src

RUN mvn -B -DskipTests package

FROM eclipse-temurin:21-jre
WORKDIR /app

COPY --from=build /app/target/*.jar app.jar

EXPOSE 8080

ENV SERVER_PORT=8080
ENV APP_SEED_ENABLED=true
ENV APP_SEED_RESET_ON_STARTUP=true

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
