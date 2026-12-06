import {useEffect, useState} from "react";
import {useNavigate, useParams} from "react-router-dom";
import {FormikHelpers} from "formik";
import http_common from "../../../../http_common.ts";
import {IProductFormValues, IProductItem, toProductFormData} from "../types.ts";
import ProductForm from "../ProductForm.tsx";
import {useCategories} from "../../../../hooks/useCategories.ts";
import PageHeader from "../../../ui/PageHeader.tsx";
import {PageSpinner} from "../../../ui/Spinner.tsx";
import Alert from "../../../ui/Alert.tsx";
import {useToast} from "../../../ui/toast/useToast.ts";
import {getErrorMessage, getFieldErrors} from "../../../../utils/errors.ts";

const ProductEditPage = () => {
    const {id} = useParams();
    const navigate = useNavigate();
    const toast = useToast();
    const {categories, error: categoriesError} = useCategories();
    const [product, setProduct] = useState<IProductItem>();
    const [loadError, setLoadError] = useState("");

    useEffect(() => {
        http_common.get<IProductItem>(`/api/products/${id}`)
            .then(({data}) => setProduct(data))
            .catch(err => setLoadError(getErrorMessage(err, "Product not found")));
    }, [id]);

    const onSubmit = async (values: IProductFormValues, {setErrors}: FormikHelpers<IProductFormValues>) => {
        try {
            await http_common.put(`/api/products/${id}`, toProductFormData(values), {
                headers: {"Content-Type": "multipart/form-data"},
            });
            toast.success("Changes saved");
            navigate("/admin/product/list");
        } catch (err) {
            setErrors(getFieldErrors(err));
            toast.error(getErrorMessage(err, "Could not save the product"));
        }
    };

    const error = loadError || categoriesError;

    return (
        <>
            <PageHeader title="Edit product" subtitle={product?.name}
                        back={{to: "/admin/product/list", label: "Products"}}/>
            {error ? <Alert>{error}</Alert>
                : !product || !categories ? <PageSpinner/>
                    : <ProductForm
                        categories={categories}
                        currentImages={product.images}
                        initialValues={{
                            name: product.name,
                            description: product.description ?? "",
                            price: product.price > 0 ? String(product.price) : "",
                            categoryId: String(product.categoryId),
                            images: [],
                            removeImageIds: [],
                        }}
                        submitLabel="Save changes"
                        onSubmit={onSubmit}/>}
        </>
    );
};

export default ProductEditPage;
