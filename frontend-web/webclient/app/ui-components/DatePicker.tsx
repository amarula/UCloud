import ReactDatePicker, {DatePickerProps} from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import {classConcat, injectStyle} from "@/Unstyled";
import * as React from "react";
import Box from "@/ui-components/Box";
import {BoxProps} from "./Types";
import {FieldError} from "./Field";
import {joinIds} from "./formProps";

export const DatePickerClass = injectStyle("date-picker", k => `
    ${k} {
        appearance: none;
        display: block;
        font-family: inherit;
        font-size: inherit;
        color: inherit;
        background-color: transparent;
        border-radius: 5px;
        border-width: 1px;
        border-style: solid;
        border-color: var(--borderColor, #f00);
        padding: 7px 12px;
        margin: 0;
        height: 35px;
        width: 100%;
    }
    
    ${k}::placeholder {
        color: var(--borderColor, #f00);
    }

    ${k}[aria-invalid="true"] {
        border-color: var(--errorMain, #f00);
    }

    
    ${k}:disabled {
        background: var(--backgroundDisabled);
        color: var(--textDisabled);
    }

    :where(html.m3) ${k} {
        border-radius: var(--m3-shape-extra-small);
        border-color: var(--m3-on-surface-variant);
        color: var(--m3-on-surface);
    }

    :where(html.m3) ${k}:hover {
        border-color: var(--m3-on-surface);
    }

    :where(html.m3) ${k}:focus {
        outline: 0;
        border-color: var(--m3-primary);
        box-shadow: 0 0 0 1px var(--m3-primary);
    }

    :where(html.m3) ${k}::placeholder {
        color: var(--m3-on-surface-variant);
    }

    :where(html.m3) ${k}[aria-invalid="true"] {
        border-color: var(--m3-error);
    }
`);

export interface DatePickerFieldProps {
    /** Marks the field as invalid. A string value is also rendered as an inline error message. */
    error?: boolean | string;
    errorId?: string;
    hideInlineError?: boolean;
}

export const DatePicker: React.FunctionComponent<DatePickerProps & BoxProps & DatePickerFieldProps> = props => {
    const {error, errorId, hideInlineError, ...rest} = props;
    const generatedId = React.useId();
    const errorMessage = typeof error === "string" && error !== "" ? error : undefined;
    const hasError = error === true || errorMessage !== undefined;
    const resolvedErrorId = errorMessage === undefined
        ? undefined
        : errorId ?? (rest.id ? `${rest.id}-error` : `date-picker-error-${generatedId}`);

    return <Box {...rest}>
        <ReactDatePicker
            {...rest}
            className={classConcat(DatePickerClass, rest.className)}
            aria-invalid={rest["aria-invalid"] ?? (hasError ? "true" : undefined)}
            aria-describedby={joinIds(rest["aria-describedby"], errorMessage === undefined ? undefined : resolvedErrorId)}
        />
        {errorMessage === undefined || hideInlineError ? null : (
            <FieldError id={resolvedErrorId}>{errorMessage}</FieldError>
        )}
    </Box>;
};

DatePicker.displayName = "DatePicker";

export const SlimDatePickerClass = injectStyle("slim-date-picker", k => `
    ${k} .react-datepicker__day-name, ${k} .react-datepicker__day, ${k} .react-datepicker__time-name {
        width: 1.4rem;
        line-height: 1.4rem;
    }  
`);
