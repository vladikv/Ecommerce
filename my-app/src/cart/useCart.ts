import {useSelector} from "react-redux";
import {RootState} from "../store";

/** The signed-in user's cart from Redux (null until loaded); quantityOf(id) is 0 for products not in it. */
export const useCart = () => {
    const cart = useSelector((state: RootState) => state.cart.cart);
    return {
        cart,
        count: cart?.totalQuantity ?? 0,
        quantityOf: (productId: number) => cart?.items.find(i => i.productId === productId)?.quantity ?? 0,
    };
};
