import {FC} from "react";
import {FormikHelpers, useFormik} from "formik";
import * as Yup from "yup";
import {IProductFormValues, IProductImage} from "./types.ts";
import {ICategoryItem} from "../category/types.ts";
import TextField from "../../ui/TextField.tsx";
import TextArea from "../../ui/TextArea.tsx";
import Select from "../../ui/Select.tsx";
import ImageDropzone from "../../ui/ImageDropzone.tsx";
import Button, {ButtonLink} from "../../ui/Button.tsx";
import Card from "../../ui/Card.tsx";
import {imageUrl} from "../../../utils/images.ts";
import {CURRENCY, normalizePrice} from "../../../utils/price.ts";

interface Props {
    categories: ICategoryItem[];
    initialValues?: IProductFormValues;
    /** Images the product already has (edit). */
    currentImages?: IProductImage[];
    submitLabel: string;
    onSubmit: (values: IProductFormValues, helpers: FormikHelpers<IProductFormValues>) => Promise<void>;
}

const empty: IProductFormValues = {name: "", description: "", price: "", categoryId: "", images: [], removeImageIds: []};

/** Create and edit share this form. Limits match ProductCreateDTO / ProductUpdateDTO. */
const ProductForm: FC<Props> = ({categories, initialValues = empty, currentImages = [], submitLabel, onSubmit}) => {
    const schema = Yup.object({
        name: Yup.string().trim().required("Name is required").max(250, "Name must be at most 250 characters"),
        description: Yup.string().max(4000, "Description must be at most 4000 characters"),
        price: Yup.string().required("Price is required")
            .test("format", "Enter a number with at most 2 decimals, e.g. 499.99",
                v => !v || /^\d{1,8}([.]\d{1,2})?$/.test(normalizePrice(v)))
            .test("positive", "Price must be greater than 0",
                v => !v || !/^\d{1,8}([.]\d{1,2})?$/.test(normalizePrice(v)) || Number(normalizePrice(v)) > 0),
        categoryId: Yup.string().required("Choose a category"),
        images: Yup.array().test("at-least-one", "At least one image is required", function (files) {
            const removed: number[] = this.parent.removeImageIds ?? [];
            const kept = currentImages.filter(img => !removed.includes(img.id)).length;
            return kept + (files?.length ?? 0) > 0;
        }),
    });

    const formik = useFormik<IProductFormValues>({initialValues, validationSchema: schema, onSubmit});
    const {values, errors, touched, isSubmitting, getFieldProps, setFieldValue, setFieldTouched, handleSubmit} = formik;

    const kept = currentImages.filter(img => !values.removeImageIds.includes(img.id));
    const imagesError = touched.images && typeof errors.images === "string" ? errors.images : undefined;

    return (
        <Card className="max-w-3xl p-6">
            <form onSubmit={handleSubmit} noValidate>
                <TextField label="Name" placeholder="e.g. iPhone 15" {...getFieldProps("name")}
                           error={touched.name && errors.name}/>
                <TextField label={`Price, ${CURRENCY}`} id="price" inputMode="decimal" placeholder="e.g. 499.99"
                           {...getFieldProps("price")} error={touched.price && errors.price}/>
                <Select label="Category" placeholder="Choose a category"
                        options={categories.map(c => ({value: c.id, label: c.name}))}
                        {...getFieldProps("categoryId")} error={touched.categoryId && errors.categoryId}/>
                <TextArea label="Description" rows={5} placeholder="Features, size, materials..."
                          {...getFieldProps("description")} error={touched.description && errors.description}/>
                <ImageDropzone
                    id="images"
                    label="Images"
                    multiple
                    files={values.images}
                    onChange={files => {
                        setFieldValue("images", files);
                        setFieldTouched("images", true, false);
                    }}
                    existing={kept.map(img => ({key: img.id, url: imageUrl(img.image, 300)}))}
                    onRemoveExisting={key => {
                        setFieldValue("removeImageIds", [...values.removeImageIds, Number(key)]);
                        setFieldTouched("images", true, false);
                    }}
                    error={imagesError}
                    hint="The first image is the cover in the catalog."
                />
                <div className="flex gap-2">
                    <Button type="submit" loading={isSubmitting} icon="check-lg">{submitLabel}</Button>
                    <ButtonLink to="/admin/product/list" variant="secondary">Cancel</ButtonLink>
                </div>
            </form>
        </Card>
    );
};

export default ProductForm;
