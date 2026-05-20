const { chromium } = require("playwright");
const usersData = require("./users.json");

// ================= CONFIG =================

// const BASE_URL = "https://mcstaging-associate.mimebd.com/";
const BASE_URL = "https://associate.mimebd.com/";

// const PASSWORD = "Testuser1234#";
const PASSWORD = "bmhhbslt";

const ITERATIONS = 10;          // how many times each user logs in
const VISIBLE_BROWSERS = 1;     // 0 for real load
const STAGGER_MS = 1000;         // reduce for heavy load

const PAGE_TIMEOUT = 120000;
const LOGIN_TIMEOUT = 120000;

// ==========================================

const USERNAMES = usersData.usernames;

let success = 0;
let failure = 0;
let times = [];

// ================= USER FLOW =================

async function runUser(username, iteration, showBrowser, id) {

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

        await page.waitForSelector("#login-username", { timeout: LOGIN_TIMEOUT });
        await page.waitForSelector("#login-password", { timeout: LOGIN_TIMEOUT });

        await page.fill("#login-username", username);
        await page.fill("#login-password", PASSWORD);

        // wait for button enabled
        await page.waitForSelector("button[type='submit']:not([disabled])", {
            timeout: LOGIN_TIMEOUT
        });

        await Promise.all([
            page.click("button[type='submit']"),

            // wait until URL changes from login
            page.waitForURL(url => !url.toString().includes("login"), {
                timeout: LOGIN_TIMEOUT
            })
        ]);

        const duration = Date.now() - start;

        console.log(`User ${id} [${username}] Iteration ${iteration}: SUCCESS in ${duration} ms`);

        success++;
        times.push(duration);

    } catch (err) {

        console.log(`User ${id} [${username}] Iteration ${iteration}: FAILED -> ${err.message}`);
        failure++;

    } finally {
        await browser.close();
    }
}

// ================= RUNNER =================

(async () => {

    const tasks = [];
    let id = 1;

    for (let iter = 1; iter <= ITERATIONS; iter++) {

        for (let i = 0; i < USERNAMES.length; i++) {

            const username = USERNAMES[i];

            // ✅ FIX: capture id correctly
            const currentId = id;
            const visible = currentId <= VISIBLE_BROWSERS;

            tasks.push(
                new Promise(resolve => {

                    setTimeout(async () => {

                        await runUser(username, iter, visible, currentId);
                        resolve();

                    }, currentId * STAGGER_MS);

                })
            );

            id++;
        }
    }

    await Promise.all(tasks);

    // ================= RESULT =================

    console.log("\n==============================");
    console.log("ASSOCIATE PORTAL LOAD TEST RESULT");
    console.log("==============================");

    console.log(`Total Executions: ${USERNAMES.length * ITERATIONS}`);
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