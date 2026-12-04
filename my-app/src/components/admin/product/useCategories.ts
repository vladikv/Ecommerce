import {useEffect, useState} from "react";
import http_common from "../../../http_common.ts";
import {ICategoryItem} from "../category/types.ts";
import {getErrorMessage} from "../../../utils/errors.ts";

/** Categories for the product form's select. */
export const useCategories = () => {
    const [categories, setCategories] = useState<ICategoryItem[]>();
    const [error, setError] = useState("");

    useEffect(() => {
        http_common.get<ICategoryItem[]>("/api/categories")
            .then(({data}) => setCategories(data))
            .catch(err => setError(getErrorMessage(err, "Failed to load categories")));
    }, []);

    return {categories, error};
};
