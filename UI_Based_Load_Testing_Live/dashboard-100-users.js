const { chromium } = require('playwright');

const TOTAL_USERS = 1;
const VISIBLE_BROWSERS = 1; // first 5 users visible
const DASHBOARD_URL = 'https://testconnect.mimebd.com/login';

let pageLoadTimes = [];

async function runUser(id, showBrowser) {
  const browser = await chromium.launch({ headless: !showBrowser });
  const context = await browser.newContext();
  const page = await context.newPage();

  const start = Date.now();
  try {
    // await page.goto(DASHBOARD_URL, { waitUntil: 'networkidle' });
    await page.goto(DASHBOARD_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
    const duration = Date.now() - start;
    console.log(`User ${id}: page load ${duration} ms`);
    pageLoadTimes.push(duration);
  } catch (e) {
    console.log(`User ${id}: failed - ${e.message}`);
  } finally {
    await browser.close();
  }
}

(async () => {
  const users = [];
  for (let i = 0; i < TOTAL_USERS; i++) {
    const show = i < VISIBLE_BROWSERS;
    users.push(runUser(i, show));
  }

  await Promise.all(users);

  // Compute summary
  const min = Math.min(...pageLoadTimes);
  const max = Math.max(...pageLoadTimes);
  const avg = pageLoadTimes.reduce((a,b) => a+b, 0)/pageLoadTimes.length;

  console.log('--- Performance Summary ---');
  console.log(`Users: ${TOTAL_USERS}`);
  console.log(`Visible browsers: ${VISIBLE_BROWSERS}`);
  console.log(`Min load time: ${min} ms`);
  console.log(`Max load time: ${max} ms`);
  console.log(`Avg load time: ${Math.round(avg)} ms`);
})();