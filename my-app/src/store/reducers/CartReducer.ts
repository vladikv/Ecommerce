import {AuthUserActionType} from "../../entities/Auth.ts";
import {CartActionType, ICart, SetCartAction} from "../../entities/Cart.ts";

export interface ICartState {
    /** null until loaded, and for guests. */
    cart: ICart | null;
}

const initState: ICartState = {cart: null};

export const CartReducer = (state = initState, action: SetCartAction | { type: AuthUserActionType }): ICartState => {
    switch (action.type) {
        case CartActionType.SET_CART:
            return {cart: (action as SetCartAction).payload};
        // Another user may log in next on this browser: forget the cart.
        case AuthUserActionType.LOGOUT_USER:
            return initState;
    }
    return state;
};
