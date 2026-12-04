import {useEffect, useState} from "react";
import axios from "axios";
import http_common from "../../../../http_common.ts";
import {APP_ENV} from "../../../../env";
import {IProductItem} from "./types.ts";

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
                    : "Failed to load products.");
            })
            .finally(() => setLoading(false));
    }, []);

    return (
        <>
            <div className="mx-auto max-w-2xl lg:text-center">
                <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                    Product List
                </h1>
            </div>

            {loading && <p className="mt-6 text-gray-500">Loading...</p>}
            {error && <p className="mt-6 text-red-600">{error}</p>}
            {!loading && !error && list.length === 0 && (
                <p className="mt-6 text-gray-500">No products yet.</p>
            )}

            {list.length > 0 && (
                <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {list.map(product => {
                        const image = product.images[0]?.image;
                        return (
                            <div key={product.id} className="bg-white border border-gray-200 rounded-lg shadow">
                                {image ? (
                                    <img
                                        className="w-full h-48 object-contain rounded-t-lg"
                                        src={`${APP_ENV.BASE_URL}/images/300_${image}`}
                                        alt={product.name}
                                    />
                                ) : (
                                    <div className="w-full h-48 flex items-center justify-center bg-gray-100 rounded-t-lg text-gray-400">
                                        No image
                                    </div>
                                )}
                                <div className="p-4">
                                    <h5 className="mb-2 text-xl font-semibold text-gray-900">{product.name}</h5>
                                    <p className="text-sm text-gray-600 line-clamp-3">{product.description}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </>
    );
};

export default ProductListPage;
