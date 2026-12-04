import {screen} from "@testing-library/react";
import {Route, Routes, useLocation} from "react-router-dom";
import {afterEach, describe, expect, it} from "vitest";
import RequireAdmin from "./RequireAdmin.tsx";
import {endSession, startSession} from "./session.ts";
import {adminToken, userToken} from "../test/token.ts";
import {renderWithProviders} from "../test/render.tsx";

const LoginProbe = () => {
    const {search} = useLocation();
    return <p>login page {search}</p>;
};

const renderAt = (route: string) => renderWithProviders(
    <Routes>
        <Route path="/login" element={<LoginProbe/>}/>
        <Route path="/admin" element={<RequireAdmin/>}>
            <Route path="category/list" element={<p>admin content</p>}/>
        </Route>
    </Routes>,
    {route},
);

describe("RequireAdmin", () => {
    afterEach(() => endSession());

    it("sends guests to login and remembers the page", () => {
        renderAt("/admin/category/list");
        expect(screen.getByText("login page ?redirect=%2Fadmin%2Fcategory%2Flist")).toBeInTheDocument();
        expect(screen.queryByText("admin content")).not.toBeInTheDocument();
    });

    it("shows No access to a signed-in user without the admin role", () => {
        startSession(userToken());
        renderAt("/admin/category/list");
        expect(screen.getByText("No access")).toBeInTheDocument();
        expect(screen.queryByText("admin content")).not.toBeInTheDocument();
    });

    it("lets an admin in", () => {
        startSession(adminToken());
        renderAt("/admin/category/list");
        expect(screen.getByText("admin content")).toBeInTheDocument();
    });
});
