import {FC, ReactNode} from "react";
import {Link} from "react-router-dom";
import {IOrder} from "../../entities/Order.ts";
import Card from "../ui/Card.tsx";
import OrderStatusBadge from "./OrderStatusBadge.tsx";
import {imageUrl} from "../../utils/images.ts";
import {formatPrice} from "../../utils/price.ts";
import {formatDate} from "../../utils/orders.ts";

interface Props {
    order: IOrder;
    /** Buttons under the summary: cancel for the customer, status changes for an admin. */
    actions?: ReactNode;
    /** Admins also see who placed the order. */
    showCustomer?: boolean;
}

/** One order's products, delivery details and total; shared by the customer's and the admin's page. */
const OrderDetails: FC<Props> = ({order, actions, showCustomer = false}) => (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <Card>
            <ul className="divide-y divide-slate-100">
                {order.items.map((item, i) => (
                    <li key={i} className="flex items-center gap-4 p-4">
                        {item.image
                            ? <img src={imageUrl(item.image, 150)} alt=""
                                   className="h-16 w-16 shrink-0 rounded-lg border border-slate-200 object-cover"/>
                            : <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xl text-slate-300">
                                <i className="bi bi-image" aria-hidden="true"/>
                            </span>}
                        <div className="min-w-0 flex-1">
                            {item.productId !== null
                                ? <Link to={`/products/${item.productId}`}
                                        className="font-medium text-slate-900 hover:text-indigo-700">{item.name}</Link>
                                : <span className="font-medium text-slate-900">{item.name}
                                    <span className="ml-2 text-xs font-normal text-slate-400">no longer sold</span></span>}
                            <p className="text-sm text-slate-500">{item.quantity} × {formatPrice(item.price)}</p>
                        </div>
                        <p className="font-semibold text-slate-900">{formatPrice(item.lineTotal)}</p>
                    </li>
                ))}
            </ul>
            <div className="flex justify-between border-t border-slate-200 px-4 py-3 text-base font-bold text-slate-900">
                <span>Total</span>
                <span data-testid="order-total">{formatPrice(order.total)}</span>
            </div>
        </Card>

        <Card className="p-5">
            <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">Order #{order.id}</h2>
                <OrderStatusBadge status={order.status}/>
            </div>
            <p className="mt-1 text-sm text-slate-500">Placed {formatDate(order.createdAt)}</p>
            <dl className="mt-4 space-y-3 text-sm">
                {showCustomer && (
                    <div><dt className="text-slate-500">Customer</dt><dd className="text-slate-900">{order.customerEmail}</dd></div>
                )}
                <div><dt className="text-slate-500">Recipient</dt><dd className="text-slate-900">{order.fullName}</dd></div>
                <div><dt className="text-slate-500">Phone</dt><dd className="text-slate-900">{order.phone}</dd></div>
                <div><dt className="text-slate-500">Address</dt><dd className="whitespace-pre-line text-slate-900">{order.address}</dd></div>
                {order.comment && (
                    <div><dt className="text-slate-500">Comment</dt><dd className="whitespace-pre-line text-slate-900">{order.comment}</dd></div>
                )}
                <div><dt className="text-slate-500">Payment</dt><dd className="text-slate-900">On delivery</dd></div>
            </dl>
            {actions && <div className="mt-5 flex flex-col gap-2">{actions}</div>}
        </Card>
    </div>
);

export default OrderDetails;
