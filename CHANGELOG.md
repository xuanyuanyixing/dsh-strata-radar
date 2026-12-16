# 更新日志

本项目的所有重要变更都记录在此文件。

格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，
版本号遵循[语义化版本](https://semver.org/lang/zh-CN/)。

## [0.2.1] - 2026-12-17

### 变更

- 兼容 DSH 0.3.0：`engines.dsh` 上界从 `<0.3.0-0` 扩到 `<0.4.0-0`，并合并为单段 `>=0.2.2-rc.1 <0.4.0-0`（更简；旧的 0.2.1-rc.x 一段随合并弃用）。
- 0.3.0 起鉴权闸前置于全部路由（插件路由也要 cookie）：客户端三处 fetch 移除 `credentials:'omit'`，恢复同源默认携带 cookie。

## [0.2.0] - 2026-12-15

首次公开发布。

### 新增

- 设置页：服务器列表增删改、卡片尺寸档、轮询间隔，保存即热生效（Plugins → dsh-strata-radar → Configure）。
- 宿主 `Config` schema（schemastery volatile 字段），配置经载荷回显、客户端读取。
- hook 顺序回归测试（`test/radar-hooks.test.js`）与 GitHub Actions CI。

### 变更

- 随仓库发布的 `cordis.patch.yml` 改为单行示例服务器：密钥为占位符，消费者在设置页改填自己的地址。
- 内部视觉设计规格移入 `docs/internal/`（开发档案，非用户文档）。

### 修复

- 速览卡美观线收尾：右栏 PCIe 与磁盘读取两卡等高均分、底边与左栏对齐；卡内空档由曲线吸收；
  专家行与流向行、SSD 行按语义段换行防孤字与标点尾；速度双列半宽对齐；
  右栏 min-content 地板防极端数据组合下内容越框。

## [0.1.x] 开发线（未公开发布）

- 多端口探测，自动跟随在线的 Strata 服务。
- 五态显示（空闲／读提示词／生成中／已卸载／未检测到）。
- Decode／Prefill 速度、专家显存驻留、PCIe 链路、磁盘读写监控。
- 药丸＋悬停／钉住速览卡，卡片可拖动、定位锁定。
- 260px 紧凑档默认，另含 full／320／240 尺寸档。
- 数据来源：Strata 的 `/health`、`/status`、`/metrics`（只读，不改服务端）。