// Converts a Material Symbols file stem to the PascalCase suffix used by the generated component.
// open_in_new -> OpenInNew, star-fill -> StarFill, check_box-fill -> CheckBoxFill
export function toPascalCase(stem) {
    return stem.replace(/(^|[-_])([a-z0-9])/g, (_, __, c) => c.toUpperCase());
}
