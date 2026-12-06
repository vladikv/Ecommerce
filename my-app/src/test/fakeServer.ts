import {AxiosAdapter, AxiosError, AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig} from "axios";
import http_common from "../http_common.ts";

export type Route = (config: AxiosRequestConfig) => { status: number, data?: unknown } | undefined;

/**
 * Replaces the network under the real http_common (interceptors included) with a function.
 * Returns the requests it saw and a restore function.
 */
export const fakeServer = (route: Route) => {
    const original = http_common.defaults.adapter;
    const calls: InternalAxiosRequestConfig[] = [];
    const adapter: AxiosAdapter = async config => {
        calls.push(config);
        const answer = route(config) ?? {status: 404};
        const response: AxiosResponse = {
            data: answer.data, status: answer.status, statusText: "", headers: {}, config,
        };
        if (answer.status >= 400) {
            throw new AxiosError(`Request failed with status code ${answer.status}`, "ERR_BAD_RESPONSE", config, null, response);
        }
        return response;
    };
    http_common.defaults.adapter = adapter;
    return {
        calls,
        restore: () => { http_common.defaults.adapter = original; },
    };
};
