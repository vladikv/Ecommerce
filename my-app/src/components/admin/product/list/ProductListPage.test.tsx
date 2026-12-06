import {fireEvent, screen, waitFor, within} from "@testing-library/react";
import {beforeEach, describe, expect, it, vi} from "vitest";
import ProductListPage, {ADMIN_PAGE_SIZE} from "./ProductListPage.tsx";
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
const galaxy = {...pixel, id: 8, name: "Galaxy", images: []};

const page = (items: unknown[], p = 0, totalItems = items.length) => ({
    data: {items, page: p, size: ADMIN_PAGE_SIZE, totalItems, totalPages: Math.ceil(totalItems / ADMIN_PAGE_SIZE)},
});

type Params = { q?: string; page: number; size: number };
const lastParams = (): Params => (mockedGet.mock.calls[mockedGet.mock.calls.length - 1][1] as { params: Params }).params;

describe("ProductListPage", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockedGet.mockResolvedValue(page([pixel]));
    });

    it("shows products with price and category, and links to edit", async () => {
        renderWithProviders(<ProductListPage/>);

        expect(await screen.findByText("Pixel")).toBeInTheDocument();
        expect(screen.getByText("Phones")).toBeInTheDocument();
        expect(screen.getByText(/^499,99\s₴$/)).toBeInTheDocument();
        expect(screen.getByText("1 in the store")).toBeInTheDocument();
        expect(screen.getByRole("link", {name: /edit/i})).toHaveAttribute("href", "/admin/product/edit/7");
        expect(screen.getByRole("link", {name: /new product/i})).toHaveAttribute("href", "/admin/product/create");
        expect(lastParams()).toEqual({page: 0, size: ADMIN_PAGE_SIZE});
    });

    it("deletes a product after confirmation and reloads the page", async () => {
        mockedDelete.mockResolvedValue({});
        renderWithProviders(<ProductListPage/>);

        fireEvent.click(await screen.findByRole("button", {name: /delete/i}));
        mockedGet.mockResolvedValue(page([]));
        fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", {name: "Delete"}));

        await waitFor(() => expect(mockedDelete).toHaveBeenCalledWith("/api/products/7"));
        expect(await screen.findByText("No products yet")).toBeInTheDocument();
    });

    it("searches and pages", async () => {
        mockedGet.mockImplementation(async (_url: string, config?: { params?: Params }) => {
            const {q, page: p} = config!.params!;
            if (q === "gal") return page([galaxy]);
            return page([p === 0 ? pixel : galaxy], p, ADMIN_PAGE_SIZE + 1);
        });
        renderWithProviders(<ProductListPage/>);
        await screen.findByText("Pixel");

        fireEvent.click(screen.getByRole("button", {name: "Page 2"}));
        expect(await screen.findByText("Galaxy")).toBeInTheDocument();
        expect(lastParams()).toMatchObject({page: 1});

        fireEvent.change(screen.getByRole("searchbox", {name: "Search products"}), {target: {value: "gal"}});
        await waitFor(() => expect(lastParams()).toEqual({q: "gal", page: 0, size: ADMIN_PAGE_SIZE}));
        expect(await screen.findByText("1 in the store")).toBeInTheDocument();
        expect(screen.queryByRole("navigation", {name: "Pagination"})).not.toBeInTheDocument();
    });

    it("steps back a page when the last product of the last page is deleted", async () => {
        mockedDelete.mockResolvedValue({});
        let total = ADMIN_PAGE_SIZE + 1;
        mockedGet.mockImplementation(async (_url: string, config?: { params?: Params }) => {
            const p = config!.params!.page;
            if (p === 1) return page(total > ADMIN_PAGE_SIZE ? [galaxy] : [], p, total);
            return page([pixel], p, total);
        });
        renderWithProviders(<ProductListPage/>);
        await screen.findByText("Pixel");
        fireEvent.click(screen.getByRole("button", {name: "Page 2"}));
        await screen.findByText("Galaxy");

        fireEvent.click(screen.getByRole("button", {name: /delete/i}));
        total = ADMIN_PAGE_SIZE;
        fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", {name: "Delete"}));

        expect(await screen.findByText("Pixel")).toBeInTheDocument();
        expect(lastParams()).toMatchObject({page: 0});
    });
});
