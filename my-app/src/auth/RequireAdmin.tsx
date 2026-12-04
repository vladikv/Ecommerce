import {Navigate, Outlet, useLocation} from "react-router-dom";
import {useAuth} from "./useAuth.ts";
import {loginUrl} from "./session.ts";
import EmptyState from "../components/ui/EmptyState.tsx";
import {ButtonLink} from "../components/ui/Button.tsx";

/** Guards /admin/*: guests go to login (and come back), signed-in non-admins see "No access". */
const RequireAdmin = () => {
    const {isAuth, isAdmin} = useAuth();
    const location = useLocation();

    if (!isAuth) {
        return <Navigate to={loginUrl(location.pathname + location.search)} replace/>;
    }
    if (!isAdmin) {
        return (
            <EmptyState icon="shield-lock" title="No access"
                        description="This page is for administrators. Log in with an admin account to continue."
                        action={<ButtonLink to="/" variant="secondary">Back to home</ButtonLink>}/>
        );
    }
    return <Outlet/>;
};

export default RequireAdmin;
