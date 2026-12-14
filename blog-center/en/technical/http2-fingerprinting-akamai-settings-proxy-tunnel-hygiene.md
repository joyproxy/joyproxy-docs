---
title: "HTTP/2 Fingerprinting (Akamai h2), SETTINGS/WINDOW_UPDATE Framing & Proxy Tunnel Hygiene: Why Matching JA4 Still Triggers 403"
description: "Deep technical guide to Akamai HTTP/2 frame fingerprinting (SETTINGS, WINDOW_UPDATE, PRIORITY, pseudo-header order), HPACK compression, HTTP CONNECT vs SOCKS5 tunnel hygiene, and production fixes with curl_cffi and JoyProxy."
category: technical
date: 2026-12-14
---

# HTTP/2 Fingerprinting (Akamai h2), SETTINGS/WINDOW_UPDATE Framing & Proxy Tunnel Hygiene: Why Matching JA4 Still Triggers 403

Many scraping and automation engineers reach a puzzling second wall right after solving TLS fingerprinting:

You already routed your traffic through clean **[Rotating Residential Proxies](https://www.joyproxy.com/products/proxy-residential.html)** or a single-tenant **[Static ISP Proxy](https://www.joyproxy.com/products/proxy-isp.html)**. You even patched your TLS `ClientHello` so that your **JA3 and JA4 hashes** look plausible, and you copied Chrome's `User-Agent` and `Sec-Ch-Ua` headers verbatim. Yet Akamai Bot Manager, Cloudflare, and DataDome still return `403 Forbidden` on the very first request.

Why does a clean residential IP with a valid TLS handshake still get flagged?

Because once the TLS handshake succeeds, the proxy tunnel forwards your encrypted **HTTP/2 binary frames** straight to the target WAF. Before the origin server even parses your JSON payload or cookies, the edge inspects your **Akamai HTTP/2 fingerprint**—a deterministic signature built from your `SETTINGS` frame, `WINDOW_UPDATE` increment, `PRIORITY` / RFC 9218 behavior, and `:pseudo-header` sequence—alongside any **proxy hop header leaks** or **tunnel misconfigurations**.

---

## 1. What Happens Inside the Proxy Tunnel After TLS Succeeds

When your client connects to an `https://` target through `HTTP CONNECT` (`http://host:port`) or `SOCKS5` (`socks5h://host:port`), the proxy gateway establishes a byte-transparent TCP tunnel to the destination.

```text
┌────────────────────┐     HTTP CONNECT / SOCKS5      ┌────────────────────────┐     End-to-End TLS + HTTP/2     ┌────────────────────┐
│  Scraper / Browser │ ─────────────────────────────► │    JoyProxy Gateway    │ ──────────────────────────────► │  Target WAF / CDN  │
│  (App + H2 Stack)  │   (Proxy-Authorization only)   │ (Replaces L3 Exit IP)  │   (TLS JA4 + H2 Binary Frames) │ (Akamai/Cloudflare)│
└────────────────────┘                                └────────────────────────┘                                 └────────────────────┘
```

Two critical protocol facts follow directly from this architecture:

1. **The Proxy Never Rewrites End-to-End HTTP/2 Frames**: On HTTPS targets, the gateway only reads your unencrypted `CONNECT target:443 HTTP/1.1` (and `Proxy-Authorization`) header—or your `SOCKS5` greeting—then splices raw TCP bytes. Your client library's **HTTP/2 `SETTINGS`, `WINDOW_UPDATE`, `HEADERS`, and HPACK framing** reach the target edge intact.
2. **Never Enable Direct Client-to-Proxy TLS (`https://HOST:PORT`)**: Standard JoyProxy gateways (`gate.joyproxy.com:9001`, `isp.joyproxy.com:<port>`, `dc.joyproxy.com:<port>`) use **HTTP `CONNECT`** and **SOCKS5** handshakes, not TLS-wrapped proxy transport. Setting your proxy URL scheme to `https://gate.joyproxy.com:9001` attempts a TLS handshake with a plain `CONNECT` listener and fails immediately with `SSL connection timeout`. End-to-end TLS still happens **inside** the tunnel directly with the destination website.

---

## 2. Anatomy of the Akamai HTTP/2 Fingerprint (`S|WU|P|PS`)

Akamai's widely adopted HTTP/2 fingerprinting specification (and equivalent detectors inside Cloudflare and DataDome) compresses your connection's opening HTTP/2 frames into four pipe-delimited segments:

```text
<SETTINGS_LIST>|<WINDOW_UPDATE>|<PRIORITY_FRAMES>|<PSEUDO_HEADER_ORDER>
```

For example, a modern desktop Chromium / Chrome connection looks like:

```text
1:65536;2:0;4:6291456;6:262144|15663105|0|m,a,s,p
```

Whereas Python's `httpx` (with `h2=True`) or Go's standard `net/http` produces completely different values—instantly exposing a non-browser runtime even when wrapped in a residential IP.

### Segment 1: `SETTINGS` Frame Parameters & Exact Order
HTTP/2 defines 6 numeric setting IDs (`1`–`6`). Libraries differ not only in the numbers they advertise, but in **which IDs they omit** and **the exact wire order** they transmit:

| Setting ID | Constant Name | Modern Chrome / Edge | Firefox | Python `httpx` (`hyper-h2`) | Go `net/http` (`x/net/http2`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `1` | `HEADER_TABLE_SIZE` | `65536` | `65536` | `4096` (often omitted) | `4096` |
| `2` | `ENABLE_PUSH` | `0` | `0` | `0` (or omitted) | `0` |
| `3` | `MAX_CONCURRENT_STREAMS` | *(omitted or `1000`)* | `100` | `100` | `1000` |
| `4` | `INITIAL_WINDOW_SIZE` | `6291456` (6 MB) | `131072` (128 KB) | `65535` | `4194304` (4 MB) |
| `5` | `MAX_FRAME_SIZE` | *(omitted -> 16384)* | `16384` | `16384` | `16384` |
| `6` | `MAX_HEADER_LIST_SIZE` | `262144` (256 KB) | *(omitted)* | `65536` | `10485760` |

Notice how `INITIAL_WINDOW_SIZE` alone creates an unmistakable gap: Chrome starts streams with a **6 MiB** flow-control window (`6291456`), Go uses **4 MiB** (`4194304`), and Python `hyper-h2` uses **64 KiB - 1** (`65535`). No HTTP header string can hide a 96x difference in stream receive buffers.

### Segment 2: Connection-Level `WINDOW_UPDATE`
Immediately after sending its `SETTINGS` frame, a client typically emits a `WINDOW_UPDATE` frame on Stream `0` (the connection level) to expand its session receive window beyond the RFC 7540 default of `65535` bytes:
* **Chromium**: `15663105` (expanding connection window to 15 MiB + 65535)
* **Firefox**: `12517377`
* **Default Python `h2` / Node.js `undici` / custom scripts**: often `0` (none sent) or small static increments like `6553600` or `1073741824`.

### Segment 3: `PRIORITY` Frames vs. RFC 9218 Extensible Priorities
* **Legacy RFC 7540 `PRIORITY` Trees (Firefox)**: Firefox historically sends 5 placeholder `PRIORITY` frames on streams `3, 5, 7, 9, 11, 13` before sending its first `GET` request, creating a signature like `3:0:0:201,5:0:0:101,...`.
* **Chromium & RFC 9218**: Modern Chromium deprecated RFC 7540 `PRIORITY` frames (`0` in the Akamai string) and instead emits an HTTP/2 `priority` request header (e.g., `priority: u=0, i`) defined in **RFC 9218** alongside `NO_RFC7540_PRIORITIES` (`SETTINGS` ID `9:1` in newer engines). If your header list claims to be Chrome 130+ while your connection emits old `PRIORITY` frames—or omits `priority` headers completely on navigation requests—strict WAF rules flag the inconsistency.

### Segment 4: Pseudo-Header Ordering (`m,a,s,p`) & HPACK Hygiene
In HTTP/2, the HTTP/1.1 request line is replaced by four mandatory pseudo-headers (`:method`, `:authority`, `:scheme`, `:path`), which **must** precede all regular headers. Each browser family enforces a fixed order:
* **Chromium / Edge**: `:method`, `:authority`, `:scheme`, `:path` (`m,a,s,p`)
* **Firefox**: `:method`, `:path`, `:authority`, `:scheme` (`m,p,a,s`)
* **Safari / WebKit**: `:method`, `:scheme`, `:path`, `:authority` (`m,s,p,a`)
* **Python `httpx` / `curl` (non-impersonated)**: often `m,p,s,a` or `m,s,a,p`.

Equally revealing is **regular header ordering and HPACK indexing**:
* Chrome places `sec-ch-ua*`, `upgrade-insecure-requests`, `user-agent`, `accept`, `sec-fetch-*`, `accept-encoding`, `accept-language` in a predictable sequence—all **strictly lowercase**.
* Sending mixed-case keys (`User-Agent` instead of `user-agent`) or inserting `Connection: keep-alive` inside an HTTP/2 `HEADERS` frame violates **RFC 9113 Section 8.2.2** and causes immediate `PROTOCOL_ERROR` stream resets (`RST_STREAM`) or WAF blocks.

---

## 3. Proxy Tunnel Hygiene: Preventing Hop-by-Hop Leaks & Protocol Downgrades

Even with a browser-grade HTTP/2 client, subtle proxy configuration mistakes silently betray automation or break ALPN negotiation:

| Misconfiguration | Wire-Level Failure Mode | Production Fix |
| :--- | :--- | :--- |
| **Plain HTTP `GET http://...` instead of `CONNECT`** | Client sends full proxy URI and hop-by-hop headers (`Proxy-Connection`, `Proxy-Authorization`, `Keep-Alive`) directly to origin/intermediaries; no HTTP/2 ALPN possible | Always use HTTPS targets (`CONNECT`) or `socks5h://` so the proxy only handles the outer tunnel hop |
| **Using `https://` scheme on proxy URL** (`https://gate.joyproxy.com:9001`) | Client initiates TLS with a plaintext HTTP `CONNECT` / `SOCKS5` gateway and stalls with `SSL connection timeout` | Always use `http://...` (for HTTP `CONNECT`) or `socks5h://...` (for remote-DNS SOCKS5) as the proxy scheme |
| **Using `socks5://` instead of `socks5h://`** | Local host resolves target DNS before sending IP to proxy, leaking local ISP/datacenter DNS geography | Always use `socks5h://` (or `HTTP CONNECT`) so DNS resolution happens at the exit node |
| **Forcing HTTP/1.1 (`http_version=1`) over a clean proxy** | TLS ALPN advertises `http/1.1` only (`h1` in JA4), immediately flagging modern browser `User-Agent` strings as bots | Keep ALPN `h2` enabled via `curl_cffi` or real Chromium; pair with **[Web Scraping API](https://www.joyproxy.com/products/web-unblocker.html)** if you cannot maintain `curl-impersonate` binaries |
| **Reusing one `h2` connection across rotating IPs** | Multiplexed streams stay pinned to the first `CONNECT` tunnel IP instead of rotating | Disable connection reuse for per-request rotation, or bind one client session per sticky `session-<id>` / static port |

*Protocol support note on JoyProxy*: **[Rotating Residential Proxies](https://www.joyproxy.com/products/proxy-residential.html)** (`gate.joyproxy.com:9001`) and **[Static ISP Proxies](https://www.joyproxy.com/products/proxy-isp.html)** (`isp.joyproxy.com:<port>`) natively accept **both HTTP `CONNECT` and SOCKS5 on the same assigned port**—just switch the client scheme between `http://` and `socks5h://`. (On **[Dedicated 4G/5G Mobile Proxies](https://www.joyproxy.com/products/proxy-mobile-dedicated.html)**, HTTP and SOCKS5 use separate ports shown in your console.)

---

## 4. Production Diagnostic: Inspecting Live TLS/JA4 & HTTP/2 Signatures Through JoyProxy

Before scaling a scraper or browser farm, verify your **actual wire-level HTTP/2 and JA4 fingerprint** through your target proxy line rather than guessing.

### Step 1: Visual 118-Signal Check (`proxyip.io/who-am-i`)
Open **[proxyip.io/who-am-i](https://proxyip.io/who-am-i)** ("What Websites See") inside your proxied browser or run the **[proxyip.io Proxy Checker](https://proxyip.io/tools/proxy-checker)** on extracted endpoints. Confirm that:
1. The negotiated protocol reports `h2` (or `h3` when not proxied over TCP `CONNECT`), never an unintended downgrade to `http/1.1`;
2. The reported TLS/JA4 hash, HTTP/2 header casing, and exit IP/ASN match your target persona with zero DNS or WebRTC leaks.

### Step 2: Programmatic Python Diagnostic (`curl_cffi` vs. Standard Libraries)
The snippet below routes through JoyProxy using **`curl_cffi`** (which compiles BoringSSL + Chromium's exact `SETTINGS`, `WINDOW_UPDATE`, and `m,a,s,p` pseudo-header framing) and prints the negotiated HTTP version, Akamai `h2` fingerprint, and JA4 hash:

```python
from curl_cffi import requests

# 1. Rotating Residential: copy GENERATED_USER from Endpoint Generator
#    (or use -zone-resi-region-<iso2>-session-<id>-sessTime-<min>)
ROTATING_HTTP = "http://GENERATED_USER:YOUR_PASSWORD@gate.joyproxy.com:9001"
ROTATING_SOCKS = "socks5h://GENERATED_USER:YOUR_PASSWORD@gate.joyproxy.com:9001"

# 2. Static ISP: copy host:port from My Proxies (same port supports HTTP & SOCKS5)
STATIC_ISP_HTTP = "http://YOUR_USER:YOUR_PASSWORD@isp.joyproxy.com:PORT"

def inspect_h2_and_ja4(proxy_url: str) -> dict:
    # impersonate="chrome" aligns TLS ClientHello (JA4) AND HTTP/2 SETTINGS/WINDOW_UPDATE/m,a,s,p
    resp = requests.get(
        "https://tls.peet.ws/api/all",
        proxy=proxy_url,
        impersonate="chrome",
        timeout=20,
    )
    data = resp.json()
    return {
        "exit_ip": data.get("ip"),
        "http_version": data.get("http_version"),
        "ja4": data.get("tls", {}).get("ja4"),
        "akamai_h2_fingerprint": data.get("http2", {}).get("akamai_fingerprint"),
        "sent_frames": [
            f.get("frame_type") for f in data.get("http2", {}).get("sent_frames", [])
        ],
    }

if __name__ == "__main__":
    print(inspect_h2_and_ja4(ROTATING_HTTP))
```

Notice what happens if you run the same probe with raw Python `httpx.Client(http2=True)` instead of `curl_cffi`: `http_version` reports `HTTP/2.0`, yet `akamai_h2_fingerprint` exposes `hyper-h2`'s `65535` initial window and `m,p,s,a` pseudo-headers—immediately tripping strict Akamai and Cloudflare bot rules.

### Step 3: Zero-Maintenance Alternative via JoyProxy Web Scraping API
If maintaining `curl-impersonate` binary wheels, browser header rotation, and HTTP/2 fingerprint updates across Python/Node/Go workers is overkill for your team, offload the entire TLS + HTTP/2 + residential proxy stack to **[JoyProxy Web Scraping API](https://www.joyproxy.com/products/web-unblocker.html)** (`https://api.joyproxy.com/v1/fetch`). You are billed **only on HTTP `2xx` success** (standard fetch = 1 credit; `render=true` = 5 credits; `super=true` = 10 credits, or 25 with `render=true`):

```bash
curl -G "https://api.joyproxy.com/v1/fetch" \
  --data-urlencode "token=YOUR_SCRAPING_API_TOKEN" \
  --data-urlencode "url=https://example.com/product" \
  --data-urlencode "geoCode=us" \
  --data-urlencode "super=true"
```

---

## 5. Production Checklist & Best-Fit Architecture

1. **Match TLS + HTTP/2 Together**: Never treat JA4 as a standalone fix. Always pair BoringSSL/NSS TLS impersonation (`curl_cffi`, real Chromium/Playwright) with matching `SETTINGS`, `WINDOW_UPDATE`, `priority`, and `m,a,s,p` pseudo-header ordering.
2. **Use Clean Proxy Schemes**: Use `http://` (`CONNECT`) or `socks5h://` (remote DNS), never `https://` for JoyProxy proxy endpoints, and strip hop-by-hop headers like `Connection` or `Keep-Alive` inside HTTP/2 requests.
3. **Pick the Right Proxy Line for Your Session Model**:
   * High-concurrency stateless scraping & SERP collection -> **[Rotating Residential Proxies](https://www.joyproxy.com/products/proxy-residential.html)** (`gate.joyproxy.com:9001`, from $3.50/GB, traffic never expires; build credentials in **[Endpoint Generator](https://www.joyproxy.com/admin-ip-extraction-center.html)**).
   * Persistent browser logins, AI tools & stateful accounts -> **[ISP (Static Residential) Proxies](https://www.joyproxy.com/products/proxy-isp.html)** (`isp.joyproxy.com:<port>`, from $3.00/IP/mo, unlimited traffic, 1–365 day terms).
   * Turnkey anti-bot HTML/JSON extraction without managing HTTP/2 stacks -> **[Web Scraping API](https://www.joyproxy.com/products/web-unblocker.html)**.
4. **Explore Related Deep Dives & Docs**: Read our breakdowns on [JA4 & TLS Fingerprinting](https://www.joyproxy.com/blog/technical/ja4-tls-fingerprinting-cloudflare-bypass), [HTTP/3 (QUIC) & CONNECT Fallback](https://www.joyproxy.com/blog/technical/http3-quic-udp-proxying-connect-fallback-architecture), and [Proxy Connection Pooling & Keep-Alive Traps](https://www.joyproxy.com/blog/technical/proxy-connection-pooling-keepalive-timeouts-retries), plus our Help Center guides on [Extracting and Using Proxies](https://www.joyproxy.com/help/faq/proxies) and [Fetching Protected Pages with Web Scraping API](https://www.joyproxy.com/help/best-practices/developer/fetch-pages).

---

## FAQ

### Why do I still get `403 Forbidden` after spoofing JA4 TLS fingerprints over a clean residential proxy?
A proxy tunnel only changes your Layer 3 exit IP; it passes your client's encrypted TLS and HTTP/2 frames unchanged. Even if your TLS `ClientHello` (JA4) matches Chrome, standard libraries like Python `httpx`, Go `net/http`, or Node `undici` emit non-browser HTTP/2 `SETTINGS` (`INITIAL_WINDOW_SIZE`), `WINDOW_UPDATE` values, and `:pseudo-header` ordering that Akamai, Cloudflare, and DataDome detect immediately.

### Does JoyProxy support `https://gate.joyproxy.com:9001` (client-to-proxy TLS), or should I use `http://` / `socks5h://`?
Always configure `http://` (standard HTTP `CONNECT` tunnel) or `socks5h://` (SOCKS5 with remote DNS) for the proxy URL—never `https://`. JoyProxy gateways (`gate.joyproxy.com:9001`, `isp.joyproxy.com:<port>`, `dc.joyproxy.com:<port>`) do not run direct client-to-proxy TLS, so using `https://` causes `SSL connection timeout`. Your HTTPS website traffic is still encrypted end-to-end inside the `CONNECT` or `SOCKS5` tunnel.

### Do HTTP `CONNECT` and `SOCKS5` run on the same port on JoyProxy Rotating and Static ISP proxies?
Yes. On both **[Rotating Residential Proxies](https://www.joyproxy.com/products/proxy-residential.html)** (`gate.joyproxy.com:9001`) and **[Static ISP Proxies](https://www.joyproxy.com/products/proxy-isp.html)** (`isp.joyproxy.com:<port>`), a single assigned port natively accepts both HTTP `CONNECT` and SOCKS5 handshakes. (Dedicated 4G/5G Mobile Proxy slots provide separate HTTP and SOCKS5 ports in the console.)

### What is the fastest way to pass both JA4 and Akamai HTTP/2 checks without maintaining `curl-impersonate`?
Use **[JoyProxy Web Scraping API](https://www.joyproxy.com/products/web-unblocker.html)** (`https://api.joyproxy.com/v1/fetch` with `token`, `geoCode`, and optional `super=true` or `render=true`). It manages browser-grade TLS/HTTP2 stacks, retries, and residential routing server-side, charging credits only on HTTP `2xx` responses. Compare proxy and API pricing on the **[JoyProxy Pricing page](https://www.joyproxy.com/pricing.html)**.
