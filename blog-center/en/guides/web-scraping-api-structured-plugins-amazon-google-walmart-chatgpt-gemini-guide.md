---
title: "Web Scraping API Structured Plugins Guide (2026): Clean JSON for Amazon, Google, YouTube, Walmart, Gemini & ChatGPT"
description: "Stop maintaining brittle HTML regex and CSS parsers. Learn how to call JoyProxy Web Scraping API structured plugins (/v1/fetch/plugin/*) and Async Queue jobs (/v1/fetch/async/jobs) for Amazon, Google SERP/Maps/Shopping, YouTube, Walmart, Gemini AI Mode, and ChatGPT—billed on HTTP 2xx success only."
category: guides
date: 2026-12-05
---

# Web Scraping API Structured Plugins Guide (2026): Clean JSON for Amazon, Google, YouTube, Walmart, Gemini & ChatGPT

Building a data pipeline for Amazon, Google SERPs, Walmart local inventory, or AI answer engines usually fails for the same boring reason: **your HTML parser breaks before your proxy pool does**.

A single silent DOM class rename on an Amazon Buy Box table, a Walmart store-selector cookie mismatch, or a Google Maps lazy-loaded review drawer can break downstream ETL jobs and LLM RAG pipelines overnight—leaving engineers burning hours updating BeautifulSoup or Cheerio selectors while still paying proxy bandwidth for unusable partial pages.

**[JoyProxy Web Scraping API](https://www.joyproxy.com/products/web-unblocker.html)** eliminates both proxy plumbing and fragile HTML parsing through **Structured Data Plugins** (`/v1/fetch/plugin/{platform}/{endpoint}`) and an **Async Queue API** (`/v1/fetch/async/jobs`). You submit a keyword, ASIN, ZIP code, or prompt with your **Scraping API Token**—and receive clean, schema-ready JSON billed **only on HTTP `2xx` success**.

---

## 1. Generic `/v1/fetch` vs. Structured Plugins vs. Rotating Proxies

Before wiring an integration, choose the right layer for the target job so you do not overpay or over-engineer:

| Integration Layer | Endpoint / Gateway | Output Format | Best Fit | Credit / Billing Model |
| :--- | :--- | :--- | :--- | :--- |
| **Structured Plugins** | `GET/POST https://api.joyproxy.com/v1/fetch/plugin/{platform}/{endpoint}` | Clean structured JSON (no HTML parser needed) | Amazon, Google SERP/Maps/Flights/Hotels/Shopping, YouTube, Walmart, Gemini AI Mode, ChatGPT | ~`1`–`25` credits per **successful** response (platform-tiered) |
| **Generic Web Scraping API** | `GET/POST https://api.joyproxy.com/v1/fetch` | Raw HTML / Markdown / JSON | Any custom domain, Shopify store, SPA, or niche SaaS directory | `1` credit (standard), `5` (`render=true`), `10` (`super=true`), `25` (both); `2xx` only |
| **Async Queue API** | `POST https://api.joyproxy.com/v1/fetch/async/jobs` | Batch job ID → task JSON/HTML | Tens of thousands of URLs or slow renders without hitting sync concurrency caps | Same per-success credit deduction; failed/timed-out tasks = `$0` |
| **Rotating Residential Proxies** | `gate.joyproxy.com:9001` | Raw TCP/HTTP/SOCKS5 tunnel | Custom Playwright/Scrapy stacks, proprietary protocols, or stateful multi-page sessions | Pay-per-GB from `$3.50/GB` (traffic never expires) |

> [!TIP] Try Live Endpoints Before Writing Code
> Every plugin uses the same **Scraping API Token** as `/v1/fetch`. You can test parameters and inspect real JSON payloads interactively inside **[API Center](https://www.joyproxy.com/admin-web-unblocker.html?view=playground)** (switch the API product tab to the target platform), or review the full **[Structured Data Plugins Documentation](https://www.joyproxy.com/help/getting-started/scraping-api/plugins)**.

---

## 2. Complete Structured Plugin Matrix & Parameter Guardrails

Every plugin request requires `token=YOUR_SCRAPING_TOKEN`. Input errors (`400`) and upstream failures are **never charged**.

### A. Amazon (`~1 credit` per success)
Ideal for catalog enrichment, Buy Box tracking, and marketplace price parity across regional storefronts (`us`, `de`, `jp`, `uk`, etc.):

| Endpoint | Returns | Required & Key Parameters |
| :--- | :--- | :--- |
| `/v1/fetch/plugin/amazon/pdp` | Product title, price, variants, rating, images | `asin=B08N5WRWNW&geocode=us` (optional `zipcode`) |
| `/v1/fetch/plugin/amazon/search` | Keyword search results & pagination | `q=wireless+earbuds&geocode=us` (optional `zipcode`) |
| `/v1/fetch/plugin/amazon/offer-listing` | Seller offers, fulfillment type & Buy Box | `asin=B08N5WRWNW&geocode=us` (optional `zipcode`) |

### B. Google Suite & Gemini AI Mode (`~10 credits` per success)
Covers search intelligence, local business lead generation, travel aggregation, and AI-citation monitoring (GEO / AI SEO):

| Endpoint | Returns | Required & Key Parameters |
| :--- | :--- | :--- |
| `/v1/fetch/plugin/google/search` | Organic SERP, ads, related queries | `q=best+laptops&gl=us&hl=en` (`google_domain`, `device`) |
| `/v1/fetch/plugin/google/search/ai-mode` | **Gemini** AI answer & cited source links | `q=how+to+learn+python` (`hl`, `gl`, `device`) |
| `/v1/fetch/plugin/google/maps/search` | Local business listings, address, phone, rating | `q=pizza+in+new+york` |
| `/v1/fetch/plugin/google/maps/place` | Full place entity details | `place_id` or `data_cid` |
| `/v1/fetch/plugin/google/maps/reviews` | Paginated place reviews | `data_id` or `place_id` |
| `/v1/fetch/plugin/google/news` | Google News headlines & topic streams | `q=technology&gl=us` |
| `/v1/fetch/plugin/google/trends` & `/trending` | Trends interest series & Trending Now | `q=openai&geo=US` / `geo=US&hours=24` |
| `/v1/fetch/plugin/google/flights` & `/hotels` | Flight offers & hotel listings | `departure_id`, `arrival_id`, `outbound_date` / `q`, `check_in_date`, `check_out_date` |
| `/v1/fetch/plugin/google/shopping` & `/play-store` | Shopping comparison & Play Store search | `q=wireless+headphones` / `q=weather` |

### C. YouTube (`~10 credits` per success)
- **`/v1/fetch/plugin/google/youtube`**: Searches YouTube videos and returns structured metadata (title, channel, view counts, duration, and pagination).
- **Guardrail**: Pass a search query `q` (for example `q=best+laptop+2025&hl=en&gl=us&device=desktop`), **not** a `v=` video ID. For deeper pages, pass `next_page_token` from the previous JSON response and optionally filter with `sp`.

### D. Walmart (`10 credits` per success)
Walmart pricing and shelf availability vary dramatically by local store. JoyProxy enforces strict store-scoping to prevent mixed-location results:
- **`/v1/fetch/plugin/walmart/search`** (`q=milk` + **exactly one** of `store=3081` or `zipcode=10001`).
- **`/v1/fetch/plugin/walmart/product`** (`item=18611919209` + **exactly one** of `store` or `zipcode`).
- **`/v1/fetch/plugin/walmart/store`**: Fetches any `walmart.com` or `walmart.ca` URL through a store-warmed session. On `walmart.com`, pass `zipcode` and `storeid` together or omit both; on `walmart.ca`, pass `storeid` only.

> [!WARNING] Common Walmart `400` Mistake
> On `/walmart/search` and `/walmart/product`, passing **both** `store` and `zipcode`—or omitting both—returns HTTP `400` (unbilled). Always pass **exactly one**.

### E. ChatGPT (`25 credits` per success)
- **`/v1/fetch/plugin/chatgpt/chat`**: Sends a one-shot prompt (`q`, required, max `1024` characters) to `chatgpt.com` with zero cookies, login state, or browser management required.
- Returns structured JSON with `output.markdown`, `output.html`, `sources`, and `tool_data`.
- Optional parameters: `model` (`auto`, `gpt-5`, `gpt-4o`), `geoCode` (locale signal, default `us`), `raw_sse=1`, and `shopping_placeholders=1`. Typical response latency is `3–15` seconds.

---

## 3. Production Python Pattern: Combining Plugins, Generic Fallback & Async Batch Jobs

In real production workflows, you often combine **structured plugins** (for Amazon/Google/Walmart/ChatGPT), **generic `/v1/fetch`** (for landing pages cited in SERPs or brand DTC sites), and **Async Queue jobs** (for large nightly catalogs).

Notice the strict parameter naming across endpoints:
* On generic `/v1/fetch` and `/plugin/chatgpt/chat`, authentication and country targeting use `token` and `geoCode` (case-sensitive).
* Inspect `X-JoyProxy-Fetch-Credits-Used` and `X-JoyProxy-Fetch-Credits-Remaining` headers to track unit economics in real time.

```python
import asyncio
import os
import httpx

API_BASE = "https://api.joyproxy.com"
SCRAPING_TOKEN = os.environ["JOYPROXY_SCRAPING_TOKEN"]

async def fetch_amazon_buybox(client: httpx.AsyncClient, asin: str, geocode: str = "us") -> dict:
    """Structured Amazon Offer Listing (~1 credit on HTTP 2xx)."""
    resp = await client.get(
        f"{API_BASE}/v1/fetch/plugin/amazon/offer-listing",
        params={"token": SCRAPING_TOKEN, "asin": asin, "geocode": geocode},
        timeout=30.0,
    )
    resp.raise_for_status()
    return {
        "asin": asin,
        "credits_used": resp.headers.get("X-JoyProxy-Fetch-Credits-Used"),
        "remaining": resp.headers.get("X-JoyProxy-Fetch-Credits-Remaining"),
        "data": resp.json(),
    }

async def check_ai_visibility(client: httpx.AsyncClient, prompt: str) -> dict:
    """Compare Gemini AI Mode (~10 credits) and ChatGPT (25 credits) citations."""
    gemini_task = client.get(
        f"{API_BASE}/v1/fetch/plugin/google/search/ai-mode",
        params={"token": SCRAPING_TOKEN, "q": prompt, "hl": "en", "gl": "us"},
        timeout=45.0,
    )
    chatgpt_task = client.get(
        f"{API_BASE}/v1/fetch/plugin/chatgpt/chat",
        params={"token": SCRAPING_TOKEN, "q": prompt, "model": "auto", "geoCode": "us"},
        timeout=45.0,
    )
    gemini_resp, chatgpt_resp = await asyncio.gather(gemini_task, chatgpt_task)
    gemini_resp.raise_for_status()
    chatgpt_resp.raise_for_status()
    return {
        "gemini": gemini_resp.json(),
        "chatgpt": chatgpt_resp.json(),
    }

async def fetch_cited_page(client: httpx.AsyncClient, target_url: str) -> str:
    """Generic /v1/fetch fallback for any cited source URL (uses token + geoCode)."""
    resp = await client.post(
        f"{API_BASE}/v1/fetch",
        json={
            "token": SCRAPING_TOKEN,
            "url": target_url,
            "geoCode": "us",
            "render": True,        # 5 credits; add super=True (25 total) only if WAF blocks
            "waitUntil": "networkidle2",
        },
        timeout=60.0,
    )
    resp.raise_for_status()
    return resp.text

async def submit_and_poll_async_batch(client: httpx.AsyncClient, urls: list[str]) -> list[dict]:
    """Use Async Queue API for large batches without hitting sync concurrency limits."""
    submit_resp = await client.post(
        f"{API_BASE}/v1/fetch/async/jobs",
        params={"token": SCRAPING_TOKEN},
        json={"tasks": [{"url": u, "geoCode": "us", "render": True} for u in urls]},
        timeout=30.0,
    )
    submit_resp.raise_for_status()
    job = submit_resp.json()
    job_id = job["job_id"]
    task_ids = job.get("task_ids", [])

    # Poll until completed (replace fixed cap with backoff in large production jobs)
    for _ in range(30):
        status_resp = await client.get(
            f"{API_BASE}/v1/fetch/async/jobs/{job_id}",
            params={"token": SCRAPING_TOKEN},
            timeout=20.0,
        )
        status_resp.raise_for_status()
        status_data = status_resp.json()
        if status_data.get("status") == "completed":
            break
        await asyncio.sleep(2.0)

    results = []
    for tid in task_ids:
        res = await client.get(
            f"{API_BASE}/v1/fetch/async/jobs/{job_id}/{tid}",
            params={"token": SCRAPING_TOKEN},
            timeout=30.0,
        )
        if res.status_code == 200:
            results.append({"task_id": tid, "body": res.text})
    return results

async def main() -> None:
    async with httpx.AsyncClient() as client:
        amazon_res = await fetch_amazon_buybox(client, "B08N5WRWNW")
        print("Amazon credits used:", amazon_res["credits_used"])
        ai_res = await check_ai_visibility(client, "best rotating residential proxies for python")
        print("ChatGPT markdown preview:", str(ai_res["chatgpt"].get("output", {}).get("markdown", ""))[:180])

if __name__ == "__main__":
    asyncio.run(main())
```

---

## 4. When to Use Plugins vs. Rotating Residential Proxies

Structured plugins and generic `/v1/fetch` handle anti-bot headers, TLS fingerprints, and headless rendering out of the box—which also makes them effortless to plug into AI orchestration pipelines as shown in our **[n8n, Dify, and LangChain Integration Guide](https://www.joyproxy.com/blog/guides/n8n-dify-langchain-proxy-scraping-api-guide/)** and **[AI Search, RAG & High-Concurrency SERP Crawling](https://www.joyproxy.com/blog/use-cases/ai-rag-serp-crawling-proxy-architecture/)**.

However, switch to **[Rotating Residential Proxies](https://www.joyproxy.com/products/proxy-residential.html)** (`gate.joyproxy.com:9001`, from `$3.50/GB`, non-expiring traffic) when you need:
- Direct Playwright/Puppeteer multi-step DOM interaction (clicking filters, scrolling infinite feeds, filling forms).
- Sticky sessions over raw HTTP/SOCKS5 tunnels using `-zone-resi-region-<iso2>-session-<id>-sessTime-<min>`.
- Full cost control on lightweight API JSON endpoints that do not require headless rendering—see **[Tavily & Firecrawl Alternatives: 5 Web Scraping APIs Compared](https://www.joyproxy.com/blog/guides/tavily-firecrawl-alternatives-web-scraping-apis/)** for side-by-side unit economics.

For full parameter references and queue behavior, keep the official **[Fetch Parameters & Credit Usage](https://www.joyproxy.com/help/getting-started/scraping-api/parameters)** and **[Async Queue API Docs](https://www.joyproxy.com/help/getting-started/scraping-api/async-api)** bookmarked.

---

## FAQ

### 1. Do Web Scraping API plugins use the same token as `/v1/fetch`?
Yes. All structured plugins (`/v1/fetch/plugin/*`), generic `/v1/fetch`, and `/v1/fetch/async/jobs` share your dedicated **Scraping API Token** found in the **[Web Scraping API Console](https://www.joyproxy.com/admin-web-unblocker.html?view=playground)** (kept separate from proxy endpoint extraction credentials).

### 2. How are credits billed if a plugin request fails or I send invalid parameters?
Credits are deducted **only when the endpoint returns HTTP `2xx` with valid data**. Input validation errors (`400`, such as passing both `store` and `zipcode` to Walmart), timeouts, and upstream failures are **never charged**. Credit packs start from `$5` and never expire, and you can pay with WeChat Pay (CNY) or 7-chain crypto (`USDT/USDC/TRX/BNB/ETH/SOL/BTC`) with no forced subscription.

### 3. Why did my Walmart plugin call return `400 Bad Request`?
`/v1/fetch/plugin/walmart/search` and `/v1/fetch/plugin/walmart/product` require **exactly one** of `store` (Walmart store ID) or `zipcode` (5-digit US ZIP). Passing both or neither triggers a `400` error (unbilled). For `/walmart/store` on `walmart.com`, pass `zipcode` and `storeid` together or omit both; on `walmart.ca`, pass `storeid` only.

### 4. Can I run structured plugins or large URL batches asynchronously?
Yes. Submit batches to `POST /v1/fetch/async/jobs?token=YOUR_SCRAPING_TOKEN` to queue tasks in the cloud without consuming synchronous concurrency limits. Poll `/v1/fetch/async/jobs/{job_id}` and retrieve completed payloads from `/v1/fetch/async/jobs/{job_id}/{task_id}`—again paying credits only for tasks that succeed.
