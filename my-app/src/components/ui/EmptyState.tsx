import {FC, ReactNode} from "react";

interface Props {
    /** Bootstrap icon name without the "bi-" prefix. */
    icon?: string;
    title: string;
    description?: string;
    action?: ReactNode;
}

const EmptyState: FC<Props> = ({icon = "inbox", title, description, action}) => (
    <div className="flex flex-col items-center rounded-xl border-2 border-dashed border-slate-200 px-6 py-14 text-center">
        <i className={`bi bi-${icon} text-4xl text-slate-300`} aria-hidden="true"/>
        <h2 className="mt-3 text-base font-semibold text-slate-900">{title}</h2>
        {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
        {action && <div className="mt-5">{action}</div>}
    </div>
);

export default EmptyState;
