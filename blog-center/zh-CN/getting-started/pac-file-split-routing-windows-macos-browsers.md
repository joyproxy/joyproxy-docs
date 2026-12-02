---
title: "PAC 自动代理规则与浏览器分流配置入门：Windows、macOS、Chrome 与 Firefox 实战（2026）"
description: "手把手教你编写 PAC（FindProxyForURL）自动分流脚本，在 Windows、macOS、Chrome 与 Firefox 中实现按域名走代理、内网与静态资源直连，彻底杜绝住宅流量浪费与 407 鉴权踩坑。"
category: getting-started
date: 2026-11-30
---

# PAC 自动代理规则与浏览器分流配置入门：Windows、macOS、Chrome 与 Firefox 实战（2026）

在 Windows 或 macOS 上直接开启**全局系统代理**，是团队在日常办公和开发联调中最容易踩坑的做法：

* “刚打开 Windows 全局代理跑了一小时测试，系统更新和 OneDrive 后台同步就偷跑了 3 GB 住宅流量。”
* “公司内网系统、微信和本地 `localhost:3000` 开发服务，因为挂了全局代理全部打不开。”
* “写好 `proxy.pac` 并在 Chrome 里填了 `file:///C:/proxy.pac`，结果浏览器直接忽略，流量根本没走代理。”
* “PAC 分流规则明明命中了，但浏览器每次打开新页面都弹出 `407 Proxy Authentication Required` 账密框。”

通过 **PAC（Proxy Auto-Config，自动代理配置）** 脚本，你可以用几行 JavaScript（`FindProxyForURL(url, host)`）在操作系统和浏览器层实现**按域名精准分流**：只让目标业务域名走代理，内网、系统更新和大文件 CDN 全部 `DIRECT` 直连。配合本地免上传检测工具，5 分钟即可完成验证与上线。

---

## 一、先理清鉴权边界：PAC 最适合搭配哪种代理线路？

在动手写 `proxy.pac` 之前，必须先掌握 PAC 规范中一条最核心的限制：

> [!IMPORTANT] PAC 返回字符串不支持内嵌 `username:password`
> 标准 `FindProxyForURL` 返回的 `"PROXY host:port"` 或 `"SOCKS5 host:port"` **无法携带用户名和密码**。如果代理节点强制要求账密认证，浏览器会频繁弹窗甚至在后台静默返回 `407`。

因此，请根据你的产品线选择最顺滑的桌面分流方案：

| 桌面端业务场景 | 推荐 JoyProxy 产品线 | 分流与鉴权方式 | 核心优势 |
|:--- |:--- |:--- |:--- |
| **Windows / macOS 系统级或按域名 PAC 分流** | **[ISP（独享静态住宅）代理](https://www.joyproxy.com/zh-CN/products/proxy-isp.html)**（`isp.joyproxy.com`）或 **[数据中心代理](https://www.joyproxy.com/zh-CN/products/proxy-datacenter.html)**（`dc.joyproxy.com`） | PAC 脚本 + 控制台 **IP 白名单** | 零弹窗免密直连、不限流量（GB）、固定城市与原生运营商 ASN |
| **仅在 Chrome 中按标签页/配置使用动态代理** | **[住宅代理](https://www.joyproxy.com/zh-CN/products/proxy-residential.html)**（`-zone-resi`）、**[移动代理](https://www.joyproxy.com/zh-CN/products/proxy-mobile.html)**（`-zone-cellular`）或 | **[JoyProxy 浏览器扩展](https://www.joyproxy.com/zh-CN/products/browser-extension.html)** | 完美承载 `gate.joyproxy.com:9001` 长用户名账密，且完全不动系统代理 |
| **多地区独立浏览器环境 / 人工核验** | 静态或动态线路均可 | **Firefox** 独立网络设置或 Chrome 多用户目录 | Firefox 拥有独立代理栈并原生支持 SOCKS5 远端 DNS 解析 |
| **无需维护浏览器与代理分流的自动化采集** | **[网页抓取 API](https://www.joyproxy.com/zh-CN/products/web-unblocker.html)**（`api.joyproxy.com`） | 标准 HTTPS API 调用 | 免去 PAC、IP 池调度与反爬重试逻辑 |

---

## 二、可直接上线的 `proxy.pac` 分流模板（白名单模式）

编写 PAC 脚本有两种思路：

* **白名单分流模式（强烈推荐）**：默认返回 `"DIRECT"`，**仅把明确命中的目标域名**送入代理。这样既能保证办公软件、视频会议和系统更新不走代理，也能彻底锁死住宅流量损耗。
* **黑名单兜底模式**：除内网 IP 与排除域名外全部走代理。仅建议在使用不限流量的 **[ISP 代理](https://www.joyproxy.com/zh-CN/products/proxy-isp.html)** 或 **[数据中心代理](https://www.joyproxy.com/zh-CN/products/proxy-datacenter.html)** 且需要全浏览器保护时采用。

将下方白名单模板保存为 `proxy.pac`（把 `isp.joyproxy.com:YOUR_PORT` 替换为你的静态入口与端口，并在 JoyProxy 控制台「用户与白名单」中添加当前公网 IP）：

```javascript
function FindProxyForURL(url, host) {
  // 1. 本地主机名、localhost 与回环地址一律直连
  if (
    isPlainHostName(host) ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    shExpMatch(host, "*.local")
  ) {
    return "DIRECT";
  }

  // 2. 私网 IPv4 字面量直连（用正则匹配避免触发同步 DNS 查询卡顿）
  if (
    /^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(host)
  ) {
    return "DIRECT";
  }

  // 3. 绕过系统更新、云盘同步与大型静态 CDN
  if (
    dnsDomainIs(host, ".windowsupdate.com") ||
    dnsDomainIs(host, ".icloud.com") ||
    dnsDomainIs(host, ".googleapis.com") ||
    shExpMatch(host, "*.cloudfront.net")
  ) {
    return "DIRECT";
  }

  // 4. 仅让目标电商、SERP 或 SaaS 域名走 JoyProxy 静态 ISP（支持主备故障转移）
  // 如需严格防泄漏（代理挂了直接断网而非回退直连），请勿在末尾追加 "; DIRECT"
  if (
    dnsDomainIs(host, ".example-target.com") ||
    shExpMatch(host, "ipinfo.io") ||
    shExpMatch(host, "*.amazon.com")
  ) {
    return "PROXY isp.joyproxy.com:YOUR_PORT; PROXY dc.joyproxy.com:BACKUP_PORT";
  }

  // 5. 其余所有请求默认直连，零流量浪费
  return "DIRECT";
}
```

### 编写高性能 `FindProxyForURL` 的 3 条工程铁律

1. **尽量避免无节制调用 `dnsResolve(host)`**：`dnsResolve()` 会在浏览器网络线程发起同步 DNS 解析，高频请求下会导致网页卡死 2~5 秒，还会把访问域名提前暴露给本地宽带 DNS。优先使用 `dnsDomainIs`、`shExpMatch` 和 IP 正则。
2. **区分 `dnsDomainIs` 与 `shExpMatch`**：`dnsDomainIs(host, ".example.com")` 匹配子域名（如 `www.example.com`），而根域名或通配符可配合 `shExpMatch(host, "*.example.com")` 或精确比较 `host === "example.com"`。
3. **谨慎决定是否追加 `; DIRECT`**：写成 `"PROXY host:port; DIRECT"` 会在代理不可达时自动回退本地直连；但对防关联店铺或强地域风控业务，**务必去掉 `; DIRECT`**，做到 Fail-Closed（宁可请求失败也绝不暴露真实 IP）。

### 改系统前先一键实测 PAC 规则

把写好的脚本和一组测试 URL 粘贴到免费的 **[JoyProxy PAC 文件测试器](https://www.joyproxy.com/zh-CN/products/pac-file-tester.html)** 中：工具完全在本地浏览器标签页内模拟 Chrome / Firefox 的 `FindProxyForURL` 执行逻辑（**文件绝不上传服务器**），直观列出每条 URL 最终命中 `PROXY` 还是 `DIRECT`。

如果你还需要把供应商给的 `host:port:user:pass` 批量转换成 `user:pass@host:port`、`curl`、JSON 或生成各平台配置片段，可以顺手使用浏览器端本地运行的 **[JoyProxy 代理格式转换器](https://www.joyproxy.com/zh-CN/products/proxy-formatter.html)** 与 **[代理配置生成器](https://www.joyproxy.com/zh-CN/products/proxy-setup-generator.html)**。

---

## 三、为什么 `file://` 本地 PAC 路径经常失效？（5 秒解决）

现代 Windows（WinHTTP）、macOS、Chrome 与 Edge 出于安全策略限制，普遍已禁止或忽略 `file:///C:/proxy.pac` 这类本地文件协议路径。

最稳定、跨系统通用的做法，是在本地用 Python 起一个仅监听回环网卡 `127.0.0.1` 的极简 HTTP 服务来托管 `proxy.pac`：

```bash
# 在 proxy.pac 所在目录执行（仅监听本机 127.0.0.1，安全不对外暴露）
python -m http.server 8787 --bind 127.0.0.1
```

此后无论在 Windows、macOS、Chrome 还是 Firefox 中，统一填写以下地址即可稳定生效：

```text
http://127.0.0.1:8787/proxy.pac
```

*（小技巧：每次修改 `proxy.pac` 规则后，可将地址里的版本号参数改为 `?v=2`，强制系统与浏览器立即刷新 PAC 缓存。）*

---

## 四、Windows、macOS、Chrome 与 Firefox 配置步骤

### 1. Windows 11 / Windows 10

1. 打开 **设置 → 网络和 Internet → 代理**。
2. 在**自动代理设置**下，点击**使用设置脚本**右侧的**设置**按钮。
3. 打开开关，填入 `http://127.0.0.1:8787/proxy.pac` 并保存。
4. *（备选：静态单节点手动代理）* 若不写 PAC，可在**手动代理设置**中填入 `isp.joyproxy.com` 与端口，并在“请勿将代理服务器用于以下列条目开头的地址”中填入 `localhost;127.*;10.*;172.16.*;192.168.*;*.local`。

### 2. macOS（Sonoma / Sequoia）

1. 打开 **系统设置 → 网络**，进入当前连接的 **Wi-Fi** 或**以太网** → **详细信息 → 代理**。
2. 开启 **自动代理配置（Automatic proxy configuration）**，填入 `http://127.0.0.1:8787/proxy.pac`，点击**好**保存。

如需在脚本或 Mac 集群中批量开关，可直接调用 `networksetup`：

```bash
# 为 Wi-Fi 开启 PAC 自动代理
networksetup -setautoproxyurl "Wi-Fi" "http://127.0.0.1:8787/proxy.pac"
networksetup -setautoproxystate "Wi-Fi" on

# 任务结束后关闭
networksetup -setautoproxystate "Wi-Fi" off
```

### 3. Google Chrome 与 Microsoft Edge

Chrome 和 Edge 默认跟随系统代理。如果你希望**完全不影响系统其他软件**：

* **使用动态住宅 / 移动代理（`gate.joyproxy.com:9001`）**：直接安装 **[JoyProxy 浏览器扩展](https://www.joyproxy.com/zh-CN/products/browser-extension.html)**，在 Chrome 内直接管理带 `-session-<id>-sessTime-<min>` 的长账密配置，完全绕开 PAC 不支持账密的限制。
* **为单个 Chrome 配置文件挂载独立 PAC**：通过命令行指定独立用户目录与 PAC URL：

```bash
chrome --user-data-dir="C:\temp\jp-profile-us" --proxy-pac-url="http://127.0.0.1:8787/proxy.pac"
```

### 4. Mozilla Firefox（独立代理栈 + 远端 DNS）

Firefox 拥有独立于系统的网络栈，非常适合多环境隔离与 SOCKS5 防泄漏：

1. 打开 **设置 → 常规 → 网络设置 → 设置...**。
2. 选择**自动代理配置 URL（PAC）**填入 `http://127.0.0.1:8787/proxy.pac`，或选择**手动代理配置**填入静态 `HTTP` / `SOCKS5` 端点。
3. 使用 `SOCKS5` 时，务必勾选 **“使用 SOCKS v5 时代理 DNS”**，确保域名解析在代理出口完成，彻底消除本地运营商 DNS 泄漏。

---

## 五、上线前 60 秒验证与常见报错排查

配置完成后，建议按以下三步确认分流与出口全部正确：

1. **批量测通节点**：先用免费的桌面端 **[JoyProxy 测试器（JoyProxy Tester）](https://www.joyproxy.com/zh-CN/products/tester.html)**（支持 `HTTP`、`SOCKS5 TCP`、`SOCKS5 UDP`）确认端口连通性、延迟与出口 IP 归属地。
2. **验证命中域名**：访问纳入 PAC 规则的 `https://ipinfo.io/json`，确认返回的 `ip` 与 `org`（ASN）为你的 JoyProxy 出口节点。
3. **验证直连域名**：访问未写入 PAC 规则的站点或 `http://localhost:3000`，确认响应迅速且走本地网络直连。

| 常见现象 | 高概率原因 | 解决方案 |
|:--- |:--- |:--- |
| **浏览器反复弹出 `407` 账密认证框** | PAC 脚本指向了需要长账密的 `gate.joyproxy.com:9001`，而 PAC 不支持内嵌密码 | 静态场景改用 **[ISP 代理](https://www.joyproxy.com/zh-CN/products/proxy-isp.html)** / **[数据中心代理](https://www.joyproxy.com/zh-CN/products/proxy-datacenter.html)** + **IP 白名单**；动态线路改用 **[JoyProxy 浏览器扩展](https://www.joyproxy.com/zh-CN/products/browser-extension.html)** |
| **Windows 或 Chrome 完全不按 PAC 规则走** | 填了 `file:///` 本地路径，或 `FindProxyForURL` 存在 JS 语法错误 | 用 **[PAC 文件测试器](https://www.joyproxy.com/zh-CN/products/pac-file-tester.html)** 排查语法，并改用 `http://127.0.0.1:8787/proxy.pac` |
| **打开新域名时浏览器卡顿 2~5 秒** | 脚本中高频调用了同步阻塞函数 `dnsResolve(host)` | 删除非必要的 `dnsResolve()`，改用 `dnsDomainIs`、`shExpMatch` 与正则判断 |
| **修改 `proxy.pac` 后新规则不生效** | 系统或浏览器缓存了旧版 PAC 脚本 | 将配置中的 PAC URL 改为 `?v=2`，或关闭再重新开启“自动代理配置” |
| **SOCKS5 代理下目标网站仍识别到本地地区** | 浏览器仍在本地解析 DNS，或走了原生 IPv6 | 在 Firefox 中勾选“使用 SOCKS v5 时代理 DNS”，或改用 HTTP `PROXY` / 浏览器扩展 |

---

## 下一步行动

* 在浏览器内免费本地调试分流脚本：**[JoyProxy PAC 文件测试器](https://www.joyproxy.com/zh-CN/products/pac-file-tester.html)**
* 一键转换代理格式与生成系统配置：**[代理格式转换器](https://www.joyproxy.com/zh-CN/products/proxy-formatter.html)** 与 **[代理配置生成器](https://www.joyproxy.com/zh-CN/products/proxy-setup-generator.html)**
* 需要免密白名单、长期不限流量的桌面 PAC 线路？立即了解 **[ISP（独享静态住宅）代理](https://www.joyproxy.com/zh-CN/products/proxy-isp.html)**，或前往 **[价格与套餐页](https://www.joyproxy.com/zh-CN/pricing.html)** 对比 **[住宅代理](https://www.joyproxy.com/zh-CN/products/proxy-residential.html)** 与各产品线方案。
