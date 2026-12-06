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
import org.example.entities.UserEntity;
import org.example.repositories.UserRoleRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;

import java.time.Duration;
import org.springframework.stereotype.Service;

import java.security.Key;
import java.util.Date;

import static java.lang.String.format;

@Service
public class JwtService {

    private final UserRoleRepository userRoleRepository;
    private final String jwtSecret;  // Base64 key used to sign the token, read from the JWT_SECRET environment variable.
    private final String jwtIssuer;  // Identifies the token issuer.
    private final Duration accessTokenLifetime; // Short: a refresh token (cookie) gets a new one.

    public JwtService(UserRoleRepository userRoleRepository, String jwtSecret, String jwtIssuer) {
        this(userRoleRepository, jwtSecret, jwtIssuer, 15);
    }

    @Autowired
    public JwtService(UserRoleRepository userRoleRepository,
                      @Value("${jwt.secret}") String jwtSecret,
                      @Value("${jwt.issuer}") String jwtIssuer,
                      @Value("${jwt.access-token-minutes:15}") long accessTokenMinutes) {
        if (jwtSecret == null || jwtSecret.isBlank()) {
            throw new IllegalStateException("JWT_SECRET environment variable is not set");
        }
        this.userRoleRepository = userRoleRepository;
        this.jwtSecret = jwtSecret;
        this.jwtIssuer = jwtIssuer;
        this.accessTokenLifetime = Duration.ofMinutes(accessTokenMinutes);
    }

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
                .setExpiration(new Date(System.currentTimeMillis() + accessTokenLifetime.toMillis()))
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
                .setSigningKey(getSignInKey())    // Verifies that the token was issued by this server.
                .parseClaimsJws(token)
                .getBody();

        return claims.getSubject().split(",")[0]; // Gets the first subject element: ID.
    }

    // Extracts the username from the token.
    public String getUsername(String token) {
        Claims claims = Jwts.parser()
                .setSigningKey(getSignInKey())
                .parseClaimsJws(token)
                .getBody();

        return claims.getSubject().split(",")[1];
    }

    // Returns the token expiration date.
    public Date getExpirationDate(String token) {
        Claims claims = Jwts.parser()
                .setSigningKey(getSignInKey())
                .parseClaimsJws(token)
                .getBody();

        return claims.getExpiration();
    }

    // Checks whether the token is valid and was issued by this server.
    public boolean validate(String token) {
        try {
            Jwts.parser().setSigningKey(getSignInKey()).parseClaimsJws(token);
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
