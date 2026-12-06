import {fireEvent, screen, waitFor, within} from "@testing-library/react";
import {beforeEach, describe, expect, it, vi} from "vitest";
import ProductListPage from "./ProductListPage.tsx";
import http_common from "../../../../http_common.ts";
import {renderWithProviders} from "../../../../test/render.tsx";

vi.mock("../../../../http_common.ts", () => ({
    default: {get: vi.fn(), delete: vi.fn()},
}));

const mockedGet = vi.mocked(http_common.get);
const mockedDelete = vi.mocked(http_common.delete);

const pixel = {
    id: 7, name: "Pixel", description: "Phone", price: 499.99, categoryId: 1, categoryName: "Phones",
    images: [{id: 11, productId: 7, image: "a.webp"}],
};

describe("ProductListPage", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockedGet.mockResolvedValue({data: [pixel]});
    });

    it("shows products with their category and links to edit", async () => {
        renderWithProviders(<ProductListPage/>);

        expect(await screen.findByText("Pixel")).toBeInTheDocument();
        expect(screen.getByText("Phones")).toBeInTheDocument();
        expect(screen.getByText(/^499,99\s₴$/)).toBeInTheDocument();
        expect(screen.getByRole("link", {name: /edit/i})).toHaveAttribute("href", "/admin/product/edit/7");
        expect(screen.getByRole("link", {name: /new product/i})).toHaveAttribute("href", "/admin/product/create");
    });

    it("deletes a product after confirmation", async () => {
        mockedDelete.mockResolvedValue({});
        renderWithProviders(<ProductListPage/>);

        fireEvent.click(await screen.findByRole("button", {name: /delete/i}));
        fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", {name: "Delete"}));

        await waitFor(() => expect(mockedDelete).toHaveBeenCalledWith("/api/products/7"));
        expect(await screen.findByText("No products yet")).toBeInTheDocument();
    });
});
