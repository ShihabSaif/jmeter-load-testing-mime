const { chromium } = require("playwright");

// ================= CONFIG =================

// const BASE_URL = "https://mcstaging-myportal.mimebd.com/login";
const BASE_URL = "https://myportal.mimebd.com/login";

const USERNAME = "MIME24030028";
const PASSWORD = "935438";

const TOTAL_USERS = 10;        // 100 / 500 / 1000
const VISIBLE_BROWSERS = 1;     // keep 0 in real load
const STAGGER_MS = 1000;        // reduce (e.g., 50ms) for heavy load

const PAGE_TIMEOUT = 120000;
const LOGIN_TIMEOUT = 120000;

// ==========================================

let success = 0;
let failure = 0;
let times = [];

// ================= USER FLOW =================

async function runUser(id, showBrowser) {

    const browser = await chromium.launch({
        headless: !showBrowser
    });

    const context = await browser.newContext();
    const page = await context.newPage();

    const start = Date.now();

    try {

        // Open login page
        await page.goto(BASE_URL, {
            waitUntil: "domcontentloaded",
            timeout: PAGE_TIMEOUT
        });

        // Wait for login inputs
        await page.waitForSelector("#login-username", {
            state: "visible",
            timeout: LOGIN_TIMEOUT
        });

        await page.waitForSelector("#login-password", {
            state: "visible",
            timeout: LOGIN_TIMEOUT
        });

        // Fill credentials
        await page.fill("#login-username", USERNAME, {
            timeout: LOGIN_TIMEOUT
        });

        await page.fill("#login-password", PASSWORD, {
            timeout: LOGIN_TIMEOUT
        });

        // Click login and wait for redirect
        await Promise.all([
            page.click("button[type='submit']"),

            page.waitForURL("**/admin-dashboard", {
                timeout: LOGIN_TIMEOUT
            })
        ]);

        // Success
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

// ================= RUNNER =================

(async () => {

    const users = [];

    for (let i = 0; i < TOTAL_USERS; i++) {

        const visible = i < VISIBLE_BROWSERS;

        users.push(
            new Promise(resolve => {

                setTimeout(async () => {

                    await runUser(i + 1, visible);
                    resolve();

                }, i * STAGGER_MS);

            })
        );
    }

    await Promise.all(users);

    // ================= RESULT =================

    console.log("\n==============================");
    console.log("MYPORTAL UI LOGIN LOAD TEST RESULT");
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