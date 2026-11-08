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
    await expect(page.locator("#confirmation-field-error")).toHaveCount(0);});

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
