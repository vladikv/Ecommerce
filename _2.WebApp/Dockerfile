
FROM eclipse-temurin:21-jre-alpine

# Working directory in the container
WORKDIR /app

# Copy the built JAR
COPY target/spu123.jar app.jar

# Spring Boot port
EXPOSE 8081

# Start the application
CMD ["java", "-jar", "app.jar"]
