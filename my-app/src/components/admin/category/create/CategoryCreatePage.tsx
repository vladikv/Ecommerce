import {useEffect, useState} from "react";
import {useNavigate} from "react-router-dom";
import {FormikHelpers} from "formik";
import http_common from "../../../../http_common.ts";
import {ICategoryFormValues, ICategoryItem} from "../types.ts";
import CategoryForm from "../CategoryForm.tsx";
import PageHeader from "../../../ui/PageHeader.tsx";
import {useToast} from "../../../ui/toast/useToast.ts";
import {getErrorMessage, getFieldErrors} from "../../../../utils/errors.ts";

const CategoryCreatePage = () => {
    const navigate = useNavigate();
    const toast = useToast();
    const [takenNames, setTakenNames] = useState<string[]>([]);

    useEffect(() => {
        http_common.get<ICategoryItem[]>("/api/categories")
            .then(({data}) => setTakenNames(data.map(c => c.name)))
            .catch(() => { /* only used for the duplicate-name hint */ });
    }, []);

    const onSubmit = async (values: ICategoryFormValues, {setErrors}: FormikHelpers<ICategoryFormValues>) => {
        try {
            await http_common.post("/api/categories", values, {
                headers: {"Content-Type": "multipart/form-data"},
            });
            toast.success(`Category "${values.name}" created`);
            navigate("/admin/category/list");
        } catch (err) {
            setErrors(getFieldErrors(err));
            toast.error(getErrorMessage(err, "Could not create the category"));
        }
    };

    return (
        <>
            <PageHeader title="New category" back={{to: "/admin/category/list", label: "Categories"}}/>
            <CategoryForm submitLabel="Create" takenNames={takenNames} onSubmit={onSubmit}/>
        </>
    );
};

export default CategoryCreatePage;
