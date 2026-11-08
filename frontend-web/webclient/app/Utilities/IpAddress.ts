/**
 * IPv4 parsing, formatting and input masking helpers.
 *
 * These are pure functions with no dependency on React or the DOM so they can be shared by the
 * typed input component, the validators and the unit tests.
 */

export type IpAddressFamily = "ipv4" | "ipv6";

export type Ipv4Address = readonly [number, number, number, number];

/**
 * IPv6 is represented by its textual form for now. The parser and canonical formatter will be
 * added with the IPv6 input; keeping the textual form in the union means consumers of
 * `IpAddress` do not have to change when the parsed representation is introduced.
 */
export type Ipv6Address = string;

export type IpAddress =
    | {readonly family: "ipv4"; readonly octets: Ipv4Address}
    | {readonly family: "ipv6"; readonly text: Ipv6Address};

export interface Ipv4MaskResult {
    text: string;
    caret: number;
}

export interface Ipv4MaskOptions {
    /**
     * The masked text displayed before this edit. It lets the mask distinguish a deletion from an
     * insertion, so deleting an auto-inserted dot does not immediately re-insert it.
     */
    previousText?: string;
}

const OCTET_PATTERN = /^(0|[1-9]\d{0,2})$/;

/** Parses a complete dotted-decimal IPv4 address. Returns `null` for anything else. */
export function parseIpv4(text: string): Ipv4Address | null {
    const trimmed = text.trim();
    if (trimmed === "") return null;

    const parts = trimmed.split(".");
    if (parts.length !== 4) return null;

    const octets: number[] = [];
    for (const part of parts) {
        if (!OCTET_PATTERN.test(part)) return null;
        const value = Number(part);
        if (value > 255) return null;
        octets.push(value);
    }

    return [octets[0], octets[1], octets[2], octets[3]];
}

/** Formats an IPv4 address without leading zeros. */
export function formatIpv4(address: Ipv4Address): string {
    return address.join(".");
}

/**
 * Parses an address of the requested family.
 *
 * IPv4 is implemented. IPv6 parsing/canonicalization is the next step; until it is added this
 * returns `null` for the IPv6 family while the input still accepts and binds the raw text.
 */
export function parseIpAddress(family: IpAddressFamily, text: string): IpAddress | null {
    if (family === "ipv4") {
        const octets = parseIpv4(text);
        return octets === null ? null : {family: "ipv4", octets};
    }
    return null;
}

/**
 * Applies the IPv4 input mask.
 *
 * The mask keeps digits and dots and caps each octet at three digits for the purpose of inserting a
 * dot automatically when a fourth digit would start a new octet. That makes `192168100100` become
 * `192.168.100.100` without requiring the user to type the separators.
 *
 * The mask is deliberately conservative: it never deletes or rewrites digits and never completes a
 * partial address. Excess octets and out-of-range octets (`256`, `1.2.3.9999`, `1.2.3.4.5`) are
 * preserved so the validator can report them.
 *
 * `caret` is the selection start of the raw input. The returned caret points after the same
 * character in the masked text, so rejected characters and auto-inserted dots do not move the
 * cursor unexpectedly. `previousText` enables deletion-aware behavior for backspace.
 */
export function maskIpv4Input(
    text: string,
    caret: number,
    options: Ipv4MaskOptions = {},
): Ipv4MaskResult {
    const clampedCaret = Math.max(0, Math.min(caret, text.length));
    const autoInsert = options.previousText === undefined
        || !isDeletionOnly(options.previousText, text);

    let output = "";
    const groups: string[] = [""];
    const positions: number[] = [0];

    for (let i = 0; i < text.length; i++) {
        const char = text[i];

        if (char >= "0" && char <= "9") {
            const group = groups[groups.length - 1];
            if (group.length >= 3 && groups.length < 4 && autoInsert) {
                output += ".";
                groups.push(char);
                output += char;
            } else {
                groups[groups.length - 1] = group + char;
                output += char;
            }
        } else if (char === ".") {
            if (groups[groups.length - 1] !== "") {
                output += ".";
                groups.push("");
            }
        }

        positions.push(output.length);
    }

    return {
        text: output,
        caret: positions[clampedCaret] ?? output.length,
    };
}

/** True when `current` is `previous` with a contiguous block removed (backspace/delete). */
function isDeletionOnly(previous: string, current: string): boolean {
    if (current.length >= previous.length) return false;

    let start = 0;
    while (start < previous.length && start < current.length && previous[start] === current[start]) {
        start++;
    }

    let previousEnd = previous.length;
    let currentEnd = current.length;
    while (previousEnd > start && currentEnd > start &&
        previous[previousEnd - 1] === current[currentEnd - 1]) {
        previousEnd--;
        currentEnd--;
    }

    return currentEnd === start;
}
