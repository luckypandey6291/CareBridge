package com.carebridge.security;

import com.carebridge.user.User;
import com.carebridge.user.UserRepository;
import com.carebridge.user.UserRole;
import com.carebridge.user.UserStatus;
import com.google.firebase.FirebaseApp;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseToken;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class FirebaseAuthenticationFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(FirebaseAuthenticationFilter.class);

    private final UserRepository userRepository;

    @org.springframework.beans.factory.annotation.Value("${carebridge.auth.allow-dev-token:false}")
    private boolean allowDevToken;

    public FirebaseAuthenticationFilter(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");

        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7).trim();
            try {
                User user = resolveUserFromToken(token);
                if (user != null && user.getStatus() == UserStatus.ACTIVE) {
                    UserPrincipal principal = new UserPrincipal(user);
                    UsernamePasswordAuthenticationToken authentication =
                            new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());
                    SecurityContextHolder.getContext().setAuthentication(authentication);
                }
            } catch (Exception e) {
                log.error("Authentication failed: {}", e.getMessage());
                SecurityContextHolder.clearContext();
            }
        }

        filterChain.doFilter(request, response);
    }

    private User resolveUserFromToken(String token) throws Exception {
        String uid = null;
        String email = null;

        // Support Dev Mode Tokens ONLY when explicitly allowed (CAREBRIDGE_DEV_AUTH=true)
        if (token.startsWith("dev-token:")) {
            if (!allowDevToken) {
                log.warn("Attempted to use development token while CAREBRIDGE_DEV_AUTH=false. Request rejected.");
                throw new SecurityException("Development tokens are disabled in strict verification mode.");
            }
            email = token.substring(10).trim();
            uid = "dev-uid-" + email.replaceAll("[^a-zA-Z0-9]", "-");
        } else if (!FirebaseApp.getApps().isEmpty()) {
            FirebaseToken decodedToken = FirebaseAuth.getInstance().verifyIdToken(token);
            uid = decodedToken.getUid();
            email = decodedToken.getEmail();
        } else {
            log.error("Firebase Admin SDK is not initialized and development tokens are disabled.");
            throw new IllegalStateException("Firebase Admin SDK is not initialized. Unverified request rejected.");
        }

        if (uid == null) {
            return null;
        }

        final String finalUid = uid;
        final String finalEmail = (email != null && !email.trim().isEmpty()) ? email : uid + "@firebase.user";

        // Find existing user or auto-provision NEW user as PATIENT
        return userRepository.findByFirebaseUid(finalUid)
                .orElseGet(() -> {
                    log.info("Auto-provisioning new user for Firebase UID: {} with PATIENT role", finalUid);
                    User newUser = User.builder()
                            .firebaseUid(finalUid)
                            .email(finalEmail)
                            .role(UserRole.PATIENT)
                            .status(UserStatus.ACTIVE)
                            .build();
                    return userRepository.save(newUser);
                });
    }
}
