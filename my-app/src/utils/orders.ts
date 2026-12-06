import {OrderStatus} from "../entities/Order.ts";

export const STATUS_LABELS: Record<OrderStatus, string> = {
    NEW: "New",
    SHIPPED: "Shipped",
    DELIVERED: "Delivered",
    CANCELLED: "Cancelled",
};

/** What the admin's button says for moving an order to that status. */
export const STATUS_ACTIONS: Record<OrderStatus, string> = {
    NEW: "Mark as new",
    SHIPPED: "Mark as shipped",
    DELIVERED: "Mark as delivered",
    CANCELLED: "Cancel order",
};

const dateFormat = new Intl.DateTimeFormat("en-GB", {dateStyle: "medium", timeStyle: "short"});

/** "6 Dec 2026, 14:00" in the viewer's time zone. */
export const formatDate = (iso: string): string => dateFormat.format(new Date(iso));
