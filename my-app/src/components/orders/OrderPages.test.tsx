import {fireEvent, screen, waitFor, within} from "@testing-library/react";
import {Route, Routes} from "react-router-dom";
import {AxiosError, AxiosHeaders} from "axios";
import {beforeEach, describe, expect, it, vi} from "vitest";
import MyOrdersPage from "./MyOrdersPage.tsx";
import OrderPage from "./OrderPage.tsx";
import http_common from "../../http_common.ts";
import {renderWithProviders} from "../../test/render.tsx";
import {makeOrder} from "../../test/orders.ts";

vi.mock("../../http_common.ts", () => ({
    default: {get: vi.fn(), post: vi.fn()},
}));

const mockedGet = vi.mocked(http_common.get);
const mockedPost = vi.mocked(http_common.post);

const notFound = () => {
    const config = {headers: new AxiosHeaders()};
    return new AxiosError("Not found", "ERR_BAD_REQUEST", config, {}, {
        status: 404, statusText: "", headers: {}, config, data: {status: 404, message: "Order with id 9 not found"},
    });
};

const renderOrder = (id = "42") => renderWithProviders(
    <Routes><Route path="/orders/:id" element={<OrderPage/>}/></Routes>, {route: `/orders/${id}`});

describe("MyOrdersPage", () => {
    beforeEach(() => { vi.clearAllMocks(); });

    it("lists the orders with status, items and total, each linking to its page", async () => {
        mockedGet.mockResolvedValue({data: [makeOrder(42), makeOrder(41, "DELIVERED")]});
        renderWithProviders(<MyOrdersPage/>);

        const first = await screen.findByRole("link", {name: /order #42/i});
        expect(first).toHaveAttribute("href", "/orders/42");
        expect(first).toHaveTextContent("New");
        expect(first).toHaveTextContent("Pixel, Old case");
        expect(first).toHaveTextContent(/1\s100,00\s₴/);
        expect(screen.getByRole("link", {name: /order #41/i})).toHaveTextContent("Delivered");
        expect(mockedGet).toHaveBeenCalledWith("/api/orders");
    });

    it("has an empty state", async () => {
        mockedGet.mockResolvedValue({data: []});
        renderWithProviders(<MyOrdersPage/>);
        expect(await screen.findByText("No orders yet")).toBeInTheDocument();
    });
});

describe("OrderPage", () => {
    beforeEach(() => { vi.clearAllMocks(); });

    it("shows the products, delivery details and total", async () => {
        mockedGet.mockResolvedValue({data: makeOrder(42)});
        renderOrder();

        expect(await screen.findByRole("heading", {name: "Order #42", level: 1})).toBeInTheDocument();
        expect(screen.getByRole("link", {name: "Pixel"})).toHaveAttribute("href", "/products/7");
        expect(screen.getByText("no longer sold")).toBeInTheDocument();
        expect(screen.getByText("Kyiv, Khreshchatyk 1")).toBeInTheDocument();
        expect(screen.getByText("Call first")).toBeInTheDocument();
        expect(screen.getByTestId("order-total")).toHaveTextContent(/1\s100,00\s₴/);
        expect(screen.queryByText("user@gmail.com")).not.toBeInTheDocument();
    });

    it("cancels a new order after confirmation", async () => {
        mockedGet.mockResolvedValue({data: makeOrder(42)});
        mockedPost.mockResolvedValue({data: makeOrder(42, "CANCELLED")});
        renderOrder();

        fireEvent.click(await screen.findByRole("button", {name: "Cancel order"}));
        fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", {name: "Cancel order"}));

        await waitFor(() => expect(mockedPost).toHaveBeenCalledWith("/api/orders/42/cancel"));
        expect(await screen.findByText("Cancelled")).toBeInTheDocument();
        expect(screen.queryByRole("button", {name: "Cancel order"})).not.toBeInTheDocument();
    });

    it("offers no cancel once shipped", async () => {
        mockedGet.mockResolvedValue({data: makeOrder(42, "SHIPPED")});
        renderOrder();

        expect(await screen.findByText("Shipped")).toBeInTheDocument();
        expect(screen.queryByRole("button", {name: "Cancel order"})).not.toBeInTheDocument();
    });

    it("says when the order does not exist (or is someone else's)", async () => {
        mockedGet.mockRejectedValue(notFound());
        renderOrder("9");
        expect(await screen.findByText("Order not found")).toBeInTheDocument();
    });
});
