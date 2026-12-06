import {AuthUserActions, AuthUserActionType, IAuthUser} from "../../entities/Auth.ts";

const initState: IAuthUser = {
    isAuth: false,
    user: undefined,
    ready: false,
};

export const AuthReducer = (state = initState, action: AuthUserActions): IAuthUser => {
    switch (action.type) {
        case AuthUserActionType.LOGIN_USER:
            return {isAuth: true, user: action.payload, ready: true};
        case AuthUserActionType.LOGOUT_USER:
            return {isAuth: false, user: undefined, ready: true};
        case AuthUserActionType.SESSION_CHECKED:
            return {...state, ready: true};
    }
    return state;
};
