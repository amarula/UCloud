import test, {expect} from "@playwright/test";
import {default as data} from "./test_data.json" with {type: "json"};
import {User} from "./shared";

const user = data.users.with_resources;
const m3Expected = process.env.UCLOUD_M3 !== "0" && process.env.UCLOUD_M3 !== "false";
const mappedIcon = 'svg[data-component="icon-heroChevronDown"]';

test.beforeEach(async ({page}) => {
    if (data.login_cookie) {
        await page.context().addCookies([data.login_cookie]);
    }
});

test("icons follow the M3 flag at runtime", async ({page}) => {
    await User.loginDirect(page, user);

    const icon = page.locator(mappedIcon).first();
    await icon.waitFor({timeout: 30_000});

    if (m3Expected) {
        await expect(icon).toHaveAttribute("data-icon-variant", "m3");
    } else {
        await expect(icon).not.toHaveAttribute("data-icon-variant", "m3");
    }

    // Toggling at runtime must re-render the icon without a page reload.
    await page.evaluate(() => (window as any).__ucloudM3.enable());
    await expect(icon).toHaveAttribute("data-icon-variant", "m3");

    await page.evaluate(() => (window as any).__ucloudM3.disable());
    await expect(icon).not.toHaveAttribute("data-icon-variant", "m3");

    await page.evaluate(enabled => {
        const m3 = (window as any).__ucloudM3;
        if (enabled) m3.enable(); else m3.disable();
    }, m3Expected);
});
