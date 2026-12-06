import { combineReducers } from "redux";
import { configureStore } from "@reduxjs/toolkit";
import thunk from "redux-thunk";
import { AuthReducer } from "./reducers/AuthReducer.ts";
import { CartReducer } from "./reducers/CartReducer.ts";

export const rootReducer = combineReducers({
    auth: AuthReducer,
    cart: CartReducer,
});

export const store = configureStore({
    reducer: rootReducer,
    devTools: true,
    middleware: [thunk],
});

export type RootState = ReturnType<typeof store.getState>;
