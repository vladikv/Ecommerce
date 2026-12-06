import {useNavigate} from "react-router-dom";
import {FormikHelpers} from "formik";
import http_common from "../../../../http_common.ts";
import {IProductFormValues, IProductItem, toProductFormData} from "../types.ts";
import ProductForm from "../ProductForm.tsx";
import {useCategories} from "../../../../hooks/useCategories.ts";
import PageHeader from "../../../ui/PageHeader.tsx";
import {PageSpinner} from "../../../ui/Spinner.tsx";
import Alert from "../../../ui/Alert.tsx";
import EmptyState from "../../../ui/EmptyState.tsx";
import {ButtonLink} from "../../../ui/Button.tsx";
import {useToast} from "../../../ui/toast/useToast.ts";
import {getErrorMessage, getFieldErrors} from "../../../../utils/errors.ts";

const ProductCreatePage = () => {
    const navigate = useNavigate();
    const toast = useToast();
    const {categories, error} = useCategories();

    const onSubmit = async (values: IProductFormValues, {setErrors}: FormikHelpers<IProductFormValues>) => {
        try {
            const {data} = await http_common.post<IProductItem>("/api/products", toProductFormData(values), {
                headers: {"Content-Type": "multipart/form-data"},
            });
            toast.success(`Product "${data.name}" created`);
            navigate("/admin/product/list");
        } catch (err) {
            setErrors(getFieldErrors(err));
            toast.error(getErrorMessage(err, "Could not create the product"));
        }
    };

    return (
        <>
            <PageHeader title="New product" back={{to: "/admin/product/list", label: "Products"}}/>
            {error ? <Alert>{error}</Alert>
                : !categories ? <PageSpinner/>
                    : categories.length === 0 ? (
                        <EmptyState icon="tags" title="Create a category first"
                                    description="Every product belongs to a category."
                                    action={<ButtonLink to="/admin/category/create" icon="plus-lg">New category</ButtonLink>}/>
                    ) : <ProductForm categories={categories} submitLabel="Create" onSubmit={onSubmit}/>}
        </>
    );
};

export default ProductCreatePage;
