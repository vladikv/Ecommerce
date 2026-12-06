import {describe, expect, it} from "vitest";
import {formatPrice, normalizePrice} from "./price.ts";

// Intl puts non-breaking spaces between groups and before the symbol: compare without them.
const plain = (s: string) => s.replace(/\s/g, " ");

describe("price", () => {
    it("formats with two decimals and the currency", () => {
        expect(plain(formatPrice(1299.5))).toBe("1 299,50 ₴");
        expect(plain(formatPrice(7))).toBe("7,00 ₴");
    });

    it("shows a placeholder for products without a price", () => {
        expect(formatPrice(0)).toBe("No price yet");
    });

    it("accepts a comma as the decimal separator", () => {
        expect(normalizePrice(" 12,5 ")).toBe("12.5");
        expect(normalizePrice("99.90")).toBe("99.90");
    });
});
