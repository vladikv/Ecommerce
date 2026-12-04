import {render, screen, waitFor} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import {beforeEach, describe, expect, it, vi} from "vitest";
import CategoryListPage from "./CategoryListPage.tsx";
import http_common from "../../../../http_common.ts";

vi.mock("../../../../http_common.ts", () => ({
    default: {get: vi.fn(), delete: vi.fn()},
}));

const mockedGet = vi.mocked(http_common.get);

describe("CategoryListPage", () => {
    beforeEach(() => {
        mockedGet.mockResolvedValue({
            data: [{id: 5, name: "Phones", description: "Smartphones"}],
        });
    });

    it("loads categories from /api/categories and renders them", async () => {
        render(<MemoryRouter><CategoryListPage/></MemoryRouter>);

        expect(await screen.findByText("Phones")).toBeInTheDocument();
        expect(screen.getByText("Smartphones")).toBeInTheDocument();
        expect(mockedGet).toHaveBeenCalledWith("/api/categories");
    });

    it("links Create and Edit to the admin routes", async () => {
        render(<MemoryRouter><CategoryListPage/></MemoryRouter>);

        await waitFor(() => expect(screen.getByText("Edit")).toBeInTheDocument());
        expect(screen.getByText("Create").closest("a")).toHaveAttribute("href", "/admin/category/create");
        expect(screen.getByText("Edit").closest("a")).toHaveAttribute("href", "/admin/category/edit/5");
    });
});
