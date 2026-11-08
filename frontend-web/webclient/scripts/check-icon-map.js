import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const APP = path.join(ROOT, "app");
const M3_ROOT = path.join(APP, "ui-components/icons-m3");
const strict = process.argv.includes("--strict");

const mapping = JSON.parse(fs.readFileSync(path.join(M3_ROOT, "mapping.json"), "utf8"));
const symbols = JSON.parse(fs.readFileSync(path.join(M3_ROOT, "symbols.json"), "utf8"));
const m3Index = fs.readFileSync(path.join(M3_ROOT, "index.tsx"), "utf8");
const legacyIndex = fs.readFileSync(path.join(APP, "ui-components/icons/index.tsx"), "utf8");

const exportsOf = text => new Set([...text.matchAll(/export const ([A-Za-z0-9_$]+)/g)].map(m => m[1]));
const legacyNames = exportsOf(legacyIndex);
const m3Exports = exportsOf(m3Index);
const mapped = mapping.map;
const excluded = new Set(mapping.exclude ?? []);
const errors = [];
const warnings = [];
const notes = [];

for (const [legacy, stem] of Object.entries(mapped)) {
    if (!legacyNames.has(legacy)) errors.push(`mapping.json: "${legacy}" is not a legacy icon export`);
    if (excluded.has(legacy)) errors.push(`mapping.json: "${legacy}" is mapped and excluded`);
    if (!fs.existsSync(path.join(M3_ROOT, "svg", `${stem}.svg`))) {
        errors.push(`missing vendored svg for "${legacy}" -> ${stem}.svg`);
    }
    const component = symbols[stem];
    if (!component) {
        errors.push(`symbols.json: no component for stem "${stem}"`);
    } else if (!m3Exports.has(component)) {
        errors.push(`icons-m3/index.tsx: missing export "${component}"`);
    }
}

const mappedStems = new Set(Object.values(mapped));
const symbolComponents = new Set(Object.values(symbols));
for (const stem of Object.keys(symbols)) {
    if (!mappedStems.has(stem)) errors.push(`symbols.json: "${stem}" is not referenced by mapping.json`);
}
for (const name of m3Exports) {
    if (!symbolComponents.has(name)) errors.push(`icons-m3/index.tsx: unexpected export "${name}"`);
}

function walk(dir) {
    const result = [];
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
        const file = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            if (["icons", "icons-m3", "node_modules"].includes(entry.name)) continue;
            result.push(...walk(file));
        } else if (/\.(tsx?|jsx?)$/.test(entry.name)) {
            result.push(file);
        }
    }
    return result;
}

const staticRefs = new Map();
const literalRefs = new Map();
const add = (map, name, file) => {
    if (!map.has(name)) map.set(name, new Set());
    map.get(name).add(path.relative(ROOT, file));
};

for (const file of walk(APP)) {
    const text = fs.readFileSync(file, "utf8");
    for (const match of text.matchAll(/<Icon\b[^>]*?\bname\s*=\s*(?:"([^"]+)"|\{\s*"([^"]+)"\s*\})/gs)) {
        add(staticRefs, match[1] ?? match[2], file);
    }
    for (const match of text.matchAll(/\bicon\s*=\s*"([^"]+)"/g)) {
        add(staticRefs, match[1], file);
    }
    for (const match of text.matchAll(/"([A-Za-z0-9_$]+)"/g)) {
        if (legacyNames.has(match[1])) add(literalRefs, match[1], file);
    }
}

const mappedOrExcluded = name => mapped[name] !== undefined || excluded.has(name);
for (const [name, files] of staticRefs) {
    if (legacyNames.has(name) && !mappedOrExcluded(name)) {
        warnings.push(`unmapped static icon "${name}" in ${[...files].slice(0, 3).join(", ")}`);
    }
}
for (const [name, files] of literalRefs) {
    if (legacyNames.has(name) && !mappedOrExcluded(name) && !staticRefs.has(name)) {
        warnings.push(`unmapped icon literal "${name}" in ${[...files].slice(0, 3).join(", ")}`);
    }
}
for (const [name] of Object.entries(mapped)) {
    if (!staticRefs.has(name) && !literalRefs.has(name)) {
        notes.push(`mapped icon "${name}" has no static or literal reference`);
    }
}

for (const note of notes) console.log(`note: ${note}`);
for (const warning of warnings) console.warn(`warning: ${warning}`);
for (const error of errors) console.error(`error: ${error}`);

if (errors.length > 0 || (strict && warnings.length > 0)) {
    console.error(`icon map check failed (${errors.length} errors, ${warnings.length} warnings)`);
    process.exit(1);
}

console.log(`icon map ok (${Object.keys(mapped).length} mapped, ${warnings.length} warnings, ${notes.length} notes)`);
