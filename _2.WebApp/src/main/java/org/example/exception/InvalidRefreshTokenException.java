package org.example.exception;

/** The refresh token is missing, unknown, expired or already used: the user has to log in again (401). */
public class InvalidRefreshTokenException extends RuntimeException {
    public InvalidRefreshTokenException(String message) {
        super(message);
    }
}
