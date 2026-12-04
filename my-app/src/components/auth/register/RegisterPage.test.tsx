import {fireEvent, screen, waitFor} from "@testing-library/react";
import {AxiosError, AxiosHeaders} from "axios";
import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import RegisterPage from "./RegisterPage.tsx";
import http_common from "../../../http_common.ts";
import {endSession} from "../../../auth/session.ts";
import {userToken} from "../../../test/token.ts";
import {renderWithProviders} from "../../../test/render.tsx";
import {store} from "../../../store";

const fill = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), {target: {value}});

const fillValid = () => {
    fill("Email", "new@gmail.com");
    fill("First name", "Ivan");
    fill("Last name", "Petrenko");
    fill("Phone", "+380671234567");
    fill("Password", "secret1");
    fill("Repeat password", "secret1");
};

describe("RegisterPage", () => {
    const spyPost = () => vi.spyOn(http_common, "post");
    let post: ReturnType<typeof spyPost>;
    beforeEach(() => { post = spyPost(); });
    afterEach(() => { post.mockRestore(); endSession(); });

    it("checks that the passwords match before sending", async () => {
        renderWithProviders(<RegisterPage/>, {route: "/register"});
        fillValid();
        fill("Repeat password", "other");
        fireEvent.click(screen.getByRole("button", {name: "Create account"}));

        expect(await screen.findByText("Passwords do not match")).toBeInTheDocument();
        expect(post).not.toHaveBeenCalled();
    });

    it("sends the form without confirmPassword and logs the new user in", async () => {
        post.mockResolvedValue({data: {token: userToken()}});
        renderWithProviders(<RegisterPage/>, {route: "/register"});
        fillValid();
        fireEvent.click(screen.getByRole("button", {name: "Create account"}));

        await waitFor(() => expect(store.getState().auth.isAuth).toBe(true));
        expect(post).toHaveBeenCalledWith("/api/account/register", {
            email: "new@gmail.com", firstName: "Ivan", lastName: "Petrenko", phone: "+380671234567", password: "secret1",
        });
    });

    it("shows server field errors under the fields", async () => {
        const config = {headers: new AxiosHeaders()};
        post.mockRejectedValue(new AxiosError("Bad Request", "ERR_BAD_REQUEST", config, {}, {
            status: 400, statusText: "", headers: {}, config,
            data: {status: 400, error: "Bad Request", message: "Validation failed", errors: {email: "Email is not valid"}},
        }));
        renderWithProviders(<RegisterPage/>, {route: "/register"});
        fillValid();
        fireEvent.click(screen.getByRole("button", {name: "Create account"}));

        expect(await screen.findByText("Email is not valid")).toBeInTheDocument();
    });
});
