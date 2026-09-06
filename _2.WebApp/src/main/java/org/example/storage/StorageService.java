package org.example.storage;

import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Path;

public interface StorageService {
    void init();

    Resource loadAsResource(String filename);

    @Deprecated
    String save(String base64);

    void  removeFile(String removeFile);

    Path load(String filename);

    @Deprecated
    String saveMultipartFile(MultipartFile file);

    String saveByFormat(MultipartFile file, FileSaveFormat format);
}
