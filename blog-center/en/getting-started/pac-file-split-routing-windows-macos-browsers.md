---
title: "PAC File & Browser Split-Routing Quickstart: Domain Rules on Windows, macOS, Chrome & Firefox (2026)"
description: "Learn how to write a Proxy Auto-Config (PAC) file with FindProxyForURL to route only target domains through JoyProxy on Windows, macOS, Chrome, and Firefox—avoiding bandwidth waste, 407 auth pitfalls, and local DNS leaks."
category: getting-started
date: 2026-11-30
---

# PAC File & Browser Split-Routing Quickstart: Domain Rules on Windows, macOS, Chrome & Firefox (2026)

Turning on a **global system proxy** on Windows or macOS is one of the fastest ways to break local development and waste metered proxy traffic:

* *"I turned on Windows system proxy for a scraping test, and Windows Update plus OneDrive burned 3 GB of residential bandwidth in an hour."*
* *"My corporate VPN, Slack, and `localhost:3000` dev server stopped loading the moment I set an OS-wide proxy."*
* *"I wrote a `proxy.pac` file, pointed Chrome to `file:///C:/proxy.pac`, and Chromium silently ignored it."*
* *"My PAC script routes traffic correctly, yet Chrome keeps popping up a `407 Proxy Authentication Required` dialog on every tab."*

A **PAC (Proxy Auto-Config)** file solves the split-routing problem natively using a tiny JavaScript function—`FindProxyForURL(url, host)`—so **only target domains** traverse your proxy while internal hosts, OS updates, and heavy media go `DIRECT`. Better yet, you can validate every rule locally in seconds before touching system settings.

---

## 1. Choose the Right Auth & Routing Model Before Writing a PAC File

There is one hard rule in the PAC specification that catches most operators off guard:

> [!IMPORTANT] PAC Files Cannot Embed `username:password`
> Standard `FindProxyForURL` return strings (`"PROXY host:port"` or `"SOCKS5 host:port"`) **do not support inline credentials**. If the proxy requires `user:pass` authentication, browsers either prompt you interactively or fail background requests with `407`.

Match your JoyProxy line to the desktop routing method that works cleanly without `407` loops:

| Desktop Workflow | Recommended JoyProxy Line | Routing & Auth Method | Why It Fits |
| :--- | :--- | :--- | :--- |
| **OS-wide or domain-split PAC file on Windows / macOS** | **[Static ISP Proxies](https://www.joyproxy.com/products/proxy-isp.html)** (`isp.joyproxy.com`) or **[Datacenter Proxies](https://www.joyproxy.com/products/proxy-datacenter.html)** (`dc.joyproxy.com`) | PAC file + **IP Whitelist** in JoyProxy Console | Zero password prompts, unmetered bandwidth, fixed city/ASN identity |
| **Chrome-only switching with Rotating Residential / Mobile / Business** | **[Residential Proxies](https://www.joyproxy.com/products/proxy-residential.html)** (`-zone-resi`), **[Mobile Proxies](https://www.joyproxy.com/products/proxy-mobile.html)** (`-zone-cellular`), or **[Business Proxies](https://www.joyproxy.com/products/proxy-business.html)** (`-zone-biz`) | **[JoyProxy Browser Extension](https://www.joyproxy.com/products/browser-extension.html)** | Handles `gate.joyproxy.com:9001` long `user:pass` strings inside Chrome without altering OS proxy |
| **Isolated manual QA / multi-region browser profiles** | Any JoyProxy line (Static or Rotating) | **Firefox** per-profile network settings or Chrome profile flags | Firefox maintains its own independent proxy & remote DNS configuration |
| **Automated anti-bot extraction without browser plumbing** | **[Web Scraping API](https://www.joyproxy.com/products/web-unblocker.html)** (`api.joyproxy.com`) | Direct HTTPS REST call | No PAC, browser session, or IP rotation logic needed |

---

## 2. Production-Ready `proxy.pac` Template (Allowlist Split-Routing)

There are two ways to design a PAC file:

* **Allowlist mode (Recommended)**: Return `"DIRECT"` by default, and send **only explicitly matched target domains** through the proxy. This guarantees OS updates, video calls, and local tools never leak onto metered proxy bandwidth.
* **Blocklist mode**: Send everything through the proxy except private IPs and excluded domains. Only use this with unmetered **[Static ISP](https://www.joyproxy.com/products/proxy-isp.html)** or **[Datacenter Proxies](https://www.joyproxy.com/products/proxy-datacenter.html)** when you intentionally want full-browser egress protection.

Save the following allowlist template as `proxy.pac` (replace `isp.joyproxy.com:YOUR_PORT` with your assigned JoyProxy Entry Point and port, and add your office/home public IP to **Users & Whitelist**):

```javascript
function FindProxyForURL(url, host) {
  // 1. Always bypass local hostnames and loopback addresses
  if (
    isPlainHostName(host) ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    shExpMatch(host, "*.local")
  ) {
    return "DIRECT";
  }

  // 2. Skip private RFC1918 / link-local IP literals (fast string check, no DNS stall)
  if (
    /^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(host)
  ) {
    return "DIRECT";
  }

  // 3. Bypass heavy OS updates, cloud sync, and static media CDNs
  if (
    dnsDomainIs(host, ".windowsupdate.com") ||
    dnsDomainIs(host, ".icloud.com") ||
    dnsDomainIs(host, ".googleapis.com") ||
    shExpMatch(host, "*.cloudfront.net")
  ) {
    return "DIRECT";
  }

  // 4. Route target e-commerce, SERP, or SaaS domains via JoyProxy Static ISP
  // Failover chain: Primary Static ISP -> Backup Datacenter -> Direct (or drop DIRECT for fail-closed)
  if (
    dnsDomainIs(host, ".example-target.com") ||
    shExpMatch(host, "ipinfo.io") ||
    shExpMatch(host, "*.amazon.com")
  ) {
    return "PROXY isp.joyproxy.com:YOUR_PORT; PROXY dc.joyproxy.com:BACKUP_PORT";
  }

  // 5. Everything else stays direct (zero bandwidth waste)
  return "DIRECT";
}
```

### Three Rules for Fast, Bug-Free `FindProxyForURL` Scripts

1. **Minimize `dnsResolve(host)` calls**: Calling `dnsResolve()` on every request forces synchronous DNS lookups on the browser's network thread, visibly freezing page loads—and it can also leak target domains to your local ISP DNS resolver before the proxy even connects. Match hostnames and IP-literal regexes first.
2. **Know `dnsDomainIs` vs `shExpMatch`**: `dnsDomainIs(host, ".example.com")` matches subdomains (`app.example.com`) cleanly, whereas `host === "example.com"` or `shExpMatch(host, "*.example.com")` covers apex vs wildcard matching.
3. **Choose Fail-Open vs Fail-Closed**: Appending `; DIRECT` at the end (`"PROXY host:port; DIRECT"`) falls back to your real IP if the proxy is unreachable. For sensitive multi-account or geo-locked workflows, **omit `; DIRECT`** so traffic fails closed instead of exposing your real IP.

### Test Your PAC File Before Applying It

Paste your script and a list of test URLs into the free **[JoyProxy PAC File Tester](https://www.joyproxy.com/products/pac-file-tester.html)**. It evaluates `FindProxyForURL(url, host)` directly inside your browser tab (the file is never uploaded) and shows the exact routing decision for every URL.

If you also need to reformat credential lists (`host:port:user:pass` → `user:pass@host:port`, `curl`, or JSON) or generate ready-to-paste OS settings from a single proxy line, use the **[JoyProxy Proxy Formatter](https://www.joyproxy.com/products/proxy-formatter.html)** and **[JoyProxy Proxy Setup Generator](https://www.joyproxy.com/products/proxy-setup-generator.html)**—both run 100% locally in your browser.

---

## 3. Why `file://` PAC URLs Fail in Modern Browsers (and the 5-Second Fix)

Modern versions of Windows (`WinHTTP`), macOS, Chrome, and Edge increasingly restrict or ignore `file:///C:/proxy.pac` URLs for security reasons.

Instead of troubleshooting silent `file://` failures, serve your `proxy.pac` over localhost HTTP in one command:

```bash
# Run from the folder containing proxy.pac (bound strictly to loopback 127.0.0.1)
python3 -m http.server 8787 --bind 127.0.0.1
```

Your reliable PAC URL across Windows, macOS, Chrome, and Firefox is now:

```text
http://127.0.0.1:8787/proxy.pac
```

*(Tip: When you edit `proxy.pac`, append `?v=2` to the URL when re-saving OS/browser settings so the network stack flushes its cached PAC file immediately.)*

---

## 4. Applying PAC & Proxy Settings on Windows, macOS, Chrome & Firefox

### Windows 11 / Windows 10

1. Open **Settings → Network & internet → Proxy**.
2. Under **Automatic proxy setup**, click **Set up** next to **Use setup script**.
3. Toggle **Use setup script** to **On**, paste `http://127.0.0.1:8787/proxy.pac`, and click **Save**.
4. *(Alternative — Manual static host without PAC)*: Under **Manual proxy setup**, toggle **Use a proxy server** On, enter `isp.joyproxy.com` and your port, and put `localhost;127.*;10.*;172.16.*;192.168.*;*.local` in the **Use the proxy server except for addresses that start with the following entries** box.

### macOS (Sonoma / Sequoia)

1. Open **System Settings → Network**, select your active **Wi-Fi** or **Ethernet** interface, and click **Details... → Proxies**.
2. Toggle **Automatic proxy configuration** ON and enter `http://127.0.0.1:8787/proxy.pac`.
3. Click **OK** to apply.

For scripted setups or CI Mac minis, use `networksetup`:

```bash
# Set PAC URL on Wi-Fi interface
networksetup -setautoproxyurl "Wi-Fi" "http://127.0.0.1:8787/proxy.pac"
networksetup -setautoproxystate "Wi-Fi" on

# Disable when finished
networksetup -setautoproxystate "Wi-Fi" off
```

### Google Chrome & Microsoft Edge

By default, Chrome and Edge inherit the Windows or macOS system proxy. When you want **zero OS impact**:

* **For Rotating Residential / Mobile / Business Proxies (`gate.joyproxy.com:9001`)**: Install the **[JoyProxy Browser Extension](https://www.joyproxy.com/products/browser-extension.html)**, which handles `username:password` sticky sessions (`-session-<id>-sessTime-<min>`) exclusively inside Chrome without touching system proxy settings.
* **For an isolated Chrome profile with its own PAC file**: Launch Chrome from a shortcut or terminal with a separate `--user-data-dir` and `--proxy-pac-url`:

```bash
chrome --user-data-dir="/tmp/jp-profile-us" --proxy-pac-url="http://127.0.0.1:8787/proxy.pac"
```

### Mozilla Firefox (Independent Network Stack + Remote DNS)

Firefox is ideal for proxy testing because it does **not** have to follow OS proxy settings and supports forcing DNS lookups through SOCKS5:

1. Open **Settings → General → Network Settings → Settings...**.
2. Choose **Automatic proxy configuration URL** (`http://127.0.0.1:8787/proxy.pac`) **or** **Manual proxy configuration** (for a single Static ISP / Datacenter `SOCKS5` or `HTTP` endpoint).
3. If using `SOCKS5`, **check "Proxy DNS when using SOCKS v5"** (and disable DNS over HTTPS in Firefox Privacy settings if testing strict exit-node DNS alignment) so domain names resolve at the proxy exit rather than leaking via your local ISP.

---

## 5. Verification & Troubleshooting Checklist

Before running production work, verify both connectivity and split-routing boundaries:

1. **Batch-check your endpoints first**: Use **[JoyProxy Tester](https://www.joyproxy.com/products/tester.html)** (desktop app supporting `HTTP`, `SOCKS5 TCP`, and `SOCKS5 UDP`) to confirm outbound IP, country/city geolocation, and latency.
2. **Test a proxied domain**: Visit `https://ipinfo.io/json` (included in the PAC rule above) and confirm it returns your JoyProxy exit IP and ASN.
3. **Test a bypassed domain**: Visit a domain *not* matched by your PAC allowlist (or `http://localhost:3000`) and confirm it stays on your local IP / direct connection.

| Symptom | Most Likely Cause | Fix |
| :--- | :--- | :--- |
| **Repeated `407 Proxy Authentication Required` popups** | Using `gate.joyproxy.com:9001` inside a PAC file without credential support | Switch to **[Static ISP](https://www.joyproxy.com/products/proxy-isp.html)** / **[Datacenter](https://www.joyproxy.com/products/proxy-datacenter.html)** + **IP Whitelist**, or use **[JoyProxy Browser Extension](https://www.joyproxy.com/products/browser-extension.html)** for rotating lines |
| **PAC file is completely ignored on Windows / Chrome** | Used a `file:///` local path or syntax error in `FindProxyForURL` | Validate syntax in **[JoyProxy PAC File Tester](https://www.joyproxy.com/products/pac-file-tester.html)** and serve via `http://127.0.0.1:8787/proxy.pac` |
| **Browser freezes for 2–5 seconds per new domain** | `dnsResolve(host)` or `isInNet(dnsResolve(host), ...)` runs synchronously on every URL | Remove unnecessary `dnsResolve()` calls and check host strings / IP literals first |
| **Edited `proxy.pac`, but browser uses old rules** | OS or browser cached the previous PAC response | Increment a query param (`?v=2`) or toggle Automatic Proxy Configuration off and back on |
| **Target site still sees local region despite SOCKS5** | Local browser resolved DNS locally or IPv6 bypassed the proxy | Enable **"Proxy DNS when using SOCKS v5"** in Firefox, or route HTTP/HTTPS via `PROXY` / extension |

---

## Next Steps

* Validate your `FindProxyForURL` rules instantly with the free **[JoyProxy PAC File Tester](https://www.joyproxy.com/products/pac-file-tester.html)**
* Generate OS-ready configs or reformat credential lists with **[Proxy Setup Generator](https://www.joyproxy.com/products/proxy-setup-generator.html)** and **[Proxy Formatter](https://www.joyproxy.com/products/proxy-formatter.html)**
* Pair OS PAC split-routing with **[Static ISP Proxies](https://www.joyproxy.com/products/proxy-isp.html)** (IP-whitelisted, unmetered), or grab **[Rotating Residential Proxies](https://www.joyproxy.com/products/proxy-residential.html)** and compare tiers on the **[Pricing Page](https://www.joyproxy.com/pricing.html)**
