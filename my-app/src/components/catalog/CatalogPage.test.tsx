import {fireEvent, screen, waitFor} from "@testing-library/react";
import {Route, Routes, useLocation} from "react-router-dom";
import {beforeEach, describe, expect, it, vi} from "vitest";
import CatalogPage, {PAGE_SIZE} from "./CatalogPage.tsx";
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

type Params = { categoryId?: string; q?: string; sort?: string; page: number; size: number };
const page = (items: unknown[], extra: Partial<{ page: number; totalItems: number; totalPages: number }> = {}) => ({
    data: {items, page: 0, size: PAGE_SIZE, totalItems: items.length, totalPages: items.length ? 1 : 0, ...extra},
});

/** The params of the last product request. */
const lastProductParams = (): Params => {
    const calls = mockedGet.mock.calls.filter(([url]) => url === "/api/products");
    return (calls[calls.length - 1][1] as { params: Params }).params;
};

/** Prints the current URL so tests can check what ends up in the address bar. */
const Location = () => {
    const {search} = useLocation();
    return <output data-testid="search">{search}</output>;
};

const renderCatalog = (route = "/products") => renderWithProviders(
    <Routes><Route path="/products" element={<><CatalogPage/><Location/></>}/></Routes>,
    {route},
);

describe("CatalogPage", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockedGet.mockImplementation(async (url: string, config?: { params?: Params }) => {
            if (url === "/api/categories") return {data: [phones, laptops]};
            const p = config!.params!;
            if (p.categoryId === "2") return page([macbook]);
            if (p.q === "pix") return page([pixel]);
            if (p.q === "zzz") return page([]);
            return page([pixel, macbook]);
        });
    });

    it("shows the first page of products, newest first, with prices", async () => {
        renderCatalog();

        expect(await screen.findByRole("link", {name: /pixel/i})).toHaveAttribute("href", "/products/7");
        expect(screen.getByRole("link", {name: /pixel/i})).toHaveTextContent(/499,99\s₴/);
        expect(screen.getByRole("link", {name: /macbook/i})).toHaveTextContent("No price yet");
        expect(screen.getByText("2 products")).toBeInTheDocument();
        expect(lastProductParams()).toEqual({page: 0, size: PAGE_SIZE});
        expect(screen.queryByRole("navigation", {name: "Pagination"})).not.toBeInTheDocument();
    });

    it("filters by category and keeps it in the URL", async () => {
        renderCatalog();

        fireEvent.click(await screen.findByRole("button", {name: "Laptops"}));

        await waitFor(() => expect(screen.queryByRole("link", {name: /pixel/i})).not.toBeInTheDocument());
        expect(screen.getByRole("heading", {name: "Laptops"})).toBeInTheDocument();
        expect(screen.getByRole("button", {name: "Laptops"})).toHaveAttribute("aria-pressed", "true");
        expect(lastProductParams()).toMatchObject({categoryId: "2"});
        expect(screen.getByTestId("search")).toHaveTextContent("?category=2");
    });

    it("searches after typing pauses", async () => {
        renderCatalog();
        await screen.findByRole("link", {name: /macbook/i});

        fireEvent.change(screen.getByRole("searchbox", {name: "Search products"}), {target: {value: " pix "}});

        await waitFor(() => expect(screen.queryByRole("link", {name: /macbook/i})).not.toBeInTheDocument());
        expect(lastProductParams()).toMatchObject({q: "pix", page: 0});
        expect(screen.getByTestId("search")).toHaveTextContent("?q=pix");
        expect(screen.getByText(/1 product matching “pix”/)).toBeInTheDocument();
    });

    it("sends the chosen sort and starts again from page 1", async () => {
        renderCatalog("/products?page=2");
        await screen.findByRole("link", {name: /pixel/i});
        expect(lastProductParams()).toMatchObject({page: 1});

        fireEvent.change(screen.getByRole("combobox", {name: "Sort by"}), {target: {value: "price_asc"}});

        await waitFor(() => expect(lastProductParams()).toMatchObject({sort: "price_asc", page: 0}));
        expect(screen.getByTestId("search")).toHaveTextContent("?sort=price_asc");
    });

    it("pages through results", async () => {
        mockedGet.mockImplementation(async (url: string, config?: { params?: Params }) => {
            if (url === "/api/categories") return {data: []};
            const p = config!.params!.page;
            return page([p === 0 ? pixel : macbook], {page: p, totalItems: 13, totalPages: 2});
        });
        renderCatalog();
        await screen.findByRole("link", {name: /pixel/i});
        expect(screen.getByText("13 products")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", {name: "Next page"}));

        expect(await screen.findByRole("link", {name: /macbook/i})).toBeInTheDocument();
        expect(lastProductParams()).toMatchObject({page: 1});
        expect(screen.getByTestId("search")).toHaveTextContent("?page=2");
        expect(screen.getByRole("button", {name: "Page 2"})).toHaveAttribute("aria-current", "page");
    });

    it("reads all filters from the URL", async () => {
        renderCatalog("/products?category=1&q=pix&sort=name&page=3");

        await screen.findByRole("heading", {name: "Phones"});
        expect(lastProductParams()).toEqual({categoryId: "1", q: "pix", sort: "name", page: 2, size: PAGE_SIZE});
        expect(screen.getByRole("searchbox")).toHaveValue("pix");
        expect(screen.getByRole("combobox", {name: "Sort by"})).toHaveValue("name");
    });

    it("offers to clear filters when nothing is found", async () => {
        renderCatalog("/products?q=zzz&category=1");

        expect(await screen.findByText("Nothing found")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", {name: "Clear filters"}));

        expect(await screen.findByRole("link", {name: /macbook/i})).toBeInTheDocument();
        expect(screen.getByTestId("search")).toBeEmptyDOMElement();
        expect(screen.getByRole("searchbox")).toHaveValue("");
    });

    it("explains an old link to a page past the end", async () => {
        mockedGet.mockImplementation(async (url: string) =>
            url === "/api/categories" ? {data: []} : page([], {page: 8, totalItems: 13, totalPages: 2}));
        renderCatalog("/products?page=9");

        expect(await screen.findByText("This page is empty")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", {name: "Go to the first page"}));
        await waitFor(() => expect(lastProductParams()).toMatchObject({page: 0}));
    });
});
