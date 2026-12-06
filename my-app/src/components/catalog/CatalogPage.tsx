import {useEffect, useState} from "react";
import {useSearchParams} from "react-router-dom";
import http_common from "../../http_common.ts";
import {IProductItem} from "../admin/product/types.ts";
import {IPage} from "../../entities/Page.ts";
import {useCategories} from "../../hooks/useCategories.ts";
import {useDebouncedValue} from "../../hooks/useDebouncedValue.ts";
import PageHeader from "../ui/PageHeader.tsx";
import EmptyState from "../ui/EmptyState.tsx";
import Alert from "../ui/Alert.tsx";
import Button from "../ui/Button.tsx";
import Pagination from "../ui/Pagination.tsx";
import {PageSpinner} from "../ui/Spinner.tsx";
import ProductCard from "./ProductCard.tsx";
import {SORT_OPTIONS} from "./sortOptions.ts";
import {cn} from "../../utils/cn.ts";
import {controlClass} from "../ui/fieldStyles.ts";
import {getErrorMessage} from "../../utils/errors.ts";

export const PAGE_SIZE = 12;

const chipClass = (active: boolean) => cn(
    "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
    active ? "bg-indigo-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50",
);

/**
 * Public catalog. Everything the shopper picks lives in the URL, so a search can be shared or bookmarked
 * and the back button works: ?category=<id>&q=<text>&sort=<order>&page=<1-based>.
 */
const CatalogPage = () => {
    const [params, setParams] = useSearchParams();
    const categoryId = params.get("category") ?? "";
    const q = params.get("q") ?? "";
    const sort = params.get("sort") ?? "newest";
    const page = Math.max(1, Number(params.get("page")) || 1);

    const {categories} = useCategories();
    const [result, setResult] = useState<IPage<IProductItem>>();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // The search box updates the URL only once typing pauses.
    const [text, setText] = useState(q);
    const debouncedText = useDebouncedValue(text.trim());

    /** Changes some filters; any change except the page itself starts again from page 1. */
    const update = (changes: Record<string, string>) => {
        setParams(prev => {
            const next = new URLSearchParams(prev);
            Object.entries(changes).forEach(([key, value]) => value ? next.set(key, value) : next.delete(key));
            if (!("page" in changes)) next.delete("page");
            return next;
        });
    };

    useEffect(() => {
        if (debouncedText !== q) update({q: debouncedText});
        // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new pause in typing should search
    }, [debouncedText]);

    // Back/forward changed the URL: show its text in the box.
    useEffect(() => {
        if (q !== debouncedText) setText(q);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- react to the URL only
    }, [q]);

    useEffect(() => {
        let current = true;
        setLoading(true);
        setError("");
        http_common.get<IPage<IProductItem>>("/api/products", {
            params: {
                categoryId: categoryId || undefined,
                q: q || undefined,
                sort: sort === "newest" ? undefined : sort,
                page: page - 1,
                size: PAGE_SIZE,
            },
        })
            .then(({data}) => current && setResult(data))
            .catch(err => current && setError(getErrorMessage(err, "Failed to load products")))
            .finally(() => current && setLoading(false));
        // A slow answer for old filters must not overwrite the newer one.
        return () => { current = false; };
    }, [categoryId, q, sort, page]);

    const goToPage = (p: number) => {
        update({page: p > 1 ? String(p) : ""});
        window.scrollTo({top: 0, behavior: "smooth"});
    };

    const activeCategory = categories?.find(c => String(c.id) === categoryId);
    const total = result?.totalItems ?? 0;
    const filtered = !!(categoryId || q);

    return (
        <>
            <PageHeader title={activeCategory?.name ?? "Catalog"}
                        subtitle={loading || error || !result ? undefined
                            : `${total} ${total === 1 ? "product" : "products"}${q ? ` matching “${q}”` : ""}`}/>

            <div className="mb-4 flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                    <i className="bi bi-search pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                       aria-hidden="true"/>
                    <input type="search" value={text} onChange={e => setText(e.target.value)}
                           placeholder="Search products" aria-label="Search products"
                           className={cn(controlClass(false), "pl-9")}/>
                </div>
                <select value={sort} onChange={e => update({sort: e.target.value === "newest" ? "" : e.target.value})}
                        aria-label="Sort by" className={cn(controlClass(false), "sm:w-56")}>
                    {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
            </div>

            {categories && categories.length > 0 && (
                <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
                    <button type="button" className={chipClass(!categoryId)} aria-pressed={!categoryId}
                            onClick={() => update({category: ""})}>All</button>
                    {categories.map(c => {
                        const active = String(c.id) === categoryId;
                        return (
                            <button key={c.id} type="button" className={chipClass(active)} aria-pressed={active}
                                    onClick={() => update({category: String(c.id)})}>{c.name}</button>
                        );
                    })}
                </div>
            )}

            {loading && !result ? <PageSpinner/>
                : error ? <Alert>{error}</Alert>
                    : result && result.items.length === 0 && result.totalItems > 0 ? (
                        // An old link to a page that no longer exists.
                        <EmptyState icon="signpost-split" title="This page is empty"
                                    action={<Button variant="secondary" onClick={() => goToPage(1)}>Go to the first page</Button>}/>
                    ) : !result || result.items.length === 0 ? (
                        <EmptyState icon={q ? "search" : "box-seam"}
                                    title={q ? "Nothing found" : "No products here yet"}
                                    description={filtered ? "Try other words or another category." : "Check back soon."}
                                    action={filtered && (
                                        <Button variant="secondary" onClick={() => {
                                            setText("");
                                            update({q: "", category: ""});
                                        }}>Clear filters</Button>
                                    )}/>
                    ) : (
                        // Keep the old page on screen, dimmed, while the next one loads: no jump to a spinner.
                        <div aria-busy={loading} className={cn("transition-opacity", loading && "opacity-60")}>
                            <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
                                {result.items.map(p => <ProductCard key={p.id} product={p}/>)}
                            </div>
                            <Pagination page={page} totalPages={result.totalPages} onChange={goToPage} className="mt-8"/>
                        </div>
                    )}
        </>
    );
};

export default CatalogPage;
