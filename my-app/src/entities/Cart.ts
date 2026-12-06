/** One product in the cart, as the backend's CartItemDTO returns it. */
export interface ICartItem {
    productId: number;
    name: string;
    categoryName: string;
    /** Cover file name (build the URL with imageUrl()), or null if the product has no photo. */
    image: string | null;
    price: number;
    quantity: number;
    lineTotal: number;
}

export interface ICart {
    items: ICartItem[];
    /** Pieces in total, for the header badge. */
    totalQuantity: number;
    totalPrice: number;
}

/** The backend's limit per product (CartService.MAX_QUANTITY). */
export const MAX_QUANTITY = 99;

export enum CartActionType {
    SET_CART = "CART_SET",
}

export interface SetCartAction {
    type: CartActionType.SET_CART;
    payload: ICart | null;
}
