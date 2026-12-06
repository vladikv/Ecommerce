import {describe, expect, it} from "vitest";
import {toProductFormData} from "./types.ts";

describe("toProductFormData", () => {
    it("repeats list keys so Spring binds them to List<...>", () => {
        const a = new File(["a"], "a.png", {type: "image/png"});
        const b = new File(["b"], "b.png", {type: "image/png"});
        const data = toProductFormData({
            name: "  Phone ", description: "Nice", price: "1299,5", categoryId: "3", images: [a, b], removeImageIds: [11, 12],
        });

        expect(data.get("name")).toBe("Phone");
        expect(data.get("categoryId")).toBe("3");
        expect(data.get("price")).toBe("1299.5");
        expect(data.getAll("images")).toHaveLength(2);
        expect(data.getAll("removeImageIds")).toEqual(["11", "12"]);
        expect(data.has("images[]")).toBe(false);
    });
});
