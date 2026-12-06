import {useEffect, useState} from "react";
import {Link, useSearchParams} from "react-router-dom";
import http_common from "../../../http_common.ts";
import {IOrder, ORDER_STATUSES, OrderStatus} from "../../../entities/Order.ts";
import {IPage} from "../../../entities/Page.ts";
import PageHeader from "../../ui/PageHeader.tsx";
import Card from "../../ui/Card.tsx";
import Alert from "../../ui/Alert.tsx";
import EmptyState from "../../ui/EmptyState.tsx";
import Pagination from "../../ui/Pagination.tsx";
import {PageSpinner} from "../../ui/Spinner.tsx";
import OrderStatusBadge from "../../orders/OrderStatusBadge.tsx";
import {formatPrice} from "../../../utils/price.ts";
import {formatDate, STATUS_LABELS} from "../../../utils/orders.ts";
import {cn} from "../../../utils/cn.ts";
import {getErrorMessage} from "../../../utils/errors.ts";

export const ADMIN_ORDERS_PAGE_SIZE = 20;

const chipClass = (active: boolean) => cn(
    "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
    active ? "bg-indigo-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50",
);

/** Every customer's orders, newest first; ?status= and ?page= (1-based) live in the URL. */
const AdminOrderListPage = () => {
    const [params, setParams] = useSearchParams();
    const status = (params.get("status") ?? "") as OrderStatus | "";
    const page = Math.max(1, Number(params.get("page")) || 1);
    const [result, setResult] = useState<IPage<IOrder>>();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let current = true;
        setLoading(true);
        setError("");
        http_common.get<IPage<IOrder>>("/api/admin/orders", {
            params: {status: status || undefined, page: page - 1, size: ADMIN_ORDERS_PAGE_SIZE},
        })
            .then(({data}) => current && setResult(data))
            .catch(err => current && setError(getErrorMessage(err, "Failed to load orders")))
            .finally(() => current && setLoading(false));
        return () => { current = false; };
    }, [status, page]);

    const filter = (s: OrderStatus | "") => setParams(s ? {status: s} : {});
    const goToPage = (p: number) => setParams(prev => {
        const next = new URLSearchParams(prev);
        if (p > 1) next.set("page", String(p)); else next.delete("page");
        return next;
    });

    return (
        <>
            <PageHeader title="Orders" subtitle={result && !error ? `${result.totalItems} in total` : undefined}/>

            <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Filter by status">
                <button type="button" className={chipClass(!status)} aria-pressed={!status} onClick={() => filter("")}>All</button>
                {ORDER_STATUSES.map(s => (
                    <button key={s} type="button" className={chipClass(status === s)} aria-pressed={status === s}
                            onClick={() => filter(s)}>{STATUS_LABELS[s]}</button>
                ))}
            </div>

            {loading && !result ? <PageSpinner/>
                : error ? <Alert>{error}</Alert>
                    : !result || result.items.length === 0 ? (
                        <EmptyState icon="receipt" title={status ? `No ${STATUS_LABELS[status].toLowerCase()} orders` : "No orders yet"}/>
                    ) : (
                        <>
                            <Card className={cn("overflow-x-auto transition-opacity", loading && "opacity-60")} aria-busy={loading}>
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                                    <tr>
                                        <th scope="col" className="px-4 py-3">Order</th>
                                        <th scope="col" className="hidden px-4 py-3 md:table-cell">Customer</th>
                                        <th scope="col" className="hidden px-4 py-3 sm:table-cell">Items</th>
                                        <th scope="col" className="px-4 py-3">Status</th>
                                        <th scope="col" className="px-4 py-3 text-right">Total</th>
                                    </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                    {result.items.map(order => (
                                        <tr key={order.id} className="hover:bg-slate-50">
                                            <td className="px-4 py-3">
                                                <Link to={`/admin/order/${order.id}`}
                                                      className="font-medium text-indigo-600 hover:text-indigo-800">#{order.id}</Link>
                                                <p className="text-xs text-slate-500">{formatDate(order.createdAt)}</p>
                                            </td>
                                            <td className="hidden px-4 py-3 md:table-cell">
                                                <p className="text-slate-900">{order.fullName}</p>
                                                <p className="text-xs text-slate-500">{order.customerEmail}</p>
                                            </td>
                                            <td className="hidden px-4 py-3 text-slate-600 sm:table-cell">{order.totalQuantity}</td>
                                            <td className="px-4 py-3"><OrderStatusBadge status={order.status}/></td>
                                            <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-slate-900">
                                                {formatPrice(order.total)}
                                            </td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                            </Card>
                            <Pagination page={page} totalPages={result.totalPages} onChange={goToPage} className="mt-6"/>
                        </>
                    )}
        </>
    );
};

export default AdminOrderListPage;
