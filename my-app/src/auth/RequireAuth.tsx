import {Navigate, Outlet, useLocation} from "react-router-dom";
import {useAuth} from "./useAuth.ts";
import {loginUrl} from "./session.ts";
import {PageSpinner} from "../components/ui/Spinner.tsx";

/** Guards pages for signed-in users (cart, orders): guests go to login and come back afterwards. */
const RequireAuth = () => {
    const {isAuth, ready} = useAuth();
    const location = useLocation();
    // After a reload the session is restored from the cookie; wait instead of bouncing to login.
    if (!ready) return <PageSpinner/>;
    return isAuth ? <Outlet/> : <Navigate to={loginUrl(location.pathname + location.search)} replace/>;
};

export default RequireAuth;
