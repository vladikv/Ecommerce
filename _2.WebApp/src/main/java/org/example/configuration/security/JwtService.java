package org.example.configuration.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.MalformedJwtException;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.SignatureException;
import io.jsonwebtoken.UnsupportedJwtException;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import lombok.RequiredArgsConstructor;
import org.example.entities.UserEntity;
import org.example.repositories.UserRoleRepository;
import org.springframework.stereotype.Service;

import java.security.Key;
import java.util.Date;

import static java.lang.String.format;

@Service
@RequiredArgsConstructor
public class JwtService {

    private final UserRoleRepository userRoleRepository;
    private final String jwtSecret = "404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970";  // Key used to sign the token.
    private final String jwtIssuer = "step.io";   // Identifies the token issuer.

    // Generates a JWT token for the specified user.
    public String generateAccessToken(UserEntity user) {

        var roles = userRoleRepository.findByUser(user);

        return Jwts.builder()
                .setSubject(format("%s,%s", user.getId(), user.getEmail()))
                .claim("email", user.getEmail())
                //.claim("image", user.getImage())
                .claim("roles", roles.stream()                                      // Gets the user's role list.
                        .map((role) -> role.getRole().getName()).toArray(String []:: new))
                .setIssuer(jwtIssuer) // Sets the token issuer.
                .setIssuedAt(new Date(System.currentTimeMillis()))  // Sets when the token was created.
                .setExpiration(new Date(System.currentTimeMillis() + 7 * 24 * 60 * 60 * 1000)) // 1 week token lifetime.
                .signWith(getSignInKey(), SignatureAlgorithm.HS256)  // Signs the token with the secret key.
                .compact();
    }


    private Key getSignInKey() {
        byte[] keyBytes = Decoders.BASE64.decode(jwtSecret);
        return Keys.hmacShaKeyFor(keyBytes);
    }

    // Extracts the user ID from the token.
    public String getUserId(String token) {
        Claims claims = Jwts.parser()
                .setSigningKey(jwtSecret)    // Verifies that the token was issued by this server.
                .parseClaimsJws(token)
                .getBody();

        return claims.getSubject().split(",")[0]; // Gets the first subject element: ID.
    }

    // Extracts the username from the token.
    public String getUsername(String token) {
        Claims claims = Jwts.parser()
                .setSigningKey(jwtSecret)
                .parseClaimsJws(token)
                .getBody();

        return claims.getSubject().split(",")[1];
    }

    // Returns the token expiration date.
    public Date getExpirationDate(String token) {
        Claims claims = Jwts.parser()
                .setSigningKey(jwtSecret)
                .parseClaimsJws(token)
                .getBody();

        return claims.getExpiration();
    }

    // Checks whether the token is valid and was issued by this server.
    public boolean validate(String token) {
        try {
            Jwts.parser().setSigningKey(jwtSecret).parseClaimsJws(token);
            return true;
        } catch (SignatureException ex) {
            System.out.println("Invalid JWT signature - "+ ex.getMessage());
        } catch (MalformedJwtException ex) {
            System.out.println("Invalid JWT token - " + ex.getMessage());
        } catch (ExpiredJwtException ex) {
            System.out.println("Expired JWT token - " + ex.getMessage());
        } catch (UnsupportedJwtException ex) {
            System.out.println("Unsupported JWT token - " + ex.getMessage());
        } catch (IllegalArgumentException ex) {
            System.out.println("JWT claims string is empty - " + ex.getMessage());
        }
        return false;
    }
}
