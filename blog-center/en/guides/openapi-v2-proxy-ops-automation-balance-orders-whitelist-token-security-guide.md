---
title: "Programmatic Proxy Ops & Token Security With JoyProxy OpenAPI v2 (2026): Automated Balance Alerts, Static IP Ordering/Renewal & Whitelist Sync"
description: "Stop clicking through dashboards to renew static IPs, update ephemeral server whitelists, or share high-privilege credentials across scrapers. Learn how to automate JoyProxy OpenAPI v2 (/v2/balance, /v2/orders/create, /v2/orders/renew, /v2/whitelist/*, /v2/extract) with strict 4-token least-privilege isolation."
category: guides
date: 2026-12-17
---

# Programmatic Proxy Ops & Token Security With JoyProxy OpenAPI v2 (2026): Automated Balance Alerts, Static IP Ordering/Renewal & Whitelist Sync

Manual proxy management works until your fleet grows past ten servers or fifty static profiles. In production environments, three operational failures cause the majority of avoidable downtime:

1. **Unrenewed static IPs drop active sessions overnight**: Because JoyProxy enforces **no forced auto-billing subscriptions** by default, a forgotten static line expires cleanly at term end—disconnecting an antidetect browser profile, payment console, or long-running crawler unless your ops script monitors and renews `order_id` programmatically.
2. **Autoscaling cloud VMs and CI runners lose whitelist access**: Ephemeral containers on AWS, GCP, or GitHub Actions boot with fresh public IPv4 addresses. Without automated `POST /v2/whitelist/add` and shutdown cleanup, requests fail immediately with connection denials or `407` auth errors.
3. **Mixing high-privilege tokens creates blast-radius risk**: Pasting a **Master User Token** (which controls account balance and order creation) into a scraper repo, `.env` file on a worker node, or third-party tool means a single leaked config exposes your funds.

This guide shows how to build a clean, production-grade **JoyProxy OpenAPI v2** automation pipeline with strict **4-token security isolation**.

---

## 1. Best-Fit Proxy Tiers for Automated OpenAPI Operations

Automating provisioning and lifecycle management delivers the highest ROI across these three JoyProxy tiers:

| Product Tier | Gateway / Endpoint | Best Automation Role | Pricing & Billing Highlights |
| :--- | :--- | :--- | :--- |
| **[ISP (Static Residential) Proxies](https://www.joyproxy.com/products/proxy-isp.html)** | `isp.joyproxy.com:<port>` (from **My Proxies**) | Long-lived social, store, and AI sessions provisioned and renewed via `/v2/orders/create` & `/v2/orders/renew` | From **$3.00/IP/mo** (1/7/30/90/180/365-day terms, **unlimited traffic**) |
| **[Datacenter Proxies](https://www.joyproxy.com/products/proxy-datacenter.html)** | `dc.joyproxy.com:<port>` (from **My Proxies**) | High-throughput static pools for CI/CD runners, QA staging, and low-block API microservices | From **$2.00/IP/mo** (1/7/30/90/180/365-day terms, **unlimited traffic**) |
| **[Rotating Residential Proxies](https://www.joyproxy.com/products/proxy-residential.html)** | `gate.joyproxy.com:9001` or `GET /v2/extract` | Elastic crawling, fallback pools, and geo-targeted batch extraction (`network_type=residential`) | From **$3.50/GB**, **traffic never expires**, sticky sessions up to 1,440 min |

> [!TIP] Funding Automated `balance` Orders Without Subscription Lock-In
> JoyProxy requires **no forced monthly commitments**. You can validate your automation scripts using **1-day static trials** and fund your wallet via cards, **WeChat Pay (CNY)**, or **7-chain crypto** (USDT/USDC/TRX/BNB/ETH/SOL/BTC). Larger teams running automated `POST /v2/orders/create` and `/v2/orders/renew` workflows also receive permanent **[Pricing](https://www.joyproxy.com/pricing.html)** balance top-up bonuses: **+10% at $100+**, **+20% at $1,000+**, and **+30% at $10,000+**.

---

## 2. Four-Token Isolation Model (Least-Privilege Security Architecture)

JoyProxy isolates API credentials by operational scope so a compromised crawler or agent never gains access to billing or order endpoints. **Never reuse one token across different planes.**

| Token Type | Authorized Scope | Strictly Prohibited Uses | Where to View & Rotate |
| :--- | :--- | :--- | :--- |
| **Master User Token** | Account-level OpenAPI: `GET /v2/balance`, `POST /v2/orders/create`, `POST /v2/orders/renew` | Never embed on worker/crawler nodes, never use for `/v2/extract`, `/v1/fetch`, or client-side code | **My Account → Security & API** (click **Rotate**) |
| **API Token** | Batch endpoint extraction (`/v2/extract`, `/v2/extract-long`, `/v2/extract-custom`) & whitelist automation | Cannot query balance or place/renew orders | **Endpoint Generator** (`token=...` inside **API URL**) |
| **Scraping API Token** | Public Web Scraping API (`https://api.joyproxy.com/v1/fetch` & `/v1/fetch/async/jobs`) | Cannot extract raw proxy pools or manage account funds | **Web Scraping API → API Center** |
| **AI Access Token** | **AI MCP** (`https://api.joyproxy.com/Mcp`) & **OpenClaw Skill** (`https://api.joyproxy.com/Skill`) | Not a proxy username/password; never connect directly to `gate.joyproxy.com` | **Endpoint Generator → AI generator** |

For full rotation procedures and post-rotation `401 Unauthorized` troubleshooting, see the **[Master User & Automation Token Management Guide](https://www.joyproxy.com/help/user-console/rotate-token)**.

```text
[ Control Plane (CI/CD Vault / Billing Cron) ]
   └─ Uses: JOYPROXY_MASTER_TOKEN
      ├─ GET  /v2/balance        (Alert Ops if < threshold)
      ├─ POST /v2/orders/create  (Provision new static lines)
      └─ POST /v2/orders/renew   (Extend active order_id before expiry)

[ Data Plane (Worker Nodes / Crawlers / Containers) ]
   └─ Uses: JOYPROXY_API_TOKEN + Proxy User/Pass
      ├─ POST /v2/whitelist/add     (On boot: register ephemeral VM public IP)
      ├─ GET  /v2/extract           (Pull batch into local queue -> avoid 429)
      ├─ gate.joyproxy.com:9001     (Use GENERATED_USER from Endpoint Generator)
      └─ POST /v2/whitelist/remove  (On SIGTERM: deregister ephemeral VM IP)
```

---

## 3. Control-Plane Python Automation: Balance Guardrail, Ordering & Auto-Renewal

Run billing and provisioning calls exclusively from a hardened internal scheduler (such as a Kubernetes `CronJob`, GitHub Actions protected environment, or private ops service) holding `JOYPROXY_MASTER_TOKEN`.

```python
import os
import requests

API_BASE = "https://api.joyproxy.com"
MASTER_TOKEN = os.environ["JOYPROXY_MASTER_TOKEN"]
HEADERS = {
    "Authorization": f"Bearer {MASTER_TOKEN}",
    "Content-Type": "application/json",
}


def check_balance(min_threshold: float = 50.0) -> float:
    """Query live balance via GET /v2/balance and flag low funds."""
    resp = requests.get(f"{API_BASE}/v2/balance", headers=HEADERS, timeout=15)
    resp.raise_for_status()
    payload = resp.json()
    if payload.get("code") != 200:
        raise RuntimeError(f"Balance check failed: {payload}")

    balance = float(payload["data"]["balance"])
    if balance < min_threshold:
        print(f"[ALERT] Available balance ${balance:.2f} is below ${min_threshold:.2f}")
    return balance


def provision_static_residential(country_iso: str = "US", qty: int = 1, product_id: str = "lt-monthly") -> dict:
    """Create a static residential order paid from account balance."""
    body = {
        "product_id": product_id,
        "type": "long-term",
        "network_type": "residential",
        "quantity": qty,
        "payment_method": "balance",
        "purchase_geo": {
            "allocations": [
                {"country_iso": country_iso, "qty": qty}
            ]
        },
    }
    resp = requests.post(f"{API_BASE}/v2/orders/create", headers=HEADERS, json=body, timeout=20)
    resp.raise_for_status()
    return resp.json()


def renew_static_order(order_id: int, renew_product_id: str = "lt-monthly") -> dict:
    """Renew an existing static order before expiration."""
    body = {
        "order_id": order_id,
        "renew_product_id": renew_product_id,
    }
    resp = requests.post(f"{API_BASE}/v2/orders/renew", headers=HEADERS, json=body, timeout=20)
    resp.raise_for_status()
    return resp.json()


if __name__ == "__main__":
    avail = check_balance(min_threshold=30.0)
    print(f"Verified Available Balance: ${avail:.2f}")
```

* **Endpoint & SKU testing**: Inspect live OpenAPI request/response schemas inside **[OpenAPI Center](https://www.joyproxy.com/admin-openapi.html)** and review the official **[Query Balance, Create Orders, and Auto-Renew via API Guide](https://www.joyproxy.com/help/best-practices/developer/buy-and-renew)**.
* **Exact City + ASN targeting**: When you need bidirectional **City + ASN** filtering on **[ISP (Static Residential) Proxies](https://www.joyproxy.com/products/proxy-isp.html)** or **[Datacenter Proxies](https://www.joyproxy.com/products/proxy-datacenter.html)**, follow our **[Bidirectional City + ASN Selection Guide](https://www.joyproxy.com/blog/guides/static-isp-datacenter-city-asn-checkout-selection-guide)**.

---

## 4. Data-Plane Worker Lifecycle: Dynamic Whitelist Sync & Local Extract Pool

Worker nodes should only receive `JOYPROXY_API_TOKEN` (never `JOYPROXY_MASTER_TOKEN`). On startup, register the worker's current public IP; during runtime, refill a local queue in batches from `/v2/extract` to prevent `429 Too Many Requests`; on shutdown, deregister the IP so stale cloud IPs never remain whitelisted after a VM is recycled.

```python
import atexit
import os
import queue
import requests

API_BASE = "https://api.joyproxy.com"
API_TOKEN = os.environ["JOYPROXY_API_TOKEN"]
HEADERS = {
    "Authorization": f"Bearer {API_TOKEN}",
    "Content-Type": "application/json",
}


def get_public_ip() -> str:
    return requests.get("https://api.ipify.org", timeout=5).text.strip()


def sync_whitelist(action: str, ip_addr: str, remark: str = "worker-node") -> dict:
    """action must be 'add' or 'remove'."""
    payload = {"ip": ip_addr, "remark": remark} if action == "add" else {"ip": ip_addr}
    resp = requests.post(f"{API_BASE}/v2/whitelist/{action}", headers=HEADERS, json=payload, timeout=10)
    resp.raise_for_status()
    return resp.json()


class LocalProxyPool:
    """Batch-fetches endpoints from /v2/extract to avoid per-request API rate limits."""

    def __init__(self, network_type: str = "residential", country_iso: str = "US", batch_size: int = 20, min_size: int = 5):
        self.network_type = network_type
        self.country_iso = country_iso
        self.batch_size = batch_size
        self.min_size = min_size
        self.pool: queue.Queue[str] = queue.Queue()

    def refill(self) -> None:
        params = {
            "token": API_TOKEN,
            "network_type": self.network_type,
            "country_iso": self.country_iso,
            "count": self.batch_size,
            "format": "json",
        }
        resp = requests.get(f"{API_BASE}/v2/extract", params=params, timeout=15)
        resp.raise_for_status()
        data = resp.json()
        if data.get("code") == 200:
            for item in data.get("data", {}).get("list", []):
                if item.get("proxy_url"):
                    self.pool.put(item["proxy_url"])

    def acquire(self) -> str | None:
        if self.pool.qsize() < self.min_size:
            self.refill()
        try:
            return self.pool.get(timeout=3)
        except queue.Empty:
            return None


if __name__ == "__main__":
    my_ip = get_public_ip()
    sync_whitelist("add", my_ip, remark="k8s-worker-01")
    atexit.register(sync_whitelist, "remove", my_ip)

    pool = LocalProxyPool(network_type="residential", country_iso="US")
    print("Ready endpoint:", pool.acquire())
```

### Routing via Gateway Credentials or Local Relay

* **Rotating Gateway (`gate.joyproxy.com:9001`)**: For sticky sessions without polling `/v2/extract`, copy `GENERATED_USER` directly from **[Endpoint Generator](https://www.joyproxy.com/admin-ip-extraction-center.html)**, or construct documented session parameters using `-zone-resi-region-<iso2>-session-<id>-sessTime-<min>`.
* **LAN Jump-Host Relay**: If internal tools only support passwordless `127.0.0.1:port`, deploy the free open-source **[JoyProxy Proxy Server](https://www.joyproxy.com/products/proxy-server.html)** (`joyproxy sps`) with `--auth-url` and `--traffic-url` so worker machines never store upstream proxy passwords locally.
* **Pre-flight Purity Verification**: Audit extracted or newly purchased nodes with **[Proxy Checker](https://proxyip.io/tools/proxy-checker)** on `proxyip.io`, and wire automatic health checks using our **[Proxy Pool Health Checks & Circuit Breakers Guide](https://www.joyproxy.com/blog/guides/proxy-pool-health-check-circuit-breaker-failover-guide)** and **[Batch Proxy Testing & SOCKS5 UDP Quickstart](https://www.joyproxy.com/blog/getting-started/batch-proxy-testing-socks5-udp-extract-api-quickstart)**.

For reference code, see **[Sync IP Whitelist via API](https://www.joyproxy.com/help/best-practices/developer/sync-whitelist)** and **[Programmatic Extraction and Local Proxy Pool](https://www.joyproxy.com/help/best-practices/developer/build-proxy-list)**.

---

## 5. Production Pre-Deployment Checklist

1. **Separate environment variables**: Keep `JOYPROXY_MASTER_TOKEN` only in your billing/provisioning secret manager; distribute `JOYPROXY_API_TOKEN` or `GENERATED_USER` to scraper nodes.
2. **Idempotent renewal guard**: Store your last renewal timestamp alongside `order_id` so cron retries never double-renew the same static line on transient network timeouts.
3. **Always clean up ephemeral IPs**: Hook `POST /v2/whitelist/remove` into `SIGTERM` / `atexit` / container `preStop` lifecycle hooks so reassigned cloud IPs do not retain whitelist access.
4. **Rehearse token rotation quarterly**: Click **Rotate** on unused or staff-shared tokens in **My Account → Security & API** and verify any stale consumer immediately fails with `401` before moving on.

---

## FAQ

### 1. Why shouldn't I use my Master User Token on scraping servers for `/v2/extract`?
Your **Master User Token** has full account permissions to read live balance and execute `POST /v2/orders/create` and `/v2/orders/renew`. Scraping workers only need the scoped **API Token** (for `/v2/extract` and whitelist sync) or `GENERATED_USER` credentials for `gate.joyproxy.com:9001`. Keeping them separate limits blast radius if a worker container or log file is exposed.

### 2. How do I prevent `429 Too Many Requests` when pulling endpoints from `/v2/extract`?
Never call `/v2/extract` on every single outbound scrape request. Instead, pull batches (`count=20` or more) into a local in-memory `queue.Queue` or Redis list and refill asynchronously only when remaining pool size drops below a low-water threshold (for example `min_size=5`).

### 3. Does JoyProxy automatically charge my balance or card when a static IP reaches expiration?
No. JoyProxy enforces **no forced subscriptions**. Static ISP and Datacenter lines stop cleanly at expiration unless you manually renew them in **My Proxies** or trigger `POST /v2/orders/renew` from your own automation schedule—giving engineering teams full control over recurring spend.

### 4. How can I test OpenAPI ordering and renewal safely without overcommitting budget?
Start by checking `GET /v2/balance` and testing payloads in **[OpenAPI Center](https://www.joyproxy.com/admin-openapi.html)**, or purchase a low-cost **1-day Static ISP / Datacenter trial** to verify `order_id` provisioning and renewal end to end. Once validated, top up via cards, WeChat Pay, or 7-chain crypto to unlock +10% to +30% balance bonuses.
