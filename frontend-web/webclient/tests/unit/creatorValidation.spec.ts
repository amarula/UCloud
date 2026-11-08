import {expect, test} from "@playwright/test";
import {validateApplicationLocal} from "../../app/Applications/Creator/DraftOperations";
import type {A2Yaml, A2Parameter} from "../../app/Applications/Creator/Draft";

function application(parameters: Record<string, A2Parameter>, order: string[]): A2Yaml {
    return {
        name: "test-app",
        version: "1.0.0",
        software: {type: "Container", image: "example/image:latest", container: null},
        invocation: "",
        parameters,
        parametersOrder: order,
        title: null,
        description: null,
        license: null,
        documentation: null,
        features: null,
        modules: null,
        sbatch: {},
        environment: {},
        ucx: null,
        web: null,
        vnc: null,
        ssh: null,
        inference: null,
        extensions: [],
    } as A2Yaml;
}

function messages(app: A2Yaml): string[] {
    return validateApplicationLocal(app).errors.map(error => error.message);
}

test.describe("Creator local validation", () => {
    test("accepts a valid application", () => {
        const app = application({
            count: {name: "count", type: "Integer", title: "Count", description: "", optional: false, min: 1, max: 10, step: 2, defaultValue: 5},
        }, ["count"]);
        expect(validateApplicationLocal(app).errors).toEqual([]);
    });

    test("reports parameters missing from the order and vice versa", () => {
        const app = application({
            orphan: {name: "orphan", type: "Text", title: "Orphan", description: "", optional: true},
        }, ["missing"]);
        const result = messages(app);
        expect(result).toContain('Parameter "orphan" is missing from the parameter order.');
        expect(result).toContain('Parameter "missing" is missing from the parameters map.');
    });

    test("checks numeric declarations", () => {
        expect(messages(application({
            n: {name: "n", type: "Integer", title: "N", description: "", optional: false, min: 10, max: 1},
        }, ["n"]))).toContain("Minimum must not be greater than maximum.");

        expect(messages(application({
            n: {name: "n", type: "Integer", title: "N", description: "", optional: false, defaultValue: 1.5},
        }, ["n"]))).toContain("Default value must be an integer.");

        expect(messages(application({
            n: {name: "n", type: "Integer", title: "N", description: "", optional: false, min: 1, max: 10, step: 2, defaultValue: 6},
        }, ["n"]))).toContain("Default value is not aligned with the step.");

        expect(messages(application({
            n: {name: "n", type: "FloatingPoint", title: "N", description: "", optional: false, step: 0},
        }, ["n"]))).toContain("Step must be greater than zero.");
    });

    test("checks enumeration declarations", () => {
        expect(messages(application({
            e: {name: "e", type: "Enumeration", title: "E", description: "", optional: false, options: []},
        }, ["e"]))).toContain("Enumeration must have at least one option.");

        expect(messages(application({
            e: {
                name: "e", type: "Enumeration", title: "E", description: "", optional: false,
                options: [{title: "A", value: "a"}, {title: "A again", value: "a"}],
            },
        }, ["e"]))).toContain('Duplicate enumeration value: "a".');

        expect(messages(application({
            e: {
                name: "e", type: "Enumeration", title: "E", description: "", optional: false,
                options: [{title: "Empty", value: ""}],
            },
        }, ["e"]))).toContain("Enumeration options must have a non-empty value.");

        expect(messages(application({
            e: {
                name: "e", type: "Enumeration", title: "E", description: "", optional: false,
                defaultValue: "missing", options: [{title: "A", value: "a"}],
            },
        }, ["e"]))).toContain("Default value is not present in the option list.");
    });

    test("checks web and VNC ports", () => {
        const app = application({}, []);
        app.web = {enabled: true, port: 70000};
        app.vnc = {enabled: true, port: 0};
        const result = messages(app);
        expect(result).toContain("Web port must be between 1 and 65535.");
        expect(result).toContain("VNC port must be between 1 and 65535.");
    });
});
