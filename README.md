# 家物拾记

“家物拾记”是一个移动端优先、数据完全保存在本机的家庭物品记录产品。仓库包含 React/Vite Web 客户端（`src/`）和原生 TypeScript/WXML/WXSS 微信小程序客户端（`wechat/`）。两端是同一个产品，使用一致的 `lifecycleType`、字段、提醒、记录、统计、Item 级货币和状态计算语义，但保持各自的平台原生 UI。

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

跨客户端领域一致性测试位于 [`src/utils/clientParity.test.ts`](./src/utils/clientParity.test.ts)，包含在 `npm test` 中。字段与计算契约维护在 [`docs/client-parity-contract.md`](./docs/client-parity-contract.md)，跨端信息架构、图标、空状态、详情页和趋势视觉规则维护在 [`docs/ui-parity-contract.md`](./docs/ui-parity-contract.md)，当前逐页验证状态记录在 [`docs/parity-checklist.md`](./docs/parity-checklist.md)。

### 网站图标

`index.html` 统一声明网站图标。`public/item-radar.svg` 保留为原始设计；同一设计导出的 `public/favicon.png`（192×192）、`public/favicon.ico`（包含 16×16、32×32、48×48）和 `public/apple-touch-icon.png`（180×180）由 Vite 原样复制到构建根目录，通过固定的 `/favicon.png`、`/favicon.ico` 和 `/apple-touch-icon.png` 路径访问。更换原始设计时应同步重新导出这些文件。

这些资源用于提高浏览器与图标抓取的格式兼容性，不保证更新 Vercel 控制台的 Project Avatar；控制台头像可能还受平台设置或缓存影响。

## 微信小程序

`wechat/` 是不依赖 React、Vite、跨端框架、WebView、后端或网络请求的原生 TypeScript 小程序。业务数据通过独立 storage adapter 保存在当前设备，使用 `schemaVersion: 4` 的 `AppData` 契约。Web 和微信都会在首次读取时把 `item-radar:data:v3` 无损迁移到 `item-radar:data:v4`，为每个旧 Item 补充 `currency: "日元"`；该历史迁移规则不会跟随新建默认值变化。

1. 在微信开发者工具中导入仓库内的 `wechat/` 目录。
2. [`wechat/project.config.json`](./wechat/project.config.json) 已配置当前小程序的正式 AppID；如使用其他小程序账号开发，请替换为对应 AppID。仓库不包含 AppSecret。
3. 在开发者工具中选择 TypeScript 编译并执行“编译”。首次打开应显示空首页，可从“添加”创建物品。

开发者工具会生成的 `wechat/project.private.config.json` 已被 Git 忽略。未来代码上传私钥、AppSecret 或其他凭据应放在已忽略的 `wechat/secrets/` 或本机安全配置中，不得提交。仓库不包含自动上传或发布配置；Web 与微信都支持本地生成和导入 `IR1` 文本备份码，但不实现自动同步、云同步或登录。Web 使用 Recharts、微信使用原生 Canvas 2D 显示同一趋势数据；两端生命周期图标使用相同 Lucide 视觉源。

每个 Item 都有一个自由文本 `currency`，新建时默认值为“人民币”。没有金额的物品可以暂不设置货币；一旦填写购买价格或任一 Event 的 `cost`，货币就必须填写。购买价格和所有关联 Event 的 `cost` 都使用 Item 的货币显示，Event 不重复保存货币。产品不联网获取汇率，也不进行货币换算或跨 Item 金额汇总。

`lifecycleType` 是当前用户真正使用的物品类型，也是名称、图标和领域行为的唯一来源。`category` 已 deprecated，仅作为 schema v4 legacy compatibility field 保留；界面不展示或编辑它，业务逻辑不依赖它，新建 Item 只写入统一兼容占位值。已有 Item 的 category 原值不会被迁移或改写。

## 跨端数据备份

Web 与微信都可在“设置”页面导出或导入 `IR1.<payload>.<checksum>` 文本备份码。payload 是 AppData JSON 的实际 LZW 压缩字节经 Base64URL 编码，checksum 使用 CRC-32；导入替换和清空操作都会先要求确认。Web 暂时保留 v3/v4 JSON 文件导入与下载作为兼容入口。

## 架构

- `src/pages/`：首页、物品、添加、历史、详情和设置页面；内部仍保留 `RadarPage` 开发命名。
- `src/components/`：布局、表单、图表、对话框和通用交互组件。
- `src/models/`：四类生命周期与数据结构。
- `src/hooks/`：应用数据 Provider 和业务操作。
- `src/services/`：版本化本地存储与导入导出。
- `src/utils/`：日期、状态、历史重建和趋势等纯计算。
- `wechat/miniprogram/`：原生微信页面、组件、独立领域逻辑和 Storage adapter。

架构边界与 Time Radar 保持一致，但物品生命周期模型和状态计算保持独立。

## Radar 系列规范

Item Radar 是 Radar 系列的主要参考实现。系列视觉语言、导航预期、交互 primitive、领域边界和新项目检查清单集中维护在共用目录的 [`RADAR_SERIES.md`](../common-spec/radar-series/RADAR_SERIES.md)。该规范描述跨项目契约，不要求共享代码或合并领域模型。开发时请将 `common-spec` 与本仓库放在同一父目录下。

通用备份编码的设计方案见 [`Backup Format V1`](../common-spec/backup/BACKUP_FORMAT_V1.md)。该方案尚未在本项目实现；当前备份行为仍以“跨端数据备份”章节所述的 IR1 格式为准。
