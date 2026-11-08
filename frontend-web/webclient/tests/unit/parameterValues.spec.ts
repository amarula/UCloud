import {expect, test} from "@playwright/test";
import {
    MISSING_PARAMETER_VALUE_MESSAGE,
    validateParameterValue,
    validateParameterValues,
} from "../../app/Validation/ParameterValues";
import type {ApplicationParameter} from "../../app/Applications/AppStoreApi";
import type {compute} from "../../app/UCloud";

function parameter<T extends ApplicationParameter>(value: T): ApplicationParameter {
    return value;
}

const text = parameter({
    name: "name",
    title: "Name",
    description: "",
    type: "text",
    optional: false,
});

test.describe("validateParameterValue", () => {
    test("reports missing mandatory values", () => {
        expect(validateParameterValue(text, undefined)).toBe(MISSING_PARAMETER_VALUE_MESSAGE);
    });

    test("optional parameters and defaults may be missing", () => {
        expect(validateParameterValue({...text, optional: true}, undefined)).toBeNull();
        expect(validateParameterValue({...text, defaultValue: "hello"}, undefined)).toBeNull();
        expect(validateParameterValue(text, undefined, {mode: "import"})).toBeNull();
    });

    test("checks value types", () => {
        expect(validateParameterValue(text, {type: "text", value: "hello"})).toBeNull();
        expect(validateParameterValue(text, {type: "boolean", value: true})).not.toBeNull();
        expect(validateParameterValue(text, {type: "text", value: ""})).toBe(MISSING_PARAMETER_VALUE_MESSAGE);
        expect(validateParameterValue({...text, optional: true}, {type: "text", value: ""})).toBeNull();

        const textarea = parameter({...text, type: "textarea"}) as ApplicationParameter;
        expect(validateParameterValue(textarea, {type: "textarea", value: "line"})).toBeNull();
        expect(validateParameterValue(textarea, {type: "text", value: "line"})).toBeNull();
    });

    test("enforces integer ranges and steps", () => {
        const integer = parameter({
            name: "count",
            title: "Count",
            description: "",
            type: "integer",
            optional: false,
            min: 1,
            max: 10,
            step: 2,
        });
        expect(validateParameterValue(integer, {type: "integer", value: 5})).toBeNull();
        expect(validateParameterValue(integer, {type: "integer", value: 6})).toContain("multiple");
        expect(validateParameterValue(integer, {type: "integer", value: 0})).toContain("at least");
        expect(validateParameterValue(integer, {type: "integer", value: 11})).toContain("at most");
        expect(validateParameterValue(integer, {type: "text", value: "5"})).toBe("A whole number is required");
    });

    test("enforces floating point ranges", () => {
        const float = parameter({
            name: "ratio",
            title: "Ratio",
            description: "",
            type: "floating_point",
            optional: false,
            min: 0,
            max: 1,
            step: 0.1,
        });
        expect(validateParameterValue(float, {type: "floating_point", value: 0.3})).toBeNull();
        expect(validateParameterValue(float, {type: "floating_point", value: 1.2})).toContain("at most");
        expect(validateParameterValue(float, {type: "floating_point", value: 0.35})).toContain("multiple");
    });

    test("enumeration values must be declared options", () => {
        const enumeration = parameter({
            name: "mode",
            title: "Mode",
            description: "",
            type: "enumeration",
            optional: false,
            options: [{name: "Fast", value: "fast"}, {name: "Slow", value: "slow"}],
        });
        expect(validateParameterValue(enumeration, {type: "text", value: "fast"})).toBeNull();
        expect(validateParameterValue(enumeration, {type: "text", value: "other"})).toBe("Select a valid option");

        const withDefault = parameter({...enumeration, defaultValue: "legacy"});
        expect(validateParameterValue(withDefault, {type: "text", value: "legacy"})).toBeNull();
    });

    test("file parameters require a path", () => {
        const file = parameter({
            name: "input",
            title: "Input",
            description: "",
            type: "input_file",
            optional: false,
        });
        expect(validateParameterValue(file, {type: "file", path: "/123/file.txt", readOnly: false})).toBeNull();
        expect(validateParameterValue(file, {type: "file", path: "", readOnly: false})).toBe("Select a file");
        expect(validateParameterValue(file, {type: "text", value: "/x"})).not.toBeNull();
    });

    test("peer parameters validate the hostname", () => {
        const peer = parameter({
            name: "peer",
            title: "Peer",
            description: "",
            type: "peer",
            optional: false,
        });
        expect(validateParameterValue(peer, {type: "peer", hostname: "spark-cluster", jobId: "1"})).toBeNull();
        expect(validateParameterValue(peer, {type: "peer", hostname: "Spark", jobId: "1"})).not.toBeNull();
        expect(validateParameterValue(peer, {type: "peer", hostname: "node", jobId: ""})).not.toBeNull();
    });

    test("ingress parameters validate the port", () => {
        const ingress = parameter({
            name: "link",
            title: "Link",
            description: "",
            type: "ingress",
            optional: false,
        });
        expect(validateParameterValue(ingress, {type: "ingress", id: "1"})).toBeNull();
        expect(validateParameterValue(ingress, {type: "ingress", id: "1", port: 443})).toBeNull();
        expect(validateParameterValue(ingress, {type: "ingress", id: "1", port: 0})).not.toBeNull();
        expect(validateParameterValue(ingress, {type: "ingress", id: ""})).toBe("Select a public link");
    });

    test("resource references require an id", () => {
        const network = parameter({
            name: "ip",
            title: "IP",
            description: "",
            type: "network_ip",
            optional: false,
        });
        expect(validateParameterValue(network, {type: "network", id: "1"})).toBeNull();
        expect(validateParameterValue(network, {type: "network", id: ""})).not.toBeNull();

        const privateNetwork = parameter({
            name: "net",
            title: "Network",
            description: "",
            type: "private_network",
            optional: false,
        });
        expect(validateParameterValue(privateNetwork, {type: "private_network", id: "1"})).toBeNull();
        expect(validateParameterValue(privateNetwork, {type: "private_network", id: ""})).not.toBeNull();
    });

    test("readme parameters are not validated", () => {
        const readme = parameter({
            name: "readme",
            title: "Readme",
            description: "",
            type: "readme",
            optional: false,
        });
        expect(validateParameterValue(readme, undefined)).toBeNull();
    });
});

test.describe("validateParameterValues", () => {
    test("collects errors and skips valid parameters", () => {
        const integer = parameter({
            name: "count",
            title: "Count",
            description: "",
            type: "integer",
            optional: false,
            min: 1,
        });
        const values: Record<string, compute.AppParameterValue | undefined> = {
            name: {type: "text", value: "hello"},
            count: {type: "integer", value: 0},
        };
        const result = validateParameterValues([text, integer], values);
        expect(result.valid).toBe(false);
        expect(result.errors).toEqual({count: "Must be at least 1"});
    });

    test("import mode accepts values which are not present", () => {
        expect(validateParameterValues([text], {}, {mode: "import"})).toEqual({valid: true, errors: {}});
        expect(validateParameterValues([text], {})).toEqual({
            valid: false,
            errors: {name: MISSING_PARAMETER_VALUE_MESSAGE},
        });
    });
});
