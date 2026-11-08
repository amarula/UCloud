import {
    BackgroundColorProps,
    BorderProps,
    BorderRadiusProps,
    FontSizeProps,
    MarginProps,
    SpaceProps, TextAlignProps,
    WidthProps
} from "styled-system";
import {ThemeColor} from "./theme";
import {classConcat, injectStyle, unbox, unboxDataTags} from "@/Unstyled";
import * as React from "react";
import {Cursor} from "./Types";
import {extractDomProps, joinIds} from "./formProps";
import {FieldError} from "./Field";

export interface InputProps extends BorderProps, BackgroundColorProps, SpaceProps, FontSizeProps, BorderRadiusProps, React.InputHTMLAttributes<HTMLInputElement> {
    leftLabel?: boolean;
    rightLabel?: boolean;
    id?: string;
    noBorder?: boolean;
    /**
     * Marks the field as invalid. Pass a string to also render an inline error message; `true` keeps
     * the historical behaviour of only painting the border red.
     */
    error?: boolean | string;
    /** Overrides the generated `${id}-error` id. */
    errorId?: string;
    /** Keeps `aria-invalid`/`aria-describedby` but does not render the inline message. */
    hideInlineError?: boolean;
    overrideDisabledColor?: ThemeColor;
    rows?: number;
    inputRef?: React.RefObject<HTMLInputElement | null>;
    resize?: "vertical" | "horizontal" | "none";
}

export const InputClass = injectStyle("input", k => `
    ${k} {
        display: block;
        font-family: inherit;
        color: var(--textPrimary);
        background-color: var(--backgroundDefault);
        margin: 0;
        border-width: 0px;

        width: 100%;
        border-radius: 5px;
        padding: 7px 12px;
        height: 35px;
        border: 1px solid var(--borderColor);
    }

    ${k}:disabled:hover {
        border: 1px solid var(--borderColor);
    }

    ${k}:hover {
        border: 1px solid var(--borderColorHover);
    }

    ${k}:focus {
        outline: 0;
        border-color: var(--primaryMain);
    }

    ${k}::placeholder {
        color: var(--textSecondary);
    }

    ${k}[data-error="true"] {
        border-color: var(--errorMain, #f00);
    }

    ${k}:disabled {
        background: var(--backgroundDisabled);
        color: var(--textDisabled);
    }

    ${k}[data-hidden="true"] {
        display: none;
    }

    ${k}[data-field-activator] {
        caret-color: transparent;
        user-select: none;
        -webkit-user-select: none;
    }
    
    ${k}[data-right-label="true"] {
        border-top-right-radius: 0;
        border-bottom-right-radius: 0;
    }

    ${k}[data-left-label="true"] {
        border-top-left-radius: 0;
        border-bottom-left-radius: 0;
    }

    ${k}[data-no-border="true"] {
        border-width: 0;
    }

    :where(html.m3) ${k} {
        border-radius: var(--m3-shape-extra-small);
        border-color: var(--m3-on-surface-variant);
        background-color: var(--m3-surface);
        color: var(--m3-on-surface);
    }

    :where(html.m3) ${k}:hover {
        border-color: var(--m3-on-surface);
    }

    :where(html.m3) ${k}:focus {
        border-color: var(--m3-primary);
        box-shadow: 0 0 0 1px var(--m3-primary);
    }

    :where(html.m3) ${k}::placeholder {
        color: var(--m3-on-surface-variant);
    }

    :where(html.m3) ${k}[data-error="true"] {
        border-color: var(--m3-error);
    }

    :where(html.m3) ${k}[data-error="true"]:focus {
        box-shadow: 0 0 0 1px var(--m3-error);
    }

    :where(html.m3) ${k}:disabled {
        background: var(--m3-surface-container);
        color: color-mix(in srgb, var(--m3-on-surface) 38%, transparent);
        border-color: var(--m3-outline-variant);
    }
`);

const Input: React.FunctionComponent<InputProps & {as?: "input" | "textarea"; cursor?: Cursor}> = props => {
    const generatedId = React.useId();
    const errorMessage = typeof props.error === "string" && props.error !== "" ? props.error : undefined;
    const hasError = props.error === true || errorMessage !== undefined;
    const errorId = errorMessage === undefined
        ? undefined
        : props.errorId ?? (props.id ? `${props.id}-error` : `input-error-${generatedId}`);

    let style = unbox(props);
    if (props.style) style = {...style, ...props.style};
    if (props.overrideDisabledColor) style["--inputDisabledColor"] = `var(--${props.overrideDisabledColor})`;

    const inputProps = extractDomProps(props);
    inputProps["data-error"] = hasError;
    inputProps["data-left-label"] = props.leftLabel === true;
    inputProps["data-right-label"] = props.rightLabel === true;
    inputProps["data-no-border"] = props.noBorder === true;
    inputProps["data-hidden"] = props.hidden === true;

    inputProps["aria-invalid"] = props["aria-invalid"] ?? (hasError ? true : undefined);
    const describedBy = joinIds(props["aria-describedby"], errorMessage === undefined ? undefined : errorId);
    if (describedBy !== undefined) inputProps["aria-describedby"] = describedBy;
    if (errorMessage !== undefined) inputProps["aria-errormessage"] = errorId;

    inputProps["ref"] = props.inputRef;
    inputProps["className"] = classConcat(InputClass, props.className);
    inputProps["style"] = style;

    let control: React.ReactElement;
    if (props.as !== "textarea") {
        control = <input {...inputProps} {...unboxDataTags(props as Record<string, string>)} />;
    } else {
        style.height = "unset";
        style.resize = props.resize;
        control = <textarea {...inputProps} {...unboxDataTags(props as Record<string, string>)} />;
    }

    if (errorMessage === undefined || props.hideInlineError) return control;
    return <>
        {control}
        <FieldError id={errorId}>{errorMessage}</FieldError>
    </>;
}

Input.displayName = "Input";

export const HiddenInputField: React.FunctionComponent<InputProps> = props => {
    return <Input {...props} hidden={true} />;
};

export default Input;

export interface InputLabelProps extends WidthProps, TextAlignProps, MarginProps {
    leftLabel?: boolean;
    rightLabel?: boolean;
    independent?: boolean;
}

const InputLabelClass = injectStyle("input-label", k => `
    ${k} {
        height: 35px;
        border-radius: 5px;
        padding: 7px 12px;
        font-size: 14px;
        background-color: var(--backgroundDefault);
        border: 1px solid var(--borderColor);
    }

    ${k}[data-left-label="true"] {
        border-top-right-radius: 0;
        border-bottom-right-radius: 0;
        border-right: 0;
        margin-right: 0;
    }

    ${k}[data-right-label="true"] {
        border-top-left-radius: 0;
        border-bottom-left-radius: 0;
        border-left: 0;
        margin-left: 0;
    }

    :where(html.m3) ${k} {
        border-radius: var(--m3-shape-extra-small);
        border-color: var(--m3-on-surface-variant);
        background-color: var(--m3-surface);
        color: var(--m3-on-surface);
    }
`);

export const InputLabel: React.FunctionComponent<InputLabelProps & {children?: React.ReactNode}> = props => {
    return <div style={unbox(props)} data-right-label={props.rightLabel} data-left-label={props.leftLabel} className={InputLabelClass}>{props.children}</div>;
}
