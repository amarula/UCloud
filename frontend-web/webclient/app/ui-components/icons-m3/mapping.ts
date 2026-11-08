import * as React from "react";
import raw from "./mapping.json";
import symbols from "./symbols.json";
import * as m3Icons from "./index";

type M3IconModule = typeof m3Icons;
type M3IconName = keyof M3IconModule;

const stemByLegacy = (raw as {map: Record<string, string>;}).map;
const componentByStem = symbols as Record<string, M3IconName>;
const excluded = new Set((raw as {exclude: string[];}).exclude);

const cache = new Map<string, React.ComponentType<any> | undefined>();

// NOTE: Resolves a legacy icon name to a Material Symbols component. Unknown, excluded and unmapped names
// return undefined so that the caller can fall back to the legacy icon set.
export function resolveM3Icon(name: string): React.ComponentType<any> | undefined {
    if (cache.has(name)) return cache.get(name);

    let result: React.ComponentType<any> | undefined;
    if (!excluded.has(name)) {
        const stem = stemByLegacy[name];
        const componentName = stem ? componentByStem[stem] : undefined;
        if (componentName) result = m3Icons[componentName] as React.ComponentType<any>;
    }

    cache.set(name, result);
    return result;
}
