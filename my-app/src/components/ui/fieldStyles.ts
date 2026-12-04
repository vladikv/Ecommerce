import {cn} from "../../utils/cn.ts";

export const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";
export const errorClass = "mt-1.5 text-sm text-red-600";
export const hintClass = "mt-1.5 text-xs text-slate-500";

export const controlClass = (invalid: boolean) => cn(
    "block w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm " +
    "placeholder:text-slate-400 focus:outline-none focus:ring-4",
    invalid
        ? "border-red-400 focus:border-red-500 focus:ring-red-100"
        : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100",
);
