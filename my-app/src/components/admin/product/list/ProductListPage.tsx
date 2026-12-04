import {useEffect, useState} from "react";
import axios from "axios";
import http_common from "../../../../http_common.ts";
import {IProductItem} from "./types.ts";
import PageHeader from "../../../ui/PageHeader.tsx";
import Card from "../../../ui/Card.tsx";
import EmptyState from "../../../ui/EmptyState.tsx";
import Alert from "../../../ui/Alert.tsx";
import {PageSpinner} from "../../../ui/Spinner.tsx";
import {imageUrl} from "../../../../utils/images.ts";
import {getErrorMessage} from "../../../../utils/errors.ts";

const ProductListPage = () => {
    const [list, setList] = useState<IProductItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        http_common
            .get<IProductItem[]>("/api/products")
            .then(resp => setList(resp.data))
            .catch(err => {
                const status = axios.isAxiosError(err) ? err.response?.status : undefined;
                setError(status === 401 || status === 403
                    ? "Log in as an administrator to see products."
                    : getErrorMessage(err, "Failed to load products."));
            })
            .finally(() => setLoading(false));
    }, []);

    return (
        <>
            <PageHeader title="Products" subtitle="Everything in the store"/>

            {loading ? <PageSpinner/>
                : error ? <Alert>{error}</Alert>
                    : list.length === 0 ? (
                        <EmptyState icon="box-seam" title="No products yet"/>
                    ) : (
                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {list.map(product => {
                                const image = product.images[0]?.image;
                                return (
                                    <Card key={product.id} className="overflow-hidden">
                                        {image ? (
                                            <img className="h-48 w-full bg-white object-contain"
                                                 src={imageUrl(image, 300)} alt={product.name}/>
                                        ) : (
                                            <div className="flex h-48 w-full items-center justify-center bg-slate-100 text-slate-400">
                                                <i className="bi bi-image text-3xl" aria-hidden="true"/>
                                            </div>
                                        )}
                                        <div className="border-t border-slate-100 p-4">
                                            <h2 className="font-semibold text-slate-900">{product.name}</h2>
                                            <p className="mt-1 line-clamp-3 text-sm text-slate-600">{product.description}</p>
                                        </div>
                                    </Card>
                                );
                            })}
                        </div>
                    )}
        </>
    );
};

export default ProductListPage;
