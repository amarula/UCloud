import * as React from "react";
import Input, {InputProps} from "./Input";
import {IpAddress, IpAddressFamily, formatIpv6, maskIpv4Input, parseIpAddress, parseIpv6} from "@/Utilities/IpAddress";

export interface IpAddressInputProps extends Omit<InputProps, "type" | "value" | "defaultValue" | "onChange"> {
    /** Address family. Defaults to IPv4. IPv6 is accepted as text while its parser is pending. */
    family?: IpAddressFamily;
    /** The visible text. May be a partial address while the user is typing. */
    value?: string;
    defaultValue?: string;
    /** Called with the masked text after every accepted change. */
    onChange?: (text: string) => void;
    /** Called with the parsed address, or `null` while the text is incomplete/invalid. */
    onValueChange?: (address: IpAddress | null) => void;
}

/**
 * A text input for IP addresses.
 *
 * IPv4 inserts dots automatically when a new digit starts a new octet after a three-digit octet.
 * IPv6 accepts the usual textual forms (including `::` compression and IPv4-mapped tails) and
 * canonicalizes the text on blur. Neither family completes or silently rewrites invalid input;
 * form rules such as `ipv4()`/`ipv6()` report it.
 *
 * The bound value is the displayed string so partial input is preserved. The parsed address is
 * exposed through `onValueChange` as the `IpAddress` union.
 *
 * Supports both controlled (`value`) and uncontrolled (`defaultValue`) usage and forwards the usual
 * Input props, including `error`/`errorId`/`inputRef`.
 */
export const IpAddressInput: React.FunctionComponent<IpAddressInputProps> = props => {
    const {
        family = "ipv4",
        value,
        defaultValue,
        onChange,
        onValueChange,
        inputRef,
        onBlur,
        autoComplete,
        spellCheck,
        maxLength,
        inputMode,
        ...rest
    } = props;

    const isIpv4 = family === "ipv4";
    const internalRef = React.useRef<HTMLInputElement>(null);
    const resolvedRef = inputRef ?? internalRef;
    const isControlled = value !== undefined;
    const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue ?? "");
    const displayValue = isControlled ? value : uncontrolledValue;
    const pendingCaret = React.useRef<number | null>(null);

    React.useLayoutEffect(() => {
        const caret = pendingCaret.current;
        if (caret === null) return;
        pendingCaret.current = null;
        resolvedRef.current?.setSelectionRange(caret, caret);
    }, [displayValue, resolvedRef]);

    const applyMask = (input: HTMLInputElement): void => {
        const raw = input.value;
        const caret = input.selectionStart ?? raw.length;
        const previousText = isControlled ? value : uncontrolledValue;
        const masked = isIpv4
            ? maskIpv4Input(raw, caret, {previousText})
            : {text: raw, caret};
        pendingCaret.current = masked.caret;

        if (isControlled) {
            if (masked.text !== value) {
                onChange?.(masked.text);
            } else {
                // React will not re-render because the bound value did not change. Put the accepted
                // text back ourselves so rejected characters do not remain visible.
                input.value = masked.text;
            }
        } else {
            setUncontrolledValue(masked.text);
            input.value = masked.text;
        }

        // Works for the no-op cases; the layout effect restores the caret after a controlled render.
        input.setSelectionRange(masked.caret, masked.caret);
        onValueChange?.(parseIpAddress(family, masked.text));
    };

    return <Input
        {...rest}
        type="text"
        inputMode={inputMode ?? (isIpv4 ? "decimal" : "text")}
        autoComplete={autoComplete ?? "off"}
        spellCheck={spellCheck ?? false}
        maxLength={maxLength}
        inputRef={resolvedRef}
        value={isControlled ? displayValue : undefined}
        defaultValue={isControlled ? undefined : defaultValue}
        onChange={event => applyMask(event.currentTarget)}
        onBlur={event => {
            const input = event.currentTarget;
            if (isIpv4) {
                const trimmed = input.value.endsWith(".") ? input.value.slice(0, -1) : input.value;
                if (trimmed !== input.value) {
                    if (isControlled) {
                        if (trimmed !== value) onChange?.(trimmed);
                    } else {
                        setUncontrolledValue(trimmed);
                        input.value = trimmed;
                    }
                }
                onValueChange?.(parseIpAddress(family, trimmed));
            } else {
                const parsed = parseIpv6(input.value);
                if (parsed === null) {
                    onValueChange?.(null);
                } else {
                    const canonical = formatIpv6(parsed);
                    if (canonical !== input.value) {
                        if (isControlled) {
                            if (canonical !== value) onChange?.(canonical);
                        } else {
                            setUncontrolledValue(canonical);
                            input.value = canonical;
                        }
                    }
                    onValueChange?.(parseIpAddress(family, canonical));
                }
            }
            onBlur?.(event);
        }}
    />;
};

IpAddressInput.displayName = "IpAddressInput";

export default IpAddressInput;
