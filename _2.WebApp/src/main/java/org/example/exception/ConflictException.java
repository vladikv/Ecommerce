package org.example.exception;

/** The request is valid but clashes with the current state (HTTP 409), e.g. deleting a category that has products. */
public class ConflictException extends RuntimeException {
    public ConflictException(String message) {
        super(message);
    }
}
