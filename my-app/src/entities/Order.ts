export type OrderStatus = "NEW" | "SHIPPED" | "DELIVERED" | "CANCELLED";

export const ORDER_STATUSES: OrderStatus[] = ["NEW", "SHIPPED", "DELIVERED", "CANCELLED"];

export interface IOrderItem {
    /** null when the product has been deleted since; name and price are what was paid. */
    productId: number | null;
    name: string;
    image: string | null;
    price: number;
    quantity: number;
    lineTotal: number;
}

export interface IOrder {
    id: number;
    /** ISO time, UTC. */
    createdAt: string;
    status: OrderStatus;
    /** What an admin may change the status to; empty for a final status. */
    nextStatuses: OrderStatus[];
    total: number;
    totalQuantity: number;
    customerEmail: string;
    fullName: string;
    phone: string;
    address: string;
    comment: string | null;
    items: IOrderItem[];
}

export interface ICheckout {
    fullName: string;
    phone: string;
    address: string;
    comment: string;
}

export interface IProfile {
    email: string;
    firstName: string;
    lastName: string;
    phone: string;
}
