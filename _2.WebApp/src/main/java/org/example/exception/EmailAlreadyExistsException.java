package org.example.exception;

/** Thrown on registration with an email that is already taken; mapped to 409. */
public class EmailAlreadyExistsException extends RuntimeException {
    public EmailAlreadyExistsException(String email) {
        super("Email " + email + " is already registered");
    }
}
