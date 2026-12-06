import {fireEvent, screen} from "@testing-library/react";
import {afterEach, beforeEach, describe, expect, it} from "vitest";
import DefaultHeader from "./DefaultHeader.tsx";
import {endSession, startSession} from "../../../auth/session.ts";
import {adminToken, userToken} from "../../../test/token.ts";
import {renderWithProviders} from "../../../test/render.tsx";
import {store} from "../../../store";
import {CartActionType} from "../../../entities/Cart.ts";
import {fakeServer} from "../../../test/fakeServer.ts";

describe("DefaultHeader", () => {
    let server: ReturnType<typeof fakeServer>;
    beforeEach(() => { server = fakeServer(() => ({status: 204})); });
    afterEach(() => {
        server.restore();
        endSession();
    });

    it("shows Log in and Sign up to guests and hides admin links", () => {
        renderWithProviders(<DefaultHeader/>);
        expect(screen.getByRole("link", {name: /log in/i})).toBeInTheDocument();
        expect(screen.getByRole("link", {name: /sign up/i})).toBeInTheDocument();
        expect(screen.queryByRole("link", {name: /categories/i})).not.toBeInTheDocument();
        expect(screen.queryByRole("link", {name: /my orders/i})).not.toBeInTheDocument();
    });

    it("hides admin links from a regular user", () => {
        startSession(userToken());
        renderWithProviders(<DefaultHeader/>);
        expect(screen.getByText("user@gmail.com")).toBeInTheDocument();
        expect(screen.getByRole("link", {name: /my orders/i})).toHaveAttribute("href", "/orders");
        expect(screen.queryByRole("link", {name: /categories/i})).not.toBeInTheDocument();
        expect(screen.queryByRole("link", {name: /^orders$/i})).not.toBeInTheDocument();
    });

    it("shows admin links to an admin and logs out", () => {
        startSession(adminToken());
        renderWithProviders(<DefaultHeader/>);
        expect(screen.getByRole("link", {name: /categories/i})).toBeInTheDocument();
        expect(screen.getByRole("link", {name: /^orders$/i})).toHaveAttribute("href", "/admin/order/list");

        fireEvent.click(screen.getByRole("button", {name: /log out/i}));

        expect(store.getState().auth.isAuth).toBe(false);
        expect(screen.getByRole("link", {name: /log in/i})).toBeInTheDocument();
        // The server revokes the refresh token and clears the cookie.
        expect(server.calls.map(c => c.url)).toEqual(["/api/account/logout"]);
    });

    it("shows the number of items in the cart and forgets it on logout", () => {
        startSession(userToken());
        store.dispatch({type: CartActionType.SET_CART, payload: {items: [], totalQuantity: 3, totalPrice: 0}});
        renderWithProviders(<DefaultHeader/>);

        expect(screen.getByRole("link", {name: "Cart, 3 items"})).toHaveAttribute("href", "/cart");

        fireEvent.click(screen.getByRole("button", {name: /log out/i}));
        expect(screen.getByRole("link", {name: "Cart"})).toBeInTheDocument();
        expect(store.getState().cart.cart).toBeNull();
    });
});
