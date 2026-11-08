import * as React from "react";
import {SpaceProps} from "styled-system";
import * as icons from "./icons";
import * as m3Icons from "./icons-m3";
import {resolveM3Icon} from "./icons-m3/mapping";
import {useM3Enabled} from "./m3";
import {HexColor, ThemeColor} from "./theme";
import {Cursor} from "./Types";
import {classConcat, injectStyle, unbox} from "@/Unstyled";
import {CSSProperties} from "react";
import {getCssPropertyValue} from "@/Utilities/StylingUtilities";
import Grid from "./Grid";

const IconBase = ({name, size, squared, color2, spin, hoverColor, noDefaultFill, ignoreColor2, ...props}: IconBaseProps): React.ReactNode => {
    const m3Enabled = useM3Enabled();

    // Passing the same color twice is common for icons that never used the second tone. Treat it as flat so those
    // icons can still switch to the Material Symbols variant.
    const color2IsRedundant = color2 !== undefined && props.color === color2;
    const m3Allowed = m3Enabled
        && !noDefaultFill
        && name !== "fork"
        && !name.startsWith("ft")
        && props.style?.fill !== "none"
        && (color2 === undefined || ignoreColor2 === true || color2IsRedundant);

    const M3Component = m3Allowed ? resolveM3Icon(name) : undefined;
    let Component: React.ComponentType<any> | undefined = M3Component ?? icons[name];
    if (!Component) {
        if (name === "bug") {
            Component = Bug;
        } else {
            return (<></>);
        }
    }

    return (
        <Component
            data-component={`icon-${name}`}
            data-icon-variant={M3Component ? "m3" : undefined}
            width={size}
            height={squared ? size : undefined}
            color2={M3Component ? undefined : color2 ? getCssPropertyValue(color2) : undefined}
            {...props}
        />
    );
};

export interface IconBaseProps extends SpaceProps, React.SVGAttributes<HTMLDivElement> {
    name: IconName | "bug";
    color?: ThemeColor | HexColor;
    color2?: ThemeColor | HexColor;
    rotation?: number;
    cursor?: Cursor;
    size?: string | number;
    squared?: boolean;
    spin?: boolean;
    spinSpeed?: string;
    hoverColor?: ThemeColor | HexColor;
    title?: string;
    className?: string;
    style?: CSSProperties;
    noDefaultFill?: boolean;
    ignoreColor2?: boolean;
}

export const IconClass = injectStyle("icon", k => `
    ${k} {
        --spinSpeed: 1s;
        flex: none;
        vertical-align: middle;
        transition: transform .2s ease-in-out; 
    }
    
    ${k}.with-hover:hover {
        color: var(--hoverColor, var(--color)) !important;
    }
    
    ${k}[data-spin="true"] {
        animation: icon-spin var(--spinSpeed) linear infinite;
    }
    
    @keyframes icon-spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
    }
`);

const Icon: React.FunctionComponent<IconBaseProps> = ({size = 18, squared = true, ...props}) => {
    const style: CSSProperties = {...props.style, ...unbox(props)};
    if (props.color) style["--color"] = `var(--${props.color})`;
    if (props.hoverColor) style["--hoverColor"] = `var(--${props.hoverColor})`;
    if (props.spinSpeed) style["--spinSpeed"] = props.spinSpeed;
    if (props.rotation) style.transform = `rotate(${props.rotation}deg)`;
    style.cursor = props.cursor ?? "inherit";
    if (props.name === "fork" || props.noDefaultFill) {
        style.fill = "none";
    }

    return <IconBase {...props} size={size} squared={squared} className={classConcat(IconClass, props.className, props.hoverColor ? "with-hover" : undefined)} data-spin={props.spin === true} style={style} />
};

Icon.displayName = "Icon";

// Use to see every available icon in debugging.
export const EveryIcon = (): React.ReactNode => {
    const m3Enabled = useM3Enabled();
    const iconNames: IconName[] = Object.keys(icons) as unknown as IconName[];
    return (
        <Grid gap={"16px"} gridTemplateColumns={"repeat(auto-fit, minmax(220px, 1fr)"}>
            {iconNames.map((it, i) =>
                (<span style={{fontSize: "12px"}} title={it} key={i}><Icon name={it} key={i} color="iconColor" color2={m3Enabled ? undefined : "iconColor2"} size={32} /> {it}</span>)
            )}
        </Grid>
    );
}

// Use to see every available Material Symbols icon in debugging.
export const EveryM3Icon = (): React.ReactNode => {
    const m3Enabled = useM3Enabled();
    if (!m3Enabled) return null;
    return (
        <Grid gap={"16px"} gridTemplateColumns={"repeat(auto-fit, minmax(220px, 1fr)"}>
            {Object.entries(m3Icons).map(([key, Component]) => {
                const IconComponent = Component as React.ComponentType<any>;
                return (
                    <span style={{fontSize: "12px"}} title={key} key={key}>
                        <IconComponent width={32} height={32} /> {key}
                    </span>
                );
            })}
        </Grid>
    );
}


// bug icon
const randomInt = (min: number, max: number): number => {
    return Math.floor(Math.random() * (max - min + 1)) + min;
};

function Bug({size, color2, spin, ...props}: Omit<IconBaseProps, "name">): React.ReactNode {
    const bugs: string[] = ["bug1", "bug2", "bug3", "bug4", "bug5", "bug6"];
    const [idx] = React.useState(randomInt(0, bugs.length - 1));

    const Component = icons[bugs[idx]];

    return (
        <Component width={size} height={size} color2={color2 ? `var(--${color2})` : undefined} {...props} />
    );
}

export type IconName = Exclude<keyof typeof icons, "bug1" | "bug2" | "bug3" | "bug4" | "bug5" | "bug6"> | "bug";

export default Icon;
