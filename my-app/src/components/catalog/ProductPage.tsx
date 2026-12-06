import {useEffect, useState} from "react";
import {Link, useLocation, useNavigate, useParams} from "react-router-dom";
import axios from "axios";
import http_common from "../../http_common.ts";
import {IProductItem} from "../admin/product/types.ts";
import EmptyState from "../ui/EmptyState.tsx";
import Alert from "../ui/Alert.tsx";
import {ButtonLink} from "../ui/Button.tsx";
import {PageSpinner} from "../ui/Spinner.tsx";
import {useAuth} from "../../auth/useAuth.ts";
import {loginUrl} from "../../auth/session.ts";
import {useCart} from "../../cart/useCart.ts";
import {addToCart} from "../../cart/cartApi.ts";
import Button from "../ui/Button.tsx";
import {useToast} from "../ui/toast/useToast.ts";
import {MAX_QUANTITY} from "../../entities/Cart.ts";
import {imageUrl} from "../../utils/images.ts";
import {cn} from "../../utils/cn.ts";
import {formatPrice} from "../../utils/price.ts";
import {getErrorMessage} from "../../utils/errors.ts";

/** Public product page: photo gallery, category and description. */
const ProductPage = () => {
    const {id} = useParams();
    const {isAuth, isAdmin} = useAuth();
    const {quantityOf} = useCart();
    const navigate = useNavigate();
    const location = useLocation();
    const toast = useToast();
    const [adding, setAdding] = useState(false);
    const [product, setProduct] = useState<IProductItem>();
    const [notFound, setNotFound] = useState(false);
    const [error, setError] = useState("");
    const [selected, setSelected] = useState(0);

    useEffect(() => {
        let current = true;
        setProduct(undefined);
        setNotFound(false);
        setError("");
        setSelected(0);
        http_common.get<IProductItem>(`/api/products/${id}`)
            .then(({data}) => current && setProduct(data))
            .catch(err => {
                if (!current) return;
                if (axios.isAxiosError(err) && err.response?.status === 404) setNotFound(true);
                else setError(getErrorMessage(err, "Failed to load the product"));
            });
        return () => { current = false; };
    }, [id]);

    if (notFound) {
        return <EmptyState icon="box-seam" title="Product not found"
                           description="It may have been removed from the store."
                           action={<ButtonLink to="/products" variant="secondary">Back to catalog</ButtonLink>}/>;
    }
    if (error) return <Alert>{error}</Alert>;
    if (!product) return <PageSpinner/>;

    const inCart = quantityOf(product.id);

    const add = async () => {
        if (!isAuth) {
            // Come back to this product after logging in.
            navigate(loginUrl(location.pathname));
            return;
        }
        setAdding(true);
        try {
            await addToCart(product.id);
            toast.success(`"${product.name}" added to the cart`);
        } catch (err) {
            toast.error(getErrorMessage(err, "Could not add to the cart"));
        } finally {
            setAdding(false);
        }
    };

    const images = product.images;
    const main = images[selected]?.image;

    return (
        <>
            <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1 text-sm text-slate-500">
                <Link to="/products" className="hover:text-indigo-600">Catalog</Link>
                <i className="bi bi-chevron-right text-xs" aria-hidden="true"/>
                <Link to={`/products?category=${product.categoryId}`} className="hover:text-indigo-600">
                    {product.categoryName}
                </Link>
            </nav>

            <div className="grid gap-8 md:grid-cols-2">
                <div>
                    <div className="aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                        {main
                            ? <img src={imageUrl(main, 600)} alt={product.name} className="h-full w-full object-cover"/>
                            : <span className="flex h-full items-center justify-center text-5xl text-slate-300">
                                <i className="bi bi-image" aria-hidden="true"/>
                            </span>}
                    </div>
                    {images.length > 1 && (
                        <ul className="mt-3 flex flex-wrap gap-2">
                            {images.map((img, i) => (
                                <li key={img.id}>
                                    <button type="button" onClick={() => setSelected(i)}
                                            aria-label={`Photo ${i + 1} of ${images.length}`}
                                            aria-pressed={i === selected}
                                            className={cn(
                                                "h-16 w-16 overflow-hidden rounded-lg border-2 transition",
                                                i === selected ? "border-indigo-600" : "border-transparent opacity-70 hover:opacity-100",
                                            )}>
                                        <img src={imageUrl(img.image, 150)} alt="" className="h-full w-full object-cover"/>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <div>
                    <Link to={`/products?category=${product.categoryId}`}
                          className="text-sm font-medium uppercase tracking-wide text-indigo-600 hover:text-indigo-800">
                        {product.categoryName}
                    </Link>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{product.name}</h1>
                    <p className={product.price > 0 ? "mt-3 text-3xl font-bold text-slate-900" : "mt-3 text-lg text-slate-400"}>
                        {formatPrice(product.price)}
                    </p>
                    {product.price > 0 && (
                        <div className="mt-5 flex flex-wrap items-center gap-3">
                            <Button icon="cart-plus" loading={adding} disabled={inCart >= MAX_QUANTITY}
                                    onClick={add}>Add to cart</Button>
                            {inCart > 0 && (
                                <span className="text-sm text-slate-600">
                                    In your cart: {inCart} · <Link to="/cart" className="font-medium text-indigo-600 hover:text-indigo-800">View cart</Link>
                                </span>
                            )}
                        </div>
                    )}
                    {product.description
                        ? <p className="mt-4 whitespace-pre-line leading-relaxed text-slate-600">{product.description}</p>
                        : <p className="mt-4 text-slate-400">No description yet.</p>}
                    {isAdmin && (
                        <ButtonLink to={`/admin/product/edit/${product.id}`} variant="secondary" size="sm"
                                    icon="pencil" className="mt-6">Edit product</ButtonLink>
                    )}
                </div>
            </div>
        </>
    );
};

export default ProductPage;
