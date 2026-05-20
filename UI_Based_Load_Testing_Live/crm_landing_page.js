// ui_load_test_visible.js

const { chromium } = require('playwright');

// ================= CONFIG =================
const TOTAL_USERS = 1;
const STAGGER_TIME_MS = 2000;
const VISIBLE_BROWSERS = 1;   // 👈 number of visible browsers
// const TARGET_URL = "https://mcstaging-crm.mimebd.com/web/login";
const TARGET_URL = "http://103.117.192.110:8069/web/login";
// ==========================================

const sleep = (ms) => new Promise(res => setTimeout(res, ms));

let results = [];

async function runUser(userId, delay) {
    await sleep(delay);

    const isVisible = userId <= VISIBLE_BROWSERS;

    const browser = await chromium.launch({
        headless: !isVisible   // 👈 visible only for first N users
    });

    const context = await browser.newContext();
    const page = await context.newPage();

    const startTime = Date.now();

    try {
        await page.goto(TARGET_URL, {
            waitUntil: 'load',
            timeout: 60000
        });

        // optional: ensure login field loaded
        await page.waitForSelector('input[name="login"]', { timeout: 30000 });

        const loadTime = Date.now() - startTime;
        results.push(loadTime);

        console.log(`User ${userId}: SUCCESS in ${loadTime} ms ${isVisible ? '(VISIBLE)' : ''}`);
    } catch (error) {
        console.log(`User ${userId}: FAILED - ${error.message}`);
    }

    await browser.close();
}

async function main() {
    console.log(`Starting UI Load Test with ${TOTAL_USERS} users...\n`);
    console.log(`Visible Browsers: ${VISIBLE_BROWSERS}\n`);

    const users = [];

    for (let i = 0; i < TOTAL_USERS; i++) {
        users.push(runUser(i + 1, i * STAGGER_TIME_MS));
    }

    await Promise.all(users);

    // ===== Metrics =====
    if (results.length > 0) {
        const min = Math.min(...results);
        const max = Math.max(...results);
        const avg = results.reduce((a, b) => a + b, 0) / results.length;

        console.log("\n===== TEST SUMMARY =====");
        console.log(`Total Users: ${TOTAL_USERS}`);
        console.log(`Successful Requests: ${results.length}`);
        console.log(`Min Response Time: ${min} ms`);
        console.log(`Max Response Time: ${max} ms`);
        console.log(`Avg Response Time: ${avg.toFixed(2)} ms`);
    } else {
        console.log("No successful requests.");
    }

    console.log("\nLoad Test Completed");
}

main();