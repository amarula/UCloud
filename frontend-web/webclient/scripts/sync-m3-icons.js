import fs from "node:fs";
import path from "node:path";
import {createRequire} from "node:module";
import {toPascalCase} from "./m3-names.js";

const require = createRequire(import.meta.url);
const ROOT = process.cwd();
const PACKAGE = "@material-symbols/svg-400";
const ICON_ROOT = path.join(ROOT, "app/ui-components/icons-m3");
const SVG_DIR = path.join(ICON_ROOT, "svg");

function packageRoot() {
    try {
        return path.dirname(require.resolve(`${PACKAGE}/package.json`));
    } catch {
        const probe = require.resolve(`${PACKAGE}/outlined/delete.svg`);
        return path.resolve(path.dirname(probe), "..");
    }
}

const mapping = JSON.parse(fs.readFileSync(path.join(ICON_ROOT, "mapping.json"), "utf8"));
const stems = [...new Set(Object.values(mapping.map))].sort();
const source = packageRoot();

fs.mkdirSync(SVG_DIR, {recursive: true});
for (const file of fs.readdirSync(SVG_DIR)) {
    if (file.endsWith(".svg") && !stems.includes(file.slice(0, -4))) {
        fs.rmSync(path.join(SVG_DIR, file));
    }
}

const symbols = {};
for (const stem of stems) {
    if (!/^[a-z0-9][a-z0-9_-]*$/.test(stem)) {
        throw new Error(`Invalid Material Symbols stem: "${stem}"`);
    }

    const svgFile = path.join(source, "outlined", `${stem}.svg`);
    if (!fs.existsSync(svgFile)) {
        throw new Error(`Missing ${PACKAGE}/outlined/${stem}.svg - update mapping.json`);
    }

    const svg = fs.readFileSync(svgFile, "utf8");
    if (/fill="#[0-9a-fA-F]{3,8}"/.test(svg)) {
        throw new Error(`Hard-coded fill color in ${stem}.svg`);
    }

    fs.copyFileSync(svgFile, path.join(SVG_DIR, `${stem}.svg`));
    symbols[stem] = "m3" + toPascalCase(stem);
}

fs.writeFileSync(path.join(ICON_ROOT, "symbols.json"), JSON.stringify(symbols, null, 2) + "\n");
fs.copyFileSync(path.join(source, "LICENSE"), path.join(ICON_ROOT, "LICENSE"));
console.log(`Synced ${stems.length} icons from ${PACKAGE}`);
