import {useEffect, useState} from "react";
import {Link} from "react-router-dom";
import http_common from "../../http_common.ts";
import {IOrder} from "../../entities/Order.ts";
import PageHeader from "../ui/PageHeader.tsx";
import Card from "../ui/Card.tsx";
import Alert from "../ui/Alert.tsx";
import EmptyState from "../ui/EmptyState.tsx";
import {ButtonLink} from "../ui/Button.tsx";
import {PageSpinner} from "../ui/Spinner.tsx";
import OrderStatusBadge from "./OrderStatusBadge.tsx";
import {formatPrice} from "../../utils/price.ts";
import {formatDate} from "../../utils/orders.ts";
import {getErrorMessage} from "../../utils/errors.ts";

/** The signed-in user's orders, newest first. */
const MyOrdersPage = () => {
    const [orders, setOrders] = useState<IOrder[]>();
    const [error, setError] = useState("");

    useEffect(() => {
        http_common.get<IOrder[]>("/api/orders")
            .then(({data}) => setOrders(data))
            .catch(err => setError(getErrorMessage(err, "Failed to load your orders")));
    }, []);

    return (
        <>
            <PageHeader title="My orders"/>
            {error ? <Alert>{error}</Alert>
                : !orders ? <PageSpinner/>
                    : orders.length === 0 ? (
                        <EmptyState icon="receipt" title="No orders yet" description="Your orders will show up here."
                                    action={<ButtonLink to="/products" icon="grid">Browse catalog</ButtonLink>}/>
                    ) : (
                        <ul className="space-y-3">
                            {orders.map(order => (
                                <li key={order.id}>
                                    <Link to={`/orders/${order.id}`} className="block rounded-xl focus:outline-none focus-visible:ring-4 focus-visible:ring-indigo-200">
                                        <Card className="flex flex-wrap items-center gap-x-6 gap-y-2 p-4 transition hover:shadow-md">
                                            <div className="min-w-0 flex-1">
                                                <p className="font-semibold text-slate-900">Order #{order.id}</p>
                                                <p className="text-sm text-slate-500">
                                                    {formatDate(order.createdAt)} · {order.totalQuantity} {order.totalQuantity === 1 ? "item" : "items"}
                                                </p>
                                                <p className="mt-1 line-clamp-1 text-sm text-slate-600">
                                                    {order.items.map(i => i.name).join(", ")}
                                                </p>
                                            </div>
                                            <OrderStatusBadge status={order.status}/>
                                            <p className="w-32 text-right font-semibold text-slate-900">{formatPrice(order.total)}</p>
                                        </Card>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
        </>
    );
};

export default MyOrdersPage;
