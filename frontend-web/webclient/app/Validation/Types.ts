/**
 * Shared types for the frontend validation layer.
 *
 * Validators are plain functions with no dependency on React or the DOM. They return `null` when
 * the value is valid and a user-facing message otherwise. This keeps them reusable by controlled
 * forms, the job parameter widgets (which are DOM driven) and by unit tests.
 */

/** A user-facing validation message. `null` means the value is valid. */
export type ValidationMessage = string | null;

/**
 * Validates a single value, returning the first problem found.
 *
 * All validators except {@link required} treat `undefined`, `null` and the empty string as "no
 * value" and accept them. Combine with `required()` to make a field mandatory.
 */
export type Validator<TValue = string> = (value: TValue) => ValidationMessage;

/**
 * A rule which requires access to the entire form. Returning a string reports an error for the
 * form itself; returning an object reports errors for individual fields.
 */
export type FormRule<TValues> = (
    values: TValues
) => ValidationMessage | Partial<Record<keyof TValues, ValidationMessage>>;

/** Per-field validation rules accepted by the `useForm` hook. */
export type FieldRules<TValues> = {
    [K in keyof TValues]?: Validator<TValues[K]> | ReadonlyArray<Validator<TValues[K]>>;
};

/** The result of validating every field of a form. */
export interface ValidationSummary<TValues> {
    valid: boolean;
    errors: Partial<Record<keyof TValues, string>>;
    formError: string | null;
    firstInvalid: keyof TValues | null;
}

/** Controls how values are validated in flows which are not plain user input. */
export interface ValidationContext {
    /**
     * `import` ignores missing values (the defaults declared by the application are used instead).
     * `preview` performs the same checks as user input but never reports missing values for
     * optional parameters.
     */
    mode?: "input" | "import" | "preview";
}
