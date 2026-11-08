import * as React from "react";
import Input, {InputProps} from "./Input";
import {IpAddress, IpAddressFamily, maskIpv4Input, parseIpAddress} from "@/Utilities/IpAddress";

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
 * IPv4 is fully implemented: the component keeps the bound value as the displayed string (so
 * partial input is preserved), exposes the parsed address through `onValueChange`, and inserts
 * dots automatically when a new digit starts a new octet after a three-digit octet. Invalid
 * octets are not rewritten; form rules such as `ipv4()` report them.
 *
 * IPv6 uses the same component and binding contract but is currently a plain text field (no
 * colon masking); its parser/canonical formatter and `ipv6()` rule are the follow-up. Keeping the
 * `family` prop and the `IpAddress` union in place now means callers and the UCX builder will not
 * change when that lands.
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
            if (isIpv4 && input.value.endsWith(".")) {
                const trimmed = input.value.slice(0, -1);
                if (isControlled) {
                    if (trimmed !== value) onChange?.(trimmed);
                } else {
                    setUncontrolledValue(trimmed);
                    input.value = trimmed;
                }
                onValueChange?.(parseIpAddress(family, trimmed));
            } else {
                onValueChange?.(parseIpAddress(family, input.value));
            }
            onBlur?.(event);
        }}
    />;
};

IpAddressInput.displayName = "IpAddressInput";

export default IpAddressInput;
