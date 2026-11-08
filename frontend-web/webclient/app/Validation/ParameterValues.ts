import type {ApplicationParameter} from "@/Applications/AppStoreApi";
import type {compute} from "@/UCloud";
import type {ValidationContext, ValidationMessage} from "./Types";
import {hostname, numberRange, port} from "./Validators";

/**
 * Validation of job parameter values against the parameter declarations of an application.
 *
 * This is the single source of truth used for job creation, "open with", imports and the grant/Creator
 * previews. Values are the same shape which is sent to the backend (`AppParameterValue`), which means
 * the checks work for both user input and values read back from disk or another job.
 */

export const MISSING_PARAMETER_VALUE_MESSAGE = "A value is missing for this mandatory field";

export interface ParameterValidationResult {
    valid: boolean;
    errors: Record<string, string>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function nonEmptyString(value: unknown): value is string {
    return typeof value === "string" && value.trim() !== "";
}

function readDefaultValue(defaultValue: unknown): unknown {
    if (defaultValue != null && typeof defaultValue === "object" && "value" in defaultValue) {
        return (defaultValue as {value: unknown}).value;
    }
    return defaultValue;
}

function hasDefaultValue(parameter: ApplicationParameter): boolean {
    return parameter.defaultValue !== undefined && parameter.defaultValue !== null;
}

/**
 * Validates a single parameter value. Returns `null` when the value is acceptable.
 *
 * A missing value is only reported for mandatory parameters which do not declare a default. In
 * `import` mode missing values are always accepted, since the importer may rely on the defaults
 * declared by the application.
 */
export function validateParameterValue(
    parameter: ApplicationParameter,
    value: compute.AppParameterValue | undefined,
    options: ValidationContext = {},
): ValidationMessage {
    if (parameter.type === "readme") return null;

    if (value === undefined || value === null) {
        if (!parameter.optional && !hasDefaultValue(parameter) && options.mode !== "import") {
            return MISSING_PARAMETER_VALUE_MESSAGE;
        }
        return null;
    }

    switch (parameter.type) {
        case "text":
        case "textarea":
            if (value.type !== "text" && value.type !== "textarea") {
                return "A text value is required";
            }
            if (typeof value.value !== "string") return "A text value is required";
            if (value.value === "" && !parameter.optional) {
                return MISSING_PARAMETER_VALUE_MESSAGE;
            }
            return null;

        case "boolean":
            return value.type === "boolean" ? null : "A boolean value is required";

        case "integer":
            if (value.type !== "integer") return "A whole number is required";
            return numberRange({
                integer: true,
                min: parameter.min,
                max: parameter.max,
                step: parameter.step,
                unitName: parameter.unitName,
            })(value.value);

        case "floating_point":
            if (value.type !== "floating_point") return "A number is required";
            return numberRange({
                min: parameter.min,
                max: parameter.max,
                step: parameter.step,
                unitName: parameter.unitName,
            })(value.value);

        case "enumeration": {
            if (value.type !== "text" && value.type !== "textarea") return "Select a valid option";
            const matchesOption = parameter.options.some(option => option.value === value.value);
            const matchesDefault = readDefaultValue(parameter.defaultValue) === value.value;
            return matchesOption || matchesDefault ? null : "Select a valid option";
        }

        case "input_file":
        case "input_directory": {
            const message = parameter.type === "input_directory" ? "Select a folder" : "Select a file";
            return value.type === "file" && nonEmptyString(value.path) ? null : message;
        }

        case "peer":
            if (value.type !== "peer" || !nonEmptyString(value.jobId) || !nonEmptyString(value.hostname)) {
                return "Select a job and enter a hostname";
            }
            return hostname()(value.hostname);

        case "ingress":
            if (value.type !== "ingress" || !nonEmptyString(value.id)) return "Select a public link";
            return value.port === undefined ? null : port()(value.port);

        case "license_server":
            return value.type === "license_server" && nonEmptyString(value.id)
                ? null
                : "Select a license server";

        case "network_ip":
            return value.type === "network" && nonEmptyString(value.id)
                ? null
                : "Select a public IP";

        case "private_network":
            return value.type === "private_network" && nonEmptyString(value.id)
                ? null
                : "Select a private network";

        case "ucloud_network":
            return value.type === "ucloud_network" && nonEmptyString(value.id)
                ? null
                : "Select a network";

        case "workflow":
            return value.type === "workflow" && isRecord(value.specification)
                ? null
                : "Select a script";

        case "modules":
            if (value.type !== "modules" || !Array.isArray(value.modules)) return "Select valid modules";
            return value.modules.every(module => typeof module === "string")
                ? null
                : "Select valid modules";
    }
}

/** Validates every parameter of an application in declaration order. */
export function validateParameterValues(
    parameters: ApplicationParameter[],
    values: Record<string, compute.AppParameterValue | undefined>,
    options: ValidationContext = {},
): ParameterValidationResult {
    const errors: Record<string, string> = {};
    for (const parameter of parameters) {
        const message = validateParameterValue(parameter, values[parameter.name], options);
        if (message !== null) errors[parameter.name] = message;
    }
    return {valid: Object.keys(errors).length === 0, errors};
}
