import {fireEvent, screen, waitFor, within} from "@testing-library/react";
import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import CartPage from "./CartPage.tsx";
import http_common from "../../http_common.ts";
import {renderWithProviders} from "../../test/render.tsx";
import {endSession, startSession} from "../../auth/session.ts";
import {userToken} from "../../test/token.ts";
import {ICart, ICartItem} from "../../entities/Cart.ts";

vi.mock("../../http_common.ts", () => ({
    default: {get: vi.fn(), put: vi.fn(), delete: vi.fn(), defaults: {headers: {common: {}}}},
}));

const mockedGet = vi.mocked(http_common.get);
const mockedPut = vi.mocked(http_common.put);
const mockedDelete = vi.mocked(http_common.delete);

const item = (productId: number, name: string, price: number, quantity: number): ICartItem => ({
    productId, name, categoryName: "Phones", image: null, price, quantity, lineTotal: price * quantity,
});
const cartOf = (...items: ICartItem[]): { data: ICart } => ({
    data: {
        items,
        totalQuantity: items.reduce((s, i) => s + i.quantity, 0),
        totalPrice: items.reduce((s, i) => s + i.lineTotal, 0),
    },
});

const pixel = item(7, "Pixel", 500, 2);
const macbook = item(8, "MacBook", 1200, 1);

describe("CartPage", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        startSession(userToken());
        mockedGet.mockResolvedValue(cartOf(pixel, macbook));
    });
    afterEach(() => endSession());

    it("lists the products with line totals and the cart total", async () => {
        renderWithProviders(<CartPage/>);

        expect(await screen.findByRole("link", {name: "Pixel"})).toHaveAttribute("href", "/products/7");
        expect(screen.getByText("3 items")).toBeInTheDocument();
        expect(screen.getByText(/^1\s000,00\s₴$/)).toBeInTheDocument();
        expect(screen.getByTestId("cart-total")).toHaveTextContent(/2\s200,00\s₴/);
        expect(mockedGet).toHaveBeenCalledWith("/api/cart");
        expect(screen.getByRole("link", {name: /checkout/i})).toHaveAttribute("href", "/checkout");
    });

    it("changes the quantity with the + and − buttons", async () => {
        mockedPut.mockResolvedValue(cartOf({...pixel, quantity: 3, lineTotal: 1500}, macbook));
        renderWithProviders(<CartPage/>);

        fireEvent.click(await screen.findByRole("button", {name: "One more Pixel"}));

        await waitFor(() => expect(mockedPut).toHaveBeenCalledWith("/api/cart/items/7", {quantity: 3}));
        expect(await screen.findByText("4 items")).toBeInTheDocument();
        // One piece can't go lower: remove the product instead.
        expect(screen.getByRole("button", {name: "One less MacBook"})).toBeDisabled();
    });

    it("removes a product", async () => {
        mockedDelete.mockResolvedValue(cartOf(macbook));
        renderWithProviders(<CartPage/>);

        fireEvent.click(await screen.findByRole("button", {name: "Remove Pixel"}));

        await waitFor(() => expect(mockedDelete).toHaveBeenCalledWith("/api/cart/items/7"));
        await waitFor(() => expect(screen.queryByRole("link", {name: "Pixel"})).not.toBeInTheDocument());
        expect(screen.getByText("1 item")).toBeInTheDocument();
    });

    it("clears the cart after confirmation", async () => {
        mockedDelete.mockResolvedValue(cartOf());
        renderWithProviders(<CartPage/>);

        fireEvent.click(await screen.findByRole("button", {name: /clear cart/i}));
        fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", {name: "Clear"}));

        await waitFor(() => expect(mockedDelete).toHaveBeenCalledWith("/api/cart"));
        expect(await screen.findByText("Your cart is empty")).toBeInTheDocument();
        expect(screen.getByRole("link", {name: /browse catalog/i})).toHaveAttribute("href", "/products");
    });

    it("shows the server's message when a change fails", async () => {
        mockedPut.mockRejectedValue(new Error("boom"));
        renderWithProviders(<CartPage/>);

        fireEvent.click(await screen.findByRole("button", {name: "One more Pixel"}));

        expect(await screen.findByText("Could not change the quantity")).toBeInTheDocument();
        expect(screen.getByText("3 items")).toBeInTheDocument();
    });
});
