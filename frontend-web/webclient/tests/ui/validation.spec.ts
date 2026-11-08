import {expect, test} from "@playwright/test";

const HARNESS = "/tests/ui/validation.html";

test.beforeEach(async ({page}) => {
    await page.goto(HARNESS);
    await expect(page.getByTestId("validation-form")).toBeVisible();
});

test("invalid submit shows messages, does not submit and focuses the first invalid field", async ({page}) => {
    await page.getByTestId("submit").click();

    await expect(page.getByTestId("submitted-count")).toHaveText("0");

    const email = page.getByLabel("Email");
    await expect(email).toHaveAttribute("aria-invalid", "true");
    await expect(email).toHaveAttribute("aria-describedby", "email-field-description email-field-error");
    await expect(page.locator("#email-field-error")).toHaveAttribute("role", "alert");
    await expect(page.locator("#email-field-error")).toHaveText("This field is required");
    await expect(page.locator("#ip-field-error")).toHaveText("This field is required");
    await expect(page.locator("#port-field-error")).toHaveText("This field is required");
    await expect(page.locator("#name-field-error")).toHaveText("This field is required");
    await expect(page.locator("#role-field-error")).toHaveText("Select a role");
    await expect(page.locator("#accept-field-error")).toHaveText("You must accept the terms");
    await expect(email).toBeFocused();
});

test("validates on blur and clears the message while typing", async ({page}) => {
    const email = page.getByLabel("Email");
    await email.fill("not-an-email");
    await email.blur();

    await expect(page.locator("#email-field-error")).toHaveText("Enter a valid email address");

    // The field is touched now: every change is validated and a correct value clears the error.
    await email.fill("user@example.com");
    await expect(page.locator("#email-field-error")).toHaveCount(0);
    await expect(email).not.toHaveAttribute("aria-invalid", "true");
});

test("valid values submit exactly once", async ({page}) => {
    await page.getByLabel("Email").fill("user@example.com");
    await page.locator("#ip-field").fill("192.168.1.1");
    await page.locator("#port-field").fill("443");
    await page.getByLabel("Name").fill("Alice");
    await page.getByLabel("Count").fill("5");
    await page.getByLabel("Role").selectOption("admin");
    await page.getByLabel("Accept terms").check();
    await page.locator("#password-field").fill("secret");
    await page.locator("#confirmation-field").fill("secret");

    await page.getByTestId("submit").click();

    await expect(page.getByTestId("submitted-count")).toHaveText("1");
    await expect(page.locator("[data-field-error]")).toHaveCount(0);
});

test("enforces numeric ranges and steps", async ({page}) => {
    await page.getByTestId("submit").click();

    const count = page.getByLabel("Count");
    await count.fill("6");
    await expect(page.locator("#count-field-error")).toHaveText("Must be 1 plus a multiple of 2");

    await count.fill("5");
    await expect(page.locator("#count-field-error")).toHaveCount(0);
});

test("cross-field rules report mismatched passwords and clear after correction", async ({page}) => {
    await page.getByLabel("Email").fill("user@example.com");
    await page.locator("#ip-field").fill("192.168.1.1");
    await page.locator("#port-field").fill("443");
    await page.getByLabel("Name").fill("Alice");
    await page.getByLabel("Count").fill("5");
    await page.getByLabel("Role").selectOption("user");
    await page.getByLabel("Accept terms").check();
    await page.locator("#password-field").fill("secret");
    await page.locator("#confirmation-field").fill("different");

    await page.getByTestId("submit").click();
    await expect(page.getByTestId("submitted-count")).toHaveText("0");
    await expect(page.locator("#confirmation-field-error")).toHaveText("Passwords do not match");

    await page.locator("#confirmation-field").fill("secret");
    await expect(page.locator("#confirmation-field-error")).toHaveCount(0);
});

test("IP addresses insert dots while typing and expose the typed value", async ({page}) => {
    const ip = page.locator("#ip-field");
    await ip.pressSequentially("192168100100");

    await expect(ip).toHaveValue("192.168.100.100");
    await expect(page.getByTestId("typed-values")).toContainText('"ip":"192.168.100.100"');
    expect(await ip.evaluate((element: HTMLInputElement) => element.selectionStart)).toBe(15);
});

test("IP masking preserves the caret after a new octet starts", async ({page}) => {
    const ip = page.locator("#ip-field");
    await ip.pressSequentially("1921");

    await expect(ip).toHaveValue("192.1");
    expect(await ip.evaluate((element: HTMLInputElement) => element.selectionStart)).toBe(5);
});

test("deleting an auto-inserted dot does not re-add it", async ({page}) => {
    const ip = page.locator("#ip-field");
    await ip.pressSequentially("1921");
    await expect(ip).toHaveValue("192.1");

    await ip.press("ArrowLeft");
    await ip.press("Backspace");
    await expect(ip).toHaveValue("1921");
});

test("incomplete IP addresses are reported and clear after correction", async ({page}) => {
    const ip = page.locator("#ip-field");
    await ip.fill("192.168.1");
    await ip.blur();

    await expect(page.locator("#ip-field-error")).toHaveText(
        "Enter a valid IPv4 address (for example 192.168.1.1)",
    );

    await ip.fill("192.168.1.1");
    await expect(page.locator("#ip-field-error")).toHaveCount(0);
});

test("port input strips non-digits, exposes a number and validates its range", async ({page}) => {
    const port = page.locator("#port-field");
    await port.fill("a4b43");

    await expect(port).toHaveValue("443");
    await expect(page.getByTestId("typed-values")).toContainText('"port":443');

    await port.fill("0");
    await page.getByTestId("submit").click();
    await expect(page.locator("#port-field-error")).toHaveText("Enter a port between 1 and 65535");
});

test("port input refuses values above the maximum", async ({page}) => {
    const port = page.locator("#port-field");

    await port.fill("70000");
    await expect(port).toHaveValue("");

    await port.fill("65535");
    await expect(port).toHaveValue("65535");

    await port.fill("65536");
    await expect(port).toHaveValue("65535");

    await port.press("9");
    await expect(port).toHaveValue("65535");
});

test("port input steps with the arrow keys", async ({page}) => {
    const port = page.locator("#port-field");
    await port.focus();
    await port.press("ArrowUp");
    await expect(port).toHaveValue("1");
    await port.press("ArrowUp");
    await expect(port).toHaveValue("2");
    await port.press("ArrowDown");
    await expect(port).toHaveValue("1");
});

test("IPv6 addresses are parsed and canonicalized on blur", async ({page}) => {
    const ip6 = page.locator("#ip6-field");
    await ip6.fill("2001:0DB8:0000:0000:0000:0000:0000:0001");
    await ip6.blur();

    await expect(ip6).toHaveValue("2001:db8::1");
    await expect(page.getByTestId("typed-values")).toContainText('"ip6":"2001:db8::1"');
});

test("invalid IPv6 addresses are reported and clear after correction", async ({page}) => {
    const ip6 = page.locator("#ip6-field");
    await ip6.fill(":::");
    await ip6.blur();

    await expect(page.locator("#ip6-field-error")).toHaveText(
        "Enter a valid IPv6 address (for example 2001:db8::1)",
    );

    await ip6.fill("::1");
    await expect(page.locator("#ip6-field-error")).toHaveCount(0);
});

test("server errors are mapped to a field and clear when the user edits it", async ({page}) => {
    await page.getByTestId("server-error").click();

    const email = page.getByLabel("Email");
    await expect(page.locator("#email-field-error")).toHaveText("This email is already registered");
    await expect(email).toHaveAttribute("aria-invalid", "true");

    await email.fill("user@example.com");
    await expect(page.locator("#email-field-error")).toHaveCount(0);
});

test("disabled checkboxes reach the native input", async ({page}) => {
    await expect(page.locator("#disabled-checkbox")).toBeDisabled();
});

test("different wrapper and change handlers both run exactly once", async ({page}) => {
    await page.locator("#wrapper-checkbox").click();
    await expect(page.getByTestId("wrapper-clicks")).toHaveText("1");
    await expect(page.getByTestId("change-clicks")).toHaveText("1");
});

test("the same handler passed to both props runs exactly once", async ({page}) => {
    await page.locator("#same-handler-checkbox").click();
    await expect(page.getByTestId("same-handler-clicks")).toHaveText("1");
});

test("checkboxes without a wrapper handler use onChange", async ({page}) => {
    await page.locator("#change-only-checkbox").click();
    await expect(page.getByTestId("change-only-value")).toHaveText("true");
});
