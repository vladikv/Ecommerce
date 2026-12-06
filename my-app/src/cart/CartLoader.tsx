import {useEffect} from "react";
import {useAuth} from "../auth/useAuth.ts";
import {loadCart} from "./cartApi.ts";

/** Loads the cart whenever someone logs in (or the page opens with a saved session), for the header badge. */
const CartLoader = () => {
    const {isAuth, user} = useAuth();
    useEffect(() => {
        // A failure only leaves the badge empty; the cart page loads it again and shows the error.
        if (isAuth) loadCart().catch(() => undefined);
    }, [isAuth, user?.email]);
    return null;
};

export default CartLoader;
