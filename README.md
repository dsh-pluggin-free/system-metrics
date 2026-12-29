<p align="center">
  <img src="assets/banner.svg" alt="DSH System Metrics — live CPU, memory, and storage in the DeepSeek Harness sidebar" width="100%">
</p>

<p align="center">
  <a href="https://github.com/dsh-pluggin-free/system-metrics/stargazers">
    <img src="https://img.shields.io/github/stars/dsh-pluggin-free/system-metrics?style=for-the-badge&label=STARS&color=facc15" alt="GitHub stars">
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/github/license/dsh-pluggin-free/system-metrics?style=for-the-badge&color=3b82f6" alt="License">
  </a>
  <a href="https://github.com/dsh-pluggin-free/system-metrics/actions/workflows/test.yml">
    <img src="https://github.com/dsh-pluggin-free/system-metrics/actions/workflows/test.yml/badge.svg?branch=main" alt="Tests">
  </a>
  <img src="https://img.shields.io/badge/DSH-0.3.0--rc.4-4d6bfe?style=for-the-badge" alt="DSH version">
  <img src="https://img.shields.io/badge/refresh-1s-10b981?style=for-the-badge" alt="1 second refresh">
  <img src="https://img.shields.io/badge/platform-Web%20%7C%20Desktop-1f2937?style=for-the-badge" alt="Web and Desktop">
</p>

<p align="center">
  <a href="#zh"><strong>中文</strong></a> · <a href="#english">English</a>
</p>

<a id="zh"></a>

# 系统资源监控 · DSH System Metrics

> **CPU 在忙什么？内存还剩多少？磁盘快满了吗？**  
> 不用切终端，也不用打开任务管理器，扫一眼 DSH 侧边栏就够了。

这是一个给 DeepSeek Harness 用的轻量侧边栏插件：在**左上角 Logo 与「新会话」之间**插入一行实时指标，把 CPU、内存和存储占用压缩成一眼可读的三段信息。每秒刷新、浅色/深色主题自适应、零配置，本机采集后只通过 DSH 自己的认证 `/api` 桥接发给当前页面。

<p align="center">
  <img src="assets/preview.svg" alt="System Metrics row shown in light and dark DSH sidebars" width="100%">
</p>

<p align="center"><sub>示意图：实际外观随 DSH 主题、字体和侧边栏宽度变化。</sub></p>

---

## ✨ 为什么值得装

- **位置刚刚好**：就在 Logo 下面、「新会话」上面，不占主界面，也不用悬浮窗。
- **一行看全**：CPU 占用率、内存占用率与使用量/总量、存储占用率与使用量/总量。
- **每秒刷新**：轮询节奏固定为 1 秒，数据变化立刻可见。
- **主题自适应**：颜色全部继承 DSH 主题 token，浅色和深色界面都不会突兀。
- **本机优先**：Host 在本机采样，浏览器只请求同源的 `/api/system-metrics`，不访问外部服务。
- **零配置**：安装、刷新页面即可使用，不需要改 `cordis.patch.yml`。
- **不挡路**：侧边栏折叠成窄栏时自动隐藏，展开后恢复显示。
- **失败可感知**：接口失败或超时时显示 `--`，不会拿旧数据冒充实时数据。

---

## 🚀 功能一览

| 能力 | 说明 |
| --- | --- |
| CPU 占用率 | 根据前后两次 `os.cpus()` 的累计时间差计算整体 CPU 使用率 |
| 内存占用 | 占用率 + 已用量/总量；Linux 优先读取 `MemAvailable`，其他系统回退到空闲内存 |
| 存储占用 | 占用率 + 已用量/总量；读取 DSH 配置目录、用户主目录或根目录所在文件系统 |
| 显示位置 | `sidebar.session.action` 槽位，位于侧边栏 Logo 与「新会话」之间 |
| 刷新频率 | 固定 1 秒一次；单次请求 2.5 秒超时，避免卡住后续轮询 |
| 单位自适应 | 容量 ≥ 1 TB 时自动显示为 TB，否则显示为 GB |
| 主题与语言 | 使用 DSH 主题变量；内置中文和英文文案 |
| 侧栏折叠 | 窄栏模式下只保留原「新会话」按钮，不挤压侧栏图标 |
| 认证与隐私 | Host 路由注册在 DSH Connection 的 owner-only Fetch 桥接上；浏览器不直接读本机文件 |

---

## 🧠 工作原理

<p align="center">
  <img src="assets/how-it-works.svg" alt="Browser client polls an authenticated API, the Host samples local metrics, and the one-line HUD renders the snapshot" width="100%">
</p>

1. 浏览器端每秒请求同源接口 `GET /api/system-metrics`。
2. Host 端采样 CPU 时间差、内存使用量和存储文件系统统计。
3. 结果以 JSON 返回，浏览器在侧边栏内渲染成一行指标。
4. 请求失败或超时后，下一次轮询会继续尝试；恢复后自动回到实时数据。

> 浏览器端不会读取本地文件，也不会把数据发送到 DeepSeek 之外的第三方服务。

---

## 📦 安装

> **Linux / macOS 前置条件**：DSH 通过 PATH 中的 `pnpm` 安装插件。若安装时提示 `spawn pnpm ENOENT` 或 `pnpm was not found`，请先安装 pnpm，再重启 DSH：
>
> ```bash
> corepack enable pnpm   # 或：npm install -g pnpm
> pnpm --version
> ```

### 方式一：GitHub 直装（推荐）

```bash
dsh plugin --profile desktop add "github:dsh-pluggin-free/system-metrics"
```

Web profile：

```bash
dsh plugin --profile web add "github:dsh-pluggin-free/system-metrics"
```

安装完成后刷新页面，侧边栏 Logo 下方会出现资源指标行。

### 方式二：本地 link（开发调试）

```bash
git clone https://github.com/dsh-pluggin-free/system-metrics.git
cd system-metrics
dsh plugin --profile desktop add "link:$PWD"
```

Windows PowerShell：

```powershell
git clone https://github.com/dsh-pluggin-free/system-metrics.git
cd system-metrics
dsh plugin --profile desktop add "link:$PWD"
```

### 更新

```bash
dsh plugin --profile desktop add "github:dsh-pluggin-free/system-metrics"
```

### 卸载

```bash
dsh plugin --profile desktop remove dsh-system-metrics
```

---

## 🧭 使用说明

1. 安装并刷新页面。
2. 展开侧边栏，在 Logo 和「新会话」之间看到一行资源读数，例如：

   ```text
   CPU 12%  内存 46% 7.4/16G  存储 58% 286/512G
   ```

3. 每秒自动刷新；鼠标悬停可查看包含完整数值和存储范围的说明。
4. 如果侧边栏折叠，指标行会隐藏；重新展开后恢复。
5. 如果接口暂时不可用，指标显示为 `--`，恢复后自动继续刷新。

### 读数说明

- **CPU**：两次采样之间的整体 CPU 使用率，最多保留整数百分比。
- **内存 / MEM**：先显示占用率，再显示已用/总量。
- **存储 / DISK**：显示 DSH 配置目录（`DSH_PROFILE_DIR`）所在文件系统；不存在时回退到用户主目录，再回退到根目录。
- **G / T**：二进制容量单位 GiB / TiB，界面缩写为 G / T。

---

## 🗂️ 仓库结构

```text
system-metrics/
├── index.js                  # Host：采样 + 认证 /api/system-metrics 路由
├── client.js                 # Client：侧边栏 HOC 行、轮询、主题与文案
├── cordis.patch.yml           # DSH bundle 插入行
├── locale/
│   ├── en.json               # 插件管理器英文元数据
│   └── zh.json               # 插件管理器中文元数据
├── assets/                   # README 横幅、界面示意图、原理图
├── test/metrics.test.mjs     # Node 内置测试
├── icon.svg                  # 插件图标
├── package.json
└── README.md
```

---

## 🧪 开发与测试

项目没有运行时依赖，测试只使用 Node 内置模块：

```bash
node --check index.js
node --check client.js
npm test
```

GitHub Actions 会在每次 push 和 PR 时执行同样的检查。

---

## ✅ 兼容性与验证

- 目标宿主：DeepSeek Harness `0.3.0-rc.4`。
- 已在当前 DSH Web profile 中安装并验证界面显示。
- 桌面端使用同一套 Client 插槽和 `/api` 传输桥接，设计上兼容；当前仓库的界面示意图不代表某一台机器的真实截图。
- Host 侧需要 Node.js 20+（DSH 运行时已满足）。

---

## ⚠️ 已知边界

- 指标反映的是 **运行 DSH Host 的机器**，不是远程会话所在机器。
- 内存统计在 Linux 上使用 `MemAvailable`，其他系统退化为 `total - free`，不同系统的“已用”口径可能略有差异。
- 存储指标只对应**一个文件系统**，不是所有挂载点的总和。
- CPU 使用率来自相邻两次轮询之间的时间差；多个标签页同时轮询时，统计窗口可能短于 1 秒。
- 指标行专为 DSH 默认侧边栏宽度设计；如果自定义得非常窄，极端大数值可能被裁剪，悬停提示仍保留完整信息。

---

## 📄 License

[Apache-2.0](LICENSE)

---

<a id="english"></a>

# System Metrics for DeepSeek Harness

> **CPU busy? Memory tight? Disk filling up?**  
> See it at a glance, without leaving the DSH sidebar.

A tiny sidebar plugin that places a live, one-line resource readout **between the top-left logo and New session**. It shows CPU usage, memory usage (percentage plus used/total), and storage usage (percentage plus used/total), refreshing once per second.

<p align="center">
  <img src="assets/preview.svg" alt="System Metrics row in light and dark sidebars" width="100%">
</p>

<p align="center"><sub>Illustration only. The actual layout follows your DSH theme, font, and sidebar width.</sub></p>

## Highlights

- **One line, three signals** — CPU, memory, and storage in the exact gap above New session.
- **Live** — updates every second; shows `--` when a request fails instead of stale numbers.
- **Native look** — uses DSH theme tokens and hides itself in the collapsed sidebar rail.
- **Local by design** — the Host samples local resources, and the browser only calls the authenticated same-origin `GET /api/system-metrics` route.
- **Zero configuration** — install, refresh the page, done.

## Install

```bash
dsh plugin --profile desktop add "github:dsh-pluggin-free/system-metrics"
```

Web profile:

```bash
dsh plugin --profile web add "github:dsh-pluggin-free/system-metrics"
```

Refresh the page after installation. The row appears below the DSH logo and above New session.

### Local development

```bash
git clone https://github.com/dsh-pluggin-free/system-metrics.git
cd system-metrics
dsh plugin --profile desktop add "link:$PWD"
```

### Update / remove

```bash
dsh plugin --profile desktop add "github:dsh-pluggin-free/system-metrics"
dsh plugin --profile desktop remove dsh-system-metrics
```

## How it works

<p align="center">
  <img src="assets/how-it-works.svg" alt="Browser client, authenticated API, Host sampler, and JSON snapshot flow" width="100%">
</p>

The Browser client polls `GET /api/system-metrics` once per second. The Host route samples CPU time deltas, memory usage, and storage statistics for the filesystem holding the DSH profile or home directory. The result is rendered as a compact one-line group in the `sidebar.session.action` HOC slot.

## Details

| Item | Behavior |
| --- | --- |
| CPU | Overall usage from `os.cpus()` deltas between polls |
| Memory | Percentage plus used/total; Linux uses `MemAvailable`, other platforms fall back to free memory |
| Storage | Percentage plus used/total for `DSH_PROFILE_DIR`, falling back to the home directory or `/` |
| Cadence | Poll every second, 2.5 second per-request timeout |
| Units | GB, switching to TB at 1 TB and above |
| Theme | Inherits `--dsw-alias-label-secondary`; no custom background |
| Collapsed rail | Hides the readout and keeps the original New session control |
| Failure | Displays `--` until the next successful request |

## Test

The project has no runtime dependencies; tests use Node’s built-in test runner:

```bash
node --check index.js
node --check client.js
npm test
```

## Compatibility and limits

- Target host: DeepSeek Harness `0.3.0-rc.4`.
- Verified in the current DSH Web profile. The Desktop app uses the same Client slot and `/api` transport bridge, so it is intended to work there as well.
- Metrics describe the machine running the DSH Host.
- Storage represents one filesystem, not every mounted volume.
- CPU is measured between consecutive requests; multiple tabs can shorten the sampling window.

## License

[Apache-2.0](LICENSE)
