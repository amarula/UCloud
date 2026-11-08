import {defineConfig} from "@playwright/test";

/**
 * Runs the pure unit tests in Node. These tests do not need the backend, a browser or the user
 * setup project of the main configuration.
 *
 * Usage: npx playwright test --config=playwright.unit.config.ts
 */
export default defineConfig({
    testDir: "./tests/unit",
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    reporter: [["line"]],
    workers: process.env.CI ? 4 : undefined,
});
