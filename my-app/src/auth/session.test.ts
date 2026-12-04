import {afterEach, describe, expect, it} from "vitest";
import {endSession, isTokenExpired, loginUrl, restoreSession, safeRedirect, startSession} from "./session.ts";
import {adminToken, makeToken} from "../test/token.ts";
import {store} from "../store";
import http_common from "../http_common.ts";

const expired = makeToken({sub: "1,a@b.c", email: "a@b.c", roles: ["admin"], exp: Math.floor(Date.now() / 1000) - 60});

describe("session", () => {
    afterEach(() => endSession());

    it("detects expired and unreadable tokens", () => {
        expect(isTokenExpired(adminToken())).toBe(false);
        expect(isTokenExpired(expired)).toBe(true);
        expect(isTokenExpired("garbage")).toBe(true);
    });

    it("startSession saves the token, sets the header and the user; endSession undoes it", () => {
        const token = adminToken();
        startSession(token);
        expect(localStorage.token).toBe(token);
        expect(http_common.defaults.headers.common["Authorization"]).toBe(`Bearer ${token}`);
        expect(store.getState().auth).toMatchObject({isAuth: true, user: {email: "admin@gmail.com", roles: ["admin"]}});

        endSession();
        expect(localStorage.token).toBeUndefined();
        expect(http_common.defaults.headers.common["Authorization"]).toBeUndefined();
        expect(store.getState().auth.isAuth).toBe(false);
    });

    it("restoreSession skips and removes an expired token", () => {
        localStorage.token = expired;
        restoreSession();
        expect(store.getState().auth.isAuth).toBe(false);
        expect(localStorage.token).toBeUndefined();
    });

    it("restoreSession logs back in with a valid token", () => {
        localStorage.token = adminToken();
        restoreSession();
        expect(store.getState().auth.isAuth).toBe(true);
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
