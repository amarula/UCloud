import {format, isToday} from "date-fns";

// Could potentially cause issues with time if user is outside CEST
export const dateToStringNoTime = (date: number): string => format(date, "dd/MM/yyyy");
export const dateToString = (date: number): string => format(date, "HH:mm dd/MM/yyyy");
export const dateToTimeOfDayString = (date: number): string => format(date, "HH:mm");
export const dateToTimeOfDayStringDetailed = (date: number): string => format(date, "HH:mm:ss.SSS");
export function dateToDateStringOrTime(date: number): string {
    if (isToday(date)) return dateToTimeOfDayString(date);
    else return dateToStringNoTime(date);
}

export const getEndOfDay = (d: Date): Date => {
    const copy = new Date(d);
    copy.setHours(23);
    copy.setMinutes(59)
    copy.setSeconds(59);
    copy.setMilliseconds(999);
    return copy;
}

export const getStartOfDay = (d: Date): Date => {
    const copy = new Date(d);
    copy.setHours(0);
    copy.setMinutes(0);
    copy.setSeconds(0);
    copy.setMilliseconds(0);
    return copy;
};

export const getStartOfWeek = (d: Date): Date => {
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);

    const copy = new Date(d);
    copy.setDate(diff);
    copy.setHours(0);
    copy.setMinutes(0);
    copy.setSeconds(0);
    copy.setMilliseconds(0);
    return copy;
};

export const getStartOfMonth = (d: Date): Date => {
    const copy = new Date(d);
    copy.setDate(1);
    copy.setHours(0);
    copy.setMinutes(0);
    copy.setSeconds(0);
    copy.setMilliseconds(0);
    return copy;
}

export function addMonthsToDate(d: Date, months: number): Date {
    d.setMonth(d.getMonth() + months);
    return d;
}

export function getTotalDays(d: Date): number {
    return d.getTime() / 1000 / 60 / 60 / 24;
}

/**
 * Parses a `YYYY-MM-DD` value produced by a native date input. Returns `undefined` for malformed
 * values and impossible dates such as `2024-02-30`. When `endOfDay` is set, the timestamp points
 * at the last millisecond of the day.
 */
export function dateInputToTimestamp(value: string, endOfDay = false): number | undefined {
    const parts = value.trim().split("-").map(Number);
    if (parts.length !== 3 || parts.some(it => !Number.isInteger(it))) return undefined;
    const [year, month, day] = parts;
    const timestamp = endOfDay
        ? Date.UTC(year, month - 1, day + 1) - 1
        : Date.UTC(year, month - 1, day);
    const date = new Date(timestamp);
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
        return undefined;
    }
    return timestamp;
}

/** Formats a timestamp as the `YYYY-MM-DD` value expected by a native date input. */
export function timestampToDateInput(timestamp: number): string {
    const date = new Date(timestamp);
    const month = String(date.getUTCMonth() + 1).padStart(2, "0");
    const day = String(date.getUTCDate()).padStart(2, "0");
    return `${date.getUTCFullYear()}-${month}-${day}`;
}