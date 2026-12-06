export enum AuthUserActionType {
    LOGIN_USER = "AUTH_LOGIN_USER",
    LOGOUT_USER = "AUTH_LOGOUT_USER",
    /** The page-load session check finished (signed in or not). */
    SESSION_CHECKED = "AUTH_SESSION_CHECKED",
}

export interface IUser {
    sub: string;
    email: string;
    roles: string[];
}

/** Claims inside the JWT the backend issues (JwtService). */
export interface ITokenClaims extends IUser {
    /** Expiration, seconds since the epoch. */
    exp?: number;
}

export interface IAuthUser {
    isAuth: boolean;
    user?: IUser;
    /** False until the app has asked the server whether a session exists; guards wait for it. */
    ready: boolean;
}

export interface IRegister {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone: string;
}

export interface ILogin {
    email: string;
    password: string;
}

export interface ILoginResult {
    token: string;
}

export interface LoginSuccessAction {
    type: AuthUserActionType.LOGIN_USER,
    payload: IUser
}

export interface LogoutUserAction {
    type: AuthUserActionType.LOGOUT_USER
}

export interface SessionCheckedAction {
    type: AuthUserActionType.SESSION_CHECKED
}

export type AuthUserActions = LoginSuccessAction|LogoutUserAction|SessionCheckedAction;
