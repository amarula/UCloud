import * as React from "react";
import {CSSProperties} from "react";
import {TextH1, TextH2, TextH3, TextH4, TextH5, TextH6} from "./Text";

function typescaleStyle(role: string, fallbackWeight: string, style?: CSSProperties): CSSProperties {
    return {
        lineHeight: `var(--m3-typescale-${role}-line-height, inherit)`,
        fontWeight: `var(--m3-typescale-${role}-weight, ${fallbackWeight})`,
        letterSpacing: `var(--m3-typescale-${role}-tracking, inherit)`,
        ...style,
    };
}

export const h1 = ({children, style = {}, ...props}): React.ReactNode =>
    (<TextH1 fontSize={"var(--m3-typescale-headline-large-size, 32px)"} m={0} {...props}
        style={typescaleStyle("headline-large", "normal", style)}>{children}</TextH1>);
export const h2 = ({children, style = {}, ...props}): React.ReactNode =>
    (<TextH2 fontSize={"var(--m3-typescale-headline-medium-size, 25px)"} m={0} {...props}
        style={typescaleStyle("headline-medium", "normal", style)}>{children}</TextH2>);
export const h3 = ({children, style = {}, ...props}): React.ReactNode =>
    (<TextH3 fontSize={"var(--m3-typescale-title-large-size, 20px)"} m={0} {...props}
        style={typescaleStyle("title-large", "normal", style)}>{children}</TextH3>);
export const h4 = ({children, style = {}, ...props}): React.ReactNode =>
    (<TextH4 fontSize={"var(--m3-typescale-title-medium-size, 16px)"} m={0} {...props}
        style={typescaleStyle("title-medium", "normal", style)}>{children}</TextH4>);
export const h5 = ({children, style = {}, ...props}): React.ReactNode =>
    (<TextH5 fontSize={"var(--m3-typescale-title-small-size, 14px)"} m={0} {...props}
        style={typescaleStyle("title-small", "normal", style)}>{children}</TextH5>);
export const h6 = ({children, style = {}, ...props}): React.ReactNode =>
    (<TextH6 caps={true} fontSize={"var(--m3-typescale-label-medium-size, 12px)"} m={0} {...props}
        style={typescaleStyle("label-medium", "bold", style)}>{children}</TextH6>);

export default h3;
