/**
 * Props which belong to the UI components or to styled-system. They are consumed by the component
 * and must never be forwarded to the underlying DOM element.
 */
const NON_DOM_PROPS = new Set([
    // styled-system spacing, color, layout
    "m", "mt", "mr", "mb", "ml", "mx", "my",
    "p", "pt", "pr", "pb", "pl", "px", "py",
    "color", "bg", "background", "backgroundColor",
    "width", "height", "minWidth", "maxWidth", "minHeight", "maxHeight",
    "zIndex", "overflow", "overflowX", "overflowY",
    "alignItems", "justifyContent", "alignSelf", "flexGrow", "flexShrink", "flexBasis",
    "textAlign", "verticalAlign", "fontSize", "objectFit", "columnGap", "rowGap", "cursor",
    // styled-system borders
    "border", "borderTop", "borderRight", "borderBottom", "borderLeft", "borderRadius",
    "borderColor", "borderTopColor", "borderRightColor", "borderBottomColor", "borderLeftColor",
    "borderStyle", "borderTopStyle", "borderRightStyle", "borderBottomStyle", "borderLeftStyle",
    "borderWidth", "borderTopWidth", "borderRightWidth", "borderBottomWidth", "borderLeftWidth",
    "borderTopLeftRadius", "borderTopRightRadius", "borderBottomLeftRadius", "borderBottomRightRadius",
    // component-specific
    "leftLabel", "rightLabel", "noBorder", "error", "errorId", "hideInlineError",
    "overrideDisabledColor", "inputRef", "resize", "as", "slim", "selectRef",
    "style", "className", "children",
]);

/**
 * Extracts the props which should be forwarded to a native input/select/textarea. This keeps
 * native attributes and ARIA properties (including ones added in the future) working without
 * maintaining an allow-list.
 */
export function extractDomProps(props: object): Record<string, unknown> {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(props)) {
        if (NON_DOM_PROPS.has(key)) continue;
        result[key] = value;
    }
    return result;
}

export function joinIds(...ids: Array<string | undefined>): string | undefined {
    const result = ids.filter(it => it !== undefined && it !== "");
    return result.length === 0 ? undefined : result.join(" ");
}
