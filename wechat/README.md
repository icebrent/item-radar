# Item Radar 微信小程序

这是与 Web Item Radar 并列的原生微信小程序客户端。Web 客户端仍是 canonical implementation reference；此目录不使用 React、Vite、WebView、跨端框架、后端、云开发、登录或网络请求。

## 项目边界

- `miniprogram/models/`：`schemaVersion: 3` 数据契约和四类生命周期规则。
- `miniprogram/utils/`：日期、事件重建、状态、校验和页面 view model 等纯逻辑。
- `miniprogram/services/storage.ts`：领域层可替换的 Storage adapter；只有这里直接调用 `wx.getStorageSync`、`wx.setStorageSync` 和 `wx.removeStorageSync`。
- `miniprogram/services/itemRepository.ts`：物品和活动记录的原子读写操作。
- `miniprogram/pages/`：Radar、Items、Add、History、Settings、Item Detail 以及编辑页。
- `miniprogram/components/`：自定义确认对话框和空状态。
- `tests/`：可在 Node/Vitest 中运行的领域一致性和 Storage adapter 测试，不进入小程序运行目录。

## AppID 与本地配置

`project.config.json` 已配置当前小程序的正式 AppID；如使用其他小程序账号开发，请替换该字段。AppID 不是 AppSecret；本项目不需要、也不得保存 AppSecret。

微信开发者工具生成的 `project.private.config.json`、`secrets/`、`.key` 和 `.pem` 文件已在仓库根 `.gitignore` 中排除。`project.private.config.example.json` 只提供无凭据的本机配置示例。

## 第一阶段差异

- Web 详情页的 Recharts 交互折线图在微信端改为同一批数据计算出的趋势摘要，避免为图表引入跨端框架或大型依赖。
- 按当前范围，微信端设置页不提供 JSON 导入/导出；也不提供 Web/微信同步或云同步。
- 微信端使用系统导航栏和原生 tabBar，替代浏览器 history、自绘 desktop rail 和 Web fixed bottom navigation。详情通过原生页面栈进入，返回时恢复来源 tab 的页面实例、筛选和滚动上下文。
- 触控和安全区由原生导航容器配合 `env(safe-area-inset-bottom)` 处理；键盘 focus trap、Escape 和 `prefers-reduced-motion` 属于浏览器契约，在小程序中转译为原生页面/组件行为。
- 轻量成功反馈使用微信原生 Toast；危险操作使用应用内自定义确认组件，不使用 `wx.showModal`。

## 开发者工具验收

1. 导入此 `wechat/` 目录，并确认 `project.config.json` 中的 AppID 与当前小程序账号一致。
2. 点击“编译”，确认控制台没有 TypeScript、WXML、WXSS 或配置错误。
3. 从空数据开始，依次创建消耗品、周期活动、长期持有物和到期事项。
4. 在 Radar 展开关注卡并进入详情；从 Items 和 History 分别进入详情，再返回确认来源筛选与滚动位置仍在。
5. 新增、编辑、删除活动记录，确认详情状态和 History 顺序随业务日期更新。
6. 编辑物品规则，分别检查周期单位、维护/使用追踪和续期字段。
7. 在 iPhone 安全区机型与约 320px 宽度模拟器检查底部导航、表单和对话框没有遮挡或横向溢出。
8. 在 Settings 尝试取消和确认清空，确认危险操作不会被误触直接执行。

如开发者工具报告编译错误，请保留第一条完整错误（文件、行列和错误文本）以及基础库版本，作为下一轮修正依据。
