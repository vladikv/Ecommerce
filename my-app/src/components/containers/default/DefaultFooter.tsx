const DefaultFooter = () => (
    <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm text-slate-500 sm:px-6 lg:px-8">
            <span>© {new Date().getFullYear()} Ecommerce</span>
            <span>Spring Boot · React · MariaDB</span>
        </div>
    </footer>
);

export default DefaultFooter;
