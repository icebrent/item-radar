# Web / 微信 Parity Checklist

状态说明：✅ 已统一；⚠️ 平台实现不同但语义等价；❌ 尚未统一；❓ 需要产品决定。只有代码对照或自动测试覆盖的项目才标记为已统一。

## Radar

- ✅ 四类 lifecycle 状态、severity、标题和原因由两端等价领域函数生成。
- ✅ 卡片名称、lifecycle 图标、状态与最近记录核心信息一致。
- ⚠️ Web 展开卡与微信原生触摸卡的结构、导航容器不同，语义等价。

## Items

- ✅ 列表显示名称、lifecycle 类型、图标和主状态，长名称单行截断。
- ⚠️ Web 与微信使用各自导航和卡片反馈；进入同一详情语义等价。

## Add

- ✅ “添加新物品 / 已有物品添加记录”两条流程一致。
- ✅ 新建会话 fresh state、成功后清空、类型切换重置类型字段。
- ✅ 四类创建都写入第一条 lifecycle 事件；durable 写入只读 `purchased`。
- ✅ purchase 不增加 usageCount、maintenance 或趋势事件样本。
- ⚠️ Web 使用单页表单，微信使用原生 picker 和页面状态；字段与保存语义等价。

## History

- ✅ 一级筛选按 lifecycleType，名称固定为全部和四类产品名称。
- ✅ 左侧使用 lifecycle 图标，无 event type badge 或专属颜色。
- ✅ 整卡进入详情，右侧只保留编辑按钮；Web 支持 Enter / Space，编辑操作阻止冒泡。
- ✅ purchase、metadata、日期和两类 empty state 核心文案一致。
- ⚠️ Web 使用可聚焦卡片，微信使用触摸卡片与 `catchtap`。

## Detail

- ✅ identity、当前状态、物品信息、提醒、统计、趋势、历史按同一核心顺序呈现。
- ✅ 标题单行 ellipsis；普通记录可编辑，purchase 只读；删除前确认相同删除范围。
- ✅ 统计字段与平均值显示取整规则一致，底层精度不变。
- ✅ 趋势数据、empty / ready、points、latest、average 和 referenceDays 由 parity test 对照。
- ✅ 趋势派生值显示取整，原始金额与底层趋势精度保持不变。
- ⚠️ Web 使用 modal、时间线和 Recharts；微信使用编辑页面、记录卡和 Canvas 2D。
- ❓ Web 删除后提供短时撤销，微信当前不可撤销。是否要求微信补齐撤销能力，尚无明确产品依据。

## Settings

- ✅ 两端显示物品数和记录数，清空区危险标题与居中按钮一致。
- ✅ `B1I` 备份码支持原生与后备 Gzip 跨端互导；校验容量、完整性、封装和 schema，显示数据摘要并确认替换，写入失败反馈错误。
- ⚠️ Web 提供同封装 .json.gz 备份文件与备份码；微信提供备份码。旧 IR1 和裸 JSON 入口已移除。
- ⚠️ 两端剪贴板 API 和失败提示实现不同，导出文本与手动复制能力等价。

## 横向检查

- ✅ lifecycleType 到 Lucide 视觉源映射一致，微信使用同源本地资产，不使用“补 / 循 / 物 / 期”。
- ✅ 领域 parity test 覆盖四类默认规则、状态、首条事件、历史筛选、统计输出、趋势和备份协议。
- ✅ 记录统计 UI 的平均值取整；领域分析和趋势平均值保留精度。
- ❌ 当前没有已确认但尚未统一的明确产品规则项。
