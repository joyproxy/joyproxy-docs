---
title: "Proxy Fair Usage Policy (FUP), Acceptable Use & Compliance Guide (2026): Avoiding Throttling, Restricted Targets & Account Risk Across Static and Rotating IPs"
description: "Understand how JoyProxy Fair Usage Policy (FUP), Acceptable Use Policy (AUP), restricted-target filters, and 2FA/token isolation work across Static ISP, Dedicated 4G/5G Mobile, and Rotating Residential proxies—plus Python concurrency and domain-guardrail patterns to prevent throttling and suspensions."
category: guides
date: 2026-12-20
---

# Proxy Fair Usage Policy (FUP), Acceptable Use & Compliance Guide (2026): Avoiding Throttling, Restricted Targets & Account Risk Across Static and Rotating IPs

Most production proxy outages have nothing to do with upstream fiber cuts. They happen when engineering teams treat an **unmetered static residential IP** like a 10 Gbps load-testing pipe, send requests toward **restricted financial or `.cn` destinations**, or share high-privilege console credentials across worker nodes.

When those boundaries are crossed, traffic hits either automated **Fair Usage Policy (FUP)** mitigation (throttling, deprioritization, or port reassignment) or **Acceptable Use Policy (AUP)** blocks.

This guide breaks down the exact operational rules, restricted-target boundaries, concurrency guardrails, and account-security controls you need to run compliant, uninterrupted workloads across JoyProxy **Static ISP**, **Dedicated 4G/5G Mobile**, and **Rotating Residential** infrastructure.

---

## 1. Matching Workload Pattern to Proxy Line (FUP & Concurrency Economics)

Choosing the wrong billing and network architecture is the number-one reason teams accidentally trigger FUP limits. Use the right product tier for each concurrency profile:

| Product Tier | Gateway / Endpoint | Best Compliant Workload | Pricing & Billing Highlights |
| :--- | :--- | :--- | :--- |
| **[ISP (Static Residential) Proxies](https://www.joyproxy.com/products/proxy-isp.html)** | `isp.joyproxy.com:<port>` (from **My Proxies**) | Long-lived social, store, AI, and B2B portal sessions at normal human/app concurrency | From **$3.00/IP/mo** (1/7/30/90/180/365-day terms, **unlimited traffic** subject to FUP) |
| **[Dedicated 4G/5G Mobile Proxy](https://www.joyproxy.com/products/proxy-mobile-dedicated.html)** | `HOST:HTTP_PORT` / `SOCKS5_PORT` (from **My Proxies**) | 100% exclusive physical 4G/5G SIM across 17 countries & 31 carriers; on-demand IP switch for strict mobile-first platforms | From **$25/2d** (2/7/14/30-day rentals, **unlimited data**, 45s switch cooldown) |
| **[Rotating Residential Proxies](https://www.joyproxy.com/products/proxy-residential.html)** | `gate.joyproxy.com:9001` (via `GENERATED_USER` in Endpoint Generator) | High-concurrency public SERP, e-commerce price checks, and distributed crawling | From **$3.50/GB**, **traffic never expires**, sticky sessions up to 1,440 min |

> [!TIP] Test Small Without Subscription Lock-In
> JoyProxy enforces **no forced auto-renewing subscriptions**. Validate your target compatibility and rate limits with **1-day Static ISP trials** or **2-day Dedicated 4G/5G rentals**, and fund your account via cards, **WeChat Pay (CNY)**, or **7-chain crypto** (USDT/USDC/TRX/BNB/ETH/SOL/BTC). High-volume teams also unlock permanent **[Pricing](https://www.joyproxy.com/pricing.html)** balance top-up bonuses: **+10% at $100+**, **+20% at $1,000+**, and **+30% at $10,000+**.

If you want to benchmark full cost-per-task before scaling, review our **[2026 Proxy Cost & ROI Engineering Guide](https://www.joyproxy.com/blog/guides/proxy-tco-roi-engineering-residential-dedicated-mobile-isp-scraping-api)**. For hosted JS rendering without managing concurrency or browser pools yourself, **[Web Scraping API](https://www.joyproxy.com/products/web-unblocker.html)** (`https://api.joyproxy.com/v1/fetch` with `token` and `geoCode`) charges credits **only on HTTP 2xx success**.

---

## 2. Fair Usage Policy (FUP): Why "Unlimited Traffic" Still Needs Concurrency Hygiene

Under JoyProxy's **[Terms & Conditions — Fair Usage](https://www.joyproxy.com/terms.html#proxies)** and **[Products & Network Choice FAQ](https://www.joyproxy.com/help/faq/products)**, long-term static lines (**ISP** and **Datacenter** proxies) include **unlimited traffic** with no fixed monthly GB cap or artificial request counter.

However, unlimited traffic is designed for **reasonable, normal operational use**—not saturating a shared carrier backhaul or hammering a single exit port with thousands of parallel threads.

### Behaviors That Trigger FUP Mitigation

* **Sustained line saturation**: Continuously maxing out link bandwidth (for example, bulk binary mirroring, P2P, or high-bitrate media relaying).
* **Abnormally high concurrency on one IP**: Firing hundreds of simultaneous sockets through a single `$3.00/IP` static residential port instead of distributing across a pool.
* **Automated traffic flooding**: Unthrottled retry loops (`while True` on `429`/`403` without exponential backoff) or malformed socket floods.

When automated telemetry flags abnormal load on an IP or account, JoyProxy may apply **speed throttling, concurrency prioritization, temporary suspension, or port/IP reassignment** without prior notice—and FUP mitigation actions **do not qualify for a refund**.

### Engineering Guardrails: Per-Port Concurrency Caps & Rotating Spillover

Enforce three simple rules in your client stack so static lines stay fast and unthrottled:

1. **Cap concurrent connections per static port**: Keep browser or HTTP automation at **1–5 concurrent requests** per Static ISP or Dedicated 4G/5G port, and block unnecessary third-party trackers, video streams, and large assets.
2. **Add jitter and exponential backoff**: Never tight-loop on `403`, `429`, or `502`. Back off cleanly or rotate exits.
3. **Offload high-concurrency bursts to Rotating Residential**: Whenever a job needs dozens of parallel workers, route through `gate.joyproxy.com:9001` using your `GENERATED_USER` from **[Endpoint Generator](https://www.joyproxy.com/admin-ip-extraction-center.html)** (or documented syntax `-zone-resi-region-<iso2>-session-<id>-sessTime-<min>`).

```python
import asyncio
import random
import httpx

STATIC_ISP_PROXY = "http://USER:PASS@isp.joyproxy.com:PORT"
ROTATING_GATEWAY = "http://GENERATED_USER:PASS@gate.joyproxy.com:9001"

# Enforce strict per-IP concurrency on static lines to stay well inside FUP
STATIC_SEMAPHORE = asyncio.Semaphore(3)


async def fetch_with_static_guardrail(url: str) -> int:
    """Rate-limited static ISP request with jitter and bounded retries."""
    async with STATIC_SEMAPHORE:
        async with httpx.AsyncClient(proxy=STATIC_ISP_PROXY, timeout=15.0) as client:
            for attempt in range(3):
                resp = await client.get(url)
                if resp.status_code in (429, 502, 503):
                    await asyncio.sleep((2 ** attempt) + random.uniform(0.3, 1.0))
                    continue
                return resp.status_code
    return 503
```

---

## 3. Acceptable Use Policy (AUP) & Restricted Targets Matrix

Beyond bandwidth hygiene, every JoyProxy line enforces network-level and contractual boundaries defined in **[Terms & Conditions — Acceptable Use](https://www.joyproxy.com/terms.html#acceptable)** and **[Restricted Targets & Compliance](https://www.joyproxy.com/help/getting-started/static/restricted-targets)**.

Violating AUP rules or triggering upstream carrier abuse complaints leads to immediate IP or account termination **without refund**.

### Strictly Prohibited Activities (AUP Red Lines)

1. **Illegal or unauthorized access**: Violating applicable laws, intellectual property rights, or privacy regulations.
2. **Malware, spam & abuse**: Transmitting malicious payloads, phishing kits, bulk unsolicited email/messaging, or harassment.
3. **P2P & pirated media distribution**: BitTorrent, torrent seeding, pirated file hosting, or bulk media stream relaying.
4. **Network attacks & unauthorized scanning**: Port scanning, packet sniffing, credential brute-forcing, DDoS, or unauthorized penetration testing.
5. **Financial & account fraud**: Credit card fraud (carding), credential stuffing, automated fake sign-ups, or payment abuse.
6. **Unauthorized high-frequency hits on sensitive systems**: Hammering government, banking, or payment gateway infrastructure.

### Network-Level Blocked Destinations

| Restriction Category | Specific Rule | Operational Impact |
| :--- | :--- | :--- |
| **Mainland China Network Rules** | No mainland China exit IPs; cannot connect to JoyProxy gateways from mainland China; exit IPs cannot access `.cn` domains or mainland-hosted servers | Deploy worker servers outside mainland China; filter `.cn` domains pre-request |
| **Banks & Financial Institutions** | Online banking, securities trading platforms, and live payment gateways are restricted | Do not route automated login/scraping scripts toward banking or payment portals |
| **Government & Public Portals** | Government domains and public-sector SSO systems are blocked | Exclude `.gov` / public-sector endpoints from crawler seed lists |
| **Bulk Mail & Messaging** | Automated webmail logins and SMTP/SPAM relay are blocked | Use transactional mail APIs (SES/Postmark), never proxy endpoints |

For broader legal and data-governance context on consumer ISP networks, also read **[Residential Proxy Compliance: Acceptable Use and Risk Boundaries](https://www.joyproxy.com/blog/guides/residential-proxy-compliance)**.

### Pre-Flight URL Guardrail Before Hitting the Proxy

If you run multi-tenant crawlers or AI agents (where users or LLMs supply target URLs), validate every URL **before** dispatching it through any proxy or Web Scraping API:

```python
from urllib.parse import urlparse
import ipaddress

BLOCKED_SUFFIXES = (".cn", ".gov", ".gov.uk", ".mil")
BLOCKED_KEYWORDS = ("bank", "ebanking", "webmail")


def is_compliant_target(raw_url: str) -> bool:
    """Reject restricted TLDs, private IPs, and non-HTTP schemes before proxying."""
    parsed = urlparse(raw_url.strip())
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        return False

    host = parsed.hostname.lower()
    if any(host == s.lstrip(".") or host.endswith(s) for s in BLOCKED_SUFFIXES):
        return False
    if any(k in host for k in BLOCKED_KEYWORDS):
        return False

    try:
        ip = ipaddress.ip_address(host)
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
            return False
    except ValueError:
        pass  # Standard domain name

    return True
```

---

## 4. Account Security, 2FA & Token Governance

Compliance failures also happen internally when credentials leak or team members share root access. JoyProxy provides built-in security controls detailed in **[Authorization and Account Security FAQ](https://www.joyproxy.com/help/faq/security)**:

* **Four-Token Least-Privilege Isolation**: Never reuse your **Master User Token** (used for balance & `/v2/orders/*`) on scraper servers. Keep workers scoped to the **API Token** (`/v2/extract`, `/v2/whitelist/*`), **Scraping API Token** (`/v1/fetch`), or **AI Access Token** (`/Mcp`, `/Skill`). Full deployment patterns are covered in **[Programmatic Proxy Ops & Token Security With JoyProxy OpenAPI v2](https://www.joyproxy.com/blog/guides/openapi-v2-proxy-ops-automation-balance-orders-whitelist-token-security-guide)**.
* **Enable 6-Digit TOTP Two-Factor Authentication (2FA)**: Turn on 2FA under **My Account → Profile** using Google Authenticator, 1Password, or Microsoft Authenticator, and store your **8 one-time recovery codes** in a vault. Enabling 2FA protects console logins **without interrupting running proxy connections or API calls**.
* **Right-Size Idle Sign-Out & Auth Mode**: Configure **Idle sign-out time** (1 hour to 7 days; default 24 hours) for shared workstations. Use **IP Whitelist** (default 10 IPs per network) on static servers where possible, or rotate **Username/Password** pairs (up to 5 pairs per account) cleanly when staff leave.
* **Verify Purity Before Launch**: Run new or rotated endpoints through **[Proxy Checker](https://proxyip.io/tools/proxy-checker)** on `proxyip.io` to verify clean exit routing and zero leaks prior to putting accounts on the line.

---

## 5. Production Governance Checklist

1. **Right-size static concurrency**: Keep Static ISP (`isp.joyproxy.com:<port>`) and Dedicated 4G/5G (`HOST:HTTP_PORT`) within normal human/app concurrency; push high-concurrency crawls to `gate.joyproxy.com:9001` or Web Scraping API.
2. **Strip heavy media & enforce backoff**: Block images/video in headless browsers and use exponential backoff on `429`/`403` so retry storms never trigger FUP throttling.
3. **Filter restricted URLs upstream**: Block `.cn`, `.gov`, private IPs, banking, and webmail domains before requests leave your application server.
4. **Separate tokens & enforce 2FA**: Keep Master User Tokens off worker nodes and turn on TOTP 2FA for all console operators.

---

## FAQ

### 1. My Static ISP plan says "unlimited traffic." Can I still get throttled under FUP?
Yes, if usage harms network stability. Static ISP and Datacenter plans have no fixed GB quota, but **[Fair Usage Policy](https://www.joyproxy.com/help/faq/products)** prohibits sustained line saturation, abnormally high single-IP concurrency, automated flooding, or media-relay downloads. If you need high-concurrency scraping, use **[Rotating Residential Proxies](https://www.joyproxy.com/products/proxy-residential.html)** (`gate.joyproxy.com:9001`) instead of overloading one static IP.

### 2. Why do requests to `.cn` websites or banking portals fail across all JoyProxy networks?
For compliance and backbone security, JoyProxy blocks connections **from** mainland China, offers **no** mainland China exit IPs, and blocks proxy exits from reaching `.cn` / mainland-hosted targets as well as banks, payment gateways, government portals, and bulk webmail systems.

### 3. Will enabling Two-Factor Authentication (2FA) disconnect my live proxies or OpenAPI scripts?
No. TOTP 2FA only protects web console sign-ins under **My Account → Profile**. Active Static ISP, Dedicated 4G/5G Mobile, Rotating Residential proxy tunnels, and API Token calls continue running without interruption.

### 4. What happens if an account violates the Acceptable Use Policy (AUP)?
Activities such as DDoS, port scanning, credential stuffing, carding, P2P piracy, or unauthorized high-frequency access to restricted financial/government targets result in immediate termination of the affected IP or account without refund.

### 5. How can I safely test compliance, speed, and target behavior before committing budget?
Start with a **1-day Static ISP trial**, a **2-day Dedicated 4G/5G Mobile rental** (from $25), or a **1 GB Rotating Residential starter pack** (from $3.50/GB, traffic never expires) with zero subscription lock-in. Test your URL filters and concurrency caps first, then scale smoothly.
