import {Client} from "@/Authentication/HttpClientInstance";
import {setStatusLoading, usePage} from "@/Navigation/Redux";
import {usePromiseKeeper} from "@/PromiseKeeper";
import * as React from "react";
import {Button, Input, Label, MainContainer} from "@/ui-components";
import {defaultErrorHandler} from "@/UtilityFunctions";
import {UserCreationState} from ".";
import {useDispatch} from "react-redux";
import {SidebarTabId} from "@/ui-components/SidebarComponents";
import {sendFailureNotification, sendSuccessNotification} from "@/Notifications";
import {FieldError} from "@/ui-components/Field";
import {email as emailValidator, notBlank, required, username as usernameValidator} from "@/Validation/Validators";

const initialState: UserCreationState = {
    username: "",
    password: "",
    repeatedPassword: "",
    email: "",
    firstnames: "",
    lastname: "",
    usernameError: false,
    passwordError: false,
    emailError: false,
    firstnamesError: false,
    lastnameError: false
};

type Action<T, B> = {payload: B; type: T};
type UpdateUsername = Action<"UpdateUsername", {username: string}>;
type UpdatePassword = Action<"UpdatePassword", {password: string}>;
type UpdateRepeatedPassword = Action<"UpdateRepeatedPassword", {repeatedPassword: string}>;
type UpdateEmail = Action<"UpdateEmail", {email: string}>;
type UpdateFirstnames = Action<"UpdateFirstnames", {firstnames: string}>;
type UpdateLastname = Action<"UpdateLastname", {lastname: string}>;
type UpdateErrors = Action<"UpdateErrors", {
    usernameError: boolean; passwordError: boolean; emailError: boolean, firstnamesError: boolean, lastnameError: boolean
}>;
type Reset = Action<"Reset", {}>;
type UserCreationActionType = |
    UpdateUsername | UpdatePassword | UpdateRepeatedPassword | UpdateErrors | UpdateEmail | UpdateFirstnames | UpdateLastname | Reset;

const reducer = (state: UserCreationState, action: UserCreationActionType): UserCreationState => {
    switch (action.type) {
        case "UpdateUsername":
        case "UpdateRepeatedPassword":
        case "UpdateErrors":
        case "UpdateEmail":
        case "UpdatePassword":
        case "UpdateFirstnames":
        case "UpdateLastname":
            return {...state, ...action.payload};
        case "Reset":
            return initialState;
    }
};

function UserCreation(): React.ReactNode {
    const [state, dispatch] = React.useReducer(reducer, initialState, () => initialState);
    const reduxDispatch = useDispatch();
    const [submitted, setSubmitted] = React.useState(false);
    const [errors, setErrors] = React.useState<Record<string, string>>({});
    const promiseKeeper = usePromiseKeeper();

    usePage("User creation", SidebarTabId.ADMIN);

    if (!Client.userIsAdmin) return null;

    const {
        username,
        password,
        repeatedPassword,
        email,
        firstnames,
        lastname
    } = state;

    const fieldError = (name: string): string | undefined => errors[name];

    return (
        <MainContainer
            main={<>
                <h3 className="title">User creation</h3>
                <p>Admins can create new users on this page.</p>
                <form autoComplete="off" noValidate onSubmit={e => submit(e)}>
                    <Label mb="1em" htmlFor="create-user-username">
                        Username
                        <Input
                            id="create-user-username"
                            autoComplete="off"
                            value={username}
                            error={fieldError("username") !== undefined}
                            errorId="create-user-username-error"
                            aria-describedby={fieldError("username") !== undefined ? "create-user-username-error" : undefined}
                            onChange={e => update("username", e.target.value)}
                            placeholder="Username..."
                        />
                        {fieldError("username") === undefined ? null :
                            <FieldError id="create-user-username-error">{fieldError("username")}</FieldError>}
                    </Label>
                    <Label mb="1em" htmlFor="create-user-password">
                        Password
                        <Input
                            id="create-user-password"
                            value={password}
                            type="password"
                            error={fieldError("password") !== undefined}
                            errorId="create-user-password-error"
                            aria-describedby={fieldError("password") !== undefined ? "create-user-password-error" : undefined}
                            onChange={e => update("password", e.target.value)}
                            placeholder="Password..."
                        />
                    </Label>
                    <Label mb="1em" htmlFor="create-user-repeated-password">
                        Repeat password
                        <Input
                            id="create-user-repeated-password"
                            value={repeatedPassword}
                            type="password"
                            error={fieldError("password") !== undefined}
                            errorId="create-user-password-error"
                            aria-describedby={fieldError("password") !== undefined ? "create-user-password-error" : undefined}
                            onChange={e => update("repeatedPassword", e.target.value)}
                            placeholder="Repeat password..."
                        />
                        {fieldError("password") === undefined ? null :
                            <FieldError id="create-user-password-error">{fieldError("password")}</FieldError>}
                    </Label>
                    <Label mb="1em" htmlFor="create-user-email">
                        Email
                        <Input
                            id="create-user-email"
                            value={email}
                            type="email"
                            error={fieldError("email") !== undefined}
                            errorId="create-user-email-error"
                            aria-describedby={fieldError("email") !== undefined ? "create-user-email-error" : undefined}
                            onChange={e => update("email", e.target.value)}
                            placeholder="Email..."
                        />
                        {fieldError("email") === undefined ? null :
                            <FieldError id="create-user-email-error">{fieldError("email")}</FieldError>}
                    </Label>
                    <Label mb="1em" htmlFor="create-user-firstnames">
                        First names
                        <Input
                            id="create-user-firstnames"
                            value={firstnames}
                            type="text"
                            error={fieldError("firstnames") !== undefined}
                            errorId="create-user-firstnames-error"
                            aria-describedby={fieldError("firstnames") !== undefined ? "create-user-firstnames-error" : undefined}
                            onChange={e => update("firstnames", e.target.value)}
                            placeholder="First names..."
                        />
                        {fieldError("firstnames") === undefined ? null :
                            <FieldError id="create-user-firstnames-error">{fieldError("firstnames")}</FieldError>}
                    </Label>
                    <Label mb="1em" htmlFor="create-user-lastname">
                        Last name
                        <Input
                            id="create-user-lastname"
                            value={lastname}
                            type="text"
                            error={fieldError("lastname") !== undefined}
                            errorId="create-user-lastname-error"
                            aria-describedby={fieldError("lastname") !== undefined ? "create-user-lastname-error" : undefined}
                            onChange={e => update("lastname", e.target.value)}
                            placeholder="Last name..."
                        />
                        {fieldError("lastname") === undefined ? null :
                            <FieldError id="create-user-lastname-error">{fieldError("lastname")}</FieldError>}
                    </Label>
                    <Button
                        mt="8px"
                        type="submit"
                        color="successMain"
                        disabled={submitted}
                    >
                        Create user
                    </Button>
                </form>
            </>}
        />
    );

    function update(field: "username" | "password" | "repeatedPassword" | "email" | "firstnames" | "lastname", value: string): void {
        const actionType = field === "username" ? "UpdateUsername"
            : field === "password" ? "UpdatePassword"
                : field === "repeatedPassword" ? "UpdateRepeatedPassword"
                    : field === "email" ? "UpdateEmail"
                        : field === "firstnames" ? "UpdateFirstnames"
                            : "UpdateLastname";
        dispatch({type: actionType, payload: {[field]: value}} as UserCreationActionType);
        if (errors[field === "repeatedPassword" ? "password" : field] !== undefined) {
            setErrors(previous => {
                const next = {...previous};
                delete next[field === "repeatedPassword" ? "password" : field];
                return next;
            });
        }
    }

    async function submit(e: React.SyntheticEvent): Promise<void> {
        e.preventDefault();

        const nextErrors: Record<string, string> = {};
        const usernameMessage = required({message: "Username is required"})(username) ??
            notBlank({message: "Username is required"})(username) ??
            usernameValidator({message: "Usernames cannot contain spaces"})(username);
        if (usernameMessage !== null) nextErrors.username = usernameMessage;

        const passwordMessage = required({message: "Password is required"})(password) ??
            (password !== repeatedPassword ? "Passwords do not match" : null);
        if (passwordMessage !== null) nextErrors.password = passwordMessage;

        const emailMessage = required({message: "Email is required"})(email) ??
            emailValidator()(email);
        if (emailMessage !== null) nextErrors.email = emailMessage;

        const firstnamesMessage = required({message: "First names are required"})(firstnames) ??
            notBlank({message: "First names are required"})(firstnames);
        if (firstnamesMessage !== null) nextErrors.firstnames = firstnamesMessage;

        const lastnameMessage = required({message: "Last name is required"})(lastname) ??
            notBlank({message: "Last name is required"})(lastname);
        if (lastnameMessage !== null) nextErrors.lastname = lastnameMessage;

        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors);
            const first = ["username", "password", "email", "firstnames", "lastname"]
                .find(field => nextErrors[field] !== undefined)!;
            const id = first === "password" ? "create-user-password" : `create-user-${first}`;
            document.getElementById(id)?.focus();
            return;
        }

        setErrors({});
        try {
            reduxDispatch(setStatusLoading(true));
            setSubmitted(true);
            await promiseKeeper.makeCancelable(
                Client.post("/auth/users/register", [{username, password, email, firstnames, lastname}], "")
            ).promise;
            sendSuccessNotification(`User '${username}' successfully created`);
            dispatch({type: "Reset", payload: {}});
        } catch (err: any) {
            const status = defaultErrorHandler(err);
            if (status === 409) {
                setErrors({username: "A user with this username already exists"});
                sendFailureNotification("A user with this username already exists");
            }
        } finally {
            reduxDispatch(setStatusLoading(false));
            setSubmitted(false);
        }
    }
}


export default UserCreation;
