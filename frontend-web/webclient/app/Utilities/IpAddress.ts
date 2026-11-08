/**
 * IPv4 parsing, formatting and input masking helpers.
 *
 * These are pure functions with no dependency on React or the DOM so they can be shared by the
 * typed input component, the validators and the unit tests.
 */

export type IpAddressFamily = "ipv4" | "ipv6";

export type Ipv4Address = readonly [number, number, number, number];

/**
 * IPv6 is represented as eight 16-bit hextets. The textual form (including `::` compression and
 * embedded IPv4 tails) is handled by `parseIpv6`/`formatIpv6`.
 */
export type Ipv6Address = readonly [
    number, number, number, number, number, number, number, number,
];

export type IpAddress =
    | {readonly family: "ipv4"; readonly octets: Ipv4Address}
    | {readonly family: "ipv6"; readonly hextets: Ipv6Address};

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

const IPV6_HEXTET_PATTERN = /^[0-9a-f]{1,4}$/;

/**
 * Parses an IPv6 address (RFC 4291) into eight hextets.
 *
 * Supports `::` compression, upper/lower case and an embedded IPv4 tail
 * (`::ffff:192.0.2.1`). Zone IDs (`%eth0`) are rejected because they are not part of the 128-bit
 * address. Leading zeros in hextets are accepted.
 */
export function parseIpv6(text: string): Ipv6Address | null {
    const normalized = text.trim().toLowerCase();
    if (normalized === "" || normalized.includes("%")) return null;

    const doubleColonCount = normalized.split("::").length - 1;
    if (doubleColonCount > 1) return null;

    let head: string[];
    let tail: string[];
    if (doubleColonCount === 1) {
        const index = normalized.indexOf("::");
        const headText = normalized.substring(0, index);
        const tailText = normalized.substring(index + 2);
        head = headText === "" ? [] : headText.split(":");
        tail = tailText === "" ? [] : tailText.split(":");
        if (head.some(part => part === "") || tail.some(part => part === "")) return null;
    } else {
        head = normalized.split(":");
        tail = [];
        if (head.some(part => part === "")) return null;
    }

    const headGroups = parseIpv6Groups(head, doubleColonCount === 0);
    const tailGroups = parseIpv6Groups(tail, true);
    if (headGroups === null || tailGroups === null) return null;

    let groups: number[];
    if (doubleColonCount === 1) {
        const missing = 8 - headGroups.length - tailGroups.length;
        if (missing < 1) return null;
        groups = [...headGroups, ...new Array<number>(missing).fill(0), ...tailGroups];
    } else {
        groups = [...headGroups, ...tailGroups];
    }

    if (groups.length !== 8) return null;
    return groups as unknown as Ipv6Address;
}

function parseIpv6Groups(groups: string[], allowIpv4Tail: boolean): number[] | null {
    const result: number[] = [];

    for (let i = 0; i < groups.length; i++) {
        const group = groups[i];
        if (group.includes(".")) {
            if (!allowIpv4Tail || i !== groups.length - 1) return null;
            const ipv4 = parseIpv4(group);
            if (ipv4 === null) return null;
            result.push((ipv4[0] << 8) | ipv4[1], (ipv4[2] << 8) | ipv4[3]);
        } else {
            if (!IPV6_HEXTET_PATTERN.test(group)) return null;
            result.push(parseInt(group, 16));
        }
    }

    return result;
}

/**
 * Formats eight hextets in the canonical RFC 5952 textual form: lower case, no leading zeros,
 * the longest run of two or more zero groups compressed to `::` (the first run on a tie), and
 * IPv4-mapped addresses written with an embedded dotted-quad tail.
 */
export function formatIpv6(address: Ipv6Address): string {
    const groups = address.map(hextet => hextet & 0xffff);

    if (groups[0] === 0 && groups[1] === 0 && groups[2] === 0 && groups[3] === 0 &&
        groups[4] === 0 && groups[5] === 0xffff) {
        const ipv4 = [
            groups[6] >> 8,
            groups[6] & 0xff,
            groups[7] >> 8,
            groups[7] & 0xff,
        ];
        return `::ffff:${ipv4.join(".")}`;
    }

    let bestStart = -1;
    let bestLength = 0;
    for (let i = 0; i < 8;) {
        if (groups[i] !== 0) {
            i++;
            continue;
        }
        let end = i;
        while (end < 8 && groups[end] === 0) end++;
        const length = end - i;
        if (length > bestLength) {
            bestStart = i;
            bestLength = length;
        }
        i = end;
    }

    const hex = groups.map(hextet => hextet.toString(16));
    if (bestLength >= 2) {
        const left = hex.slice(0, bestStart).join(":");
        const right = hex.slice(bestStart + bestLength).join(":");
        return `${left}::${right}`;
    }
    return hex.join(":");
}

/**
 * Parses an address of the requested family. Returns the parsed representation of that family.
 */
export function parseIpAddress(family: IpAddressFamily, text: string): IpAddress | null {
    if (family === "ipv4") {
        const octets = parseIpv4(text);
        return octets === null ? null : {family: "ipv4", octets};
    }

    const hextets = parseIpv6(text);
    return hextets === null ? null : {family: "ipv6", hextets};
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
