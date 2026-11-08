import {expect, test} from "@playwright/test";
import {formatIpv6, parseIpv6} from "../../app/Utilities/IpAddress";
import {ipv6} from "../../app/Validation/Validators";

test.describe("parseIpv6", () => {
    test("parses compressed and expanded addresses", () => {
        expect(parseIpv6("::")).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
        expect(parseIpv6("::1")).toEqual([0, 0, 0, 0, 0, 0, 0, 1]);
        expect(parseIpv6("2001:db8::1")).toEqual([0x2001, 0x0db8, 0, 0, 0, 0, 0, 1]);
        expect(parseIpv6("2001:0DB8:0000:0000:0000:ff00:0042:8329")).toEqual([
            0x2001, 0x0db8, 0, 0, 0, 0xff00, 0x0042, 0x8329,
        ]);
        expect(parseIpv6("fe80::")).toEqual([0xfe80, 0, 0, 0, 0, 0, 0, 0]);
        expect(parseIpv6("1::2:3:4:5:6:7")).toEqual([1, 0, 2, 3, 4, 5, 6, 7]);
        expect(parseIpv6("1:2:3:4:5:6:7::")).toEqual([1, 2, 3, 4, 5, 6, 7, 0]);
    });

    test("parses embedded IPv4 tails", () => {
        expect(parseIpv6("::ffff:192.0.2.1")).toEqual([
            0, 0, 0, 0, 0, 0xffff, 0xc000, 0x0201,
        ]);
        expect(parseIpv6("1:2:3:4:5:6:192.0.2.1")).toEqual([
            1, 2, 3, 4, 5, 6, 0xc000, 0x0201,
        ]);
    });

    test("rejects malformed addresses", () => {
        for (const input of [
            "",
            "   ",
            ":::",
            "1::2::3",
            "1:2:3:4:5:6:7",
            "1:2:3:4:5:6:7:8:9",
            "1:2:3:4:5:6:7:8::",
            "12345::",
            "g::1",
            "192.168.1.1",
            "::ffff:999.1.1.1",
            "::ffff:192.168.1",
            "fe80::1%eth0",
            ":1",
            "1:",
            "::1::",
        ]) {
            expect(parseIpv6(input), input).toBeNull();
        }
    });
});

test.describe("formatIpv6", () => {
    test("uses canonical RFC 5952 formatting", () => {
        expect(formatIpv6([0, 0, 0, 0, 0, 0, 0, 0])).toBe("::");
        expect(formatIpv6([0, 0, 0, 0, 0, 0, 0, 1])).toBe("::1");
        expect(formatIpv6([0x2001, 0x0db8, 0, 0, 0, 0, 0, 1])).toBe("2001:db8::1");
        expect(formatIpv6([1, 0, 0, 2, 0, 0, 0, 3])).toBe("1:0:0:2::3");
        expect(formatIpv6([1, 0, 2, 3, 4, 5, 6, 7])).toBe("1:0:2:3:4:5:6:7");
        expect(formatIpv6([0, 0, 0, 0, 0, 0xffff, 0xc000, 0x0201])).toBe("::ffff:192.0.2.1");
    });

    test("round-trips through the parser", () => {
        for (const input of [
            "::",
            "::1",
            "2001:db8::1",
            "fe80::1",
            "1:2:3:4:5:6:7:8",
            "::ffff:192.0.2.1",
            "1:0:0:2::3",
        ]) {
            const parsed = parseIpv6(input);
            expect(parsed, input).not.toBeNull();
            expect(parseIpv6(formatIpv6(parsed!)), input).toEqual(parsed);
        }
    });
});

test.describe("ipv6 validator", () => {
    test("accepts only complete addresses and ignores empty values", () => {
        const rule = ipv6();
        expect(rule("")).toBeNull();
        expect(rule("::1")).toBeNull();
        expect(rule("2001:db8::1")).toBeNull();
        expect(rule(":::")).not.toBeNull();
        expect(rule("1:2:3")).not.toBeNull();
        expect(ipv6({message: "Bad IPv6"})("1:2:3")).toBe("Bad IPv6");
    });
});
