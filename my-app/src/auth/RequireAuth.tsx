import {Navigate, Outlet, useLocation} from "react-router-dom";
import {useAuth} from "./useAuth.ts";
import {loginUrl} from "./session.ts";

/** Guards pages for signed-in users (cart, orders): guests go to login and come back afterwards. */
const RequireAuth = () => {
    const {isAuth} = useAuth();
    const location = useLocation();
    return isAuth ? <Outlet/> : <Navigate to={loginUrl(location.pathname + location.search)} replace/>;
};

export default RequireAuth;
