package com.carebridge.insurance;

import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.UUID;

@Service
public class FileStorageService {

    @Value("${carebridge.storage.upload-dir:./uploads}")
    private String uploadDir;

    private Path rootLocation;

    @PostConstruct
    public void init() {
        this.rootLocation = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.rootLocation);
        } catch (IOException e) {
            throw new RuntimeException("Could not initialize storage location", e);
        }
    }

    public String store(UUID userId, UUID documentId, MultipartFile file) {
        try {
            if (file.isEmpty()) {
                throw new IllegalArgumentException("Failed to store empty file.");
            }
            Path userDir = this.rootLocation.resolve("policies").resolve(userId.toString());
            Files.createDirectories(userDir);

            String filename = documentId.toString() + ".pdf";
            Path destinationFile = userDir.resolve(filename).normalize().toAbsolutePath();

            if (!destinationFile.getParent().equals(userDir.toAbsolutePath())) {
                throw new SecurityException("Cannot store file outside current directory.");
            }

            file.transferTo(destinationFile);
            return "policies/" + userId + "/" + filename;
        } catch (IOException e) {
            throw new RuntimeException("Failed to store file.", e);
        }
    }

    public byte[] load(String storagePath) {
        try {
            if (storagePath.contains("..")) {
                throw new SecurityException("Path traversal attempt detected.");
            }
            Path file = this.rootLocation.resolve(storagePath).normalize().toAbsolutePath();
            if (!file.startsWith(this.rootLocation)) {
                throw new SecurityException("Cannot read file outside current directory.");
            }
            return Files.readAllBytes(file);
        } catch (IOException e) {
            throw new RuntimeException("Could not read file", e);
        }
    }

    public void delete(String storagePath) {
        try {
            if (storagePath.contains("..")) {
                throw new SecurityException("Path traversal attempt detected.");
            }
            Path file = this.rootLocation.resolve(storagePath).normalize().toAbsolutePath();
            if (file.startsWith(this.rootLocation)) {
                Files.deleteIfExists(file);
            }
        } catch (IOException e) {
            throw new RuntimeException("Could not delete file", e);
        }
    }
}
