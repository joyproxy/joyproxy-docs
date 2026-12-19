---
title: "免費開源代理工具全家桶入門（2026）：Proxy Server 本地轉發、Chrome 擴充元件、Android 用戶端與 proxyip.io 聯調實戰"
description: "手把手帶您部署 JoyProxy 免費開源代理工具鏈——Proxy Server（joyproxy sps）本地免密中繼、Chrome 瀏覽器擴充元件隔離、Android 免 Root 分應用用戶端與 Proxy Tester——搭配 proxyip.io 線上工具解決 SOCKS5 驗證受限、環境串聯與格式轉換痛點。"
category: getting-started
date: 2026-12-19
---

# 免費開源代理工具全家桶入門（2026）：Proxy Server 本地轉發、Chrome 擴充元件、Android 用戶端與 proxyip.io 聯調實戰

許多團隊以為「設定代理」只是把一組 `host:port` 貼進工具裡，但在真實開發、跨境營運與 QA 測試場景中，很快就會遇到四道阻礙：

1. **瀏覽器與舊版軟體不支援帶帳密的代理**：Chromium 原生不支援 `SOCKS5` 帳密驗證；許多桌面軟體、爬蟲框架或內部工具只接受本機免密的 `127.0.0.1:PORT`。
2. **一改系統代理，全機流量全走代理**：調整 Windows 或 macOS 全域系統代理後，通訊軟體、IDE 外掛與系統更新全都會消耗住宅流量，甚至污染環境隔離。
3. **手機與模擬器缺乏精細化分流**：一般 Wi-Fi 代理無法針對單一 App 分流，不 Root 很容讓日常通訊或金融 App 誤觸異地 IP。
4. **代理格式混亂且缺乏上線前檢測**：拿到的清單可能是 `host:port:user:pass`，程式卻要求 `socks5h://`；上線前也不確定 `WebRTC`、本地 `DNS` 或 `PAC` 分流規則是否真的生效。

為此，JoyProxy 開源了一整套**完全免費、無強制綁定的用戶端與轉發工具**，並配套 **`proxyip.io` 線上診斷工具箱**。它們既可直接掛載您自建的伺服器或任何第三方 HTTP/SOCKS5 節點（無需登入 JoyProxy 帳號），也能無縫銜接 JoyProxy 雲端線路。

---

## 一、開源工具全家桶與最佳搭配線路總覽

| 業務環節 / 痛點 | 免費工具或核心產品 | 關鍵能力與計費說明 |
| :--- | :--- | :--- |
| **本機免密轉發與區網共用閘道** | **[JoyProxy Proxy Server](https://www.joyproxy.com/zh-TW/products/proxy-server.html)**（`joyproxy-server`，Windows GUI/CLI & Linux） | **免費開源**。單一執行檔（`joyproxy sps`），將 `127.0.0.1:8080` 或區網請求透明轉發至帶帳密上游；支援 `--auth-url` 與 `--traffic-url` |
| **單瀏覽器實例隔離工作台** | **[JoyProxy 瀏覽器擴充元件](https://www.joyproxy.com/zh-TW/products/browser-extension.html)**（Chrome / Edge / Brave MV3） | **免費開源**。僅接管目前瀏覽器流量，不動系統代理；內建 `127.0.0.1:17890` 本地轉發器、WebRTC/時區/UA 控制與已登入線路直選 |
| **免 Root 安卓真機與模擬器分流** | **[JoyProxy Proxy Client](https://www.joyproxy.com/zh-TW/products/android-client.html)**（基於 `libbox` 的 Android APK） | **免費開源**。支援全域、**應用白名單**、**應用黑名單**分流，無需 Root 即可跑通 HTTP / SOCKS5 |
| **上線前 HTTP 與 SOCKS5 TCP/UDP 測通** | **[JoyProxy 代理檢測工具](https://www.joyproxy.com/zh-TW/products/tester.html)**（`JoyProxy-Tester-2.6.2.exe`） | **免費開源**。單節點快測與順序 API 批次驗證，支援真實 `SOCKS5 UDP ASSOCIATE` 探測 |
| **線上格式轉換、PAC 驗證與體檢** | `proxyip.io` **[代理格式轉換](https://proxyip.io/zh-TW/tools/proxy-formatter)**、**[配置產生器](https://proxyip.io/zh-TW/tools/proxy-setup)**、**[PAC 測試器](https://proxyip.io/zh-TW/tools/pac-tester)** 與 **[網站眼中的你](https://proxyip.io/zh-TW/who-am-i)** | **免費**。批次互轉 `host:port:user:pass` ↔ URI、產生各語言接入程式碼、除錯 PAC 規則並檢測 118 項指紋與防洩漏訊號 |
| **高併發動態多區採集池** | **[住宅代理（動態）](https://www.joyproxy.com/zh-TW/products/proxy-residential.html)**（`gate.joyproxy.com:9001`） | **$3.50/GB 起**，**流量永久不過期**，支援每次請求輪換或最長 1,440 分鐘黏性工作階段 |
| **長週期固定登入與店鋪/社群環境** | **[ISP（靜態住宅）代理](https://www.joyproxy.com/zh-TW/products/proxy-isp.html)**（`isp.joyproxy.com:<port>`） | **$3.00/IP/月起**（1/7/30/90/180/365 天租期，**不限流量**），下單支援「城市 + ASN」聯動鎖定 |
| **真機行動電信商網路與按需切換 IP** | **[真機獨享 4G/5G 行動代理](https://www.joyproxy.com/zh-TW/products/proxy-mobile-dedicated.html)**（`HOST:HTTP_PORT` / `SOCKS5_PORT`） | 100% 獨享實體 4G/5G SIM 卡，涵蓋 **17 國 31 家電信商**；2/7/14/30 天 **$25/2 天起**，**不限流量**，支援按需換 IP |

> [!TIP]
> **無訂閱綁約束縛，按需低門檻起步**：開源工具搭配 JoyProxy 雲端線路使用時，平台**不強制月度自動續約訂閱**。您可以先購買 **1 天靜態 ISP 試用**、**2 天真機 4G/5G 短租**或**永久不過期的動態住宅流量包**，支援銀行卡、**微信人民幣直付**以及 **7 鏈加密貨幣**（`USDT/USDC/TRX/BNB/ETH/SOL/BTC`），在 **[定價頁](https://www.joyproxy.com/zh-TW/pricing.html)** 儲值餘額更可永久享 **+10%（$100+）/ +20%（$1,000+）/ +30%（$10,000+）** 階梯贈金。

---

## 二、四端協同架構：讓每類環境各司其職

將本地工具、瀏覽器隔離、安卓分流與線上體檢串成一條乾淨鏈路，避免「全域代理一刀切」帶來的流量浪費與關聯風險：

```text
[ 本地腳本 / Playwright / 區網主機 ] ──► Proxy Server (127.0.0.1:8080 / 區網:8080) ──┐
                                                                                        │
[ Chrome / Edge 單瀏覽器視窗 ]       ──► 瀏覽器擴充元件 (內建 127.0.0.1:17890 中繼)   ├──► JoyProxy 雲端閘道
                                                                                        │    • gate.joyproxy.com:9001
[ Android 真機 / 桌面模擬器 ]        ──► Proxy Client APK (應用白名單 VPN 分流)       ┤    • isp.joyproxy.com:<port>
                                                                                        │    • 獨享 4G/5G HOST:PORT
[ 上線前測速與防洩漏門禁 ]           ──► Proxy Tester + proxyip.io/zh-TW/tools/*    ──┘
```

---

## 三、實戰一：用 Proxy Server（`joyproxy-server`）架設本地免密或區網中繼

**[JoyProxy Proxy Server](https://www.joyproxy.com/zh-TW/products/proxy-server.html)** 提供 Windows 桌面版（`joyproxy-gui.exe`）與命令列版（`joyproxy.exe`），以及 Linux 二進位檔（`joyproxy-linux-amd64` 與 CentOS 7 相容套件）。無需撰寫 `config.yaml`，一條 `joyproxy sps` 指令即可啟動高併發 HTTP/SOCKS5 閘道。

### 情境 A：為 Playwright 或舊版用戶端提供本機免密 `127.0.0.1:8080`
當本地程式僅支援無密碼代理或遇到 Chromium SOCKS5 帳密相容性限制時，讓 `joyproxy` 在本機監聽並替下游自動附加上游認證資訊。

若對接 **[住宅代理（動態）](https://www.joyproxy.com/zh-TW/products/proxy-residential.html)**，建議直接在控制台 **[端點產生器](https://www.joyproxy.com/admin-ip-extraction-center.html)** 複製 `GENERATED_USER`（或在腳本中使用文件化參數 `-zone-resi-region-<iso2>-session-<id>-sessTime-<min>`）：

```bash
# 本地監聽 8080（下游免密直連 http://127.0.0.1:8080），自動認證轉發至 JoyProxy 閘道
./joyproxy sps -S http -p ":8080" \
  -parent "http://GENERATED_USER:YOUR_PASSWORD@gate.joyproxy.com:9001"
```

### 情境 B：Linux 生產級 `systemd` 跳板機 + 外部認證與流量上報
在團隊區網跳板機或自動化排程伺服器上，可透過 `--no-detach` 交給 `systemd` 常駐託管，並搭配 `--auth-url` 與 `--traffic-url` 實現依請求動態指派不同 **[ISP（靜態住宅）](https://www.joyproxy.com/zh-TW/products/proxy-isp.html)** 上游與位元組級用量統計：

```bash
./joyproxy sps -S http -p ":8080" -g "YOUR_SERVER_PUBLIC_IP" \
  --auth-nouser \
  --auth-url "https://api.yourdomain.com/proxy-auth" \
  --traffic-url "https://api.yourdomain.com/proxy-traffic" \
  --no-detach
```

當您的 `--auth-url` 回傳 HTTP `200` 且標頭帶有 `upstream: http://user:pass@isp.joyproxy.com:<port>` 時，閘道會即時將該連線導向對應獨享節點。完整 CLI 參數與 `systemd` 範本請參閱 **[Proxy Server 說明文件](https://www.joyproxy.com/help/zh/getting-started/software/proxy-server)**。

---

## 四、實戰二：用 JoyProxy 瀏覽器擴充元件實現「只改目前瀏覽器」的環境隔離

**[JoyProxy 瀏覽器擴充元件](https://www.joyproxy.com/zh-TW/products/browser-extension.html)** 基於 Chromium Manifest V3（支援 Chrome、Edge、Brave 等 114+ 核心），所有代理與防洩漏規則僅作用於**目前瀏覽器實例**，完全不影響作業系統全域網路。

1. **安裝方式**：可於 Chrome Web Store 直接安裝，或在 GitHub Releases 下載離線包 `joyproxy-extension-unpacked.zip`，解壓後於 `chrome://extensions` 開啟**開發人員模式**並**載入未封裝項目**。
   - *Windows 離線包提示*：首次使用帶帳密的 HTTP 節點若出現 `Local relay is not running`，請至解壓目錄的 `scripts` 資料夾雙擊執行一次 **`install-relay.cmd`** 註冊本地轉發（預設 `127.0.0.1:17890`），再重新載入擴充元件即可。
2. **三種線路來源彈性切換**：
   - **自備代理（Proxy Address）**：貼上任意 `host:port`、`user:pass@host:port` 或 `http://` / `socks5://` 位址，**無需登入 JoyProxy 帳號**。
   - **API 輪詢（API Tab）**：填入任何服務商擷取介面，支援定時自動換 IP。
   - **JoyProxy 雲端直連（JoyProxy Tab）**：只要目前瀏覽器已登入 `joyproxy.com`，工作台會自動載入您帳戶下的動態住宅流量包與靜態節點，直接在下拉選單挑選國家、城市與黏性時長即可。
3. **先測再切，避免斷網誤操作**：先點擊 **Test** 核驗出口公網 IP、歸屬地與延遲，確認通過後再點擊 **Set as proxy** 接管瀏覽器流量。
4. **開啟防關聯與防洩漏保護**：在側邊工作台 **Advanced** 中啟用 **限制 WebRTC 洩漏**（`disable_non_proxied_udp`），將**語言與時區**、**User-Agent** 對齊至出口國家，並依需求切換 **僅白名單網域走代理**（預設已自動繞過 `localhost`、`127.0.0.1` 與 `*.joyproxy.com`）。

更多工作台功能與權限說明見 **[瀏覽器擴充元件說明文件](https://www.joyproxy.com/help/zh/getting-started/software/browser-extension)**。

---

## 五、實戰三：用 JoyProxy Proxy Client 在安卓真機與模擬器執行免 Root 應用分流

**[JoyProxy Proxy Client](https://www.joyproxy.com/zh-TW/products/android-client.html)**（基於 `libbox` 核心）呼叫 Android 標準 `VpnService` 實現本地迴圈轉發，在真機與雷電、MuMu、夜神等桌面模擬器中皆可**免 Root** 穩定運行。

1. **下載安裝**：從 GitHub Releases 下載官方簽章版 `app-release.apk` 並安裝。
2. **填寫各產品線對應的接入資訊**：
   - **動態住宅**：協定選 HTTP 或 SOCKS5，主機填 `gate.joyproxy.com`，連接埠 `9001`，填入 `GENERATED_USER` 與密碼。
   - **靜態 ISP**：主機填 `isp.joyproxy.com` 與控制台指派的連接埠（已綁定 IP 白名單的線路可留空帳密）。
   - **真機獨享 4G/5G 行動代理**：於控制台 **我的代理**（`admin-proxy-mobile-dedicated.html`）複製指派的 `HOST:HTTP_PORT` 或 `SOCKS5_PORT`，即可讓測試手機跑在 100% 獨享實體 SIM 卡的原生蜂巢 CGNAT 網路下，完整對齊行動端指紋與電信商 ASN。
3. **強烈建議啟用「應用白名單」分流**：僅勾選待測的跨境電商、社群或瀏覽器 App，讓日常通訊軟體或系統更新維持本地直連，既省流量又能避免觸發額外風控。
4. **先測通再連線**：在未連線狀態下點擊 **Test** 確認交握延遲正常，再點 **Connect** 看到頂部 VPN 鑰匙圖示即代表就緒。

詳細操作畫面與排障步驟見 **[Android 用戶端說明文件](https://www.joyproxy.com/help/zh/getting-started/software/android-client)**。

---

## 六、上線前聯動自檢：`Proxy Tester` + `proxyip.io` 線上工具箱

把代理正式投入日常營運或爬蟲叢集前，建議依序執行以下四步檢查：

1. **批次轉格式與產生程式碼**：先在 **[proxyip.io 代理格式轉換器](https://proxyip.io/zh-TW/tools/proxy-formatter)** 將 `host:port:user:pass` 批次轉為 `http://` 或 `socks5h://` 標準 URI；再用 **[代理配置產生器](https://proxyip.io/zh-TW/tools/proxy-setup)** 一鍵匯出 Python、Node.js 或 cURL 範例程式碼。
2. **驗證 PAC 分流策略**：在 **[proxyip.io PAC 測試器](https://proxyip.io/zh-TW/tools/pac-tester)** 模擬不同網域是否準確走代理或直連（延伸閱讀：[PAC 自動代理規則與瀏覽器分流設定入門](https://www.joyproxy.com/blog/zh-TW/getting-started/pac-file-split-routing-windows-macos-browsers/)）。
3. **核驗 HTTP 與 SOCKS5 UDP 連通性**：用桌面端 **[JoyProxy 代理檢測工具](https://www.joyproxy.com/zh-TW/products/tester.html)**（`JoyProxy-Tester-2.6.2.exe`）或線上 **[代理檢測器](https://proxyip.io/zh-TW/tools/proxy-checker)** 批次篩除假活或掉包節點（實作細節見：[代理批次測速與 SOCKS5 UDP 驗證入門](https://www.joyproxy.com/blog/zh-TW/getting-started/batch-proxy-testing-socks5-udp-extract-api-quickstart/)）。
4. **118 項指紋與防洩漏終檢**：在目標瀏覽器或安卓裝置開啟 **[proxyip.io 網站眼中的你](https://proxyip.io/zh-TW/who-am-i)**，確認出口 IP、ASN、DNS、WebRTC 與時區全部收斂一致（詳見：[proxyip.io「網站眼中的你」118 項指紋體檢實戰](https://www.joyproxy.com/blog/zh-TW/guides/proxyip-io-what-websites-see-browser-proxy-audit-guide/)）。

---

## FAQ

### 1. 不購買 JoyProxy 付費方案，也能免費使用這 4 款開源工具與 proxyip.io 嗎？
完全可以。`Proxy Server`、`瀏覽器擴充元件`、`Proxy Client` 與 `Proxy Tester` 皆採開源發佈且無實例數量限制，`proxyip.io` 線上工具箱亦免費開放。您可以直接填入自建伺服器或任何第三方代理使用；唯有對接 JoyProxy 雲端線路時才依控制台帳戶訂單計費。

### 2. 為什麼 Chrome 直接設定帶帳密的 SOCKS5 代理會失敗？怎麼解決最穩？
Chromium 核心原生不支援對 `SOCKS5` 代理自動注入使用者名稱與密碼。建議三種解法：一是改用 HTTP `CONNECT` 協定連線（JoyProxy 的 `gate.joyproxy.com:9001` 與 `isp.joyproxy.com:<port>` 皆在同一連接埠同時支援 HTTP 與 SOCKS5）；二是使用控制台 **IP 白名單** 免密接入；三是在本地啟動 **[Proxy Server](https://www.joyproxy.com/zh-TW/products/proxy-server.html)**（`127.0.0.1:8080`）完成透明認證轉發。

### 3. 安裝 JoyProxy 瀏覽器擴充元件後，會影響電腦上其他軟體的網路嗎？
不會。擴充元件透過瀏覽器原生的 Manifest V3 `chrome.proxy` 介面接管流量，只作用於目前瀏覽器設定檔，終端機命令列、其他瀏覽器或桌面通訊工具仍維持本機直連。

### 4. 在安卓真機或模擬器跑海外社群/App 測試時，搭配哪款 JoyProxy 線路通過率最高？
建議將 **[Proxy Client](https://www.joyproxy.com/zh-TW/products/android-client.html)**（開啟應用白名單）搭配 **[真機獨享 4G/5G 行動代理](https://www.joyproxy.com/zh-TW/products/proxy-mobile-dedicated.html)**。後者提供 17 國 31 家真實電信商的 100% 獨享實體 SIM 卡出口，原生具備高信任度的蜂巢 CGNAT 網路特徵，不限流量且支援隨時按需切換 IP。

### 5. 想先用免費工具聯合測試 JoyProxy 雲端節點，最低試用門檻是多少？
JoyProxy **不強制包月自動續約**：您可以購買 **1 天靜態 ISP 試用**（長租低至 $3.00/IP/月，不限流量）、**2 天真機 4G/5G 短租**（$25/2 天起）或 **永久不過期的動態住宅流量包**（$3.50/GB 起），支援銀行卡、**微信人民幣直付**與 **7 鏈加密貨幣**。
