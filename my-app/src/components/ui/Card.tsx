import {FC, HTMLAttributes} from "react";
import {cn} from "../../utils/cn.ts";

const Card: FC<HTMLAttributes<HTMLDivElement>> = ({className, ...rest}) => (
    <div className={cn("rounded-xl border border-slate-200 bg-white shadow-sm", className)} {...rest}/>
);

export default Card;
