import {expect, test} from "@playwright/test";
import {formatIpv4, maskIpv4Input, parseIpAddress, parseIpv4} from "../../app/Utilities/IpAddress";
import {ipv4} from "../../app/Validation/Validators";

test.describe("parseIpv4 / formatIpv4", () => {
    test("parses complete addresses", () => {
        expect(parseIpv4("192.168.1.1")).toEqual([192, 168, 1, 1]);
        expect(parseIpv4("0.0.0.0")).toEqual([0, 0, 0, 0]);
        expect(parseIpv4("255.255.255.255")).toEqual([255, 255, 255, 255]);
        expect(parseIpv4(" 10.20.30.40 ")).toEqual([10, 20, 30, 40]);
    });

    test("rejects incomplete, out-of-range and malformed addresses", () => {
        expect(parseIpv4("")).toBeNull();
        expect(parseIpv4("192.168.1")).toBeNull();
        expect(parseIpv4("192.168.1.1.1")).toBeNull();
        expect(parseIpv4("256.1.1.1")).toBeNull();
        expect(parseIpv4("1.2.3.999")).toBeNull();
        expect(parseIpv4("1.2.3.")).toBeNull();
        expect(parseIpv4(".1.2.3")).toBeNull();
        expect(parseIpv4("1.2.3.a")).toBeNull();
        expect(parseIpv4("1.2.3.4 5")).toBeNull();
        expect(parseIpv4("01.2.3.4")).toBeNull();
        expect(parseIpv4("1.2.3.004")).toBeNull();
    });

    test("formats without leading zeros", () => {
        expect(formatIpv4([192, 168, 1, 1])).toBe("192.168.1.1");
        expect(formatIpv4([0, 0, 0, 0])).toBe("0.0.0.0");
    });

    test("parseIpAddress exposes the address family", () => {
        expect(parseIpAddress("ipv4", "192.168.1.1")).toEqual({
            family: "ipv4",
            octets: [192, 168, 1, 1],
        });
        expect(parseIpAddress("ipv4", "192.168.1")).toBeNull();
        expect(parseIpAddress("ipv6", "::1")).toEqual({
            family: "ipv6",
            hextets: [0, 0, 0, 0, 0, 0, 0, 1],
        });
        expect(parseIpAddress("ipv6", ":::")).toBeNull();
    });
});

test.describe("maskIpv4Input", () => {
    test("inserts dots when a new digit exceeds the octet length", () => {
        const result = maskIpv4Input("192168100100", 12);
        expect(result.text).toBe("192.168.100.100");
        expect(result.caret).toBe(15);
    });

    test("keeps a partial address partial and does not add a trailing dot", () => {
        expect(maskIpv4Input("192", 3)).toEqual({text: "192", caret: 3});
        expect(maskIpv4Input("1921", 4)).toEqual({text: "192.1", caret: 5});
        expect(maskIpv4Input("192168", 6)).toEqual({text: "192.168", caret: 7});
    });

    test("respects explicitly typed dots", () => {
        expect(maskIpv4Input("1.2.3.4", 7)).toEqual({text: "1.2.3.4", caret: 7});
        expect(maskIpv4Input(" 192.168.1.1 ", 13)).toEqual({text: "192.168.1.1", caret: 11});
    });

    test("does not rewrite an out-of-range octet", () => {
        expect(maskIpv4Input("999", 3)).toEqual({text: "999", caret: 3});
        expect(maskIpv4Input("9999", 4)).toEqual({text: "999.9", caret: 5});
        expect(maskIpv4Input("1.2.3.9999", 10)).toEqual({text: "1.2.3.9999", caret: 10});
    });

    test("preserves extra octets and characters after the fourth octet", () => {
        expect(maskIpv4Input("1.2.3.4.5", 9)).toEqual({text: "1.2.3.4.5", caret: 9});
        expect(maskIpv4Input("1921681001000", 13).text).toBe("192.168.100.1000");
    });

    test("does not re-insert an auto dot when it is deleted", () => {
        expect(maskIpv4Input("1921", 3, {previousText: "192.1"})).toEqual({
            text: "1921",
            caret: 3,
        });
        expect(maskIpv4Input("19.168.1.1", 2, {previousText: "192.168.1.1"})).toEqual({
            text: "19.168.1.1",
            caret: 2,
        });
        expect(maskIpv4Input("19216", 5, {previousText: "1921"})).toEqual({
            text: "192.16",
            caret: 6,
        });
    });

    test("ignores leading and repeated dots", () => {
        expect(maskIpv4Input(".1..2", 5)).toEqual({text: "1.2", caret: 3});
        expect(maskIpv4Input("..", 2)).toEqual({text: "", caret: 0});
    });

    test("ignores non-digit characters", () => {
        expect(maskIpv4Input("19a2", 4)).toEqual({text: "192", caret: 3});
        expect(maskIpv4Input("1-2-3-4", 7)).toEqual({text: "123.4", caret: 5});
    });

    test("maps the caret after the same character", () => {
        expect(maskIpv4Input("192168100100", 3).caret).toBe(3);
        expect(maskIpv4Input("192168100100", 4).caret).toBe(5);
        expect(maskIpv4Input("192168100100", 6).caret).toBe(7);
        expect(maskIpv4Input("192168100100", 7).caret).toBe(9);
    });
});

test.describe("ipv4 validator", () => {
    test("accepts only complete addresses and ignores empty values", () => {
        const rule = ipv4();
        expect(rule("")).toBeNull();
        expect(rule("192.168.1.1")).toBeNull();
        expect(rule("192.168.1")).not.toBeNull();
        expect(rule("256.1.1.1")).not.toBeNull();
        expect(rule("01.2.3.4")).not.toBeNull();
        expect(ipv4({message: "Bad IP"})("1.2.3")).toBe("Bad IP");
    });
});
