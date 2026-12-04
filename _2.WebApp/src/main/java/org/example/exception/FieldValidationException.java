package org.example.exception;

/** A business-rule check on one field failed (HTTP 400 in the same shape as Bean Validation errors). */
public class FieldValidationException extends RuntimeException {
    private final String field;

    public FieldValidationException(String field, String message) {
        super(message);
        this.field = field;
    }

    public String getField() {
        return field;
    }
}
