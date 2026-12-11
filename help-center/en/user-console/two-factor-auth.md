# Two-Factor Authentication (2FA)

Two-Factor Authentication (TOTP) adds a second verification step to your JoyProxy console sign-in using a **6-digit time-based code** from an authenticator app, protecting your account balance, proxies, and API tokens.

<a href="https://www.joyproxy.com/admin-settings.html" target="_blank" rel="noopener noreferrer">Open My Account to set up 2FA</a>

---

## Supported authenticator apps

Any standard TOTP authenticator app (6-digit, 30-second window) is supported, including:
- **Google Authenticator**
- **1Password**
- **Microsoft Authenticator**
- **Authy** and other RFC 6238-compatible apps

---

## How to enable 2FA

1. Sign in to the console and open **My Account** in the left sidebar (on the **Profile** tab).
2. Scroll down to the **Two-Factor Authentication (2FA)** card.
3. Enter your **Current password** and click **Enable 2FA** (accounts created only via Google or GitHub OAuth without a local password can start setup without entering a password).
4. Scan the **QR code** with your authenticator app, or copy the **Manual setup key** to add it manually.
5. Enter the 6-digit code shown in your app and click **Verify & Activate** (each setup session is valid for 10 minutes).
6. Save the **8 one-time recovery codes** shown immediately after activation using **Copy** or **Download .txt**, and store them in a safe offline location.

---

## Sign-in and ongoing management

- **Signing in with 2FA**: After entering your email/password or completing Google/GitHub OAuth sign-in, enter a 6-digit authenticator code (or one unused recovery code) to finish signing in.
- **Regenerate recovery codes**: In the **Two-Factor Authentication (2FA)** card, click **Regenerate Recovery Codes** and confirm with a current 6-digit code to issue 8 new codes (all old recovery codes are invalidated immediately).
- **Disable 2FA**: Click **Disable 2FA**, then enter your **Current password** (if your account has one) and a current **6-digit authenticator code or recovery code**.

---

## Notes & troubleshooting

- **Does 2FA affect running proxies or API scripts?**  
  No. 2FA only protects console web sign-in. Active proxy connections (IP Whitelist or Username/Password) and API integrations (Master User Token, Proxy API Token, Scraping API Token, AI Access Token) continue running uninterrupted.
- **Lost your phone or authenticator app?**  
  Use one of your saved **one-time recovery codes** to sign in and disable or reconfigure 2FA (each recovery code works once). If you lost both your authenticator app and all recovery codes, contact support via **Live Chat** or email `support@joyproxy.com` from your registered email for manual verification.
