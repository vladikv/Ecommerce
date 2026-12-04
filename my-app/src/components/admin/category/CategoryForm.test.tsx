import {fireEvent, screen, waitFor} from "@testing-library/react";
import {describe, expect, it, vi} from "vitest";
import CategoryForm from "./CategoryForm.tsx";
import {renderWithProviders} from "../../../test/render.tsx";

describe("CategoryForm", () => {
    it("requires name, description and image when creating", async () => {
        const onSubmit = vi.fn();
        renderWithProviders(<CategoryForm submitLabel="Create" onSubmit={onSubmit}/>);

        fireEvent.click(screen.getByRole("button", {name: "Create"}));

        expect(await screen.findByText("Name is required")).toBeInTheDocument();
        expect(screen.getByText("Description is required")).toBeInTheDocument();
        expect(screen.getByText("Image is required")).toBeInTheDocument();
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it("rejects a duplicate name, ignoring case", async () => {
        renderWithProviders(<CategoryForm submitLabel="Create" takenNames={["Phones"]} onSubmit={vi.fn()}/>);

        const name = screen.getByLabelText("Name");
        fireEvent.change(name, {target: {value: "phones"}});
        fireEvent.blur(name);

        expect(await screen.findByText("A category with this name already exists")).toBeInTheDocument();
    });

    it("keeps the current image when editing without a new one", async () => {
        const onSubmit = vi.fn().mockResolvedValue(undefined);
        renderWithProviders(
            <CategoryForm submitLabel="Save" currentImageUrl="http://x/images/300_a.webp"
                          initialValues={{name: "Phones", description: "Smartphones", image: null}}
                          onSubmit={onSubmit}/>,
        );

        expect(screen.getByAltText("Selected")).toHaveAttribute("src", "http://x/images/300_a.webp");
        fireEvent.click(screen.getByRole("button", {name: "Save"}));

        await waitFor(() => expect(onSubmit).toHaveBeenCalled());
        expect(onSubmit.mock.calls[0][0]).toEqual({name: "Phones", description: "Smartphones", image: null});
    });
});
