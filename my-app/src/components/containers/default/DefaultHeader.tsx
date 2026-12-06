import {useState} from "react";
import {Link, NavLink, useNavigate} from "react-router-dom";
import {useAuth} from "../../../auth/useAuth.ts";
import {useCart} from "../../../cart/useCart.ts";
import {logout as endServerSession} from "../../../auth/session.ts";
import {useToast} from "../../ui/toast/useToast.ts";
import {cn} from "../../../utils/cn.ts";
import {buttonClasses} from "../../ui/buttonStyles.ts";

/** auth: shown only when signed in; admin: only to admins. */
const links = [
    {to: "/", label: "Home", icon: "house", end: true, admin: false, auth: false},
    {to: "/products", label: "Catalog", icon: "grid", end: false, admin: false, auth: false},
    {to: "/orders", label: "My orders", icon: "receipt", end: false, admin: false, auth: true},
    {to: "/admin/category/list", label: "Categories", icon: "tags", end: false, admin: true, auth: true},
    {to: "/admin/product/list", label: "Products", icon: "box-seam", end: false, admin: true, auth: true},
    {to: "/admin/order/list", label: "Orders", icon: "clipboard-check", end: false, admin: true, auth: true},
];

const navClass = ({isActive}: { isActive: boolean }) => cn(
    "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
    isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
);

const DefaultHeader = () => {
    const {isAuth, user, isAdmin} = useAuth();
    const {count} = useCart();
    const navigate = useNavigate();
    const toast = useToast();
    const [menuOpen, setMenuOpen] = useState(false);
    const close = () => setMenuOpen(false);

    const logout = () => {
        close();
        void endServerSession();
        toast.info("You have been logged out");
        navigate("/login");
    };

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
                    {links.filter(l => (!l.admin || isAdmin) && (!l.auth || isAuth)).map(l => (
                        <li key={l.to}>
                            <NavLink to={l.to} end={l.end} className={navClass} onClick={close}>
                                <i className={`bi bi-${l.icon}`} aria-hidden="true"/>{l.label}
                            </NavLink>
                        </li>
                    ))}
                </ul>

                <div className="ml-auto flex items-center gap-2">
                    <Link to="/cart" onClick={close}
                          aria-label={count > 0 ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart"}
                          className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900">
                        <i className="bi bi-cart3 text-xl" aria-hidden="true"/>
                        {count > 0 && (
                            <span aria-hidden="true"
                                  className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1 text-xs font-semibold text-white">
                                {count > 99 ? "99+" : count}
                            </span>
                        )}
                    </Link>
                    {isAuth ? (
                        <>
                            <span className="hidden items-center gap-2 text-sm text-slate-600 sm:flex">
                                <i className="bi bi-person-circle text-lg text-slate-400" aria-hidden="true"/>
                                {user?.email}
                                {isAdmin && <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-xs font-semibold text-indigo-700">admin</span>}
                            </span>
                            <button type="button" onClick={logout} className={buttonClasses("ghost", "sm")}>
                                <i className="bi bi-box-arrow-right" aria-hidden="true"/> Log out
                            </button>
                        </>
                    ) : (
                        <>
                            <Link to="/register" className={buttonClasses("ghost", "sm")} onClick={close}>Sign up</Link>
                            <Link to="/login" className={buttonClasses("primary", "sm")} onClick={close}>
                                <i className="bi bi-box-arrow-in-right" aria-hidden="true"/> Log in
                            </Link>
                        </>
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
