## Form validation

Form validation lives in [`app/Validation/`](https://github.com/SDU-eScience/UCloud/tree/master/frontend-web/webclient/app/Validation). It has no
runtime dependencies and is shared by React forms, the job parameter widgets and the unit tests:

- `Validators.ts` contains the rules (`required`, `email`, `numberRange`, `port`, `hostname`, `dateOrder`,
  ...). A rule returns `null` when the value is valid and a message otherwise. Except for `required`,
  rules accept empty values so they can be combined for optional fields.
- `useForm.ts` is the form hook. It validates on blur and on submit and re-validates touched fields on
  change. `validateAll()` reports per-field errors, sets `aria-invalid` through the field components,
  focuses the first invalid control and returns the first invalid field. Forms which keep values in refs
  can call `register(name, {getValue, ref, focusId})`.
- `ParameterValues.ts` validates `AppParameterValue`s against the `ApplicationParameter` declarations
  (ranges, steps, enumerations, hostnames and ports). Job creation, import, "open with" and the Creator
  preview all use it.

`Field`/`FormField`/`FieldError` from `ui-components/Field.tsx` render the label, description and inline
message. They wire `id`, `required`, `aria-invalid`, `aria-describedby` and `aria-errormessage` into the
control. `Input`, `TextArea`, `Select`, `Checkbox`, `Radio`, `Toggle` and `DatePicker` accept
`error?: boolean | string`; a string also renders an inline message. For composite controls use the
`render` prop of `Field`.

Typed inputs are available for common data types:

- `IpAddressInput` binds an IP address as a string. IPv4 inserts dots automatically while typing; IPv6
  accepts compressed notation (`::`) and IPv4-mapped tails and canonicalizes on blur. The parsed value is
  exposed through `onValueChange` (the `IpAddress` union with octets/hextets), and `ipv4()`/`ipv6()`
  validate the text.
- `PortInput` binds `number | null`, strips non-digits, rejects values above `max` and supports
  ArrowUp/ArrowDown stepping.

Both follow the same `value`/`onChange` contract as `Input`, so they work with `useForm`, `Field` and the
UCX renderers.

```typescript
const form = useForm({
    initialValues: {name: "", port: "443"},
    rules: {
        name: [required({message: "Enter a name"})],
        port: [required(), port()],
    },
});

<form onSubmit={form.handleSubmit(async values => save(values))} noValidate>
    <FormField id="name" label="Name" required error={form.errors.name}>
        <Input {...form.getFieldProps("name")} />
    </FormField>
</form>
```

Validate on the client for immediate feedback, but keep the backend authoritative and map known server
errors to fields with `setServerError(message, field)`.

