---
title: "No-Subscription Proxy Onboarding (2026): 1-Day Static Trials, WeChat Pay (CNY), 7-Chain Crypto & 30% Balance Bonuses"
description: "Skip recurring proxy subscriptions and gateway fees. Learn how to validate with 1-day static trials or non-expiring 1 GB packs, pay via WeChat Pay (CNY) or 7-chain crypto, and stack up to +30% Balance recharge bonuses."
category: getting-started
date: 2026-12-03
---

# No-Subscription Proxy Onboarding (2026): 1-Day Static Trials, WeChat Pay (CNY), 7-Chain Crypto & 30% Balance Bonuses

Most proxy providers lock new teams into recurring monthly plans before you have even confirmed whether an IP subnet passes your target's risk checks. Worse, when a 30-day residential subscription expires with 18 GB unused, that paid bandwidth simply vanishes.

JoyProxy uses a **no-subscription, pay-as-you-go** architecture:

1. **No forced monthly lock-in**: Orders default to one-time checkout with instant activation. Unless you explicitly enable **Auto-renew** or **Auto-buy traffic**, your payment method is never billed automatically.
2. **Non-expiring metered traffic**: **[Rotating Residential Proxies](https://www.joyproxy.com/products/proxy-residential.html)** (from **$3.50/GB**) carry no expiration date—buy 1 GB today and consume it over days or months.
3. **Low-cost 1-day static trials & 2-day mobile rentals**: Test fixed IP workflows with **1-day** **[ISP (Static Residential) Proxies](https://www.joyproxy.com/products/proxy-isp.html)** (`0.2×` monthly rate, **$0.60/IP**) or **2-day** **[Dedicated 4G/5G Mobile Proxy](https://www.joyproxy.com/products/proxy-mobile-dedicated.html)** physical SIM ports (from **$25/2d**, unlimited data).
4. **Zero-fee Balance checkout + up to +30% bonus credit**: Funding your account Balance eliminates the `6.5% + $0.50` third-party card/PayPal processing fee and unlocks permanent bonus credit tiers (**+10%** at $100, **+20%** at $1,000, **+30%** at $10,000).

This onboarding playbook covers the fastest validation paths, exact payment workflows for **WeChat Pay (CNY)** and **7-chain cryptocurrency**, and the cost math for stacking Balance bonuses with volume discounts.

---

## 1. Choose Your Lowest-Cost Validation Path First

Before scaling into large packages, match your first test order to the actual session pattern of your workload. If you are still comparing proxy architectures, start with our [Rotating Residential vs Static ISP vs Datacenter decision framework](https://www.joyproxy.com/blog/getting-started/rotating-residential-vs-static-isp-vs-datacenter/).

| Workload Type | Recommended Starter Order | Starting Price | Traffic / Duration Rule | Connection Pattern |
| :--- | :--- | :--- | :--- | :--- |
| **Stateless scraping, SERPs, price monitoring** | **[Rotating Residential Proxies](https://www.joyproxy.com/products/proxy-residential.html)** (1 GB pack) | **$3.50 / GB** | **Never expires** until used | `gate.joyproxy.com:9001` (`GENERATED_USER` from Endpoint Generator) |
| **Account logins, e-commerce stores, steady IP reputation** | **[ISP (Static Residential) Proxies](https://www.joyproxy.com/products/proxy-isp.html)** (1-day trial) | **$0.60 / IP / 1d** (`0.2×` of $3.00/mo) | **Unlimited traffic** during active period | `isp.joyproxy.com:<port>` from **My Proxies** |
| **Strict mobile-first apps, social automation, carrier CGNAT trust** | **[Dedicated 4G/5G Mobile Proxy](https://www.joyproxy.com/products/proxy-mobile-dedicated.html)** (2-day rental) | **From $25 / 2d** (17 countries, 31 carriers) | **Unlimited data** + on-demand IP switch | Assigned `HOST:HTTP_PORT` / `SOCKS5_PORT` from **My Proxies** |

### Quick Endpoint Smoke Test Before Buying Volume

Once your first order activates, verify routing and geo-exit immediately with `curl`. For rotating residential lines, copy your `GENERATED_USER` string directly from **[Endpoint Generator](https://www.joyproxy.com/admin-ip-extraction-center.html)** (or compose sticky sessions with `-zone-resi-region-<iso2>-session-<id>-sessTime-<min>`):

```bash
# Test a 10-minute sticky US Rotating Residential session
curl -x "http://YOUR_USER-zone-resi-region-us-session-onboard01-sessTime-10:YOUR_PASS@gate.joyproxy.com:9001" \
  https://ipinfo.io/json

# Test a 1-day Static ISP line from My Proxies
curl -x "http://STATIC_USER:STATIC_PASS@isp.joyproxy.com:YOUR_PORT" \
  https://ipinfo.io/json
```

Need help configuring IP allowlists or extracting your first endpoint? Follow our [Whitelist, Credentials, and First Endpoint walkthrough](https://www.joyproxy.com/blog/getting-started/whitelist-credentials-setup/) and [Rotating Proxy Quick Start](https://www.joyproxy.com/help/getting-started/rotating/quick-start).

---

## 2. Why Top Up Account Balance First (Fee Elimination + Bonus Stacking)

Direct checkout with a credit card (Visa, Mastercard, American Express, JCB) or PayPal works out of the box, but third-party payment processors add a **6.5% + $0.50** gateway fee per order.

By funding your **Account Balance** first and checking out with Balance, you unlock two compounding advantages:

1. **0% JoyProxy checkout fee**: Orders paid from Balance incur no extra processing surcharge.
2. **Automatic Balance recharge bonuses (no expiration)**:
   * Top up **$100** → receive **$110** (**+10%** bonus credit)
   * Top up **$1,000** → receive **$1,200** (**+20%** bonus credit)
   * Top up **$10,000** → receive **$13,000** (**+30%** bonus credit)

### How Volume Tiers + Balance Bonuses Stack

Balance bonus credit lands directly in your Available Balance alongside your principal and **stacks** with volume tier discounts on **[Pricing](https://www.joyproxy.com/pricing.html)**:

| Product & Volume Tier | Base Unit Price | Effective Price With +10% Bonus ($100 Top-Up) | Effective Price With +20% Bonus ($1,000 Top-Up) | Effective Price With +30% Bonus ($10,000 Top-Up) |
| :--- | :--- | :--- | :--- | :--- |
| **Rotating Residential — 10 GB** | $2.40 / GB | **$2.18 / GB** | **$2.00 / GB** | **$1.85 / GB** |
| **Rotating Residential — 100 GB** | $1.60 / GB | **$1.45 / GB** | **$1.33 / GB** | **$1.23 / GB** |
| **Rotating Residential — 1,000 GB** | $1.00 / GB | **$0.91 / GB** | **$0.83 / GB** | **$0.77 / GB** |
| **ISP (Static Residential) — 1–99 IPs (30d)** | $3.00 / IP/mo | **$2.73 / IP/mo** | **$2.50 / IP/mo** | **$2.31 / IP/mo** |
| **ISP (Static Residential) — 500+ IPs (30d)** | $2.40 / IP/mo | **$2.18 / IP/mo** | **$2.00 / IP/mo** | **$1.85 / IP/mo** |

> **Note on estimating GB needs**: Before purchasing a larger residential pack, benchmark 100 real pages using our [Proxy Traffic Estimation Guide](https://www.joyproxy.com/blog/guides/estimate-proxy-traffic-costs/) so your Balance allocation matches actual MB-per-page consumption.

---

## 3. Paying With WeChat Pay (CNY) & Multi-Chain Crypto (7 Coins)

JoyProxy supports global cards, PayPal, Apple Pay, Google Pay, UPI, **WeChat Pay (CNY)**, and **7-chain cryptocurrency** for both Balance top-ups and direct checkout. Full billing rules live in the [Billing & Invoices Help Center](https://www.joyproxy.com/help/faq/billing).

### Option A: WeChat Pay (CNY / RMB Settlement)

Cross-border teams and developers paying in Chinese Yuan can select **WeChat Pay** directly at checkout or during a Balance top-up:

1. Select your target Balance amount (for example `$100` to trigger the `+10%` bonus) or proxy plan and choose **WeChat Pay**.
2. Checkout converts the USD total to **CNY** at the live exchange rate and displays a WeChat QR code.
3. Scan and confirm in WeChat—funds credit automatically within seconds, and you can download a PDF invoice from **Billing & Transactions** in the console.

### Option B: Multi-Chain Crypto (Minimum $1 USD Equivalent)

Crypto checkout supports **7 assets** across major low-fee L1/L2 networks:

| Coin | Supported Networks | Notes |
| :--- | :--- | :--- |
| **USDT** | **TRON (TRC20)**, **BSC (BEP20)**, **Polygon**, **Arbitrum One**, **Solana (SPL)**, **Ethereum (ERC20)** | Lowest fees typically on Polygon, Arbitrum One, Solana, BSC, or TRC20 |
| **USDC** | **BSC (BEP20)**, **Polygon**, **Arbitrum One**, **Solana (SPL)**, **Ethereum (ERC20)** | **TRC20 is not supported for USDC** |
| **TRX** | **TRON (TRC20)** | Native TRON transfer |
| **BNB** | **BSC (BEP20)** | Native BNB Smart Chain transfer |
| **ETH** | **Arbitrum One**, **Ethereum Mainnet (ERC20)** | Arbitrum One avoids L1 gas spikes |
| **SOL** | **Solana Mainnet** | Sub-minute confirmation |
| **BTC** | **Bitcoin (Native SegWit)** | Allow standard Bitcoin block confirmation time |

### 4 Critical Rules for Instant Crypto Credit

1. **Match the exact network**: If you select `USDT` on `Arbitrum One` or `BSC (BEP20)`, your exchange or wallet withdrawal must use that exact chain. Cross-chain deposits cannot be recovered.
2. **Send the exact decimal amount (no rounding)**: Each payment intent generates a **unique decimal amount** (such as `10.03 USDT` for a `$10.00` order; non-stablecoins lock the live exchange rate) with a **25-minute** timer. Send the exact decimals shown so the on-chain scanner matches your intent automatically.
3. **Account for exchange withdrawal fees**: Exchanges deduct withdrawal fees from the sent total—ensure the **received amount** on-chain matches the exact quoted decimal.
4. **Click "I Have Paid"**: Keep the checkout dialog open and click **I Have Paid** after broadcasting. The scanner polls every few seconds and credits upon block confirmation. If you closed the window or had a slight decimal mismatch after 10–30 minutes, open a support ticket with the **coin, network (e.g., `USDT-BSC` or `USDC-Polygon`), exact sent amount, and TxID**.

---

## 4. Dedicated 4G/5G Mobile vs. Static ISP: Quick Provisioning Notes

If you are onboarding **[Dedicated 4G/5G Mobile Proxy](https://www.joyproxy.com/products/proxy-mobile-dedicated.html)** ports (available in **2 / 7 / 14 / 30-day** terms across 17 countries and 31 carriers):

* Manage your port, credentials, and on-demand IP rotation directly in **[Dedicated Mobile Proxies](https://www.joyproxy.com/admin-proxy-mobile-dedicated.html)** under **My Proxies**.
* Note that Dedicated 4G/5G Mobile lines provision physical SIM slots and are non-refundable once delivered (except if provisioning fails within 24 hours), whereas eligible unused/standard orders follow the 7-day refund policy detailed in [Billing FAQ](https://www.joyproxy.com/help/faq/billing).

---

## FAQ

### Does JoyProxy auto-charge my card when a proxy plan or traffic pack runs out?
No. JoyProxy is strictly **no-subscription** by default. Your card or wallet is never charged automatically unless you manually enable **Auto-renew** on a static line or **Auto-buy traffic** on a rotating line.

### Do Rotating Residential GBs expire if I don't finish them in 30 days?
No. Unused **[Rotating Residential](https://www.joyproxy.com/products/proxy-residential.html)** traffic packs have **no expiration date** and remain in your account until consumed.

### How can I test Static ISP proxies cheaply before buying a 30-day block?
Choose the **1-day** duration option on **[ISP (Static Residential) Proxies](https://www.joyproxy.com/products/proxy-isp.html)**. It uses a `0.2×` multiplier on the monthly rate—starting at **$0.60/IP** for 1 day with unlimited traffic—so you can validate account login stability before scaling to 30, 90, or 365 days.

### Can I pay with WeChat Pay in CNY or use USDC/SOL instead of USDT TRC20?
Yes. Select **WeChat Pay** at checkout to pay in CNY via QR code at the live rate, or choose **7-chain crypto** (including **USDC** on BSC, Polygon, Arbitrum One, Solana, and Ethereum, plus **SOL**, **ETH**, **BNB**, **TRX**, **BTC**, and **USDT** across six networks). Just note that USDC does not support TRC20.

### How do I avoid the 6.5% + $0.50 card/PayPal fee and get up to +30% extra credit?
Top up your **Account Balance** first (via crypto, WeChat Pay, card, or PayPal), then pay for proxy orders using Balance. Balance checkouts carry **0% JoyProxy processing fee**, and single top-ups of **$100 / $1,000 / $10,000** automatically add **+10% / +20% / +30%** non-expiring bonus credit.

---

Ready to run your first validation? Create an account at **[JoyProxy Register](https://www.joyproxy.com/register.html)** or compare live tiers on **[JoyProxy Pricing](https://www.joyproxy.com/pricing.html)**.
