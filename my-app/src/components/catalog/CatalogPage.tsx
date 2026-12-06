import {useEffect, useState} from "react";
import {useSearchParams} from "react-router-dom";
import http_common from "../../http_common.ts";
import {IProductItem} from "../admin/product/types.ts";
import {useCategories} from "../../hooks/useCategories.ts";
import PageHeader from "../ui/PageHeader.tsx";
import EmptyState from "../ui/EmptyState.tsx";
import Alert from "../ui/Alert.tsx";
import {PageSpinner} from "../ui/Spinner.tsx";
import ProductCard from "./ProductCard.tsx";
import {cn} from "../../utils/cn.ts";
import {getErrorMessage} from "../../utils/errors.ts";

const chipClass = (active: boolean) => cn(
    "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
    active ? "bg-indigo-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50",
);

/** Public catalog: every product, or one category's with ?category=<id>. */
const CatalogPage = () => {
    const [params, setParams] = useSearchParams();
    const categoryId = params.get("category");
    const {categories} = useCategories();
    const [products, setProducts] = useState<IProductItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let current = true;
        setLoading(true);
        setError("");
        http_common.get<IProductItem[]>("/api/products", {params: categoryId ? {categoryId} : undefined})
            .then(({data}) => current && setProducts(data))
            .catch(err => current && setError(getErrorMessage(err, "Failed to load products")))
            .finally(() => current && setLoading(false));
        // A slow answer for an old filter must not overwrite the newer one.
        return () => { current = false; };
    }, [categoryId]);

    const selectCategory = (id: number | null) =>
        setParams(id === null ? {} : {category: String(id)});

    const activeCategory = categories?.find(c => String(c.id) === categoryId);

    return (
        <>
            <PageHeader title={activeCategory?.name ?? "Catalog"}
                        subtitle={loading || error ? undefined
                            : `${products.length} ${products.length === 1 ? "product" : "products"}`}/>

            {categories && categories.length > 0 && (
                <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
                    <button type="button" className={chipClass(!categoryId)} aria-pressed={!categoryId}
                            onClick={() => selectCategory(null)}>All</button>
                    {categories.map(c => {
                        const active = String(c.id) === categoryId;
                        return (
                            <button key={c.id} type="button" className={chipClass(active)} aria-pressed={active}
                                    onClick={() => selectCategory(c.id)}>{c.name}</button>
                        );
                    })}
                </div>
            )}

            {loading ? <PageSpinner/>
                : error ? <Alert>{error}</Alert>
                    : products.length === 0 ? (
                        <EmptyState icon="box-seam" title="No products here yet"
                                    description={categoryId ? "Try another category." : "Check back soon."}/>
                    ) : (
                        <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
                            {products.map(p => <ProductCard key={p.id} product={p}/>)}
                        </div>
                    )}
        </>
    );
};

export default CatalogPage;
