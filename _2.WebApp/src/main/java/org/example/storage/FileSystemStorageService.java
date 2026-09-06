package org.example.storage;

import net.coobird.thumbnailator.Thumbnails;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.*;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Base64;
import java.util.UUID;

@Service
public class FileSystemStorageService implements StorageService {
    private final Path rootLocation;

    public FileSystemStorageService(StorageProperties properties) {
        this.rootLocation = Paths.get(properties.getLocation());
    }

    @Override
    public void init() {
        try {
            if(!Files.exists(rootLocation))
                Files.createDirectories(rootLocation);
        }catch (IOException e) {
            throw new StorageException("Error creating folder", e);
        }
    }

    @Override
    public Resource loadAsResource(String filename) {
        try {
            Path file = rootLocation.resolve(filename);
            Resource resource = new UrlResource(file.toUri());
            if(resource.exists() || resource.isReadable())
                return resource;
            else
                throw new StorageException("Error reading file: "+filename);
        } catch(MalformedURLException e) {
            throw new StorageException("File not found: "+ filename, e);
        }
    }

    @Override
    public String save(String base64) {
        try {
            if(base64.isEmpty()) {
                throw new StorageException("Empty base64");
            }
            UUID uuid = UUID.randomUUID();
            String [] charArray = base64.split(","); // Splits image data into metadata and payload.
            String extension;
            System.out.println("-----------------"+ charArray[0]);
            switch (charArray[0]) {//check image's extension
                case "data:image/png;base64":
                    extension = "png";
                    break;
                default://should write cases for more images types
                    extension = "jpg";
                    break;
            }
            String randomFileName = uuid.toString()+"."+extension; // Builds a unique file name with extension.
            java.util.Base64.Decoder decoder = Base64.getDecoder(); // Creates a decoder instance.
            byte[] bytes = new byte[0]; // Creates a byte array.
            bytes = decoder.decode(charArray[1]); // Decodes Base64 into bytes.
            int [] imageSize = {32, 150, 300, 600, 1200}; // Image sizes.
            try (var byteStream = new ByteArrayInputStream(bytes)) {
                var image = ImageIO.read(byteStream);
                for(int size : imageSize){ // Creates an image for each configured size.
                    String directory= rootLocation.toString() +"/"+size+"_"+randomFileName; // Creates the output file path.
                    // My Example
                    // Creates a buffer for the resized image.
                    // Works like temporary in-memory storage.
                    BufferedImage newImg = ImageUtils.resizeImage(image,
                            extension=="jpg"? ImageUtils.IMAGE_JPEG : ImageUtils.IMAGE_PNG, size,size);
                    ByteArrayOutputStream byteArrayOutputStream = new ByteArrayOutputStream(); // Creates a stream.
                    // Writes the image to a stream to get the byte array.
                    ImageIO.write(newImg, extension, byteArrayOutputStream); // Writes the resized image to the buffer.
                    byte [] newBytes = byteArrayOutputStream.toByteArray(); // Gets bytes from the stream.
                    FileOutputStream out = new FileOutputStream(directory);
                    out.write(newBytes); // Saves bytes to the server file system.
                    out.close();
                }
            }

            return randomFileName;
        } catch (IOException e) {
            throw new StorageException("Error converting and saving base64", e);
        }
    }

    @Override
    public  void  removeFile(String removeFile){
        int [] imageSize = {32, 150, 300, 600, 1200};
        for (int size : imageSize) {
            Path filePath = load(size+"_"+removeFile);
            File file = new File(filePath.toString());
            if (file.delete()) {
                System.out.println(removeFile + " File deleted.");
            } else System.out.println(removeFile + " File not found.");
        }
    }

    @Override
    public Path load(String filename) {
        return rootLocation.resolve(filename);
    }

    @Override
    public String saveMultipartFile(MultipartFile file) {
        try {
            String extension="jpg";
            UUID uuid = UUID.randomUUID();
            String randomFileName = uuid.toString()+"."+extension; // Builds a unique file name with extension.
            byte[] bytes = new byte[0]; // Creates a byte array.
            bytes = file.getBytes(); // Reads bytes from the file.
            int [] imageSize = {32, 150, 300, 600, 1200}; // Image sizes.
            try (var byteStream = new ByteArrayInputStream(bytes)) {
                var image = ImageIO.read(byteStream);
                for(int size : imageSize){ // Creates an image for each configured size.
                    String directory= rootLocation.toString() +"/"+size+"_"+randomFileName; // Creates the output file path.
                    // My Example
                    // Creates a buffer for the resized image.
                    // Works like temporary in-memory storage.
                    BufferedImage newImg = ImageUtils.resizeImage(image,
                            extension=="jpg"? ImageUtils.IMAGE_JPEG : ImageUtils.IMAGE_PNG, size,size);
                    ByteArrayOutputStream byteArrayOutputStream = new ByteArrayOutputStream(); // Creates a stream.
                    // Writes the image to a stream to get the byte array.
                    ImageIO.write(newImg, extension, byteArrayOutputStream); // Writes the resized image to the buffer.
                    byte [] newBytes = byteArrayOutputStream.toByteArray(); // Gets bytes from the stream.
                    FileOutputStream out = new FileOutputStream(directory);
                    out.write(newBytes); // Saves bytes to the server file system.
                    out.close();
                }
            }

            return randomFileName;
        } catch (IOException e) {
            throw new StorageException("Error converting and saving base64", e);
        }
    }

    @Override
    public String saveByFormat(MultipartFile file, FileSaveFormat format) {
        try {
            String extension = format.name().toLowerCase();
            String randomFileName = UUID.randomUUID().toString()+"."+extension;
            int [] imageSize = {32, 150, 300, 600, 1200}; // Image sizes.
            BufferedImage bufferedImage = ImageIO.read(new ByteArrayInputStream(file.getBytes()));
            for(int size : imageSize) {
                String fileOutputSave = rootLocation.toString()+"/"+size+"_"+randomFileName;
                Thumbnails.of(bufferedImage)
                        .size(size, size)
                        .outputFormat(extension)
                        .toFile(fileOutputSave);
            }
            return randomFileName;
        }catch (IOException e) {
            throw new StorageException("Error converting image", e);
        }
    }
}
