import {FC, ReactNode} from "react";
import {cn} from "../../utils/cn.ts";

type Variant = "error" | "success" | "info";

const styles: Record<Variant, { box: string; icon: string }> = {
    error: {box: "border-red-200 bg-red-50 text-red-800", icon: "exclamation-circle"},
    success: {box: "border-green-200 bg-green-50 text-green-800", icon: "check-circle"},
    info: {box: "border-sky-200 bg-sky-50 text-sky-800", icon: "info-circle"},
};

interface Props {
    variant?: Variant;
    children: ReactNode;
    className?: string;
}

const Alert: FC<Props> = ({variant = "error", children, className}) => (
    <div role={variant === "error" ? "alert" : "status"}
         className={cn("flex items-start gap-2 rounded-lg border px-4 py-3 text-sm", styles[variant].box, className)}>
        <i className={`bi bi-${styles[variant].icon} mt-0.5`} aria-hidden="true"/>
        <div>{children}</div>
    </div>
);

export default Alert;
