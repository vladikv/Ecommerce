import axios from "axios";

/** JSON body the backend returns for every error (GlobalExceptionHandler). */
export interface ApiError {
    status: number;
    error: string;
    message: string;
    errors?: Record<string, string>;
}

const apiError = (err: unknown): ApiError | undefined => {
    if (axios.isAxiosError(err) && err.response?.data && typeof err.response.data === "object") {
        return err.response.data as ApiError;
    }
    return undefined;
};

/** Human-readable message from a failed request, or the fallback when the server sent none. */
export const getErrorMessage = (err: unknown, fallback = "Something went wrong. Please try again."): string => {
    if (axios.isAxiosError(err) && !err.response) {
        return "Cannot reach the server. Is the backend running?";
    }
    return apiError(err)?.message ?? fallback;
};

/** Per-field validation errors (400) in the shape Formik's setErrors expects. */
export const getFieldErrors = (err: unknown): Record<string, string> => apiError(err)?.errors ?? {};
