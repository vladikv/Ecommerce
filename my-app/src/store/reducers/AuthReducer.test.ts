import {describe, expect, it} from "vitest";
import {AuthReducer} from "./AuthReducer.ts";
import {AuthUserActionType, IUser} from "../../entities/Auth.ts";

const user: IUser = {sub: "1,a@b.c", email: "a@b.c", roles: ["admin"]};

describe("AuthReducer", () => {
    it("starts logged out, waiting for the session check", () => {
        expect(AuthReducer(undefined, {type: "@@INIT"} as never)).toEqual({isAuth: false, user: undefined, ready: false});
    });

    it("logs in and out", () => {
        const loggedIn = AuthReducer(undefined, {type: AuthUserActionType.LOGIN_USER, payload: user});
        expect(loggedIn).toEqual({isAuth: true, user, ready: true});
        expect(AuthReducer(loggedIn, {type: AuthUserActionType.LOGOUT_USER})).toEqual({isAuth: false, user: undefined, ready: true});
    });

    it("marks the session check done without changing who is signed in", () => {
        const checked = AuthReducer(undefined, {type: AuthUserActionType.SESSION_CHECKED});
        expect(checked).toEqual({isAuth: false, user: undefined, ready: true});
    });
});
