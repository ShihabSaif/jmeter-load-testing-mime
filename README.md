# MiME Load Testing Suite

Performance and load testing assets for the **MiME** platform ([mimebd.com](https://mimebd.com)). This repository contains **Apache JMeter** test plans for API/backend scenarios and **Playwright** scripts for browser-based UI load testing against live, staging, and internal environments.

> **Use responsibly.** Run load tests only against environments you are authorized to test. Coordinate with infrastructure and application teams before executing high-concurrency tests against production.

---

## Table of Contents

- [Overview](#overview)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [JMeter API Load Tests](#jmeter-api-load-tests)
- [UI Load Tests (Playwright)](#ui-load-tests-playwright)
- [Test Data Files](#test-data-files)
- [Running JMeter Tests](#running-jmeter-tests)
- [Running UI Tests](#running-ui-tests)
- [Configuration Guide](#configuration-guide)
- [Environments](#environments)
- [Results and Reporting](#results-and-reporting)
- [Troubleshooting](#troubleshooting)
- [Security Notes](#security-notes)
- [Repository](#repository)

---

## Overview

This suite covers load testing for multiple MiME product areas:

| Area | Test type | Examples |
|------|-----------|----------|
| **Management Console (MC)** | API + UI | Login, MAC dashboard, customer lists |
| **Retail / Helpdesk** | API + UI | Dashboard data, customer list APIs |
| **MAC-based ISP** | API + UI | Reseller portal, bulk onboarding, billing |
| **Associate Portal** | API + UI | Reseller login flows |
| **Self-care (My Portal)** | UI | Customer login |
| **CRM (Odoo)** | API + UI | Sales order creation, CRM login |
| **Payments** | API | bKash payment processing |
| **RADIUS** | CLI (via JMeter) | Authentication and accounting |
| **Auto Renewal** | API | Bulk auto-renewal toggle |

Tests are designed for **Apache JMeter 5.6.3** and **Node.js + Playwright 1.x**.

---

## Project Structure

```
Load_Testing - Live/
├── README.md
│
├── *.jmx                          # JMeter test plans (root level)
├── *.csv / *.xlsx                 # Test data for parameterized runs
│
└── UI_Based_Load_Testing_Live/    # Browser-based load tests
    ├── package.json
    ├── users.json                 # Reseller usernames for associate portal tests
    ├── mc_login_and_dashboard.js
    ├── mc_login_only.js
    ├── mc_landing_page.js
    ├── associate_portal_login.js
    ├── selfcare_login.js
    ├── crm_login.js
    └── ...                        # Additional UI scripts
```

---

## Prerequisites

### For JMeter tests

| Requirement | Notes |
|-------------|-------|
| [Apache JMeter 5.6.3](https://jmeter.apache.org/download_jmeter.cgi) | Test plans were built with JMeter 5.6.3 |
| Java 8+ | Required by JMeter |
| Network access | To target APIs, internal IPs, or RADIUS servers |

### For RADIUS tests only

| Requirement | Notes |
|-------------|-------|
| `radclient` | FreeRADIUS client utility; must be on the system `PATH` |
| RADIUS server access | Tests target internal RADIUS infrastructure |

### For UI tests

| Requirement | Notes |
|-------------|-------|
| [Node.js](https://nodejs.org/) 18+ recommended | LTS version preferred |
| npm | Bundled with Node.js |
| Playwright browsers | Installed via `npx playwright install` |

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/ShihabSaif/jmeter-load-testing-mime.git
cd jmeter-load-testing-mime
```

### 2. Set up UI load testing

```bash
cd UI_Based_Load_Testing_Live
npm install
npx playwright install chromium
```

### 3. Update paths and credentials

Before running any test:

1. **Update absolute CSV paths** in `.jmx` files if your project is not at `E:/apache-jmeter-5.6.3/Load_Testing - Live/`. Open each test plan in JMeter GUI and edit **CSV Data Set Config → Filename**, or search/replace paths in the XML.
2. **Set credentials** in JMeter samplers or Playwright script config blocks (see [Configuration Guide](#configuration-guide)).
3. **Confirm the target environment** (live vs staging vs internal IP) matches your test authorization.

---

## JMeter API Load Tests

All JMeter plans live in the repository root. Default thread counts are starting points—adjust in the JMeter GUI or CLI before running.

### Authentication & Portal

| Test Plan | Description | Default Threads | Target |
|-----------|-------------|-----------------|--------|
| `MC Login.jmx` | POST `/api/v1/login/` | 1000 | `api.mimebd.com` |
| `Associate login api.jmx` | Reseller portal login API | 3 | `testgateway.mimebd.com` |

### Dashboards

| Test Plan | Description | Default Threads | Target |
|-----------|-------------|-----------------|--------|
| `Dashboard_MAC.jmx` | Login + MAC dashboard APIs (counts, lists, graph data) | 1000 | `api.mimebd.com` |
| `Dashboard_Retail.jmx` | Login + helpdesk dashboard data | 100 | `mcstaging-api.mimebd.com` |

### Customer Management

| Test Plan | Description | Default Threads | Target |
|-----------|-------------|-----------------|--------|
| `MAC Customer List.jmx` | MAC reseller customer list API | 1000 | `api.mimebd.com` |
| `Retail Customer List.jmx` | Retail customer list API | 100 | `api.mimebd.com` |
| `mac customer onboard.jmx` | Login + MAC bulk upload (CSV-driven) | 1 | `10.204.148.131` |

### Billing & Payments

| Test Plan | Description | Default Threads | Target |
|-----------|-------------|-----------------|--------|
| `Prepaid_mac_customer_billing.jmx` | Prepaid MAC customer billing POST | 1000 | `10.204.148.131:8070` |
| `bkash payment.jmx` | Login + bKash payment API (CSV customers) | 1 | `10.204.148.131` |
| `Auto Renewal.jmx` | Reseller login + auto-renewal on/off (CSV IDs) | 1 | `10.204.148.131` |

### CRM (Odoo)

| Test Plan | Description | Default Threads | Target |
|-----------|-------------|-----------------|--------|
| `CRM_Sales_Order.jmx` | Full sales order flow: auth → create → confirm → invoice | 500 | `10.204.148.131` |
| `odoo crm.jmx` | HTTP(S) Test Script Recorder template (proxy on port 8888) | 1 | Recording setup |

### RADIUS

| Test Plan | Description | Default Threads | Data Source |
|-----------|-------------|-----------------|-------------|
| `Radius_Auth_And_Accounting_Load_Test.jmx` | Full RADIUS flow: auth → acct start → interim updates → stop | 1 | `radius_auth_users.csv` |
| `Radius Testing.jmx` | RADIUS authentication smoke test | 1 | `radius_users.csv` |

### Typical JMeter flow (authenticated API tests)

Most API plans follow this pattern:

1. **Login** — POST credentials to `/api/v1/login/`
2. **Extract token** — JSON PostProcessor captures `access_token` from `$.token`
3. **Authorized requests** — Subsequent samplers use `Authorization: Bearer ${access_token}`

---

## UI Load Tests (Playwright)

Scripts in `UI_Based_Load_Testing_Live/` simulate concurrent browser users with staggered starts to reduce thundering-herd effects on the backend.

### Scripts

| Script | Purpose |
|--------|---------|
| `mc_login_and_dashboard.js` | MC login → wait for Dashboard heading |
| `mc_login_only.js` | MC login only (no dashboard navigation) |
| `mc_login_dashboard_ad_mac_based.js` | Login → Dashboard → navigate to "MAC BASED ISP" |
| `mc_landing_page.js` | Load MC landing page (blocks images/CSS for speed) |
| `concurrent_mc_landing_page.js` | Higher-concurrency landing page test |
| `concurrent_mc_login_only.js` | Concurrent MC login-only variant |
| `associate_portal_login.js` | Associate portal login using `users.json` usernames |
| `selfcare_login.js` | My Portal (self-care) customer login |
| `crm_login.js` | Odoo CRM web login |
| `crm_landing_page.js` | CRM login page load test |
| `dashboard-100-users.js` | Simple page-load prototype |

### Common configuration variables

Each script exposes tunable constants at the top of the file:

| Variable | Description | Typical values |
|----------|-------------|------------------|
| `TOTAL_USERS` | Number of concurrent virtual users | `10`, `100`, `500`, `1000` |
| `VISIBLE_BROWSERS` | How many browsers run headed (for debugging) | `0` (headless load), `1` (watch one) |
| `STAGGER_MS` | Delay between starting each user (ms) | `50`–`1000` |
| `BASE_URL` / `TARGET_URL` | Environment URL | See [Environments](#environments) |
| `USERNAME` / `PASSWORD` | Login credentials | Set per environment |
| `PAGE_TIMEOUT` | Page load timeout (ms) | `60000`–`120000` |

Scripts print a summary on completion: success/failure counts and min/max/avg load times.

---

## Test Data Files

| File | Used By | Format |
|------|---------|--------|
| `radius_auth_users.csv` | `Radius_Auth_And_Accounting_Load_Test.jmx` | `username,password,mac` |
| `radius_users.csv` | `Radius Testing.jmx` | RADIUS user credentials |
| `mac_bulk_upload_onboard (1).csv` | `mac customer onboard.jmx` | Bulk MAC customer onboarding rows |
| `mac_customers.csv` | `bkash payment.jmx` | Customer usernames (one per line) |
| `auto_renewal_number.csv` | `Auto Renewal.jmx` | Reseller/customer IDs for auto-renewal |
| `all_ids_single_column.csv` | `Auto Renewal.jmx` | Single-column ID list |
| `ids_single_column.csv` | General ID list | Single-column IDs |
| `reseller_MMR26030035.csv` | Reseller-specific data | Reseller records |
| `UI_Based_Load_Testing_Live/users.json` | `associate_portal_login.js` | `{ "usernames": ["..."] }` |

> CSV files may contain real or production-like data. Treat them as sensitive and do not commit updated production datasets to public repositories.

---

## Running JMeter Tests

### GUI mode (development / debugging)

```bash
# Windows — adjust path to your JMeter installation
"C:\apache-jmeter-5.6.3\bin\jmeter.bat"

# Then: File → Open → select a .jmx file → Run (▶)
```

Disable **View Results Tree** listener before large runs—it consumes significant memory.

### Non-GUI mode (recommended for load runs)

```bash
jmeter -n -t "MC Login.jmx" -l results/mc_login_results.jtl -e -o results/mc_login_report
```

| Flag | Meaning |
|------|---------|
| `-n` | Non-GUI mode |
| `-t` | Test plan file |
| `-l` | Results file (JTL) |
| `-e` | Generate report dashboard after test |
| `-o` | Output folder for HTML report |

### Override thread count from CLI

```bash
jmeter -n -t "MC Login.jmx" -Jthreads=100 -Jrampup=30 -l results.jtl
```

Add **User Defined Variables** or reference `${__P(threads,1000)}` in the test plan to use `-J` properties.

### Distributed load (optional)

For very high load, use JMeter remote testing with multiple worker machines. See the [JMeter distributed testing guide](https://jmeter.apache.org/usermanual/remote-test.html).

---

## Running UI Tests

From the `UI_Based_Load_Testing_Live` directory:

```bash
# MC login + dashboard (10 users by default)
node mc_login_and_dashboard.js

# MC landing page load test
node mc_landing_page.js

# Associate portal (reads usernames from users.json)
node associate_portal_login.js

# Self-care portal login
node selfcare_login.js

# CRM login
node crm_login.js
```

### Tips for realistic load

- Set `VISIBLE_BROWSERS = 0` for all users during actual load runs.
- Reduce `STAGGER_MS` (e.g. `50`) to increase simultaneous pressure.
- Increase `TOTAL_USERS` gradually; monitor server CPU, memory, and DB connections.
- Run from a machine with sufficient RAM—each Chromium instance uses ~100–300 MB.

---

## Configuration Guide

### JMeter: update CSV paths

Several plans reference absolute Windows paths, for example:

```
E:/apache-jmeter-5.6.3/Load_Testing - Live/radius_auth_users.csv
```

After cloning, update each **CSV Data Set Config** element to point to your local copy of the data file.

### JMeter: credentials

Login samplers contain JSON bodies with username/password. Update these in JMeter before running against a new environment. Consider using:

- **User Defined Variables** for `${username}` and `${password}`
- **CSV Data Set Config** for multi-user scenarios
- **JMeter properties** (`-Jusername=...`) for CI/CD pipelines

### Playwright: switch environments

Scripts use commented blocks for staging vs production URLs. Uncomment the block for your target:

```javascript
// Production
const BASE_URL = "https://connect.mimebd.com";

// Staging (comment out production when using this)
// const BASE_URL = "https://mcstaging-connect.mimebd.com";
```

### Associate portal: multiple users

Edit `UI_Based_Load_Testing_Live/users.json`:

```json
{
  "usernames": [
    "MMR25040088",
    "MMR25040089"
  ]
}
```

---

## Environments

| Environment | API Host | UI Host | Notes |
|-------------|----------|---------|-------|
| **Production** | `api.mimebd.com` | `connect.mimebd.com` | Live MC |
| **Staging** | `mcstaging-api.mimebd.com` | `mcstaging-connect.mimebd.com` | Pre-production |
| **Test** | `testgateway.mimebd.com` | `testconnect.mimebd.com` | Test gateway / connect |
| **Internal** | `10.204.148.131` | — | On-prem / VPN required |
| **CRM** | — | `crm.mimebd.com` | Odoo CRM |
| **Associate** | — | `associate.mimebd.com` | Reseller portal |
| **Self-care** | — | `myportal.mimebd.com` | Customer portal |
| **RADIUS** | — | `10.204.148.135` | Auth/acct server |

Always verify which environment a test plan or script targets before execution.

---

## Results and Reporting

### JMeter

- **Summary Report** — Built-in listener; shows throughput, average response time, error rate.
- **Aggregate Report** — Per-label statistics across the test.
- **HTML Dashboard** — Generated with `-e -o` after non-GUI runs.
- **JTL files** — Raw results; import into Grafana, InfluxDB, or Blazemeter for advanced analysis.

### Playwright UI scripts

Scripts log per-user timings to stdout and print an aggregate summary:

```
=== UI Load Test Summary ===
Total Users Attempted: 100
Successful Logins: 98
Failed Logins: 2
Min Login+Dashboard Load: 3200 ms
Max Login+Dashboard Load: 18500 ms
Avg Login+Dashboard Load: 7100 ms
```

Redirect output to a file for later analysis:

```bash
node mc_login_and_dashboard.js > results/ui_run_2026-05-25.log 2>&1
```

---

## Troubleshooting

| Issue | Likely cause | Fix |
|-------|--------------|-----|
| CSV file not found in JMeter | Absolute path from another machine | Update CSV Data Set Config filename |
| 401 / 403 on API tests | Expired or wrong credentials | Update login sampler body or variables |
| RADIUS test fails | `radclient` not installed or wrong secret | Install FreeRADIUS tools; verify RADIUS shared secret |
| Playwright browser not found | Browsers not installed | Run `npx playwright install chromium` |
| UI tests timeout | Slow environment or low timeout values | Increase `PAGE_TIMEOUT` / `DASHBOARD_TIMEOUT` |
| Out of memory (JMeter) | Too many threads + listeners enabled | Run non-GUI; disable View Results Tree; add heap: `set HEAP=-Xms1g -Xmx4g` |
| Out of memory (Playwright) | Too many concurrent browsers | Lower `TOTAL_USERS` or run from multiple machines |

---

## Security Notes

- **Credentials** are embedded in some `.jmx` files and `.js` scripts. Replace with environment variables or secrets management before sharing or publishing.
- **CSV data files** may contain real customer or network identifiers. Restrict access and avoid committing production exports.
- **Load testing production** can impact live users. Obtain approval, schedule maintenance windows if needed, and start with low concurrency.
- Do not commit `.env` files, updated credential files, or result artifacts containing sensitive response data.

---

## Repository

- **GitHub:** [ShihabSaif/jmeter-load-testing-mime](https://github.com/ShihabSaif/jmeter-load-testing-mime)
- **JMeter version:** 5.6.3
- **UI stack:** Node.js, Playwright ^1.58.2

---

## Contributing

When adding new test plans or scripts:

1. Use relative or configurable paths instead of hard-coded absolute paths where possible.
2. Document default thread counts and target environments in the test plan name or comments.
3. Keep staging and production URLs in clearly labeled comment blocks (follow existing Playwright script patterns).
4. Do not commit production credentials or customer PII in test data files.
