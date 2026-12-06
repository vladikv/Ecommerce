import {fireEvent, screen} from "@testing-library/react";
import {Route, Routes} from "react-router-dom";
import {AxiosError, AxiosHeaders} from "axios";
import {beforeEach, describe, expect, it, vi} from "vitest";
import ProductPage from "./ProductPage.tsx";
import http_common from "../../http_common.ts";
import {renderWithProviders} from "../../test/render.tsx";

vi.mock("../../http_common.ts", () => ({
    default: {get: vi.fn()},
}));

const mockedGet = vi.mocked(http_common.get);

const pixel = {
    id: 7, name: "Pixel", description: "Good camera", price: 499.99, categoryId: 1, categoryName: "Phones",
    images: [{id: 11, productId: 7, image: "a.webp"}, {id: 12, productId: 7, image: "b.webp"}],
};

const renderPage = (id = "7") => renderWithProviders(
    <Routes><Route path="/products/:id" element={<ProductPage/>}/></Routes>,
    {route: `/products/${id}`},
);

describe("ProductPage", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockedGet.mockResolvedValue({data: pixel});
    });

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
});
