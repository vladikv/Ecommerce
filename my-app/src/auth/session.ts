import jwtDecode from "jwt-decode";
import http_common from "../http_common.ts";
import {store} from "../store";
import {AuthUserActionType, ILoginResult, ITokenClaims, IUser} from "../entities/Auth.ts";

/**
 * Sessions: the backend keeps a long-lived refresh token in an HttpOnly cookie that scripts cannot read.
 * The short-lived access token lives only in memory here (not in localStorage), so an XSS bug
 * cannot carry a session away. After a page reload, restoreSession() gets a new one with the cookie.
 */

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

/** Sends the access token with every request and puts the user into Redux. */
export const startSession = (token: string): IUser => {
    const claims = decode(token);
    if (!claims) throw new Error("Invalid token");
    const user: IUser = {sub: claims.sub, email: claims.email, roles: claims.roles ?? []};
    http_common.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    store.dispatch({type: AuthUserActionType.LOGIN_USER, payload: user});
    return user;
};

/** Forgets the session in this tab only (the server-side session is untouched). */
export const endSession = (): void => {
    delete http_common.defaults.headers.common["Authorization"];
    store.dispatch({type: AuthUserActionType.LOGOUT_USER});
};

/**
 * Logout: this tab forgets the session at once; the server revokes the refresh token and clears the cookie.
 * If that call fails (offline), the tab is still logged out and the cookie expires on its own.
 */
export const logout = (): Promise<void> => {
    const request = http_common.post("/api/account/logout", undefined, {skipAuthRefresh: true})
        .then(() => undefined, () => undefined);
    endSession();
    return request;
};

let refreshing: Promise<string> | null = null;

/**
 * Trades the refresh cookie for a new access token (the cookie is replaced too).
 * Requests that fail at the same moment share one call: two parallel refreshes with
 * the same cookie would look like a stolen token to the server.
 * Rejects (and ends the session) when the server says the session is over.
 */
export const refreshSession = (): Promise<string> => {
    if (!refreshing) {
        refreshing = http_common.post<ILoginResult>("/api/account/refresh", undefined, {skipAuthRefresh: true})
            .then(({data}) => {
                startSession(data.token);
                return data.token;
            })
            .catch(err => {
                endSession();
                throw err;
            })
            .finally(() => {
                refreshing = null;
            });
    }
    return refreshing;
};

/** On page load: signs back in from the refresh cookie, if there is a session. Guards wait for this. */
export const restoreSession = async (): Promise<void> => {
    // Tokens used to be kept in localStorage; never leave one behind.
    localStorage.removeItem("token");
    try {
        await refreshSession();
    } catch {
        // No session (or it ended): stay a guest.
    } finally {
        store.dispatch({type: AuthUserActionType.SESSION_CHECKED});
    }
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
