import {Outlet} from "react-router-dom";
import DefaultHeader from "./DefaultHeader";
import DefaultFooter from "./DefaultFooter.tsx";

const DefaultLayout = () => (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
        <DefaultHeader/>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
            {/* Renders the nested route component for this layout. */}
            <Outlet/>
        </main>
        <DefaultFooter/>
    </div>
);

export default DefaultLayout;
