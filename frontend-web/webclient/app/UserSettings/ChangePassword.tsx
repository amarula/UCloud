import {useCloudCommand} from "@/Authentication/DataHook";
import {Client} from "@/Authentication/HttpClientInstance";
import * as React from "react";
import {Input} from "@/ui-components";
import {FormField} from "@/ui-components/Field";
import {SettingsActions, SettingsSection} from "@/ui-components/SettingsComponents";
import {required} from "@/Validation/Validators";
import {useForm} from "@/Validation/useForm";

interface ChangePasswordValues {
    currentPassword: string;
    newPassword: string;
    repeatedPassword: string;
}

export const ChangePassword: React.FunctionComponent<{setLoading: (loading: boolean) => void}> = props => {
    const [commandLoading, invokeCommand] = useCloudCommand();

    const form = useForm<ChangePasswordValues>({
        initialValues: {currentPassword: "", newPassword: "", repeatedPassword: ""},
        rules: {
            currentPassword: [required()],
            newPassword: [required()],
            repeatedPassword: [required()],
        },
        formRule: values => values.newPassword !== "" && values.repeatedPassword !== values.newPassword
            ? {repeatedPassword: "The passwords do not match"}
            : null,
    });

    props.setLoading(commandLoading);

    const onSubmit = form.handleSubmit(async values => {
        if (commandLoading) return;

        const wasSuccessful = await invokeCommand({
            reloadId: Math.random(),
            method: "POST",
            path: "/auth/users/password",
            context: "",
            payload: {
                currentPassword: values.currentPassword,
                newPassword: values.newPassword,
            },
        }) !== null;

        if (!wasSuccessful) {
            form.setServerError("The current password is incorrect", "currentPassword");
            return;
        }

        form.reset();
    });

    if (Client.principalType !== "password") return null;

    return (
        <SettingsSection id="password" title="Change password">
            <form onSubmit={onSubmit} noValidate>
                <FormField
                    id="current-password"
                    label="Current password"
                    required
                    error={form.errors.currentPassword}
                >
                    <Input type="password" placeholder="Current password"
                        autoComplete="current-password" {...form.getFieldProps("currentPassword")} />
                </FormField>

                <FormField
                    id="new-password"
                    label="New password"
                    required
                    error={form.errors.newPassword}
                >
                    <Input type="password" placeholder="New password"
                        autoComplete="new-password" {...form.getFieldProps("newPassword")} />
                </FormField>

                <FormField
                    id="repeated-password"
                    label="Repeat new password"
                    required
                    error={form.errors.repeatedPassword}
                >
                    <Input type="password" placeholder="Repeat password"
                        autoComplete="new-password" {...form.getFieldProps("repeatedPassword")} />
                </FormField>

                <SettingsActions submitLabel="Change password" disabled={commandLoading} />
            </form>
        </SettingsSection>
    );
};
