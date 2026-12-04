import jwtDecode from "jwt-decode";
import http_common from "../http_common.ts";
import {store} from "../store";
import {AuthUserActionType, ITokenClaims, IUser} from "../entities/Auth.ts";

const decode = (token: string): ITokenClaims | null => {
    try {
        return jwtDecode<ITokenClaims>(token);
    } catch {
        return null;
    }
};

/** True when the token cannot be read or its exp is in the past. */
export const isTokenExpired = (token: string, now: number = Date.now()): boolean => {
    const claims = decode(token);
    if (!claims) return true;
    return claims.exp !== undefined && claims.exp * 1000 <= now;
};

/** Stores the token, sends it with every request and puts the user into Redux. */
export const startSession = (token: string): IUser => {
    const claims = decode(token);
    if (!claims) throw new Error("Invalid token");
    const user: IUser = {sub: claims.sub, email: claims.email, roles: claims.roles ?? []};
    localStorage.token = token;
    http_common.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    store.dispatch({type: AuthUserActionType.LOGIN_USER, payload: user});
    return user;
};

/** Logout: forgets the token everywhere. */
export const endSession = (): void => {
    localStorage.removeItem("token");
    delete http_common.defaults.headers.common["Authorization"];
    store.dispatch({type: AuthUserActionType.LOGOUT_USER});
};

/** On page load: restores a saved token unless it has expired. */
export const restoreSession = (): void => {
    const token: string | undefined = localStorage.token;
    if (!token) return;
    if (isTokenExpired(token)) {
        localStorage.removeItem("token");
        return;
    }
    startSession(token);
};

/**
 * Where to go after login: the ?redirect= path when it is a local one.
 * "//evil.com" or "https://..." would send the user to another site, so they are ignored.
 */
export const safeRedirect = (target: string | null | undefined, fallback = "/"): string =>
    target && target.startsWith("/") && !target.startsWith("//") && !target.startsWith("/\\") ? target : fallback;

/** Login URL that brings the user back to `path` afterwards. */
export const loginUrl = (path: string): string =>
    path === "/" || path.startsWith("/login") ? "/login" : `/login?redirect=${encodeURIComponent(path)}`;
