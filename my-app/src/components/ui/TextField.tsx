import {FC, InputHTMLAttributes} from "react";
import Field from "./Field.tsx";
import {controlClass} from "./fieldStyles.ts";

interface Props extends InputHTMLAttributes<HTMLInputElement> {
    name: string;
    label: string;
    /** Shown under the input; pass `touched.x && errors.x` from Formik. */
    error?: string | false;
    hint?: string;
}

/** Labelled input. With Formik: <TextField label="Email" {...formik.getFieldProps("email")} error={...}/> */
const TextField: FC<Props> = ({name, label, error, hint, id, type = "text", ...rest}) => {
    const inputId = id ?? name;
    return (
        <Field id={inputId} label={label} error={error} hint={hint}>
            <input id={inputId} name={name} type={type} className={controlClass(!!error)}
                   aria-invalid={!!error} aria-describedby={error || hint ? `${inputId}-msg` : undefined} {...rest}/>
        </Field>
    );
};

export default TextField;
