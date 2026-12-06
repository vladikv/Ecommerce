import {FC} from "react";
import {Link} from "react-router-dom";
import {IProductItem} from "../admin/product/types.ts";
import {imageUrl} from "../../utils/images.ts";
import {formatPrice} from "../../utils/price.ts";

/** A product tile in the catalog grid; the whole card links to the product page. */
const ProductCard: FC<{ product: IProductItem }> = ({product}) => {
    const cover = product.images[0]?.image;
    return (
        <Link to={`/products/${product.id}`}
              className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-4 focus-visible:ring-indigo-200">
            <div className="aspect-square bg-slate-100">
                {cover
                    ? <img src={imageUrl(cover, 300)} alt="" loading="lazy"
                           className="h-full w-full object-cover transition group-hover:scale-[1.02]"/>
                    : <span className="flex h-full items-center justify-center text-3xl text-slate-300">
                        <i className="bi bi-image" aria-hidden="true"/>
                    </span>}
            </div>
            <div className="flex flex-1 flex-col gap-1 p-4">
                <span className="text-xs font-medium uppercase tracking-wide text-indigo-600">{product.categoryName}</span>
                <h2 className="font-semibold text-slate-900 group-hover:text-indigo-700">{product.name}</h2>
                {product.description &&
                    <p className="line-clamp-2 text-sm text-slate-500">{product.description}</p>}
                <p className={product.price > 0 ? "mt-auto pt-2 text-lg font-bold text-slate-900" : "mt-auto pt-2 text-sm text-slate-400"}>
                    {formatPrice(product.price)}
                </p>
            </div>
        </Link>
    );
};

export default ProductCard;
