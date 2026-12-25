---
title: "網頁擷取 API 5 分鐘入門（2026）：JS 動態渲染、黏性工作階段與非同步批次佇列實戰"
description: "告別 React 空頁面、Cloudflare 攔截與繁瑣的代理池維護。手把手教你用 JoyProxy 網頁擷取 API（token、geoCode、render=true、waitSelector、sessionId 與非同步批次佇列）直接取得渲染後的 HTML，且僅對 HTTP 2xx 成功回應扣點。"
category: getting-started
date: 2026-12-25
---

# 網頁擷取 API 5 分鐘入門（2026）：JS 動態渲染、黏性工作階段與非同步批次佇列實戰

做過資料採集或價格監控的開發者幾乎都踩過同樣的坑：週一剛寫好的 `curl` 或 Python `requests.get()` 腳本還能正常抓頁面，週二遇到前端框架頁面就只剩一個空的 `<div id="root"></div>`，週三併發稍高一點又開始滿屏 `403` 和 `429`。

這時候擺在面前的通常有兩條路：

1. **自己維護代理池與無頭瀏覽器**：適合必須模擬滑鼠點擊、掃碼或複雜表單互動的任務（可參考 **[零基礎 5 分鐘在 Python、Node.js 與 Curl 中跑通你的首個代理請求](https://www.joyproxy.com/blog/zh-TW/getting-started/quickstart-proxy-python-nodejs-curl)**）。
2. **把代理輪換、瀏覽器渲染和反爬繞過交給雲端擷取介面**：你的程式碼只需發送一次標準 HTTP 請求，就能直接拿到完整 HTML。

本文帶你用 **[JoyProxy 網頁擷取 API](https://www.joyproxy.com/zh-TW/products/web-unblocker.html)**（`https://api.joyproxy.com/v1/fetch`）走通第二條路：從控制台線上試跑、依「最省積分」階梯選參數、用 `sessionId` 維持同一出口 IP，到使用 **非同步批次佇列** 穩定跑完上萬個 URL。

---

## 一、自己掛代理 vs 用網頁擷取 API：怎麼選最省心？

動手寫程式前，先依場景確認哪條鏈路更適合目前需求：

| 你的業務需求 | 推薦方案 | 核心優勢 | 計費方式 |
| :--- | :--- | :--- | :--- |
| **一次請求直接拿回動態 SPA、商品頁或高風控網頁 HTML** | **[網頁擷取 API](https://www.joyproxy.com/zh-TW/products/web-unblocker.html)**（`api.joyproxy.com/v1/fetch`） | 雲端自動調度出口 IP、模擬真實瀏覽器指紋並執行 JS 渲染，省去本地瀏覽器叢集維護 | 積分包 **$5 / 50K 積分起**，**永久有效不過期**，**僅 HTTP 2xx 成功扣點** |
| **必須在本地 Playwright / Scrapy 中精細控制點擊與登入態** | **[動態住宅代理](https://www.joyproxy.com/zh-TW/products/proxy-residential.html)**（`gate.joyproxy.com:9001`） | 完全掌控腳本互動邏輯，支援按請求換 IP 或最長 1,440 分鐘黏性工作階段 | **$3.50/GB 起**，**流量永不過期** |

如果你的核心目標是「把這批網址渲染後的 HTML 穩定拿回來」，直接呼叫網頁擷取 API 可以省掉大量代理調度與重連程式碼。JoyProxy 全線產品**無強制月費訂閱**，支援銀行卡、微信人民幣直付及 7 鏈加密貨幣（`USDT/USDC/TRX/BNB/ETH/SOL/BTC`），在 **[定價頁面](https://www.joyproxy.com/zh-TW/pricing.html)** 儲值餘額還可享 +10% / +20% / +30% 永久贈金。

---

## 二、第一步：在控制台 API 中心線上試跑並複製 Token

不用先寫腳本，直接在網頁裡就能測通目標網站：

1. 登入 JoyProxy 控制台，進入 **[購買代理](https://www.joyproxy.com/admin-purchase.html)** → **網頁擷取 API**，選擇一個積分包（例如 **$5 / 50K 積分**，永久有效）。
2. 進入左側選單 **[網頁擷取 API](https://www.joyproxy.com/admin-web-unblocker.html)** → **API 中心** 分頁。
3. 複製你的 **Scraping API Token**。
   * **安全說明**：此 Token 專碼專用，僅能用於網頁擷取 API，無法用來擷取代理 IP 或操作帳戶餘額下單；如懷疑外洩，可在 API 中心點擊 **輪換** 立即作廢舊 Token。
4. 在表單裡填入 **目標 URL**，依需求勾選 `render`、`super`、`geoCode`，點擊 **發送請求**，頁面下方會直接展示回應原始碼、狀態碼與本次扣除的積分數。

控制台介面各欄位說明可對照官方 **[網頁擷取 API 快速開始文件](https://www.joyproxy.com/help/zh/getting-started/scraping-api/quick-start)**。

---

## 三、第二步：依 4 檔階梯選參數，別一上來就用最高配

許多新手習慣把 `render=true` 與 `super=true` 全部開啟，結果抓一般靜態網頁也花了 25 倍積分。正確做法是**從 1 積分檔開始試跑，只有頁面空白或被攔截時才往上加一檔**：

| 檔位 | 傳入參數 | 成功消耗（僅 2xx） | 適用場景 |
| :--- | :--- | :--- | :--- |
| **1. 標準擷取** | `token`、`url`（可選 `geoCode`） | **1 積分** | 一般靜態 HTML、網站地圖（Sitemap）、RSS 與無強風控的公開介面 |
| **2. JS 動態渲染** | 增加 `render=true` | **5 積分** | React、Vue、Next.js 或 Angular 頁面，一般 GET 只回傳空殼骨架或載入中提示 |
| **3. 高信譽住宅/行動出口** | 增加 `super=true` | **10 積分** | 網頁本身不用 JS 渲染，但目標網站直接對機房 IP 回傳 `403` 或驗證碼 |
| **4. 住宅出口 + 完整渲染** | 同時傳 `super=true` 與 `render=true` | **25 積分** | 電商、航旅、搜尋引擎等同時校驗住宅網路信譽與瀏覽器 JS 執行的嚴格目標 |

> [!TIP]
> **失敗不扣點機制**：只有當介面成功回傳 HTTP `2xx` 且包含有效頁面內容時才扣積分；目標站 `5xx`、逾時、連線被拒以及 `400 / 401 / 429 / 502` 均**不扣積分**。每次成功回應的 HTTP 回應標頭裡還會回傳 `X-JoyProxy-Fetch-Credits-Used`（本次消耗）與 `X-JoyProxy-Fetch-Credits-Remaining`（剩餘積分），方便程式直接記帳監控。

---

## 四、第三步：cURL、Python 與 Node.js 實戰程式碼

`https://api.joyproxy.com/v1/fetch` 同時支援 `GET` 查詢參數與 `POST` JSON 請求本文。請務必使用 `token` 傳遞驗證憑證，並使用 `geoCode`（如 `us`、`gb`、`jp`、`de`）指定出口國家。

### 1. `cURL` 極速驗證指定國家出口

```bash
# 使用美國出口標準擷取（HTTP 200 成功僅扣 1 積分）
curl -i "https://api.joyproxy.com/v1/fetch?token=YOUR_SCRAPING_TOKEN&url=https%3A%2F%2Fexample.com&geoCode=us"
```

### 2. Python (`requests`)：開啟 JS 渲染並等待關鍵元素出現

許多電商與 SaaS 頁面在 HTML 載入完成後，價格或清單還會非同步渲染幾百毫秒。搭配 `waitSelector`（或 `waitUntil=networkidle2`、`customWait=2000`），可確保關鍵資料出現後再回傳 HTML：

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
print("HTTP 狀態碼:", resp.status_code)
print("本次消耗積分:", resp.headers.get("X-JoyProxy-Fetch-Credits-Used"))
print("剩餘積分:", resp.headers.get("X-JoyProxy-Fetch-Credits-Remaining"))

if resp.ok:
    html = resp.text
    print("回傳 HTML 位元組數:", len(html))
```

### 3. Node.js (`fetch`)：用 `sessionId` 黏性工作階段維持同一出口 IP

如果你需要連續翻頁或讓兩次請求維持在同一個出口 IP 下，傳入相同的 `sessionId` 字串即可將出口 IP 維持約 **10 分鐘**；同時可透過 `customHeaders` 透傳目標語言標頭：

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

console.log("狀態碼:", response.status);
console.log("消耗積分:", response.headers.get("X-JoyProxy-Fetch-Credits-Used"));
const html = await response.text();
console.log("頁面長度:", html.length);
```

需要依大洲選址時，也可使用 `regionalGeoCode`（支援 `na`、`eu`、`as`、`sa`、`af`、`oc`）。完整參數清單可查看 **[擷取參數與積分消耗說明](https://www.joyproxy.com/help/zh/getting-started/scraping-api/parameters)** 與 **[網頁擷取 API 開發文件](https://www.joyproxy.com/admin-unblocker-documentation.html)**。

---

## 五、第四步：大批量 URL 用非同步佇列，告別 `429` 併發上限

每個積分包都對應一個同步併發上限（例如 `$5` 入門包預設支援 5 路同步併發）。如果直接用腳本同時併發 200 個同步請求，超出限額就會收到 `429 Too Many Requests`。

當你需要跑數千到數萬個 URL，或目標網頁渲染耗時較長時，改用 **[非同步佇列任務 API](https://www.joyproxy.com/help/zh/getting-started/scraping-api/async-api)** 最穩妥：
* **不佔用同步併發額度**：任務包送進雲端佇列後由平台平滑調度。
* **同樣依成功結果扣點**：送出任務時不會預先扣除積分，失敗或逾時任務依然免費。

```python
import time
import requests

TOKEN = "YOUR_SCRAPING_TOKEN"
BASE = "https://api.joyproxy.com/v1/fetch/async/jobs"

# 1. 送出批次任務（每條 URL 可單獨指定 render / super / geoCode）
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
print("已送出任務組:", job_id)

# 2. 輪詢檢查任務組進度
while True:
    status_resp = requests.get(f"{BASE}/{job_id}?token={TOKEN}", timeout=30)
    status_resp.raise_for_status()
    info = status_resp.json()
    if info.get("status") == "completed":
        break
    time.sleep(3)

# 3. 拉取每條任務的擷取結果
for task in info.get("tasks", []):
    task_id = task["task_id"]
    result = requests.get(f"{BASE}/{job_id}/{task_id}?token={TOKEN}", timeout=30)
    print(task_id, result.status_code, len(result.text))
```

---

## 六、3 個常見報錯快速排查

* **`401 Invalid Token`**：確認程式碼裡填的是網頁擷取 API 控制台的 **Scraping API Token**，不要誤填成代理帳密或主帳戶 OpenAPI Token。
* **`402 Insufficient Credits`**：積分餘額不足，前往控制台 **購買代理** → **網頁擷取 API** 補充積分包即可。
* **`429 Too Many Requests`**：同步請求併發數超過了目前方案包上限；在本地用訊號量限制併發，或將批次採集任務切換到 `/v1/fetch/async/jobs` 非同步佇列。

如果你擷取的目標是 Amazon、Google 搜尋、YouTube、Walmart、ChatGPT 或 Gemini，並希望直接拿到結構化 JSON 而不是自己寫 HTML 解析器，可以繼續看 **[網頁擷取 API 結構化外掛實戰指南](https://www.joyproxy.com/blog/zh-TW/guides/web-scraping-api-structured-plugins-amazon-google-walmart-chatgpt-gemini-guide)**；日常自建代理排錯則可收藏 **[2026 代理排錯 5 步實戰清單](https://www.joyproxy.com/blog/zh-TW/guides/fix-403-429-captcha-slow-proxy-troubleshooting-checklist)**。

---

## FAQ

### 1. 請求被目標網站攔截或逾時了，還會扣積分嗎？
不會。JoyProxy 網頁擷取 API 僅在回傳 HTTP `2xx` 且拿到有效內容時才扣點。目標網站回傳 `5xx`、連線逾時、反爬攔截以及 `400 / 401 / 429 / 502` 等狀態均消耗 **0 積分**。

### 2. `render=true` 與 `super=true` 應該怎麼區分使用？
當一般擷取拿回的 HTML 缺少核心內容（常見於 React / Vue 等前端動態渲染頁面）時，開啟 `render=true`（5 積分）；當目標頁面本身不需要執行複雜 JS，但機房 IP 直接被 `403` 或驗證碼攔截時，開啟 `super=true`（10 積分）走高信譽住宅/行動出口；只有兩類限制同時存在時，再組合開啟（25 積分）。

### 3. 傳入 `sessionId` 後，同一個出口 IP 能維持多久？
在請求中帶入相同的 `sessionId` 字串，雲端會為你維持同一個出口 IP 約 **10 分鐘**，適合翻頁採集或需要連續維持工作階段狀態的場景。

### 4. 使用非同步佇列（`POST /v1/fetch/async/jobs`）會佔用同步併發額度嗎？
不會。非同步佇列任務在雲端獨立調度執行，不會擠佔同步 `/v1/fetch` 的併發通道，非常適合一次採集大批量 URL。

### 5. 購買的網頁擷取 API 積分有有效期限嗎？
沒有。所有積分包購買後**永久有效不過期**，只要帳戶內還有剩餘積分，併發額度就會一直維持在你歷史購買過的最高單包檔位。
