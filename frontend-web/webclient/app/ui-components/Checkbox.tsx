import * as React from "react";
import Icon from "./Icon";
import {injectStyle} from "@/Unstyled";
import {joinIds} from "./formProps";
import {FieldError} from "./Field";

interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
    disabled?: boolean;
    handleWrapperClick?: () => void;
    /** Marks the checkbox as invalid. A string value is also rendered as an inline error message. */
    error?: boolean | string;
    errorId?: string;
    hideInlineError?: boolean;
}

function Checkbox({
    size = 20,
    disabled = false,
    error,
    errorId,
    hideInlineError,
    ...props
}: CheckboxProps): React.ReactNode {
    const generatedId = React.useId();
    const errorMessage = typeof error === "string" && error !== "" ? error : undefined;
    const hasError = error === true || errorMessage !== undefined;
    const resolvedErrorId = errorMessage === undefined
        ? undefined
        : errorId ?? (props.id ? `${props.id}-error` : `checkbox-error-${generatedId}`);

    const checkboxProps = {...props};
    delete checkboxProps["handleWrapperClick"];
    // NOTE: Callers which pass the same function to both props (the common case) would toggle twice
    // now that the native input covers the whole control. Run it through the native change event
    // only. Different handlers (e.g. an `onChange` which stops propagation) both need to run.
    const wrapperHandlerIsChangeHandler =
        props.handleWrapperClick !== undefined && props.handleWrapperClick === props.onChange;
    // NOTE: `disabled` used to be swallowed by the wrapper and never reached the native input.
    checkboxProps["disabled"] = disabled;
    checkboxProps["aria-invalid"] = props["aria-invalid"] ?? (hasError ? true : undefined);
    checkboxProps["aria-describedby"] = joinIds(
        props["aria-describedby"],
        errorMessage === undefined ? undefined : resolvedErrorId,
    );
    if (errorMessage !== undefined) checkboxProps["aria-errormessage"] = resolvedErrorId;

    const control = (
        <div className={CheckboxClass} data-disabled={!!disabled} data-error={hasError}
            onClick={event => {
                if (event.target === event.currentTarget) props.handleWrapperClick?.();
            }}>
            <input
                type="checkbox"
                {...checkboxProps}
                onClick={() => {
                    if (!wrapperHandlerIsChangeHandler) props.handleWrapperClick?.();
                }}
            />
            <Icon name="boxChecked" size={size} data-name="checked" />
            <Icon name="boxEmpty" size={size} data-name="empty" />
        </div>
    );

    if (errorMessage === undefined || hideInlineError) return control;
    return <>
        {control}
        <FieldError id={resolvedErrorId}>{errorMessage}</FieldError>
    </>;
}

const CheckboxClass = injectStyle("checkbox", k => `
    ${k} {
        display: inline-block;
        position: relative;
        vertical-align: middle;
        cursor: pointer;
        color: var(--borderColor);
        margin-right: .5em;
    }
    
    ${k}[data-disabled="true"], ${k}[data-disabled="true"] > input:checked ~ svg[data-name="checked"] {
        color: var(--borderColor);
    }
    
    ${k} svg[data-name="checked"] {
        display: none;
    }
    
    ${k} > input:checked ~ svg[data-name="checked"] {
        display: inline-block;
        color: var(--primaryMain);
    }
    
    ${k} > input:checked ~ svg[data-name="empty"] {
        display: none;
    }

    ${k}[data-error="true"],
    ${k}[data-error="true"] > input:checked ~ svg[data-name="checked"] {
        color: var(--errorMain, #f00);
    }
    
    ${k} > input {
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

    ${k}[data-disabled="true"] > input {
        cursor: default;
    }

    :where(html.m3) ${k} {
        color: var(--m3-on-surface-variant);
    }

    :where(html.m3) ${k} > input:checked ~ svg[data-name="checked"] {
        color: var(--m3-primary);
    }

    :where(html.m3) ${k}[data-disabled="true"],
    :where(html.m3) ${k}[data-disabled="true"] > input:checked ~ svg[data-name="checked"] {
        color: color-mix(in srgb, var(--m3-on-surface) 38%, transparent);
    }

    :where(html.m3) ${k}[data-error="true"],
    :where(html.m3) ${k}[data-error="true"] > input:checked ~ svg[data-name="checked"] {
        color: var(--m3-error);
    }

    :where(html.m3) ${k} > input:focus-visible ~ svg {
        outline: var(--m3-focus-ring);
        outline-offset: var(--m3-focus-ring-offset);
        border-radius: var(--m3-shape-extra-small);
    }
`);

Checkbox.displayName = "Checkbox";

export default Checkbox;
