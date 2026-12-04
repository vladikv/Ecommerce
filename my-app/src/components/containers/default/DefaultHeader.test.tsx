import {fireEvent, screen} from "@testing-library/react";
import {afterEach, describe, expect, it} from "vitest";
import DefaultHeader from "./DefaultHeader.tsx";
import {endSession, startSession} from "../../../auth/session.ts";
import {adminToken, userToken} from "../../../test/token.ts";
import {renderWithProviders} from "../../../test/render.tsx";
import {store} from "../../../store";

describe("DefaultHeader", () => {
    afterEach(() => endSession());

    it("shows Log in and Sign up to guests and hides admin links", () => {
        renderWithProviders(<DefaultHeader/>);
        expect(screen.getByRole("link", {name: /log in/i})).toBeInTheDocument();
        expect(screen.getByRole("link", {name: /sign up/i})).toBeInTheDocument();
        expect(screen.queryByRole("link", {name: /categories/i})).not.toBeInTheDocument();
    });

    it("hides admin links from a regular user", () => {
        startSession(userToken());
        renderWithProviders(<DefaultHeader/>);
        expect(screen.getByText("user@gmail.com")).toBeInTheDocument();
        expect(screen.queryByRole("link", {name: /categories/i})).not.toBeInTheDocument();
    });

    it("shows admin links to an admin and logs out", () => {
        startSession(adminToken());
        renderWithProviders(<DefaultHeader/>);
        expect(screen.getByRole("link", {name: /categories/i})).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", {name: /log out/i}));

        expect(store.getState().auth.isAuth).toBe(false);
        expect(localStorage.token).toBeUndefined();
        expect(screen.getByRole("link", {name: /log in/i})).toBeInTheDocument();
    });
});
