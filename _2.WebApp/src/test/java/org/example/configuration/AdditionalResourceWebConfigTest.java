package org.example.configuration;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;

class AdditionalResourceWebConfigTest {

    @Test
    void relativeFolderResolvesAgainstTheWorkingDirectory() {
        var expected = Path.of("uploading").toAbsolutePath().toUri().toString();
        assertThat(AdditionalResourceWebConfig.resourceLocation("uploading"))
                .startsWith("file:")
                .startsWith(expected.endsWith("/") ? expected : expected + "/")
                .endsWith("uploading/");
    }

    @Test
    void absoluteFolderIsUsedAsIs(@TempDir Path dir) {
        assertThat(AdditionalResourceWebConfig.resourceLocation(dir.toString()))
                .isEqualTo(dir.toUri().toString());
    }

    @Test
    void alwaysEndsWithASlashEvenWhenTheFolderDoesNotExistYet(@TempDir Path dir) {
        var missing = dir.resolve("not-created-yet");
        assertThat(AdditionalResourceWebConfig.resourceLocation(missing.toString()))
                .isEqualTo(missing.toUri() + "/")
                .doesNotContain("\\");
    }
}
