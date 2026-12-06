import {fireEvent, screen, waitFor, within} from "@testing-library/react";
import {Route, Routes} from "react-router-dom";
import {beforeEach, describe, expect, it, vi} from "vitest";
import AdminOrderListPage, {ADMIN_ORDERS_PAGE_SIZE} from "./AdminOrderListPage.tsx";
import AdminOrderPage from "./AdminOrderPage.tsx";
import http_common from "../../../http_common.ts";
import {renderWithProviders} from "../../../test/render.tsx";
import {makeOrder} from "../../../test/orders.ts";

vi.mock("../../../http_common.ts", () => ({
    default: {get: vi.fn(), put: vi.fn()},
}));

const mockedGet = vi.mocked(http_common.get);
const mockedPut = vi.mocked(http_common.put);

const page = (items: unknown[], totalItems = items.length) => ({
    data: {items, page: 0, size: ADMIN_ORDERS_PAGE_SIZE, totalItems, totalPages: Math.ceil(totalItems / ADMIN_ORDERS_PAGE_SIZE)},
});

const renderAdminOrder = () => renderWithProviders(
    <Routes><Route path="/admin/order/:id" element={<AdminOrderPage/>}/></Routes>, {route: "/admin/order/42"});

describe("AdminOrderListPage", () => {
    beforeEach(() => { vi.clearAllMocks(); });

    it("lists orders with customer, status and total", async () => {
        mockedGet.mockResolvedValue(page([makeOrder(42), makeOrder(41, "SHIPPED")]));
        renderWithProviders(<AdminOrderListPage/>);

        expect(await screen.findByRole("link", {name: "#42"})).toHaveAttribute("href", "/admin/order/42");
        expect(screen.getAllByText("user@gmail.com")).toHaveLength(2);
        expect(screen.getByText("2 in total")).toBeInTheDocument();
        expect(mockedGet).toHaveBeenCalledWith("/api/admin/orders", {params: {status: undefined, page: 0, size: ADMIN_ORDERS_PAGE_SIZE}});
    });

    it("filters by status", async () => {
        mockedGet.mockResolvedValue(page([makeOrder(42)]));
        renderWithProviders(<AdminOrderListPage/>);
        await screen.findByRole("link", {name: "#42"});

        mockedGet.mockResolvedValue(page([]));
        fireEvent.click(within(screen.getByRole("group", {name: "Filter by status"})).getByRole("button", {name: "Shipped"}));

        await waitFor(() => expect(mockedGet).toHaveBeenLastCalledWith("/api/admin/orders",
            {params: {status: "SHIPPED", page: 0, size: ADMIN_ORDERS_PAGE_SIZE}}));
        expect(await screen.findByText("No shipped orders")).toBeInTheDocument();
    });
});

describe("AdminOrderPage", () => {
    beforeEach(() => { vi.clearAllMocks(); });

    it("shows the customer and only the allowed status changes", async () => {
        mockedGet.mockResolvedValue({data: makeOrder(42)});
        renderAdminOrder();

        expect(await screen.findByText("user@gmail.com")).toBeInTheDocument();
        expect(screen.getByRole("button", {name: "Mark as shipped"})).toBeInTheDocument();
        expect(screen.getByRole("button", {name: "Cancel order"})).toBeInTheDocument();
        expect(screen.queryByRole("button", {name: "Mark as delivered"})).not.toBeInTheDocument();
    });

    it("moves the order on and offers the next step", async () => {
        mockedGet.mockResolvedValue({data: makeOrder(42)});
        mockedPut.mockResolvedValue({data: makeOrder(42, "SHIPPED")});
        renderAdminOrder();

        fireEvent.click(await screen.findByRole("button", {name: "Mark as shipped"}));

        await waitFor(() => expect(mockedPut).toHaveBeenCalledWith("/api/admin/orders/42/status", {status: "SHIPPED"}));
        expect(await screen.findByRole("button", {name: "Mark as delivered"})).toBeInTheDocument();
        expect(screen.getByText("Order #42: shipped")).toBeInTheDocument();
    });

    it("asks before cancelling, and a final status has no buttons", async () => {
        mockedGet.mockResolvedValue({data: makeOrder(42, "SHIPPED")});
        mockedPut.mockResolvedValue({data: makeOrder(42, "CANCELLED")});
        renderAdminOrder();

        fireEvent.click(await screen.findByRole("button", {name: "Cancel order"}));
        expect(mockedPut).not.toHaveBeenCalled();
        fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", {name: "Cancel order"}));

        await waitFor(() => expect(mockedPut).toHaveBeenCalledWith("/api/admin/orders/42/status", {status: "CANCELLED"}));
        await waitFor(() => expect(screen.queryByRole("button", {name: /mark as|cancel order/i})).not.toBeInTheDocument());
    });
});
