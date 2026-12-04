import {ButtonHTMLAttributes, FC, forwardRef, ReactNode} from "react";
import {Link, LinkProps} from "react-router-dom";
import {buttonClasses, ButtonSize, ButtonVariant} from "./buttonStyles.ts";
import Spinner from "./Spinner.tsx";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant;
    size?: ButtonSize;
    /** Shows a spinner and disables the button. */
    loading?: boolean;
    /** Bootstrap icon name without the "bi-" prefix, e.g. "plus-lg". */
    icon?: string;
    children?: ReactNode;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(({
    variant, size, loading = false, icon, className, children, disabled, type = "button", ...rest
}, ref) => (
    <button ref={ref} type={type} className={buttonClasses(variant, size, className)}
            disabled={disabled || loading} {...rest}>
        {loading ? <Spinner size="sm"/> : icon && <i className={`bi bi-${icon}`} aria-hidden="true"/>}
        {children}
    </button>
));
Button.displayName = "Button";

interface ButtonLinkProps extends LinkProps {
    variant?: ButtonVariant;
    size?: ButtonSize;
    icon?: string;
}

/** A router link that looks like a button. */
export const ButtonLink: FC<ButtonLinkProps> = ({variant, size, icon, className, children, ...rest}) => (
    <Link className={buttonClasses(variant, size, className)} {...rest}>
        {icon && <i className={`bi bi-${icon}`} aria-hidden="true"/>}
        {children}
    </Link>
);

export default Button;
