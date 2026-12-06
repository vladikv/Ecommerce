import {Navigate, Outlet, useLocation} from "react-router-dom";
import {useAuth} from "./useAuth.ts";
import {loginUrl} from "./session.ts";
import EmptyState from "../components/ui/EmptyState.tsx";
import {ButtonLink} from "../components/ui/Button.tsx";
import {PageSpinner} from "../components/ui/Spinner.tsx";

/** Guards /admin/*: guests go to login (and come back), signed-in non-admins see "No access". */
const RequireAdmin = () => {
    const {isAuth, isAdmin, ready} = useAuth();
    const location = useLocation();

    // After a reload the session is restored from the cookie; wait instead of bouncing to login.
    if (!ready) return <PageSpinner/>;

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
