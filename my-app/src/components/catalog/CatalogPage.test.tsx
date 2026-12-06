import {fireEvent, screen, waitFor} from "@testing-library/react";
import {beforeEach, describe, expect, it, vi} from "vitest";
import CatalogPage from "./CatalogPage.tsx";
import http_common from "../../http_common.ts";
import {renderWithProviders} from "../../test/render.tsx";

vi.mock("../../http_common.ts", () => ({
    default: {get: vi.fn()},
}));

const mockedGet = vi.mocked(http_common.get);

const phones = {id: 1, name: "Phones", description: "", imageAvatar: "", imageSmall: "", imageNormal: "", imageLarge: ""};
const laptops = {...phones, id: 2, name: "Laptops"};
const pixel = {
    id: 7, name: "Pixel", description: "Good camera", price: 499.99, categoryId: 1, categoryName: "Phones",
    images: [{id: 11, productId: 7, image: "a.webp"}],
};
const macbook = {id: 8, name: "MacBook", description: "", price: 0, categoryId: 2, categoryName: "Laptops", images: []};

describe("CatalogPage", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockedGet.mockImplementation(async (url: string, config?: { params?: { categoryId?: string } }) => {
            if (url === "/api/categories") return {data: [phones, laptops]};
            if (config?.params?.categoryId === "2") return {data: [macbook]};
            return {data: [pixel, macbook]};
        });
    });

    it("shows all products, each linking to its page", async () => {
        renderWithProviders(<CatalogPage/>);

        expect(await screen.findByRole("link", {name: /pixel/i})).toHaveAttribute("href", "/products/7");
        expect(screen.getByRole("link", {name: /macbook/i})).toHaveAttribute("href", "/products/8");
        expect(screen.getByText("2 products")).toBeInTheDocument();
        expect(screen.getByRole("link", {name: /pixel/i})).toHaveTextContent(/499,99\s₴/);
        expect(screen.getByRole("link", {name: /macbook/i})).toHaveTextContent("No price yet");
        expect(mockedGet).toHaveBeenCalledWith("/api/products", {params: undefined});
    });

    it("filters by category when a chip is clicked", async () => {
        renderWithProviders(<CatalogPage/>);

        fireEvent.click(await screen.findByRole("button", {name: "Laptops"}));

        await waitFor(() => expect(screen.queryByRole("link", {name: /pixel/i})).not.toBeInTheDocument());
        expect(screen.getByRole("link", {name: /macbook/i})).toBeInTheDocument();
        expect(screen.getByRole("heading", {name: "Laptops"})).toBeInTheDocument();
        expect(screen.getByRole("button", {name: "Laptops"})).toHaveAttribute("aria-pressed", "true");
        expect(mockedGet).toHaveBeenCalledWith("/api/products", {params: {categoryId: "2"}});
    });

    it("reads the category from the URL", async () => {
        renderWithProviders(<CatalogPage/>, {route: "/products?category=2"});

        expect(await screen.findByRole("link", {name: /macbook/i})).toBeInTheDocument();
        expect(screen.queryByRole("link", {name: /pixel/i})).not.toBeInTheDocument();
    });

    it("shows an empty state when there are no products", async () => {
        mockedGet.mockImplementation(async (url: string) => ({data: url === "/api/categories" ? [] : []}));
        renderWithProviders(<CatalogPage/>);

        expect(await screen.findByText("No products here yet")).toBeInTheDocument();
    });
});
