import {Link} from "react-router-dom";
import {ButtonLink} from "../ui/Button.tsx";
import {useAuth} from "../../auth/useAuth.ts";

const outlineLink = "inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white ring-1 ring-white/40 hover:bg-white/10";

const HomePage = () => {
    const {isAuth, isAdmin} = useAuth();
    return (
        <section className="rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 px-8 py-16 text-white shadow-sm">
            <p className="text-sm font-semibold uppercase tracking-widest text-indigo-200">Ecommerce</p>
            <h1 className="mt-2 max-w-xl text-3xl font-bold sm:text-4xl">Everything in one catalog</h1>
            <p className="mt-3 max-w-xl text-indigo-100">
                Browse products by category, look through the photos and pick what you like.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink to="/products" variant="secondary" icon="grid">Browse catalog</ButtonLink>
                {isAdmin ? (
                    <>
                        <Link to="/admin/category/list" className={outlineLink}>
                            <i className="bi bi-tags" aria-hidden="true"/> Manage categories
                        </Link>
                        <Link to="/admin/product/list" className={outlineLink}>
                            <i className="bi bi-box-seam" aria-hidden="true"/> Manage products
                        </Link>
                    </>
                ) : !isAuth && (
                    <Link to="/login" className={outlineLink}>
                        <i className="bi bi-box-arrow-in-right" aria-hidden="true"/> Log in
                    </Link>
                )}
            </div>
        </section>
    );
};

export default HomePage;
