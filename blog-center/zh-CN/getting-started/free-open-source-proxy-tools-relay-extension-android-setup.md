---
title: "免费开源代理工具全家桶入门（2026）：Proxy Server 本地中继、Chrome 扩展、Android 客户端与 proxyip.io 联调实战"
description: "手把手教你部署 JoyProxy 免费开源代理工具链——Proxy Server（joyproxy sps）本地免密中继、Chrome 浏览器扩展隔离、Android 无 Root 分应用客户端与 Proxy Tester——配合 proxyip.io 在线工具解决 SOCKS5 鉴权受限、环境串联与格式转换痛点。"
category: getting-started
date: 2026-12-19
---

# 免费开源代理工具全家桶入门（2026）：Proxy Server 本地中继、Chrome 扩展、Android 客户端与 proxyip.io 联调实战

很多团队以为“接代理”就是往软件里填一条 `host:port`，但在真实开发、跨境运营与测试场景里，很快就会撞上四堵墙：

1. **浏览器与老旧客户端拒接带账密的代理**：Chromium 原生不支持 `SOCKS5` 账密认证；大量桌面软件、自动化脚手架或内部工具只认本机免密的 `127.0.0.1:PORT`。
2. **一开系统代理，全局流量全串线**：改了 Windows 或 macOS 系统代理后，聊天软件、IDE 插件和系统更新全走代理出口，既烧住宅流量又污染环境隔离。
3. **手机与模拟器缺少精细化分流**：普通系统 Wi-Fi 代理无法只代理目标 App，不 Root 很容易让个人社交软件或支付应用误触异地 IP。
4. **代理格式混乱且缺乏上线前自检**：拿到的清单可能是 `host:port:user:pass`，脚本却要 `socks5h://`；上线前也不确定 `WebRTC`、本地 `DNS` 或 `PAC` 分流规则是否生效。

为此，JoyProxy 开源了一整套**完全免费、无强制绑定的客户端与中继工具**，并配套 **`proxyip.io` 在线诊断工具箱**。它们既可直接挂载你自己的自建节点或任意第三方 HTTP/SOCKS5 代理（无需登录 JoyProxy 账号），也能无缝对接 JoyProxy 云端线路。

---

## 一、开源工具全家桶与最佳搭配线路总览

| 业务环节 / 痛点 | 免费工具或核心产品 | 关键能力与计费说明 |
| :--- | :--- | :--- |
| **本机免密中继与局域网共享网关** | **[JoyProxy Proxy Server](https://www.joyproxy.com/zh-CN/products/proxy-server.html)**（`joyproxy-server`，Windows GUI/CLI & Linux） | **免费开源**。单文件可执行（`joyproxy sps`），将 `127.0.0.1:8080` 或局域网请求透明转发至带账密上游；支持 `--auth-url` 与 `--traffic-url` |
| **单浏览器实例隔离工作台** | **[JoyProxy 浏览器扩展](https://www.joyproxy.com/zh-CN/products/browser-extension.html)**（Chrome / Edge / Brave MV3） | **免费开源**。仅接管当前浏览器流量，不动系统代理；内置 `127.0.0.1:17890` 本地转发器、WebRTC/时区/UA 控制与已登录线路直选 |
| **无 Root 安卓真机与模拟器分流** | **[JoyProxy Proxy Client](https://www.joyproxy.com/zh-CN/products/android-client.html)**（基于 `libbox` 的 Android APK） | **免费开源**。支持全局、**应用白名单**、**应用黑名单**分流，无需 Root 即可跑通 HTTP / SOCKS5 |
| **上线前 HTTP 与 SOCKS5 TCP/UDP 测通** | **[JoyProxy 代理检测工具](https://www.joyproxy.com/zh-CN/products/tester.html)**（`JoyProxy-Tester-2.6.2.exe`） | **免费开源**。单节点快测与顺序 API 批次验证，支持真实 `SOCKS5 UDP ASSOCIATE` 探测 |
| **在线格式转换、PAC 验证与体检** | `proxyip.io` **[代理格式转换](https://proxyip.io/zh-CN/tools/proxy-formatter)**、**[配置生成器](https://proxyip.io/zh-CN/tools/proxy-setup)**、**[PAC 测试器](https://proxyip.io/zh-CN/tools/pac-tester)** 与 **[网站眼中的你](https://proxyip.io/zh-CN/who-am-i)** | **免费**。批量转换 `host:port:user:pass` ↔ URI、生成各语言接入代码、调试 PAC 规则并检测 118 项指纹与防泄漏信号 |
| **高并发动态多区采集池** | **[住宅代理（动态）](https://www.joyproxy.com/zh-CN/products/proxy-residential.html)**（`gate.joyproxy.com:9001`） | **$3.50/GB 起**，**流量永久不过期**，支持按请求轮换或最长 1,440 分钟粘性会话 |
| **长周期固定登录与店铺/社媒环境** | **[ISP（静态住宅）代理](https://www.joyproxy.com/zh-CN/products/proxy-isp.html)**（`isp.joyproxy.com:<port>`） | **$3.00/IP/月起**（1/7/30/90/180/365 天租期，**不限流量**），下单支持「城市 + ASN」联动锁定 |
| **真机蜂窝网络环境与按需切换 IP** | **[真机独享 4G/5G 移动代理](https://www.joyproxy.com/zh-CN/products/proxy-mobile-dedicated.html)**（`HOST:HTTP_PORT` / `SOCKS5_PORT`） | 100% 独享物理 4G/5G SIM 卡，覆盖 **17 国 31 家运营商**；2/7/14/30 天 **$25/2 天起**，**不限流量**，支持按需换 IP |

> [!TIP]
> **无订阅包月束缚，按需低门槛起步**：开源工具搭配 JoyProxy 云端线路使用时，平台**不强制月度自动续费订阅**。你可以先买 **1 天静态 ISP 试用**、**2 天真机 4G/5G 短租**或**永久不过期的动态住宅流量包**，支持银行卡、**微信人民币直付**以及 **7 链加密货币**（`USDT/USDC/TRX/BNB/ETH/SOL/BTC`），在 **[定价页](https://www.joyproxy.com/zh-CN/pricing.html)** 充值余额还可永久享 **+10%（$100+）/ +20%（$1,000+）/ +30%（$10,000+）** 阶梯赠金。

---

## 二、四端协同架构：让每类环境各司其职

把本地工具、浏览器隔离、安卓分流和在线体检串成一条干净链路，避免“全局代理一刀切”带来的流量浪费与关联风险：

```text
[ 本地脚本 / Playwright / 局域网主机 ] ──► Proxy Server (127.0.0.1:8080 / 局域网:8080) ──┐
                                                                                        │
[ Chrome / Edge 单浏览器窗口 ]         ──► 浏览器扩展 (内置 127.0.0.1:17890 中继)       ├──► JoyProxy 云端网关
                                                                                        │    • gate.joyproxy.com:9001
[ Android 真机 / 雷电 MuMu 模拟器 ]    ──► Proxy Client APK (应用白名单 VPN 分流)       ┤    • isp.joyproxy.com:<port>
                                                                                        │    • 独享 4G/5G HOST:PORT
[ 上线前测速与防泄漏门禁 ]             ──► Proxy Tester + proxyip.io/zh-CN/tools/*    ──┘
```

---

## 三、实战一：用 Proxy Server（`joyproxy-server`）搭建本地免密或局域网中继

**[JoyProxy Proxy Server](https://www.joyproxy.com/zh-CN/products/proxy-server.html)** 提供 Windows 桌面版（`joyproxy-gui.exe`）与命令行版（`joyproxy.exe`），以及 Linux 二进制（`joyproxy-linux-amd64` 与 CentOS 7 兼容包）。它无需编写 `config.yaml`，一条 `joyproxy sps` 命令即可拉起高并发 HTTP/SOCKS5 网关。

### 场景 A：为 Playwright 或老旧客户端提供本机免密 `127.0.0.1:8080`
当本地程序只支持无密码代理或遇到 Chromium SOCKS5 账密兼容问题时，让 `joyproxy` 在本机监听并替下游自动附带上游鉴权。

若对接 **[住宅代理（动态）](https://www.joyproxy.com/zh-CN/products/proxy-residential.html)**，建议直接在控制台 **[端点生成器](https://www.joyproxy.com/admin-ip-extraction-center.html)** 复制 `GENERATED_USER`（或在脚本中使用文档化参数 `-zone-resi-region-<iso2>-session-<id>-sessTime-<min>`）：

```bash
# 本地监听 8080（下游免密直连 http://127.0.0.1:8080），自动鉴权转发至 JoyProxy 网关
./joyproxy sps -S http -p ":8080" \
  -parent "http://GENERATED_USER:YOUR_PASSWORD@gate.joyproxy.com:9001"
```

### 场景 B：Linux 生产级 `systemd` 跳板机 + 外部鉴权与流量上报
在团队局域网跳板机或自动化调度服务器上，可通过 `--no-detach` 接入 `systemd` 托管，并配合 `--auth-url` 与 `--traffic-url` 实现按请求动态分发不同 **[ISP（静态住宅）](https://www.joyproxy.com/zh-CN/products/proxy-isp.html)** 上游及字节级用量统计：

```bash
./joyproxy sps -S http -p ":8080" -g "YOUR_SERVER_PUBLIC_IP" \
  --auth-nouser \
  --auth-url "https://api.yourdomain.com/proxy-auth" \
  --traffic-url "https://api.yourdomain.com/proxy-traffic" \
  --no-detach
```

当你的 `--auth-url` 返回 HTTP `200` 且响应头携带 `upstream: http://user:pass@isp.joyproxy.com:<port>` 时，网关会实时将当前连接路由至对应独享节点。完整 CLI 参数与 `systemd` 模板见 **[Proxy Server 帮助文档](https://www.joyproxy.com/help/zh/getting-started/software/proxy-server)**。

---

## 四、实战二：用 JoyProxy 浏览器扩展实现“只改当前浏览器”的环境隔离

**[JoyProxy 浏览器扩展](https://www.joyproxy.com/zh-CN/products/browser-extension.html)** 基于 Chromium Manifest V3（支持 Chrome、Edge、Brave 等 114+ 内核），所有代理与防泄漏规则仅作用于**当前浏览器实例**，完全不碰操作系统全局代理。

1. **安装方式**：可从 Chrome Web Store 直接安装，或在 GitHub Releases 下载离线包 `joyproxy-extension-unpacked.zip`，解压后在 `chrome://extensions` 打开**开发者模式**并**加载已解压的扩展程序**。
   - *Windows 离线包小贴士*：首次使用带账密的 HTTP 节点若提示 `Local relay is not running`，进入解压目录的 `scripts` 文件夹双击运行一次 **`install-relay.cmd`** 注册本地中继（默认 `127.0.0.1:17890`），再刷新扩展即可。
2. **三种线路来源随心切换**：
   - **自备代理（Proxy Address）**：粘贴任意 `host:port`、`user:pass@host:port` 或 `http://` / `socks5://` 地址，**无需登录 JoyProxy 账号**。
   - **API 轮询（API Tab）**：填入任意服务商提取接口，支持定时自动换 IP。
   - **JoyProxy 云端直连（JoyProxy Tab）**：只要当前浏览器已登录 `joyproxy.com`，工作台会自动加载你账户下的动态住宅流量包与静态节点，直接在下拉框选国家、城市和粘性时长即可。
3. **先测再切，安全防误伤**：先点击 **Test** 核验出口公网 IP、归属地与延迟，确认无误再点击 **Set as proxy** 接管流量。
4. **开启防关联与防泄漏保护**：在侧边工作台 **Advanced** 中开启 **限制 WebRTC 泄漏**（`disable_non_proxied_udp`），将**语言与时区**、**User-Agent** 对齐至出口国家，并按需设置 **仅白名单域名走代理**（默认已自动绕过 `localhost`、`127.0.0.1` 与 `*.joyproxy.com`）。

更多工作台功能与权限说明见 **[浏览器扩展帮助文档](https://www.joyproxy.com/help/zh/getting-started/software/browser-extension)**。

---

## 五、实战三：用 JoyProxy Proxy Client 在安卓真机与模拟器做无 Root 应用分流

**[JoyProxy Proxy Client](https://www.joyproxy.com/zh-CN/products/android-client.html)**（基于 `libbox` 内核）调用 Android 标准 `VpnService` 实现本地环回转发，在真机与雷电、MuMu、夜神等桌面模拟器中均可**免 Root** 稳定运行。

1. **下载安装**：从 GitHub Releases 获取官方签名版 `app-release.apk` 并安装。
2. **填写不同产品的正确接入信息**：
   - **动态住宅**：协议选 HTTP 或 SOCKS5，主机填 `gate.joyproxy.com`，端口 `9001`，填入 `GENERATED_USER` 与密码。
   - **静态 ISP**：主机填 `isp.joyproxy.com` 与控制台分配的端口（已绑定 IP 白名单的线路可留空账密）。
   - **真机独享 4G/5G 移动代理**：在控制台 **我的代理**（`admin-proxy-mobile-dedicated.html`）复制分配的 `HOST:HTTP_PORT` 或 `SOCKS5_PORT`，即可让测试手机跑在 100% 独享物理 SIM 卡的原生蜂窝 CGNAT 网络下，彻底对齐移动端指纹与运营商 ASN。
3. **强烈建议启用「应用白名单」分流**：只勾选待测的跨境电商、社媒或浏览器 App，让微信、银行或系统后台保持本地直连，既省流量又防触发额外风控。
4. **先测通再连接**：在未连接状态下点击 **Test** 确认握手延迟正常，再点 **Connect** 看到顶部 VPN 钥匙图标即可。

详细界面指引可查阅 **[Android 客户端帮助文档](https://www.joyproxy.com/help/zh/getting-started/software/android-client)**。

---

## 六、上线前联动自检：`Proxy Tester` + `proxyip.io` 在线工具箱

把代理正式投入日常运营或爬虫集群前，建议按以下四步快速扫雷：

1. **批量洗格式与生成代码**：先在 **[proxyip.io 代理格式转换器](https://proxyip.io/zh-CN/tools/proxy-formatter)** 将 `host:port:user:pass` 批量转为 `http://` 或 `socks5h://` 标准 URI；再用 **[代理配置生成器](https://proxyip.io/zh-CN/tools/proxy-setup)** 一键导出 Python、Node.js 或 cURL 示例代码。
2. **验证 PAC 分流策略**：在 **[proxyip.io PAC 测试器](https://proxyip.io/zh-CN/tools/pac-tester)** 模拟不同域名是否准确走代理或直连（延伸阅读：[PAC 自动代理规则与浏览器分流配置入门](https://www.joyproxy.com/blog/zh-CN/getting-started/pac-file-split-routing-windows-macos-browsers/)）。
3. **核验 HTTP 与 SOCKS5 UDP 连通性**：用桌面端 **[JoyProxy 代理检测工具](https://www.joyproxy.com/zh-CN/products/tester.html)**（`JoyProxy-Tester-2.6.2.exe`）或在线 **[代理检测器](https://proxyip.io/zh-CN/tools/proxy-checker)** 批量筛掉假活或丢包节点（实操细节见：[代理批量测速与 SOCKS5 UDP 验证入门](https://www.joyproxy.com/blog/zh-CN/getting-started/batch-proxy-testing-socks5-udp-extract-api-quickstart/)）。
4. **118 项指纹与防泄漏终检**：在目标浏览器或安卓设备打开 **[proxyip.io 网站眼中的你](https://proxyip.io/zh-CN/who-am-i)**，确认出口 IP、ASN、DNS、WebRTC 与时区全部收敛一致（详见：[proxyip.io「网站眼中的你」118 项指纹体检实战](https://www.joyproxy.com/blog/zh-CN/guides/proxyip-io-what-websites-see-browser-proxy-audit-guide/)）。

---

## FAQ

### 1. 不购买 JoyProxy 付费套餐，也能免费使用这 4 款开源工具和 proxyip.io 吗？
完全可以。`Proxy Server`、`浏览器扩展`、`Proxy Client` 与 `Proxy Tester` 均采用开源发布且无实例数量限制，`proxyip.io` 在线工具箱也免费开放。你可以直接填入自建服务器或任意第三方代理使用；只有对接 JoyProxy 云端线路时才按控制台账户订单计费。

### 2. 为什么 Chrome 直接配置带账密的 SOCKS5 代理会失败？怎么解决最稳？
Chromium 内核原生不支持对 `SOCKS5` 代理自动注入用户名密码。推荐三种解法：一是直接改用 HTTP `CONNECT` 协议连接（JoyProxy 的 `gate.joyproxy.com:9001` 与 `isp.joyproxy.com:<port>` 均在同一端口同时支持 HTTP 与 SOCKS5）；二是使用控制台 **IP 白名单** 免密接入；三是在本地启动 **[Proxy Server](https://www.joyproxy.com/zh-CN/products/proxy-server.html)**（`127.0.0.1:8080`）完成透明鉴权中继。

### 3. 安装 JoyProxy 浏览器扩展后，会影响电脑上其他软件的网络吗？
不会。扩展通过浏览器原生的 Manifest V3 `chrome.proxy` 接口接管流量，只作用于当前浏览器配置文件，终端命令行、其他浏览器或桌面聊天工具仍保持本机直连。

### 4. 在安卓真机或模拟器跑海外社媒/App 测试时，搭配哪款 JoyProxy 线路通过率最高？
建议将 **[Proxy Client](https://www.joyproxy.com/zh-CN/products/android-client.html)**（开启应用白名单）搭配 **[真机独享 4G/5G 移动代理](https://www.joyproxy.com/zh-CN/products/proxy-mobile-dedicated.html)**。后者提供 17 国 31 家真实运营商的 100% 独享物理 SIM 卡出口，原生具备高信任度的蜂窝 CGNAT 网络特征，不限流量且支持随时按需切换 IP。

### 5. 想先拿免费工具联合测试 JoyProxy 云端节点，最低试用门槛是多少？
JoyProxy **不强制包月自动续费**：你可以购买 **1 天静态 ISP 试用**（长租低至 $3.00/IP/月，不限流量）、**2 天真机 4G/5G 短租**（$25/2 天起）或 **永久不过期的动态住宅流量包**（$3.50/GB 起），支持银行卡、**微信人民币直付**与 **7 链加密货币**。
