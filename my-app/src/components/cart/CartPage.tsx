import {useEffect, useState} from "react";
import {Link} from "react-router-dom";
import {ICartItem, MAX_QUANTITY} from "../../entities/Cart.ts";
import {useCart} from "../../cart/useCart.ts";
import {clearCart, loadCart, removeFromCart, setCartQuantity} from "../../cart/cartApi.ts";
import PageHeader from "../ui/PageHeader.tsx";
import Card from "../ui/Card.tsx";
import Alert from "../ui/Alert.tsx";
import EmptyState from "../ui/EmptyState.tsx";
import Button, {ButtonLink} from "../ui/Button.tsx";
import ConfirmDialog from "../ui/ConfirmDialog.tsx";
import {PageSpinner} from "../ui/Spinner.tsx";
import {useToast} from "../ui/toast/useToast.ts";
import {imageUrl} from "../../utils/images.ts";
import {formatPrice} from "../../utils/price.ts";
import {cn} from "../../utils/cn.ts";
import {getErrorMessage} from "../../utils/errors.ts";

const stepClass = "flex h-8 w-8 items-center justify-center text-slate-600 hover:bg-slate-100 " +
    "disabled:cursor-not-allowed disabled:opacity-40";

const CartPage = () => {
    const toast = useToast();
    const {cart} = useCart();
    const [error, setError] = useState("");
    /** Product whose row is being saved: its buttons wait, the others stay usable. */
    const [busyId, setBusyId] = useState<number | null>(null);
    const [confirmClear, setConfirmClear] = useState(false);
    const [clearing, setClearing] = useState(false);

    // Fresh from the server: prices may have changed since the badge was loaded.
    useEffect(() => {
        loadCart().catch(err => setError(getErrorMessage(err, "Failed to load the cart")));
    }, []);

    const change = async (item: ICartItem, action: () => Promise<unknown>, failure: string) => {
        setBusyId(item.productId);
        try {
            await action();
        } catch (err) {
            toast.error(getErrorMessage(err, failure));
        } finally {
            setBusyId(null);
        }
    };

    const setQuantity = (item: ICartItem, quantity: number) =>
        change(item, () => setCartQuantity(item.productId, quantity), "Could not change the quantity");

    const remove = (item: ICartItem) =>
        change(item, async () => {
            await removeFromCart(item.productId);
            toast.info(`"${item.name}" removed from the cart`);
        }, "Could not remove the product");

    const confirmClearCart = async () => {
        setClearing(true);
        try {
            await clearCart();
        } catch (err) {
            toast.error(getErrorMessage(err, "Could not clear the cart"));
        } finally {
            setClearing(false);
            setConfirmClear(false);
        }
    };

    if (error) return <><PageHeader title="Cart"/><Alert>{error}</Alert></>;
    if (!cart) return <><PageHeader title="Cart"/><PageSpinner/></>;

    if (cart.items.length === 0) {
        return (
            <>
                <PageHeader title="Cart"/>
                <EmptyState icon="cart" title="Your cart is empty" description="Find something you like in the catalog."
                            action={<ButtonLink to="/products" icon="grid">Browse catalog</ButtonLink>}/>
            </>
        );
    }

    const pieces = cart.totalQuantity;

    return (
        <>
            <PageHeader title="Cart" subtitle={`${pieces} ${pieces === 1 ? "item" : "items"}`}
                        actions={<Button variant="danger-ghost" size="sm" icon="trash"
                                         onClick={() => setConfirmClear(true)}>Clear cart</Button>}/>

            <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
                <Card>
                    <ul className="divide-y divide-slate-100">
                        {cart.items.map(item => {
                            const busy = busyId === item.productId;
                            return (
                                <li key={item.productId}
                                    className={cn("flex flex-wrap items-center gap-4 p-4 sm:flex-nowrap", busy && "opacity-60")}>
                                    <Link to={`/products/${item.productId}`} className="shrink-0">
                                        {item.image
                                            ? <img src={imageUrl(item.image, 150)} alt=""
                                                   className="h-20 w-20 rounded-lg border border-slate-200 object-cover"/>
                                            : <span className="flex h-20 w-20 items-center justify-center rounded-lg bg-slate-100 text-2xl text-slate-300">
                                                <i className="bi bi-image" aria-hidden="true"/>
                                            </span>}
                                    </Link>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-xs font-medium uppercase tracking-wide text-indigo-600">{item.categoryName}</p>
                                        <Link to={`/products/${item.productId}`}
                                              className="font-semibold text-slate-900 hover:text-indigo-700">{item.name}</Link>
                                        <p className="text-sm text-slate-500">{formatPrice(item.price)} each</p>
                                    </div>
                                    <div className="flex items-center rounded-lg border border-slate-300"
                                         role="group" aria-label={`Quantity of ${item.name}`}>
                                        <button type="button" className={cn(stepClass, "rounded-l-lg")}
                                                aria-label={`One less ${item.name}`}
                                                disabled={busy || item.quantity <= 1}
                                                onClick={() => setQuantity(item, item.quantity - 1)}>
                                            <i className="bi bi-dash" aria-hidden="true"/>
                                        </button>
                                        <span className="w-9 text-center text-sm font-medium" aria-live="polite">
                                            {item.quantity}
                                        </span>
                                        <button type="button" className={cn(stepClass, "rounded-r-lg")}
                                                aria-label={`One more ${item.name}`}
                                                disabled={busy || item.quantity >= MAX_QUANTITY}
                                                onClick={() => setQuantity(item, item.quantity + 1)}>
                                            <i className="bi bi-plus" aria-hidden="true"/>
                                        </button>
                                    </div>
                                    <p className="w-28 text-right font-semibold text-slate-900">{formatPrice(item.lineTotal)}</p>
                                    <Button variant="ghost" size="sm" icon="x-lg" disabled={busy}
                                            aria-label={`Remove ${item.name}`} onClick={() => remove(item)}/>
                                </li>
                            );
                        })}
                    </ul>
                </Card>

                <Card className="p-5 lg:sticky lg:top-20">
                    <h2 className="text-base font-semibold text-slate-900">Summary</h2>
                    <dl className="mt-4 space-y-2 text-sm">
                        <div className="flex justify-between text-slate-600">
                            <dt>Items</dt><dd>{pieces}</dd>
                        </div>
                        <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-bold text-slate-900">
                            <dt>Total</dt><dd data-testid="cart-total">{formatPrice(cart.totalPrice)}</dd>
                        </div>
                    </dl>
                    <ButtonLink to="/checkout" icon="bag-check" className="mt-5 w-full">Checkout</ButtonLink>
                    <ButtonLink to="/products" variant="secondary" className="mt-2 w-full">Continue shopping</ButtonLink>
                </Card>
            </div>

            <ConfirmDialog
                open={confirmClear}
                title="Clear the cart?"
                message="All products will be removed from your cart."
                confirmLabel="Clear"
                loading={clearing}
                onConfirm={confirmClearCart}
                onCancel={() => setConfirmClear(false)}
            />
        </>
    );
};

export default CartPage;
