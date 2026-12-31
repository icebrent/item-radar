# 家物拾记微信小程序

这是“家物拾记”的原生微信小程序客户端，与 Web 客户端属于同一个产品并共享同一套领域语义。Web 客户端仍是 canonical implementation reference；此目录不使用 React、Vite、WebView、跨端框架、后端、云开发、登录或网络请求。

## 项目边界

- `miniprogram/models/`：`schemaVersion: 4` 数据契约、四类物品规则和 Item 级 `currency`。
- `miniprogram/utils/`：日期、事件重建、状态、校验和页面 view model 等纯逻辑。
- `miniprogram/services/storage.ts`：领域层可替换的 Storage adapter；只有这里直接调用 `wx.getStorageSync`、`wx.setStorageSync` 和 `wx.removeStorageSync`。
- `miniprogram/services/itemRepository.ts`：物品和活动记录的原子读写操作。
- `miniprogram/pages/`：Radar、Items、Add、History、Settings、Item Detail 以及编辑页。
- `miniprogram/components/`：危险操作确认、普通帮助和空状态组件。
- `tests/`：可在 Node/Vitest 中运行的领域一致性和 Storage adapter 测试，不进入小程序运行目录。

`lifecycleType` 是用户可见物品类型、类型视觉与领域行为的唯一来源。`category` 已 deprecated，仅作为 schema v4 legacy compatibility field 保留：不展示、不编辑、不参与图标或业务逻辑，新建 Item 只写入统一占位值，旧 Item 原值保持不变。详细字段契约见 [`../docs/client-parity-contract.md`](../docs/client-parity-contract.md)，UI 契约见 [`../docs/ui-parity-contract.md`](../docs/ui-parity-contract.md)，逐页验证状态见 [`../docs/parity-checklist.md`](../docs/parity-checklist.md)；同时调用 Web / 微信纯函数的 parity test 位于 [`../src/utils/clientParity.test.ts`](../src/utils/clientParity.test.ts)，通过 `npm test` 运行。

## AppID 与本地配置

首次使用时，在本目录执行以下 PowerShell 命令。只在本机文件将 `YOUR_WECHAT_APPID` 改为自己小程序的 AppID，再导入本目录。不要把 AppSecret 或上传密钥填写到客户端。旧克隆更新前先在仓库外备份两份本机配置。

```powershell
if (-not (Test-Path project.config.json)) {
  Copy-Item project.config.example.json project.config.json
}
```

`project.config.json`、微信开发者工具生成的 `project.private.config.json`、`secrets/`、`.key` 和 `.pem` 文件已在仓库根 `.gitignore` 中排除。`project.private.config.example.json` 只提供无凭据的本机配置示例。

## 平台差异

- Web 详情页的 Recharts 折线图在微信端使用等价趋势数据和原生 Canvas 2D 绘制，不引入跨端框架或大型图表依赖。
- Web 与微信使用 `B1I.<payload>` 文本备份码跨端迁移本机数据；采用标准 JSON 封装、UTF-8、Gzip 与无填充 Base64URL，仅接受 schema v4；导入通过容量、完整性和业务校验后显示数据摘要，确认后替换当前数据。写入失败不会提示恢复成功。两端仍不提供自动同步或云同步。
- 微信端使用原生 tabBar；添加页和详情页使用统一的自定义顶部导航，返回按钮按状态栏和右上角胶囊位置对齐，其余页面使用系统导航栏。添加表单的返回按钮回到添加选择页；详情通过原生页面栈进入，返回时恢复来源 tab 的页面实例、筛选和滚动上下文。
- 触控和安全区由原生导航容器配合 `env(safe-area-inset-bottom)` 处理；键盘 focus trap、Escape 和 `prefers-reduced-motion` 属于浏览器契约，在小程序中转译为原生页面/组件行为。
- 轻量成功反馈使用微信原生 Toast；危险操作使用应用内自定义确认组件，不使用 `wx.showModal`。

## 开发者工具验收

1. 导入此 `wechat/` 目录，并确认 `project.config.json` 中的 AppID 与当前小程序账号一致。
2. 点击“编译”，确认控制台没有 TypeScript、WXML、WXSS 或配置错误。
3. 从空数据开始，依次创建需要补货、定期要做、长期使用和到期要办四类物品，并检查默认货币为“人民币”、无金额时可清空货币、自定义货币可保存；“怎样选择物品类型”帮助内容应四类各占一行。
4. 在首页展开提醒卡并进入详情；从物品和历史记录分别进入详情，再返回确认来源筛选与滚动位置仍在。
5. 新增、编辑、删除记录，确认详情状态和历史顺序随记录日期更新；无货币物品首次填写费用时应同时要求填写货币，所有费用继承对应 Item 的货币。
6. 编辑提醒设置，分别检查间隔单位、维护/使用记录和续期字段；对已有金额的 Item 改货币时应出现“不自动换算”确认。
7. 在 iPhone 安全区机型与约 320px 宽度模拟器检查底部导航、表单和对话框没有遮挡或横向溢出，并确认删除、清空与货币确认对话框的两个按钮等宽且文字居中。
   同时检查添加新物品、添加记录与详情页的返回按钮均位于顶部左侧、与微信胶囊对齐；添加表单滚动时返回按钮保持可见，点击后回到选择页，底部 tabBar 保持可用。
8. 在设置中尝试取消和确认清空，确认取消时原数据不变。确认清空后检查物品、记录和页面备份码已清空，模板已重置，v3 旧存档已删除。

小程序会在首次读取时把 `item-radar:data:v3` 自动迁移为 `item-radar:data:v4`，为旧 Item 增加 `currency: "日元"`，并保留物品、Event、模板、规则、时间戳、备注和金额。数据仍只保存在当前设备；小程序不联网、不换汇，备份码只通过用户主动复制粘贴迁移。

如开发者工具报告编译错误，请保留第一条完整错误（文件、行列和错误文本）以及基础库版本，作为下一轮修正依据。

备份码上限 7,000,000 字符，解压 JSON 上限 5 MiB。小程序内置 pako 3.0.2（源码及许可在 miniprogram/vendor/），无需 npm 构建或网络请求；升级根目录 pako 依赖时须同步更新内置源码。旧 IR1 和裸 JSON 备份不再导入。备份未经加密，请勿公开分享。Web 另提供 .json.gz 文件入口，小程序使用备份码跨端迁移。

## 许可证

自有代码采用 [MIT](../LICENSE)。内置 pako 与图标的许可及署名见[第三方声明](../THIRD_PARTY_NOTICES.md)。不要删除 `miniprogram/vendor/` 中的许可证文件。
