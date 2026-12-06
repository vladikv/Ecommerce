import {useEffect, useState} from "react";
import http_common from "../../../../http_common.ts";
import {IProductItem} from "../types.ts";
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

const ProductListPage = () => {
    const toast = useToast();
    const [list, setList] = useState<IProductItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [toDelete, setToDelete] = useState<IProductItem | null>(null);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        http_common.get<IProductItem[]>("/api/products")
            .then(({data}) => setList(data))
            .catch(err => setError(getErrorMessage(err, "Failed to load products")))
            .finally(() => setLoading(false));
    }, []);

    const confirmDelete = async () => {
        if (!toDelete) return;
        setDeleting(true);
        try {
            await http_common.delete(`/api/products/${toDelete.id}`);
            toast.success(`Product "${toDelete.name}" deleted`);
            setList(l => l.filter(p => p.id !== toDelete.id));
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
            <PageHeader title="Products" subtitle={loading || error ? undefined : `${list.length} in the store`}
                        actions={newButton}/>

            {loading ? <PageSpinner/>
                : error ? <Alert>{error}</Alert>
                    : list.length === 0 ? (
                        <EmptyState icon="box-seam" title="No products yet"
                                    description="Add the first product with a few photos." action={newButton}/>
                    ) : (
                        <Card className="overflow-x-auto">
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
