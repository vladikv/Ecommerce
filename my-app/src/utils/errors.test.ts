import {AxiosError, AxiosHeaders} from "axios";
import {describe, expect, it} from "vitest";
import {getErrorMessage, getFieldErrors} from "./errors.ts";

const withResponse = (status: number, data: unknown) => {
    const config = {headers: new AxiosHeaders()};
    return new AxiosError("Request failed", "ERR_BAD_REQUEST", config, {}, {
        status, statusText: "", headers: {}, config, data,
    });
};

describe("errors", () => {
    it("reads the message and field errors from the backend JSON", () => {
        const err = withResponse(400, {
            status: 400, error: "Bad Request", message: "Validation failed", errors: {email: "Email is not valid"},
        });
        expect(getErrorMessage(err)).toBe("Validation failed");
        expect(getFieldErrors(err)).toEqual({email: "Email is not valid"});
    });

    it("falls back when the server sent no JSON body", () => {
        expect(getErrorMessage(withResponse(500, ""), "Oops")).toBe("Oops");
        expect(getFieldErrors(withResponse(500, ""))).toEqual({});
    });

    it("explains a network error", () => {
        expect(getErrorMessage(new AxiosError("Network Error", "ERR_NETWORK"))).toMatch(/cannot reach the server/i);
    });

    it("uses the fallback for non-HTTP errors", () => {
        expect(getErrorMessage(new Error("boom"), "Oops")).toBe("Oops");
    });
});
