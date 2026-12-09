---
title: "Bidirectional City + ASN Selection at Checkout: Locking Exact Static ISP & Datacenter IPs on JoyProxy (2026)"
description: "JoyProxy upgraded static ISP and datacenter checkout so you can expand any city to pick its exact carrier ASNs—or expand any ASN to pick exact cities—with live stock counts before paying. See how it compares to Bright Data, Oxylabs, Decodo, and IPRoyal."
category: guides
date: 2026-12-09
---

# Bidirectional City + ASN Selection at Checkout: Locking Exact Static ISP & Datacenter IPs on JoyProxy (2026)

When teams buy dedicated **[Static ISP Proxies](https://www.joyproxy.com/products/proxy-isp.html)** or **[Datacenter Proxies](https://www.joyproxy.com/products/proxy-datacenter.html)**, picking only a country—or even a city—often leaves a blind spot: **which Autonomous System (ASN) and carrier actually owns the exit IP?**

For high-trust e-commerce accounts, B2B SaaS portals, payment verification, and latency-sensitive API routing, landing on `Verizon Business (AS701)` vs. `Comcast (AS7922)` vs. `AT&T (AS7018)` in the right metro area makes the difference between zero-friction logins and endless risk checks.

To eliminate that guesswork before you pay, JoyProxy overhauled the location & ASN selector inside **[Purchase Proxies](https://www.joyproxy.com/admin-purchase.html)**—introducing **bidirectional City ↔ ASN drill-down** with real-time per-combination inventory.

---

## 1. Two-Way Drill-Down: Pick by City → ASN, or by ASN → City

Inside the **[JoyProxy Console Checkout](https://www.joyproxy.com/admin-purchase.html)**, expanding any country for Static ISP or Datacenter Proxies now gives you three dedicated tabs (**State / Province**, **City**, and **ASN**) plus instant multi-keyword filtering.

### Workflow A: Start From a Target City and Expand Its ASNs

If your account profile, ad manager, or checkout billing address requires a specific metro—like **San Jose** or **New York**—open the **City** tab and click **`{n} ASNs`** next to any city to inspect every carrier ASN currently in stock for that exact location:

![JoyProxy San Jose City view expanded to show Verizon Business AS701 and Comcast AS33651](https://www.joyproxy.com/blog/images/joyproxy-city-asn-san-jose.jpg)

For major hubs with deep carrier diversity, such as **New York (`6 ASNs`)**, you can allocate exact IP quantities down to individual operators—mixing `AT&T (AS7018)`, `Comcast (AS7015)`, `Pilot Fiber, Inc. (AS46450)`, and `Verizon Business (AS701)` in a single order:

![JoyProxy New York City view expanded to show AT&T AS7018, Comcast AS7015, Pilot Fiber AS46450, and Verizon Business AS701](https://www.joyproxy.com/blog/images/joyproxy-city-asn-new-york.jpg)

### Workflow B: Start From a Trusted Carrier ASN and Expand Its Cities

If your anti-ban playbook standardizes on a proven carrier reputation—for example **`Comcast (AS7922)`**—switch to the **ASN** tab and click **`{n} cities`** to see every metro where that exact ASN has live inventory, such as **Houston** and **Newark**:

![JoyProxy ASN view showing Comcast AS7922 expanded to Houston and Newark](https://www.joyproxy.com/blog/images/joyproxy-asn-cities-comcast.jpg)

### Three Built-In Checkout Safeguards

1. **Live Stock Enforcement per `(City, ASN)` Pair**: Every expanded row displays real-time **`In stock`** status and caps quantity at actual available slots—you never pay for an empty pool or wait days for manual substitution.
2. **Smart Cross-Filtering & Auto-Expand**: Typing either a city name (`New York`), carrier (`Comcast`), or ASN (`AS7018`) into the search bar filters both parent rows and nested children, automatically expanding matching branches.
3. **1-Day to 365-Day Flexibility**: Lock a single dedicated `(City, ASN)` IP on a **1-day** trial (`0.2x` monthly rate) to verify target compatibility before committing to 30, 90, 180, or 365 days with unlimited traffic.

---

## 2. How JoyProxy Compares to Other Major Proxy Providers at Checkout

Most providers treat **city** and **ASN** targeting on static lines as a post-purchase filter, a rotating-pool URL parameter, or a manual support request. Here is how self-serve checkout compares across major platforms for **Static ISP & Datacenter Proxies**:

| Provider | Static Checkout Location UI | Specify Exact `City + ASN` Directly at Checkout? | How Granular Targeting Typically Works |
| :--- | :--- | :--- | :--- |
| **JoyProxy** | **Bidirectional `City ↔ ASN` Tree + Search** | **Yes — Native Point-and-Click (Both Ways)** | Expand **City → exact ASNs** or **ASN → exact Cities** with live stock counts in checkout; locked immediately upon payment |
| **IPRoyal** | Country + `Add City/State` button | Partial (City in UI; ASN via extra note) | City can be added in checkout UI; requesting specific ISPs/subnets relies on an "Add extra requirements" note |
| **Bright Data** | Plan / Pool Size selection | Post-purchase / Parameter-based | Typically configured after purchase via dashboard proxy generator or `-city-` / `-asn-` username flags |
| **Oxylabs** | Plan / Instance selection | Post-purchase / Parameter-based | Dedicated ISP proxies are provisioned per plan; granular filtering uses dashboard/gateway parameter tags |
| **Decodo (Smartproxy)** | Country & IP pack selection | Post-purchase dashboard filter | Checkout selects country and pack size; city/ISP filtering happens later inside the proxy generator |

> **Why Checkout-Time Locking Matters**: When you lock `(City, ASN)` *before* paying, your dedicated `isp.joyproxy.com:<port>` or `dc.joyproxy.com:<port>` endpoint is provisioned directly from that exact carrier slice—no guesswork, no support ticket delays, and no mismatch between what you tested and what you scale.

---

## 3. When You Should Lock Both City and ASN

* **Multi-Account Identity & Billing Parity**: Match an account’s registered address in **New York** or **San Jose** with a local Tier-1 consumer ISP (`AT&T AS7018`, `Comcast AS7015 / AS7922`, `Verizon Business AS701`) instead of an unknown hosting subnet.
* **Cross-Account Isolation Across Carriers**: Instead of putting 10 store or social accounts on the same ASN, spread them across **different ASNs within the same target city** (e.g., `AT&T` + `Comcast` + `Pilot Fiber` in New York) so every profile looks organically independent.
* **Repeatable Latency & Peering Benchmarks**: For automated SaaS integrations or API relays on **[Datacenter Proxies](https://www.joyproxy.com/products/proxy-datacenter.html)**, locking the exact metro + transit ASN keeps routing paths and RTT predictable across renewals.

---

## 4. How to Buy a `(City, ASN)` Static IP in 60 Seconds

1. Sign in to the **[JoyProxy Console](https://www.joyproxy.com/admin-purchase.html)** and select **ISP Proxies** (or **Datacenter Proxies**).
2. Expand your target country (for example **United States**) and pick either the **City** or **ASN** tab.
3. Click **`{n} ASNs`** under a city (or **`{n} cities`** under an ASN), enter the exact IP quantity next to your chosen pair, choose your duration (**1 / 7 / 30 / 90 / 180 / 365 days**), and complete checkout.
4. Open **My Proxies** to copy your ready-to-use `host:port` endpoint immediately.

Want to inspect available global metros before signing in? Browse our live **[Proxy Cities Directory](https://www.joyproxy.com/cities.html)**, or read the **[Static Proxies Purchase Guide](https://www.joyproxy.com/help/getting-started/static/purchase)**, **[Top 10 Global Static ISP Proxy Cities](https://www.joyproxy.com/blog/guides/top-10-static-isp-proxy-cities)**, **[Core Datacenter Proxy Hubs](https://www.joyproxy.com/blog/guides/core-datacenter-proxy-hubs-guide)**, and **[ASN Reputation Benchmark](https://www.joyproxy.com/blog/guides/why-fraud-engines-track-asns-isp-reputation)**.

---

## FAQ

### Can I mix multiple `(City, ASN)` pairs inside a single JoyProxy order?
Yes. Inside the expanded country panel, you can enter quantities across multiple cities, multiple ASNs within the same city (such as `AT&T AS7018` and `Comcast AS7015` in New York), or multiple countries in one checkout cart.

### What if a city only shows one ASN instead of an expand button?
When a city has two or more in-stock ASNs, JoyProxy displays an interactive **`{n} ASNs`** toggle. When only one ASN is available in that city, its name is shown directly beneath the city row so you still know the exact carrier before ordering.

### Do `(City, ASN)` Static ISP and Datacenter Proxies include unlimited traffic?
Yes. All JoyProxy **[ISP Proxies](https://www.joyproxy.com/products/proxy-isp.html)** and **[Datacenter Proxies](https://www.joyproxy.com/products/proxy-datacenter.html)** are billed per dedicated IP × duration with unlimited bandwidth and concurrency during the active period.

### Can I test a specific `(City, ASN)` line for 1 day before buying a 30-day or 365-day plan?
Yes. Both Static ISP and Datacenter Proxies support **1-day** orders (`0.2x` of the 30-day rate), letting you verify exit IP cleanliness and target compatibility before extending or enabling Auto-renew.
