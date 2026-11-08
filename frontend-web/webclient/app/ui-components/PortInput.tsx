import * as React from "react";
import Input, {InputProps} from "./Input";

export interface PortInputProps extends Omit<InputProps, "type" | "value" | "defaultValue" | "onChange"> {
    /** The port as a number, or `null` when the field is empty. */
    value?: number | null;
    defaultValue?: number | string | null;
    /** Called with the parsed port, or `null` when the field is empty. */
    onChange?: (port: number | null) => void;
    /** Lowest accepted value for the arrow-key stepping. Defaults to 1. */
    min?: number;
    /** Highest accepted value for the arrow-key stepping. Defaults to 65535. */
    max?: number;
    /** Step used by ArrowUp/ArrowDown. Defaults to 1. */
    step?: number;
}

function parseTextPort(text: string): number | null {
    const digits = text.replace(/\D/g, "");
    if (digits === "") return null;
    const value = Number(digits);
    return Number.isFinite(value) ? value : null;
}

/**
 * A text input for TCP/UDP ports.
 *
 * The displayed value stays digit-only; the bound value is a `number | null` (empty -> `null`).
 * Input above `max` is rejected while typing and the previous value is restored. Values below
 * `min` are left visible for the shared `port()` rule to report, while ArrowUp/ArrowDown step
 * within the bounds.
 */
export const PortInput: React.FunctionComponent<PortInputProps> = props => {
    const {
        value,
        defaultValue,
        onChange,
        inputRef,
        onBlur,
        onKeyDown,
        min = 1,
        max = 65535,
        step = 1,
        autoComplete,
        inputMode,
        maxLength,
        ...rest
    } = props;

    const internalRef = React.useRef<HTMLInputElement>(null);
    const resolvedRef = inputRef ?? internalRef;
    const isControlled = value !== undefined;
    const [uncontrolledValue, setUncontrolledValue] = React.useState(
        defaultValue == null ? "" : String(defaultValue),
    );
    const displayValue = isControlled ? (value == null ? "" : String(value)) : uncontrolledValue;

    const commit = (input: HTMLInputElement, next: number | null): void => {
        const text = next == null ? "" : String(next);
        if (isControlled) {
            if (next !== value) onChange?.(next);
            else input.value = displayValue;
        } else {
            setUncontrolledValue(text);
            onChange?.(next);
        }
        input.value = text;
        input.setSelectionRange(text.length, text.length);
    };

    const clamp = (next: number): number => Math.min(max, Math.max(min, next));
    const stepSize = Number.isFinite(step) && step > 0 ? step : 1;

    return <Input
        {...rest}
        type="text"
        inputMode={inputMode ?? "numeric"}
        autoComplete={autoComplete ?? "off"}
        maxLength={maxLength}
        inputRef={resolvedRef}
        value={isControlled ? displayValue : undefined}
        defaultValue={isControlled ? undefined : defaultValue == null ? "" : String(defaultValue)}
        onChange={event => {
            const input = event.currentTarget;
            const digits = input.value.replace(/\D/g, "");
            const parsed = digits === "" ? null : Number(digits);
            if (parsed !== null && parsed > max) {
                input.value = displayValue;
                input.setSelectionRange(displayValue.length, displayValue.length);
                return;
            }
            commit(input, parsed);
        }}
        onKeyDown={event => {
            if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                event.preventDefault();
                const input = event.currentTarget;
                const current = parseTextPort(input.value);
                const base = current ?? (event.key === "ArrowUp" ? min - stepSize : max + stepSize);
                const next = clamp(base + (event.key === "ArrowUp" ? stepSize : -stepSize));
                commit(input, next);
                return;
            }
            onKeyDown?.(event);
        }}
        onBlur={event => {
            onBlur?.(event);
        }}
    />;
};

PortInput.displayName = "PortInput";

export default PortInput;
