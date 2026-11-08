import {callAPI} from "@/Authentication/DataHook";
import * as React from "react";

import {Button, Checkbox, Input, Label, PortInput, Select, TextArea} from "@/ui-components";
import {InputLabel} from "@/ui-components/Input";
import {errorMessageOrDefault, stopPropagation, stopPropagationAndPreventDefault} from "@/UtilityFunctions";
import {useLayoutEffect, useState} from "react";
import {BoxProps} from "@/ui-components/Types";
import {sendFailureNotification} from "@/Notifications";
import {FieldError} from "@/ui-components/Field";
import {numberRange, port as portValidator} from "@/Validation/Validators";
import type {Validator} from "@/Validation/Types";

export interface DataType {
    required: string[];
    fields: Record<string, any>;
    validators: Record<string, Validator<any>>;
    errors?: Record<string, string>;
    clearError?: (id: string) => void;
    validateField?: (id: string) => void;
}
const DataContext = React.createContext<DataType>({required: [], fields: {}, validators: {}});

const dynamicPropExclusion: string[] = [
    "id", "dependencies", "styling", "required", "validator"
];

function evaluateProperties(ctx: DataType, props: any): Record<string, any> {
    const output: Record<string, any> = {};
    for (const key of Object.keys(props)) {
        const propValue = props[key];
        if (dynamicPropExclusion.indexOf(key) !== -1) {
            output[key] = propValue;
        } else if (typeof propValue === "function") {
            output[key] = propValue(ctx);
        } else {
            output[key] = propValue;
        }
    }
    return output;
}

function useEvaluatedProperties<E extends ResourceField>(ctx: DataType, props: E): Record<string, any> {
    const [evaluatedProps, setEvaluatedProps] = useState<Record<string, any>>(evaluateProperties(ctx, props));
    useLayoutEffect(() => {
        if (props.dependencies) {
            const listener: () => void = () => {
                setTimeout(() => setEvaluatedProps(evaluateProperties(ctx, props)), 0);
            };

            for (const dep of props.dependencies) {
                const depElement = document.querySelector(`#${dep}`);
                if (depElement) {
                    depElement.addEventListener("blur", listener);
                    depElement.addEventListener("change", listener);
                }
            }

            return () => {
                if (!props.dependencies) return;
                for (const dep of props.dependencies) {
                    const depElement = document.querySelector(`#${dep}`);
                    if (depElement) {
                        depElement.removeEventListener("blur", listener);
                        depElement.removeEventListener("change", listener);
                    }
                }
            };
        }
        return () => {};
    }, [props.dependencies]);

    return evaluatedProps as E;
}

type DynamicProp<E> = ((t: DataType) => E) | E;

interface ResourceField {
    id: string;
    label: DynamicProp<string>;
    required?: boolean;
    disabled?: boolean;
    placeholder?: DynamicProp<string>;
    styling: BoxProps;
    leftLabel?: DynamicProp<string>;
    rightLabel?: DynamicProp<string>;
    defaultValue?: DynamicProp<string | number>;
    /** Additional validation run on blur and submit, in addition to the required check. */
    validator?: Validator<any>;

    dependencies?: string[];
}

interface NumberField extends ResourceField {
    min?: DynamicProp<number>;
    max?: DynamicProp<number>;
    step?: DynamicProp<string>;
}

interface SelectField extends Omit<ResourceField, "leftLabel" | "rightLabel"> {
    options: DynamicProp<{value: string, text: string}[]>;
}

interface CheckboxField extends Omit<ResourceField, "leftLabel" | "rightLabel" | "placeholder"> {
    defaultChecked: boolean;
    // NOTE(Jonas): Should we omit styling here?
}

interface TextAreaField extends ResourceField {
    rows: number;
}

export default class ResourceForm<Request, Response> extends React.Component<{
    /* Note(jonas): Seems passing "fields" only would work just as well. */
    createRequest: (d: DataType) => Promise<APICallParameters<Request>>;
    title: string;
    submitText?: string;
    formatError?: (errors: string[]) => string;
    onSubmitSucceeded?: (res: Response, d: DataType) => void;
    onSubmitError?: (err: string) => void;
    children: React.ReactNode;
}, {errors: Record<string, string>}> {
    public data: DataType = {required: [], fields: {}, validators: {}};
    public state = {errors: {} as Record<string, string>};

    private clearError = (id: string): void => {
        if (this.state.errors[id] === undefined) return;
        this.setState(previous => {
            const errors = {...previous.errors};
            delete errors[id];
            return {errors};
        });
    };

    private setError = (id: string, message: string | null): void => {
        this.setState(previous => {
            const errors = {...previous.errors};
            if (message === null) delete errors[id];
            else errors[id] = message;
            return {errors};
        });
    };

    private validateField = (id: string): void => {
        const value = this.data.fields[id];
        const required = this.data.required.includes(id);
        if (required && (value == null || value === "" || (typeof value === "number" && isNaN(value)))) {
            this.setError(id, "This field is required");
            return;
        }
        const validator = this.data.validators[id];
        this.setError(id, validator === undefined ? null : validator(value));
    };

    public resetData(): void {
        this.data = {required: [], fields: {}, validators: {}};
        this.setState({errors: {}});
    }

    private async onSubmit(): Promise<void> {
        const validated = this.validate();
        if (validated) {
            if (this.data.fields.freeToUse) {
                // Required if freeToUse is true
                this.data.fields.pricePerUnit = 0.000001;
            }

            const request = await this.props.createRequest(this.data);
            try {
                const res = await callAPI<Response>(request);
                this.props.onSubmitSucceeded?.(res, this.data);
            } catch (err) {
                const message = errorMessageOrDefault(err, "Failed to create " + this.props.title.toLocaleLowerCase());
                this.props.onSubmitError?.(message);
            }
        }
    }

    public render(): React.ReactNode {
        const context: DataType = {
            required: this.data.required,
            fields: this.data.fields,
            validators: this.data.validators,
            errors: this.state.errors,
            clearError: this.clearError,
            validateField: this.validateField,
        };

        return (
            <form
                noValidate
                onSubmit={e => {stopPropagationAndPreventDefault(e); this.onSubmit()}}
                style={{maxWidth: "800px", marginTop: "30px", marginLeft: "auto", marginRight: "auto"}}
            >
                <DataContext.Provider value={context}>
                    {this.props.children}
                </DataContext.Provider>
                <Button type="submit" my="12px" disabled={false}>{this.props.submitText ?? "Submit"}</Button>
            </form>
        );
    }

    public validate(): boolean {
        const errors: Record<string, string> = {};

        for (const field of this.data.required) {
            const value = this.data.fields[field];
            if (value == null || value === "" || (typeof value === "number" && isNaN(value))) {
                errors[field] = "This field is required";
            }
        }

        for (const [id, validator] of Object.entries(this.data.validators)) {
            if (errors[id] !== undefined) continue;
            const message = validator(this.data.fields[id]);
            if (message !== null) errors[id] = message;
        }

        this.setState({errors});

        const invalidFields = Object.keys(errors);
        if (invalidFields.length > 0) {
            window.requestAnimationFrame(() => document.getElementById(invalidFields[0])?.focus());
            const error = this.props.formatError
                ? this.props.formatError(invalidFields)
                : `Fields ${invalidFields.join(", ")} are invalid`;
            sendFailureNotification(error);
            return false;
        }

        return true;
    }

    public static Number(props: NumberField): React.ReactNode {
        const p = useEvaluatedProperties(React.useContext(DataContext), props);

        /* Why in the world is color not allowed? */
        const {color, ...remainingStyle} = props.styling;

        const isInt = !p.step?.includes(".");
        const step = p.step == null ? undefined : parseFloat(p.step);
        const validator = React.useMemo(
            () => props.validator ?? numberRange({
                min: p.min,
                max: p.max,
                step,
                integer: isInt,
            }),
            [props.validator, p.min, p.max, step, isInt],
        );
        const ctx = useResourceFormField({id: props.id, required: props.required as boolean, validator});

        React.useEffect(() => {
            if (p.defaultValue) {
                ctx.fields[props.id] = p.defaultValue;
            }
        }, [p.defaultValue]);

        const error = ctx.errors?.[props.id];
        const errorId = `${props.id}-error`;
        const {label, validator: _validator, styling, ...inputProps} = p as any;

        return <Label {...remainingStyle}>
            {p.label}
            <div style={{display: "flex"}}>
                {p.leftLabel ? <InputLabel leftLabel>{p.leftLabel}</InputLabel> : null}
                <Input
                    type="number"
                    onChange={e => {
                        const raw = e.target.value;
                        ctx.fields[props.id] = raw === "" ? undefined : (isInt ? parseInt(raw) : parseFloat(raw));
                        ctx.clearError?.(props.id);
                    }}
                    onBlur={() => ctx.validateField?.(props.id)}
                    leftLabel={!!p.leftLabel}
                    rightLabel={!!p.rightLabel}
                    error={error !== undefined}
                    errorId={errorId}
                    aria-describedby={error === undefined ? undefined : errorId}
                    {...inputProps}
                    defaultValue={p.defaultValue}
                />
                {p.rightLabel ? <InputLabel rightLabel>{p.rightLabel}</InputLabel> : null}
            </div>
            {error === undefined ? null : <FieldError id={errorId}>{error}</FieldError>}
        </Label>
    }

    public static Port(props: NumberField): React.ReactNode {
        const p = useEvaluatedProperties(React.useContext(DataContext), props);

        /* Why in the world is color not allowed? */
        const {color, ...remainingStyle} = props.styling;

        const validator = React.useMemo(() => props.validator ?? portValidator(), [props.validator]);
        const ctx = useResourceFormField({id: props.id, required: props.required as boolean, validator});

        React.useEffect(() => {
            if (p.defaultValue != null && p.defaultValue !== "") {
                ctx.fields[props.id] = Number(p.defaultValue);
            }
        }, [p.defaultValue]);

        const error = ctx.errors?.[props.id];
        const errorId = `${props.id}-error`;
        const {label, validator: _validator, styling, ...inputProps} = p as any;

        return <Label {...remainingStyle}>
            {p.label}
            <PortInput
                {...inputProps}
                min={p.min ?? 1}
                max={p.max ?? 65535}
                defaultValue={p.defaultValue ?? ""}
                error={error !== undefined}
                errorId={errorId}
                aria-describedby={error === undefined ? undefined : errorId}
                onChange={value => {
                    ctx.fields[props.id] = value ?? undefined;
                    ctx.clearError?.(props.id);
                }}
                onBlur={() => ctx.validateField?.(props.id)}
            />
            {error === undefined ? null : <FieldError id={errorId}>{error}</FieldError>}
        </Label>;
    }

    public static Select(props: SelectField): React.ReactNode {        const p = useEvaluatedProperties(React.useContext(DataContext), props);
        const ctx = useResourceFormField({
            id: props.id,
            required: props.required,
            validator: props.validator,
        });

        React.useEffect(() => {
            if (props.required) ctx.fields[props.id] = p.options[0].value;
        }, []);

        /* Why in the world is color not allowed? */
        const {color, ...remainingStyle} = props.styling;
        const error = ctx.errors?.[props.id];
        const errorId = `${props.id}-error`;
        const {label, validator: _validator, styling, options, ...inputProps} = p as any;

        return <Label {...remainingStyle}>
            {p.label}
            <Select
                {...inputProps}
                error={error !== undefined}
                errorId={errorId}
                aria-describedby={error === undefined ? undefined : errorId}
                onBlur={() => ctx.validateField?.(props.id)}
                onChange={e => {
                    ctx.fields[props.id] = e.target.value;
                    ctx.clearError?.(props.id);
                }}
            >
                {props.required ? null : <option></option>}
                {p.options.map(option => (
                    <option key={option.value} value={option.value}>{option.text}</option>
                ))}
            </Select>
            {error === undefined ? null : <FieldError id={errorId}>{error}</FieldError>}
        </Label>;
    }

    public static Checkbox(props: CheckboxField): React.ReactNode {
        const ctx = useResourceFormField({id: props.id, required: props.required, defaultChecked: props.defaultChecked});
        const p = useEvaluatedProperties(ctx, props);
        const {label, validator: _validator, styling, ...checkboxProps} = p as any;

        return <Label>
            <Checkbox onClick={() => ctx.fields[props.id] = !ctx.fields[props.id]} onChange={stopPropagation} {...checkboxProps} />
            {p.label}
        </Label>;
    }

    public static Text(props: ResourceField): React.ReactNode {
        const p = useEvaluatedProperties(React.useContext(DataContext), props);
        const ctx = useResourceFormField({
            id: props.id,
            required: props.required,
            validator: props.validator,
        });

        React.useEffect(() => {
            if (p.defaultValue) {
                ctx.fields[props.id] = p.defaultValue;
            }
        }, [p.defaultValue]);

        /* Why in the world is color not allowed? */
        const {color, ...remainingStyle} = props.styling;
        const error = ctx.errors?.[props.id];
        const errorId = `${props.id}-error`;
        const {label, validator: _validator, styling, ...inputProps} = p as any;

        return <Label {...remainingStyle}>
            {p.label}
            <div style={{display: "flex"}}>
                {p.leftLabel ? <InputLabel leftLabel>{p.leftLabel}</InputLabel> : null}
                <Input
                    type="text"
                    onChange={e => {
                        ctx.fields[props.id] = e.target.value;
                        ctx.clearError?.(props.id);
                    }}
                    onBlur={() => ctx.validateField?.(props.id)}
                    leftLabel={!!p.leftLabel}
                    rightLabel={!!p.rightLabel}
                    disabled={!!p.disabled}
                    error={error !== undefined}
                    errorId={errorId}
                    aria-describedby={error === undefined ? undefined : errorId}
                    {...inputProps}
                    defaultValue={p.defaultValue ?? ""}
                />
                {p.rightLabel ? <InputLabel rightLabel>{p.rightLabel}</InputLabel> : null}
            </div>
            {error === undefined ? null : <FieldError id={errorId}>{error}</FieldError>}
        </Label>
    }

    public static TextArea(props: TextAreaField): React.ReactNode {
        const p = useEvaluatedProperties(React.useContext(DataContext), props);
        const ctx = useResourceFormField({
            id: props.id,
            required: props.required,
            validator: props.validator,
        });

        /* Why in the world is color not allowed? */
        const {color, ...remainingStyle} = props.styling;
        const error = ctx.errors?.[props.id];
        const errorId = `${props.id}-error`;
        const {label, validator: _validator, styling, ...inputProps} = p as any;

        return <Label {...remainingStyle}>
            {p.label}
            <div>
                <TextArea
                    width="100%"
                    onChange={e => {
                        ctx.fields[props.id] = e.target.value;
                        ctx.clearError?.(props.id);
                    }}
                    onBlur={() => ctx.validateField?.(props.id)}
                    error={error !== undefined}
                    errorId={errorId}
                    aria-describedby={error === undefined ? undefined : errorId}
                    {...inputProps}
                />
            </div>
            {error === undefined ? null : <FieldError id={errorId}>{error}</FieldError>}
        </Label>
    }
}

function useResourceFormField({required, id, defaultChecked, validator}: {
    id: string;
    required?: boolean;
    defaultChecked?: boolean;
    validator?: Validator<any>;
}) {
    const ctx = React.useContext(DataContext);

    React.useEffect(() => {
        if (required) ctx.required.push(id);
        return () => {
            if (required) {
                ctx.required = ctx.required.filter(it => it !== id);
            }
        }
    }, []);

    React.useEffect(() => {
        if (validator) ctx.validators[id] = validator;
        return () => {
            delete ctx.validators[id];
        };
    }, [validator]);

    React.useEffect(() => {
        if (defaultChecked != null) ctx.fields[id] = defaultChecked;
        return () => {
            delete ctx.fields[id];
        };
    }, []);

    return ctx;
}
