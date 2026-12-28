---
title: "HTTP、SOCKS5 與 socks5h:// 怎麼選？一篇看懂代理協定、DNS 洩漏與瀏覽器認證坑（2026）"
description: "別再盲選 HTTP、HTTPS 還是 SOCKS5 代理。用白話講清為什麼 Chrome 不支援 SOCKS5 帳密認證、socks5:// 為何會漏掉本地 DNS 而 socks5h:// 能解決，以及瀏覽器、Python、Playwright 與靜態 ISP 線路的最佳協定搭配。"
category: technical
date: 2026-12-28
---

# HTTP、SOCKS5 與 socks5h:// 怎麼選？一篇看懂代理協定、DNS 洩漏與瀏覽器認證坑（2026）

在瀏覽器、Playwright、`curl` 或 Python 腳本裡填寫代理時，第一行幾乎都會問你要選哪種協定：`http://`、`https://`、`socks5://` 還是 `socks5h://`？

選錯了往往不會給你明確的報錯提示，而是變成各種讓人頭痛的疑難雜症：
* 在 Chrome 或 Playwright 裡填了 `socks5://帳號:密碼@網域:連接埠`，結果網頁直接斷線，或是不停跳出輸入密碼視窗；
* 終端機裡 `curl` 或 Python 腳本明明連上了代理，目標網站卻還是依照你本地寬頻所在國家回傳頁面，甚至直接攔截——原因出在 **DNS 解析沒走代理**；
* 很多人誤以為「SOCKS5 一定比 HTTP 更高級、更安全」，結果硬用 SOCKS5 反而替自己添了一堆相容性問題。

本文用最直白的白話講清 **HTTP、HTTPS、SOCKS5 與 `socks5h://` 的真實差別**，整理常見工具的對照選型表，並附上兩個高頻踩坑的一步解法。

---

## 1. HTTP、HTTPS 與 SOCKS5 到底差在哪裡？

你可以把代理伺服器想像成「幫你轉寄包裹的中轉站」。不管是 **HTTP** 還是 **SOCKS5**，**都不會改變出口 IP 本身的純淨度或電信商歸屬**，它們唯一的差別在於：**你的軟體怎麼把請求交給中轉站**。

### HTTP / HTTPS 代理（`http://user:pass@host:port`）
* **運作方式**：專門為網頁請求（`http://` 與 `https://` 網址）設計。造訪 HTTPS 網站時，用戶端先向代理送出一條 `CONNECT` 建立隧道指令，後續的加密資料直接穿透到目標網站——代理本身不會也無法解密你的 HTTPS 內容。
* **核心優勢**：所有主流瀏覽器（Chrome、Edge、Firefox）、Python `requests`/`httpx`、Node.js、Playwright、Puppeteer 全都原生支援，而且**完整支援帳號密碼認證**。
* **什麼時候不適用**：只支援網頁類流量，不適合非網頁協定的桌面軟體或需要走底層通用連接埠的行動端 App。

### SOCKS5 代理（`socks5://` 或 `socks5h://`）
* **運作方式**：工作在更底層的通用轉發通道，不管裡面跑的是網頁、長連線還是其他 TCP/UDP 應用程式封包，它都原封不動幫你轉出去。
* **核心優勢**：適合命令列工具、手機端分應用代理（例如 Android 用戶端）以及不支援 HTTP 代理的桌面工具。
* **兩個常見暗坑**：Chromium 核心瀏覽器（**Chrome、Edge、Brave、Playwright Chromium**）**原生不支援帶帳號密碼的 SOCKS5**；同時許多命令列工具與函式庫在寫 `socks5://` 時會預設在本地解析 DNS，必須寫成 `socks5h://` 才會交給遠端解析。

> **一句話結論**：只要你是開瀏覽器營運帳號或寫網頁爬蟲，**優先填 `http://` 最省心、相容性最高**；只有非網頁軟體、設定了 IP 白名單的免密環境或行動端分應用轉發，才需要用到 **SOCKS5**。

---

## 2. 常見業務對照表：不同工具該配哪種協定？

JoyProxy 的 **[ISP（靜態住宅）代理](https://www.joyproxy.com/zh-TW/products/proxy-isp.html)**（`isp.joyproxy.com:<port>`）與 **[住宅代理（動態）](https://www.joyproxy.com/zh-TW/products/proxy-residential.html)**（`gate.joyproxy.com:9001`）**同一個連接埠同時支援 HTTP、HTTPS 與 SOCKS5**，無需額外購買不同協定的方案，依你的用戶端直接選擇寫法即可：

| 使用工具或場景 | 推薦協定寫法 | 為什麼這樣配最穩 |
| :--- | :--- | :--- |
| **Chrome / Edge / 指紋瀏覽器（使用帳密認證）** | **`http://`** | 原生支援帳號密碼，不跳認證框，無需額外裝本地轉發 |
| **Playwright / Puppeteer / Selenium** | **`http://`**（或白名單後用 `socks5://`） | Playwright 可直接傳入 `http://` 與 `username`/`password` |
| **Python `requests` / `httpx` / `curl`** | **`http://`** 或 **`socks5h://`** | `http://` 零依賴隨插即用；用 SOCKS5 務必加 `h` 防本地 DNS 洩漏 |
| **海外 VPS 自動化（已綁 IP 白名單）** | **`http://`** 或 **`socks5h://`** | 在 **用戶與白名單** 新增伺服器公網 IPv4 後，免密直連最乾脆 |
| **Android 手機分應用代理 / 非網頁桌面用戶端** | **`socks5://`**（配合用戶端或本地中繼） | 適合處理非 HTTP 流量與行動端整包轉發 |

如果你需要長期登入跨境店鋪、支付或社群帳號，建議搭配獨享固定 IP 的 **[ISP（靜態住宅）代理](https://www.joyproxy.com/zh-TW/products/proxy-isp.html)**（1～365 天可選，**不限流量**，**$3.00/IP/月起**）；若是免登入的大規模擷取、多城比價或 SERP 追蹤，則選擇依流量計費的 **[住宅代理（動態）](https://www.joyproxy.com/zh-TW/products/proxy-residential.html)**（**$3.50/GB 起**，流量永久不過期）。

---

## 3. 避坑一：`socks5://` 和 `socks5h://` 差一個字母，差別在哪裡？

這是 `curl` 與 Python 腳本裡最容易被忽略的細節——多出來的那個 **`h`**（代表 **hostname**，由遠端解析網域）：

* **`socks5://`**：你的電腦先透過**本地寬頻 DNS** 把網站網域解析成 IP，再讓代理去連那個 IP。
  * *後果*：本地電信商會看到你造訪了哪個網域；而且跨國大站（如 Google、Amazon）可能根據你本地 DNS 所在地，回傳錯誤區域的節點或語系頁面，直接觸發地域穿幫。
* **`socks5h://`**：用戶端把網域原封不動送進隧道，**由目標國家的代理伺服器來做 DNS 解析**。

在 `curl` 與 Python `requests` 中的對比非常明顯（以從 **[擷取中心](https://www.joyproxy.com/admin-ip-extraction-center.html)** 複製的動態住宅字串為例）：

```bash
# 不推薦用於地區敏感站點：會在本地先做 DNS 解析
curl -x "socks5://GENERATED_USER:YOUR_PASS@gate.joyproxy.com:9001" https://ipinfo.io/json

# 推薦（走 SOCKS5 時）：透過代理遠端解析 DNS，避免洩漏
curl -x "socks5h://GENERATED_USER:YOUR_PASS@gate.joyproxy.com:9001" https://ipinfo.io/json

# 同樣乾淨且零門檻：標準 HTTP CONNECT（預設遠端解析 DNS）
curl -x "http://GENERATED_USER:YOUR_PASS@gate.joyproxy.com:9001" https://ipinfo.io/json
```

*（提示：中國大陸境內 IP 直連 JoyProxy 閘道會被拒絕並回傳 `503`，請在海外 VPS 或境外網路環境執行測試。Windows 終端機下若遇本地憑證撤銷檢查報錯 `CRYPT_E_REVOCATION_OFFLINE`，加上 `--ssl-no-revoke` 參數即可。）*

在 Python `requests` 裡，若使用 `socks5h://` 需安裝 `requests[socks]`（即 `PySocks`），而直接用 `http://` 則無需額外裝套件且天然走遠端 DNS：

```python
import requests

# 將 USER、PASS、PORT 替換為「我的代理」中的實際參數
proxy_http = "http://USER:PASS@isp.joyproxy.com:10001"
proxy_socks5h = "socks5h://USER:PASS@isp.joyproxy.com:10001"

# 兩種寫法都會在代理出口側完成遠端 DNS 解析
resp = requests.get(
    "https://ipinfo.io/json",
    proxies={"http": proxy_socks5h, "https": proxy_socks5h},
    timeout=15,
)
print(resp.json())
```

---

## 4. 避坑二：為什麼 Chrome、Edge 和 Playwright 配 SOCKS5 帳密會失敗？

很多人把 `socks5://user:pass@isp.joyproxy.com:10001` 直接塞進 Chrome 啟動參數或 Playwright，結果網頁打不開、報認證錯誤甚至直接靜默回落到本地網路。

這不是代理壞了，而是 **Chromium 核心瀏覽器本來就不支援在 SOCKS5 協定上附帶使用者名稱與密碼認證**。

不需要換方案，以下 **3 個辦法任選其一** 就能立刻解決：

### 辦法 A：把前綴改成 `http://`（最快，10 秒搞定）
因為 JoyProxy 的 `isp.joyproxy.com:<port>` 與 `gate.joyproxy.com:9001` 同連接埠同時相容 HTTP 與 SOCKS5，直接在 Playwright、Puppeteer 或 **[JoyProxy 瀏覽器擴充元件](https://www.joyproxy.com/zh-TW/products/browser-extension.html)** 中改用 `http://` 協定即可穩定認證。更多瀏覽器擴充元件與免費工具聯調細節可參考 **[免費開源代理工具全家桶入門](https://www.joyproxy.com/blog/zh-TW/getting-started/free-open-source-proxy-tools-relay-extension-android-setup/)**。

### 辦法 B：給靜態 ISP 綁定 IP 白名單（完全免密直連）
如果你的瀏覽器或腳本跑在海外固定 IP 的 VPS 或辦公室網路上：
1. 登入控制台打開 **[用戶與白名單](https://www.joyproxy.com/admin-authorization.html)** → **IP 白名單**；
2. 填入你的公網 IPv4 位址並儲存；
3. 之後無論是 `socks5://isp.joyproxy.com:<port>` 還是 `http://isp.joyproxy.com:<port>`，都可以**拿掉帳密直接連線**。

### 辦法 C：用免費的 `Proxy Server` 在本地做一次免密中繼
如果某個桌面軟體只認 `socks5://`，而你本地網路又是動態 IP 沒辦法加白名單，可以在本機執行 JoyProxy 免費開源的 **[Proxy Server](https://www.joyproxy.com/zh-TW/products/proxy-server.html)**（`joyproxy sps`）。它會在本機監聽一個免密碼的 `127.0.0.1:8080` 連接埠，背景自動幫你帶上帳密轉發到上游代理。參數用法見 **[Proxy Server 說明文件](https://www.joyproxy.com/help/zh/getting-started/software/proxy-server)**。

---

## 5. 60 秒體檢：上線前確認協定、IP 與 DNS 零洩漏

把代理接進瀏覽器或腳本後，花 1 分鐘完成這 3 項核對再正式跑業務：

1. **檢查 DNS 與瀏覽器歸屬地**：在配好代理的瀏覽器中打開 **[proxyip.io/zh-TW/who-am-i](https://proxyip.io/zh-TW/who-am-i)** 與 **[proxyip.io DNS 洩漏檢測](https://proxyip.io/zh-TW/tools/dns-leak-test)**，確認出口 IP、城市、電信商 ASN 以及 DNS 伺服器全部落在目標國家。
2. **確認填寫的是接入點（靜態線路）**：主機欄務必填寫 `isp.joyproxy.com:<port>`（如果本地用了 `1.1.1.1` DNS 導致跨洲繞路變慢，可換成對應的區域閘道網域如 `pwa-us-lax.joyproxy.com`），切勿直接填寫列表裡的出口 IP。詳見 **[別把出口 IP 當入口：靜態 ISP 與資料中心代理設定全解](https://www.joyproxy.com/blog/zh-TW/guides/static-isp-datacenter-proxy-setup-guide/)** 與 **[ISP 靜態住宅代理快速入門](https://www.joyproxy.com/help/zh/getting-started/isp/quick-start)**。
3. **報錯快速排障**：若遇到 `407`、`403` 或連線逾時，對照 **[遇到 403 拒絕、429 限流或代理卡頓怎麼辦？2026 代理排錯 5 步實戰清單](https://www.joyproxy.com/blog/zh-TW/guides/fix-403-429-captcha-slow-proxy-troubleshooting-checklist/)** 或 **[常見報錯與連線排查](https://www.joyproxy.com/help/zh/faq/troubleshooting)** 逐項排查。

---

## FAQ

### 1. SOCKS5 代理一定比 HTTP 代理速度更快、更不容易被風控嗎？
不是。目標網站只能看到你的**出口 IP 位址**、背後的**電信商 ASN** 以及瀏覽器的行為指紋，根本看不出你的用戶端和代理閘道之間用的是 HTTP CONNECT 還是 SOCKS5。只要走遠端 DNS 解析，網頁瀏覽與爬蟲用 `http://` 與 `socks5h://` 的防封效果和速度是一致的。

### 2. 在 JoyProxy 用 SOCKS5 需要另外買專門的方案嗎？
不需要。靜態 ISP（`isp.joyproxy.com:<port>`）、獨享資料中心（`dc.joyproxy.com:<port>`）以及動態住宅／行動代理（`gate.joyproxy.com:9001`）都在同一連接埠上同時支援 **HTTP、HTTPS 與 SOCKS5**。

### 3. 為什麼 `curl` 或 Python 裡寫了 `socks5://` 還是會洩漏本地 DNS？
因為 `socks5://` 會讓本地電腦先查 DNS 取得目標 IP，再把 IP 發給代理去連。把前綴改成 **`socks5h://`**（或者直接改用 **`http://`**），就會強制讓代理端在出口國家完成網域名稱解析。

### 4. Chrome 或 Playwright 不支援帶密碼的 SOCKS5，最省事的替代方案是什麼？
最簡單的方法是直接把協定前綴換成 **`http://`**；如果是靜態 ISP／機房代理且伺服器有固定公網 IPv4，也可以在控制台 **IP 白名單** 放行後免密直連 SOCKS5；或者用開源免費的 **[Proxy Server](https://www.joyproxy.com/zh-TW/products/proxy-server.html)** 在本地轉成免密連接埠。
