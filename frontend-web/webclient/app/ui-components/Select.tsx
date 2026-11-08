import * as React from "react";
import Flex from "./Flex";
import Icon, {IconClass} from "./Icon";
import {classConcat, injectStyle, unbox} from "@/Unstyled";
import {BoxProps} from "@/ui-components/Types";
import {extractDomProps, joinIds} from "./formProps";
import {FieldError} from "./Field";

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
    /** Marks the field as invalid. A string value is also rendered as an inline error message. */
    error?: boolean | string;
    errorId?: string;
    hideInlineError?: boolean;
    selectRef?: React.RefObject<HTMLSelectElement | null>;
    slim?: boolean;
}

const SelectClass = injectStyle("select", k => `
    ${k} {
        appearance: none;
        display: block;
        font-family: inherit;
        font-weight: 500;
        color: var(--textPrimary);
        background-color: var(--backgroundDefault);
        margin: 0;
        border-width: 0px;
        width: 100%;
        border-radius: 5px;
        height: 35px;
        box-shadow: inset 0 .0625em .125em rgba(10,10,10,.05);         
        border: 1px solid var(--borderColor);
        padding-left: 12px;
        padding-right: 32px;
        padding-top: 7px;
        padding-bottom: 7px;
    }

    ${k}[data-slim=true] {
        height: 35px;
        padding-top: 0;
        padding-bottom: 0;
    }
    
    ${k}:disabled:hover {
        border: 1px solid var(--borderColor);
    }
    
    ${k}:hover {
        border-color: var(--borderColorHover);
    }
    
    ${k}::placeholder {
        color: var(--textSecondary);
    }
    
    ${k}[data-error="true"] {
        border-color: var(--errorMain, #f00);
    }

    ${k}:focus {
        outline: 0;
        border-color: var(--primaryMain);
    }

    ${k}:disabled {
        background: var(--backgroundDisabled);
        color: var(--textDisabled);
        opacity: 1;
    }
    
    ${k} + .${IconClass} {
        pointer-events: none;
        margin-left: -25px;
    }

    :where(html.m3) ${k} {
        border-radius: var(--m3-shape-extra-small);
        border-color: var(--m3-on-surface-variant);
        background-color: var(--m3-surface);
        color: var(--m3-on-surface);
        box-shadow: none;
    }

    :where(html.m3) ${k}:hover {
        border-color: var(--m3-on-surface);
    }

    :where(html.m3) ${k}:focus {
        border-color: var(--m3-primary);
        box-shadow: 0 0 0 1px var(--m3-primary);
    }

    :where(html.m3) ${k}[data-error="true"] {
        border-color: var(--m3-error);
    }

    :where(html.m3) ${k}:disabled {
        background: var(--m3-surface-container);
        color: color-mix(in srgb, var(--m3-on-surface) 38%, transparent);
        border-color: var(--m3-outline-variant);
    }

    :where(html.m3) ${k} + .${IconClass} {
        color: var(--m3-on-surface-variant);
    }
`);

const Select: React.FunctionComponent<SelectProps & BoxProps> = props => {
    const generatedId = React.useId();
    const errorMessage = typeof props.error === "string" && props.error !== "" ? props.error : undefined;
    const hasError = props.error === true || errorMessage !== undefined;
    const errorId = errorMessage === undefined
        ? undefined
        : props.errorId ?? (props.id ? `${props.id}-error` : `select-error-${generatedId}`);

    const domProps = extractDomProps(props);
    if (props.style) domProps["style"] = props.style;
    domProps["data-slim"] = (props.slim === true).toString();
    domProps["data-error"] = hasError;
    domProps["aria-invalid"] = props["aria-invalid"] ?? (hasError ? true : undefined);
    domProps["aria-describedby"] = joinIds(props["aria-describedby"], errorMessage === undefined ? undefined : errorId);
    if (errorMessage !== undefined) domProps["aria-errormessage"] = errorId;
    domProps["className"] = classConcat(SelectClass, props.className);

    const boxProps = {...props};
    if (props.width == null) {
        boxProps["width"] = "100%";
    }
    const boxStyle = unbox(boxProps);

    const control = <Flex alignItems="center" style={{width: "100%"}}>
        <select {...domProps} ref={props.selectRef}>{props.children}</select>
        <Icon name="heroChevronDown" size="14px" />
    </Flex>;

    if (errorMessage === undefined || props.hideInlineError) {
        return <div style={boxStyle}>{control}</div>;
    }

    return <div style={boxStyle}>
        {control}
        <FieldError id={errorId}>{errorMessage}</FieldError>
    </div>;
};

export default Select;
