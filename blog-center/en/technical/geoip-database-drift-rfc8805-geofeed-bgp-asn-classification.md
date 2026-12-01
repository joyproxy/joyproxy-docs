---
title: "IP Geolocation Drift, RFC 8805 Geofeeds & BGP/ASN Classification: Why MaxMind, IPinfo, and Risk Engines Disagree on the Same Proxy IP"
description: "Deep technical analysis of why MaxMind GeoIP2, IPinfo, IP2Location, Spur, and CDN edge routers return conflicting countries, cities, and ASN types for the same IP—covering RIR RDAP records, RFC 8805 Geofeeds, BGP Anycast triangulation, CGNAT pools, and a Python GeoIP consensus checker for JoyProxy endpoints."
category: technical
date: 2026-12-01
---

# IP Geolocation Drift, RFC 8805 Geofeeds & BGP/ASN Classification: Why MaxMind, IPinfo, and Risk Engines Disagree on the Same Proxy IP

You extract a US New York proxy endpoint, verify it against one IP lookup tool—which reports **New York, NY · `isp`**—and immediately launch your ad verification, OTA pricing, or checkout workflow. Yet seconds later, the target platform routes your session to **Ashburn, VA**, shows **Canadian or UK pricing**, or flags the request with a high-risk `hosting` penalty.

Nothing changed on your proxy tunnel. What happened is **GeoIP Database Drift**: the target website's risk engine (MaxMind minFraud, Cloudflare, Akamai EdgeScape, Stripe Radar, or Spur) resolved your exact same exit IP to a different city, country, or ASN classification than the lookup widget you checked.

Understanding how IP geolocation and ASN type classification actually work beneath the HTTP layer—across **RIR RDAP records, RFC 8805 Geofeeds, BGP Anycast announcements, and active RTT triangulation**—is essential for building reliable geo-locked scraping, multi-account isolation, and payment pipelines.

---

## 1. Why No Single "Source of Truth" Exists for IP Geolocation

Unlike domain names (which resolve through a hierarchical DNS tree), IPv4 and IPv6 addresses carry **zero inherent geographic coordinates** in packet headers. Every GeoIP vendor constructs its own inference map by merging four asynchronous data layers—and each vendor weights those layers differently:

```text
[1. RIR WHOIS / RDAP]   ──► Legal block owner, country code, OrgName, geofeed URL
        │
[2. RFC 8805 Geofeeds]  ──► Self-published CSV (prefix,country,region,city,postal)
        │
[3. BGP & Active Probes]──► AS-path announcements, Anycast PoPs, multi-vantage RTT
        │
[4. Threat Telemetry]   ──► rDNS patterns, CGNAT density, Spur/proxy-list signals
        ▼
  Vendor A (MaxMind) ≠ Vendor B (IPinfo) ≠ Vendor C (Cloudflare / Akamai Edge)
```

### Layer 1: RIR WHOIS / RDAP Allocations (The Slowest Layer)
Regional Internet Registries (**ARIN, RIPE NCC, APNIC, LACNIC, AFRINIC**) record who legally holds a prefix (`inetnum` / `netrange`). Because IPv4 exhaustion created an active leasing and transfer market, a `/24` prefix originally registered to a legacy transit carrier or European LIR may now be leased and announced in North America. Databases that rely heavily on static RIR `Country:` fields lag behind real-world routing by weeks or months.

### Layer 2: RFC 8805 & RFC 9092 Self-Published Geofeeds
To fix stale WHOIS geography, **RFC 8805** defines a standardized plain-text CSV format where network operators publish exact prefix-to-city mappings:

```csv
# RFC 8805 Geofeed example for an ISP residential/static block
198.51.100.0/24,US,US-NY,New York,10001
203.0.113.0/24,GB,GB-ENG,London,EC1A
```

**RFC 9092** pairs that CSV with a `Geofeed:` URL inside the RIR WHOIS/RDAP record (optionally signed with RPKI/RPSLS). Here is where drift creeps in:
* **Ingestion Cadence**: Fast-updating APIs (like IPinfo or Google's internal GeoIP) often ingest validated Geofeeds within **24–72 hours**, whereas commercial `.mmdb` binary snapshots cached inside enterprise WAFs (or self-hosted MaxMind GeoLite2 files) may only refresh **weekly, bi-weekly, or quarterly**.
* **Validation Rules**: Vendors reject or override a Geofeed entry if active latency measurements contradict the claimed city.

### Layer 3: BGP Routing, Anycast & Active RTT Triangulation
High-tier threat engines (IPinfo ProbeNet, Akamai EdgeScape, Cloudflare) measure **BGP AS-paths** and **ICMP/TCP Round-Trip Time (`RTT`)** from hundreds of global vantage points.
* **The Physics Constraint**: Light in fiber travels at roughly `~200 km/ms` round-trip (`~100 km` one-way). If a Geofeed claims an IP is in **Los Angeles**, but vantage probes in **Ashburn, VA** reach it in `4 ms` while Los Angeles takes `62 ms`, active triangulation overrides the Geofeed and pins the IP to Virginia.
* **Why Datacenter Anycast & Virtual POPs Drift**: Static **[ISP Proxies](https://www.joyproxy.com/products/proxy-isp.html)** and **[Datacenter Proxies](https://www.joyproxy.com/products/proxy-datacenter.html)** sit in high-uptime carrier hotels. If an upstream ISP announces a block from a regional aggregation hub rather than a local subscriber DSLAM, one vendor maps the IP to the billing city (from Geofeed) while another maps it to the physical BGP egress city (from RTT).

### Layer 4: ASN Classification & Behavioral Telemetry (`isp` vs `hosting` vs `business`)
Country and city are only half the check. Fraud engines classify the **Autonomous System (AS)** and subnet behavior into distinct trust tiers:

| Classification Tag | Typical Network Signals | How Fraud Engines Score It | Matching JoyProxy Product |
| :--- | :--- | :--- | :--- |
| **`isp` (Residential / Consumer Broadband)** | Consumer ISP ASN (e.g., Comcast, AT&T, BT), residential rDNS (`*.res.*`, `*.cpe.*`), `/20`–`/24` subscriber pools | **Highest Baseline Trust** for accounts, checkouts, and localized SERPs | **[Rotating Residential](https://www.joyproxy.com/products/proxy-residential.html)** (`-zone-resi`) & **[Static ISP Proxies](https://www.joyproxy.com/products/proxy-isp.html)** (`isp.joyproxy.com`) |
| **`cellular` (Mobile Carrier CGNAT)** | Mobile carrier ASN (e.g., T-Mobile, Verizon Wireless, Vodafone), **CGNAT** sharing thousands of real handsets per IPv4 | **Immune to single-IP rate bans** on social & mobile-first targets | **[Mobile Proxies](https://www.joyproxy.com/products/proxy-mobile.html)** (`-zone-cellular`) |
| **`business` (Commercial / Enterprise)** | Commercial fiber / enterprise office ASNs, B2B peering, low abuse noise | **Ideal for B2B SaaS, corporate portals, and commercial APIs** | **[Business Proxies](https://www.joyproxy.com/products/proxy-business.html)** (`-zone-biz`) |
| **`hosting` (Datacenter / Cloud)** | Cloud/VPS ASN (AWS, GCP, OVH, DigitalOcean), high BGP peer density, `ec2-*` / `vps-*` rDNS | **Low latency & unmetered throughput**, flagged by strict WAFs | **[Datacenter Proxies](https://www.joyproxy.com/products/proxy-datacenter.html)** (`dc.joyproxy.com`) |

> [!IMPORTANT] Same ASN, Split Reputation (Sub-Allocation Drift)
> A common misconception is that an entire ASN shares one label. Modern threat databases like **IPinfo Privacy Detection**, **MaxMind minFraud**, and **Spur** classify down to the **`/24` prefix or single IP**. A tier-1 carrier ASN can have one `/22` tagged `isp` for home fiber and an adjacent `/24` tagged `business` or `hosting` for colocation—so always validate the **exact exit IP**, not just the ASN number.

---

## 2. How Major GeoIP & Risk Engines Compare

When debugging a geo-mismatch or unexpected `403`, compare which telemetry model the target site likely runs:

| Database / Engine | Primary Geolocation Signals | Typical Refresh Lag | Common Drift / Failure Mode |
| :--- | :--- | :--- | :--- |
| **MaxMind GeoIP2 / GeoLite2** | RIR WHOIS + Geofeed + ISP partnerships + anonymized user-location telemetry | **Bi-weekly to monthly** in self-hosted enterprise `.mmdb` deployments | Newly leased or re-routed ISP subnets keep old city/country tags until enterprise customers update `.mmdb`. |
| **IPinfo (Core + Privacy)** | Active global **ProbeNet RTT triangulation** + RFC 8805 Geofeed + BGP + Spur/proxy signals | **Daily (24–48 hours)** | Very accurate physical PoP location; occasionally differs from Geofeed billing city when traffic backhauls to a nearby metro hub. |
| **IP2Location** | RIR allocations + ISP registry feeds + heuristic traceroute mapping | **Monthly** (standard DB) | Boundary suburbs and small cities often snap to the state capital or regional ISP headquarters. |
| **Cloudflare (`CF-IPCountry`) / Akamai EdgeScape** | Anycast edge ingress POP + proprietary internal IP-to-geo tables + TLS/HTTP telemetry | **Real-time / Proprietary** | Can disagree with public `ipinfo.io` lookups on newly announced prefixes or multi-country mobile roaming IPs. |
| **Spur / Scamalytics** | Concurrent tunnel behavior, open port scanning, P2P peer churn, residential VPN tagging | **Near real-time** | Flags noisy shared pools (`proxy: true`) even when the underlying ASN is 100% residential. |

---

## 3. Diagnosing GeoIP Drift in Production (Python Consensus Checker)

Before feeding a sticky residential session or static ISP node into a geo-sensitive workflow (such as localized OTA pricing, Stripe checkout testing, or ad verification), run a **multi-database consensus pre-flight check**.

Instead of trusting a single IP check URL, query **two independent GeoIP providers** plus the **authoritative RIR RDAP record** through your JoyProxy tunnel, and verify reverse DNS (`PTR`) alignment:

```python
import ipaddress
import socket
import httpx

# Example: JoyProxy Rotating Residential sticky session in New York
# Format: user-zone-resi-region-us-city-new_york-session-<id>-sessTime-<minutes>
PROXY_URL = (
    "http://your_user-zone-resi-region-us-city-new_york-session-geo901-sessTime-30"
    ":your_password@gate.joyproxy.com:9001"
)

def check_geo_consensus(proxy_url: str, expected_country: str = "US") -> dict:
    with httpx.Client(proxy=proxy_url, timeout=15.0) as client:
        # Provider 1: IPinfo (active RTT triangulation + Geofeed)
        ipinfo = client.get("https://ipinfo.io/json").json()
        exit_ip = ipinfo["ip"]

        # Provider 2: ip-api (independent RIR + Geofeed aggregation)
        ipapi = client.get(
            f"http://ip-api.com/json/{exit_ip}?fields=status,countryCode,regionName,city,isp,org,as,hosting,proxy"
        ).json()

    # Provider 3: Authoritative RIR RDAP check (run directly against rdap.org)
    rdap = httpx.get(f"https://rdap.org/ip/{exit_ip}", follow_redirects=True, timeout=10.0).json()
    rdap_country = rdap.get("country", "UNKNOWN")
    rdap_name = rdap.get("name", "UNKNOWN")

    countries = {
        "ipinfo": ipinfo.get("country"),
        "ipapi": ipapi.get("countryCode"),
        "rdap": rdap_country,
    }
    cities = {
        "ipinfo": ipinfo.get("city"),
        "ipapi": ipapi.get("city"),
    }

    consensus_country = len(set(countries.values())) == 1 and countries["ipinfo"] == expected_country
    return {
        "exit_ip": exit_ip,
        "org": ipinfo.get("org"),
        "rdap_netname": rdap_name,
        "countries": countries,
        "cities": cities,
        "ipapi_hosting_flag": ipapi.get("hosting"),
        "ipapi_proxy_flag": ipapi.get("proxy"),
        "country_consensus_ok": consensus_country,
        "city_consensus_ok": (cities["ipinfo"] or "").lower() == (cities["ipapi"] or "").lower(),
    }

if __name__ == "__main__":
    report = check_geo_consensus(PROXY_URL, expected_country="US")
    print(report)
```

### Quick CLI Verification via `curl` & RDAP
If you are auditing a **[Static ISP Proxy](https://www.joyproxy.com/products/proxy-isp.html)** (`isp.joyproxy.com`) or **[Datacenter Proxy](https://www.joyproxy.com/products/proxy-datacenter.html)** (`dc.joyproxy.com`) from the terminal, verify the exit IP and its official RIR registration in two commands:

```bash
# 1. Confirm exit IP, city, and ASN through JoyProxy
EXIT_IP=$(curl -s -x "http://your_user:your_password@isp.joyproxy.com:YOUR_PORT" https://ipinfo.io/ip)
echo "Exit IP: $EXIT_IP"

# 2. Check authoritative RIR RDAP allocation & any RFC 8805 geofeed links
curl -sL "https://rdap.org/ip/$EXIT_IP" | python3 -m json.tool | grep -E '"country"|"name"|"handle"|geofeed' -i
```

If `ipinfo` and `ip-api` disagree on the **city** (for instance, `"Brooklyn"` vs `"New York"` or `"Newark"` vs `"New York"`), that is normal suburban boundary drift. If they disagree on the **country** or flag `hosting: true` when you require residential trust, rotate the `session-<id>` token immediately before opening a logged-in session.

---

## 4. Five Engineering Rules to Eliminate GeoIP Drift Blocks

1. **Pin Tier-1 Metro Hubs for Strict Multi-Vendor Targets**: Smaller suburbs suffer the highest drift between MaxMind, IP2Location, and IPinfo. In JoyProxy, targeting tier-1 hubs (`new_york`, `los_angeles`, `chicago`, `london`, `frankfurt`, `tokyo`, `singapore`) delivers near-100% cross-database agreement. See our [Proxy Geo-Targeting Quickstart](https://www.joyproxy.com/blog/getting-started/proxy-geo-targeting-country-city-asn-setup) for exact parameter syntax.
2. **Enforce Remote DNS (`socks5h://` or `HTTP CONNECT`)**: Local DNS leaks cause GeoDNS CDNs (Akamai, Fastly, Cloudflare) to resolve the target to a CDN edge node in *your machine's* country instead of your proxy's country—creating an immediate GeoIP-vs-CDN mismatch even when the IP itself has zero drift.
3. **Align Browser Signals With the Proxy's Consensus City**: An IP resolved to `America/New_York` must never pair with a browser reporting `Intl.DateTimeFormat().resolvedOptions().timeZone === "Asia/Shanghai"` or mismatched `Accept-Language` headers.
4. **Match Product Line to Subnet Classification Needs**:
   * Need real home-broadband `/24` diversity and city-level targeting? Use **[Rotating Residential Proxies](https://www.joyproxy.com/products/proxy-residential.html)** (`-zone-resi`).
   * Need carrier **CGNAT** resilience where thousands of legitimate mobile subscribers share the same IP? Use **[Mobile Proxies](https://www.joyproxy.com/products/proxy-mobile.html)** (`-zone-cellular`).
   * Need permanent, unmetered fixed IPs in verified carrier ASNs? Use **[Static ISP Proxies](https://www.joyproxy.com/products/proxy-isp.html)** (`isp.joyproxy.com`) or **[Business Proxies](https://www.joyproxy.com/products/proxy-business.html)** (`-zone-biz`).
   * Need raw speed on permissive targets? Use **[Datacenter Proxies](https://www.joyproxy.com/products/proxy-datacenter.html)** (`dc.joyproxy.com`).
5. **Offload Edge-Challenged Geo-Scraping to an Unblocker API**: When targets combine proprietary edge GeoIP tables with Turnstile or Akamai telemetry, managing GeoIP consensus yourself adds latency. Route those URLs through the **[JoyProxy Web Scraping API](https://www.joyproxy.com/products/web-unblocker.html)** (`api.joyproxy.com`), which handles country routing, protocol alignment, and anti-bot retries in a single HTTPS request.

---

## 5. Frequently Asked Questions (FAQ)

### Why does a Static ISP Proxy show one city on `ipinfo.io` and a neighboring city on MaxMind?
Static ISP proxies are hosted in high-availability carrier hotels while carrying a consumer ISP ASN and RFC 8805 Geofeed. IPinfo weights active RTT triangulation (which reflects the physical BGP peering city), whereas older `.mmdb` snapshots may still point to the ISP's registered headquarters or regional hub.

### Does minor city drift (e.g., Newark vs. New York) trigger account bans?
For 95% of platforms, metro-area drift within the same state/country is completely normal—real home broadband users routinely geolocate 20–50 km away at their ISP's BNG/aggregation router. Only **country drift**, **timezone mismatch** (e.g., East Coast IP + West Coast browser timezone), or **`hosting` ASN misclassification** triggers automated risk locks.

### How can I check if a JoyProxy IP has GeoIP consensus before running a session?
Run a two-source pre-flight check (`ipinfo.io` + `ip-api.com` / RDAP) using the Python helper above on your sticky `session-<id>` endpoint. If the country or ASN type fails your policy, simply increment `session-<id>` to obtain a fresh peer before launching Playwright or checkout requests.

---

## Next Steps

Ready to validate clean, multi-database geo-consistent IPs across residential, mobile, business, and static ISP networks? Log in to the **[JoyProxy Console](https://www.joyproxy.com/login.html)** to generate your endpoints, or explore **[Residential Proxies](https://www.joyproxy.com/products/proxy-residential.html)** and **[Static ISP Proxies](https://www.joyproxy.com/products/proxy-isp.html)** for your next production rollout.
