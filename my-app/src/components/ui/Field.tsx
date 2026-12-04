import {FC, ReactNode} from "react";
import {errorClass, hintClass, labelClass} from "./fieldStyles.ts";

interface Props {
    id: string;
    label: string;
    error?: string | false;
    hint?: string;
    children: ReactNode;
}

/** Label + control + error/hint. The control must use the same id and aria-describedby={`${id}-msg`}. */
const Field: FC<Props> = ({id, label, error, hint, children}) => (
    <div className="mb-5">
        <label htmlFor={id} className={labelClass}>{label}</label>
        {children}
        {error
            ? <p id={`${id}-msg`} className={errorClass}>{error}</p>
            : hint && <p id={`${id}-msg`} className={hintClass}>{hint}</p>}
    </div>
);

export default Field;
