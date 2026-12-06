import {fireEvent, render, screen} from "@testing-library/react";
import {describe, expect, it, vi} from "vitest";
import Pagination from "./Pagination.tsx";
import {pageItems} from "../../utils/pagination.ts";

describe("pageItems", () => {
    it("lists every page when there are few", () => {
        expect(pageItems(1, 1)).toEqual([1]);
        expect(pageItems(2, 4)).toEqual([1, 2, 3, 4]);
    });

    it("collapses long gaps but not a single missing page", () => {
        expect(pageItems(5, 20)).toEqual([1, "…", 4, 5, 6, "…", 20]);
        expect(pageItems(3, 20)).toEqual([1, 2, 3, 4, "…", 20]);
        expect(pageItems(20, 20)).toEqual([1, "…", 19, 20]);
    });
});

describe("Pagination", () => {
    it("renders nothing for one page", () => {
        const {container} = render(<Pagination page={1} totalPages={1} onChange={vi.fn()}/>);
        expect(container).toBeEmptyDOMElement();
    });

    it("marks the current page and moves with the arrows", () => {
        const onChange = vi.fn();
        render(<Pagination page={1} totalPages={3} onChange={onChange}/>);

        expect(screen.getByRole("button", {name: "Page 1"})).toHaveAttribute("aria-current", "page");
        expect(screen.getByRole("button", {name: "Previous page"})).toBeDisabled();
        fireEvent.click(screen.getByRole("button", {name: "Next page"}));
        fireEvent.click(screen.getByRole("button", {name: "Page 3"}));
        expect(onChange.mock.calls).toEqual([[2], [3]]);
    });
});
