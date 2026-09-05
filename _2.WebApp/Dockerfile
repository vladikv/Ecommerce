
FROM eclipse-temurin:26-jdk-alpine

# Working directory in the container
WORKDIR /app

# Copy the built JAR
COPY target/spu123.jar app.jar

# Spring Boot port
EXPOSE 8080

# Start the application
CMD ["java", "-jar", "app.jar"]
