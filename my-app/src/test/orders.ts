import {IOrder, OrderStatus} from "../entities/Order.ts";

const NEXT: Record<OrderStatus, OrderStatus[]> = {
    NEW: ["SHIPPED", "CANCELLED"], SHIPPED: ["DELIVERED", "CANCELLED"], DELIVERED: [], CANCELLED: [],
};

/** An order as the backend returns it: two Pixels and a deleted product. */
export const makeOrder = (id: number, status: OrderStatus = "NEW", extra: Partial<IOrder> = {}): IOrder => ({
    id,
    createdAt: "2026-12-06T12:00:00Z",
    status,
    nextStatuses: NEXT[status],
    total: 1100,
    totalQuantity: 3,
    customerEmail: "user@gmail.com",
    fullName: "Anna Koval",
    phone: "+380 67 123 45 67",
    address: "Kyiv, Khreshchatyk 1",
    comment: "Call first",
    items: [
        {productId: 7, name: "Pixel", image: "a.webp", price: 500, quantity: 2, lineTotal: 1000},
        {productId: null, name: "Old case", image: null, price: 100, quantity: 1, lineTotal: 100},
    ],
    ...extra,
});
