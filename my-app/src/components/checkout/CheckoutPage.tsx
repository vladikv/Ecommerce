import {useEffect, useState} from "react";
import {Navigate, useNavigate} from "react-router-dom";
import {FormikHelpers, useFormik} from "formik";
import * as Yup from "yup";
import http_common from "../../http_common.ts";
import {ICheckout, IOrder, IProfile} from "../../entities/Order.ts";
import {CartActionType} from "../../entities/Cart.ts";
import {store} from "../../store";
import {useCart} from "../../cart/useCart.ts";
import {loadCart} from "../../cart/cartApi.ts";
import PageHeader from "../ui/PageHeader.tsx";
import Card from "../ui/Card.tsx";
import Alert from "../ui/Alert.tsx";
import TextField from "../ui/TextField.tsx";
import TextArea from "../ui/TextArea.tsx";
import Button from "../ui/Button.tsx";
import {PageSpinner} from "../ui/Spinner.tsx";
import {useToast} from "../ui/toast/useToast.ts";
import {formatPrice} from "../../utils/price.ts";
import {getErrorMessage, getFieldErrors} from "../../utils/errors.ts";

/** Same rules as CheckoutDTO on the backend. */
const schema = Yup.object({
    fullName: Yup.string().trim().required("Name is required").max(200, "Name must be at most 200 characters"),
    phone: Yup.string().trim().required("Phone is required")
        .matches(/^\+?[0-9 ()-]{7,20}$/, "Phone is not valid"),
    address: Yup.string().trim().required("Address is required").max(500, "Address must be at most 500 characters"),
    comment: Yup.string().max(1000, "Comment must be at most 1000 characters"),
});

const empty: ICheckout = {fullName: "", phone: "", address: "", comment: ""};

const CheckoutPage = () => {
    const navigate = useNavigate();
    const toast = useToast();
    const {cart} = useCart();
    const [loadError, setLoadError] = useState("");
    const [placed, setPlaced] = useState(false);

    const onSubmit = async (values: ICheckout, {setErrors}: FormikHelpers<ICheckout>) => {
        try {
            const {data} = await http_common.post<IOrder>("/api/orders", values);
            // The server emptied the cart.
            setPlaced(true);
            store.dispatch({type: CartActionType.SET_CART, payload: {items: [], totalQuantity: 0, totalPrice: 0}});
            toast.success(`Order #${data.id} placed. Thank you!`);
            navigate(`/orders/${data.id}`, {replace: true});
        } catch (err) {
            setErrors(getFieldErrors(err));
            toast.error(getErrorMessage(err, "Could not place the order"));
        }
    };

    const formik = useFormik<ICheckout>({initialValues: empty, validationSchema: schema, onSubmit});
    const {errors, touched, isSubmitting, getFieldProps, handleSubmit, setValues} = formik;

    useEffect(() => {
        loadCart().catch(err => setLoadError(getErrorMessage(err, "Failed to load the cart")));
        // Fill in what the account already knows; the user can still change it.
        http_common.get<IProfile>("/api/account/me")
            .then(({data}) => {
                // Only empty fields: the user may have started typing already.
                void setValues(v => ({
                    ...v,
                    fullName: v.fullName || `${data.firstName} ${data.lastName}`.trim(),
                    phone: v.phone || data.phone,
                }), false);
            })
            .catch(() => undefined);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on open
    }, []);

    if (loadError) return <><PageHeader title="Checkout"/><Alert>{loadError}</Alert></>;
    if (!cart) return <><PageHeader title="Checkout"/><PageSpinner/></>;
    // Nothing to order (e.g. the page was reopened after ordering): back to the cart.
    if (cart.items.length === 0 && !placed) return <Navigate to="/cart" replace/>;

    return (
        <>
            <PageHeader title="Checkout" back={{to: "/cart", label: "Cart"}}/>
            <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
                <Card className="p-6">
                    <h2 className="mb-4 text-base font-semibold text-slate-900">Delivery</h2>
                    <form id="checkout" onSubmit={handleSubmit} noValidate>
                        <TextField label="Recipient's full name" autoComplete="name"
                                   {...getFieldProps("fullName")} error={touched.fullName && errors.fullName}/>
                        <TextField label="Phone" type="tel" autoComplete="tel" placeholder="+380 67 123 45 67"
                                   {...getFieldProps("phone")} error={touched.phone && errors.phone}/>
                        <TextArea label="Delivery address" rows={3} autoComplete="street-address"
                                  placeholder="City, street, building, apartment"
                                  {...getFieldProps("address")} error={touched.address && errors.address}/>
                        <TextArea label="Comment (optional)" rows={2} placeholder="e.g. call before delivery"
                                  {...getFieldProps("comment")} error={touched.comment && errors.comment}/>
                    </form>
                    <p className="text-sm text-slate-500">
                        <i className="bi bi-cash-coin mr-1" aria-hidden="true"/> You pay on delivery.
                    </p>
                </Card>

                <Card className="p-5">
                    <h2 className="text-base font-semibold text-slate-900">Your order</h2>
                    <ul className="mt-3 space-y-2 text-sm">
                        {cart.items.map(item => (
                            <li key={item.productId} className="flex justify-between gap-3">
                                <span className="text-slate-600">{item.name} × {item.quantity}</span>
                                <span className="whitespace-nowrap text-slate-900">{formatPrice(item.lineTotal)}</span>
                            </li>
                        ))}
                    </ul>
                    <div className="mt-3 flex justify-between border-t border-slate-100 pt-3 text-base font-bold text-slate-900">
                        <span>Total</span>
                        <span data-testid="checkout-total">{formatPrice(cart.totalPrice)}</span>
                    </div>
                    <Button type="submit" form="checkout" icon="bag-check" loading={isSubmitting} className="mt-5 w-full">
                        Place order
                    </Button>
                </Card>
            </div>
        </>
    );
};

export default CheckoutPage;
