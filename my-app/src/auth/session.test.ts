import {afterEach, describe, expect, it} from "vitest";
import {endSession, isTokenExpired, loginUrl, logout, refreshSession, restoreSession, safeRedirect, startSession} from "./session.ts";
import {adminToken, makeToken, userToken} from "../test/token.ts";
import {store} from "../store";
import http_common from "../http_common.ts";
import {AuthUserActionType} from "../entities/Auth.ts";
import {fakeServer} from "../test/fakeServer.ts";

const expired = makeToken({sub: "1,a@b.c", email: "a@b.c", roles: ["admin"], exp: Math.floor(Date.now() / 1000) - 60});

describe("session", () => {
    let server: ReturnType<typeof fakeServer> | undefined;
    afterEach(() => {
        server?.restore();
        server = undefined;
        endSession();
        localStorage.clear();
    });

    it("detects expired and unreadable tokens", () => {
        expect(isTokenExpired(adminToken())).toBe(false);
        expect(isTokenExpired(expired)).toBe(true);
        expect(isTokenExpired("garbage")).toBe(true);
    });

    it("startSession keeps the token in memory only, sets the header and the user; endSession undoes it", () => {
        const token = adminToken();
        startSession(token);
        expect(localStorage.token).toBeUndefined();
        expect(http_common.defaults.headers.common["Authorization"]).toBe(`Bearer ${token}`);
        expect(store.getState().auth).toMatchObject({isAuth: true, user: {email: "admin@gmail.com", roles: ["admin"]}});

        endSession();
        expect(http_common.defaults.headers.common["Authorization"]).toBeUndefined();
        expect(store.getState().auth.isAuth).toBe(false);
    });

    it("sends cookies with every request (the refresh token is one)", () => {
        expect(http_common.defaults.withCredentials).toBe(true);
    });

    it("restoreSession signs back in from the refresh cookie and removes a token left in localStorage", async () => {
        localStorage.token = expired;
        server = fakeServer(c => c.url === "/api/account/refresh" ? {status: 200, data: {token: userToken()}} : undefined);
        store.dispatch({type: AuthUserActionType.LOGOUT_USER});

        await restoreSession();

        expect(store.getState().auth).toMatchObject({isAuth: true, ready: true, user: {email: "user@gmail.com"}});
        expect(localStorage.token).toBeUndefined();
        expect(server.calls[0]).toMatchObject({method: "post", withCredentials: true});
    });

    it("restoreSession stays a guest when there is no session, and still marks the check done", async () => {
        server = fakeServer(() => ({status: 401}));

        await restoreSession();

        expect(store.getState().auth).toMatchObject({isAuth: false, ready: true});
    });

    it("parallel refreshes share one call: two calls with one cookie would look like theft", async () => {
        server = fakeServer(() => ({status: 200, data: {token: userToken()}}));

        const [a, b] = await Promise.all([refreshSession(), refreshSession()]);

        expect(a).toBe(b);
        expect(server.calls).toHaveLength(1);
    });

    it("logout forgets the session at once and tells the server", async () => {
        server = fakeServer(() => ({status: 204}));
        startSession(userToken());

        const done = logout();
        expect(store.getState().auth.isAuth).toBe(false);
        await done;

        expect(server.calls.map(c => c.url)).toEqual(["/api/account/logout"]);
    });

    it("logout still logs out when the server cannot be reached", async () => {
        server = fakeServer(() => ({status: 500}));
        startSession(userToken());

        await expect(logout()).resolves.toBeUndefined();
        expect(store.getState().auth.isAuth).toBe(false);
    });

    it("safeRedirect only allows paths on this site", () => {
        expect(safeRedirect("/admin/category/list?x=1")).toBe("/admin/category/list?x=1");
        expect(safeRedirect("//evil.com")).toBe("/");
        expect(safeRedirect("/\\evil.com")).toBe("/");
        expect(safeRedirect("https://evil.com")).toBe("/");
        expect(safeRedirect(null)).toBe("/");
    });

    it("loginUrl remembers where to come back", () => {
        expect(loginUrl("/admin/product/list")).toBe("/login?redirect=%2Fadmin%2Fproduct%2Flist");
        expect(loginUrl("/")).toBe("/login");
    });
});
