import {FC, ReactNode, useEffect, useRef} from "react";
import Button from "./Button.tsx";

interface Props {
    open: boolean;
    title: string;
    message?: ReactNode;
    confirmLabel?: string;
    cancelLabel?: string;
    /** Confirm button is red when true (default) — for destructive actions. */
    danger?: boolean;
    /** Spinner on the confirm button while the action runs. */
    loading?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

/** Modal "Are you sure?" dialog. Closes on Escape, on the backdrop and on Cancel. */
const ConfirmDialog: FC<Props> = ({
    open, title, message, confirmLabel = "Delete", cancelLabel = "Cancel",
    danger = true, loading = false, onConfirm, onCancel,
}) => {
    const cancelRef = useRef<HTMLButtonElement>(null);
    // Latest values for the key handler, so the effect does not re-run (and re-focus) on every render.
    const latest = useRef({onCancel, loading});
    latest.current = {onCancel, loading};

    useEffect(() => {
        if (!open) return;
        cancelRef.current?.focus();
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape" && !latest.current.loading) latest.current.onCancel();
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [open]);

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
             onClick={e => { if (e.target === e.currentTarget && !loading) onCancel(); }}>
            <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-message"
                 className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
                <div className="flex gap-4">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${danger ? "bg-red-100 text-red-600" : "bg-indigo-100 text-indigo-600"}`}>
                        <i className={`bi ${danger ? "bi-exclamation-triangle" : "bi-question-lg"}`} aria-hidden="true"/>
                    </div>
                    <div>
                        <h2 id="confirm-title" className="text-base font-semibold text-slate-900">{title}</h2>
                        {message && <div id="confirm-message" className="mt-1 text-sm text-slate-600">{message}</div>}
                    </div>
                </div>
                <div className="mt-6 flex justify-end gap-2">
                    <Button ref={cancelRef} variant="secondary" onClick={onCancel} disabled={loading}>
                        {cancelLabel}
                    </Button>
                    <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} loading={loading}>
                        {confirmLabel}
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default ConfirmDialog;
