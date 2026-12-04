import {useEffect, useState} from "react";
import {useNavigate, useParams} from "react-router-dom";
import {FormikHelpers} from "formik";
import http_common from "../../../../http_common.ts";
import {ICategoryFormValues, ICategoryItem} from "../types.ts";
import CategoryForm from "../CategoryForm.tsx";
import PageHeader from "../../../ui/PageHeader.tsx";
import {PageSpinner} from "../../../ui/Spinner.tsx";
import Alert from "../../../ui/Alert.tsx";
import {useToast} from "../../../ui/toast/useToast.ts";
import {assetUrl} from "../../../../utils/images.ts";
import {getErrorMessage, getFieldErrors} from "../../../../utils/errors.ts";

const CategoryEditPage = () => {
    const {id} = useParams();
    const navigate = useNavigate();
    const toast = useToast();
    const [category, setCategory] = useState<ICategoryItem>();
    const [takenNames, setTakenNames] = useState<string[]>([]);
    const [loadError, setLoadError] = useState("");

    useEffect(() => {
        http_common.get<ICategoryItem>(`/api/categories/${id}`)
            .then(({data}) => setCategory(data))
            .catch(err => setLoadError(getErrorMessage(err, "Category not found")));
        http_common.get<ICategoryItem[]>("/api/categories")
            .then(({data}) => setTakenNames(data.filter(c => String(c.id) !== id).map(c => c.name)))
            .catch(() => { /* only used for the duplicate-name hint */ });
    }, [id]);

    const onSubmit = async (values: ICategoryFormValues, {setErrors}: FormikHelpers<ICategoryFormValues>) => {
        try {
            await http_common.put(`/api/categories/${id}`, values, {
                headers: {"Content-Type": "multipart/form-data"},
            });
            toast.success("Changes saved");
            navigate("/admin/category/list");
        } catch (err) {
            setErrors(getFieldErrors(err));
            toast.error(getErrorMessage(err, "Could not save the category"));
        }
    };

    return (
        <>
            <PageHeader title="Edit category" subtitle={category?.name}
                        back={{to: "/admin/category/list", label: "Categories"}}/>
            {loadError ? <Alert>{loadError}</Alert>
                : !category ? <PageSpinner/>
                    : <CategoryForm
                        submitLabel="Save changes"
                        initialValues={{name: category.name, description: category.description ?? "", image: null}}
                        currentImageUrl={assetUrl(category.imageNormal)}
                        takenNames={takenNames}
                        onSubmit={onSubmit}/>}
        </>
    );
};

export default CategoryEditPage;
