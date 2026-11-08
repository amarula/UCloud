import type {FormRule, ValidationMessage, Validator} from "./Types";
import {DecimalSeparator, getDecimalSeparator, parseNumber} from "../Utilities/NumberFormatting";
import {dateInputToTimestamp} from "../Utilities/DateUtilities";
import {parseIpv4, parseIpv6} from "../Utilities/IpAddress";

/**
 * Dependency-free validation rules.
 *
 * Every rule returns `null` when the value is valid and a user-facing message otherwise. Except for
 * `required`, rules accept `undefined`, `null` and the empty string. This allows an optional field
 * to be validated with `email()` while a mandatory field uses `combine(required(), email())`.
 */

export interface MessageOptions {
    /** Replaces the default message. */
    message?: string;
}

export interface DecimalOptions extends MessageOptions {
    /** Decimal separator to use when the value is a string. Defaults to the user's preference. */
    separator?: DecimalSeparator;
}

export interface NumberRangeOptions extends DecimalOptions {
    min?: number;
    max?: number;
    step?: number;
    integer?: boolean;
    unitName?: string;
}

export interface DateRangeOptions extends MessageOptions {
    min?: string | number | Date;
    max?: string | number | Date;
}

function isEmpty(value: unknown): boolean {
    return value === undefined || value === null || value === "";
}

function asText(value: unknown): string {
    return typeof value === "string" ? value : String(value);
}

function parseNumericValue(value: unknown, separator?: DecimalSeparator): number | null {
    if (typeof value === "number") return Number.isFinite(value) ? value : null;
    if (typeof value !== "string" || value.trim() === "") return null;
    return parseNumber(value, separator ?? getDecimalSeparator());
}

function parseDateValue(value: unknown): number | null {
    if (value instanceof Date) {
        const timestamp = value.getTime();
        return Number.isFinite(timestamp) ? timestamp : null;
    }
    if (typeof value === "number") return Number.isFinite(value) ? value : null;
    if (typeof value !== "string") return null;
    return dateInputToTimestamp(value) ?? null;
}

function formatDateBound(value: string | number | Date): string {
    if (typeof value === "string") return value;
    const timestamp = value instanceof Date ? value.getTime() : value;
    if (!Number.isFinite(timestamp)) return String(value);
    return new Date(timestamp).toISOString().slice(0, 10);
}

/** Requires a value. Whitespace-only input is accepted; combine with `notBlank()` to reject it. */
export function required(opts: MessageOptions = {}): Validator<unknown> {
    return value => isEmpty(value) ? opts.message ?? "This field is required" : null;
}

/** Rejects values which consist only of whitespace. */
export function notBlank(opts: MessageOptions = {}): Validator<string> {
    return value => {
        if (isEmpty(value)) return null;
        return value.trim() === "" ? opts.message ?? "This field cannot only contain spaces" : null;
    };
}

/** Runs another validator against the trimmed value. */
export function trimmed(validator: Validator<string>): Validator<string> {
    return value => validator(typeof value === "string" ? value.trim() : value);
}

export function minLength(length: number, opts: MessageOptions = {}): Validator<string> {
    return value => !isEmpty(value) && value.length < length
        ? opts.message ?? `Use at least ${length} characters`
        : null;
}

export function maxLength(length: number, opts: MessageOptions = {}): Validator<string> {
    return value => !isEmpty(value) && value.length > length
        ? opts.message ?? `Use at most ${length} characters`
        : null;
}

/** Requires a whole number written without grouping or decimal separators. */
export function integer(opts: MessageOptions = {}): Validator<unknown> {
    return value => {
        if (isEmpty(value)) return null;
        const text = asText(value).trim();
        const message = opts.message ?? "Enter a whole number (for example 42)";
        if (!/^[+-]?\d+$/.test(text)) return message;
        return Number.isSafeInteger(Number(text)) ? null : message;
    };
}

/** Requires a finite number. Accepts grouped input written with the user's decimal separator. */
export function decimal(opts: DecimalOptions = {}): Validator<unknown> {
    return value => {
        if (isEmpty(value)) return null;
        return parseNumericValue(value, opts.separator) === null
            ? opts.message ?? "Enter a number (for example 12.34)"
            : null;
    };
}

/** Requires a number within optional `min`/`max` bounds and aligned to an optional `step`. */
export function numberRange(opts: NumberRangeOptions = {}): Validator<unknown> {
    return value => {
        if (isEmpty(value)) return null;

        const parsed = parseNumericValue(value, opts.separator);
        if (parsed === null) {
            return opts.message ?? (opts.integer
                ? "Enter a whole number (for example 42)"
                : "Enter a number (for example 12.34)");
        }

        const unit = opts.unitName ? ` ${opts.unitName}` : "";
        if (opts.integer && !Number.isInteger(parsed)) {
            return opts.message ?? "Enter a whole number";
        }
        if (opts.min !== undefined && parsed < opts.min) {
            return opts.message ?? `Must be at least ${opts.min}${unit}`;
        }
        if (opts.max !== undefined && parsed > opts.max) {
            return opts.message ?? `Must be at most ${opts.max}${unit}`;
        }
        if (opts.step !== undefined && opts.step > 0) {
            const base = opts.min ?? 0;
            const steps = (parsed - base) / opts.step;
            if (Math.abs(steps - Math.round(steps)) > 1e-9) {
                return opts.message ?? (opts.min !== undefined
                    ? `Must be ${opts.min} plus a multiple of ${opts.step}${unit}`
                    : `Must be a multiple of ${opts.step}${unit}`);
            }
        }

        return null;
    };
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function email(opts: MessageOptions = {}): Validator<string> {
    return value => {
        if (isEmpty(value)) return null;
        const text = value.trim();
        return text.length <= 254 && EMAIL_PATTERN.test(text)
            ? null
            : opts.message ?? "Enter a valid email address";
    };
}

export function username(opts: MessageOptions & {maxLength?: number} = {}): Validator<string> {
    const max = opts.maxLength ?? 64;
    return value => {
        if (isEmpty(value)) return null;
        const text = value.trim();
        if (/\s/.test(text)) return opts.message ?? "Usernames cannot contain spaces";
        return text.length > max ? opts.message ?? `Use at most ${max} characters` : null;
    };
}

/**
 * Requires a password. No policy is enforced by default because the backend does not impose one;
 * pass `minLength` when a form has a stricter local requirement.
 */
export function password(opts: MessageOptions & {minLength?: number} = {}): Validator<string> {
    return value => {
        if (isEmpty(value)) return null;
        if (opts.minLength !== undefined && value.length < opts.minLength) {
            return opts.message ?? `Use at least ${opts.minLength} characters`;
        }
        return null;
    };
}

const HOSTNAME_LABEL_PATTERN = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;

/** Requires a lower-case DNS hostname (used for peers and provider domains). */
export function hostname(opts: MessageOptions & {requireDot?: boolean} = {}): Validator<string> {
    const message = opts.message ??
        "Use lower case letters, digits, '-' and '.', starting and ending with a letter or digit";
    return value => {
        if (isEmpty(value)) return null;
        const text = value.trim();
        if (text.length > 253) return message;
        const labels = text.split(".");
        if (opts.requireDot && labels.length < 2) return message;
        return labels.every(label => HOSTNAME_LABEL_PATTERN.test(label)) ? null : message;
    };
}

const SUBDOMAIN_PATTERN = /^[A-Za-z]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/;

/**
 * Requires a single DNS label as used for private network subdomains. Mirrors the backend/UI rule:
 * starts with a letter and contains only letters, digits and '-'.
 */
export function subdomain(opts: MessageOptions & {maxLength?: number} = {}): Validator<string> {
    const max = opts.maxLength ?? 63;
    const message = opts.message ?? "Start with a letter and use only letters, digits and '-'";
    return value => {
        if (isEmpty(value)) return null;
        const text = value.trim();
        if (text.length > max) return message;
        return SUBDOMAIN_PATTERN.test(text) ? null : message;
    };
}

export function port(opts: MessageOptions = {}): Validator<unknown> {
    const message = opts.message ?? "Enter a port between 1 and 65535";
    return value => {
        if (isEmpty(value)) return null;
        const text = asText(value).trim();
        if (!/^\d+$/.test(text)) return message;
        const parsed = Number(text);
        return parsed >= 1 && parsed <= 65535 ? null : message;
    };
}

/** Requires a complete dotted-decimal IPv4 address. */
export function ipv4(opts: MessageOptions = {}): Validator<string> {
    const message = opts.message ?? "Enter a valid IPv4 address (for example 192.168.1.1)";
    return value => {
        if (isEmpty(value)) return null;
        return parseIpv4(value) === null ? message : null;
    };
}

/** Requires a complete IPv6 address, including `::` compression and IPv4-mapped tails. */
export function ipv6(opts: MessageOptions = {}): Validator<string> {
    const message = opts.message ?? "Enter a valid IPv6 address (for example 2001:db8::1)";
    return value => {
        if (isEmpty(value)) return null;
        return parseIpv6(value) === null ? message : null;
    };
}

/** Requires a range written as `start-end`, for example `8000-8080`. */
export function portRange(opts: MessageOptions = {}): Validator<string> {
    const message = opts.message ??
        "Enter a port range like 8000-8080, with both ports between 1 and 65535 and the start before the end";
    return value => {
        if (isEmpty(value)) return null;
        const match = /^\s*(\d+)\s*-\s*(\d+)\s*$/.exec(value);
        if (!match) return message;
        const start = Number(match[1]);
        const end = Number(match[2]);
        if (start < 1 || start > 65535 || end < 1 || end > 65535 || start > end) return message;
        return null;
    };
}

export function url(opts: MessageOptions & {protocols?: string[]} = {}): Validator<string> {
    const protocols = opts.protocols ?? ["http:", "https:"];
    const message = opts.message ?? "Enter a valid URL (for example https://example.com)";
    return value => {
        if (isEmpty(value)) return null;
        let parsed: URL;
        try {
            parsed = new URL(value.trim());
        } catch {
            return message;
        }
        return protocols.includes(parsed.protocol) && parsed.hostname !== "" ? null : message;
    };
}

/** Requires a date written as `YYYY-MM-DD` which exists in the calendar. */
export function isoDate(opts: MessageOptions = {}): Validator<string> {
    const message = opts.message ?? "Enter a valid date (YYYY-MM-DD)";
    return value => {
        if (isEmpty(value)) return null;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) return message;
        return dateInputToTimestamp(value) === undefined ? message : null;
    };
}

/** Requires a date on or after `min` and on or before `max`. */
export function dateRange(opts: DateRangeOptions = {}): Validator<string | number | Date> {
    return value => {
        if (isEmpty(value)) return null;
        const timestamp = parseDateValue(value);
        if (timestamp === null) return opts.message ?? "Enter a valid date";

        if (opts.min !== undefined) {
            const min = parseDateValue(opts.min);
            if (min !== null && timestamp < min) {
                return opts.message ?? `Date must be on or after ${formatDateBound(opts.min)}`;
            }
        }
        if (opts.max !== undefined) {
            const max = parseDateValue(opts.max);
            if (max !== null && timestamp > max) {
                return opts.message ?? `Date must be on or before ${formatDateBound(opts.max)}`;
            }
        }
        return null;
    };
}

/**
 * Form-level rule which requires the end date to be on or after the start date. The error is
 * attached to the end field.
 */
export function dateOrder<TValues extends Record<string, unknown>>(
    startField: keyof TValues,
    endField: keyof TValues,
    opts: MessageOptions & {allowEqual?: boolean} = {},
): FormRule<TValues> {
    return values => {
        const start = parseDateValue(values[startField]);
        const end = parseDateValue(values[endField]);
        if (start === null || end === null) return null;
        const acceptable = opts.allowEqual === false ? end > start : end >= start;
        return acceptable
            ? null
            : {[endField]: opts.message ?? "The end date must be on or after the start date"} as Partial<Record<keyof TValues, ValidationMessage>>;
    };
}

export function nonNegativeDecimal(opts: DecimalOptions = {}): Validator<unknown> {
    return value => {
        if (isEmpty(value)) return null;
        const parsed = parseNumericValue(value, opts.separator);
        if (parsed === null) return opts.message ?? "Enter a number (for example 12.34)";
        return parsed >= 0 ? null : opts.message ?? "Enter a non-negative number";
    };
}

/** Requires a non-negative whole number. Used by quotas and resource counts. */
export function quota(opts: DecimalOptions & {integer?: boolean} = {}): Validator<unknown> {
    return value => {
        if (isEmpty(value)) return null;
        const parsed = parseNumericValue(value, opts.separator);
        if (parsed === null || parsed < 0) return opts.message ?? "Enter a non-negative number";
        if ((opts.integer ?? true) && !Number.isInteger(parsed)) {
            return opts.message ?? "Enter a whole number";
        }
        return null;
    };
}

/** Requires a single file or folder name. */
export function pathSegment(opts: MessageOptions = {}): Validator<string> {
    const message = opts.message ?? "The name cannot contain '/' and cannot be '.' or '..'";
    return value => {
        if (isEmpty(value)) return null;
        return value === "." || value === ".." || value.includes("/") || value.includes("\0")
            ? message
            : null;
    };
}

const SSH_PUBLIC_KEY_PATTERN =
    /^(ssh-(rsa|dss|ed25519)|ecdsa-sha2-nistp(256|384|521)|sk-(ssh-ed25519|ecdsa-sha2-nistp256)@openssh\.com)\s+[A-Za-z0-9+/]{32,}={0,3}(\s+\S.*)?$/;

export function sshPublicKey(opts: MessageOptions = {}): Validator<string> {
    const message = opts.message ?? "Enter a valid SSH public key (for example ssh-ed25519 AAAA...)";
    return value => {
        if (isEmpty(value)) return null;
        return SSH_PUBLIC_KEY_PATTERN.test(value.trim()) ? null : message;
    };
}

const TOTP_PATTERN = /^\d{6}$/;

export function totp(opts: MessageOptions = {}): Validator<string> {
    return value => {
        if (isEmpty(value)) return null;
        return TOTP_PATTERN.test(value.trim()) ? null : opts.message ?? "Enter the 6-digit code";
    };
}

export function json(opts: MessageOptions = {}): Validator<string> {
    const message = opts.message ?? "Enter valid JSON";
    return value => {
        if (isEmpty(value)) return null;
        try {
            JSON.parse(value);
            return null;
        } catch {
            return message;
        }
    };
}

/** Requires the value to equal the value returned by `getOther` (password confirmation). */
export function matches(getOther: () => unknown, opts: MessageOptions = {}): Validator<string> {
    return value => {
        if (isEmpty(value)) return null;
        const other = getOther();
        const self = value.trim();
        const expected = other == null ? "" : String(other).trim();
        return self === expected ? null : opts.message ?? "The values do not match";
    };
}

export function oneOf(values: Iterable<string>, opts: MessageOptions = {}): Validator<string> {
    const allowed = new Set(values);
    return value => {
        if (isEmpty(value)) return null;
        return allowed.has(value) ? null : opts.message ?? "Select a valid option";
    };
}

/** Attaches the result of a cross-field check to a single field. */
export function crossField<TValues extends Record<string, unknown>>(
    field: keyof TValues,
    validate: (value: TValues[keyof TValues] | undefined, values: TValues) => ValidationMessage,
): FormRule<TValues> {
    return values => {
        const message = validate(values[field], values);
        return message === null ? null : {[field]: message} as Partial<Record<keyof TValues, ValidationMessage>>;
    };
}

/** Runs validators in order and returns the first message. */
export function combine<TValue>(...validators: ReadonlyArray<Validator<TValue>>): Validator<TValue> {
    return value => {
        for (const validator of validators) {
            const message = validator(value);
            if (message !== null) return message;
        }
        return null;
    };
}

/**
 * Skips `validator` for values considered empty. Useful for optional fields which still need type
 * checking when a value is supplied.
 */
export function optional<TValue>(
    validator: Validator<TValue>,
    isEmptyValue: (value: TValue) => boolean = value =>
        value === undefined || value === null || (value as unknown) === "",
): Validator<TValue> {
    return value => isEmptyValue(value) ? null : validator(value);
}
