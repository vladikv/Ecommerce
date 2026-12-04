import {FC, TextareaHTMLAttributes} from "react";
import Field from "./Field.tsx";
import {controlClass} from "./fieldStyles.ts";

interface Props extends TextareaHTMLAttributes<HTMLTextAreaElement> {
    name: string;
    label: string;
    error?: string | false;
    hint?: string;
}

const TextArea: FC<Props> = ({name, label, error, hint, id, rows = 4, ...rest}) => {
    const inputId = id ?? name;
    return (
        <Field id={inputId} label={label} error={error} hint={hint}>
            <textarea id={inputId} name={name} rows={rows} className={controlClass(!!error)}
                      aria-invalid={!!error} aria-describedby={error || hint ? `${inputId}-msg` : undefined} {...rest}/>
        </Field>
    );
};

export default TextArea;
