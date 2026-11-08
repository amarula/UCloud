import * as React from "react";
import {
    BorderColorProps,
    BorderProps,
    BorderRadiusProps,
    BoxShadowProps,
    HeightProps,
    MinHeightProps,
    PaddingProps
} from "styled-system";

import {classConcat, injectStyle, unbox} from "@/Unstyled";
import {CSSProperties} from "react";
import {BoxProps} from "./Types";

export interface CardProps extends HeightProps,
    BoxProps,
    BorderColorProps,
    BoxShadowProps,
    BorderProps,
    BorderRadiusProps,
    PaddingProps,
    MinHeightProps {
    borderWidth?: number | string;
    children?: React.ReactNode;
    onClick?: (e: React.SyntheticEvent) => void;
    onContextMenu?: React.MouseEventHandler;
    className?: string;
    style?: CSSProperties;
    id?: string;
    tabIndex?: number;
    divRef?: React.RefObject<HTMLDivElement | null>;
}

export const CardClass = injectStyle("card", k => `
    ${k} {
        border-radius: 10px;
        box-shadow: var(--defaultShadow);
        background-color: var(--backgroundCard);
        border: var(--defaultCardBorder);
        color: var(--textPrimary);
        padding: 20px;
        box-sizing: border-box;
    }

    :where(html.m3) ${k} {
        border-radius: var(--m3-shape-medium);
        box-shadow: var(--m3-elevation-level1);
        background-color: var(--m3-surface-container-low);
        border: 1px solid var(--m3-outline-variant);
        color: var(--m3-on-surface);
    }
`);

export const Card: React.FunctionComponent<CardProps> = props => {
    return <div
        style={{...unbox(props), ...(props.style ?? {})}}
        className={classConcat(CardClass, props.className)}
        id={props.id}
        tabIndex={props.tabIndex}
        ref={props.divRef}
        onClick={props.onClick}
        onContextMenu={props.onContextMenu}
        children={props.children}
    />;
};

Card.displayName = "Card";
export default Card;
