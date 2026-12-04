import {FC} from "react";
import {FormikHelpers, useFormik} from "formik";
import * as Yup from "yup";
import {ICategoryFormValues} from "./types.ts";
import TextField from "../../ui/TextField.tsx";
import TextArea from "../../ui/TextArea.tsx";
import ImageDropzone from "../../ui/ImageDropzone.tsx";
import Button, {ButtonLink} from "../../ui/Button.tsx";
import Card from "../../ui/Card.tsx";

interface Props {
    initialValues?: ICategoryFormValues;
    /** URL of the current image when editing; then a new image is optional. */
    currentImageUrl?: string;
    /** Names of other categories, to warn about duplicates before sending. */
    takenNames?: string[];
    submitLabel: string;
    onSubmit: (values: ICategoryFormValues, helpers: FormikHelpers<ICategoryFormValues>) => Promise<void>;
}

const empty: ICategoryFormValues = {name: "", description: "", image: null};

/** Create and edit share this form; edit passes initialValues and currentImageUrl. */
const CategoryForm: FC<Props> = ({initialValues = empty, currentImageUrl, takenNames = [], submitLabel, onSubmit}) => {
    const editing = currentImageUrl !== undefined;

    const schema = Yup.object({
        name: Yup.string().trim()
            .required("Name is required")
            .max(255, "Name must be at most 255 characters")
            .test("unique", "A category with this name already exists",
                v => !v || !takenNames.some(n => n.toLowerCase() === v.trim().toLowerCase())),
        description: Yup.string()
            .required("Description is required")
            .max(4000, "Description must be at most 4000 characters"),
        image: editing ? Yup.mixed().nullable() : Yup.mixed().required("Image is required"),
    });

    const formik = useFormik<ICategoryFormValues>({
        initialValues,
        validationSchema: schema,
        onSubmit,
    });
    const {values, errors, touched, isSubmitting, getFieldProps, setFieldValue, setFieldTouched, handleSubmit} = formik;

    return (
        <Card className="max-w-2xl p-6">
            <form onSubmit={handleSubmit} noValidate>
                <TextField label="Name" placeholder="e.g. Smartphones" {...getFieldProps("name")}
                           error={touched.name && errors.name}/>
                <TextArea label="Description" placeholder="What belongs to this category" {...getFieldProps("description")}
                          error={touched.description && errors.description}/>
                <ImageDropzone
                    id="image"
                    label="Image"
                    files={values.image ? [values.image] : []}
                    onChange={files => {
                        setFieldValue("image", files[0] ?? null);
                        setFieldTouched("image", true, false);
                    }}
                    existing={currentImageUrl ? [{key: "current", url: currentImageUrl}] : []}
                    error={touched.image && errors.image}
                    hint={editing ? "Leave as is to keep the current image." : undefined}
                />
                <div className="flex gap-2">
                    <Button type="submit" loading={isSubmitting} icon="check-lg">{submitLabel}</Button>
                    <ButtonLink to="/admin/category/list" variant="secondary">Cancel</ButtonLink>
                </div>
            </form>
        </Card>
    );
};

export default CategoryForm;
