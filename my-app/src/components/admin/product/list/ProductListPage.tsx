import {useEffect, useState} from "react";
import http_common from "../../../../http_common.ts";
import {IProductItem} from "../types.ts";
import {IPage} from "../../../../entities/Page.ts";
import {useDebouncedValue} from "../../../../hooks/useDebouncedValue.ts";
import Pagination from "../../../ui/Pagination.tsx";
import {controlClass} from "../../../ui/fieldStyles.ts";
import {cn} from "../../../../utils/cn.ts";
import PageHeader from "../../../ui/PageHeader.tsx";
import Button, {ButtonLink} from "../../../ui/Button.tsx";
import Card from "../../../ui/Card.tsx";
import EmptyState from "../../../ui/EmptyState.tsx";
import Alert from "../../../ui/Alert.tsx";
import ConfirmDialog from "../../../ui/ConfirmDialog.tsx";
import {PageSpinner} from "../../../ui/Spinner.tsx";
import {useToast} from "../../../ui/toast/useToast.ts";
import {imageUrl} from "../../../../utils/images.ts";
import {formatPrice} from "../../../../utils/price.ts";
import {getErrorMessage} from "../../../../utils/errors.ts";

export const ADMIN_PAGE_SIZE = 20;

const ProductListPage = () => {
    const toast = useToast();
    const [result, setResult] = useState<IPage<IProductItem>>();
    const [page, setPage] = useState(1);
    const [text, setText] = useState("");
    const q = useDebouncedValue(text.trim());
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [toDelete, setToDelete] = useState<IProductItem | null>(null);
    const [deleting, setDeleting] = useState(false);
    /** Bumped to load the same page again, e.g. after a delete. */
    const [reloads, setReloads] = useState(0);

    // A new search starts from the first page. The request for the old page is dropped below.
    useEffect(() => setPage(1), [q]);

    useEffect(() => {
        let current = true;
        setLoading(true);
        setError("");
        http_common.get<IPage<IProductItem>>("/api/products", {
            params: {q: q || undefined, page: page - 1, size: ADMIN_PAGE_SIZE},
        })
            .then(({data}) => {
                if (!current) return;
                // The last product of the last page was deleted: show the page before it.
                if (data.items.length === 0 && page > 1) setPage(p => p - 1);
                else setResult(data);
            })
            .catch(err => current && setError(getErrorMessage(err, "Failed to load products")))
            .finally(() => current && setLoading(false));
        return () => { current = false; };
    }, [q, page, reloads]);

    const list = result?.items ?? [];

    const confirmDelete = async () => {
        if (!toDelete) return;
        setDeleting(true);
        try {
            await http_common.delete(`/api/products/${toDelete.id}`);
            toast.success(`Product "${toDelete.name}" deleted`);
            setReloads(n => n + 1);
        } catch (err) {
            toast.error(getErrorMessage(err, "Could not delete the product"));
        } finally {
            setDeleting(false);
            setToDelete(null);
        }
    };

    const newButton = <ButtonLink to="/admin/product/create" icon="plus-lg">New product</ButtonLink>;

    return (
        <>
            <PageHeader title="Products" subtitle={!result || error ? undefined : `${result.totalItems} in the store`}
                        actions={newButton}/>

            {(q || list.length > 0) && (
                <div className="relative mb-4 max-w-md">
                    <i className="bi bi-search pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                       aria-hidden="true"/>
                    <input type="search" value={text} onChange={e => setText(e.target.value)}
                           placeholder="Search by name or description" aria-label="Search products"
                           className={cn(controlClass(false), "pl-9")}/>
                </div>
            )}

            {!result && loading ? <PageSpinner/>
                : error ? <Alert>{error}</Alert>
                    : list.length === 0 && q ? (
                        <EmptyState icon="search" title="Nothing found" description={`No products match “${q}”.`}/>
                    ) : list.length === 0 ? (
                        <EmptyState icon="box-seam" title="No products yet"
                                    description="Add the first product with a few photos." action={newButton}/>
                    ) : (
                        <>
                        <Card className={cn("overflow-x-auto transition-opacity", loading && "opacity-60")} aria-busy={loading}>
                            <table className="w-full text-left text-sm">
                                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                                <tr>
                                    <th scope="col" className="px-4 py-3">Product</th>
                                    <th scope="col" className="px-4 py-3 text-right">Price</th>
                                    <th scope="col" className="hidden px-4 py-3 sm:table-cell">Category</th>
                                    <th scope="col" className="hidden px-4 py-3 md:table-cell">Photos</th>
                                    <th scope="col" className="px-4 py-3 text-right"><span className="sr-only">Actions</span></th>
                                </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                {list.map(product => {
                                    const cover = product.images[0]?.image;
                                    return (
                                        <tr key={product.id} className="hover:bg-slate-50">
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                    {cover
                                                        ? <img src={imageUrl(cover, 150)} alt=""
                                                               className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover"/>
                                                        : <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                                                            <i className="bi bi-image" aria-hidden="true"/>
                                                        </span>}
                                                    <div className="min-w-0">
                                                        <p className="font-medium text-slate-900">{product.name}</p>
                                                        <p className="line-clamp-1 max-w-xs text-xs text-slate-500">{product.description}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className={product.price > 0
                                                ? "whitespace-nowrap px-4 py-3 text-right font-medium text-slate-900"
                                                : "whitespace-nowrap px-4 py-3 text-right text-xs text-amber-600"}>
                                                {formatPrice(product.price)}
                                            </td>
                                            <td className="hidden px-4 py-3 sm:table-cell">
                                                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                                                    {product.categoryName}
                                                </span>
                                            </td>
                                            <td className="hidden px-4 py-3 text-slate-600 md:table-cell">{product.images.length}</td>
                                            <td className="whitespace-nowrap px-4 py-3 text-right">
                                                <ButtonLink to={`/admin/product/edit/${product.id}`} variant="ghost" size="sm"
                                                            icon="pencil">Edit</ButtonLink>
                                                <Button variant="danger-ghost" size="sm" icon="trash"
                                                        onClick={() => setToDelete(product)}>Delete</Button>
                                            </td>
                                        </tr>
                                    );
                                })}
                                </tbody>
                            </table>
                        </Card>
                        <Pagination page={page} totalPages={result?.totalPages ?? 0} onChange={setPage} className="mt-6"/>
                        </>
                    )}

            <ConfirmDialog
                open={toDelete !== null}
                title="Delete product?"
                message={<>«{toDelete?.name}» and all its photos will be deleted. This cannot be undone.</>}
                loading={deleting}
                onConfirm={confirmDelete}
                onCancel={() => setToDelete(null)}
            />
        </>
    );
};

export default ProductListPage;
