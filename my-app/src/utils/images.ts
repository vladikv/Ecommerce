import {APP_ENV} from "../env";

/** Sizes the backend generates for every uploaded image (see FileSystemStorageService). */
export type ImageSize = 32 | 150 | 300 | 600 | 1200;

/** URL of an uploaded image by its stored file name, e.g. imageUrl("abc.webp", 300). */
export const imageUrl = (fileName: string, size: ImageSize = 300): string =>
    `${APP_ENV.BASE_URL}/images/${size}_${fileName}`;

/** URL of a server-relative path the API already returns, e.g. "images/150_abc.webp". */
export const assetUrl = (path: string): string =>
    `${APP_ENV.BASE_URL}/${path.replace(/^\/+/, "")}`;
