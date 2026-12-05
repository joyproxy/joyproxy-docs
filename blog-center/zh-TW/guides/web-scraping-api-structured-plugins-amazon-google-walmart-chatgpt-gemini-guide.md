---
title: "網頁擷取 API 結構化外掛實戰指南（2026）：Amazon、Google、YouTube、Walmart、Gemini 與 ChatGPT 一鍵直出 JSON"
description: "告別脆弱的 BeautifulSoup、正則與 CSS 選擇器維護地獄。詳解如何使用 JoyProxy 網頁擷取 API 結構化資料外掛（/v1/fetch/plugin/*）與非同步佇列（/v1/fetch/async/jobs），零解析程式碼取得 Amazon、Google SERP/Maps/Shopping、YouTube、Walmart、Gemini 與 ChatGPT 標準化 JSON，僅 HTTP 2xx 成功計費。"
category: guides
date: 2026-12-05
---

# 網頁擷取 API 結構化外掛實戰指南（2026）：Amazon、Google、YouTube、Walmart、Gemini 與 ChatGPT 一鍵直出 JSON

從事跨境電商選品、SERP 排名監控、Walmart 門市庫存追蹤或 AI 搜尋可見度（GEO）分析的技術團隊，多半不是先被代理 IP 池擊敗，而是先被**脆弱的 HTML 解析程式碼**拖垮。

只要 Amazon 微調 Buy Box 表格的 DOM 類別名稱、Walmart 更換門市 Cookie 驗證，或 Google Maps 評論區改版懶載入結構，原本穩定運作的 BeautifulSoup / Cheerio 腳本就會瞬間大面積失效——工程師不僅要連夜搶修正則與 CSS 選擇器，前面耗損的住宅代理流量與無頭瀏覽器算力也已經計費。

**[JoyProxy 網頁擷取 API](https://www.joyproxy.com/zh-TW/products/web-unblocker.html)** 透過內建的 **結構化資料外掛（Structured Data Plugins）**（`/v1/fetch/plugin/{platform}/{endpoint}`）與 **非同步佇列 API**（`/v1/fetch/async/jobs`），將「代理調度 + 反爬繞過 + 頁面解析」一步整合：您只需使用 **Scraping API Token** 傳入關鍵字、ASIN、美國郵遞區號或 Prompt，即可直接取得標準化 JSON，且**僅於 HTTP `2xx` 成功回傳時扣除積分**。

---

## 一、通用 `/v1/fetch`、結構化外掛與動態住宅代理如何選型？

在開始串接前，先依據任務性質選對層級，既能免去維護解析器的隱性工時，也能精準控制單筆採集成本：

| 串接層級 | 端點 / 閘道位址 | 回傳格式 | 適用情境 | 計費模式 |
| :--- | :--- | :--- | :--- | :--- |
| **結構化資料外掛** | `GET/POST https://api.joyproxy.com/v1/fetch/plugin/{platform}/{endpoint}` | 標準化 JSON（免手寫解析器） | Amazon、Google 全家桶、YouTube、Walmart、Gemini AI Mode、ChatGPT | 依平台約 `1`–`25` Credits/次，**僅成功計費** |
| **通用網頁擷取 API** | `GET/POST https://api.joyproxy.com/v1/fetch` | 原始 HTML / Markdown / JSON | 獨立品牌官網、Shopify、客製化目標站與 SPA 動態頁 | 標準 `1`、`render=true` `5`、`super=true` `10`、雙開 `25` Credits；僅 `2xx` 計費 |
| **非同步佇列 API** | `POST https://api.joyproxy.com/v1/fetch/async/jobs` | 批次 `job_id` → 輪詢任務結果 | 數萬級 URL 批次作業或長耗時渲染，不佔同步併發額度 | 與同步計費一致；失敗與逾時任務 `$0` |
| **動態住宅代理** | `gate.joyproxy.com:9001` | 原生 HTTP / SOCKS5 通道 | 自研 Playwright / Scrapy 多步互動與客製黏性工作階段 | 按實際 GB 計費，`$3.50/GB` 起，流量永久不過期 |

> [!TIP] 寫程式前先在控制台 Playground 實測
> 所有結構化外掛與通用 `/v1/fetch` 共用同一組 **Scraping API Token**。您可直接在 **[API 中心 Playground](https://www.joyproxy.com/admin-web-unblocker.html?view=playground)** 切換不同平台頁籤線上試跑並檢視實際 JSON 欄位，或先閱讀 **[結構化資料外掛 API 文件](https://www.joyproxy.com/help/zh/getting-started/scraping-api/plugins)**。

---

## 二、全平台外掛端點清單與參數防雷規範

所有外掛請求皆須帶入 `token=YOUR_SCRAPING_TOKEN`。參數驗證錯誤（`400`）與上游擷取失敗**皆不扣除積分**。

### 1. Amazon 外掛（約 `1 Credit` / 次）
適合跨站點跟賣報價（Buy Box）、商品詳情與關鍵字排名追蹤（支援 `us`、`de`、`jp` 等市場）：

| 端點 | 回傳欄位 | 核心參數 |
| :--- | :--- | :--- |
| `/v1/fetch/plugin/amazon/pdp` | 商品標題、價格、變體規格、評分、圖片 | `asin=B08N5WRWNW&geocode=us`（可選 `zipcode`） |
| `/v1/fetch/plugin/amazon/search` | 關鍵字搜尋結果與分頁 | `q=wireless+earbuds&geocode=us`（可選 `zipcode`） |
| `/v1/fetch/plugin/amazon/offer-listing` | 賣家報價清單、履約方式與 Buy Box | `asin=B08N5WRWNW&geocode=us`（可選 `zipcode`） |

### 2. Google 套件與 Gemini AI Mode（約 `10 Credits` / 次）
涵蓋傳統 SEO SERP、Google Maps 商家線索、機酒即時比價，以及 AI 搜尋引用追蹤（GEO）：

| 端點 | 回傳內容 | 核心參數 |
| :--- | :--- | :--- |
| `/v1/fetch/plugin/google/search` | SERP 自然搜尋、廣告與相關搜尋 | `q=best+laptops&gl=us&hl=en`（可選 `google_domain`、`device`） |
| `/v1/fetch/plugin/google/search/ai-mode` | **Gemini** AI 摘要回答與引用來源連結 | `q=how+to+learn+python`（可選 `hl`、`gl`、`device`） |
| `/v1/fetch/plugin/google/maps/search` | 商家列表、地址、電話與評分 | `q=pizza+in+new+york` |
| `/v1/fetch/plugin/google/maps/place` | 單一地點完整實體資訊 | `place_id` 或 `data_cid` |
| `/v1/fetch/plugin/google/maps/reviews` | 地點用戶評論（支援分頁） | `data_id` 或 `place_id` |
| `/v1/fetch/plugin/google/news` | Google 新聞頭條與主題流 | `q=technology&gl=us` |
| `/v1/fetch/plugin/google/trends` & `/trending` | 搜尋趨勢序列與當日熱門趨勢 | `q=openai&geo=US` / `geo=US&hours=24` |
| `/v1/fetch/plugin/google/flights` & `/hotels` | 即時航班報價與飯店房價清單 | `departure_id`、`arrival_id`、`outbound_date` / `q`、`check_in_date`、`check_out_date` |
| `/v1/fetch/plugin/google/shopping` & `/play-store` | Google Shopping 比價與 Play 商店搜尋 | `q=wireless+headphones` / `q=weather` |

### 3. YouTube 外掛（約 `10 Credits` / 次）
- **`/v1/fetch/plugin/google/youtube`**：依關鍵字擷取 YouTube 影片搜尋結果（標題、頻道、觀看次數、片長與分頁資訊）。
- **參數提醒**：請傳入搜尋關鍵字 `q`（例如 `q=best+laptop+2025&hl=en&gl=us&device=desktop`），**切勿傳入 `v=` 影片 ID**。翻頁時傳入上一頁回傳的 `next_page_token`，並可搭配 `sp` 進行排序或條件篩選。

### 4. Walmart 外掛（`10 Credits` / 次）
Walmart 的庫存與售價高度取決於當地門市，因此外掛對門市參數採取嚴格校驗：
- **`/v1/fetch/plugin/walmart/search`**：`q=milk` + **必須且只能填寫一項** `store=3081` 或 `zipcode=10001`。
- **`/v1/fetch/plugin/walmart/product`**：`item=18611919209` + **必須且只能填寫一項** `store` 或 `zipcode`。
- **`/v1/fetch/plugin/walmart/store`**：透過門市工作階段擷取任意 `walmart.com` / `walmart.ca` 頁面。`walmart.com` 須將 `zipcode` 與 `storeid` 成對傳入或同時省略；`walmart.ca` 僅傳 `storeid`。

> [!WARNING] 最常見的 Walmart `400` 錯誤原因
> 在 `/walmart/search` 與 `/walmart/product` 中，若**同時傳入** `store` 與 `zipcode`，或**兩項皆未提供**，API 將直接回傳 `400`（不計費）。請務必嚴格二選一。

### 5. ChatGPT 外掛（`25 Credits` / 次）
- **`/v1/fetch/plugin/chatgpt/chat`**：向 `chatgpt.com` 發送單次 Prompt（`q` 必填，上限 `1024` 字元），無須維護登入狀態或帳號 Cookie。
- 回傳結構化 JSON 包含 `output.markdown`、`output.html`、`sources`（引用來源）與 `tool_data`。
- 選填參數：`model`（`auto`、`gpt-5`、`gpt-4o`）、`geoCode`（地區語言訊號，預設 `us`）、`raw_sse=1`、`shopping_placeholders=1`。典型回應時間約 `3–15` 秒。

---

## 三、工程實戰範例：外掛聯動 + 通用 `/v1/fetch` 補抓 + 非同步批次佇列

在生產級資料管線中，常見架構會同時結合**結構化外掛**（採集 Amazon、Google、Walmart、Gemini、ChatGPT）、**通用 `/v1/fetch`**（深抓 AI 引用來源網頁全文），以及**非同步佇列 `/v1/fetch/async/jobs`**（處理夜間大型批次任務）。

請特別留意嚴格的參數命名規範：
* 呼叫通用 `https://api.joyproxy.com/v1/fetch` 與 `chatgpt/chat` 時，認證與國家參數嚴格使用 `token` 與 `geoCode`（區分大小寫）。
* 每次成功回應後，可讀取標頭 `X-JoyProxy-Fetch-Credits-Used` 與 `X-JoyProxy-Fetch-Credits-Remaining` 即時核算單位成本。

```python
import asyncio
import os
import httpx

API_BASE = "https://api.joyproxy.com"
SCRAPING_TOKEN = os.environ["JOYPROXY_SCRAPING_TOKEN"]

async def fetch_amazon_buybox(client: httpx.AsyncClient, asin: str, geocode: str = "us") -> dict:
    """結構化擷取 Amazon 賣家報價與 Buy Box（成功約消耗 1 Credit）。"""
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
    """併發監測 Gemini AI Mode（約 10 Credits）與 ChatGPT（25 Credits）的品牌引用表現。"""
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
    """通用 /v1/fetch 補抓引用來源網頁（規範使用 token 與 geoCode）。"""
    resp = await client.post(
        f"{API_BASE}/v1/fetch",
        json={
            "token": SCRAPING_TOKEN,
            "url": target_url,
            "geoCode": "us",
            "render": True,        # 5 Credits；僅遇強 WAF 封鎖時再疊加 super=True（共 25 Credits）
            "waitUntil": "networkidle2",
        },
        timeout=60.0,
    )
    resp.raise_for_status()
    return resp.text

async def submit_and_poll_async_batch(client: httpx.AsyncClient, urls: list[str]) -> list[dict]:
    """使用非同步佇列 API 執行批次任務，不佔用同步併發配額。"""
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

    for _ in range(30):
        status_resp = await client.get(
            f"{API_BASE}/v1/fetch/async/jobs/{job_id}",
            params={"token": SCRAPING_TOKEN},
            timeout=20.0,
        )
        status_resp.raise_for_status()
        if status_resp.json().get("status") == "completed":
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
        print("Amazon 本次消耗積分:", amazon_res["credits_used"])
        ai_res = await check_ai_visibility(client, "best rotating residential proxies for python")
        print("ChatGPT Markdown 預覽:", str(ai_res["chatgpt"].get("output", {}).get("markdown", ""))[:180])

if __name__ == "__main__":
    asyncio.run(main())
```

---

## 四、何時該使用結構化外掛，何時改回動態住宅代理？

對於需要快速整合自動化流程或 AI 搜尋 RAG 系統的團隊，結構化外掛與 `/v1/fetch` 可直接嵌入主流編排平台，完整實作可參閱 **[n8n、Dify 與 LangChain 代理及擷取 API 設定實戰](https://www.joyproxy.com/blog/zh-TW/guides/n8n-dify-langchain-proxy-scraping-api-guide/)** 與 **[AI 搜尋（RAG）與高併發 SERP 擷取架構](https://www.joyproxy.com/blog/zh-TW/use-cases/ai-rag-serp-crawling-proxy-architecture/)**；若想比較不同擷取 API 的單位成本差異，亦可參考 **[5 款適合 AI Agent 的網頁資料擷取 API 評測](https://www.joyproxy.com/blog/zh-TW/guides/tavily-firecrawl-alternatives-web-scraping-apis/)**。

若您的業務符合以下三種情況，則建議切換至 **[動態住宅代理](https://www.joyproxy.com/zh-TW/products/proxy-residential.html)**（`gate.joyproxy.com:9001`，`$3.50/GB` 起，流量永久不過期）：
1. 必須在 Playwright / Puppeteer 中進行連續點擊、捲動瀑布流或複雜表單互動；
2. 需透過 `-zone-resi-region-<iso2>-session-<id>-sessTime-<min>` 自行維護原生 HTTP / SOCKS5 黏性工作階段；
3. 目標屬於輕量開放 JSON API、無須無頭渲染，直接依 KB 計費會比按次扣積分更具性價比。

更多參數細節與佇列狀態規範，建議收藏官方 **[擷取參數與積分用量文件](https://www.joyproxy.com/help/zh/getting-started/scraping-api/parameters)** 與 **[非同步佇列 API 文件](https://www.joyproxy.com/help/zh/getting-started/scraping-api/async-api)**。

---

## 常見問題（FAQ）

### 1. 結構化資料外掛與通用 `/v1/fetch` 使用同一組 Token 嗎？
是的。所有結構化外掛（`/v1/fetch/plugin/*`）、通用 `/v1/fetch` 以及 `/v1/fetch/async/jobs` 皆共用同一組 **Scraping API Token**（可在 **[網頁擷取 API 控制台](https://www.joyproxy.com/admin-web-unblocker.html?view=playground)** 檢視與輪換），並與代理端點擷取憑證獨立隔離。

### 2. 若外掛呼叫失敗或參數傳錯，會扣除積分嗎？
不會。JoyProxy 網頁擷取 API **僅在回傳 HTTP `2xx` 且內容有效時扣除積分**。參數驗證錯誤（`400`）、逾時或目標站未成功回傳的請求均不計費。積分包 `$5` 起購且永久不過期，支援微信人民幣直付與 7 鏈加密貨幣（`USDT/USDC/TRX/BNB/ETH/SOL/BTC`），無強制訂閱。

### 3. 為什麼呼叫 Walmart 外掛時收到 `400 Bad Request`？
`/v1/fetch/plugin/walmart/search` 與 `/v1/fetch/plugin/walmart/product` 規定 `store`（門市 ID）與 `zipcode`（5 位美國郵遞區號）**必須且只能擇一提供**；同時傳入或全部省略都會觸發 `400` 驗證錯誤（不計費）。若是 `/walmart/store` 端點，`walmart.com` 須成對提供 `zipcode` 與 `storeid`（或同時省略），`walmart.ca` 則僅傳 `storeid`。

### 4. 結構化外掛或大量 URL 批次擷取是否支援非同步佇列？
支援。您可將批次任務提交至 `POST /v1/fetch/async/jobs?token=YOUR_SCRAPING_TOKEN`，由雲端非同步佇列平滑排程並避開同步併發限制；隨後輪詢 `/v1/fetch/async/jobs/{job_id}` 並於 `/v1/fetch/async/jobs/{job_id}/{task_id}` 取得結果，同樣僅針對成功完成的任務扣分。
