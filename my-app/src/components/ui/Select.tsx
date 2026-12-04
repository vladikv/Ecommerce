import {FC, SelectHTMLAttributes} from "react";
import Field from "./Field.tsx";
import {controlClass} from "./fieldStyles.ts";

export interface SelectOption {
    value: string | number;
    label: string;
}

interface Props extends SelectHTMLAttributes<HTMLSelectElement> {
    name: string;
    label: string;
    options: SelectOption[];
    /** First, empty option, e.g. "Choose a category". */
    placeholder?: string;
    error?: string | false;
    hint?: string;
}

const Select: FC<Props> = ({name, label, options, placeholder, error, hint, id, ...rest}) => {
    const inputId = id ?? name;
    return (
        <Field id={inputId} label={label} error={error} hint={hint}>
            <select id={inputId} name={name} className={controlClass(!!error)}
                    aria-invalid={!!error} aria-describedby={error || hint ? `${inputId}-msg` : undefined} {...rest}>
                {placeholder !== undefined && <option value="">{placeholder}</option>}
                {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
        </Field>
    );
};

export default Select;
