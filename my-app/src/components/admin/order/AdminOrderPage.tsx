import {useEffect, useState} from "react";
import {useParams} from "react-router-dom";
import axios from "axios";
import http_common from "../../../http_common.ts";
import {IOrder, OrderStatus} from "../../../entities/Order.ts";
import PageHeader from "../../ui/PageHeader.tsx";
import Alert from "../../ui/Alert.tsx";
import EmptyState from "../../ui/EmptyState.tsx";
import Button, {ButtonLink} from "../../ui/Button.tsx";
import ConfirmDialog from "../../ui/ConfirmDialog.tsx";
import {PageSpinner} from "../../ui/Spinner.tsx";
import {useToast} from "../../ui/toast/useToast.ts";
import OrderDetails from "../../orders/OrderDetails.tsx";
import {STATUS_ACTIONS, STATUS_LABELS} from "../../../utils/orders.ts";
import {getErrorMessage} from "../../../utils/errors.ts";

/** An order seen by an admin: who placed it, and buttons for the status changes the lifecycle allows. */
const AdminOrderPage = () => {
    const {id} = useParams();
    const toast = useToast();
    const [order, setOrder] = useState<IOrder>();
    const [notFound, setNotFound] = useState(false);
    const [error, setError] = useState("");
    const [saving, setSaving] = useState<OrderStatus | null>(null);
    const [confirmCancel, setConfirmCancel] = useState(false);

    useEffect(() => {
        http_common.get<IOrder>(`/api/admin/orders/${id}`)
            .then(({data}) => setOrder(data))
            .catch(err => {
                if (axios.isAxiosError(err) && err.response?.status === 404) setNotFound(true);
                else setError(getErrorMessage(err, "Failed to load the order"));
            });
    }, [id]);

    const changeStatus = async (status: OrderStatus) => {
        setSaving(status);
        try {
            const {data} = await http_common.put<IOrder>(`/api/admin/orders/${id}/status`, {status});
            setOrder(data);
            toast.success(`Order #${data.id}: ${STATUS_LABELS[data.status].toLowerCase()}`);
        } catch (err) {
            toast.error(getErrorMessage(err, "Could not change the status"));
        } finally {
            setSaving(null);
            setConfirmCancel(false);
        }
    };

    const header = <PageHeader title={order ? `Order #${order.id}` : "Order"} back={{to: "/admin/order/list", label: "Orders"}}/>;

    if (notFound) {
        return <EmptyState icon="receipt" title="Order not found"
                           action={<ButtonLink to="/admin/order/list" variant="secondary">All orders</ButtonLink>}/>;
    }
    if (error) return <>{header}<Alert>{error}</Alert></>;
    if (!order) return <>{header}<PageSpinner/></>;

    const actions = order.nextStatuses.map(status => status === "CANCELLED"
        ? <Button key={status} variant="danger-ghost" icon="x-circle" disabled={saving !== null}
                  onClick={() => setConfirmCancel(true)}>{STATUS_ACTIONS[status]}</Button>
        : <Button key={status} icon={status === "SHIPPED" ? "truck" : "check2-circle"}
                  loading={saving === status} disabled={saving !== null}
                  onClick={() => changeStatus(status)}>{STATUS_ACTIONS[status]}</Button>);

    return (
        <>
            {header}
            <OrderDetails order={order} showCustomer actions={actions.length > 0 && actions}/>
            <ConfirmDialog
                open={confirmCancel}
                title={`Cancel order #${order.id}?`}
                message="The customer will see the order as cancelled. This cannot be undone."
                confirmLabel="Cancel order"
                cancelLabel="Keep order"
                loading={saving === "CANCELLED"}
                onConfirm={() => changeStatus("CANCELLED")}
                onCancel={() => setConfirmCancel(false)}
            />
        </>
    );
};

export default AdminOrderPage;
