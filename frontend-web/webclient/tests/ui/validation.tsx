/**
 * Standalone harness for the validation primitives and `useForm`.
 *
 * It is served by Vite (see `vite.validation.config.ts`) and driven by Playwright. The harness does
 * not contact the backend, which keeps the UI tests independent from the launcher environment.
 */
import * as React from "react";
import {createRoot} from "react-dom/client";
import {FormField} from "@/ui-components/Field";
import Input from "@/ui-components/Input";
import Select from "@/ui-components/Select";
import Checkbox from "@/ui-components/Checkbox";
import {IpAddressInput} from "@/ui-components/IpAddressInput";
import {PortInput} from "@/ui-components/PortInput";
import {email, ipv4, ipv6, minLength, numberRange, port as portValidator, required} from "@/Validation/Validators";
import {useForm} from "@/Validation/useForm";

interface Values {
    email: string;
    ip: string;
    ip6: string;
    port: number | null;
    name: string;
    count: string;
    role: string;
    accept: boolean;
    password: string;
    confirmation: string;
}

function ValidationHarness(): React.ReactElement {
    const [submitted, setSubmitted] = React.useState(0);
    const [wrapperClicks, setWrapperClicks] = React.useState(0);
    const [changeClicks, setChangeClicks] = React.useState(0);
    const [sameHandlerClicks, setSameHandlerClicks] = React.useState(0);
    const [changeOnly, setChangeOnly] = React.useState(false);
    const sameHandler = () => setSameHandlerClicks(count => count + 1);

    const form = useForm<Values>({
        initialValues: {
            email: "",
            ip: "",
            ip6: "",
            port: null,
            name: "",
            count: "",
            role: "",
            accept: false,
            password: "",
            confirmation: "",
        },
        rules: {
            email: [required(), email()],
            ip: [required(), ipv4()],
            ip6: [ipv6()],
            port: [required(), portValidator()],
            name: [required(), minLength(3)],
            count: [required(), numberRange({min: 1, max: 10, step: 2, integer: true, separator: "."})],
            role: [required({message: "Select a role"})],
            accept: [value => value === true ? null : "You must accept the terms"],
            password: [required(), minLength(4)],
            confirmation: [required()],
        },
        formRule: values => values.confirmation !== "" && values.confirmation !== values.password
            ? {confirmation: "Passwords do not match"}
            : null,
    });

    // Registering focus targets lets validateAll() move focus to the first invalid field.
    const emailRef = React.useRef<HTMLInputElement>(null);
    const ipRef = React.useRef<HTMLInputElement>(null);
    const portRef = React.useRef<HTMLInputElement>(null);
    const nameRef = React.useRef<HTMLInputElement>(null);
    form.register("email", {ref: emailRef});
    form.register("ip", {ref: ipRef});
    form.register("port", {ref: portRef});
    form.register("name", {ref: nameRef});

    const emailProps = form.getFieldProps("email");
    const nameProps = form.getFieldProps("name");
    const countProps = form.getFieldProps("count");
    const roleProps = form.getFieldProps<HTMLSelectElement>("role");
    const passwordProps = form.getFieldProps("password");
    const confirmationProps = form.getFieldProps("confirmation");

    return <div style={{maxWidth: 480, padding: 16, fontFamily: "sans-serif"}}>
        <h1>Validation harness</h1>
        <form
            noValidate
            onSubmit={form.handleSubmit(() => setSubmitted(count => count + 1))}
            data-testid="validation-form"
        >
            <FormField
                id="email-field"
                label="Email"
                description="We never share your email"
                required
                error={form.errors.email}
            >
                <Input type="email" inputRef={emailRef} autoComplete="email" {...emailProps} />
            </FormField>

            <FormField id="ip-field" label="IP address" required error={form.errors.ip}>
                <IpAddressInput
                    inputRef={ipRef}
                    value={form.values.ip}
                    onChange={ip => form.setValue("ip", ip)}
                    onBlur={() => form.blur("ip")}
                />
            </FormField>

            <FormField id="port-field" label="Port" required error={form.errors.port}>
                <PortInput
                    inputRef={portRef}
                    value={form.values.port}
                    onChange={port => form.setValue("port", port)}
                    onBlur={() => form.blur("port")}
                />
            </FormField>

            <FormField id="ip6-field" label="IPv6 address" error={form.errors.ip6}>
                <IpAddressInput
                    family="ipv6"
                    value={form.values.ip6}
                    onChange={ip6 => form.setValue("ip6", ip6)}
                    onBlur={() => form.blur("ip6")}
                />
            </FormField>

            <FormField id="name-field" label="Name" required error={form.errors.name}>
                <Input inputRef={nameRef} {...nameProps} />
            </FormField>

            <FormField id="count-field" label="Count" required error={form.errors.count}>
                <Input type="number" {...countProps} />
            </FormField>

            <FormField id="role-field" label="Role" required error={form.errors.role}>
                <Select {...roleProps}>
                    <option value="">None selected</option>
                    <option value="admin">Administrator</option>
                    <option value="user">User</option>
                </Select>
            </FormField>

            <FormField id="accept-field" label="Accept terms" error={form.errors.accept}>
                <Checkbox
                    checked={form.values.accept}
                    onChange={event => form.setValue("accept", event.target.checked)}
                    onBlur={() => form.blur("accept")}
                />
            </FormField>

            <FormField id="password-field" label="Password" required error={form.errors.password}>
                <Input type="password" {...passwordProps} />
            </FormField>

            <FormField id="confirmation-field" label="Confirm password" required error={form.errors.confirmation}>
                <Input type="password" {...confirmationProps} />
            </FormField>

            <div style={{display: "flex", gap: 8, marginTop: 16}}>
                <button type="submit" data-testid="submit">Submit</button>
                <button type="button" data-testid="reset" onClick={() => form.reset()}>Reset</button>
                <button
                    type="button"
                    data-testid="server-error"
                    onClick={() => form.setServerError("This email is already registered", "email")}
                >
                    Server error
                </button>
            </div>
        </form>

        <p>Submitted: <output data-testid="submitted-count">{submitted}</output></p>
        <p>Typed: <output data-testid="typed-values">{JSON.stringify({ip: form.values.ip, ip6: form.values.ip6, port: form.values.port})}</output></p>
        {form.formError === null ? null : <p role="alert" data-testid="form-error">{form.formError}</p>}

        <div style={{marginTop: 16}}>
            <label htmlFor="disabled-checkbox">Disabled checkbox</label>
            <Checkbox
                id="disabled-checkbox"
                disabled
                checked={false}
                onChange={() => undefined}
            />
        </div>

        <div style={{marginTop: 16}}>
            <label htmlFor="wrapper-checkbox">Wrapper-click checkbox</label>
            <Checkbox
                id="wrapper-checkbox"
                checked={false}
                handleWrapperClick={() => setWrapperClicks(count => count + 1)}
                onChange={() => setChangeClicks(count => count + 1)}
            />
            <output data-testid="wrapper-clicks">{wrapperClicks}</output>
            <output data-testid="change-clicks">{changeClicks}</output>
        </div>

        <div style={{marginTop: 16}}>
            <label htmlFor="same-handler-checkbox">Same-handler checkbox</label>
            <Checkbox
                id="same-handler-checkbox"
                checked={false}
                handleWrapperClick={sameHandler}
                onChange={sameHandler}
            />
            <output data-testid="same-handler-clicks">{sameHandlerClicks}</output>
        </div>

        <div style={{marginTop: 16}}>
            <label htmlFor="change-only-checkbox">Change-only checkbox</label>
            <Checkbox
                id="change-only-checkbox"
                checked={changeOnly}
                onChange={event => setChangeOnly(event.target.checked)}
            />
            <output data-testid="change-only-value">{String(changeOnly)}</output>
        </div>
    </div>;
}

createRoot(document.getElementById("root")!).render(<ValidationHarness />);
