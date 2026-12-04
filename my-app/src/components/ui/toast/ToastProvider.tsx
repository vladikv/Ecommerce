import {FC, ReactNode, useCallback, useEffect, useMemo, useRef, useState} from "react";
import {cn} from "../../../utils/cn.ts";
import {ToastApi, ToastContext, ToastVariant} from "./toastContext.ts";

interface Toast {
    id: number;
    variant: ToastVariant;
    message: string;
}

const DURATION_MS = 4000;

const styles: Record<ToastVariant, { icon: string; color: string }> = {
    success: {icon: "check-circle-fill", color: "text-green-600"},
    error: {icon: "exclamation-circle-fill", color: "text-red-600"},
    info: {icon: "info-circle-fill", color: "text-indigo-600"},
};

/** Small notifications in the bottom-right corner that disappear after a few seconds. */
const ToastProvider: FC<{ children: ReactNode }> = ({children}) => {
    const [toasts, setToasts] = useState<Toast[]>([]);
    const nextId = useRef(1);
    const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

    const dismiss = useCallback((id: number) => {
        clearTimeout(timers.current.get(id));
        timers.current.delete(id);
        setToasts(list => list.filter(t => t.id !== id));
    }, []);

    const show = useCallback((variant: ToastVariant, message: string) => {
        const id = nextId.current++;
        setToasts(list => [...list, {id, variant, message}]);
        timers.current.set(id, setTimeout(() => dismiss(id), DURATION_MS));
    }, [dismiss]);

    useEffect(() => {
        const pending = timers.current;
        return () => pending.forEach(clearTimeout);
    }, []);

    const api = useMemo<ToastApi>(() => ({
        success: m => show("success", m),
        error: m => show("error", m),
        info: m => show("info", m),
    }), [show]);

    return (
        <ToastContext.Provider value={api}>
            {children}
            <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-80 flex-col gap-2">
                {toasts.map(t => (
                    <div key={t.id} role={t.variant === "error" ? "alert" : "status"}
                         className="pointer-events-auto flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-lg">
                        <i className={cn("bi", `bi-${styles[t.variant].icon}`, styles[t.variant].color)} aria-hidden="true"/>
                        <p className="flex-1">{t.message}</p>
                        <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss"
                                className="text-slate-400 hover:text-slate-700">
                            <i className="bi bi-x-lg" aria-hidden="true"/>
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
};

export default ToastProvider;
