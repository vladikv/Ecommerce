import {fireEvent, screen, waitFor} from "@testing-library/react";
import {Route, Routes} from "react-router-dom";
import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import CheckoutPage from "./CheckoutPage.tsx";
import http_common from "../../http_common.ts";
import {renderWithProviders} from "../../test/render.tsx";
import {endSession, startSession} from "../../auth/session.ts";
import {userToken} from "../../test/token.ts";
import {makeOrder} from "../../test/orders.ts";
import {store} from "../../store";

vi.mock("../../http_common.ts", () => ({
    default: {get: vi.fn(), post: vi.fn(), defaults: {headers: {common: {}}}},
}));

const mockedGet = vi.mocked(http_common.get);
const mockedPost = vi.mocked(http_common.post);

const cart = {
    items: [{productId: 7, name: "Pixel", categoryName: "Phones", image: null, price: 500, quantity: 2, lineTotal: 1000}],
    totalQuantity: 2, totalPrice: 1000,
};

const renderCheckout = () => renderWithProviders(
    <Routes>
        <Route path="/checkout" element={<CheckoutPage/>}/>
        <Route path="/orders/:id" element={<p>Order page</p>}/>
        <Route path="/cart" element={<p>Cart page</p>}/>
    </Routes>,
    {route: "/checkout"},
);

describe("CheckoutPage", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        startSession(userToken());
        mockedGet.mockImplementation(async (url: string) => url === "/api/cart"
            ? {data: cart}
            : {data: {email: "user@gmail.com", firstName: "Anna", lastName: "Koval", phone: "0671234567"}});
    });
    afterEach(() => endSession());

    it("fills in the name and phone from the account and shows the cart total", async () => {
        renderCheckout();

        await waitFor(() => expect(screen.getByLabelText("Recipient's full name")).toHaveValue("Anna Koval"));
        expect(screen.getByLabelText("Phone")).toHaveValue("0671234567");
        expect(screen.getByText("Pixel × 2")).toBeInTheDocument();
        expect(screen.getByTestId("checkout-total")).toHaveTextContent(/1\s000,00\s₴/);
    });

    it("validates the delivery details before sending", async () => {
        mockedGet.mockImplementation(async (url: string) => url === "/api/cart" ? {data: cart} : Promise.reject(new Error("no")));
        renderCheckout();

        fireEvent.change(await screen.findByLabelText("Phone"), {target: {value: "call me"}});
        fireEvent.click(screen.getByRole("button", {name: /place order/i}));

        expect(await screen.findByText("Name is required")).toBeInTheDocument();
        expect(screen.getByText("Phone is not valid")).toBeInTheDocument();
        expect(screen.getByText("Address is required")).toBeInTheDocument();
        expect(mockedPost).not.toHaveBeenCalled();
    });

    it("places the order, empties the cart and opens the order", async () => {
        mockedPost.mockResolvedValue({data: makeOrder(42)});
        renderCheckout();
        await waitFor(() => expect(screen.getByLabelText("Recipient's full name")).toHaveValue("Anna Koval"));

        fireEvent.change(screen.getByLabelText("Delivery address"), {target: {value: "Kyiv, Khreshchatyk 1"}});
        fireEvent.click(screen.getByRole("button", {name: /place order/i}));

        await waitFor(() => expect(mockedPost).toHaveBeenCalledWith("/api/orders", {
            fullName: "Anna Koval", phone: "0671234567", address: "Kyiv, Khreshchatyk 1", comment: "",
        }));
        expect(await screen.findByText("Order page")).toBeInTheDocument();
        expect(screen.getByText("Order #42 placed. Thank you!")).toBeInTheDocument();
        expect(store.getState().cart.cart?.totalQuantity).toBe(0);
    });

    it("goes back to the cart when there is nothing to order", async () => {
        mockedGet.mockImplementation(async (url: string) => url === "/api/cart"
            ? {data: {items: [], totalQuantity: 0, totalPrice: 0}}
            : Promise.reject(new Error("no")));
        renderCheckout();

        expect(await screen.findByText("Cart page")).toBeInTheDocument();
    });
});
