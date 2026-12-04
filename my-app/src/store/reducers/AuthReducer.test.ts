import {describe, expect, it} from "vitest";
import {AuthReducer} from "./AuthReducer.ts";
import {AuthUserActionType} from "../../entities/Auth.ts";

const user = {sub: "1,a@b.c", email: "a@b.c", roles: ["admin"]};

describe("AuthReducer", () => {
    it("starts logged out", () => {
        expect(AuthReducer(undefined, {type: "@@INIT"} as never)).toEqual({isAuth: false, user: undefined});
    });

    it("logs in and out", () => {
        const loggedIn = AuthReducer(undefined, {type: AuthUserActionType.LOGIN_USER, payload: user});
        expect(loggedIn).toEqual({isAuth: true, user});
        expect(AuthReducer(loggedIn, {type: AuthUserActionType.LOGOUT_USER})).toEqual({isAuth: false, user: undefined});
    });
});
