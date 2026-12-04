export interface IProductImage {
    id: number;
    productId: number;
    image: string;
}

export interface IProductItem {
    id: number;
    name: string;
    description: string;
    categoryId: number;
    images: IProductImage[];
}
