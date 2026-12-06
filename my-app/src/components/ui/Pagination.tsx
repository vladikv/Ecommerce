import {FC} from "react";
import {cn} from "../../utils/cn.ts";
import {pageItems} from "../../utils/pagination.ts";

interface Props {
    /** 1-based current page. */
    page: number;
    totalPages: number;
    onChange: (page: number) => void;
    className?: string;
}

const itemClass = "flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-sm font-medium";

/** Previous / numbers / next. Renders nothing for a single page. */
const Pagination: FC<Props> = ({page, totalPages, onChange, className}) => {
    if (totalPages <= 1) return null;
    const arrow = (to: number, label: string, icon: string) => (
        <button type="button" onClick={() => onChange(to)} disabled={to < 1 || to > totalPages}
                aria-label={label}
                className={cn(itemClass, "text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40")}>
            <i className={`bi bi-${icon}`} aria-hidden="true"/>
        </button>
    );
    return (
        <nav aria-label="Pagination" className={cn("flex flex-wrap items-center justify-center gap-1", className)}>
            {arrow(page - 1, "Previous page", "chevron-left")}
            {pageItems(page, totalPages).map((item, i) => item === "…"
                ? <span key={`gap-${i}`} className={cn(itemClass, "text-slate-400")} aria-hidden="true">…</span>
                : (
                    <button key={item} type="button" onClick={() => onChange(item)}
                            aria-label={`Page ${item}`} aria-current={item === page ? "page" : undefined}
                            className={cn(itemClass, item === page
                                ? "bg-indigo-600 text-white"
                                : "text-slate-700 hover:bg-slate-100")}>
                        {item}
                    </button>
                ))}
            {arrow(page + 1, "Next page", "chevron-right")}
        </nav>
    );
};

export default Pagination;
