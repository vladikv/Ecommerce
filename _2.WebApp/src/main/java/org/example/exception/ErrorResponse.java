package org.example.exception;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.Instant;
import java.util.Map;

/**
 * Uniform JSON body for every error returned by the API.
 *
 * @param errors field name -> message, present only for validation errors
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ErrorResponse(int status, String error, String message,
                            Map<String, String> errors, Instant timestamp) {

    public static ErrorResponse of(int status, String error, String message) {
        return new ErrorResponse(status, error, message, null, Instant.now());
    }

    public static ErrorResponse validation(Map<String, String> errors) {
        return new ErrorResponse(400, "Bad Request", "Validation failed", errors, Instant.now());
    }
}
