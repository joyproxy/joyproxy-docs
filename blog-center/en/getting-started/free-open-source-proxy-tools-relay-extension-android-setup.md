---
title: "Free Open-Source Proxy Tools Quickstart (2026): Local Relay Server, Chrome Extension, Android Client & proxyip.io Workflow"
description: "Deploy JoyProxy's free open-source proxy toolkit—Proxy Server (joyproxy sps), Browser Extension, Android Client, and Proxy Tester—alongside proxyip.io web utilities to solve authenticated SOCKS5 limits, isolate browser profiles, and route mobile apps without root."
category: getting-started
date: 2026-12-19
---

# Free Open-Source Proxy Tools Quickstart (2026): Local Relay Server, Chrome Extension, Android Client & proxyip.io Workflow

Most teams assume proxy setup only means pasting a `host:port` string into a browser or scraper. In real production environments, four everyday friction points break that assumption immediately:

1. **Tools and browsers reject authenticated upstream proxies**: Chromium cannot natively inject `username:password` into `SOCKS5` proxies, and many legacy desktop apps, CLI tools, or Playwright/Selenium workflows only accept a passwordless `127.0.0.1:PORT` relay.
2. **Changing the OS system proxy leaks across every app**: Flipping the global Windows or macOS proxy sends Slack, IDE updates, and background daemons through your paid residential or mobile IP—burning traffic and mixing unrelated fingerprints.
3. **Mobile devices and emulators lack per-app routing**: Without per-app split tunneling, a test phone routes every background service through the same exit IP or requires fragile root hacks.
4. **Raw proxy lists arrive in mismatched formats and untested states**: Before deploying a node, you need clean URI conversion, PAC rule verification, and a check that `WebRTC` and `DNS` do not leak your real office IP.

JoyProxy maintains a **free, open-source client & gateway toolkit** alongside **`proxyip.io` web utilities** that work with **any standard HTTP/SOCKS5 proxy** (including your own servers or third-party endpoints—no JoyProxy account required) and connect seamlessly to JoyProxy's pay-as-you-go cloud lines when you scale.

---

## 1. The Free JoyProxy Toolkit & Best-Fit Cloud Lines at a Glance

Use the table below to match each layer of your workflow to the right open-source tool, online `proxyip.io` utility, or JoyProxy proxy tier:

| Layer / Job to Be Done | Free Tool or Best-Fit Product | Core Capabilities & Pricing |
| :--- | :--- | :--- |
| **Local Passwordless Relay & Shared LAN Gateway** | **[JoyProxy Proxy Server](https://www.joyproxy.com/products/proxy-server.html)** (`joyproxy-server`, Windows GUI/CLI & Linux) | **Free & open source**. Single executable (`joyproxy sps`); bridges `127.0.0.1:8080` or LAN traffic to authenticated upstreams; optional `--auth-url` and `--traffic-url` |
| **Per-Browser Isolated Proxy Workbench** | **[JoyProxy Browser Extension](https://www.joyproxy.com/products/browser-extension.html)** (Chrome / Edge / Brave MV3) | **Free & open source**. Applies proxies only inside that browser instance; built-in `127.0.0.1:17890` local relay, WebRTC/timezone/UA controls, signed-in JoyProxy line picker |
| **No-Root Android & Emulator Per-App Routing** | **[JoyProxy Proxy Client](https://www.joyproxy.com/products/android-client.html)** (`libbox`-based Android APK) | **Free & open source**. Routes HTTP/SOCKS5 traffic globally or via **Whitelist / Blacklist** per app—zero root required |
| **Pre-Flight HTTP & SOCKS5 TCP/UDP Validation** | **[JoyProxy Proxy Tester](https://www.joyproxy.com/products/tester.html)** (`JoyProxy-Tester-2.6.2.exe`) | **Free & open source**. Single & sequential batch checks for HTTP, SOCKS5 TCP, and real `SOCKS5 UDP ASSOCIATE` |
| **Browser-Based Formatting, PAC & Leak Checks** | `proxyip.io` **[Proxy Formatter](https://proxyip.io/tools/proxy-formatter)**, **[Proxy Setup](https://proxyip.io/tools/proxy-setup)**, **[PAC Tester](https://proxyip.io/tools/pac-tester)** & **[What Websites See](https://proxyip.io/who-am-i)** | **Free**. Convert `host:port:user:pass` ↔ URIs, generate ready-to-paste client snippets, test PAC rules, and audit 118 leak/fingerprint signals |
| **Dynamic Multi-Geo Crawling & Extraction** | **[Rotating Residential Proxies](https://www.joyproxy.com/products/proxy-residential.html)** (`gate.joyproxy.com:9001`) | From **$3.50/GB**, **traffic never expires**, sticky sessions up to 1,440 min or per-request rotation |
| **Fixed Account Logins & Persistent Sessions** | **[ISP (Static Residential) Proxies](https://www.joyproxy.com/products/proxy-isp.html)** (`isp.joyproxy.com:<port>`) | From **$3.00/IP/mo** (1/7/30/90/180/365-day terms, **unlimited traffic**); supports city + ASN selection |
| **Mobile Carrier Trust & On-Demand IP Reset** | **[Dedicated 4G/5G Mobile Proxy](https://www.joyproxy.com/products/proxy-mobile-dedicated.html)** (`HOST:HTTP_PORT` / `SOCKS5_PORT`) | 100% exclusive physical 4G/5G SIM across **17 countries & 31 carriers**; 2/7/14/30d from **$25/2d**, **unlimited data**, on-demand IP switch |

> [!TIP]
> **Zero Forced Monthly Subscriptions**: When pairing these free tools with JoyProxy cloud lines, you never have to commit to an auto-renewing subscription. Start with a **1-day Static ISP trial**, a **2-day Dedicated 4G/5G Mobile slot**, or non-expiring **Rotating Residential** GB packs—and pay via cards, **WeChat Pay (CNY)**, or **7-chain crypto** (`USDT/USDC/TRX/BNB/ETH/SOL/BTC`), with **+10% ($100+) / +20% ($1,000+) / +30% ($10,000+)** permanent balance top-up bonuses on the **[Pricing page](https://www.joyproxy.com/pricing.html)**.

---

## 2. Architecture: How the Four Open-Source Tools Fit Together

Rather than forcing one tool to handle every environment, route each surface through its dedicated layer:

```text
[ Local Apps / Playwright / LAN Team ] ──► Proxy Server (127.0.0.1:8080 / LAN:8080) ──┐
                                                                                        │
[ Chrome / Edge Browser Instance ]     ──► Browser Extension (127.0.0.1:17890 relay) ──┼──► JoyProxy Cloud Gateways
                                                                                        │    • gate.joyproxy.com:9001
[ Android Phone / Emulator Apps ]      ──► Proxy Client APK (Per-App Whitelist VPN)  ──┤    • isp.joyproxy.com:<port>
                                                                                        │    • Dedicated 4G/5G HOST:PORT
[ Pre-Flight Node Screening ]          ──► Proxy Tester + proxyip.io/tools/*         ──┘
```

---

## 3. Step-by-Step: Local & LAN Relay With JoyProxy Proxy Server (`joyproxy-server`)

**[JoyProxy Proxy Server](https://www.joyproxy.com/products/proxy-server.html)** (`joyproxy-server`) is a single-binary HTTP/SOCKS5 gateway for **Windows** (`joyproxy-gui.exe` desktop UI or `joyproxy.exe` CLI) and **Linux** (`joyproxy-linux-amd64` plus a CentOS 7 build)—requiring **no `config.yaml`**.

### Use Case A: Local Passwordless Relay for Playwright, Legacy Apps & SOCKS5 Auth
If a local script or desktop app rejects `user:pass` credentials, start `joyproxy sps` on `127.0.0.1:8080` and let it attach your upstream JoyProxy credentials automatically.

For **[Rotating Residential Proxies](https://www.joyproxy.com/products/proxy-residential.html)**, copy your `GENERATED_USER` directly from **[Endpoint Generator](https://www.joyproxy.com/admin-ip-extraction-center.html)** (or construct a documented sticky username with `-zone-resi-region-<iso2>-session-<id>-sessTime-<min>`):

```bash
# Linux / macOS / Windows CLI (passwordless local listener -> authenticated JoyProxy gateway)
./joyproxy sps -S http -p ":8080" \
  -parent "http://GENERATED_USER:YOUR_PASSWORD@gate.joyproxy.com:9001"
```

Now any local tool can simply point at `http://127.0.0.1:8080` without managing proxy auth headers.

### Use Case B: Production Linux `systemd` Gateway With External Auth & Traffic Hooks
For an office LAN jump host or multi-tenant automation server, run `joyproxy sps` under `systemd` (`--no-detach`) and optionally delegate per-connection authorization and byte reporting to your own HTTP backend (`--auth-url` and `--traffic-url`):

```bash
./joyproxy sps -S http -p ":8080" -g "YOUR_SERVER_PUBLIC_IP" \
  --auth-nouser \
  --auth-url "https://api.yourdomain.com/proxy-auth" \
  --traffic-url "https://api.yourdomain.com/proxy-traffic" \
  --no-detach
```

When `--auth-url` returns HTTP `200` with an `upstream: http://user:pass@isp.joyproxy.com:<port>` response header, `joyproxy-server` dynamically forwards that connection to the exact **[ISP (Static Residential)](https://www.joyproxy.com/products/proxy-isp.html)** or rotating line your backend assigned. Full CLI flags and `systemd` unit templates are documented in the **[Proxy Server Help Guide](https://www.joyproxy.com/help/getting-started/software/proxy-server)**.

---

## 4. Step-by-Step: Browser-Only Isolation With JoyProxy Browser Extension

**[JoyProxy Browser Extension](https://www.joyproxy.com/products/browser-extension.html)** (Manifest V3 for Chrome, Edge, Brave, Opera, and Vivaldi 114+) isolates proxy rules to **that single browser instance** without altering Windows or macOS system proxy settings.

1. **Install**: Add it directly from the Chrome Web Store, or load `joyproxy-extension-unpacked.zip` from GitHub Releases in `chrome://extensions` with **Developer mode** enabled.
   - *Windows Unpacked ZIP Tip*: If you use an authenticated HTTP proxy on the unpacked build and see **Local relay is not running**, open the unpacked `scripts/` folder and double-click **`install-relay.cmd`** once to register the extension's loopback forwarder (`127.0.0.1:17890`), then reload the extension.
2. **Choose Your Line Source**:
   - **Proxy Address**: Paste any `host:port`, `user:pass@host:port`, or `http://` / `socks5://` node (works with zero JoyProxy sign-in).
   - **API Tab**: Paste any extract API URL to test and rotate nodes on a schedule.
   - **JoyProxy Tab**: If signed into `joyproxy.com` in the same browser, pick your **Rotating** country/city/sticky duration or **Static** ports directly from the dropdown—no manual string copying needed.
3. **Test Before Applying**: Always click **Test** first to verify exit IP, country, and RTT latency; only click **Set as proxy** once the test passes.
4. **Harden Isolation in Workbench -> Advanced**:
   - Set **Proxy scope** to **Allowlist only** for target domains (or keep **All via proxy** while bypassing `localhost`, `127.0.0.1`, and `*.joyproxy.com`).
   - Enable **Limit WebRTC leaks** (`disable_non_proxied_udp`) and align **Language / Timezone** and **User-Agent** to your exit country.

See the **[Browser Extension Help Guide](https://www.joyproxy.com/help/getting-started/software/browser-extension)** for full side-panel and privacy permission details.

---

## 5. Step-by-Step: No-Root Mobile Routing With JoyProxy Proxy Client (Android)

**[JoyProxy Proxy Client](https://www.joyproxy.com/products/android-client.html)** (`joyproxy-client-android`, built on `libbox`) routes Android phone or desktop emulator (LDPlayer, MuMu, Nox) traffic over HTTP or SOCKS5 using Android's standard `VpnService`—**no root required**.

1. **Install the APK**: Download the signed `app-release.apk` from GitHub Releases and install it on your test device or emulator.
2. **Enter Your Endpoint**:
   - **Rotating Residential**: `gate.joyproxy.com`, Port `9001`, plus `GENERATED_USER` and `YOUR_PASSWORD`.
   - **Static ISP**: `isp.joyproxy.com` and your assigned port (whitelist-authenticated nodes can leave username/password blank).
   - **Dedicated 4G/5G Mobile Proxy**: Copy `HOST:HTTP_PORT` or `SOCKS5_PORT` from **My Proxies** (`admin-proxy-mobile-dedicated.html`) to pair a real Android device with an **exclusive physical 4G/5G SIM** across 17 countries and 31 carriers.
3. **Select Whitelist Scope (Recommended)**: Tap **Whitelist** and check **only** the specific browser or target app you are testing so system updaters and personal chat apps stay direct.
4. **Test Before Connect**: Tap **Test** while disconnected to confirm handshake latency, then tap **Connect** until the Android VPN key icon appears.

For emulator screenshots and troubleshooting, check the **[Android Client Help Guide](https://www.joyproxy.com/help/getting-started/software/android-client)**.

---

## 6. Pre-Flight Validation With Proxy Tester & `proxyip.io` Web Utilities

Before promoting any endpoint or PAC rule into production:

1. **Normalize & Generate Snippets**: Use **[proxyip.io Proxy Formatter](https://proxyip.io/tools/proxy-formatter)** to convert `host:port:user:pass` lists into `http://` or `socks5h://` URIs, and **[Proxy Setup](https://proxyip.io/tools/proxy-setup)** to export ready-to-run Python, Node.js, or cURL boilerplate.
2. **Test PAC Split-Routing Rules**: Validate domain bypasses with **[proxyip.io PAC Tester](https://proxyip.io/tools/pac-tester)** (also see our **[PAC File & Browser Split-Routing Quickstart](https://www.joyproxy.com/blog/getting-started/pac-file-split-routing-windows-macos-browsers/)**).
3. **Verify HTTP + SOCKS5 UDP**: Run single or sequential extract checks in **[JoyProxy Proxy Tester](https://www.joyproxy.com/products/tester.html)** (`JoyProxy-Tester-2.6.2.exe`) or bulk-probe exits in **[proxyip.io Proxy Checker](https://proxyip.io/tools/proxy-checker)** (covered in depth in our **[Batch Proxy Testing & SOCKS5 UDP Validation Quickstart](https://www.joyproxy.com/blog/getting-started/batch-proxy-testing-socks5-udp-extract-api-quickstart/)**).
4. **Run the 118-Signal Audit**: Open **[proxyip.io/who-am-i](https://proxyip.io/who-am-i)** inside your proxied browser or emulator to verify exit IP, ASN, DNS, WebRTC, and HTTP/2 alignment (see **[Auditing Proxy & Browser Fingerprints With proxyip.io](https://www.joyproxy.com/blog/guides/proxyip-io-what-websites-see-browser-proxy-audit-guide/)**).

---

## FAQ

### 1. Do I need a paid JoyProxy plan to use Proxy Server, Browser Extension, Proxy Client, or Proxy Tester?
No. All four open-source applications and all `proxyip.io` web utilities are **100% free** and work with your own self-hosted proxies, third-party endpoints, or extract APIs without signing into JoyProxy. Cloud bandwidth billing only applies when you connect them to your JoyProxy account lines.

### 2. Why does Chrome fail with authenticated SOCKS5 proxies, and how does JoyProxy solve it?
Chromium browsers do not natively support `username:password` authentication on `SOCKS5` proxy configs. You can either use the **HTTP `CONNECT`** port on JoyProxy gateways (`gate.joyproxy.com:9001` and `isp.joyproxy.com:<port>` both accept HTTP and SOCKS5 on the same port), add your exit IP to **IP Whitelist**, or run **[JoyProxy Proxy Server](https://www.joyproxy.com/products/proxy-server.html)** (`joyproxy sps`) locally on `127.0.0.1:8080` so the relay injects credentials transparently.

### 3. Does JoyProxy Browser Extension change my Windows or macOS system proxy?
No. Built on Chrome Manifest V3 (`chrome.proxy`), the extension applies proxy rules strictly to **the active browser profile/instance**, leaving your terminal, IDE, and other desktop apps on your direct network.

### 4. Which JoyProxy proxy line should I pair with Android Client for strict mobile or social QA?
For long-lived mobile sessions, app localization QA, or carrier-sensitive social workflows, pair **[Proxy Client](https://www.joyproxy.com/products/android-client.html)** with **[Dedicated 4G/5G Mobile Proxy](https://www.joyproxy.com/products/proxy-mobile-dedicated.html)** (`HOST:HTTP_PORT` or `SOCKS5_PORT` from **My Proxies**). It gives you an exclusive physical SIM across 17 countries and 31 carriers with unlimited data and on-demand IP resets—without monthly subscription lock-in.

### 5. Can I test these tools with JoyProxy cloud lines before committing to a monthly plan?
Yes. JoyProxy enforces **no forced monthly subscription**. You can start with a **1-day Static ISP trial**, a **2-day Dedicated 4G/5G Mobile rental** ($25/2d), or non-expiring **Rotating Residential** GBs ($3.50/GB+), paying via cards, WeChat Pay (CNY), or 7-chain crypto (`USDT/USDC/TRX/BNB/ETH/SOL/BTC`).
