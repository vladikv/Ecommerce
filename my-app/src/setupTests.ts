import '@testing-library/jest-dom/vitest';
import {beforeEach} from "vitest";
import {store} from "./store";
import {AuthUserActionType} from "./entities/Auth.ts";

// In the app restoreSession() runs on load; tests start with that check already done.
beforeEach(() => {
    store.dispatch({type: AuthUserActionType.SESSION_CHECKED});
});

// jsdom does not implement scrolling; pages call it when the page number changes.
window.scrollTo = (() => {}) as typeof window.scrollTo;
