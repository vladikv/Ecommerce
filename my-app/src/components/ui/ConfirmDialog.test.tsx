import {fireEvent, render, screen} from "@testing-library/react";
import {describe, expect, it, vi} from "vitest";
import ConfirmDialog from "./ConfirmDialog.tsx";

const setup = (props: Partial<Parameters<typeof ConfirmDialog>[0]> = {}) => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<ConfirmDialog open title="Delete item?" message="Really?" onConfirm={onConfirm} onCancel={onCancel} {...props}/>);
    return {onConfirm, onCancel};
};

describe("ConfirmDialog", () => {
    it("renders nothing when closed", () => {
        setup({open: false});
        expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    });

    it("calls onConfirm from the confirm button", () => {
        const {onConfirm, onCancel} = setup();
        fireEvent.click(screen.getByRole("button", {name: "Delete"}));
        expect(onConfirm).toHaveBeenCalledOnce();
        expect(onCancel).not.toHaveBeenCalled();
    });

    it("cancels with the Cancel button and with Escape, and focuses Cancel first", () => {
        const {onCancel} = setup();
        expect(screen.getByRole("button", {name: "Cancel"})).toHaveFocus();
        fireEvent.click(screen.getByRole("button", {name: "Cancel"}));
        fireEvent.keyDown(document, {key: "Escape"});
        expect(onCancel).toHaveBeenCalledTimes(2);
    });

    it("cannot be cancelled or confirmed twice while loading", () => {
        const {onConfirm, onCancel} = setup({loading: true});
        fireEvent.keyDown(document, {key: "Escape"});
        fireEvent.click(screen.getByRole("button", {name: /delete/i}));
        expect(onCancel).not.toHaveBeenCalled();
        expect(onConfirm).not.toHaveBeenCalled();
    });
});
