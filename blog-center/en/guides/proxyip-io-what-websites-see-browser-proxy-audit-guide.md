---
title: "Beyond IP Lookups: Auditing Proxy & Browser Fingerprints With proxyip.io 'What Websites See' (2026)"
description: "proxyip.io now goes far beyond basic IP scores. Learn how to use the new 'What Websites See' 118-signal panel, multi-protocol exit matrix, Web Worker mismatch detector, and 10-point platform fit scores to fix proxy blocks before going live."
category: guides
date: 2026-12-07
---

# Beyond IP Lookups: Auditing Proxy & Browser Fingerprints With proxyip.io 'What Websites See' (2026)

When we published our first [proxyip.io proxy quality walkthrough](https://www.joyproxy.com/blog/guides/proxy-quality-with-proxyip-io), most teams only checked whether an exit IP showed the right country and a low fraud score.

Modern anti-bot and account risk engines—across **Cloudflare, TikTok, Amazon, PayPal, ChatGPT, and Claude**—no longer evaluate your IP in isolation. Even if an IP passes basic ASN checks, websites simultaneously correlate **HTTP headers, TLS JA4 / HTTP/2 handshakes, QUIC (HTTP/3) fallback behavior, WebRTC candidates, EDNS resolver routes, WebGL GPU strings, and main-thread vs. Web Worker consistency**.

To make these hidden leaks visible in one screen, **[proxyip.io](https://proxyip.io/)** recently rolled out a major upgrade—headlined by the **[What Websites See](https://proxyip.io/who-am-i)** diagnostic panel alongside revamped **IP Lookup**, **Leak Tests**, **Proxy Checker**, **Proxy Formatter**, and **Proxy Setup** tools.

---

## 1. 'What Websites See': 118 Signals in 5 Seconds

Instead of showing just an IP and a city, **[What Websites See](https://proxyip.io/who-am-i)** runs a 5-second multi-layer inspection across **118 signals** grouped into five sources: **Server & Network Path**, **TLS / H2 Handshake**, **Request Headers**, **Page Scripts**, and **Active Probes**.

![proxyip.io What Websites See 117-signal diagnostic panel and inconsistent readings alert](https://www.joyproxy.com/blog/images/proxyip-who-am-i-overview-en.jpg)

Three highlights from this panel directly explain why accounts or scrapers get flagged:

1. **Plain-Language Risk Summary ("What the Website Actually Thinks")**:
   The panel summarizes your entire setup the way a target risk engine reads it—for example, exposing when a browser runs on a datacenter ASN (`Alibaba (US) Technology Co., Ltd.`) while rendering WebGL via software (`ANGLE Microsoft Basic Render Driver`), immediately classifying it as a **Cloud Desktop / Remote VM session**.
2. **"Inconsistent Readings" Side Panel**:
   Instead of burying anomalies inside raw JSON, the right-hand card immediately calls out contradictions:
   * **Software GPU Renderer (Cloud Desktop / VM)**: Running `Basic Render Driver` instead of a hardware GPU immediately flags headless containers, VMs, or disabled hardware acceleration.
   * **Main Thread ↔ Web Worker Consistency**: In addition to GPU checks, the engine compares `window.navigator` against isolated `Web Worker` threads so incomplete spoofing extensions are caught immediately.
3. **Exportable Raw JSON**:
   Click **Copy Report JSON** to archive pre-flight audits for QA teams or attach exact diagnostics to anti-detect profile templates.

---

## 2. Multi-Channel IP Penetration & Protocol Cross-Matrix

One of the strongest upgrades in **[What Websites See](https://proxyip.io/who-am-i)** is the **Real IP Penetration & Proxy Tunnel Matrix**, which compares what **every network layer** exposes simultaneously:

![proxyip.io multi-channel IP cross-matrix and observed signals](https://www.joyproxy.com/blog/images/proxyip-who-am-i-matrix-en.jpg)

* **Multi-Probe Exit Alignment**: Cross-checks `HTTP Exit`, `CF Trace`, `QUIC/H3`, `TLS/H2`, `IPv4 Probe`, `Ifconfig`, and `WebRTC srflx` side by side so you catch split-tunnel leaks instantly.
* **Protocol & VM Verdict Triangulation**: Even when all network channels align (`Proxy / VPN Likelihood 20%`), the verdict engine correlates **datacenter ASN + software GPU** to classify the session as `Cloud Desktop / Remote VM` rather than a genuine home rig (and flags HTTP/2 fallback whenever a proxy drops QUIC/UDP).
* **EDNS Recursive DNS Matrix**: Lists every recursive DNS resolver (`AS45102` in the example) seen during resolution, ensuring your DNS egress actually matches your exit ASN rather than leaking your local ISP.
* **Website Observation Tags & Boundaries**: Separates what sites *can* infer (device class, `Accept-Language` bias, local clock `20:00`, native `Function.prototype.toString` integrity, interaction trail) from what browsers *cannot* see (age, income, identity)—giving operators clear, non-speculative rules.

---

## 3. Upgraded IP Lookup: Broadcast IPs, Multi-Source Reputation & 10-Point Fit Scores

Alongside **What Websites See**, the main **[proxyip.io IP Lookup](https://proxyip.io/)** page also received a deep overhaul for pre-flight IP vetting:

![proxyip.io IP risk overview showing broadcast IP detection and 10-point platform suitability scores](https://www.joyproxy.com/blog/images/proxyip-ip-risk-overview-en.jpg)

* **IP Nativeness & Broadcast Detection**: Flags whether an IP is native to its region or a **Broadcast IP** where the registry country differs from the GeoIP location (e.g., `Registry CN != GeoIP SG`).
* **Multi-Source Reputation Matrix**: Combines Tor, VPN, Datacenter, Proxy, Abuse, and Native signals into a unified risk bar (`36 / 100` High Risk on the datacenter sample above).
* **Combined 10-Point Platform Fit Scores**: Rather than guessing what a score means for your business, the bottom cards combine **IP cleanliness + browser environment risk** into 10-point readiness scores across **TikTok / TikTok Shop**, **Social Media (IG/FB/X)**, **AI Apps (ChatGPT/Claude/Gemini)**, **E-Commerce (Amazon/Shopify)**, **Streaming**, and **Payments (Stripe/PayPal)**.

---

## 4. Platform Scenario Reference: Fixing Red Flags Before Going Live

At the bottom of **What Websites See**, the **Platform Scenario Reference** maps your combined **Rule Score + Exit IP Score** against eight high-value platforms:

![proxyip.io platform risk reference across Claude, ChatGPT, Gemini, TikTok, Facebook, Amazon, PayPal, and Netflix](https://www.joyproxy.com/blog/images/proxyip-who-am-i-platforms-en.png)

In the datacenter test above, **Claude, ChatGPT, and Gemini** trigger **Attention**, while **TikTok, Facebook, Amazon, PayPal, and Netflix** hit **High Friction** for two concrete reasons:
1. **Datacenter / Cloud ASN (`AS45102`)** instead of a genuine consumer ISP or mobile carrier ASN.
2. **GPU ↔ OS Software Rendering Mismatch** in the browser environment.

### How to Match the Right JoyProxy Line to Your Audit Results

Fixing a red report takes solving **both layers**—the exit ASN and the browser profile:

| Audit Issue Found on proxyip.io | Root Cause | Recommended JoyProxy Solution |
| :--- | :--- | :--- |
| **TikTok, IG/FB, or Mobile App Flags Hosting/Residential ASN** | Platform expects real 4G/5G carrier CGNAT reputation | **[Dedicated 4G/5G Mobile Proxy](https://www.joyproxy.com/products/proxy-mobile-dedicated.html)** (100% exclusive physical 4G/5G SIM across 17 countries & 31 carriers, unlimited traffic, on-demand IP switch) |
| **Claude, ChatGPT, Amazon, PayPal, or Login Seats Flag IP Churn / Broadcast ASN** | Shared pools or cloud ASNs trigger MFA/ban loops | **[ISP (Static Residential) Proxies](https://www.joyproxy.com/products/proxy-isp.html)** (dedicated tier-1 carrier ASN, unlimited traffic, 1–365 day stability) |
| **Stateless SERP, Price Monitoring, or High-Concurrency Collection** | Needs broad `/24` residential diversity without binding long sessions | **[Rotating Residential Proxies](https://www.joyproxy.com/products/proxy-residential.html)** (from $3.50/GB, traffic never expires) paired with **[JoyProxy Browser Extension](https://www.joyproxy.com/products/browser-extension.html)** for clean profile isolation |
| **Main Thread ↔ Web Worker Mismatch or DNS/WebRTC Leaks** | Incomplete spoofing plugins or local DNS fallback | Use a proper hardware-accelerated antidetect profile (or real Chromium profile) + enable remote DNS, then re-run **[proxyip.io Leak Tests](https://proxyip.io/tools/leak-tests)** |

---

## 5. Recommended Pre-Flight Workflow

1. **Test Your Exit IP First**: Paste your static IP or check live egress on **[proxyip.io](https://proxyip.io/)** to verify **Native ISP / Mobile** classification and clean multi-source reputation.
2. **Run 'What Websites See'**: Open **[proxyip.io/who-am-i](https://proxyip.io/who-am-i)** inside the exact browser profile or antidetect container you plan to use. Confirm **0 mismatched readings** (no software GPU or Web Worker split) and consistent **DNS / WebRTC** egress.
3. **Inspect Platform Readiness**: Verify the **Platform Scenario Reference** and **10-point fit cards** show low risk for your target category before logging into high-value accounts.

For deeper reading on the underlying mechanisms detected by this panel, see our guides on [JA4 & TLS Fingerprinting](https://www.joyproxy.com/blog/technical/ja4-tls-fingerprinting-cloudflare-bypass), [DNS, WebRTC & IPv6 Leak Prevention](https://www.joyproxy.com/blog/technical/dns-webrtc-ipv6-proxy-leaks), and the [JoyProxy Products & Network Choice FAQ](https://www.joyproxy.com/help/faq/products).

---

## FAQ

### How is 'What Websites See' different from the standard IP Lookup on proxyip.io?
Standard IP Lookup focuses on the exit IP itself (ASN type, broadcast status, GeoIP, and multi-source reputation). **What Websites See** audits the entire browser-plus-network identity across 118 signals—catching Web Worker mismatches, software GPU rendering, TLS/HTTP2 vs. QUIC anomalies, and DNS/WebRTC leaks that IP-only tools miss.

### Why does proxyip.io flag "Main Thread ↔ Web Worker Environment Split"?
Many lightweight browser extensions spoof `navigator.language`, `platform`, or timezone only on the main `window` object. Because websites run fingerprinting checks inside isolated `Web Worker` threads, any discrepancy between `window.navigator` and Worker scope immediately exposes spoofing.

### Why did my browser show "QUIC fell back to HTTP/2"?
Modern Chromium browsers prefer HTTP/3 (QUIC over UDP). When routed through a standard HTTP or TCP-only SOCKS5 proxy that does not forward UDP, the browser falls back to HTTP/2 while still advertising QUIC support—a signal anti-bot systems track alongside datacenter ASNs.

### Which JoyProxy product scores best for TikTok, AI apps, and e-commerce stores?
For long-lived accounts on **Claude, ChatGPT, Amazon, or PayPal**, **[ISP (Static Residential) Proxies](https://www.joyproxy.com/products/proxy-isp.html)** provide clean commercial/residential ISP ASNs with fixed identity. For strict mobile-first platforms like **TikTok** or high-trust social matrices, **[Dedicated 4G/5G Mobile Proxy](https://www.joyproxy.com/products/proxy-mobile-dedicated.html)** provides exclusive physical SIM carrier exits.
