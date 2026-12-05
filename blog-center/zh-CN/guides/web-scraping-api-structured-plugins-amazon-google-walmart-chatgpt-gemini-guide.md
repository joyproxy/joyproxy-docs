---
title: "网页抓取 API 结构化插件实战指南（2026）：Amazon、Google、YouTube、Walmart、Gemini 与 ChatGPT 一键直出 JSON"
description: "告别易碎的 BeautifulSoup、正则与 CSS 选择器维护地狱。详解如何使用 JoyProxy 网页抓取 API 结构化数据插件（/v1/fetch/plugin/*）与异步队列（/v1/fetch/async/jobs），零解析代码获取 Amazon、Google SERP/Maps/Shopping、YouTube、Walmart、Gemini 与 ChatGPT 标准化 JSON，仅 HTTP 2xx 成功扣费。"
category: guides
date: 2026-12-05
---

# 网页抓取 API 结构化插件实战指南（2026）：Amazon、Google、YouTube、Walmart、Gemini 与 ChatGPT 一键直出 JSON

做跨境电商选品、SERP 监控、Walmart 门店库存追踪或 AI 搜索可见度（GEO）监测的团队，往往不是先死在代理 IP 池上，而是先被**易碎的 HTML 解析代码**拖垮。

只要 Amazon 改一次 Buy Box 表格的 DOM 类名、Walmart 换一套门店 Cookie 校验，或者 Google Maps 评论区调整懒加载结构，原本跑得好好的 BeautifulSoup / Cheerio 脚本就会大面积报错——工程师不仅要连夜修正则和 CSS 选择器，前面浪费的住宅代理流量和无头浏览器算力也已经扣了费。

**[JoyProxy 网页抓取 API](https://www.joyproxy.com/zh-CN/products/web-unblocker.html)** 通过内置的 **结构化数据插件（Structured Data Plugins）**（`/v1/fetch/plugin/{platform}/{endpoint}`）与 **异步队列 API**（`/v1/fetch/async/jobs`），把「代理调度 + 反爬绕过 + 页面解析」一步封装：你只需用 **Scraping API Token** 传入关键词、ASIN、美国邮编或 Prompt，即可直接拿到结构化 JSON，且**仅在 HTTP `2xx` 成功返回时扣除积分**。

---

## 一、通用 `/v1/fetch`、结构化插件与动态住宅代理如何选型？

在写接入代码前，先按业务目标选对接入层级，既能省去维护解析器的成本，也能把预算花在刀刃上：

| 接入层级 | 端点 / 网关地址 | 返回结果 | 适用场景 | 计费方式 |
| :--- | :--- | :--- | :--- | :--- |
| **结构化数据插件** | `GET/POST https://api.joyproxy.com/v1/fetch/plugin/{platform}/{endpoint}` | 标准化 JSON（无需手写解析器） | Amazon、Google 全家桶、YouTube、Walmart、Gemini AI Mode、ChatGPT | 按平台约 `1`–`25` Credits/次，**仅成功扣费** |
| **通用网页抓取 API** | `GET/POST https://api.joyproxy.com/v1/fetch` | 原始 HTML / Markdown / JSON | 独立站、Shopify、任意自定义站点与 SPA 动态页 | 标准 `1`、`render=true` `5`、`super=true` `10`、双开 `25` Credits；仅 `2xx` 扣费 |
| **异步队列 API** | `POST https://api.joyproxy.com/v1/fetch/async/jobs` | 批次 `job_id` → 轮询任务结果 | 数万级 URL 批处理或耗时渲染，不占同步并发配额 | 与同步计费一致；失败与超时任务 `$0` |
| **动态住宅代理** | `gate.joyproxy.com:9001` | 原始 HTTP / SOCKS5 隧道 | 自研 Playwright / Scrapy 多步交互与自定义粘性会话 | 按实际 GB 计费，`$3.50/GB` 起，流量永久不过期 |

> [!TIP] 写代码前先在控制台 Playground 试跑
> 所有结构化插件与通用 `/v1/fetch` 共用同一个 **Scraping API Token**。你可以直接在 **[API 中心 Playground](https://www.joyproxy.com/admin-web-unblocker.html?view=playground)** 切换不同平台页签在线试跑并查看真实 JSON 返回结构，或先通读 **[结构化数据插件 API 文档](https://www.joyproxy.com/help/zh/getting-started/scraping-api/plugins)**。

---

## 二、全平台插件端点清单与防踩坑参数规范

所有插件调用均需携带 `token=YOUR_SCRAPING_TOKEN`。入参校验错误（`400`）与上游抓取失败**均不扣除积分**。

### 1. Amazon 插件（约 `1 Credit` / 次）
适合多站点跟卖报价（Buy Box）、商品详情与搜索排名追踪（支持 `us`、`de`、`jp` 等站点）：

| 端点 | 返回字段 | 核心参数 |
| :--- | :--- | :--- |
| `/v1/fetch/plugin/amazon/pdp` | 商品标题、价格、变体、评分、主图 | `asin=B08N5WRWNW&geocode=us`（可选 `zipcode`） |
| `/v1/fetch/plugin/amazon/search` | 关键词搜索列表与分页 | `q=wireless+earbuds&geocode=us`（可选 `zipcode`） |
| `/v1/fetch/plugin/amazon/offer-listing` | 卖家报价列表、FBA/FBM 与 Buy Box | `asin=B08N5WRWNW&geocode=us`（可选 `zipcode`） |

### 2. Google 套件与 Gemini AI Mode（约 `10 Credits` / 次）
覆盖传统 SEO SERP、Google Maps 商业线索、机酒实时比价以及 AI 搜索引用监测（GEO）：

| 端点 | 返回内容 | 核心参数 |
| :--- | :--- | :--- |
| `/v1/fetch/plugin/google/search` | SERP 自然排名、广告与相关搜索 | `q=best+laptops&gl=us&hl=en`（可选 `google_domain`、`device`） |
| `/v1/fetch/plugin/google/search/ai-mode` | **Gemini** AI 回答摘要与引用来源链接 | `q=how+to+learn+python`（可选 `hl`、`gl`、`device`） |
| `/v1/fetch/plugin/google/maps/search` | 商家列表、地址、电话与评分 | `q=pizza+in+new+york` |
| `/v1/fetch/plugin/google/maps/place` | 单个地点完整实体详情 | `place_id` 或 `data_cid` |
| `/v1/fetch/plugin/google/maps/reviews` | 地点用户评论（支持分页） | `data_id` 或 `place_id` |
| `/v1/fetch/plugin/google/news` | Google 新闻头条与主题流 | `q=technology&gl=us` |
| `/v1/fetch/plugin/google/trends` & `/trending` | 搜索趋势曲线与当日热门榜单 | `q=openai&geo=US` / `geo=US&hours=24` |
| `/v1/fetch/plugin/google/flights` & `/hotels` | 实时航班报价与酒店房态价格 | `departure_id`、`arrival_id`、`outbound_date` / `q`、`check_in_date`、`check_out_date` |
| `/v1/fetch/plugin/google/shopping` & `/play-store` | Google Shopping 比价与 Play 商店搜索 | `q=wireless+headphones` / `q=weather` |

### 3. YouTube 插件（约 `10 Credits` / 次）
- **`/v1/fetch/plugin/google/youtube`**：按关键词抓取 YouTube 视频搜索结果（标题、频道、播放量、时长与分页信息）。
- **参数红线**：请传入搜索关键词 `q`（如 `q=best+laptop+2025&hl=en&gl=us&device=desktop`），**不要传入 `v=` 视频 ID**。翻页时传入上一次返回的 `next_page_token`，并可配合 `sp` 做排序筛选。

### 4. Walmart 插件（`10 Credits` / 次）
Walmart 的商品库存与售价高度绑定具体门店，因此插件严格校验门店定位参数：
- **`/v1/fetch/plugin/walmart/search`**：`q=milk` + **必须且只能填一项** `store=3081` 或 `zipcode=10001`。
- **`/v1/fetch/plugin/walmart/product`**：`item=18611919209` + **必须且只能填一项** `store` 或 `zipcode`。
- **`/v1/fetch/plugin/walmart/store`**：通过门店会话抓取任意 `walmart.com` / `walmart.ca` 链接。`walmart.com` 需将 `zipcode` 与 `storeid` 成对填写或同时省略；`walmart.ca` 仅填 `storeid`。

> [!WARNING] 最常见的 Walmart `400` 报错原因
> 在 `/walmart/search` 和 `/walmart/product` 中，如果**同时传入** `store` 与 `zipcode`，或**两项都不传**，接口会直接返回 `400`（不扣积分）。务必严格二选一。

### 5. ChatGPT 插件（`25 Credits` / 次）
- **`/v1/fetch/plugin/chatgpt/chat`**：向 `chatgpt.com` 发送一次性 Prompt（`q` 必填，上限 `1024` 字符），无需自建账号 Cookie 或登录态。
- 返回结果包含结构化的 `output.markdown`、`output.html`、`sources`（引用来源）与 `tool_data`。
- 可选参数：`model`（`auto`、`gpt-5`、`gpt-4o`）、`geoCode`（地区语言信号，默认 `us`）、`raw_sse=1`、`shopping_placeholders=1`。典型响应耗时 `3–15` 秒。

---

## 三、工程实战代码：插件联动 + 通用 `/v1/fetch` 兜底 + 异步批处理队列

在真实生产架构中，常见流水线会同时串联**结构化插件**（采集 Amazon、Google、Walmart、Gemini、ChatGPT）、**通用 `/v1/fetch`**（深挖引用来源网页全文），以及**异步队列 `/v1/fetch/async/jobs`**（跑大批量夜间任务）。

请务必注意统一的参数校验规范：
* 调用通用 `https://api.joyproxy.com/v1/fetch` 与 `chatgpt/chat` 时，认证与国家参数严格使用 `token` 与 `geoCode`（区分大小写）。
* 每次请求成功可从响应头 `X-JoyProxy-Fetch-Credits-Used` 与 `X-JoyProxy-Fetch-Credits-Remaining` 实时核算单条采集成本。

```python
import asyncio
import os
import httpx

API_BASE = "https://api.joyproxy.com"
SCRAPING_TOKEN = os.environ["JOYPROXY_SCRAPING_TOKEN"]

async def fetch_amazon_buybox(client: httpx.AsyncClient, asin: str, geocode: str = "us") -> dict:
    """结构化抓取 Amazon 卖家报价与 Buy Box（成功约消耗 1 Credit）。"""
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
    """并发监测 Gemini AI Mode（约 10 Credits）与 ChatGPT（25 Credits）的品牌引用表现。"""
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
    """通用 /v1/fetch 兜底抓取引用源网页（规范使用 token 与 geoCode）。"""
    resp = await client.post(
        f"{API_BASE}/v1/fetch",
        json={
            "token": SCRAPING_TOKEN,
            "url": target_url,
            "geoCode": "us",
            "render": True,        # 5 Credits；仅遇强 WAF 拦截时再叠加 super=True（共 25 Credits）
            "waitUntil": "networkidle2",
        },
        timeout=60.0,
    )
    resp.raise_for_status()
    return resp.text

async def submit_and_poll_async_batch(client: httpx.AsyncClient, urls: list[str]) -> list[dict]:
    """使用异步队列 API 跑批量任务，不占用同步并发限额。"""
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
        print("Amazon 本次消耗积分:", amazon_res["credits_used"])
        ai_res = await check_ai_visibility(client, "best rotating residential proxies for python")
        print("ChatGPT Markdown 预览:", str(ai_res["chatgpt"].get("output", {}).get("markdown", ""))[:180])

if __name__ == "__main__":
    asyncio.run(main())
```

---

## 四、何时该坚持使用结构化插件，何时切换回动态住宅代理？

对于需要快速接入自动化工作流或 AI 搜索 RAG 系统的团队，结构化插件与 `/v1/fetch` 可以无缝接入各类编排平台，具体集成方法可参考 **[n8n、Dify 与 LangChain 代理及抓取 API 配置实战](https://www.joyproxy.com/blog/zh-CN/guides/n8n-dify-langchain-proxy-scraping-api-guide/)** 与 **[AI 搜索（RAG）与高并发 SERP 抓取架构](https://www.joyproxy.com/blog/zh-CN/use-cases/ai-rag-serp-crawling-proxy-architecture/)**；如果你想横向评估不同抓取 API 的单价差异，也可阅读 **[5 款适合 AI Agent 的网页数据抓取 API 横评](https://www.joyproxy.com/blog/zh-CN/guides/tavily-firecrawl-alternatives-web-scraping-apis/)**。

如果你的业务属于以下三类情况，则建议切回 **[动态住宅代理](https://www.joyproxy.com/zh-CN/products/proxy-residential.html)**（`gate.joyproxy.com:9001`，`$3.50/GB` 起，流量永久不过期）：
1. 需要在 Playwright / Puppeteer 中执行连续点击、下滑瀑布流或复杂表单交互；
2. 需要通过 `-zone-resi-region-<iso2>-session-<id>-sessTime-<min>` 自行维护原生 HTTP / SOCKS5 粘性会话；
3. 目标为轻量化开放 JSON 接口、无需无头渲染，直接按 KB 计费会比按次积分更划算。

更多底层参数与队列状态说明，建议收藏官方 **[抓取参数与积分计费文档](https://www.joyproxy.com/help/zh/getting-started/scraping-api/parameters)** 与 **[异步队列 API 文档](https://www.joyproxy.com/help/zh/getting-started/scraping-api/async-api)**。

---

## 常见问题（FAQ）

### 1. 结构化数据插件和通用 `/v1/fetch` 用的是同一套 Token 吗？
是的。所有结构化插件（`/v1/fetch/plugin/*`）、通用 `/v1/fetch` 以及 `/v1/fetch/async/jobs` 均使用同一枚 **Scraping API Token**（可在 **[网页抓取 API 控制台](https://www.joyproxy.com/admin-web-unblocker.html?view=playground)** 查看与重置），与代理端点提取密钥相互隔离，更安全。

### 2. 如果插件调用失败或参数传错了，会扣积分吗？
不会。JoyProxy 网页抓取 API **仅在返回 HTTP `2xx` 且内容有效时扣除积分**。参数校验错误（`400`）、超时或目标站未成功返回的请求均不计费。积分包 `$5` 起购且永久不过期，支持微信人民币直付及 7 链加密货币（`USDT/USDC/TRX/BNB/ETH/SOL/BTC`），无强制订阅。

### 3. 为什么我调用 Walmart 插件时返回了 `400 Bad Request`？
`/v1/fetch/plugin/walmart/search` 与 `/v1/fetch/plugin/walmart/product` 要求 `store`（门店 ID）与 `zipcode`（5 位美国邮编）**必须且只能填一项**；同时填写或全部省略都会触发 `400` 校验错误（不扣费）。若是 `/walmart/store` 端点，`walmart.com` 需成对传入 `zipcode` 与 `storeid`（或同时省略），`walmart.ca` 则只传 `storeid`。

### 4. 结构化插件或大规模 URL 批量抓取支持异步队列吗？
支持。你可以向 `POST /v1/fetch/async/jobs?token=YOUR_SCRAPING_TOKEN` 提交批量任务，由云端异步队列平滑调度并绕开同步并发限制；之后轮询 `/v1/fetch/async/jobs/{job_id}` 并在 `/v1/fetch/async/jobs/{job_id}/{task_id}` 获取最终结果，同样仅针对成功任务扣费。
