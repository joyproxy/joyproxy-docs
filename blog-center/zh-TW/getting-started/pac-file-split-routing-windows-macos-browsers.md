---
title: "PAC 自動代理規則與瀏覽器分流設定入門：Windows、macOS、Chrome 與 Firefox 實戰（2026）"
description: "手把手教你編寫 PAC（FindProxyForURL）自動分流腳本，在 Windows、macOS、Chrome 與 Firefox 中實現依網域走代理、內網與靜態資源直連，徹底杜絕住宅流量浪費與 407 驗證踩坑。"
category: getting-started
date: 2026-11-30
---

# PAC 自動代理規則與瀏覽器分流設定入門：Windows、macOS、Chrome 與 Firefox 實戰（2026）

在 Windows 或 macOS 上直接開啟**全域系統代理**，是團隊在日常辦公與開發聯調中最容易踩坑的做法：

* 「剛打開 Windows 全域代理跑了一小時測試，系統更新與 OneDrive 背景同步就偷跑了 3 GB 住宅流量。」
* 「公司內網系統、通訊軟體與本地 `localhost:3000` 開發服務，因為掛了全域代理全部打不開。」
* 「寫好 `proxy.pac` 並在 Chrome 裡填了 `file:///C:/proxy.pac`，結果瀏覽器直接忽略，流量根本沒走代理。」
* 「PAC 分流規則明明命中了，但瀏覽器每次開啟新頁面都跳出 `407 Proxy Authentication Required` 帳密視窗。」

透過 **PAC（Proxy Auto-Config，自動代理設定）** 腳本，你可以用幾行 JavaScript（`FindProxyForURL(url, host)`）在作業系統與瀏覽器層實現**依網域精準分流**：只讓目標業務網域走代理，內網、系統更新與大型 CDN 全部 `DIRECT` 直連。搭配本地免上傳檢測工具，5 分鐘即可完成驗證與上線。

---

## 一、先釐清驗證邊界：PAC 最適合搭配哪種代理線路？

在動手寫 `proxy.pac` 之前，必須先掌握 PAC 規範中一條最核心的限制：

> [!IMPORTANT] PAC 回傳字串不支援內嵌 `username:password`
> 標準 `FindProxyForURL` 回傳的 `"PROXY host:port"` 或 `"SOCKS5 host:port"` **無法攜帶使用者名稱與密碼**。如果代理節點強制要求帳密驗證，瀏覽器會頻繁跳出視窗，或在背景請求中靜默回傳 `407`。

因此，請根據你的產品線選擇最順暢的桌面分流方案：

| 桌面端業務場景 | 推薦 JoyProxy 產品線 | 分流與驗證方式 | 核心優勢 |
|:--- |:--- |:--- |:--- |
| **Windows / macOS 系統級或依網域 PAC 分流** | **[ISP（獨享靜態住宅）代理](https://www.joyproxy.com/zh-TW/products/proxy-isp.html)**（`isp.joyproxy.com`）或 **[資料中心代理](https://www.joyproxy.com/zh-TW/products/proxy-datacenter.html)**（`dc.joyproxy.com`） | PAC 腳本 + 控制台 **IP 白名單** | 零彈窗免密直連、不限流量（GB）、固定城市與原生營運商 ASN |
| **僅在 Chrome 中依分頁/設定檔使用動態代理** | **[住宅代理](https://www.joyproxy.com/zh-TW/products/proxy-residential.html)**（`-zone-resi`）、**[行動代理](https://www.joyproxy.com/zh-TW/products/proxy-mobile.html)**（`-zone-cellular`）或 | **[JoyProxy 瀏覽器擴充元件](https://www.joyproxy.com/zh-TW/products/browser-extension.html)** | 完美承載 `gate.joyproxy.com:9001` 長使用者名稱帳密，且完全不動系統代理 |
| **多地區獨立瀏覽器環境 / 人工核驗** | 靜態或動態線路皆可 | **Firefox** 獨立網路設定或 Chrome 多使用者目錄 | Firefox 擁有獨立代理堆疊並原生支援 SOCKS5 遠端 DNS 解析 |
| **無需維護瀏覽器與代理分流的自動化擷取** | **[網頁擷取 API](https://www.joyproxy.com/zh-TW/products/web-unblocker.html)**（`api.joyproxy.com`） | 標準 HTTPS API 呼叫 | 免去 PAC、IP 池調度與反爬重試邏輯 |

---

## 二、可直接上線的 `proxy.pac` 分流範本（白名單模式）

編寫 PAC 腳本有兩種思路：

* **白名單分流模式（強烈推薦）**：預設回傳 `"DIRECT"`，**僅把明確命中的目標網域**送入代理。這樣既能保證辦公軟體、視訊會議與系統更新不走代理，也能徹底鎖死住宅流量損耗。
* **黑名單兜底模式**：除內網 IP 與排除網域外全部走代理。僅建議在使用不限流量的 **[ISP 代理](https://www.joyproxy.com/zh-TW/products/proxy-isp.html)** 或 **[資料中心代理](https://www.joyproxy.com/zh-TW/products/proxy-datacenter.html)** 且需要全瀏覽器保護時採用。

將下方白名單範本儲存為 `proxy.pac`（把 `isp.joyproxy.com:YOUR_PORT` 替換為你的靜態入口與連接埠，並在 JoyProxy 控制台「使用者與白名單」中加入目前公網 IP）：

```javascript
function FindProxyForURL(url, host) {
  // 1. 本地主機名稱、localhost 與迴環位址一律直連
  if (
    isPlainHostName(host) ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    shExpMatch(host, "*.local")
  ) {
    return "DIRECT";
  }

  // 2. 私網 IPv4 字面量直連（以正則匹配避免觸發同步 DNS 查詢卡頓）
  if (
    /^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(host)
  ) {
    return "DIRECT";
  }

  // 3. 繞過系統更新、雲端同步與大型靜態 CDN
  if (
    dnsDomainIs(host, ".windowsupdate.com") ||
    dnsDomainIs(host, ".icloud.com") ||
    dnsDomainIs(host, ".googleapis.com") ||
    shExpMatch(host, "*.cloudfront.net")
  ) {
    return "DIRECT";
  }

  // 4. 僅讓目標電商、SERP 或 SaaS 網域走 JoyProxy 靜態 ISP（支援主備容錯切換）
  // 如需嚴格防洩漏（代理失效直接斷線而非退回直連），請勿在結尾加上 "; DIRECT"
  if (
    dnsDomainIs(host, ".example-target.com") ||
    shExpMatch(host, "ipinfo.io") ||
    shExpMatch(host, "*.amazon.com")
  ) {
    return "PROXY isp.joyproxy.com:YOUR_PORT; PROXY dc.joyproxy.com:BACKUP_PORT";
  }

  // 5. 其餘所有請求預設直連，零流量浪費
  return "DIRECT";
}
```

### 編寫高效能 `FindProxyForURL` 的 3 條工程鐵律

1. **盡量避免無節制呼叫 `dnsResolve(host)`**：`dnsResolve()` 會在瀏覽器網路執行緒發起同步 DNS 解析，高併發請求下會導致網頁卡死 2~5 秒，還會把造訪網域提前暴露給本地寬頻 DNS。優先使用 `dnsDomainIs`、`shExpMatch` 與 IP 正則。
2. **區分 `dnsDomainIs` 與 `shExpMatch`**：`dnsDomainIs(host, ".example.com")` 匹配子網域（如 `www.example.com`），而根網域或萬用字元可搭配 `shExpMatch(host, "*.example.com")` 或精確比對 `host === "example.com"`。
3. **謹慎決定是否加上 `; DIRECT`**：寫成 `"PROXY host:port; DIRECT"` 會在代理無法連線時自動退回本地直連；但對防關聯店鋪或強地域風控業務，**務必移除 `; DIRECT`**，做到 Fail-Closed（寧可請求失敗也絕不暴露真實 IP）。

### 修改系統前先一鍵實測 PAC 規則

把寫好的腳本與一組測試 URL 貼到免費的 **[JoyProxy PAC 檔案測試器](https://www.joyproxy.com/zh-TW/products/pac-file-tester.html)** 中：工具完全在本地瀏覽器分頁內模擬 Chrome / Firefox 的 `FindProxyForURL` 執行邏輯（**檔案絕不上傳伺服器**），直觀列出每條 URL 最終命中 `PROXY` 還是 `DIRECT`。

如果你還需要把供應商給的 `host:port:user:pass` 批次轉換成 `user:pass@host:port`、`curl`、JSON 或產生各平台設定片段，可順手使用瀏覽器端本地運行的 **[JoyProxy 代理格式轉換器](https://www.joyproxy.com/zh-TW/products/proxy-formatter.html)** 與 **[代理設定產生器](https://www.joyproxy.com/zh-TW/products/proxy-setup-generator.html)**。

---

## 三、為什麼 `file://` 本地 PAC 路徑經常失效？（5 秒解決）

現代 Windows（WinHTTP）、macOS、Chrome 與 Edge 出於安全策略限制，普遍已禁止或忽略 `file:///C:/proxy.pac` 這類本地檔案協定路徑。

最穩定、跨系統通用的做法，是在本地用 Python 起一個僅監聽迴環網卡 `127.0.0.1` 的極簡 HTTP 服務來託管 `proxy.pac`：

```bash
# 在 proxy.pac 所在目錄執行（僅監聽本機 127.0.0.1，安全不對外暴露）
python -m http.server 8787 --bind 127.0.0.1
```

此後無論在 Windows、macOS、Chrome 還是 Firefox 中，統一填入以下位址即可穩定生效：

```text
http://127.0.0.1:8787/proxy.pac
```

*（小技巧：每次修改 `proxy.pac` 規則後，可將網址中的版本號參數改為 `?v=2`，強制系統與瀏覽器立即刷新 PAC 快取。）*

---

## 四、Windows、macOS、Chrome 與 Firefox 設定步驟

### 1. Windows 11 / Windows 10

1. 開啟 **設定 → 網路和網際網路 → Proxy**。
2. 在**自動 Proxy 設定**下，點擊**使用設定指令碼**右側的**設定**按鈕。
3. 開啟開關，填入 `http://127.0.0.1:8787/proxy.pac` 並儲存。
4. *（備選：靜態單節點手動代理）* 若不寫 PAC，可在**手動 Proxy 設定**中填入 `isp.joyproxy.com` 與連接埠，並在例外清單中填入 `localhost;127.*;10.*;172.16.*;192.168.*;*.local`。

### 2. macOS（Sonoma / Sequoia）

1. 開啟 **系統設定 → 網路**，進入目前連線的 **Wi-Fi** 或**乙太網路** → **詳細資訊 → 代理伺服器**。
2. 開啟 **自動代理設定（Automatic proxy configuration）**，填入 `http://127.0.0.1:8787/proxy.pac`，點擊**好**儲存。

如需在腳本或 Mac 叢集中批次開關，可直接呼叫 `networksetup`：

```bash
# 為 Wi-Fi 開啟 PAC 自動代理
networksetup -setautoproxyurl "Wi-Fi" "http://127.0.0.1:8787/proxy.pac"
networksetup -setautoproxystate "Wi-Fi" on

# 任務結束後關閉
networksetup -setautoproxystate "Wi-Fi" off
```

### 3. Google Chrome 與 Microsoft Edge

Chrome 與 Edge 預設跟隨系統代理。如果你希望**完全不影響系統其他軟體**：

* **使用動態住宅 / 行動 / 靜態 ISP 代理（`gate.joyproxy.com:9001`）**：直接安裝 **[JoyProxy 瀏覽器擴充元件](https://www.joyproxy.com/zh-TW/products/browser-extension.html)**，在 Chrome 內直接管理帶 `-session-<id>-sessTime-<min>` 的長帳密設定，完全繞開 PAC 不支援帳密的限制。
* **為單一 Chrome 設定檔掛載獨立 PAC**：透過命令列指定獨立使用者目錄與 PAC URL：

```bash
chrome --user-data-dir="C:\temp\jp-profile-us" --proxy-pac-url="http://127.0.0.1:8787/proxy.pac"
```

### 4. Mozilla Firefox（獨立代理堆疊 + 遠端 DNS）

Firefox 擁有獨立於系統的網路堆疊，非常適合多環境隔離與 SOCKS5 防洩漏：

1. 開啟 **設定 → 一般 → 網路設定 → 設定...**。
2. 選擇**自動代理組態 URL（PAC）**填入 `http://127.0.0.1:8787/proxy.pac`，或選擇**手動 Proxy 設定**填入靜態 `HTTP` / `SOCKS5` 端點。
3. 使用 `SOCKS5` 時，務必勾選 **「使用 SOCKS v5 時代理 DNS 查詢」**，確保網域解析在代理出口完成，徹底消除本地電信商 DNS 洩漏。

---

## 五、上線前 60 秒驗證與常見報錯排查

設定完成後，建議依以下三步確認分流與出口全部正確：

1. **批次測通節點**：先用免費的桌面端 **[JoyProxy 測試器（JoyProxy Tester）](https://www.joyproxy.com/zh-TW/products/tester.html)**（支援 `HTTP`、`SOCKS5 TCP`、`SOCKS5 UDP`）確認連接埠連通性、延遲與出口 IP 歸屬地。
2. **驗證命中網域**：造訪納入 PAC 規則的 `https://ipinfo.io/json`，確認回傳的 `ip` 與 `org`（ASN）為你的 JoyProxy 出口節點。
3. **驗證直連網域**：造訪未寫入 PAC 規則的站點或 `http://localhost:3000`，確認回應迅速且走本地網路直連。

| 常見現象 | 高機率原因 | 解決方案 |
|:--- |:--- |:--- |
| **瀏覽器反覆跳出 `407` 帳密驗證框** | PAC 腳本指向了需要長帳密的 `gate.joyproxy.com:9001`，而 PAC 不支援內嵌密碼 | 靜態場景改用 **[ISP 代理](https://www.joyproxy.com/zh-TW/products/proxy-isp.html)** / **[資料中心代理](https://www.joyproxy.com/zh-TW/products/proxy-datacenter.html)** + **IP 白名單**；動態線路改用 **[JoyProxy 瀏覽器擴充元件](https://www.joyproxy.com/zh-TW/products/browser-extension.html)** |
| **Windows 或 Chrome 完全不依 PAC 規則走** | 填了 `file:///` 本地路徑，或 `FindProxyForURL` 存在 JS 語法錯誤 | 用 **[PAC 檔案測試器](https://www.joyproxy.com/zh-TW/products/pac-file-tester.html)** 排查語法，並改用 `http://127.0.0.1:8787/proxy.pac` |
| **開啟新網域時瀏覽器卡頓 2~5 秒** | 腳本中高頻呼叫了同步阻塞函式 `dnsResolve(host)` | 刪除不必要的 `dnsResolve()`，改用 `dnsDomainIs`、`shExpMatch` 與正則判斷 |
| **修改 `proxy.pac` 後新規則不生效** | 系統或瀏覽器快取了舊版 PAC 腳本 | 將設定中的 PAC URL 改為 `?v=2`，或關閉再重新開啟「自動代理設定」 |
| **SOCKS5 代理下目標網站仍識別到本地地區** | 瀏覽器仍在本地解析 DNS，或走了原生 IPv6 | 在 Firefox 中勾選「使用 SOCKS v5 時代理 DNS 查詢」，或改用 HTTP `PROXY` / 瀏覽器擴充元件 |

---

## 下一步行動

* 在瀏覽器內免費本地除錯分流腳本：**[JoyProxy PAC 檔案測試器](https://www.joyproxy.com/zh-TW/products/pac-file-tester.html)**
* 一鍵轉換代理格式與產生系統設定：**[代理格式轉換器](https://www.joyproxy.com/zh-TW/products/proxy-formatter.html)** 與 **[代理設定產生器](https://www.joyproxy.com/zh-TW/products/proxy-setup-generator.html)**
* 需要免密白名單、長期不限流量的桌面 PAC 線路？立即了解 **[ISP（獨享靜態住宅）代理](https://www.joyproxy.com/zh-TW/products/proxy-isp.html)**，或前往 **[價格與方案頁](https://www.joyproxy.com/zh-TW/pricing.html)** 對比 **[住宅代理](https://www.joyproxy.com/zh-TW/products/proxy-residential.html)** 與各產品線方案。
