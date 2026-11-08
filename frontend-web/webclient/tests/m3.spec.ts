import test, {expect} from "@playwright/test";
import {default as data} from "./test_data.json" with {type: "json"};
import {User} from "./shared";

const user = data.users.with_resources;
const m3Expected = process.env.UCLOUD_M3 !== "0" && process.env.UCLOUD_M3 !== "false";

test.beforeEach(async ({page}) => {
    if (data.login_cookie) {
        await page.context().addCookies([data.login_cookie]);
    }
});

test("M3 theme flag matches the test configuration", async ({page}) => {
    await User.loginDirect(page, user);

    const state = await page.evaluate(() => {
        const read = (name: string) =>
            getComputedStyle(document.documentElement).getPropertyValue(name).trim();
        return {
            className: document.documentElement.className,
            shapeFull: read("--m3-shape-full"),
            primaryMain: read("--primaryMain"),
            m3Primary: read("--m3-primary"),
        };
    });

    expect(state.className.includes("m3")).toBe(m3Expected);
    expect(state.shapeFull).toBe(m3Expected ? "9999px" : "");
    // The legacy token must always resolve through the M3 role, independently of the flag.
    expect(state.primaryMain).toBe(state.m3Primary);
});
