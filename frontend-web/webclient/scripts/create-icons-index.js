import fs from "fs";
import path from "path";

const args = process.argv.slice(2);
const getArg = (name, fallback) => {
    const withEquals = args.find(it => it.startsWith(name + "="));
    if (withEquals !== undefined) return withEquals.slice(name.length + 1);

    const i = args.indexOf(name);
    return i === -1 ? fallback : args[i + 1];
};

const __dirname = path.resolve(path.dirname(""));
console.log(__dirname);

const dirname = path.resolve(__dirname, getArg("--dir", "./app/ui-components/icons/components"));
const filename = path.resolve(__dirname, getArg("--out", "./app/ui-components/icons/index.tsx"));
const prefix = getArg("--prefix", "");

const fileNames = fs
    .readdirSync(dirname)
    .filter(f => /\.tsx$/.test(f) && f !== "index.tsx");

fs.writeFileSync(filename, "import * as React from \"react\";\n");

const seen = new Set();
for (const f of fileNames) {
    const content = fs.readFileSync(path.join(dirname, f), "utf8");
    const text = content
        .split("\n")
        .filter(it => it.indexOf("import ") === -1 && it.indexOf("export ") === -1)
        .map(line => {
            const newLine = line
                .replace("SVGProps<SVGSVGElement>", "any")
                .replace("default Svg", "default ")
                .replace("\"#53657d\"", "\"currentcolor\"")
                .replace("\"#001833\"", "\"currentcolor\"")
                .replace("\"#8393a7\"", "props.color2 ? props.color2 : \"currentcolor\"");

            if (newLine.indexOf("const") !== -1) {
                const words = newLine.split(" ");
                const sourceName = words[1].replace("Svg", "");
                const exportName = prefix
                    ? prefix + sourceName
                    : sourceName[0].toLowerCase() + sourceName.substring(1);

                if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(exportName)) {
                    throw new Error(`Invalid icon export "${exportName}" from ${f}`);
                }
                if (seen.has(exportName)) {
                    throw new Error(`Duplicate icon export "${exportName}" from ${f}`);
                }
                seen.add(exportName);

                words[1] = exportName;
                return "export " + words.join(" ");
            }

            return newLine;
        })
        .join("\n");

    fs.appendFileSync(filename, text);
}

for (const f of fileNames) {
    fs.rmSync(path.join(dirname, f), {force: true});
}
