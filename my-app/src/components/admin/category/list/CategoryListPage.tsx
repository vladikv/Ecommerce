import {useCallback, useEffect, useState} from "react";
import http_common from "../../../../http_common.ts";
import {ICategoryItem} from "../types.ts";
import PageHeader from "../../../ui/PageHeader.tsx";
import Button, {ButtonLink} from "../../../ui/Button.tsx";
import Card from "../../../ui/Card.tsx";
import EmptyState from "../../../ui/EmptyState.tsx";
import Alert from "../../../ui/Alert.tsx";
import ConfirmDialog from "../../../ui/ConfirmDialog.tsx";
import {PageSpinner} from "../../../ui/Spinner.tsx";
import {useToast} from "../../../ui/toast/useToast.ts";
import {assetUrl} from "../../../../utils/images.ts";
import {getErrorMessage} from "../../../../utils/errors.ts";

const CategoryListPage = () => {
    const toast = useToast();
    const [list, setList] = useState<ICategoryItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [toDelete, setToDelete] = useState<ICategoryItem | null>(null);
    const [deleting, setDeleting] = useState(false);

    const load = useCallback(() => {
        http_common.get<ICategoryItem[]>("/api/categories")
            .then(({data}) => { setList(data); setError(""); })
            .catch(err => setError(getErrorMessage(err, "Failed to load categories")))
            .finally(() => setLoading(false));
    }, []);

    useEffect(load, [load]);

    const confirmDelete = async () => {
        if (!toDelete) return;
        setDeleting(true);
        try {
            await http_common.delete(`/api/categories/${toDelete.id}`);
            toast.success(`Category "${toDelete.name}" deleted`);
            setList(l => l.filter(c => c.id !== toDelete.id));
        } catch (err) {
            toast.error(getErrorMessage(err, "Could not delete the category"));
        } finally {
            setDeleting(false);
            setToDelete(null);
        }
    };

    const newButton = <ButtonLink to="/admin/category/create" icon="plus-lg">New category</ButtonLink>;

    return (
        <>
            <PageHeader title="Categories" subtitle="Groups that products belong to" actions={newButton}/>

            {loading ? <PageSpinner/>
                : error ? <Alert>{error}</Alert>
                    : list.length === 0 ? (
                        <EmptyState icon="tags" title="No categories yet"
                                    description="Create the first category, then add products to it."
                                    action={newButton}/>
                    ) : (
                        <Card className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                                <tr>
                                    <th scope="col" className="px-4 py-3">Category</th>
                                    <th scope="col" className="hidden px-4 py-3 md:table-cell">Description</th>
                                    <th scope="col" className="px-4 py-3 text-right"><span className="sr-only">Actions</span></th>
                                </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                {list.map(item => (
                                    <tr key={item.id} className="hover:bg-slate-50">
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                <img src={assetUrl(item.imageSmall)} alt=""
                                                     className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover"/>
                                                <span className="font-medium text-slate-900">{item.name}</span>
                                            </div>
                                        </td>
                                        <td className="hidden max-w-md px-4 py-3 text-slate-600 md:table-cell">
                                            <p className="line-clamp-2">{item.description}</p>
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-right">
                                            <ButtonLink to={`/admin/category/edit/${item.id}`} variant="ghost" size="sm"
                                                        icon="pencil">Edit</ButtonLink>
                                            <Button variant="danger-ghost" size="sm" icon="trash"
                                                    onClick={() => setToDelete(item)}>Delete</Button>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </Card>
                    )}

            <ConfirmDialog
                open={toDelete !== null}
                title="Delete category?"
                message={<>«{toDelete?.name}» and its image will be deleted. This cannot be undone.</>}
                loading={deleting}
                onConfirm={confirmDelete}
                onCancel={() => setToDelete(null)}
            />
        </>
    );
}

export default CategoryListPage;
