export interface ICategoryItem {
    id: number;
    name: string;
    description: string;
    /** Server-relative image paths in several sizes, e.g. "images/150_abc.webp". */
    imageAvatar: string;
    imageSmall: string;
    imageNormal: string;
    imageLarge: string;
}

export interface ICategoryFormValues {
    name: string;
    description: string;
    image: File | null;
}
