import {fireEvent, screen, waitFor, within} from "@testing-library/react";
import {beforeEach, describe, expect, it, vi} from "vitest";
import CategoryListPage from "./CategoryListPage.tsx";
import http_common from "../../../../http_common.ts";
import {renderWithProviders} from "../../../../test/render.tsx";

vi.mock("../../../../http_common.ts", () => ({
    default: {get: vi.fn(), delete: vi.fn()},
}));

const mockedGet = vi.mocked(http_common.get);
const mockedDelete = vi.mocked(http_common.delete);

const phones = {id: 5, name: "Phones", description: "Smartphones", imageSmall: "images/150_p.webp"};

describe("CategoryListPage", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockedGet.mockResolvedValue({data: [phones]});
    });

    it("loads categories from /api/categories and renders them", async () => {
        renderWithProviders(<CategoryListPage/>);

        expect(await screen.findByText("Phones")).toBeInTheDocument();
        expect(screen.getByText("Smartphones")).toBeInTheDocument();
        expect(mockedGet).toHaveBeenCalledWith("/api/categories");
    });

    it("links New category and Edit to the admin routes", async () => {
        renderWithProviders(<CategoryListPage/>);

        expect(await screen.findByRole("link", {name: /edit/i})).toHaveAttribute("href", "/admin/category/edit/5");
        expect(screen.getByRole("link", {name: /new category/i})).toHaveAttribute("href", "/admin/category/create");
    });

    it("shows an empty state when there are no categories", async () => {
        mockedGet.mockResolvedValue({data: []});
        renderWithProviders(<CategoryListPage/>);

        expect(await screen.findByText("No categories yet")).toBeInTheDocument();
    });

    it("deletes a category only after confirmation", async () => {
        mockedDelete.mockResolvedValue({});
        renderWithProviders(<CategoryListPage/>);

        fireEvent.click(await screen.findByRole("button", {name: /delete/i}));
        const dialog = screen.getByRole("alertdialog");
        expect(mockedDelete).not.toHaveBeenCalled();

        fireEvent.click(within(dialog).getByRole("button", {name: "Delete"}));

        await waitFor(() => expect(mockedDelete).toHaveBeenCalledWith("/api/categories/5"));
        expect(await screen.findByText('Category "Phones" deleted')).toBeInTheDocument();
        expect(screen.queryByText("Smartphones")).not.toBeInTheDocument();
    });
});
