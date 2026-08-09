# Item Radar

一个移动端优先的本地物品生命周期管理 Web App。它只追踪购买后仍会随时间、使用、维护、消耗或期限变化的物品，并把当前需要执行的行动放在首页。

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
```

项目使用 Node.js 24.x 和 npm 11.x。`npm run build` 会先执行与 `npm run typecheck` 相同的 TypeScript 严格检查；构建产物位于 `dist/`，可直接部署到 Vercel。应用没有后端，数据保存在当前浏览器的 `localStorage` 中。

## 数据备份

在“设置”页面可以把全部数据导出为 JSON，也可以从 Item Radar 导出的 JSON 文件恢复。导入和清空操作都会先要求确认。

## 架构

- `src/pages/`：雷达、物品、添加、历史、详情和设置页面。
- `src/components/`：布局、表单、图表、对话框和通用交互组件。
- `src/models/`：四类生命周期与数据结构。
- `src/hooks/`：应用数据 Provider 和业务操作。
- `src/services/`：版本化本地存储与导入导出。
- `src/utils/`：日期、状态、历史重建和趋势等纯计算。

架构边界与 Time Radar 保持一致，但物品生命周期模型和状态计算保持独立。

## Radar 系列规范

Item Radar 是 Radar 系列的主要参考实现。系列视觉语言、导航预期、交互 primitive、领域边界和新项目检查清单见 [`RADAR_SERIES.md`](./RADAR_SERIES.md)。该规范描述跨项目契约，不要求共享代码或合并领域模型。
