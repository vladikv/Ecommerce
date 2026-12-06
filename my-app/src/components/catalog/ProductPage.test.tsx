import {fireEvent, screen, waitFor} from "@testing-library/react";
import {Route, Routes, useLocation} from "react-router-dom";
import {AxiosError, AxiosHeaders} from "axios";
import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {endSession, startSession} from "../../auth/session.ts";
import {userToken} from "../../test/token.ts";
import ProductPage from "./ProductPage.tsx";
import http_common from "../../http_common.ts";
import {renderWithProviders} from "../../test/render.tsx";

vi.mock("../../http_common.ts", () => ({
    default: {get: vi.fn(), post: vi.fn(), defaults: {headers: {common: {}}}},
}));

const mockedGet = vi.mocked(http_common.get);
const mockedPost = vi.mocked(http_common.post);

const LoginProbe = () => {
    const {search} = useLocation();
    return <p>Login page{search}</p>;
};

const pixel = {
    id: 7, name: "Pixel", description: "Good camera", price: 499.99, categoryId: 1, categoryName: "Phones",
    images: [{id: 11, productId: 7, image: "a.webp"}, {id: 12, productId: 7, image: "b.webp"}],
};

const renderPage = (id = "7") => renderWithProviders(
    <Routes>
        <Route path="/products/:id" element={<ProductPage/>}/>
        <Route path="/login" element={<LoginProbe/>}/>
    </Routes>,
    {route: `/products/${id}`},
);

describe("ProductPage", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockedGet.mockResolvedValue({data: pixel});
    });
    afterEach(() => endSession());

    it("shows the product with a link back to its category", async () => {
        renderPage();

        expect(await screen.findByRole("heading", {name: "Pixel"})).toBeInTheDocument();
        expect(screen.getByText("Good camera")).toBeInTheDocument();
        expect(screen.getByText(/^499,99\s₴$/)).toBeInTheDocument();
        expect(mockedGet).toHaveBeenCalledWith("/api/products/7");
        const categoryLinks = screen.getAllByRole("link", {name: "Phones"});
        categoryLinks.forEach(l => expect(l).toHaveAttribute("href", "/products?category=1"));
        expect(screen.queryByRole("link", {name: /edit product/i})).not.toBeInTheDocument();
    });

    it("switches the main photo when a thumbnail is clicked", async () => {
        renderPage();

        const main = await screen.findByRole("img", {name: "Pixel"});
        expect(main.getAttribute("src")).toMatch(/600_a\.webp$/);

        fireEvent.click(screen.getByRole("button", {name: "Photo 2 of 2"}));

        expect(screen.getByRole("img", {name: "Pixel"}).getAttribute("src")).toMatch(/600_b\.webp$/);
        expect(screen.getByRole("button", {name: "Photo 2 of 2"})).toHaveAttribute("aria-pressed", "true");
    });

    it("shows 'not found' for a missing product", async () => {
        const config = {headers: new AxiosHeaders()};
        mockedGet.mockRejectedValue(new AxiosError("Not found", "ERR_BAD_REQUEST", config, {}, {
            status: 404, statusText: "", headers: {}, config, data: {status: 404, message: "Product with id 99 not found"},
        }));
        renderPage("99");

        expect(await screen.findByText("Product not found")).toBeInTheDocument();
        expect(screen.getByRole("link", {name: /back to catalog/i})).toHaveAttribute("href", "/products");
    });

    it("sends a guest to log in, and back to this product afterwards", async () => {
        renderPage();

        fireEvent.click(await screen.findByRole("button", {name: /add to cart/i}));

        expect(await screen.findByText("Login page?redirect=%2Fproducts%2F7")).toBeInTheDocument();
        expect(mockedPost).not.toHaveBeenCalled();
    });

    it("adds to the cart for a signed-in user and shows how many are in it", async () => {
        startSession(userToken());
        mockedPost.mockResolvedValue({data: {
            items: [{productId: 7, name: "Pixel", categoryName: "Phones", image: null, price: 499.99, quantity: 1, lineTotal: 499.99}],
            totalQuantity: 1, totalPrice: 499.99,
        }});
        renderPage();

        fireEvent.click(await screen.findByRole("button", {name: /add to cart/i}));

        await waitFor(() => expect(mockedPost).toHaveBeenCalledWith("/api/cart/items", {productId: 7, quantity: 1}));
        expect(await screen.findByText(/In your cart: 1/)).toBeInTheDocument();
        expect(screen.getByRole("link", {name: "View cart"})).toHaveAttribute("href", "/cart");
    });

    it("has no Add to cart for a product without a price", async () => {
        mockedGet.mockResolvedValue({data: {...pixel, price: 0}});
        renderPage();

        await screen.findByRole("heading", {name: "Pixel"});
        expect(screen.queryByRole("button", {name: /add to cart/i})).not.toBeInTheDocument();
    });
});
