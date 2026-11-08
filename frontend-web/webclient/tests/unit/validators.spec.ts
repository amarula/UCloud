import {expect, test} from "@playwright/test";
import {
    combine,
    crossField,
    dateOrder,
    dateRange,
    decimal,
    email,
    hostname,
    integer,
    isoDate,
    json,
    matches,
    maxLength,
    minLength,
    nonNegativeDecimal,
    notBlank,
    numberRange,
    oneOf,
    optional,
    password,
    pathSegment,
    port,
    portRange,
    quota,
    required,
    sshPublicKey,
    subdomain,
    totp,
    trimmed,
    url,
    username,
} from "../../app/Validation/Validators";

test.describe("required and text length", () => {
    test("required rejects only missing values", () => {
        const rule = required();
        expect(rule(undefined)).toBe("This field is required");
        expect(rule(null)).toBe("This field is required");
        expect(rule("")).toBe("This field is required");
        expect(rule("0")).toBeNull();
        expect(rule(0)).toBeNull();
        expect(rule(false)).toBeNull();
    });

    test("required supports a custom message", () => {
        expect(required({message: "Enter a title"})("")).toBe("Enter a title");
    });

    test("notBlank rejects whitespace-only input", () => {
        expect(notBlank()("   ")).not.toBeNull();
        expect(notBlank()("")).toBeNull();
        expect(notBlank()(" a ")).toBeNull();
    });

    test("minLength and maxLength ignore empty values", () => {
        expect(minLength(3)("")).toBeNull();
        expect(minLength(3)("ab")).not.toBeNull();
        expect(minLength(3)("abc")).toBeNull();
        expect(maxLength(3)("abcd")).not.toBeNull();
        expect(maxLength(3)("abc")).toBeNull();
    });

    test("trimmed runs the wrapped validator on the trimmed value", () => {
        expect(trimmed(minLength(3))("  ab  ")).not.toBeNull();
        expect(trimmed(minLength(3))("  abc  ")).toBeNull();
    });
});

test.describe("numbers", () => {
    test("integer accepts signed whole numbers only", () => {
        expect(integer()("42")).toBeNull();
        expect(integer()("-7")).toBeNull();
        expect(integer()("+3")).toBeNull();
        expect(integer()("1.5")).not.toBeNull();
        expect(integer()("1e3")).not.toBeNull();
        expect(integer()("abc")).not.toBeNull();
        expect(integer()("")).toBeNull();
        expect(integer()(Number.MAX_SAFE_INTEGER + 1)).not.toBeNull();
    });

    test("decimal understands both decimal separators", () => {
        expect(decimal({separator: "."})("12.34")).toBeNull();
        expect(decimal({separator: "."})("1,234.5")).toBeNull();
        expect(decimal({separator: ","})("12,34")).toBeNull();
        expect(decimal({separator: ","})("1.234,5")).toBeNull();
        expect(decimal({separator: ","})("1 234,5")).toBeNull();
        expect(decimal({separator: ","})("1,234.5")).not.toBeNull();
        expect(decimal({separator: "."})("1.234,5")).not.toBeNull();
        expect(decimal({separator: "."})("1,23")).not.toBeNull();
    });

    test("numberRange enforces bounds", () => {
        const rule = numberRange({min: 1, max: 10});
        expect(rule("1")).toBeNull();
        expect(rule("10")).toBeNull();
        expect(rule("0")).not.toBeNull();
        expect(rule("11")).not.toBeNull();
        expect(rule("abc")).not.toBeNull();
    });

    test("numberRange enforces steps from the minimum", () => {
        const rule = numberRange({min: 1, max: 10, step: 2, integer: true});
        expect(rule("5")).toBeNull();
        expect(rule("7")).toBeNull();
        expect(rule("6")).not.toBeNull();
    });

    test("numberRange tolerates floating point step rounding", () => {
        const rule = numberRange({step: 0.1});
        expect(rule("0.3")).toBeNull();
        expect(rule("0.35")).not.toBeNull();
    });

    test("numberRange refuses decimals for integer parameters", () => {
        expect(numberRange({integer: true})("1.5")).not.toBeNull();
        expect(numberRange({integer: true})("2")).toBeNull();
    });

    test("nonNegativeDecimal and quota", () => {
        expect(nonNegativeDecimal()("0")).toBeNull();
        expect(nonNegativeDecimal()("-1")).not.toBeNull();
        expect(quota()("10")).toBeNull();
        expect(quota()("-1")).not.toBeNull();
        expect(quota()("1.5")).not.toBeNull();
        expect(quota({integer: false})("1.5")).toBeNull();
    });
});

test.describe("network and identifiers", () => {
    test("email", () => {
        expect(email()("user@example.com")).toBeNull();
        expect(email()("user@example")).not.toBeNull();
        expect(email()("user example@example.com")).not.toBeNull();
        expect(email()("")).toBeNull();
    });

    test("username rejects whitespace", () => {
        expect(username()("user")).toBeNull();
        expect(username()("user name")).not.toBeNull();
        expect(username({maxLength: 3})("long")).not.toBeNull();
    });

    test("password only enforces the requested minimum", () => {
        expect(password()("x")).toBeNull();
        expect(password({minLength: 4})("abc")).not.toBeNull();
        expect(password({minLength: 4})("abcd")).toBeNull();
    });

    test("hostname", () => {
        expect(hostname()("spark-cluster")).toBeNull();
        expect(hostname()("node-1.example.com")).toBeNull();
        expect(hostname()("Spark")).not.toBeNull();
        expect(hostname()("-node")).not.toBeNull();
        expect(hostname()("node-")).not.toBeNull();
        expect(hostname()("node..example")).not.toBeNull();
        expect(hostname()("node.example")).toBeNull();
        expect(hostname({requireDot: true})("node")).not.toBeNull();
    });

    test("subdomain mirrors the private network rule", () => {
        expect(subdomain()("my-network")).toBeNull();
        expect(subdomain()("a")).toBeNull();
        expect(subdomain()("1network")).not.toBeNull();
        expect(subdomain()("my.network")).not.toBeNull();
        expect(subdomain()("-network")).not.toBeNull();
        expect(subdomain()("network-")).not.toBeNull();
    });

    test("port", () => {
        expect(port()("1")).toBeNull();
        expect(port()("65535")).toBeNull();
        expect(port()(443)).toBeNull();
        expect(port()("0")).not.toBeNull();
        expect(port()("65536")).not.toBeNull();
        expect(port()("1.5")).not.toBeNull();
        expect(port()("abc")).not.toBeNull();
    });

    test("portRange", () => {
        expect(portRange()("8000-8080")).toBeNull();
        expect(portRange()(" 1 - 65535 ")).toBeNull();
        expect(portRange()("8080-8000")).not.toBeNull();
        expect(portRange()("0-10")).not.toBeNull();
        expect(portRange()("8000")).not.toBeNull();
    });

    test("url only accepts absolute http(s) URLs by default", () => {
        expect(url()("https://example.com/path?q=1")).toBeNull();
        expect(url()("http://example.com")).toBeNull();
        expect(url()("example.com")).not.toBeNull();
        expect(url()("ftp://example.com")).not.toBeNull();
        expect(url({protocols: ["ftp:"]})("ftp://example.com")).toBeNull();
    });

    test("pathSegment", () => {
        expect(pathSegment()("file.txt")).toBeNull();
        expect(pathSegment()("a/b")).not.toBeNull();
        expect(pathSegment()(".")).not.toBeNull();
        expect(pathSegment()("..")).not.toBeNull();
        expect(pathSegment()("")).toBeNull();
    });

    test("sshPublicKey", () => {
        const key = "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIKm2mF1hZc0B8Y8B0o0m9wA1b2C3d4E5f6G7h8I9j0K user@host";
        expect(sshPublicKey()(key)).toBeNull();
        expect(sshPublicKey()("ssh-rsa not-a-key")).not.toBeNull();
        expect(sshPublicKey()("hello")).not.toBeNull();
        expect(sshPublicKey()("")).toBeNull();
    });

    test("totp", () => {
        expect(totp()("123456")).toBeNull();
        expect(totp()("12345")).not.toBeNull();
        expect(totp()("12345a")).not.toBeNull();
        expect(totp()(" 123456 ")).toBeNull();
    });
});

test.describe("dates and structured values", () => {
    test("isoDate requires an existing calendar date", () => {
        expect(isoDate()("2024-02-29")).toBeNull();
        expect(isoDate()("2023-02-29")).not.toBeNull();
        expect(isoDate()("2024-2-3")).not.toBeNull();
        expect(isoDate()("not a date")).not.toBeNull();
        expect(isoDate()("")).toBeNull();
    });

    test("dateRange enforces bounds", () => {
        const rule = dateRange({min: "2024-01-01", max: "2024-12-31"});
        expect(rule("2024-06-01")).toBeNull();
        expect(rule("2023-12-31")).not.toBeNull();
        expect(rule("2025-01-01")).not.toBeNull();
        expect(rule("nope")).not.toBeNull();
    });

    test("dateOrder validates the end date against the start date", () => {
        type Values = {start: string; end: string};
        const rule = dateOrder<Values>("start", "end");
        expect(rule({start: "2024-01-01", end: "2024-01-02"})).toBeNull();
        expect(rule({start: "2024-01-01", end: "2024-01-01"})).toBeNull();
        expect(rule({start: "2024-01-02", end: "2024-01-01"})).toEqual({
            end: "The end date must be on or after the start date",
        });
        expect(rule({start: "", end: "2024-01-01"})).toBeNull();
    });

    test("json", () => {
        expect(json()('{"a": 1}')).toBeNull();
        expect(json()("{")).not.toBeNull();
        expect(json()("")).toBeNull();
    });
});

test.describe("composition", () => {
    test("matches compares against a getter", () => {
        const rule = matches(() => "secret");
        expect(rule("secret")).toBeNull();
        expect(rule(" secret ")).toBeNull();
        expect(rule("other")).not.toBeNull();
        expect(rule("")).toBeNull();
    });

    test("oneOf", () => {
        const rule = oneOf(["a", "b"]);
        expect(rule("a")).toBeNull();
        expect(rule("c")).not.toBeNull();
        expect(rule("")).toBeNull();
    });

    test("crossField attaches a message to a field", () => {
        type Values = {password: string; confirmation: string};
        const rule = crossField<Values>("confirmation", (value, values) =>
            value === values.password ? null : "Passwords do not match"
        );
        expect(rule({password: "a", confirmation: "a"})).toBeNull();
        expect(rule({password: "a", confirmation: "b"})).toEqual({confirmation: "Passwords do not match"});
    });

    test("combine returns the first message", () => {
        const rule = combine(required(), minLength(3));
        expect(rule("")).toBe("This field is required");
        expect(rule("ab")).toBe("Use at least 3 characters");
        expect(rule("abc")).toBeNull();
    });

    test("optional skips the wrapped validator for empty values", () => {
        const rule = optional(integer());
        expect(rule("")).toBeNull();
        expect(rule("abc")).not.toBeNull();
        expect(rule("42")).toBeNull();
    });
});
