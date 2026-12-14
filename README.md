# dsh-strata-radar · Strata 雷达

> **English TL;DR** — A [DeepSeek Harness](https://github.com/deepseek-ai/dsh) plugin
> that watches your local [Strata](https://github.com/Niko1221/Strata) inference
> servers from the composer dock. It probes the configured ports, follows whichever
> server is online, and reports engine state, decode/prefill speeds, expert residency
> and PCIe/disk activity in a pill plus a hover/pinned card. Read-only, and fully
> configurable from a settings page. *A complete English version of these docs is
> in progress.*

[![CI](https://github.com/xuanyuanyixing/dsh-strata-radar/actions/workflows/ci.yml/badge.svg)](https://github.com/xuanyuanyixing/dsh-strata-radar/actions/workflows/ci.yml)

DSH 输入框底座上的 **Strata 服务监控雷达**。一块小药丸常驻在对话输入框的 dock 里，
悬停或点击钉住即展开速览卡，实时显示你本机 Strata 推理服务的运行状态。

<!-- 截图占位：发版时补充。建议放在 docs/screenshot.png，展示药丸＋速览卡（深色或浅色主题各一）。 -->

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
- DSH 版本满足 `package.json` 里 `engines.dsh` 的区间（当前为 `>=0.2.2-rc.1 <0.3.0-0`）。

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

然后在 DSH 插件页启用 `dsh-strata-radar`。

## 配置

安装后重启 DSH，进入 **插件 → dsh-strata-radar → Configure** 打开设置页：

- **服务器**：行式增删，每行填名称、地址（如 `http://127.0.0.1:8088`）、API 密钥（可留空）。
- **卡片尺寸**：full／320／260（默认）／240 四档。
- **轮询间隔**：默认 1000 毫秒；页面切到后台时自动暂停。

所有字段保存即热生效，无需重启。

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