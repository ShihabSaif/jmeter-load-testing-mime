/**
 * UI Load Test for Vue/Django Dashboard
 * Same credentials for all users
 * Supports hundreds/thousands of concurrent users
 * Staggered login to avoid hammering backend
 */

const { chromium } = require('playwright');

// ---------------- Configuration ----------------
const TOTAL_USERS = 10;            // 100, 500, 1000
const VISIBLE_BROWSERS = 1;         // number of visible browsers
// const BASE_URL = "https://mcstaging-connect.mimebd.com";
const BASE_URL = "https://connect.mimebd.com";

const USERNAME = "data.migration4"; // login username
const PASSWORD = "Livepass1234#";   // login password

// Alternate config (commented)

/*const BASE_URL = "https://testconnect.mimebd.com";
const USERNAME = "data.migration";
const PASSWORD = "Testuser1234#";
*/

const STAGGER_MS = 1000;            // delay between user start

// ---------------- Timeouts ----------------
const PAGE_TIMEOUT = 90000;         // login page load
const DASHBOARD_TIMEOUT = 90000;    // dashboard load

// Dashboard unique element (optional)
const DASHBOARD_SELECTOR = 'h1:has-text("Dashboard")';

// ---------------- Metrics ----------------
let pageLoadTimes = [];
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
        // Navigate to login page
        await page.goto(`${BASE_URL}/login`, {
            waitUntil: 'domcontentloaded',
            timeout: PAGE_TIMEOUT
        });

        // Wait for login form
        await page.waitForSelector('#username', { timeout: PAGE_TIMEOUT });
        await page.waitForSelector('#password', { timeout: PAGE_TIMEOUT });
        await page.waitForSelector('#login', { timeout: PAGE_TIMEOUT });

        // Fill credentials
        await page.fill('#username', USERNAME);
        await page.fill('#password', PASSWORD);

        // Wait for overlay (if exists)
        await page.waitForSelector('.velmld-overlay', {
            state: 'hidden',
            timeout: 60000
        }).catch(() => {});

        // Click login
        await page.click('#login');

        // Wait for dashboard
        await page.waitForSelector(DASHBOARD_SELECTOR, {
            timeout: DASHBOARD_TIMEOUT
        });

        const duration = Date.now() - start;

        console.log(`User ${id}: login + dashboard load ${duration} ms`);
        pageLoadTimes.push(duration);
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
                await runUser(i, showBrowser);
                resolve();
            }, i * STAGGER_MS);
        }));
    }

    // Run all users
    await Promise.all(users);

    // ---------------- Summary ----------------
    console.log("\n=== UI Load Test Summary ===");
    console.log(`Total Users Attempted: ${TOTAL_USERS}`);
    console.log(`Successful Logins: ${successCount}`);
    console.log(`Failed Logins: ${failureCount}`);

    if (pageLoadTimes.length > 0) {
        const min = Math.min(...pageLoadTimes);
        const max = Math.max(...pageLoadTimes);
        const avg = Math.round(
            pageLoadTimes.reduce((a, b) => a + b, 0) / pageLoadTimes.length
        );

        console.log(`Min Login+Dashboard Load: ${min} ms`);
        console.log(`Max Login+Dashboard Load: ${max} ms`);
        console.log(`Avg Login+Dashboard Load: ${avg} ms`);
    } else {
        console.log("No successful logins to calculate times.");
    }
})();