package org.example.dto.account;

/** The signed-in user's own details, e.g. to fill in the checkout form. */
public record ProfileDTO(String email, String firstName, String lastName, String phone) {
}
