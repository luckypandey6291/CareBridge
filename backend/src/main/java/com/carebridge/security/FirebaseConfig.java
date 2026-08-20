package com.carebridge.security;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Configuration;

import jakarta.annotation.PostConstruct;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;

@Configuration
public class FirebaseConfig {

    private static final Logger log = LoggerFactory.getLogger(FirebaseConfig.class);

    @PostConstruct
    public void initFirebase() {
        if (!FirebaseApp.getApps().isEmpty()) {
            return;
        }

        try {
            InputStream serviceAccount = null;
            String credentialsJson = System.getenv("FIREBASE_CREDENTIALS_JSON");
            if (credentialsJson != null && !credentialsJson.trim().isEmpty()) {
                serviceAccount = new java.io.ByteArrayInputStream(credentialsJson.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            }

            if (serviceAccount == null) {
                String serviceAccountPath = System.getenv("FIREBASE_CONFIG_PATH");
                if (serviceAccountPath != null && !serviceAccountPath.trim().isEmpty()) {
                    File file = new File(serviceAccountPath);
                    if (file.exists()) {
                        serviceAccount = new FileInputStream(file);
                    }
                }
            }

            if (serviceAccount == null) {
                File localFile = new File("firebase-service-account.json");
                if (localFile.exists()) {
                    serviceAccount = new FileInputStream(localFile);
                }
            }

            if (serviceAccount == null) {
                serviceAccount = getClass().getClassLoader().getResourceAsStream("firebase-service-account.json");
            }

            if (serviceAccount != null) {
                FirebaseOptions options = FirebaseOptions.builder()
                        .setCredentials(GoogleCredentials.fromStream(serviceAccount))
                        .build();
                FirebaseApp.initializeApp(options);
                log.info("REAL Firebase Admin SDK initialized successfully with project credentials.");
            } else {
                log.warn("Firebase service account credentials not found.");
            }
        } catch (Exception e) {
            log.error("Could not initialize Firebase Admin SDK: {}", e.getMessage(), e);
        }
    }
}
