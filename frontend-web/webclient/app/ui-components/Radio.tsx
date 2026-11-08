import * as React from "react";
import Icon from "./Icon";
import {injectStyle} from "@/Unstyled";
import {joinIds} from "./formProps";
import {FieldError} from "./Field";

const Radio = (props: RadioWrapProps & {onChange: (e: React.ChangeEvent<HTMLInputElement>) => void}): React.ReactNode => {
    const {checked, error, errorId, hideInlineError, ...inputProps} = props;
    const generatedId = React.useId();
    const errorMessage = typeof error === "string" && error !== "" ? error : undefined;
    const hasError = error === true || errorMessage !== undefined;
    const resolvedErrorId = errorMessage === undefined
        ? undefined
        : errorId ?? `radio-error-${generatedId}`;

    const radioProps: Record<string, unknown> = {...inputProps};
    radioProps["aria-invalid"] = (inputProps as React.InputHTMLAttributes<HTMLInputElement>)["aria-invalid"] ??
        (hasError ? true : undefined);
    radioProps["aria-describedby"] = joinIds(
        (inputProps as React.InputHTMLAttributes<HTMLInputElement>)["aria-describedby"],
        errorMessage === undefined ? undefined : resolvedErrorId,
    );
    if (errorMessage !== undefined) radioProps["aria-errormessage"] = resolvedErrorId;

    const radioIconName = checked ? "radioChecked" : "radioEmpty";

    const control = (
        <div className={RadioClass} data-checked={checked} data-error={hasError}>
            <input type="radio" {...radioProps} />
            <Icon name={radioIconName} size={24} mr={".5em"} />
        </div>
    );

    if (errorMessage === undefined || hideInlineError) return control;
    return <>
        {control}
        <FieldError id={resolvedErrorId}>{errorMessage}</FieldError>
    </>;
};

interface RadioWrapProps {
    checked: boolean;
    disabled?: boolean;
    error?: boolean | string;
    errorId?: string;
    hideInlineError?: boolean;
}

const RadioClass = injectStyle("radio", k => `
    ${k} {
        display: inline-block;
        color: var(--borderColor);
    }
    
    ${k}[data-checked="true"]:hover {
        color: var(--primaryMain);
    }
    
    ${k} input {
        appearance: none;
        opacity: 0;
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        margin: 0;
        cursor: pointer;
        z-index: 1;
    }

    ${k} input:disabled {
        cursor: default;
    }
    
    ${k} input:focus {
        box-shadow: none;
    }
    
    ${k} input:checked ~ svg {
        color: var(--primaryMain);
    }
    
    ${k} input:disabled ~ svg {
        color: var(--textDisabled);
    }

    ${k}[data-error="true"],
    ${k}[data-error="true"] input:checked ~ svg {
        color: var(--errorMain, #f00);
    }
    
    ${k} svg {
        vertical-align: middle;
    }

    :where(html.m3) ${k} {
        color: var(--m3-on-surface-variant);
    }

    :where(html.m3) ${k}[data-checked="true"]:hover {
        color: var(--m3-primary);
    }

    :where(html.m3) ${k} input:checked ~ svg {
        color: var(--m3-primary);
    }

    :where(html.m3) ${k} input:disabled ~ svg {
        color: color-mix(in srgb, var(--m3-on-surface) 38%, transparent);
    }

    :where(html.m3) ${k}[data-error="true"],
    :where(html.m3) ${k}[data-error="true"] input:checked ~ svg {
        color: var(--m3-error);
    }

    :where(html.m3) ${k} input:focus-visible ~ svg {
        outline: var(--m3-focus-ring);
        outline-offset: var(--m3-focus-ring-offset);
        border-radius: 50%;
    }
`);

export default Radio;
