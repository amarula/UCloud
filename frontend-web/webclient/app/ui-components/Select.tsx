import * as React from "react";
import Flex from "./Flex";
import Icon, {IconClass} from "./Icon";
import {injectStyle, unbox} from "@/Unstyled";
import {BoxProps} from "@/ui-components/Types";

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
    error?: boolean;
    selectRef?: React.RefObject<HTMLSelectElement | null>;
    slim?: boolean;
}

const SelectClass = injectStyle("select", k => `
    ${k} {
        appearance: none;
        display: block;
        font-family: inherit;
        font-weight: 500;
        color: var(--textPrimary);
        background-color: var(--backgroundDefault);
        margin: 0;
        border-width: 0px;
        width: 100%;
        border-radius: 5px;
        height: 35px;
        box-shadow: inset 0 .0625em .125em rgba(10,10,10,.05);         
        border: 1px solid var(--borderColor);
        padding-left: 12px;
        padding-right: 32px;
        padding-top: 7px;
        padding-bottom: 7px;
    }

    ${k}[data-slim=true] {
        height: 35px;
        padding-top: 0;
        padding-bottom: 0;
    }
    
    ${k}:disabled:hover {
        border: 1px solid var(--borderColor);
    }
    
    ${k}:hover {
        border-color: var(--borderColorHover);
    }
    
    ${k}::placeholder {
        color: var(--textSecondary);
    }
    
    ${k}[data-error="true"], ${k}:invalid:not(:placeholder-shown) {
        border-color: var(--errorMain, #f00);
    }

    ${k}:focus {
        outline: 0;
        border-color: var(--primaryMain);
    }

    ${k}:disabled {
        background: var(--backgroundDisabled);
        color: var(--textDisabled);
        opacity: 1;
    }
    
    ${k} + .${IconClass} {
        pointer-events: none;
        margin-left: -25px;
    }

    :where(html.m3) ${k} {
        border-radius: var(--m3-shape-extra-small);
        border-color: var(--m3-on-surface-variant);
        background-color: var(--m3-surface);
        color: var(--m3-on-surface);
        box-shadow: none;
    }

    :where(html.m3) ${k}:hover {
        border-color: var(--m3-on-surface);
    }

    :where(html.m3) ${k}:focus {
        border-color: var(--m3-primary);
        box-shadow: 0 0 0 1px var(--m3-primary);
    }

    :where(html.m3) ${k}[data-error="true"],
    :where(html.m3) ${k}:invalid:not(:placeholder-shown) {
        border-color: var(--m3-error);
    }

    :where(html.m3) ${k}:disabled {
        background: var(--m3-surface-container);
        color: color-mix(in srgb, var(--m3-on-surface) 38%, transparent);
        border-color: var(--m3-outline-variant);
    }

    :where(html.m3) ${k} + .${IconClass} {
        color: var(--m3-on-surface-variant);
    }
`);

const Select: React.FunctionComponent<SelectProps & BoxProps> = props => {
    const {slim, error, selectRef, flexShrink, flexBasis, ...cleanProps} = props;

    const boxProps = {...props};
    if (props.width == null) {
        boxProps["width"] = "100%";
    }

    return <Flex alignItems="center" style={unbox(boxProps)}>
        <select className={SelectClass} {...cleanProps} ref={selectRef}
            data-slim={(slim === true).toString()} data-error={(error === true).toString()} />
        <Icon name="heroChevronDown" size="14px" />
    </Flex>;
};

export default Select;
