import test from "@playwright/test";
import {default as data} from "./test_data.json" with {type: "json"};
import {User} from "./shared";

const user = data.users.with_resources;
const routes = ["dashboard", "applications", "files", "users/settings"];
const viewports = [{width: 1440, height: 900}, {width: 390, height: 844}];

test.skip(process.env.M3_SCREENSHOTS !== "1", "set M3_SCREENSHOTS=1 to capture the visual matrix");
test.setTimeout(300_000);

test("M3 visual matrix", async ({page}) => {
    if (data.login_cookie) {
        await page.context().addCookies([data.login_cookie]);
    }
    await User.loginDirect(page, user);

    for (const m3 of [false, true]) {
        for (const theme of ["light", "dark"]) {
            for (const route of routes) {
                for (const viewport of viewports) {
                    await page.setViewportSize(viewport);
                    await page.evaluate(([m, t]) => {
                        localStorage.setItem("m3-enabled", String(m));
                        localStorage.setItem("theme", t);
                    }, [m3, theme]);

                    await page.goto(`/app/${route}`, {waitUntil: "domcontentloaded"});
                    await page.waitForTimeout(1500);
                    await page.screenshot({
                        path: `test-results/m3/${theme}-m3-${m3 ? "on" : "off"}-${viewport.width}-${route.replace("/", "_")}.png`,
                        fullPage: false,
                    });
                }
            }
        }
    }

    await page.evaluate(() => {
        localStorage.removeItem("m3-enabled");
        localStorage.setItem("theme", "light");
    });
});
