import {FC} from "react";
import {OrderStatus} from "../../entities/Order.ts";
import {STATUS_LABELS} from "../../utils/orders.ts";
import {cn} from "../../utils/cn.ts";

const styles: Record<OrderStatus, string> = {
    NEW: "bg-sky-50 text-sky-700 ring-sky-200",
    SHIPPED: "bg-amber-50 text-amber-700 ring-amber-200",
    DELIVERED: "bg-green-50 text-green-700 ring-green-200",
    CANCELLED: "bg-slate-100 text-slate-600 ring-slate-200",
};

const OrderStatusBadge: FC<{ status: OrderStatus }> = ({status}) => (
    <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset", styles[status])}>
        {STATUS_LABELS[status]}
    </span>
);

export default OrderStatusBadge;
