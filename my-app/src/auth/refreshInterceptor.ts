import axios, {AxiosError, AxiosInstance} from "axios";
import {refreshSession} from "./session.ts";

/**
 * Access tokens live 15 minutes. When a signed-in request gets 401, get a new access token with the
 * refresh cookie and repeat the request once; the user never notices. If the session is over, the
 * original 401 goes on to AuthInterceptor, which sends the user to the login page.
 * Returns a function that removes the interceptor.
 */
export const installSessionRefresh = (client: AxiosInstance): (() => void) => {
    const id = client.interceptors.response.use(undefined, async (err: unknown) => {
        if (!axios.isAxiosError(err) || err.response?.status !== 401) throw err;
        const config = (err as AxiosError).config;
        // Only requests sent as a signed-in user: a guest has no session to refresh.
        if (!config || config.skipAuthRefresh || config.retriedAfterRefresh || !config.headers?.Authorization) throw err;

        let token: string;
        try {
            token = await refreshSession();
        } catch {
            throw err;
        }
        config.retriedAfterRefresh = true;
        config.headers.Authorization = `Bearer ${token}`;
        return client.request(config);
    });
    return () => client.interceptors.response.eject(id);
};
