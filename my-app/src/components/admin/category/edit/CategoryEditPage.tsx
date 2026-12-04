import {ChangeEvent, useEffect, useState} from "react";
import {useNavigate, useParams} from "react-router-dom";
import {useFormik} from "formik";
import * as Yup from "yup";
import http_common from "../../../../http_common.ts";
import {APP_ENV} from "../../../../env";
import {ICategoryItem} from "../list/types.ts";
import {ICategoryEdit} from "./types.ts";

const inputClass =
    "bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5";
const errorInputClass =
    "bg-red-50 border border-red-500 text-red-900 placeholder-red-700 text-sm rounded-lg focus:ring-red-500 focus:border-red-500 block w-full p-2.5";

const CategoryEditPage = () => {
    const {id} = useParams();
    const navigate = useNavigate();
    const [currentImage, setCurrentImage] = useState<string>("");
    const [error, setError] = useState<string>("");

    const schema = Yup.object().shape({
        name: Yup.string().required("Name is required").max(255, "Name must be smaller"),
        description: Yup.string().required("Description is required").max(4000, "Description must be smaller"),
    });

    const onSubmit = async (values: ICategoryEdit) => {
        try {
            await http_common.put(`/api/categories/${id}`, values, {
                headers: {"Content-Type": "multipart/form-data"},
            });
            navigate("/admin/category/list");
        } catch {
            setError("Server error");
        }
    };

    const formik = useFormik<ICategoryEdit>({
        initialValues: {name: "", description: "", image: null},
        validationSchema: schema,
        onSubmit,
    });
    const {values, errors, touched, handleChange, handleBlur, handleSubmit, setFieldValue, setValues} = formik;

    useEffect(() => {
        http_common
            .get<ICategoryItem>(`/api/categories/${id}`)
            .then(({data}) => {
                setValues({name: data.name, description: data.description ?? "", image: null});
                setCurrentImage(`${APP_ENV.BASE_URL}/${data.imageNormal}`);
            })
            .catch(() => setError("Category not found"));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.currentTarget.files && e.currentTarget.files[0];
        if (file) {
            setFieldValue("image", file);
        }
        e.target.value = "";
    };

    const preview = values.image ? URL.createObjectURL(values.image) : currentImage;

    return (
        <>
            <div className="mx-auto text-center">
                <h1 className="text-3xl font-bold text-black sm:text-4xl">Edit Category</h1>
            </div>

            {error && <div className="mt-4 text-sm text-red-600">{error}</div>}

            <form onSubmit={handleSubmit} className="mt-4">
                <div className="mb-6">
                    <input
                        className={errors.name && touched.name ? errorInputClass : inputClass}
                        type="text"
                        placeholder="Name"
                        name="name"
                        aria-label="Name"
                        value={values.name}
                        onChange={handleChange}
                        onBlur={handleBlur}
                    />
                    {errors.name && touched.name && (
                        <div className="mt-2 text-sm text-red-600">{errors.name}</div>
                    )}
                </div>

                <div className="mb-6">
                    <textarea
                        className={errors.description && touched.description ? errorInputClass : inputClass}
                        placeholder="Description"
                        name="description"
                        aria-label="Description"
                        value={values.description}
                        onChange={handleChange}
                        onBlur={handleBlur}
                    />
                    {errors.description && touched.description && (
                        <div className="mt-2 text-sm text-red-600">{errors.description}</div>
                    )}
                </div>

                <div className="mb-6">
                    <label
                        htmlFor="dropzone-file"
                        className="flex flex-col items-center justify-center w-full h-64 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100"
                    >
                        {preview ? (
                            <img src={preview} alt="Category" className="p-1 rounded-lg"
                                 style={{maxWidth: "100%", maxHeight: "100%"}}/>
                        ) : (
                            <p className="text-sm text-gray-500">Click to upload a new image</p>
                        )}
                    </label>
                    <input id="dropzone-file" type="file" className="hidden" name="image"
                           accept="image/*" onChange={handleFileChange}/>
                    <p className="mt-2 text-xs text-gray-500">Leave empty to keep the current image.</p>
                </div>

                <button
                    type="submit"
                    className="text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:ring-blue-300 font-medium rounded-lg text-sm px-5 py-2.5 mr-2 mb-2"
                >
                    Save
                </button>
                <button
                    type="button"
                    onClick={() => navigate("/admin/category/list")}
                    className="text-gray-700 bg-white border border-gray-300 hover:bg-gray-100 font-medium rounded-lg text-sm px-5 py-2.5 mb-2"
                >
                    Cancel
                </button>
            </form>
        </>
    );
};

export default CategoryEditPage;
