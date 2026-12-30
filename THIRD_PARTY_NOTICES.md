# 家物拾记第三方声明

[MIT 许可证](LICENSE)适用于项目作者有权许可的原创代码和文档。第三方软件、图标及其衍生文件保留各自的许可与署名。微信及其他产品名称和商标归各自权利人所有。

- [Lucide](https://lucide.dev/) 和 Feather 图标适用对应的 ISC、MIT 条款。包括 Web 组件、基于 Boxes 调色和导出的 SVG、ICO、PNG，以及微信端操作和生命周期图标。见[随附完整声明](wechat/miniprogram/vendor/lucide.LICENSE)。
- [pako](https://github.com/nodeca/pako) 3.0.2 用于 B1I 压缩。微信端的 `vendor/pako.ts` 是为小程序适配的内置版本，并非原始源码发行版。除 zlib 部分外采用 [MIT](wechat/miniprogram/vendor/pako.LICENSE)，其中 zlib 部分使用 [Zlib](wechat/miniprogram/vendor/pako.ZLIB)。更新内置版本时同步核对这两份声明。
- Web 构建会生成 `dist/third-party-licenses.md`，列出打包依赖的许可信息，包括 React、React DOM、Recharts 等。另附 [zlib 声明](public/pako-zlib.txt)和 [Victory 37.3.6 许可](public/victory-LICENSE.txt)，后者来自[对应版本的上游项目](https://github.com/FormidableLabs/victory/blob/v37.3.6/LICENSE.txt)，相关 D3 的 ISC 声明见构建清单。分发时保留对应许可文件。微信端应随分发内容保留上述 vendor 声明，发布前核对开发者工具实际打包结果。
