import axios from 'axios';
import { APP_ENV } from './env';

declare module 'axios' {
    interface AxiosRequestConfig {
        /** Do not try to refresh the session when this request gets 401 (the refresh call itself). */
        skipAuthRefresh?: boolean;
        /** Set on the second attempt after a refresh, so a request is never retried twice. */
        retriedAfterRefresh?: boolean;
    }
}

const http_common = axios.create({
    baseURL: APP_ENV.BASE_URL,
    // Sends the HttpOnly refresh cookie to /api/account/refresh and /logout (the API is on another origin).
    withCredentials: true,
    headers: {
        "Content-type": "application/json"
    }
});

export default http_common;
