import { Outlet } from "react-router-dom";
import DefaultHeader from "./DefaultHeader";

const DefaultLayout = () => {
    return (
        <>
            <DefaultHeader />
            <div className="mx-auto max-w-7xl px-6 lg:px-8">
                {/* Renders the nested route component for this layout. */}
                <Outlet/>
            </div>
        </>
    );
};

export default DefaultLayout;
