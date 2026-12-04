import {FC, ReactNode} from "react";
import {Link} from "react-router-dom";

interface Props {
    title: string;
    subtitle?: string;
    /** Buttons on the right, e.g. "New category". */
    actions?: ReactNode;
    /** Shows "← label" above the title. */
    back?: { to: string; label: string };
}

const PageHeader: FC<Props> = ({title, subtitle, actions, back}) => (
    <div className="mb-6">
        {back && (
            <Link to={back.to} className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-indigo-600">
                <i className="bi bi-arrow-left" aria-hidden="true"/> {back.label}
            </Link>
        )}
        <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
                {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
            </div>
            {actions && <div className="flex gap-2">{actions}</div>}
        </div>
    </div>
);

export default PageHeader;
