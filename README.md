# Item Radar

一个移动端优先的本地物品生命周期管理 Web App。它只追踪购买后仍会随时间、使用、维护、消耗或期限变化的物品，并把当前需要执行的行动放在首页。

## 本地运行

```bash
npm install
npm run dev
```

生产构建：

```bash
npm run build
npm run preview
```

构建产物位于 `dist/`，可直接部署到 Vercel。应用没有后端，数据保存在当前浏览器的 `localStorage` 中。

## 数据备份

在“设置”页面可以把全部数据导出为 JSON，也可以从 Item Radar 导出的 JSON 文件恢复。导入和清空操作都会先要求确认。
