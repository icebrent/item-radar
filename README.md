# 家物拾记

[打开家物拾记网页版](https://item-radar-app.vercel.app/)

“家物拾记”是一个移动端优先、数据完全保存在本机的家庭物品记录产品。仓库包含 React/Vite Web 客户端（`src/`）和原生 TypeScript/WXML/WXSS 微信小程序客户端（`wechat/`）。两端是同一个产品，使用一致的 `lifecycleType`、字段、提醒、记录、统计、Item 级货币和状态计算语义，但保持各自的平台原生 UI。

## 安装与运行

```bash
npm install
npm run dev
```

### 构建与验证

分别验证 Web 与微信小程序。以下命令中，`npm run preview` 会持续运行，后续命令可在另一个终端执行。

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

### 设置页布局

Web 设置页采用与 Garden Radar 相同的 700px 最大外宽（含左右 padding），在可用空间不足时收缩；桌面水平 padding 为 32px，手机为 16px，340px 及以下为 13px，并处理相关安全区。

### 网站图标

`index.html` 统一声明网站图标。`public/item-radar.svg` 与页面品牌图标保持一致：使用 Lucide `Boxes` 图案、1.8 线宽、浅米色背景（`#F5EBDD`）和棕色描边（`#7F5622`），图案与圆角比例对应页面的 40px 图标底框和 24px glyph。同一设计导出的 `public/favicon.png`（192×192）、`public/favicon.ico`（包含 16×16、32×32、48×48）和 `public/apple-touch-icon.png`（180×180）由 Vite 原样复制到构建根目录，通过固定的 `/favicon.png`、`/favicon.ico` 和 `/apple-touch-icon.png` 路径访问。图标引用附带版本参数以刷新浏览器缓存；更换品牌图案或配色时应同步更新 SVG、重新导出这些文件并修改版本参数。

这些资源用于提高浏览器与图标抓取的格式兼容性，不保证更新 Vercel 控制台的 Project Avatar；控制台头像可能还受平台设置或缓存影响。

## 微信小程序

`wechat/` 是不依赖 React、Vite、跨端框架、WebView、后端或网络请求的原生 TypeScript 小程序。业务数据通过独立 storage adapter 保存在当前设备，使用 `schemaVersion: 4` 的 `AppData` 契约。Web 和微信都会在首次读取时把 `item-radar:data:v3` 无损迁移到 `item-radar:data:v4`，为每个旧 Item 补充 `currency: "日元"`；该历史迁移规则不会跟随新建默认值变化。

1. 首次使用时，在仓库根目录执行以下 PowerShell 命令。已有本机配置会保留。

   ```powershell
   if (-not (Test-Path wechat/project.config.json)) {
     Copy-Item wechat/project.config.example.json wechat/project.config.json
   }
   ```

2. 仅在本机 `wechat/project.config.json` 将 `YOUR_WECHAT_APPID` 替换成自己的 AppID。不要在模板、客户端或提交中填写 AppSecret 或上传密钥。
3. 在微信开发者工具中导入 `wechat/`，使用 TypeScript 编译。新设备首次打开应显示空首页。

两份本机配置均由 Git 忽略。旧克隆首次更新前请在仓库外备份两份配置，更新后按需恢复。配置分离不会清除旧提交。暂存后运行 `npm run check:wechat` 检查 Git 索引。若本仓未配置其他钩子，可用 `git config --local core.hooksPath .githooks` 启用提交前检查。详见[微信端说明](wechat/README.md)。

仓库不包含自动上传或发布配置；Web 与微信都支持本地生成和导入 `B1I` 文本备份码，但不实现自动同步、云同步或登录。Web 使用 Recharts、微信使用原生 Canvas 2D 显示同一趋势数据；两端生命周期图标使用相同 Lucide 视觉源。

每个 Item 都有一个自由文本 `currency`，新建时默认值为“人民币”。没有金额的物品可以暂不设置货币；一旦填写购买价格或任一 Event 的 `cost`，货币就必须填写。购买价格和所有关联 Event 的 `cost` 都使用 Item 的货币显示，Event 不重复保存货币。产品不联网获取汇率，也不进行货币换算或跨 Item 金额汇总。

`lifecycleType` 是当前用户真正使用的物品类型，也是名称、图标和领域行为的唯一来源。`category` 已 deprecated，仅作为 schema v4 legacy compatibility field 保留；界面不展示或编辑它，业务逻辑不依赖它，新建 Item 只写入统一兼容占位值。已有 Item 的 category 原值不会被迁移或改写。

## 数据存储、隐私与跨端备份

Web 与微信都可在“设置”页面导出或导入 `B1I.<payload>` 文本备份码，遵循 Backup Format V1：标准 JSON 封装 → UTF-8 → Gzip → 无填充 Base64URL。封装包含 `format: "AULOS_BACKUP"`、`version: 1`、`app: "item-radar"`、`schemaVersion: 4`、UTC `exportedAt` 和完整 `data`。协议、封装和业务 Schema 分别校验；不再接受 IR1、裸 JSON 或旧版备份 Schema。

Web 优先使用原生 `CompressionStream` / `DecompressionStream`，不支持时使用 pako 后备实现。微信使用仓库内置的 pako 3.0.2，不需要 npm 构建或网络请求；源文件及许可位于 `wechat/miniprogram/vendor/`，升级依赖时须同步更新内置源码。跨端测试验证数据一致，不要求压缩字节或导出时间相同。

备份码上限为 7,000,000 字符，解压 JSON 上限为 5 MiB，解压过程中执行限制。导入前校验 Gzip CRC32、原始长度、封装和业务数据，并显示物品、记录、模板数量供确认。验证失败不写入；保存失败报告错误，成功持久化后才提示恢复完成。单个存储 Key 保存完整存档，避免分步写入。

Web 与微信在确认清空后会写入空白 v4 存档、重置内置模板、删除本端 v3 旧存档，并清除设置页的备份码和导入预览。若写入失败，原存档保留。旧存档清除失败时会提示重试。系统剪贴板和自行保存的备份不受影响。

Web 还支持下载和导入相同封装的 `.json.gz` 二进制备份文件，以及读取保存为文本文件的 B1I 代码。微信保持复制粘贴备份码入口。备份未经加密，可能包含个人信息，请妥善保管，不要公开分享。本机存储 v3 → v4 的既有升级逻辑不属于备份兼容入口，保持原有行为。

## 技术架构

- `src/pages/`：首页、物品、添加、历史、详情和设置页面；内部仍保留 `RadarPage` 开发命名。
- `src/components/`：布局、表单、图表、对话框和通用交互组件。
- `src/models/`：四类生命周期与数据结构。
- `src/hooks/`：应用数据 Provider 和业务操作。
- `src/services/`：版本化本地存储与导入导出。
- `src/utils/`：日期、状态、历史重建和趋势等纯计算。
- `wechat/miniprogram/`：原生微信页面、组件、独立领域逻辑和 Storage adapter。

架构边界与 Time Radar 保持一致，但物品生命周期模型和状态计算保持独立。

## Radar 系列规范

Item Radar 是 Radar 系列的主要参考实现。系列文档 `common-spec/radar-series/RADAR_SERIES.md` 定义视觉语言、导航和交互。项目内的跨端契约与验收清单见上文「构建与验证」。开发和运行均可使用本仓库内的代码与文档。

Web 与微信均采用 Backup Format V1（`common-spec/backup/BACKUP_FORMAT_V1.md`），备份码含家庭物品记录，未经加密，请勿公开分享。

## 许可证

项目自有代码和文档使用 [MIT](LICENSE)。Lucide、Feather 图标、pako 及其他第三方组件使用各自的许可证，详见[第三方声明](THIRD_PARTY_NOTICES.md)。
