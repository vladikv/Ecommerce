import {useEffect, useState} from "react";
import {useParams} from "react-router-dom";
import axios from "axios";
import http_common from "../../http_common.ts";
import {IOrder} from "../../entities/Order.ts";
import PageHeader from "../ui/PageHeader.tsx";
import Alert from "../ui/Alert.tsx";
import EmptyState from "../ui/EmptyState.tsx";
import Button, {ButtonLink} from "../ui/Button.tsx";
import ConfirmDialog from "../ui/ConfirmDialog.tsx";
import {PageSpinner} from "../ui/Spinner.tsx";
import {useToast} from "../ui/toast/useToast.ts";
import OrderDetails from "./OrderDetails.tsx";
import {getErrorMessage} from "../../utils/errors.ts";

/** One of the user's own orders; a new one can be cancelled here. */
const OrderPage = () => {
    const {id} = useParams();
    const toast = useToast();
    const [order, setOrder] = useState<IOrder>();
    const [notFound, setNotFound] = useState(false);
    const [error, setError] = useState("");
    const [confirmCancel, setConfirmCancel] = useState(false);
    const [cancelling, setCancelling] = useState(false);

    useEffect(() => {
        http_common.get<IOrder>(`/api/orders/${id}`)
            .then(({data}) => setOrder(data))
            .catch(err => {
                if (axios.isAxiosError(err) && err.response?.status === 404) setNotFound(true);
                else setError(getErrorMessage(err, "Failed to load the order"));
            });
    }, [id]);

    const cancel = async () => {
        setCancelling(true);
        try {
            const {data} = await http_common.post<IOrder>(`/api/orders/${id}/cancel`);
            setOrder(data);
            toast.info(`Order #${data.id} cancelled`);
        } catch (err) {
            toast.error(getErrorMessage(err, "Could not cancel the order"));
        } finally {
            setCancelling(false);
            setConfirmCancel(false);
        }
    };

    const header = <PageHeader title={order ? `Order #${order.id}` : "Order"} back={{to: "/orders", label: "My orders"}}/>;

    if (notFound) {
        return <EmptyState icon="receipt" title="Order not found"
                           action={<ButtonLink to="/orders" variant="secondary">My orders</ButtonLink>}/>;
    }
    if (error) return <>{header}<Alert>{error}</Alert></>;
    if (!order) return <>{header}<PageSpinner/></>;

    return (
        <>
            {header}
            <OrderDetails order={order} actions={order.status === "NEW" && (
                <Button variant="danger-ghost" icon="x-circle" onClick={() => setConfirmCancel(true)}>Cancel order</Button>
            )}/>
            <ConfirmDialog
                open={confirmCancel}
                title="Cancel this order?"
                message="The order will not be shipped. This cannot be undone."
                confirmLabel="Cancel order"
                cancelLabel="Keep order"
                loading={cancelling}
                onConfirm={cancel}
                onCancel={() => setConfirmCancel(false)}
            />
        </>
    );
};

export default OrderPage;
