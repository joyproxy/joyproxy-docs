---
title: "Batch Proxy Testing & SOCKS5 UDP Validation Quickstart: JoyProxy Tester, Extract API & Online Pool Diagnostics (2026)"
description: "Stop deploying untested proxy lists that fail with 407, burst 429s, or broken UDP forwarding. Learn how to batch-validate HTTP and SOCKS5 TCP/UDP proxies with JoyProxy Tester, automate OpenAPI /v2/extract and whitelist sync in Python, and normalize bulk lists on proxyip.io."
category: getting-started
date: 2026-12-10
---

# Batch Proxy Testing & SOCKS5 UDP Validation Quickstart: JoyProxy Tester, Extract API & Online Pool Diagnostics (2026)

Most proxy troubleshooting tickets do not start with a dead upstream network—they start because an engineering or operations team pasted a raw proxy list straight into Playwright, Scrapy, or an antidetect browser without running a **protocol-level pre-flight check**:

1. **TCP-only testers give false passes on SOCKS5 UDP**: A proxy can pass a basic HTTP `GET` or TCP handshake while silently dropping `SOCKS5 UDP ASSOCIATE` packets—breaking remote DNS resolution, QUIC/HTTP3 transport, mobile SDK telemetry, and streaming tools.
2. **Parallel testing bursts trigger `429` rate limits on Extract APIs**: Pointing a 50-thread scanner at a provider's extraction endpoint pulls faster than the API's rate window allows, filling your logs with `429 Too Many Requests` instead of usable nodes.
3. **Inconsistent URI formats break client parsers**: Some tools export `host:port:user:pass`, others expect `http://user:pass@host:port` or `socks5h://`, and unescaped special characters (`@`, `:`, `#`) in passwords cause immediate `407 Proxy Authentication Required` errors.
4. **Dynamic cloud or office IPs fall out of Whitelist**: Ephemeral CI runners, autoscaling VPS nodes, and office connections with rotating public IPs fail whitelist checks unless the current egress IP is synced programmatically before tests begin.

This quickstart shows how to combine **free open-source JoyProxy tools**, **online `proxyip.io` diagnostics**, and **JoyProxy OpenAPI v2** endpoints into a repeatable pre-flight validation pipeline.

---

## 1. Choosing the Right Validation Tool & Proxy Tier

Every tool in this stack is free to use—even with third-party proxy endpoints—and pairs natively with JoyProxy's pay-as-you-go lines when you need production bandwidth:

| Layer / Role | Best Tool or Product | Key Capabilities & Pricing |
| :--- | :--- | :--- |
| **Desktop Single & Sequential Batch Tester** | **[JoyProxy Proxy Tester](https://www.joyproxy.com/products/tester.html)** (`JoyProxy-Tester-2.6.2.exe`, open source) | **Free**. Tests HTTP/HTTPS, SOCKS5 TCP, and real **SOCKS5 UDP** (`UDP ASSOCIATE` + DNS `8.8.8.8:53`), sequential Extract API queue, multi-channel geo lookup, Windows browser proxy sync |
| **Online Format & Purity Diagnostics** | **[Proxy Formatter](https://proxyip.io/tools/proxy-formatter)** & **[Proxy Checker](https://proxyip.io/tools/proxy-checker)** on `proxyip.io` | **Free**. Bulk-converts `host:port:user:pass` ↔ URI formats, checks real exit IP, country/ASN, and pairs with **[Leak Tests](https://proxyip.io/tools/leak-tests)** |
| **Per-Browser Isolated Testing** | **[JoyProxy Browser Extension](https://www.joyproxy.com/products/browser-extension.html)** (Chrome / Edge) | **Free**. Tests & applies proxies only inside the browser instance without touching Windows/macOS system proxy settings |
| **Dynamic Batch-Extraction Pool** | **[Rotating Residential Proxies](https://www.joyproxy.com/products/proxy-residential.html)** (`gate.joyproxy.com:9001`) | From **$3.50/GB**, **traffic never expires**, sticky sessions up to 1,440 min or per-request rotation |
| **Mobile Carrier Exit Validation** | **[Rotating Mobile Proxies](https://www.joyproxy.com/products/proxy-mobile.html)** (`gate.joyproxy.com:9001`) | From **$4.00/GB**, **traffic never expires**, real cellular carrier ASNs for strict mobile/social targets |
| **Pre-Validated Fixed Account IPs** | **[ISP (Static Residential) Proxies](https://www.joyproxy.com/products/proxy-isp.html)** (`isp.joyproxy.com:<port>`) | From **$3.00/IP/mo** (1/7/30/90/180/365-day terms, **unlimited traffic**); validate once, bind long-term |

> [!TIP]
> Start small before scaling: JoyProxy requires **no forced monthly subscription**—you can test with a 1-day Static ISP trial or a non-expiring 1 GB Rotating Residential pack, and pay via cards, WeChat Pay (CNY), or 7-chain crypto with +10% / +20% / +30% balance top-up bonuses.

---

## 2. Step-by-Step: Validating Single Nodes & SOCKS5 UDP with JoyProxy Proxy Tester

On Windows, **[JoyProxy Proxy Tester](https://www.joyproxy.com/products/tester.html)** runs as a standalone, zero-install executable (`JoyProxy-Tester-2.6.2.exe` from GitHub Releases) or from Python 3.10+ source (`python app.py`). On first launch it creates `joyproxy_tester.json` in your system data directory to persist your extract APIs, timeout defaults, and geo-lookup channels.

### A. Single Test (Smart Clipboard Parsing + Browser Sync)

1. Open **Single Test** from the left navigation bar and confirm your **current public IP** displayed in the header bar so you have a clear direct baseline.
2. Select the exact transport mode at the top:
   - **`HTTP / TCP`**: Standard HTTP/HTTPS `CONNECT` proxy check.
   - **`SOCKS5 / TCP`**: TCP tunnel check for SOCKS5 ports.
   - **`SOCKS5 / UDP`**: Sends a real **`SOCKS5 UDP ASSOCIATE`** request over the TCP control channel, then transmits a live DNS query (default `8.8.8.8:53`) through the proxy's assigned UDP relay port and measures UDP round-trip latency.
3. Paste your endpoint in any common format—smart clipboard parsing automatically splits host, port, username, and password:
   - `isp.joyproxy.com:10001` (whitelist-authenticated static line)
   - `USER:PASS@isp.joyproxy.com:10001`
   - `socks5://GENERATED_USER:YOUR_PASS@gate.joyproxy.com:9001`
4. *(Optional)* Toggle **Sync browser proxy during the test** if you want to immediately inspect a target site in Chrome or Edge using that verified node, then click **Clear browser proxy settings** when done.
5. Click **Start Testing** and check the result card for **HTTP status**, **RTT latency**, **real exit public IP**, and **country**.

For full CLI/GUI installation steps and source build commands (`python build_pc.py`), see the **[Proxy Tester documentation](https://www.joyproxy.com/help/getting-started/software/proxy-tester)**.

### B. Batch Test (Sequential Extract API Queue Without `429` Bursts)

When monitoring an extraction pool or screening rotating nodes over time:

1. Go to **Settings**, add your provider Extract API URL (for example, JoyProxy `/v2/extract`), set a default timeout (10s default), and choose your geo-lookup channel (`ipinfo.io`, `ipwhois.app`, `ip-api.com`, `api.myip.com`, or **Custom URL**).
   - *Reminder*: Whitelist your machine's public IP in the console before calling an IP-whitelisted extract API, or prefill shared username/password credentials in **Settings**.
2. Switch to **Batch Test**, choose the saved **Extract API**, and configure **Extract count** and **Test interval** (seconds, minutes, hours, or days).
3. Click **Start Batch Test**. JoyProxy Tester intentionally executes a **strict single sequential queue**—pulling and probing one node at a time—so you never trigger burst `429` limits while measuring real success rate, average latency, and live log rows.
4. Need a single fresh exit on demand? Click **Manual Single Test** to pull and verify one new IP immediately.

---

## 3. Linux, macOS & CI/CD Workflow: Whitelist Sync + Extract API + Python Batch Validator

If your scrapers or QA pipelines run on Linux servers, macOS laptops, or ephemeral Docker runners, you can mirror the same sequential pre-flight check in Python while automating **IP Whitelist synchronization** via JoyProxy OpenAPI v2:

```text
[ Runner / Dev Machine ]
        │
        ├─ 1. POST /v2/whitelist/add  (Register current public IP before run)
        ├─ 2. GET  /v2/extract        (Pull residential / cellular / isp endpoints)
        ├─ 3. Sequential Async Probe  (Verify HTTP 200, exit IP, ASN & latency)
        └─ 4. POST /v2/whitelist/remove (Clean up ephemeral runner IP on exit)
```

For rotating credentials, you can either copy `GENERATED_USER` directly from **[Endpoint Generator](https://www.joyproxy.com/admin-ip-extraction-center.html)** (for `gate.joyproxy.com:9001`), or use `/v2/extract` with your `API_Token` from the same page (`network_type=residential`, `cellular`, or `isp`). Always keep your **AI Access Token** separate from your **API Token** and proxy **Username/Password**.

```python
import os
import time
import httpx

API_TOKEN = os.environ["JOYPROXY_API_TOKEN"]
GATE_USER = os.environ["JOYPROXY_GATE_USER"]  # GENERATED_USER from Endpoint Generator
GATE_PASS = os.environ["JOYPROXY_GATE_PASS"]
HEADERS = {"Authorization": f"Bearer {API_TOKEN}", "Content-Type": "application/json"}


def sync_whitelist(action: str, public_ip: str, remark: str = "batch-runner") -> None:
    """Register or remove this runner's public IP via JoyProxy OpenAPI v2."""
    url = f"https://api.joyproxy.com/v2/whitelist/{action}"
    with httpx.Client(timeout=10.0) as client:
        resp = client.post(url, headers=HEADERS, json={"ip": public_ip, "remark": remark})
        resp.raise_for_status()
        print(f"whitelist/{action}:", resp.json())


def extract_endpoints(network_type: str = "residential", country_iso: str = "US", count: int = 5) -> list[str]:
    """Pull proxy endpoints from /v2/extract (supports residential, cellular, isp)."""
    params = {
        "token": API_TOKEN,
        "network_type": network_type,
        "country_iso": country_iso,
        "count": count,
        "format": "json",
    }
    with httpx.Client(timeout=15.0) as client:
        resp = client.get("https://api.joyproxy.com/v2/extract", params=params)
        resp.raise_for_status()
        data = resp.json()
        return [item["proxy_url"] for item in data.get("data", {}).get("list", []) if item.get("proxy_url")]


def probe_proxy(proxy_url: str, label: str) -> dict | None:
    """Measure RTT and verify exit IP + ASN cleanly using remote DNS (socks5h / HTTP CONNECT)."""
    started = time.perf_counter()
    try:
        with httpx.Client(proxy=proxy_url, timeout=12.0) as client:
            r = client.get("https://ipinfo.io/json")
            r.raise_for_status()
            rtt_ms = round((time.perf_counter() - started) * 1000, 1)
            info = r.json()
            return {
                "label": label,
                "ip": info.get("ip"),
                "country": info.get("country"),
                "org": info.get("org"),
                "rtt_ms": rtt_ms,
            }
    except Exception as exc:
        print(f"[FAIL] {label}: {exc}")
        return None


if __name__ == "__main__":
    # 1. Verify a sticky rotating residential session (10 min TTL)
    sticky_proxy = (
        f"http://{GATE_USER}-zone-resi-region-us-session-qa01-sessTime-10:"
        f"{GATE_PASS}@gate.joyproxy.com:9001"
    )
    print("Sticky probe:", probe_proxy(sticky_proxy, "gate-resi-us-10m"))

    # 2. Optional: whitelist current IP, extract & sequentially probe a batch
    my_ip = httpx.get("https://api.ipify.org", timeout=5.0).text.strip()
    sync_whitelist("add", my_ip)
    try:
        for idx, endpoint in enumerate(extract_endpoints("residential", "US", count=5), start=1):
            res = probe_proxy(endpoint, f"batch-{idx}")
            if res:
                print("[PASS]", res)
            time.sleep(0.5)  # Gentle pacing avoids burst rate limits
    finally:
        sync_whitelist("remove", my_ip)
```

For full pool-caching patterns that keep extracted nodes in a local `queue.Queue()` and avoid repeated API hits, read **[Programmatic Extraction and Local Proxy Pool](https://www.joyproxy.com/help/best-practices/developer/build-proxy-list)** and **[Sync IP Whitelist via API](https://www.joyproxy.com/help/best-practices/developer/sync-whitelist)**. If you are building production circuit breakers on top of this probe, see **[Proxy Pool Health Checks, Circuit Breakers & Auto-Failover](https://www.joyproxy.com/blog/guides/proxy-pool-health-check-circuit-breaker-failover-guide/)**.

---

## 4. Formatting Bulk Lists & Running Browser Pre-Flight Checks on `proxyip.io`

Before importing validated endpoints into AdsPower, Playwright, or your team's shared sheets, clean up formatting and verify browser-level behavior:

1. **Normalize mixed proxy strings with [Proxy Formatter](https://proxyip.io/tools/proxy-formatter)**:
   - Convert legacy `host:port:user:pass` or CSV exports into `http://user:pass@host:port` or `socks5://user:pass@host:port` in one pass—eliminating syntax errors when switching between curl, Python, and antidetect browsers.
2. **Verify exit purity with [Proxy Checker](https://proxyip.io/tools/proxy-checker)**:
   - Quickly inspect exit IP geolocation, carrier/ISP organization, and proxy headers without installing desktop software.
3. **Run browser-level leak checks before account login**:
   - Load your static ISP (`isp.joyproxy.com:<port>`) or rotating line into **[JoyProxy Browser Extension](https://www.joyproxy.com/products/browser-extension.html)** (which isolates rules to Chrome/Edge only and does not alter system proxy settings), then run **[Leak Tests](https://proxyip.io/tools/leak-tests)** to confirm zero WebRTC, DNS, or IPv6 leaks.
   - For a full 118-signal fingerprint and leak walkthrough, see **[Auditing Proxy & Browser Fingerprints With proxyip.io](https://www.joyproxy.com/blog/guides/proxyip-io-what-websites-see-browser-proxy-audit-guide/)** and **[Verify Proxy Connectivity & Exit IP](https://www.joyproxy.com/help/best-practices/browser/verify-proxy)**.

---

## FAQ

### 1. Why does a proxy pass HTTP tests in curl but fail SOCKS5 UDP validation?
HTTP `CONNECT` and standard SOCKS5 `CONNECT` only establish TCP streams. Features that rely on UDP—such as remote DNS over SOCKS5, HTTP/3 (QUIC), VoIP/WebRTC media relays, or mobile app telemetry—require the proxy server to support the **`SOCKS5 UDP ASSOCIATE`** command and allow outbound UDP packets. **JoyProxy Proxy Tester** explicitly tests this by negotiating `UDP ASSOCIATE` and sending a live DNS query (`8.8.8.8:53`) through the assigned relay port.

### 2. Why should I use `socks5h://` instead of `socks5://` in Python, curl, and scrapers?
With `socks5://`, your local machine resolves domain names using your local ISP DNS before sending the destination IP to the proxy—causing **DNS leaks** and exposing target domains to your local resolver. Using `socks5h://` (where `h` stands for hostname resolution on the proxy) forwards the hostname through the proxy tunnel so DNS resolves near the exit IP. Learn more in **[DNS Leaks, WebRTC Exposure & IPv6 Bypass](https://www.joyproxy.com/blog/technical/dns-webrtc-ipv6-proxy-leaks/)**.

### 3. Does JoyProxy Proxy Tester work with non-JoyProxy endpoints?
Yes. Both **JoyProxy Proxy Tester** and **JoyProxy Browser Extension** are 100% free, open-source tools that accept any standard HTTP/HTTPS or SOCKS5 `host:port`, `user:pass@host:port`, or third-party extract API URL without requiring a JoyProxy login.

### 4. Why do I get `407 Proxy Authentication Required` even with the right password?
Two common causes: (1) special characters (`@`, `:`, `/`, `#`, `?`) in your password were not URL-encoded before placing them inside `http://user:pass@host:port`, or (2) you pasted your **API Token** or **AI Access Token** instead of the **Proxy Username/Password** from **Users & Whitelist** (or `GENERATED_USER` from **Endpoint Generator**). Review **[JoyProxy Whitelist, Credentials & First Endpoint](https://www.joyproxy.com/blog/getting-started/whitelist-credentials-setup/)** to verify credential separation.

### 5. Should I use Rotating Residential or Static ISP proxies after validating my workflow?
Use **[Rotating Residential Proxies](https://www.joyproxy.com/products/proxy-residential.html)** (`gate.joyproxy.com:9001`, from `$3.50/GB`, never expires) when your workload needs broad geographic sampling, fresh IPs per request, or 1–1,440 minute sticky scraping sessions. Switch to **[ISP (Static Residential) Proxies](https://www.joyproxy.com/products/proxy-isp.html)** (`isp.joyproxy.com:<port>`, from `$3.00/IP/mo`, unlimited traffic) when you need one stable, dedicated IP locked to a specific City + ASN for long-term account logins.
