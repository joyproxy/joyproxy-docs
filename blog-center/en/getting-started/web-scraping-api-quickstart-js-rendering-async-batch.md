---
title: "Web Scraping API Quickstart (2026): JS Rendering, Sticky Sessions & Async Batch Jobs Without Managing Proxies"
description: "Stop fighting blank React pages, Cloudflare checks, and proxy rotation boilerplate. Learn how to fetch dynamic pages with JoyProxy Web Scraping API—using token, geoCode, render=true, waitSelector, sessionId, and the Async Batch Queue—while paying only for HTTP 2xx responses."
category: getting-started
date: 2026-12-25
---

# Web Scraping API Quickstart (2026): JS Rendering, Sticky Sessions & Async Batch Jobs Without Managing Proxies

If you have ever built a data pipeline or price monitor from scratch, the pattern feels familiar: your first `curl` or Python `requests.get()` script works on Monday, returns an empty `<div id="root"></div>` on Tuesday because the site loads data via JavaScript, and hits `403` or `429` blocks by Wednesday.

At that point, you have two clean architectural paths:

1. **Manage proxies and headless browsers yourself** (great when you need interactive Playwright clicks or custom login automation—see our [Python, Node.js, and Curl proxy quickstart](https://www.joyproxy.com/blog/getting-started/quickstart-proxy-python-nodejs-curl)).
2. **Offload proxy routing, browser rendering, and retries to a managed fetch endpoint** so your code makes one standard HTTP request and receives ready-to-parse HTML.

This quickstart walks through the second path using **[JoyProxy Web Scraping API](https://www.joyproxy.com/products/web-unblocker.html)** (`https://api.joyproxy.com/v1/fetch`). You will learn how to test requests visually before writing code, pick the cheapest parameter mode that gets a clean `200 OK`, keep a consistent exit IP with `sessionId`, and submit large URL lists to the **Async Batch Queue** without hitting timeout or concurrency walls.

---

## 1. Raw Proxies vs. Web Scraping API: Which One Fits Your Task?

Before writing code, decide whether you actually want to manage proxy tunnels yourself:

| What You Need to Do | Best-Fit Approach | Why It Works | Pricing Model |
| :--- | :--- | :--- | :--- |
| **Fetch HTML from dynamic SPAs, product pages, or anti-bot sites with one API call** | **[Web Scraping API](https://www.joyproxy.com/products/web-unblocker.html)** (`api.joyproxy.com/v1/fetch`) | Handles exit rotation, browser fingerprints, and cloud JS rendering on the server | Credit packs from **$5 / 50K credits**, **never expire**, charged **only on HTTP 2xx success** |
| **Run your own Playwright/Scrapy code with full click/scroll control** | **[Rotating Residential Proxies](https://www.joyproxy.com/products/proxy-residential.html)** (`gate.joyproxy.com:9001`) | Full control over browser scripts, per-request or sticky sessions up to 1,440 min | From **$3.50/GB**, **traffic never expires** |

If your main goal is *"give me the rendered HTML of these URLs cleanly,"* Web Scraping API eliminates proxy pool plumbing completely. You can also test packs with **no forced monthly subscription** via cards, WeChat Pay (CNY), or 7-chain crypto (`USDT/USDC/TRX/BNB/ETH/SOL/BTC`), with +10% / +20% / +30% permanent top-up bonuses on the **[Pricing page](https://www.joyproxy.com/pricing.html)**.

---

## 2. Step 1: Test Visually in API Center & Copy Your Token

You do not need to touch an IDE to see how a target site behaves.

1. Sign in to the JoyProxy console, open **[Purchase Proxies](https://www.joyproxy.com/admin-purchase.html)** → **Web Scraping API**, and grab a starter pack (for example **$5 / 50K credits**). Credits never expire.
2. Open **[Web Scraping API](https://www.joyproxy.com/admin-web-unblocker.html)** → **API Center** tab.
3. Copy your **Scraping API Token**.
   * **Note**: This token is strictly scoped to Web Scraping API—it cannot place proxy orders or change your account balance. If it is ever exposed in logs, click **Rotate** in API Center to invalidate the old token immediately.
4. Enter a **Target URL**, toggle optional flags (`render`, `super`, `geoCode`), and click **Send request** to inspect the returned HTML, HTTP status, and exact credits consumed.

For a walkthrough of every console field, see the **[Web Scraping API Quick Start docs](https://www.joyproxy.com/help/getting-started/scraping-api/quick-start)**.

---

## 3. Step 2: Follow the 4-Tier Escalation Ladder (Don't Overpay Credits)

A common mistake is turning on every heavyweight flag (`render=true` + `super=true`) on every URL. Since credits scale with infrastructure work, always test from the lightest tier upward and move up only when a response comes back empty or blocked:

| Tier | Parameters to Pass | Credits (2xx Only) | When to Use It |
| :--- | :--- | :--- | :--- |
| **1. Standard** | `token`, `url` (+ optional `geoCode`) | **1 credit** | Plain HTML pages, sitemaps, RSS feeds, and public JSON APIs |
| **2. JS Rendering** | Add `render=true` | **5 credits** | React, Vue, Next.js, or Angular pages where initial HTML shows loading spinners or empty containers |
| **3. High-Trust Exit** | Add `super=true` | **10 credits** | Sites that return `403` or CAPTCHA walls to datacenter exits even when HTML is static |
| **4. Full Render + Residential** | Add `super=true` & `render=true` | **25 credits** | Strict e-commerce, travel, or search targets needing both residential/mobile exits and a cloud browser |

> [!TIP]
> **Success-Only Billing**: Credits are deducted **only** when the API returns HTTP `2xx` with valid content. Target `5xx` errors, timeouts, connection blocks, and `400 / 401 / 429 / 502` responses cost **0 credits**. Check `X-JoyProxy-Fetch-Credits-Used` and `X-JoyProxy-Fetch-Credits-Remaining` in every response header to monitor spend in real time.

---

## 4. Step 3: Working Code Examples (cURL, Python & Node.js)

Every call to `https://api.joyproxy.com/v1/fetch` supports both `GET` query parameters and `POST` JSON bodies. Always pass `token` for authentication and `geoCode` (ISO 2-letter code like `us`, `gb`, `jp`, `de`) for country targeting.

### A. Quick `cURL` Test With Country Targeting

```bash
# Standard fetch through a US exit (1 credit on HTTP 200)
curl -i "https://api.joyproxy.com/v1/fetch?token=YOUR_SCRAPING_TOKEN&url=https%3A%2F%2Fexample.com&geoCode=us"
```

### B. Python (`requests`): Render a JS Page & Wait for a CSS Selector

When a page loads product prices asynchronously after initial page load, pair `render=true` with `waitSelector` (or `waitUntil=networkidle2` / `customWait=2000`) so the API waits until your target element actually exists in the DOM:

```python
import requests

API_URL = "https://api.joyproxy.com/v1/fetch"

payload = {
    "token": "YOUR_SCRAPING_TOKEN",
    "url": "https://example.com/products",
    "geoCode": "us",
    "render": True,
    "waitSelector": ".product-price",
    "waitUntil": "networkidle2",
}

resp = requests.post(API_URL, json=payload, timeout=60)
print("HTTP status:", resp.status_code)
print("Credits used:", resp.headers.get("X-JoyProxy-Fetch-Credits-Used"))
print("Credits left:", resp.headers.get("X-JoyProxy-Fetch-Credits-Remaining"))

if resp.ok:
    html = resp.text
    print("HTML bytes:", len(html))
```

### C. Node.js (`fetch`): Multi-Step Sticky Session (`sessionId`) + Custom Headers

If you are paginating search results or carrying cookies across two requests, pass the same `sessionId` string to reuse the same exit IP for roughly **10 minutes**:

```javascript
const response = await fetch("https://api.joyproxy.com/v1/fetch", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    token: "YOUR_SCRAPING_TOKEN",
    url: "https://example.com/catalog?page=2",
    geoCode: "de",
    super: true,
    sessionId: "catalog_job_42",
    customHeaders: {
      "Accept-Language": "de-DE,de;q=0.9"
    }
  })
});

console.log("Status:", response.status);
console.log("Credits used:", response.headers.get("X-JoyProxy-Fetch-Credits-Used"));
const html = await response.text();
console.log("Length:", html.length);
```

You can also target an entire continent with `regionalGeoCode` (`na`, `eu`, `as`, `sa`, `af`, `oc`) instead of a single country. See the **[Fetch parameters reference](https://www.joyproxy.com/help/getting-started/scraping-api/parameters)** and **[Web Scraping API Documentation](https://www.joyproxy.com/admin-unblocker-documentation.html)** for the full parameter table.

---

## 5. Step 4: Scale Batch Jobs Without `429` Errors Using the Async Queue

Your pack tier sets a synchronous concurrency cap (for example, 5 concurrent in-flight requests on the `$5` pack). If you fire 200 synchronous requests at once, extra calls return `429 Too Many Requests`.

For large URL lists or slow JS pages, switch to the **[Async Queue API](https://www.joyproxy.com/help/getting-started/scraping-api/async-api)**:
* Submitting a job does **not** count against your synchronous concurrency limit.
* Credits are **not** pre-charged on submission—you still pay only when individual tasks succeed.

```python
import time
import requests

TOKEN = "YOUR_SCRAPING_TOKEN"
BASE = "https://api.joyproxy.com/v1/fetch/async/jobs"

# 1. Submit a batch job (each task can set its own render/super/geoCode flags)
submit = requests.post(
    f"{BASE}?token={TOKEN}",
    json={
        "tasks": [
            {"url": "https://example.com/item-1", "render": True, "geoCode": "us"},
            {"url": "https://example.com/item-2", "super": True, "geoCode": "gb"},
        ]
    },
    timeout=30,
)
submit.raise_for_status()
job = submit.json()
job_id = job["job_id"]
print("Submitted job:", job_id)

# 2. Poll job progress until completed
while True:
    status_resp = requests.get(f"{BASE}/{job_id}?token={TOKEN}", timeout=30)
    status_resp.raise_for_status()
    info = status_resp.json()
    if info.get("status") == "completed":
        break
    time.sleep(3)

# 3. Download completed task results
for task in info.get("tasks", []):
    task_id = task["task_id"]
    result = requests.get(f"{BASE}/{job_id}/{task_id}?token={TOKEN}", timeout=30)
    print(task_id, result.status_code, len(result.text))
```

---

## 6. Quick Troubleshooting: 3 Errors You Might See

* **`401 Invalid Token`**: Verify you copied the **Scraping API Token** from the Web Scraping API console—not your proxy username/password or OpenAPI Master Token.
* **`402 Insufficient Credits`**: Your credit pack is empty; top up in **Purchase Proxies** → **Web Scraping API**.
* **`429 Too Many Requests`**: Synchronous in-flight requests exceeded your pack's concurrency limit. Limit your local worker semaphore, or switch batch workloads to `/v1/fetch/async/jobs`.

If you also want pre-parsed JSON instead of raw HTML for Amazon, Google Search, YouTube, Walmart, ChatGPT, or Gemini, check our **[Web Scraping API Structured Plugins Guide](https://www.joyproxy.com/blog/guides/web-scraping-api-structured-plugins-amazon-google-walmart-chatgpt-gemini-guide)**. And if you are debugging blocks on your own proxy-based scripts, keep our **[5-Step 403/429 Troubleshooting Checklist](https://www.joyproxy.com/blog/guides/fix-403-429-captcha-slow-proxy-troubleshooting-checklist)** handy.

---

## FAQ

### 1. Do I pay credits if the target website blocks my request or times out?
No. JoyProxy Web Scraping API only deducts credits when the fetch returns HTTP `2xx` with valid content. Target `5xx` errors, timeouts, failed anti-bot attempts, and `400 / 401 / 429 / 502` responses consume **0 credits**.

### 2. When should I use `render=true` versus `super=true`?
Use `render=true` (5 credits) when a page loads cleanly in a real browser but returns empty skeleton HTML to a normal HTTP client because content is rendered by React, Vue, or client-side JavaScript. Use `super=true` (10 credits) when the page rejects datacenter IPs with `403` or CAPTCHAs. Combine both (`25 credits`) only for strict sites that require residential/mobile IPs *and* browser JavaScript execution.

### 3. How long does a `sessionId` sticky session keep the same IP?
Passing the same `sessionId` string across requests keeps the same exit IP for approximately **10 minutes**, which is helpful for multi-page pagination or maintaining session state across sequential calls.

### 4. Does the Async Queue API (`POST /v1/fetch/async/jobs`) consume my sync concurrency limit?
No. Async jobs are queued and processed in the cloud separately from synchronous `/v1/fetch` concurrency slots, making the async endpoint ideal for batch crawling thousands of URLs without triggering `429` concurrency errors.

### 5. Do Web Scraping API credits expire?
No. Purchased credit packs never expire, and your concurrency tier stays active at the level of your highest purchased pack while you hold a positive credit balance.
