# dsh-strata-radar

[![CI](https://github.com/xuanyuanyixing/dsh-strata-radar/actions/workflows/ci.yml/badge.svg)](https://github.com/xuanyuanyixing/dsh-strata-radar/actions/workflows/ci.yml)

DeepSeek Harness 的 Strata 服务监控插件。输入框的 dock 里常驻一颗小药丸，悬停看速览卡，点药丸钉住。

这个插件由 dsh-strata-monitor 优化重写而来。基于它改的内容：状态区分扩为五态（空闲／读提示词／生成中／已卸载／未检测到）；界面改中文；监控字段补全（专家三层存放、PCIe 链路、磁盘读写、最近 500 条请求的极值）；卡片改为悬停即现、点击钉住、拖动锁位；新增设置页与回归测试、CI。当前版本 0.2.0。

![钉住的速览卡](docs/screenshot.png)

![输入框 dock 里的状态药丸](docs/screenshot-pill.png)

## 它显示什么

在配置的 Strata 服务里探测，跟随在线的那个；全部离线时药丸显示「未检测到」，不显示过期数据。卡片显示服务状态（空闲／读提示词／生成中／已卸载／未检测到）、Decode 与 Prefill 速度（当前值、本轮均值、最近 500 条已完成请求的最低最高）、专家显存驻留与三层存放（补读块数不实时上报）、PCIe 链路与到 GPU 速率、磁盘读写。卡片可拖动，打开时位置锁定、不随 dock 重排晃动，拖动范围钳在窗口内。

## 前提条件

- 一个运行中的 Strata 服务，暴露 /health、/status、/metrics；插件只读不改。
- DSH 版本在 package.json 的 engines.dsh 区间内（>=0.2.1-rc.2 <0.2.2-0 或 >=0.2.2-rc.1 <0.3.0-0）；0.3.0 系安装不阻断，启动时会要求一次性版本豁免。
- Node 22.19 以上（桌面运行时自带，仅源码安装才需关心）。
- 从 GitHub 安装需能访问 github.com。

没有 Strata 服务也能装，药丸会一直停在「未检测到」。

## 安装

在 DSH 插件页从 GitHub / URL 安装，填入：

```
https://github.com/xuanyuanyixing/dsh-strata-radar
```

或手动克隆，再在插件页选添加插件、选中克隆目录：

```
git clone https://github.com/xuanyuanyixing/dsh-strata-radar "%USERPROFILE%\.dsh\plugins\dsh-strata-radar"
```

若报缺依赖，先在插件目录跑一次 pnpm install。

## 配置

安装后重启 DSH，进插件页 dsh-strata-radar 的设置页：服务器行式增删（名称、地址、API 密钥，密钥可空）；卡片尺寸 full／320／260／240 四档，默认 260；轮询间隔默认 1000 毫秒，页面切后台自动暂停。改动保存即生效，不用重启。

仓库自带补丁预填了一行示例服务器；装完不改地址的话药丸会显示「未检测到」，在设置页填上自己的地址即可。

## 从旧版迁移

dsh-strata-monitor 与本插件都装过会看到两颗药丸；停用或删除旧的即可，本插件覆盖它的大部分字段。

## 开发与测试

```
npm test
```

test/radar-hooks.test.js 守 hook 顺序：历史上新增 hook 排在条件早退之后，React 报错、整颗药丸静默消失。

## 许可

MIT，见 LICENSE。单人项目，issue 与 PR 会看，响应尽力。

## English

dsh-strata-radar watches local Strata inference servers from the DeepSeek Harness composer dock. A pill sits in the input dock; hover shows a quick-view card, click pins it. It is a rewrite of dsh-strata-monitor, rebuilt around five states, a Chinese UI, the full telemetry set (expert placement, PCIe, disk), hover/pin/drag cards, a settings page and regression tests.

The card reports service state, Decode/Prefill speeds (current, per-turn average, min/max over the last 500 completed requests), expert VRAM residency, PCIe and disk activity. Read-only; configurable from the settings page; dragging is clamped to the window.

Install on the DSH plugins page from GitHub / URL with https://github.com/xuanyuanyixing/dsh-strata-radar, or clone and use Add plugin to pick the directory (run pnpm install there first if dependencies are missing). Requires a running Strata server exposing /health, /status and /metrics, DSH within the engines.dsh range in package.json (the 0.3.0 series needs a one-time startup exemption), Node >= 22.19, and access to github.com.

MIT. Solo project; issues and PRs are read, responses best-effort.