import {FC} from "react";
import {cn} from "../../utils/cn.ts";

interface Props {
    size?: "sm" | "md" | "lg";
    /** Text for screen readers. */
    label?: string;
    className?: string;
}

const sizes = {sm: "h-4 w-4 border-2", md: "h-6 w-6 border-2", lg: "h-10 w-10 border-[3px]"};

const Spinner: FC<Props> = ({size = "md", label = "Loading", className}) => (
    <span role="status" className={cn("inline-flex", className)}>
        <span className={cn("animate-spin rounded-full border-current border-r-transparent", sizes[size])}
              aria-hidden="true"/>
        <span className="sr-only">{label}</span>
    </span>
);

/** Centered spinner for a page or a section that is loading. */
export const PageSpinner: FC<{ label?: string }> = ({label}) => (
    <div className="flex justify-center py-16 text-indigo-600">
        <Spinner size="lg" label={label}/>
    </div>
);

export default Spinner;
