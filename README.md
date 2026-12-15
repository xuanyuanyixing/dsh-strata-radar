# dsh-strata-radar · Strata 雷达

> **English TL;DR** — A [DeepSeek Harness](https://github.com/deepseek-ai/dsh) plugin
> that watches your local [Strata](https://github.com/Niko1221/Strata) inference
> servers from the composer dock. It probes the configured ports, follows whichever
> server is online, and reports engine state, decode/prefill speeds, expert residency
> and PCIe/disk activity in a pill plus a hover/pinned card. Read-only, and fully
> configurable from a settings page. *See the English section below for the full text.*

[![CI](https://github.com/xuanyuanyixing/dsh-strata-radar/actions/workflows/ci.yml/badge.svg)](https://github.com/xuanyuanyixing/dsh-strata-radar/actions/workflows/ci.yml)

DSH 输入框底座上的 **Strata 服务监控雷达**。一块小药丸常驻在对话输入框的 dock 里，
悬停或点击钉住即展开速览卡，实时显示你本机 Strata 推理服务的运行状态。

![钉住的速览卡](docs/screenshot.png)

![输入框 dock 里的状态药丸](docs/screenshot-pill.png)

## 它做什么

- **多端口探测，自动跟随**：在配置的多个 Strata 服务里探测哪个在线，自动跟随它；
  全部离线时药丸显示「未检测到」，不猜、不显示过期数据。
- **五态显示**：空闲／读提示词／生成中／已卸载／未检测到，颜色与呼吸灯区分忙闲。
- **速度监控**：Decode（生成）与 Prefill（读提示词）的当前速度、本轮均值、请求窗口最低／最高。
- **专家驻留**：显存里专家层的占用（已用／总量、百分比、三层存放路径）。
- **PCIe 与磁盘**：链路代数、到 GPU 的实时速率、磁盘读写。
- **速览卡**：悬停即现，点击药丸钉住／取消；卡片可拖动、位置锁定不随 dock 重排晃动。

## 前提条件

- 一个正在运行的 **Strata 服务端**（暴露 `/health`、`/status`、`/metrics` 接口）。
  插件只读这些接口，不改服务端。
- DSH 版本满足 `package.json` 里 `engines.dsh` 的区间：`>=0.2.1-rc.2 <0.2.2-0 || >=0.2.2-rc.1 <0.3.0-0`；0.3.0 系尚未纳入——装 0.3.0 时安装不阻断，但启动会要求一次性版本豁免。
- Node >= 22.19（DSH 桌面运行时自带更新版本；仅源码安装场景才需关心）。
- 从 GitHub 安装需能访问 github.com（直连或代理均可）。

> 没有 Strata 服务端也能装上，但药丸会一直显示「未检测到」。

## 安装

**方式一 · 从 GitHub 安装（推荐）**

在 DSH 插件页选择从 GitHub / URL 安装，填入：

```
https://github.com/xuanyuanyixing/dsh-strata-radar
```

**方式二 · 手动克隆**

```
git clone https://github.com/xuanyuanyixing/dsh-strata-radar "%USERPROFILE%\.dsh\plugins\dsh-strata-radar"
```

然后在 DSH 插件页选**添加插件**、选中克隆目录完成链接；若报缺依赖，先在插件目录跑一次 `pnpm install`。

## 配置

安装后重启 DSH，进入 **插件 → dsh-strata-radar → Configure** 打开设置页：

- **服务器**：行式增删，每行填名称、地址（如 `http://127.0.0.1:8088`）、API 密钥（可留空）。
- **卡片尺寸**：full／320／260（默认）／240 四档。
- **轮询间隔**：默认 1000 毫秒；页面切到后台时自动暂停。

所有字段保存即热生效，无需重启。

仓库自带补丁预填了两行示例服务器（端口 8087/8088 是作者机器）；装完不改地址的话药丸会一直显示「未检测到」——在设置页填上自己的服务地址即可。

## 从 strata-monitor 迁移

本插件取代了早期的 `dsh-strata-monitor`。若你两个都装过，会看到两块药丸——
停用或删除旧的 `dsh-strata-monitor` 即可，本插件的数据覆盖它的全部字段。

## 开发与测试

```
npm test        # 运行 test/ 下的全部测试（node --test）
```

`test/radar-hooks.test.js` 是一条回归防线：历史上曾因新增 hook 排在条件早退之后，
导致 React 抛「Rendered more hooks」而整块药丸静默消失。该测试用 mock React 连渲染
两遍（data 为空／data 到达），断言 hook 数量恒定。

## 维护

单人项目，issue 与 PR 会看，但响应速度有限。欢迎反馈，不保证排期。

## 许可

[MIT](LICENSE) © 2026 xuanyuanyixing

---

## English

**dsh-strata-radar** is a [DeepSeek Harness](https://github.com/deepseek-ai/dsh) plugin that
watches your local [Strata](https://github.com/Niko1221/Strata) inference servers from the
composer dock. A small pill sits in the input dock; hover it or click to pin a quick-view card
that reports engine state, decode/prefill speeds, expert residency and PCIe/disk activity.
Read-only, and fully configurable from a settings page.

### What it does

- **Probes multiple ports and follows the live one.** Configured Strata servers are probed;
  the plugin follows whichever is online. When all are offline the pill shows *not detected*
  instead of stale data.
- **Five states**: idle / reading prompt / generating / unloaded / not detected, with distinct
  colors and a breathing light for busy vs idle.
- **Speeds**: Decode and Prefill current rate, per-turn average, and window min/max.
- **Expert residency**: VRAM used/total, percentage, and the three-tier placement path.
- **PCIe and disk**: link generation, live rates to the GPU, disk read/write.
- **Quick-view card**: hover to show, click the pill to pin/unpin; draggable with a locked
  position that does not shake when the dock reflows.

### Prerequisites

- A running **Strata server** exposing `/health`, `/status` and `/metrics`. The plugin only
  reads these endpoints and never changes the server.
- DSH within the `engines.dsh` range in `package.json` (`>=0.2.1-rc.2 <0.2.2-0 || >=0.2.2-rc.1 <0.3.0-0`; the 0.3.0 series needs a one-time startup exemption).
- Node >= 22.19 (the DSH desktop runtime ships a newer one; this only matters for source installs).
- Installing from GitHub requires reaching github.com (direct or via proxy).

> The plugin installs fine without a Strata server; the pill then stays on *not detected*.

### Install

**From GitHub (recommended)** — on the DSH plugins page, install from GitHub / URL:

```
https://github.com/xuanyuanyixing/dsh-strata-radar
```

**Manual clone** — then use **Add plugin** on the DSH plugins page and pick the cloned directory to link it (if it reports missing dependencies, run `pnpm install` in the plugin directory first):

```
git clone https://github.com/xuanyuanyixing/dsh-strata-radar "%USERPROFILE%\.dsh\plugins\dsh-strata-radar"
```

### Configure

After installing and restarting DSH, open **Plugins → dsh-strata-radar → Configure**:

- **Servers**: add/remove rows; each row takes a name, an address (e.g. `http://127.0.0.1:8088`)
  and an optional API key.
- **Card size**: full / 320 / 260 (default) / 240.
- **Poll interval**: 1000 ms by default; polling pauses while the page is in the background.

All fields apply hot on save; no restart needed.

The bundled example patch pre-fills two sample servers (ports 8087/8088 belong to the author's machine); until you edit them the pill stays on *not detected* — add your own server address in the settings page.

### Migration from strata-monitor

This plugin replaces the earlier `dsh-strata-monitor`. If both are installed you will see two
pills — disable or remove the old one; this plugin covers every field it had.

### Development and tests

```
npm test        # runs all tests under test/ (node --test)
```

`test/radar-hooks.test.js` is a regression guard: a new hook placed after a conditional early
return once made React throw *Rendered more hooks* and silently swallow the whole pill. The
test renders twice with mock React (empty data / data arrived) and asserts the hook count holds.

### Maintenance

Solo project. Issues and PRs are read; responses are best-effort.

### License

[MIT](LICENSE) © 2026 xuanyuanyixing