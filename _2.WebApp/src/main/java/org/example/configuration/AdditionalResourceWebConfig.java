package org.example.configuration;

import org.example.storage.StorageProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;

/** Serves uploaded images at /images/** from the same folder the storage saves them to (store.location). */
@Configuration
public class AdditionalResourceWebConfig implements WebMvcConfigurer {
    private final String uploadsLocation;

    public AdditionalResourceWebConfig(StorageProperties storage) {
        this.uploadsLocation = resourceLocation(storage.getLocation());
    }

    @Override
    public void addResourceHandlers(final ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/images/**").addResourceLocations(uploadsLocation);
    }

    /**
     * A file: URL for the folder, relative paths resolved against the working directory as the storage does.
     * Path.toUri gives forward slashes on Windows too; the trailing slash marks it as a folder even before
     * it exists (without it Spring would look up "uploading" + file name as a sibling).
     */
    static String resourceLocation(String folder) {
        var uri = Path.of(folder).toAbsolutePath().normalize().toUri().toString();
        return uri.endsWith("/") ? uri : uri + "/";
    }
}
