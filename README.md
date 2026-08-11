# Item Radar

一个移动端优先的本地物品生命周期管理产品。稳定运行的 React/Vite Web App 仍是 canonical implementation reference；仓库同时包含独立的原生微信小程序客户端。两端都只追踪购买后仍会随时间、使用、维护、消耗或期限变化的物品，并把当前需要执行的行动放在首页。

## 本地运行

```bash
npm install
npm run dev
```

运行特征测试、TypeScript 严格检查、生产构建和构建预览：

```bash
npm test
npm run typecheck
npm run build
npm run preview
npm run test:wechat
npm run typecheck:wechat
```

项目使用 Node.js 24.x 和 npm 11.x。`npm run build` 会先执行与 `npm run typecheck` 相同的 Web TypeScript 严格检查；构建产物位于 `dist/`，可直接部署到 Vercel。Web 数据保存在当前浏览器的 `localStorage` 中。

## 微信小程序

`wechat/` 是不依赖 React、Vite、跨端框架、WebView、后端或网络请求的原生 TypeScript 小程序。业务数据通过独立 storage adapter 保存在当前设备，继续使用 `schemaVersion: 3` 的 `AppData` 契约。

1. 在微信开发者工具中导入仓库内的 `wechat/` 目录。
2. [`wechat/project.config.json`](./wechat/project.config.json) 已配置当前小程序的正式 AppID；如使用其他小程序账号开发，请替换为对应 AppID。仓库不包含 AppSecret。
3. 在开发者工具中选择 TypeScript 编译并执行“编译”。首次打开应显示空 Radar，可从“添加”创建物品。

开发者工具会生成的 `wechat/project.private.config.json` 已被 Git 忽略。未来代码上传私钥、AppSecret 或其他凭据应放在已忽略的 `wechat/secrets/` 或本机安全配置中，不得提交。仓库不包含自动上传或发布配置；当前小程序阶段也不实现 Web/微信同步、云同步、登录或 JSON 导入导出。详情中的 Web 折线图在小程序端暂以信息等价的趋势摘要呈现。

## Web 数据备份

Web 客户端可在“设置”页面把全部数据导出为 JSON，也可以从 Item Radar 导出的 JSON 文件恢复。导入和清空操作都会先要求确认。微信小程序第一阶段暂不提供 JSON 导入导出。

## 架构

- `src/pages/`：雷达、物品、添加、历史、详情和设置页面。
- `src/components/`：布局、表单、图表、对话框和通用交互组件。
- `src/models/`：四类生命周期与数据结构。
- `src/hooks/`：应用数据 Provider 和业务操作。
- `src/services/`：版本化本地存储与导入导出。
- `src/utils/`：日期、状态、历史重建和趋势等纯计算。
- `wechat/miniprogram/`：原生微信页面、组件、独立领域逻辑和 Storage adapter。

架构边界与 Time Radar 保持一致，但物品生命周期模型和状态计算保持独立。

## Radar 系列规范

Item Radar 是 Radar 系列的主要参考实现。系列视觉语言、导航预期、交互 primitive、领域边界和新项目检查清单见 [`RADAR_SERIES.md`](./RADAR_SERIES.md)。该规范描述跨项目契约，不要求共享代码或合并领域模型。
