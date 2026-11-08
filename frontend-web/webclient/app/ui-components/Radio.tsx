import * as React from "react";
import Icon from "./Icon";
import {injectStyle} from "@/Unstyled";

const Radio = (props: RadioWrapProps & {onChange: (e: React.ChangeEvent<HTMLInputElement>) => void}): React.ReactNode => {
    const {checked} = props;

    const radioIconName = checked ? "radioChecked" : "radioEmpty";

    return (
        <div className={RadioClass} data-checked={checked}>
            <input type="radio" {...props} />
            <Icon name={radioIconName} size={24} mr={".5em"} />
        </div>
    );
};

interface RadioWrapProps {
    checked: boolean;
    disabled?: boolean;
}

const RadioClass = injectStyle("radio", k => `
    ${k} {
        display: inline-block;
        color: var(--borderColor);
    }
    
    ${k}[data-checked="true"]:hover {
        color: var(--primaryMain);
    }
    
    ${k} input {
        appearance: none;
        opacity: 0;
        position: absolute;
        z-index: 0;
    }
    
    ${k} input:focus {
        box-shadow: none;
    }
    
    ${k} input:checked ~ svg {
        color: var(--primaryMain);
    }
    
    ${k} input:disabled ~ svg {
        color: var(--textDisabled);
    }
    
    ${k} svg {
        vertical-align: middle;
    }

    :where(html.m3) ${k} {
        color: var(--m3-on-surface-variant);
    }

    :where(html.m3) ${k}[data-checked="true"]:hover {
        color: var(--m3-primary);
    }

    :where(html.m3) ${k} input:checked ~ svg {
        color: var(--m3-primary);
    }

    :where(html.m3) ${k} input:disabled ~ svg {
        color: color-mix(in srgb, var(--m3-on-surface) 38%, transparent);
    }

    :where(html.m3) ${k} input:focus-visible ~ svg {
        outline: var(--m3-focus-ring);
        outline-offset: var(--m3-focus-ring-offset);
        border-radius: 50%;
    }
`);

export default Radio;
