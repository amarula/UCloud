import {expect, test} from "@playwright/test";
import {parseLocalizedNumber, parseNumber} from "../../app/Utilities/NumberFormatting";

test.describe("parseNumber", () => {
    test("parses plain integers and decimals", () => {
        expect(parseNumber("42", ".")).toBe(42);
        expect(parseNumber("-1.5", ".")).toBe(-1.5);
        expect(parseNumber("+0.5", ".")).toBe(0.5);
        expect(parseNumber(".5", ".")).toBe(0.5);
        expect(parseNumber("12.", ".")).toBe(12);
    });

    test("accepts correctly grouped input", () => {
        expect(parseNumber("1,234", ".")).toBe(1234);
        expect(parseNumber("1,234,567.89", ".")).toBe(1234567.89);
        expect(parseNumber("1.234", ",")).toBe(1234);
        expect(parseNumber("1.234.567,89", ",")).toBe(1234567.89);
        expect(parseNumber("1 234.5", ".")).toBe(1234.5);
        expect(parseNumber("1 234,5", ",")).toBe(1234.5);
    });

    test("a dot is a decimal point in the dot locale", () => {
        expect(parseNumber("1.234", ".")).toBe(1.234);
    });

    test("rejects malformed grouping and mixed separators", () => {
        expect(parseNumber("1,23", ".")).toBeNull();
        expect(parseNumber("1,234.5", ",")).toBeNull();
        expect(parseNumber("1.234,5", ".")).toBeNull();
        expect(parseNumber("1.2.3", ".")).toBeNull();
        expect(parseNumber("1,2,3", ",")).toBeNull();
    });

    test("rejects empty and non-numeric input", () => {
        expect(parseNumber("", ".")).toBeNull();
        expect(parseNumber("   ", ".")).toBeNull();
        expect(parseNumber("abc", ".")).toBeNull();
        expect(parseNumber("-", ".")).toBeNull();
        expect(parseNumber(".", ".")).toBeNull();
    });

    test("parseLocalizedNumber falls back to the dot separator without storage", () => {
        expect(parseLocalizedNumber("12.5")).toBe(12.5);
    });
});
