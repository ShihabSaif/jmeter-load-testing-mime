const { chromium } = require("playwright");

// ================= CONFIG =================

// const BASE_URL = "http://103.117.192.110:8069/web/login";
   const BASE_URL = "https://crm.mimebd.com/web/login";

const USERNAME = "data.migration4";
const PASSWORD = "Livepass1234#";

const TOTAL_USERS = 10;        // change to 100 / 500 / 1000
const VISIBLE_BROWSERS = 1;    // visible browsers for monitoring
const STAGGER_MS = 1000;        // delay between user starts

const PAGE_TIMEOUT = 45000;
const LOGIN_TIMEOUT = 45000;

// ==========================================

let success = 0;
let failure = 0;
let times = [];

async function runUser(id, showBrowser) {

    const browser = await chromium.launch({
        headless: !showBrowser
    });

    const context = await browser.newContext();
    const page = await context.newPage();

    const start = Date.now();

    try {

        await page.goto(BASE_URL, {
            waitUntil: "domcontentloaded",
            timeout: PAGE_TIMEOUT
        });

        await page.waitForSelector("#login", {
            state: "visible",
            timeout: LOGIN_TIMEOUT
        });

        await page.waitForSelector("#password", {
            state: "visible",
            timeout: LOGIN_TIMEOUT
        });

        await page.fill("#login", USERNAME, { timeout: LOGIN_TIMEOUT });
        await page.fill("#password", PASSWORD, { timeout: LOGIN_TIMEOUT });

        await page.click("button[type='submit']", { timeout: LOGIN_TIMEOUT });

        // wait until Odoo dashboard loads
        await page.waitForSelector(".o_web_client", {
            timeout: LOGIN_TIMEOUT
        });

        const duration = Date.now() - start;

        console.log(`User ${id}: login successful in ${duration} ms`);

        success++;
        times.push(duration);

    } catch (err) {

        console.log(`User ${id}: FAILED -> ${err.message}`);

        failure++;

    } finally {

        await browser.close();

    }
}

(async () => {

    const users = [];

    for (let i = 0; i < TOTAL_USERS; i++) {

        const visible = i < VISIBLE_BROWSERS;

        users.push(
            new Promise(resolve => {

                setTimeout(async () => {

                    await runUser(i, visible);
                    resolve();

                }, i * STAGGER_MS);

            })
        );

    }

    await Promise.all(users);

    console.log("\n==============================");
    console.log("ODDO UI LOGIN LOAD TEST RESULT");
    console.log("==============================");

    console.log(`Total Users: ${TOTAL_USERS}`);
    console.log(`Success: ${success}`);
    console.log(`Failed: ${failure}`);

    if (times.length > 0) {

        const min = Math.min(...times);
        const max = Math.max(...times);
        const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);

        console.log(`Min Login Time: ${min} ms`);
        console.log(`Max Login Time: ${max} ms`);
        console.log(`Avg Login Time: ${avg} ms`);
    }

})();