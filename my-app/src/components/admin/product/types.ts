export interface IProductImage {
    id: number;
    productId: number;
    /** Stored file name; build the URL with imageUrl(). */
    image: string;
}

export interface IProductItem {
    id: number;
    name: string;
    description: string;
    categoryId: number;
    categoryName: string;
    images: IProductImage[];
}

export interface IProductFormValues {
    name: string;
    description: string;
    /** "" until a category is picked (value of the <select>). */
    categoryId: string;
    /** New files to upload. */
    images: File[];
    /** Ids of current images to delete (edit only). */
    removeImageIds: number[];
}

/**
 * Multipart body for POST/PUT /api/products. Lists repeat the same key
 * (images=..&images=..), which Spring binds to List<...>.
 */
export const toProductFormData = (values: IProductFormValues): FormData => {
    const data = new FormData();
    data.append("name", values.name.trim());
    data.append("description", values.description);
    data.append("categoryId", values.categoryId);
    values.images.forEach(file => data.append("images", file));
    values.removeImageIds.forEach(id => data.append("removeImageIds", String(id)));
    return data;
};
