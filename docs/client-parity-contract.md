# Web / 微信领域 parity 契约

## 范围与原则

Web 和微信是同一产品的两个独立客户端。两端必须保持 schema、领域规则、写入语义、状态、统计、趋势数据和备份协议一致；React / 原生小程序等平台实现不属于本契约。

修改任一领域字段或规则时，必须同时检查两端实现与 `src/utils/clientParity.test.ts`。`category` 仅为 schema v4 的 legacy compatibility field：不展示、不编辑、不参与图标、筛选、状态、统计或趋势；新建 Item 只写入统一兼容占位值，已有值不得被重写。

## Schema 与类型

- 当前持久化结构为 `AppData { schemaVersion: 4, items, events, templates }`。
- `lifecycleType` 固定为 `consumable | recurringActivity | durable | renewal`，是当前产品类型语义的唯一来源。
- Item 的金额统一使用其自由文本 `currency`；Event 只保存数值 `metadata.cost`，不重复保存货币。金额为 `0` 时仍视为已填写金额。
- 修改 Item 货币只改变后续显示标签，不换算任何已有数值。
- v3 数据首次读取时无损迁移为 v4；旧 v4 的兼容字段原样保存。

## EventType 与创建语义

| lifecycleType | 首次创建事件 | 后续记录事件 |
| --- | --- | --- |
| `consumable` | `restock` | `restock` |
| `recurringActivity` | `completed` | `completed` |
| `durable` | `purchased` | `usage` / `maintenance` |
| `renewal` | `renewed` | `renewed` |

每次新建 Item 都必须同时写入第一条正式生命周期事件，不能生成无首条记录的新 Item。新建会话使用 fresh state；成功创建后的下一次新建不得继承名称、金额、日期以外的旧日期、备注、类型、规则或类型专属字段。切换 `lifecycleType` 时重置规则和类型专属表单字段。

`purchased` 的日期、`metadata.cost` 和 `metadata.notes` 分别来自购买日期、购买价格和购买备注。它是只读的核心创建事实，不能单独编辑或删除；编辑 Item 的购买日期、购买价格或备注时，两端写入层同步更新该事件。`purchased` 不进入 usage、maintenance、周期统计或价值趋势事件样本。

## 四类字段与行为

### `consumable` / 需要补货

- 创建与编辑：名称、货币、数量单位、备注、补货间隔和提前提醒；创建时记录日期、数量、费用和记录备注。
- 添加记录：日期、数量、费用、备注。
- 统计：最近补货间隔、平均补货间隔、平均每次补货量、最近费用、平均费用。

### `recurringActivity` / 定期要做

- 创建与编辑：名称、货币、备注、建议间隔和提前提醒；创建时记录日期、地点或服务商、费用和记录备注。
- 添加记录：日期、地点或服务商、费用、备注。
- 统计：最近间隔、平均间隔、最近费用、平均费用。

### `durable` / 长期使用

- 创建与编辑：名称、货币、购买日期、购买价格、型号、保修截止日期、备注、预计使用时间、换新、维护、使用次数、未使用提醒和成本规则。
- 创建时购买日期必填并生成 `purchased`；后续只允许记录已启用的 `usage` / `maintenance`。
- 统计：持有天数、usage 次数、平均每天成本或平均每次使用成本、最近维护日期。

### `renewal` / 到期要办

- 创建与编辑：名称、货币、备注、提前提醒、循环续期、续期间隔和自动续期；创建时记录办理日期、新到期日期、费用和记录备注。
- 添加记录：日期、新到期日期、费用、自动续期状态、备注。
- 统计：最近续期间隔、平均续期间隔、最近费用、平均续期费用和历次到期日期。

## 状态与提醒

- 两端使用等价的 `getItemStatuses` / `mainStatus`，输出相同 `severity`、`title`、`reason` 和 detail-only 语义。
- 消耗品与定期活动按最后一条对应事件、规则周期和提前提醒计算；续期按当前到期日计算；耐用品按寿命、保修、维护和使用规则计算。
- `ruleSummary()` 和状态文案是显示边界；可对天数做整数化表达，但不得反向修改原始事件或分析结果。
- 编辑或删除普通事件后，使用剩余事件重建 Item lifecycle state；业务日期相同时再按创建时间和 ID 排序。

## 统计与趋势数据

- `lifecycleAnalysis` 保留原始计算精度，包括 `averageInterval`、`averageQuantity` 和 `averageCost`；页面展示取整规则属于 UI 契约。
- 最近值来自按业务日期排序后的最后一个有效样本。`usageCount` 只统计 `usage`，最近维护只读取 `maintenance`。
- 两端 `buildLifecycleTrend` 必须等价输出 `state`、`kind`、`title`、`points`、`latest`、`average`、`referenceDays`；趋势点和平均值保留计算精度。
- `consumable` / `recurringActivity` 使用事件间隔；durable 按规则使用每次使用成本或每日持有成本；renewal 使用有费用的续期事件。
- 数据不足返回简短 `empty` message，不生成伪数据或冗长摘要。

## 编辑语义

- 普通 Event 编辑保留其原 `EventType`，只更新该类型允许的 metadata；删除后重建状态。
- `renewed` 必须有新到期日期；durable 后续记录必须明确选择已启用的 `usage` 或 `maintenance`。
- 修改已有金额 Item 的货币前，两端都必须明确提示数值不会换算。

## 跨端备份协议

主要协议固定为 `B1I.<payload>`，遵循共用 Backup Format V1：AULOS_BACKUP 标准 JSON 封装 → UTF-8 → Gzip → 无填充 Base64URL。app 为 item-radar，业务 schemaVersion 为 4。两端必须互相解码并恢复完整数据；不要求导出时间或 Gzip 压缩字节相同。

导入只有在容量限制、Gzip CRC32 与原始长度、封装版本及 AppData schema 全部通过后才能显示数据摘要并进入替换确认；验证失败不得修改当前数据，写入失败不得提示成功。备份码上限 7,000,000 字符，解压 JSON 上限 5 MiB。Web 优先原生 Gzip，微信与旧浏览器使用 pako 后备实现。Web 支持同封装 .json.gz 文件，微信使用备份码。不接受 IR1、裸 JSON 和旧版备份 schema。
