import {useEffect} from "react";
import {useLocation, useNavigate} from "react-router-dom";
import axios from "axios";
import http_common from "../http_common.ts";
import {store} from "../store";
import {endSession, loginUrl} from "./session.ts";
import {useToast} from "../components/ui/toast/useToast.ts";

/**
 * Reacts to auth errors from any request (expired access tokens were already refreshed by installSessionRefresh):
 * 401 for a signed-in request → the session is over: log out and go to login;
 * 403 → the user lacks the role: tell them.
 */
const AuthInterceptor = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const toast = useToast();
    const path = location.pathname + location.search;

    useEffect(() => {
        const id = http_common.interceptors.response.use(undefined, (err) => {
            const status = axios.isAxiosError(err) ? err.response?.status : undefined;
            const signedIn = axios.isAxiosError(err) && !!err.config?.headers?.Authorization && !err.config.skipAuthRefresh;
            if (status === 401 && (store.getState().auth.isAuth || signedIn)) {
                endSession();
                toast.info("Your session has expired. Please log in again.");
                navigate(loginUrl(path), {replace: true});
            } else if (status === 403) {
                toast.error("You don't have permission to do that.");
            }
            return Promise.reject(err);
        });
        return () => http_common.interceptors.response.eject(id);
    }, [navigate, toast, path]);

    return null;
};

export default AuthInterceptor;
