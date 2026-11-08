import {defineConfig, devices} from "@playwright/test";

/**
 * UI tests for the shared form/validation primitives.
 *
 * These tests are served by Vite from `tests/ui/validation.html` and do not need a backend. Run with:
 *
 *     npx playwright test --config=playwright.ui.config.ts
 */
export default defineConfig({
    testDir: "./tests/ui",
    testMatch: /.*\.spec\.ts/,
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: 0,
    timeout: 30_000,
    reporter: [["line"]],
    use: {
        baseURL: "http://127.0.0.1:9173",
        actionTimeout: 10_000,
        trace: "on-first-retry",
        screenshot: "only-on-failure",
    },
    webServer: {
        command: "npx vite --config vite.validation.config.ts --configLoader runner",
        url: "http://127.0.0.1:9173/tests/ui/validation.html",
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
    },
    projects: [
        {name: "chromium", use: {...devices["Desktop Chrome"]}},
    ],
});
