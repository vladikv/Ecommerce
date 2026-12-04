import {useContext} from "react";
import {ToastApi, ToastContext} from "./toastContext.ts";

/** toast.success("Saved") — needs <ToastProvider> above (see main.tsx). */
export const useToast = (): ToastApi => {
    const api = useContext(ToastContext);
    if (!api) throw new Error("useToast must be used inside <ToastProvider>");
    return api;
};
