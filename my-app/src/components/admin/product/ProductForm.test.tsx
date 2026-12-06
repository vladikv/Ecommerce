import {fireEvent, screen, waitFor} from "@testing-library/react";
import {afterAll, beforeAll, describe, expect, it, vi} from "vitest";
import ProductForm from "./ProductForm.tsx";
import {renderWithProviders} from "../../../test/render.tsx";
import {ICategoryItem} from "../category/types.ts";

const categories = [
    {id: 1, name: "Phones"}, {id: 2, name: "Laptops"},
] as ICategoryItem[];

const images = [
    {id: 11, productId: 7, image: "a.webp"},
    {id: 12, productId: 7, image: "b.webp"},
];

describe("ProductForm", () => {
    // jsdom has no object URLs; the dropzone uses them for previews.
    beforeAll(() => {
        URL.createObjectURL = vi.fn(() => "blob:preview");
        URL.revokeObjectURL = vi.fn();
    });
    afterAll(() => { vi.restoreAllMocks(); });

    it("requires a name, a price, a category and at least one image when creating", async () => {
        const onSubmit = vi.fn();
        renderWithProviders(<ProductForm categories={categories} submitLabel="Create" onSubmit={onSubmit}/>);

        fireEvent.click(screen.getByRole("button", {name: "Create"}));

        expect(await screen.findByText("Name is required")).toBeInTheDocument();
        expect(screen.getByText("Price is required")).toBeInTheDocument();
        expect(screen.getByText("Choose a category", {selector: "p"})).toBeInTheDocument();
        expect(screen.getByText("At least one image is required")).toBeInTheDocument();
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it("submits name, price, category and picked files", async () => {
        const onSubmit = vi.fn().mockResolvedValue(undefined);
        renderWithProviders(<ProductForm categories={categories} submitLabel="Create" onSubmit={onSubmit}/>);

        fireEvent.change(screen.getByLabelText("Name"), {target: {value: "Pixel"}});
        fireEvent.change(screen.getByLabelText(/price/i), {target: {value: "499,99"}});
        fireEvent.change(screen.getByLabelText("Category"), {target: {value: "2"}});
        const photo = new File(["x"], "p.png", {type: "image/png"});
        fireEvent.change(document.getElementById("images")!, {target: {files: [photo]}});
        fireEvent.click(screen.getByRole("button", {name: "Create"}));

        await waitFor(() => expect(onSubmit).toHaveBeenCalled());
        expect(onSubmit.mock.calls[0][0]).toMatchObject({name: "Pixel", price: "499,99", categoryId: "2", images: [photo], removeImageIds: []});
    });

    it("when editing, removes chosen current images but not all of them", async () => {
        const onSubmit = vi.fn().mockResolvedValue(undefined);
        renderWithProviders(
            <ProductForm categories={categories} currentImages={images} submitLabel="Save" onSubmit={onSubmit}
                         initialValues={{name: "Pixel", description: "", price: "499", categoryId: "1", images: [], removeImageIds: []}}/>,
        );

        const removeButtons = screen.getAllByRole("button", {name: "Remove image"});
        expect(removeButtons).toHaveLength(2);
        fireEvent.click(removeButtons[0]);
        expect(screen.getAllByRole("button", {name: "Remove image"})).toHaveLength(1);

        fireEvent.click(screen.getByRole("button", {name: "Remove image"}));
        expect(await screen.findByText("At least one image is required")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", {name: "Save"}));
        await new Promise(r => setTimeout(r, 50));
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it("sends the ids of removed images", async () => {
        const onSubmit = vi.fn().mockResolvedValue(undefined);
        renderWithProviders(
            <ProductForm categories={categories} currentImages={images} submitLabel="Save" onSubmit={onSubmit}
                         initialValues={{name: "Pixel", description: "", price: "499", categoryId: "1", images: [], removeImageIds: []}}/>,
        );

        fireEvent.click(screen.getAllByRole("button", {name: "Remove image"})[1]);
        fireEvent.click(screen.getByRole("button", {name: "Save"}));

        await waitFor(() => expect(onSubmit).toHaveBeenCalled());
        expect(onSubmit.mock.calls[0][0].removeImageIds).toEqual([12]);
    });

    it.each([
        ["abc", "Enter a number with at most 2 decimals, e.g. 499.99"],
        ["9.999", "Enter a number with at most 2 decimals, e.g. 499.99"],
        ["-5", "Enter a number with at most 2 decimals, e.g. 499.99"],
        ["0", "Price must be greater than 0"],
    ])("rejects the price %s", async (price, message) => {
        renderWithProviders(<ProductForm categories={categories} submitLabel="Create" onSubmit={vi.fn()}/>);

        fireEvent.change(screen.getByLabelText(/price/i), {target: {value: price}});
        fireEvent.blur(screen.getByLabelText(/price/i));

        expect(await screen.findByText(message)).toBeInTheDocument();
    });
});
