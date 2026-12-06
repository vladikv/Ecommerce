import {afterEach, beforeEach, describe, expect, it} from "vitest";
import http_common from "../http_common.ts";
import {installSessionRefresh} from "./refreshInterceptor.ts";
import {endSession, startSession} from "./session.ts";
import {makeToken, userToken} from "../test/token.ts";
import {store} from "../store";
import {fakeServer} from "../test/fakeServer.ts";

const oldToken = makeToken({sub: "2,user@gmail.com", email: "user@gmail.com", roles: ["user"], exp: 1});
const freshToken = userToken();

describe("installSessionRefresh", () => {
    let uninstall: () => void;
    let server: ReturnType<typeof fakeServer>;

    beforeEach(() => { uninstall = installSessionRefresh(http_common); });
    afterEach(() => {
        uninstall();
        server.restore();
        endSession();
    });

    /** /api/orders accepts only the fresh token; /refresh answers with refreshStatus. */
    const serve = (refreshStatus: number) => fakeServer(c => {
        if (c.url === "/api/account/refresh") return refreshStatus === 200 ? {status: 200, data: {token: freshToken}} : {status: refreshStatus};
        if (c.url === "/api/orders") {
            return c.headers?.Authorization === `Bearer ${freshToken}` ? {status: 200, data: ["order"]} : {status: 401};
        }
        return undefined;
    });

    it("renews an expired access token and repeats the request once", async () => {
        server = serve(200);
        startSession(oldToken);

        const {data} = await http_common.get("/api/orders");

        expect(data).toEqual(["order"]);
        expect(server.calls.map(c => c.url)).toEqual(["/api/orders", "/api/account/refresh", "/api/orders"]);
        // Later requests use the new token straight away.
        expect(http_common.defaults.headers.common["Authorization"]).toBe(`Bearer ${freshToken}`);
    });

    it("requests failing together share one refresh", async () => {
        server = serve(200);
        startSession(oldToken);

        await Promise.all([http_common.get("/api/orders"), http_common.get("/api/orders")]);

        expect(server.calls.filter(c => c.url === "/api/account/refresh")).toHaveLength(1);
    });

    it("when the session is over, passes the 401 on and logs out", async () => {
        server = serve(401);
        startSession(oldToken);

        await expect(http_common.get("/api/orders")).rejects.toMatchObject({response: {status: 401}});
        expect(store.getState().auth.isAuth).toBe(false);
        expect(server.calls.filter(c => c.url === "/api/orders")).toHaveLength(1);
    });

    it("does not refresh for a guest", async () => {
        server = serve(200);

        await expect(http_common.get("/api/orders")).rejects.toMatchObject({response: {status: 401}});
        expect(server.calls.map(c => c.url)).toEqual(["/api/orders"]);
    });

    it("retries only once even if the new token is refused too", async () => {
        server = fakeServer(c => c.url === "/api/account/refresh" ? {status: 200, data: {token: freshToken}} : {status: 401});
        startSession(oldToken);

        await expect(http_common.get("/api/orders")).rejects.toMatchObject({response: {status: 401}});
        expect(server.calls.map(c => c.url)).toEqual(["/api/orders", "/api/account/refresh", "/api/orders"]);
    });
});
