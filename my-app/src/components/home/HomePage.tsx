import {Link} from "react-router-dom";
import {ButtonLink} from "../ui/Button.tsx";
import {useAuth} from "../../auth/useAuth.ts";

const HomePage = () => {
    const {isAuth, isAdmin} = useAuth();
    return (
        <section className="rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 px-8 py-16 text-white shadow-sm">
            <p className="text-sm font-semibold uppercase tracking-widest text-indigo-200">Ecommerce</p>
            <h1 className="mt-2 max-w-xl text-3xl font-bold sm:text-4xl">Manage your catalog in one place</h1>
            <p className="mt-3 max-w-xl text-indigo-100">
                Categories, products and images: upload once, and every size is generated automatically.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
                {isAdmin ? (
                    <>
                        <ButtonLink to="/admin/category/list" variant="secondary" icon="tags">Categories</ButtonLink>
                        <Link to="/admin/product/list"
                              className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white ring-1 ring-white/40 hover:bg-white/10">
                            <i className="bi bi-box-seam" aria-hidden="true"/> Products
                        </Link>
                    </>
                ) : !isAuth && (
                    <ButtonLink to="/login" variant="secondary" icon="box-arrow-in-right">Log in</ButtonLink>
                )}
            </div>
        </section>
    );
};

export default HomePage;
