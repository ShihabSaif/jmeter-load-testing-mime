/**
 * UI Load Test - LOGIN ONLY (No Dashboard)
 */

const { chromium } = require('playwright');

// ---------------- Configuration ----------------
const TOTAL_USERS = 10;
const VISIBLE_BROWSERS = 1;

// const BASE_URL = "https://mcstaging-connect.mimebd.com";
const BASE_URL = "https://connect.mimebd.com";
const USERNAME = "data.migration4";
const PASSWORD = "Livepass1234#";

const STAGGER_MS = 1000;

// ---------------- Timeouts ----------------
const PAGE_TIMEOUT = 90000;
const LOGIN_TIMEOUT = 90000;

// ---------------- Metrics ----------------
let loginTimes = [];
let successCount = 0;
let failureCount = 0;

// ---------------- User Function ----------------
async function runUser(id, showBrowser) {

    const browser = await chromium.launch({
        headless: !showBrowser,
        slowMo: showBrowser ? 200 : 0
    });

    const context = await browser.newContext();
    const page = await context.newPage();

    const start = Date.now();

    try {
        // Open login page
        await page.goto(`${BASE_URL}/login`, {
            waitUntil: 'domcontentloaded',
            timeout: PAGE_TIMEOUT
        });

        // Wait for login form
        await page.waitForSelector('#username', { timeout: LOGIN_TIMEOUT });
        await page.waitForSelector('#password', { timeout: LOGIN_TIMEOUT });
        await page.waitForSelector('#login', { timeout: LOGIN_TIMEOUT });

        // Fill credentials
        await page.fill('#username', USERNAME);
        await page.fill('#password', PASSWORD);

        // Wait for overlay (if exists)
        await page.waitForSelector('.velmld-overlay', {
            state: 'hidden',
            timeout: 60000
        }).catch(() => {});

        // Click login + wait for redirect (LOGIN SUCCESS)
        await Promise.all([
            page.click('#login'),

            // ✅ Only check login success via URL change
            page.waitForURL(url => !url.toString().includes('/login'), {
                timeout: LOGIN_TIMEOUT
            })
        ]);

        const duration = Date.now() - start;

        console.log(`User ${id}: login successful in ${duration} ms`);

        loginTimes.push(duration);
        successCount++;

    } catch (err) {
        console.log(`User ${id}: failed - ${err.message}`);
        failureCount++;
    } finally {
        await browser.close();
    }
}

// ---------------- Main Load Test ----------------
(async () => {

    const users = [];

    for (let i = 0; i < TOTAL_USERS; i++) {

        const showBrowser = i < VISIBLE_BROWSERS;

        users.push(new Promise(resolve => {
            setTimeout(async () => {
                await runUser(i + 1, showBrowser);
                resolve();
            }, i * STAGGER_MS);
        }));
    }

    await Promise.all(users);

    // ---------------- Summary ----------------
    console.log("\n=== LOGIN LOAD TEST SUMMARY ===");
    console.log(`Total Users Attempted: ${TOTAL_USERS}`);
    console.log(`Successful Logins: ${successCount}`);
    console.log(`Failed Logins: ${failureCount}`);

    if (loginTimes.length > 0) {

        const min = Math.min(...loginTimes);
        const max = Math.max(...loginTimes);
        const avg = Math.round(
            loginTimes.reduce((a, b) => a + b, 0) / loginTimes.length
        );

        console.log(`Min Login Time: ${min} ms`);
        console.log(`Max Login Time: ${max} ms`);
        console.log(`Avg Login Time: ${avg} ms`);

    } else {
        console.log("No successful logins to calculate times.");
    }

})();