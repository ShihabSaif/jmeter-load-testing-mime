const { chromium } = require('playwright');

// ---------------- CONFIG ----------------
const TARGET_URL = 'https://mcstaging-connect.mimebd.com/';
// const TARGET_URL = 'https://connect.mimebd.com/';

const TOTAL_USERS = 50;        // Total concurrent users
const VISIBLE_BROWSERS = 1;    // Number of browsers that are visible
const STAGGER_MS = 100;       // Delay between user starts in ms
const PAGE_TIMEOUT = 60000;    // Max page load timeout

// ---------------- METRICS ----------------
let successCount = 0;
let failureCount = 0;
let loadTimes = [];

// ---------------- USER FUNCTION ----------------
async function runUser(id, showBrowser) {
    const browser = await chromium.launch({
        headless: !showBrowser,
        slowMo: showBrowser ? 200 : 0
    });

    const context = await browser.newContext();

    // Block heavy resources for speed
    await context.route('**/*', route => {
        const type = route.request().resourceType();
        if (['image', 'stylesheet', 'font', 'media'].includes(type)) {
            route.abort();
        } else {
            route.continue();
        }
    });

    const page = await context.newPage();
    const start = Date.now();

    try {
        await page.goto(TARGET_URL, {
            waitUntil: 'domcontentloaded',
            timeout: PAGE_TIMEOUT
        });

        const duration = Date.now() - start;
        console.log(`User ${id}: Loaded in ${duration} ms ${showBrowser ? '(VISIBLE)' : ''}`);
        loadTimes.push(duration);
        successCount++;

    } catch (err) {
        console.log(`User ${id}: FAILED - ${err.message}`);
        failureCount++;
    } finally {
        await browser.close();
    }
}

// ---------------- MAIN ----------------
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

    // Wait for all users to finish
    await Promise.all(users);

    // ---------------- SUMMARY ----------------
    console.log('\n=== UI Load Test Summary ===');
    console.log(`Total Users: ${TOTAL_USERS}`);
    console.log(`Visible Browsers: ${VISIBLE_BROWSERS}`);
    console.log(`Success: ${successCount}`);
    console.log(`Failures: ${failureCount}`);

    if (loadTimes.length > 0) {
        const min = Math.min(...loadTimes);
        const max = Math.max(...loadTimes);
        const avg = Math.round(loadTimes.reduce((a, b) => a + b, 0) / loadTimes.length);

        console.log(`Min Load Time: ${min} ms`);
        console.log(`Max Load Time: ${max} ms`);
        console.log(`Avg Load Time: ${avg} ms`);
    }
})();