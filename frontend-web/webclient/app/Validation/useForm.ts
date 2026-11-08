import * as React from "react";
import type {FieldRules, FormRule, Validator, ValidationSummary} from "./Types";

/**
 * A small controlled-form hook.
 *
 * Validation runs when a field loses focus and when the form is submitted. Once a field has been
 * touched (or the form submitted), it is re-validated on change so that a corrected value clears its
 * message immediately. Rules are plain validators from `./Validators`, which makes them shareable
 * with the job parameter widgets and the UI primitives.
 *
 * Forms which keep their values in refs/DOM instead of React state can call `register` with a
 * `getValue` getter; `validateAll` will read the live value and `handleSubmit` will pass a snapshot
 * to the callback.
 */

type AnyValues = Record<string, any>;

export interface FieldRegistration {
    /** Element which receives focus when this field is the first invalid one. */
    ref?: React.RefObject<HTMLElement | null>;
    /** Id looked up when `ref` is not provided. */
    focusId?: string;
    /** Reads the current value of an uncontrolled control. */
    getValue?: () => unknown;
    /** Allows a composite control to expose a focusable element. */
    focus?: () => void;
}

export interface UseFormOptions<TValues> {
    initialValues: TValues;
    rules?: FieldRules<TValues>;
    /** Cross-field rules. Return an object to attach messages to fields, or a string for the form. */
    formRule?: FormRule<TValues>;
    /** Validate a field when it loses focus. Defaults to `true`. */
    validateOnBlur?: boolean;
    /** Re-validate touched fields on change. Defaults to `true`. */
    validateOnChange?: boolean;
}

export interface FormFieldProps<TElement extends HTMLElement = HTMLInputElement> {
    name: string;
    value: any;
    onChange: (event: React.ChangeEvent<TElement>) => void;
    onBlur: () => void;
    error?: string;
}

export interface FormController<TValues extends object> {
    values: TValues;
    errors: Partial<Record<keyof TValues, string>>;
    formError: string | null;
    touched: Partial<Record<keyof TValues, boolean>>;
    submitted: boolean;

    setValue<K extends keyof TValues>(name: K, value: TValues[K]): void;
    setValues(values: TValues): void;
    blur(name: keyof TValues): string | null;
    validateField(name: keyof TValues): string | null;
    validateAll(): ValidationSummary<TValues>;
    register(name: keyof TValues, registration: FieldRegistration): void;
    getFieldProps<TElement extends HTMLElement = HTMLInputElement>(name: keyof TValues): FormFieldProps<TElement>;
    setServerError(message: string | null, field?: keyof TValues): void;
    reset(values?: TValues): void;
    handleSubmit(onValid: (values: TValues) => void | Promise<void>): (event?: React.FormEvent) => Promise<boolean>;
}

function valueAt(values: object, name: PropertyKey): unknown {
    return (values as AnyValues)[name as string];
}

function validatorsFor<TValues extends object>(
    rules: FieldRules<TValues> | undefined,
    name: keyof TValues,
): ReadonlyArray<Validator<any>> {
    const rule = rules?.[name] as Validator<any> | ReadonlyArray<Validator<any>> | undefined;
    if (rule === undefined) return [];
    return typeof rule === "function" ? [rule] : rule;
}

function runValidators<TValues extends object>(
    rules: FieldRules<TValues> | undefined,
    name: keyof TValues,
    value: unknown,
): string | null {
    for (const validator of validatorsFor(rules, name)) {
        const message = validator(value);
        if (message !== null) return message;
    }
    return null;
}

export function useForm<TValues extends object>(options: UseFormOptions<TValues>): FormController<TValues> {
    const initialValuesRef = React.useRef(options.initialValues);
    const [values, setValuesState] = React.useState<TValues>(options.initialValues);
    const [errors, setErrors] = React.useState<Partial<Record<keyof TValues, string>>>({});
    const [formError, setFormError] = React.useState<string | null>(null);
    const [touched, setTouched] = React.useState<Partial<Record<keyof TValues, boolean>>>({});
    const [submitted, setSubmitted] = React.useState(false);

    const valuesRef = React.useRef(values);
    const errorsRef = React.useRef(errors);
    const touchedRef = React.useRef(touched);
    const submittedRef = React.useRef(submitted);
    valuesRef.current = values;
    errorsRef.current = errors;
    touchedRef.current = touched;
    submittedRef.current = submitted;

    const registrations = React.useRef(new Map<keyof TValues, FieldRegistration>());

    const rules = options.rules;
    const formRule = options.formRule;
    const validateOnBlur = options.validateOnBlur !== false;
    const validateOnChange = options.validateOnChange !== false;

    const readValue = React.useCallback((name: keyof TValues): unknown => {
        const registration = registrations.current.get(name);
        if (registration?.getValue) return registration.getValue();
        return valueAt(valuesRef.current, name);
    }, []);

    const readValues = React.useCallback((): TValues => {
        const snapshot = {...valuesRef.current} as AnyValues;
        for (const [name, registration] of registrations.current) {
            if (registration.getValue) snapshot[name as string] = registration.getValue();
        }
        return snapshot as TValues;
    }, []);

    const computeErrors = React.useCallback((snapshot: TValues): {
        errors: Partial<Record<keyof TValues, string>>;
        formError: string | null;
    } => {
        const nextErrors: AnyValues = {};
        if (rules) {
            for (const name of Object.keys(rules) as Array<keyof TValues>) {
                const message = runValidators(rules, name, valueAt(snapshot, name));
                if (message !== null) nextErrors[name as string] = message;
            }
        }

        let nextFormError: string | null = null;
        if (formRule) {
            const result = formRule(snapshot);
            if (typeof result === "string") {
                nextFormError = result;
            } else if (result !== null && typeof result === "object") {
                for (const [name, message] of Object.entries(result)) {
                    if (message) nextErrors[name] = message;
                }
            }
        }
        return {errors: nextErrors as Partial<Record<keyof TValues, string>>, formError: nextFormError};
    }, [rules, formRule]);

    const focusField = React.useCallback((name: keyof TValues): void => {
        const registration = registrations.current.get(name);
        window.requestAnimationFrame(() => {
            if (registration?.focus) {
                registration.focus();
                return;
            }
            const element = registration?.ref?.current
                ?? (registration?.focusId ? document.getElementById(registration.focusId) : null)
                ?? document.getElementById(String(name));
            element?.focus();
        });
    }, []);

    const setValue = React.useCallback(<K extends keyof TValues>(name: K, value: TValues[K]): void => {
        const nextValues = {...valuesRef.current, [name]: value} as TValues;
        valuesRef.current = nextValues;
        setValuesState(nextValues);

        if (submittedRef.current) {
            if (validateOnChange) {
                const result = computeErrors(readValues());
                errorsRef.current = result.errors;
                setErrors(result.errors);
                setFormError(result.formError);
            }
        } else if (validateOnChange && touchedRef.current[name]) {
            const message = runValidators(rules, name, value);
            const nextErrors = {...errorsRef.current} as AnyValues;
            if (message === null) delete nextErrors[name as string];
            else nextErrors[name as string] = message;
            errorsRef.current = nextErrors as Partial<Record<keyof TValues, string>>;
            setErrors(nextErrors as Partial<Record<keyof TValues, string>>);
        }
    }, [computeErrors, readValues, rules, validateOnChange]);

    const setValues = React.useCallback((nextValues: TValues): void => {
        valuesRef.current = nextValues;
        setValuesState(nextValues);
        if (submittedRef.current) {
            const result = computeErrors(nextValues);
            errorsRef.current = result.errors;
            setErrors(result.errors);
            setFormError(result.formError);
        }
    }, [computeErrors]);

    const blur = React.useCallback((name: keyof TValues): string | null => {
        const nextTouched = {...touchedRef.current, [name]: true};
        touchedRef.current = nextTouched;
        setTouched(nextTouched);

        if (!validateOnBlur) return errorsRef.current[name] ?? null;

        if (submittedRef.current) {
            const result = computeErrors(readValues());
            errorsRef.current = result.errors;
            setErrors(result.errors);
            setFormError(result.formError);
            return result.errors[name] ?? null;
        }

        const message = runValidators(rules, name, readValue(name));
        const nextErrors = {...errorsRef.current} as AnyValues;
        if (message === null) delete nextErrors[name as string];
        else nextErrors[name as string] = message;
        errorsRef.current = nextErrors as Partial<Record<keyof TValues, string>>;
        setErrors(nextErrors as Partial<Record<keyof TValues, string>>);
        return message;
    }, [computeErrors, readValue, readValues, rules, validateOnBlur]);

    const validateField = React.useCallback((name: keyof TValues): string | null => {
        const message = runValidators(rules, name, readValue(name));
        const nextErrors = {...errorsRef.current} as AnyValues;
        if (message === null) delete nextErrors[name as string];
        else nextErrors[name as string] = message;
        errorsRef.current = nextErrors as Partial<Record<keyof TValues, string>>;
        setErrors(nextErrors as Partial<Record<keyof TValues, string>>);
        return message;
    }, [readValue, rules]);

    const validateAll = React.useCallback((): ValidationSummary<TValues> => {
        const snapshot = readValues();
        const result = computeErrors(snapshot);

        submittedRef.current = true;
        setSubmitted(true);

        const nextTouched = {...touchedRef.current};
        for (const name of Object.keys(result.errors)) nextTouched[name as keyof TValues] = true;
        touchedRef.current = nextTouched;
        setTouched(nextTouched);

        errorsRef.current = result.errors;
        setErrors(result.errors);
        setFormError(result.formError);

        const firstInvalid = Object.keys(result.errors)[0] as keyof TValues | undefined ?? null;
        if (firstInvalid !== null) focusField(firstInvalid);

        return {
            valid: firstInvalid === null && result.formError === null,
            errors: result.errors,
            formError: result.formError,
            firstInvalid,
        };
    }, [computeErrors, focusField, readValues]);

    const register = React.useCallback((name: keyof TValues, registration: FieldRegistration): void => {
        registrations.current.set(name, registration);
    }, []);

    const getFieldProps = React.useCallback(<TElement extends HTMLElement = HTMLInputElement>(
        name: keyof TValues,
    ): FormFieldProps<TElement> => {
        return {
            name: String(name),
            value: values[name],
            onChange: event => {
                const target = event.currentTarget as unknown as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
                const value = target instanceof HTMLInputElement && target.type === "checkbox"
                    ? target.checked
                    : target.value;
                setValue(name, value as TValues[keyof TValues]);
            },
            onBlur: () => {
                blur(name);
            },
            error: errors[name],
        };
    }, [blur, errors, setValue, values]);

    const setServerError = React.useCallback((message: string | null, field?: keyof TValues): void => {
        if (field === undefined) {
            setFormError(message);
            return;
        }
        const nextErrors = {...errorsRef.current} as AnyValues;
        if (message === null) delete nextErrors[field as string];
        else nextErrors[field as string] = message;
        errorsRef.current = nextErrors as Partial<Record<keyof TValues, string>>;
        setErrors(nextErrors as Partial<Record<keyof TValues, string>>);
        const nextTouched = {...touchedRef.current, [field]: true};
        touchedRef.current = nextTouched;
        setTouched(nextTouched);
    }, []);

    const reset = React.useCallback((nextValues?: TValues): void => {
        const resolved = nextValues ?? initialValuesRef.current;
        valuesRef.current = resolved;
        setValuesState(resolved);
        errorsRef.current = {};
        setErrors({});
        setFormError(null);
        touchedRef.current = {};
        setTouched({});
        submittedRef.current = false;
        setSubmitted(false);
    }, []);

    const handleSubmit = React.useCallback((
        onValid: (values: TValues) => void | Promise<void>,
    ): ((event?: React.FormEvent) => Promise<boolean>) => {
        return async (event?: React.FormEvent) => {
            event?.preventDefault();
            const summary = validateAll();
            if (!summary.valid) return false;
            await onValid(readValues());
            return true;
        };
    }, [readValues, validateAll]);

    return {
        values,
        errors,
        formError,
        touched,
        submitted,
        setValue,
        setValues,
        blur,
        validateField,
        validateAll,
        register,
        getFieldProps,
        setServerError,
        reset,
        handleSubmit,
    };
}
