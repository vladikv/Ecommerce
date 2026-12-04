import {useState} from "react";
import {Link, NavLink} from "react-router-dom";
import {useSelector} from "react-redux";
import {RootState} from "../../../store";
import {cn} from "../../../utils/cn.ts";
import {buttonClasses} from "../../ui/buttonStyles.ts";

const links = [
    {to: "/", label: "Home", icon: "house", end: true},
    {to: "/admin/category/list", label: "Categories", icon: "tags", end: false},
    {to: "/admin/product/list", label: "Products", icon: "box-seam", end: false},
];

const navClass = ({isActive}: { isActive: boolean }) => cn(
    "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
    isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
);

const DefaultHeader = () => {
    const {isAuth, user} = useSelector((state: RootState) => state.auth);
    const [menuOpen, setMenuOpen] = useState(false);
    const close = () => setMenuOpen(false);

    return (
        <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
            <nav className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
                <Link to="/" className="flex items-center gap-2 text-lg font-bold text-slate-900" onClick={close}>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                        <i className="bi bi-bag" aria-hidden="true"/>
                    </span>
                    Ecommerce
                </Link>

                <ul className={cn(
                    "order-last w-full flex-col gap-1 md:order-none md:flex md:w-auto md:flex-row",
                    menuOpen ? "flex" : "hidden",
                )}>
                    {links.map(l => (
                        <li key={l.to}>
                            <NavLink to={l.to} end={l.end} className={navClass} onClick={close}>
                                <i className={`bi bi-${l.icon}`} aria-hidden="true"/>{l.label}
                            </NavLink>
                        </li>
                    ))}
                </ul>

                <div className="ml-auto flex items-center gap-2">
                    {isAuth ? (
                        <span className="hidden items-center gap-2 text-sm text-slate-600 sm:flex">
                            <i className="bi bi-person-circle text-lg text-slate-400" aria-hidden="true"/>
                            {user?.email}
                        </span>
                    ) : (
                        <Link to="/login" className={buttonClasses("primary", "sm")} onClick={close}>
                            <i className="bi bi-box-arrow-in-right" aria-hidden="true"/> Log in
                        </Link>
                    )}
                    <button type="button" onClick={() => setMenuOpen(o => !o)}
                            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
                            aria-label="Toggle menu" aria-expanded={menuOpen}>
                        <i className={`bi ${menuOpen ? "bi-x-lg" : "bi-list"} text-xl`} aria-hidden="true"/>
                    </button>
                </div>
            </nav>
        </header>
    );
}
export default DefaultHeader;
