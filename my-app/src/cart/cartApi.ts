import http_common from "../http_common.ts";
import {store} from "../store";
import {CartActionType, ICart} from "../entities/Cart.ts";

/** Every cart endpoint returns the whole cart after the change: keep it in Redux. */
const save = (cart: ICart): ICart => {
    store.dispatch({type: CartActionType.SET_CART, payload: cart});
    return cart;
};

export const loadCart = async (): Promise<ICart> =>
    save((await http_common.get<ICart>("/api/cart")).data);

export const addToCart = async (productId: number, quantity = 1): Promise<ICart> =>
    save((await http_common.post<ICart>("/api/cart/items", {productId, quantity})).data);

export const setCartQuantity = async (productId: number, quantity: number): Promise<ICart> =>
    save((await http_common.put<ICart>(`/api/cart/items/${productId}`, {quantity})).data);

export const removeFromCart = async (productId: number): Promise<ICart> =>
    save((await http_common.delete<ICart>(`/api/cart/items/${productId}`)).data);

export const clearCart = async (): Promise<ICart> =>
    save((await http_common.delete<ICart>("/api/cart")).data);
