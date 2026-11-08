import * as React from "react";
import {injectStyle, injectStyleSimple} from "@/Unstyled";
import Box from "./Box";

/**
 * Shared form field building blocks.
 *
 * `Field` renders a label, an optional description and the validation message for a single control.
 * Controls are wired either by cloning a single child element or through the `render` prop, which is
 * required for composite controls (radio groups, rich selectors and other components which do not
 * forward arbitrary props to an input).
 */

export interface FieldControlWiring {
    id: string;
    required?: boolean;
    "aria-required"?: boolean;
    /** `true` when the field is invalid. The message itself is rendered by `Field`. */
    error?: boolean;
    errorId?: string;
    "aria-invalid"?: boolean;
    "aria-describedby"?: string;
    "aria-errormessage"?: string;
}

export interface FieldProps {
    /** Id of the control. Used by the label and as the basis for the error/description ids. */
    id: string;
    label: React.ReactNode;
    required?: boolean;
    description?: React.ReactNode;
    /** A validation message. When set, the control is marked invalid and the message is rendered. */
    error?: string | null;
    /** Overrides the generated `${id}-error` id. */
    errorId?: string;
    /** Hides the message but keeps `aria-invalid` and `aria-describedby` pointing at it. */
    hideInlineError?: boolean;
    /** A single control which accepts the field wiring props. */
    children?: React.ReactNode;
    /** Render-prop form used for composite controls. Takes precedence over `children`. */
    render?: (wiring: FieldControlWiring) => React.ReactNode;
    labelProps?: React.HTMLAttributes<HTMLLabelElement>;
    className?: string;
    style?: React.CSSProperties;
}

export const FieldError: React.FunctionComponent<{
    id?: string;
    className?: string;
    hidden?: boolean;
    children: React.ReactNode;
}> = props => {
    return <p id={props.id} role="alert" data-field-error hidden={props.hidden} className={FieldErrorClass}>
        {props.children}
    </p>;
};

const FieldMandatoryClass = injectStyleSimple("field-mandatory", `
    margin-left: 4px;
    color: var(--errorMain, #f00);
    font-weight: 600;
`);

export const MandatoryField: React.FunctionComponent = () => (
    <span className={FieldMandatoryClass} title="Required" aria-hidden="true">*</span>
);

const FieldLabelClass = injectStyleSimple("field-label", `
    display: block;
    color: var(--textPrimary);
    font-weight: 500;
    margin-bottom: 4px;
`);

const FieldDescriptionClass = injectStyleSimple("field-description", `
    color: var(--textSecondary);
    font-size: 13px;
    margin: 2px 0 4px;
`);

const FieldErrorClass = injectStyleSimple("field-error", `
    color: var(--errorMain, #f00);
    font-size: 13px;
    line-height: 1.4;
    margin: 4px 0 0;
`);

const FieldClass = injectStyle("field", k => `
    ${k} {
        display: block;
        min-width: 0;
    }

    :where(html.m3) ${k} > label {
        color: var(--m3-on-surface);
        font-weight: 500;
    }

    :where(html.m3) ${k} > label .${FieldMandatoryClass},
    :where(html.m3) ${k} [data-field-error] {
        color: var(--m3-error);
    }

    :where(html.m3) ${k} > [data-field-description] {
        color: var(--m3-on-surface-variant);
    }
`);

function joinIds(...ids: Array<string | undefined>): string | undefined {
    const result = ids.filter(it => it !== undefined && it !== "");
    return result.length === 0 ? undefined : result.join(" ");
}

export const Field: React.FunctionComponent<FieldProps> = props => {
    const errorMessage = typeof props.error === "string" && props.error !== "" ? props.error : undefined;
    const errorId = props.errorId ?? (errorMessage ? `${props.id}-error` : undefined);
    const descriptionId = props.description !== undefined && props.description !== null && props.description !== ""
        ? `${props.id}-description`
        : undefined;
    const describedBy = joinIds(descriptionId, errorId);
    const invalid = errorMessage !== undefined;

    const wiring: FieldControlWiring = {
        id: props.id,
        required: props.required,
        "aria-required": props.required ? true : undefined,
        error: invalid,
        errorId,
        "aria-invalid": invalid ? true : undefined,
        "aria-describedby": describedBy,
        "aria-errormessage": errorId,
    };

    let control: React.ReactNode;
    if (props.render) {
        control = props.render(wiring);
    } else {
        const children = React.Children.toArray(props.children);
        if (children.length === 1 && React.isValidElement(children[0])) {
            const child = children[0] as React.ReactElement<Record<string, unknown>>;
            control = React.cloneElement(child, {
                ...wiring,
                "aria-describedby": joinIds(
                    child.props["aria-describedby"] as string | undefined,
                    describedBy,
                ),
            });
        } else {
            control = props.children;
        }
    }

    return <div className={FieldClass} style={props.style} data-field={props.id}>
        <label {...props.labelProps} htmlFor={props.id} className={FieldLabelClass}>
            {props.label}
            {props.required ? <MandatoryField /> : null}
        </label>
        {descriptionId === undefined ? null : (
            <div id={descriptionId} data-field-description className={FieldDescriptionClass}>
                {props.description}
            </div>
        )}
        {control}
        {errorMessage === undefined ? null : (
            <FieldError id={errorId} hidden={props.hideInlineError}>{errorMessage}</FieldError>
        )}
    </div>;
};

export interface FormFieldProps extends FieldProps {
    /** Vertical space after the field. Defaults to 16px. */
    marginBottom?: number | string;
}

/** A `Field` with the consistent spacing used by full-page forms. */
export const FormField: React.FunctionComponent<FormFieldProps> = props => {
    const {marginBottom, ...fieldProps} = props;
    return <Box mb={marginBottom ?? 16}>
        <Field {...fieldProps} />
    </Box>;
};

Field.displayName = "Field";
FormField.displayName = "FormField";
FieldError.displayName = "FieldError";
MandatoryField.displayName = "MandatoryField";
