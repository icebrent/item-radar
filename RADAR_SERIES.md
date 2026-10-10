# Radar Series Specification

本文件定义 Radar 系列应用的公共视觉语言、导航预期、交互 primitive 和反馈规则。它面向未来 Radar App 的设计、实现与 Codex 执行，不要求现有项目共享代码，也不覆盖任何产品领域模型。

## 1. 规范语义与参考层级

本文使用以下规范词：

- **MUST**：系列身份、基础体验或用户预期所必需。偏离即视为不符合系列规范。
- **SHOULD**：默认应遵守；只有明确的领域或可用性理由才能偏离，并应记录原因。
- **OPTIONAL**：系列认可的公共能力，但不是每个 App 都必须提供。
- **DOMAIN-SPECIFIC**：由具体产品领域决定，不得为统一而强制复制或合并。
- **CONTENT DIFFERENCE**：具体数据、glyph、label、CTA 是否存在及文案长度可以不同，但不授权改变同一种 primitive 的 Series Default presentation。

实现参考优先级：

1. `item-radar-app` 是 canonical implementation reference，主要用于视觉语言、页面结构和常规移动端交互。
2. `time-radar-app` 补充时间可视化、Quick Add、Bottom Sheet、复杂 pointer/selection 和 ICS 集成经验。
3. `garden-radar-app` 是新的 implementation evidence，可通过已经验证的领域实现反向升级系列规范，但不取代 Item Radar 的 canonical reference 地位。

Reference code 是证据，不是规范本身。实现中出现的颜色值、动画时长、页面数量或组件 API，只有在本文明确标记后才具有相应约束力。

### 1.1 Series Default 与偏离记录

Radar Series 对同一种公共 primitive 使用 **Series Default**：**Same primitive, same default presentation.** 同一种 primitive 默认使用完全相同的 typography、icon frame、weight、line-height、padding、spacing 与 active presentation；内容长度、换行、safe area 和用户字体缩放可以自然改变最终 rendered size，但不同 App 不应因为实现习惯自行选择另一套 presentation。

- **SHOULD**：公共 Shell、Page geometry、Brand、Radar Page Header family（Summary Header 与 Functional Hero）、Attention Count、EmptyState、Primary Navigation、Section Heading 与 Series Button 使用本文定义的 Series Default。
- **SHOULD**：只有真实的内容约束、accessibility、safe-area 或 domain-specific behavior 才能偏离默认值，并且必须记录具体 token、默认值、实际值、原因与影响范围。
- **MUST**：用户字体缩放、浏览器 text scaling、safe area 与其他可访问性需求优先于固定视觉尺寸；不得为了维持默认像素值破坏内容可读性或可操作性。
- **MUST**：不得把“更好看”、实现方便或某个参考 App 当前恰好如此作为偏离理由。

偏离记录使用以下最小格式：

```text
Deviation:
- Token:
- Default:
- Actual:
- Reason:
- Scope:
```

Series Default 的目的不是像素洁癖，也不要求共享实现；它用于避免同一种 Radar Series primitive 在不同 App 中表现成不同缩放倍率。各项目仍然独立维护，不要求 monorepo、共享 `@radar/ui` package 或 starter project。

Pixel/token parity 是必要条件，但不是完整的 Series visual conformance。最终 **MUST** 在真实浏览器中检查页面级 hierarchy 与 composition：忽略产品名称与 accent hue 后，不同 Radar App 的 shared page-level visual grammar 仍应明显属于同一系列。该判断不要求不同领域内容、controls 或 visualization 长得相同。

**Semantic parity** 同样是 Series conformance 的组成部分。即使两个元素具有相同的 `font-size`、`font-weight` 与 spacing，如果它们在不同 App 中承担不同的 hierarchy responsibility，也可能不符合共同的 Page Header grammar。例如，一个 `28px` H1 表达“现在值得关注”这一页面任务，而另一个 historical `28px` H1 只是再次表达“时间雷达”这一产品名称，二者 presentation 接近，但 semantic hierarchy 尚未对齐。该例用于说明 identity 与 task 的职责差异，不把任何 Time-specific historical copy 固化为永久规则。

## 2. Series identity

### 2.1 核心体验

- **MUST**：Radar Series 的产品身份是从持续变化的数据、对象或时间状态中，突出当前值得关注的状态、变化与可执行行动。
- **MUST**：应用以“需要关注的对象或变化”为首页核心，而不是把原始数据表作为首页。
- **MUST**：这一产品身份不规定首页必须使用相同的卡片列表。时间轴、图形或其他领域可视化可以成为首页主体，只要它们服务于“当前值得关注什么”的核心目的。
- **MUST**：信息层级应稳定表现为“系列/页面身份 → 当前重点 → 对象或事件 → 次要解释 → 可执行动作”。
- **MUST**：移动端优先，触控操作、窄屏阅读和底部安全区不能作为桌面布局的附带适配。
- **MUST**：同一 primitive 在不同 Radar App 中应具有相同的基础行为和用户预期，即使内部代码不共享。
- **SHOULD**：界面保持安静、紧凑、数据优先；强调色用于导航、主动作和状态线索，不用于大面积装饰。
- **SHOULD**：桌面端延续移动端信息架构，可增加宽度、列数或侧边导航，但不应变成另一套产品。

### 2.2 Canonical Radar product identity

- **SHOULD + Series Default**：Radar 产品名称作为可见 product identity 时使用 canonical Title Case：`Item Radar`、`Time Radar`、`Garden Radar`。默认不使用 `ITEM RADAR`、`TIME RADAR`、`GARDEN RADAR` 等全大写 display name。
- **SHOULD**：该规则适用于 Desktop Brand primary product name、Radar Page Header identity / eyebrow 中的完整产品名称、About / Settings 中的正式产品名，以及 metadata 中的自然语言产品名称。Metadata 或 technical identifier 存在真实平台约束时，可以按平台要求处理。
- **MUST**：canonical display name 的 casing 与 typography token 分离。对应 primitive 的 `letter-spacing`、`font-size` 与 `font-weight` 继续由其 Series Default 决定，但不得通过 `text-transform: uppercase` 或等价处理把 canonical display name 改写为全大写。例如 Page Header identity 可以继续使用 `11px / 700 / .15em`，同时显示 `Time Radar` 而不是 `TIME RADAR`。
- **CONTENT DIFFERENCE**：不同 App 使用各自的 canonical product name，导航 Brand 之外的本地 secondary identity 可以不同；这不授权改变共同的 Title Case casing contract 或导航 Brand 的两行布局。

### 2.3 Web App identity

- **SHOULD**：每个 Radar Web App 提供与自身产品身份一致的 favicon 或 app icon；图形应在浏览器标签页等小尺寸场景中仍清楚可辨。
- **SHOULD**：HTML `<title>`、description 和 `theme-color` 与产品名称、用途和主要视觉身份一致；其中自然语言产品名称遵守第 2.2 节的 canonical casing。
- **OPTIONAL**：根据安装、离线使用或产品分发需求提供 Web App Manifest、service worker、离线缓存、安装提示和更新机制。

完整 PWA 能力不是 Radar Series 的准入条件。Garden Radar 的 manifest 与 PWA 实现是产品能力证据，不自动成为其他 Radar App 的 **MUST**。

## 3. Visual System

### 3.1 Typography

- **MUST**：使用清晰的系统无衬线字体栈，并提供中文系统字体回退。
- **MUST**：正文、标签、辅助文字和标题必须通过字号、字重与颜色共同建立层级，不能只靠颜色区分。
- **MUST**：表单控件在移动端的有效字号不得低于 `16px`，避免浏览器自动缩放并保证可读性。
- **SHOULD**：页面主标题使用清楚的一级标题尺度、紧凑行高和轻微负字距；Summary Header 与 Functional Hero 的标题使用第 3.8 节定义的同一 page-title Series Default。尚未定义独立 primitive token 的领域标题，当前参考约为 `27–30px`；卡片标题约 `14–18px`；正文约 `13–14px`；辅助信息约 `10–12px`。
- **SHOULD**：英文 eyebrow 作为系列/章节标签，而不是主要内容；Radar Page Header family 的 eyebrow 使用第 3.8 节定义的精确 Series Default。

Item Radar 当前已采用下方 canonical font stack。其他 App 的 fallback 顺序仍需在各自 Conformance Pass 中核对；字体栈差异可能使相同 typography token 产生不同实测结果。

- **SHOULD + Series Default**：Web Radar 使用以下 canonical font stack：

```css
font-family: Inter, "Noto Sans SC", -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", Arial, sans-serif;
```

该顺序优先使用系列首选字体，在首选字体不可用时继续使用当前平台的系统 UI 与中文字体，不要求下载缺失字体，也不覆盖用户字体缩放或浏览器可访问性设置。非 Web 运行环境应采用语义等价的平台无衬线栈；真实平台约束需要不同栈时按第 1.1 节记录 deviation。

### 3.2 Color roles

- **MUST**：每个 App 定义以下语义角色：`background`、`surface`、`text-primary`、`text-muted`、`border`、`accent`、`accent-strong`、`accent-soft`、`danger`、`danger-soft`、`warning`、`info`、`success`。
- **MUST**：危险、错误、警告和成功状态不得仅依赖色相；需要同时提供文字、图标、边框或形状线索。
- **MUST**：危险操作始终使用 danger role，不得复用普通 accent 造成语义混淆。
- **SHOULD**：单个 App 使用一个主要 accent family，并保持导航、主按钮、focus ring 和关键状态的角色一致。
- **SHOULD**：页面背景采用低对比中性色，主要内容放在浅色 surface 上；边框比阴影承担更多结构分隔职责。
- **OPTIONAL**：不同 Radar App 可以拥有不同 accent family。Item、Time、Garden 各自的产品 accent 都可以不同，不要求统一为相同 hue 或 hex。

当前 reference intent：背景接近浅灰绿、surface 接近白色、正文接近深墨色、muted 为中灰。具体 hex 仅用于实现对照。

### 3.3 Spacing and layout

- **MUST**：页面内容与屏幕边缘保留稳定 padding，且任何主内容都不得被固定导航、Toast 或安全区遮挡。
- **MUST**：应用必须处理 `safe-area-inset-top/right/bottom/left` 中与其固定 UI 有关的方向。
- **MUST**：窄屏不得出现非领域所需的横向页面滚动。时间轴等领域画布如需横向表达，应在局部容器内明确处理。
- **SHOULD**：基础 spacing 使用约 `4px` 的倍数关系，常用间距落在 `8 / 12 / 16 / 20 / 24 / 32px`。
- **SHOULD**：移动端页面水平 padding 使用 `16px` Series Default；仅在约 `340px` 以下的明确极窄屏条件中使用 `13px` responsive fallback。
- **SHOULD**：常规内容使用 `960px` Series Default max-width 并居中；长表单可按领域内容收窄到约 `700px`，详情内容可收窄到约 `800px`。
- **SHOULD**：桌面端可以把列表扩为两列，但阅读顺序和操作优先级必须与移动端一致。

通用 spacing scale 用于组织未单独定义的间距，不授权同一公共 primitive 在不同 App 中从中任选不同默认尺寸。Shell、Page 与 Radar Page Header family 的具体 Series Default 见第 3.8 节。

### 3.4 Surface, border, radius and shadow

- **MUST**：同层级 surface 应使用一致的背景、边框和圆角语言。
- **SHOULD**：常规卡片以浅色 surface、细边框和低强度阴影为默认；只有浮层、Toast、按第 1.1 节记录 deviation 的强调 hero 或悬浮菜单使用更明显阴影。
- **SHOULD**：控件 radius 约 `9–12px`，卡片约 `14–18px`，Dialog/Sheet 可约 `17–24px`。
- **SHOULD**：胶囊形状只用于 badge、segmented control、状态点或明确的圆形主动作，不应成为所有控件的默认形状。
- **SHOULD**：仅承担布局职责的 wrapper 默认保持 transparent。当 section 内的对象、EmptyState 或 visualization 已拥有明确 surface hierarchy 时，不应自动为外层再增加可见 card surface；只有真实的功能层级、scroll/clipping、coordinate system、selection context 或明确分组需求，才构成增加 outer surface 的合理理由。
- **OPTIONAL**：状态卡可以用左边框、soft background 或 badge 表达严重度；具体形式由信息密度决定。

### 3.5 Icons

- **MUST**：图标必须来自一致的线性图标语言；同层级图标保持相近 stroke 和尺寸。
- **MUST**：只有图标而没有可见文字的按钮必须有可访问名称。
- **SHOULD**：常规导航图标使用 `22px` Series Default，突出添加动作使用 `26px` Series Default；内联操作因控件职责不同，当前参考约 `14–18px`。
- **SHOULD**：图标辅助识别，不替代危险操作、状态或复杂概念的文字说明。
- **OPTIONAL**：对象类别可以使用带 soft accent surface 的图标容器。

### 3.6 Responsive behavior

- **MUST**：以 `320px` 为最小布局宽度进行容错，并在常见窄屏验证无横向溢出。
- **MUST**：移动端固定 Bottom Navigation；桌面端不得让同一导航遮挡内容。
- **SHOULD**：在 `700px` Series Default breakpoint 转换为左侧 rail，并使用对应 desktop page geometry；明确领域布局需要其他断点时按第 1.1 节记录 deviation。
- **SHOULD**：多列表单在窄屏堆叠，但紧密关联且仍可读的短字段可以保持双列。
- **OPTIONAL**：更宽桌面可使用领域特有的多栏或时间轴布局。

### 3.7 Radar Page Header Family

Radar 首页允许根据 Header 是否承载领域交互，在 Summary Header 与 Functional Hero 中选择。两者功能可以不同，但首先都属于 Radar Page Header family：**Different function, same Series visual grammar.** 这不要求相同 DOM、内容、controls 或领域行为。

#### Shared Page Header principles

- **SHOULD + Series Default**：两种 Header 默认共享 light / neutral surface、`1px` subtle border、`17px` Series large-header radius、low-strength shadow、page-title typography、desktop/mobile padding rhythm，以及到下一正常内容块的 spacing。
- **MUST**：Page title 是 Header 内最高视觉层级。用户第一眼应先识别页面任务，再识别 controls；title 不得降到普通 card title 或 toolbar label 的尺度。
- **SHOULD**：Page Header 的基础语义层级依次为：1. Product identity；2. Page task title；3. Short explanation；4. Contextual status / controls；5. Optional supporting details。Summary Header 与 Functional Hero 都遵守这一 hierarchy；不是所有层都必须存在。
- **MUST**：Product identity 回答“这是哪个 Radar 产品？”，Home Page H1 回答“这个页面现在让用户看什么 / 做什么？”。如果 identity 与 title 同时存在，二者不得承担重复语义；不得仅用产品名称或其翻译再次充当 page task title。
- **SHOULD**：视觉层级保持 `page task title > product identity / supporting copy / controls`；identity / eyebrow 必须次于 title，segmented controls、legend toggle、range controls 与其他交互必须从属于 page task。
- **SHOULD + Series Default**：当前标准中文 Radar Home 的 task title 使用“现在值得关注”。如果某个领域首页承担明显不同且更具体的任务，可以作为 **CONTENT DIFFERENCE** 使用更准确的 task title；但不能仅仅重复产品名来替代 page task title。Product identity and page task are two different hierarchy levels.
- **SHOULD**：各 App 的 accent 主要用于 eyebrow、active control state、icons、links、focus、相关状态线索和克制的品牌细节。允许 extremely soft accent tint、subtle accent gradient 或 accent-soft inset，只要整体仍被读作 light surface family。
- **SHOULD**：两种 Header 使用相同的 page-level outer spacing 与 composition rhythm；内容长度、controls reflow、safe area 和用户字体缩放可以自然改变高度，不规定固定 Header height，也不要求相同 DOM。

#### Summary Header

- **SHOULD**：当 Header 主要承担页面身份、当前重点、状态数量和简短解释，且不承载复杂交互时，优先使用 Summary Header。
- **SHOULD**：使用 Shared Page Header principles 与第 3.8 节定义的 light surface、`1px` border、`17px` radius 与低强度阴影；accent 主要用于 eyebrow、状态线索或克制的品牌提示，不使用高饱和大面积 accent。
- **SHOULD**：保持“产品 identity → 页面任务标题 → 简短解释 → contextual status”的清晰语义层级；Attention Count 属于 contextual status。Identity 文案由产品决定，task title 遵守 Shared Page Header principles，内容是否存在和自然换行属于内容差异，typography 与 spacing 使用第 3.8 节的 Series Default；该语义顺序不要求固定 DOM placement。
- **SHOULD**：默认视觉权重保持 `title > attention count > description`。普通 Summary Header 使用 inline Attention Count；boxed status presentation 只用于真实的特殊领域约束，并按第 1.1 节记录 deviation。
- **SHOULD**：Summary Header 使用第 3.8 节定义的 typography、padding、internal spacing 与 block gap Series Default。
- **OPTIONAL**：Garden Radar、Item Radar 及其他以状态摘要进入内容的普通 Radar 首页可以采用这一类型。

#### Functional Hero

- **SHOULD**：当 Header 本身承载重要领域控制、模式切换、图例或与主可视化紧密结合的交互时，可以使用 Functional Hero。
- **SHOULD + Series Default**：Functional Hero 默认继承 Shared Page Header principles，并直接复用第 3.8 节的 Summary Header title、eyebrow、description、padding、surface、radius、shadow 与 block-gap defaults。Functional controls 的存在不是把页面标题缩成 card-title scale 的理由。
- **MUST**：Functional Hero 首先是 Page Header，不是 toolbar。Page title 必须明显高于 controls；eyebrow、segmented controls、legend toggle、range controls 和其他 functional content 不得压过 page identity。
- **MUST**：Functional Hero 含有 controls 不会改变 identity 与 task title 的职责分离，也不能把 product name 当作 H1。以当前中文 Time Radar Home 为例，正确语义结构是 `Time Radar` → `现在值得关注` → `查看近期事件的等待、持续和时间位置。`，右侧可以继续放置日/周与图例 controls；`Time Radar` → `时间雷达` 只是重复产品名称，不是合格的 page task hierarchy。
- **SHOULD**：Desktop 默认把 identity、title 与 short explanation 置于主要区域，把高频 controls 置于右上、右侧或自然的次级 controls area。Controls 不得挤压 title 到失去 page-level scale；真实布局可根据内容使用下方 controls row，不要求固定 DOM。
- **MUST**：窄屏无法合理并排时，优先把 controls reflow 到下一行或独立 controls row，并合理缩短 horizontal gaps；不得为维持 desktop single-row 而把 page title 缩到 card-title scale、压缩触控目标或隐藏必要 label。
- **OPTIONAL**：Functional Hero 可以提供始终可见的简短 description，只回答“这个页面是做什么的？”。
- **OPTIONAL**：Functional Hero 可以提供 expandable supporting details，用于 visualization semantics、legend、scale、mode、domain rules 或 advanced help；这类较长内容不应挤入始终可见的 identity block。
- **DOMAIN-SPECIFIC**：模式、图例、时间范围、map/chart/source/scenario selector 或其他领域 controls 的具体内容、状态逻辑和行为。Attention Count 与 count unit 不是 Functional Hero 的 required slot；Home task title 则继续遵守 Shared Page Header principles 中“现在值得关注”的 **SHOULD + Series Default** 及其真实任务例外。
- **OPTIONAL**：Functional Hero 可以采用 stronger accent treatment，但它是对 light-surface Series Default 的 exceptional presentation，而不是 Functional Hero 默认外观。使用时必须按第 1.1 节记录 deviation，并具有真实领域或状态理由；产品 accent 恰好是蓝色、绿色或其他颜色，以及普通 branding 本身，都不是大面积高饱和 Hero 的充分理由。即使存在该 deviation，仍必须保持 Radar Series page-title typography、spacing、hierarchy、对比度和可访问交互。

默认 responsive composition 可表达为：

```text
Desktop:
Identity / Page title / Short explanation        Functional controls

Narrow viewport:
Eyebrow
Page title
Short explanation

[controls]
```

Time Radar 可以把日/周模式放在 controls area，并保留 timeline explanation；这只是 implementation example，不把日/周、timeline、wait/duration 或 legend 规定为所有 Functional Hero 的公共内容。

#### Supporting Details / Expandable Explanation

- **SHOULD**：展开内容继续属于同一个 Header。Collapsed 与 expanded 状态都必须保持 `Page Header` 组件身份，不能让用户感觉打开了另一张 dashboard card。
- **SHOULD**：Supporting details 可以使用 divider、neutral-soft / accent-soft 轻背景和 restrained inset spacing；内部 radius 小于或等于 outer Hero，不重复完整 page-level card 的 shadow / border hierarchy。
- **SHOULD**：Supporting details typography 明显低于 page title，并继续服从 identity-first hierarchy。
- **MUST**：展开 controls 遵守第 4.2 节的 `aria-expanded` / `aria-controls` 与 reduced-motion contract。

Item Radar 与 Garden Radar 当前属于 Summary Header implementation evidence。Time Radar 的日/周模式、legend 与 timeline explanation 证明 Functional Hero 这种功能类型有存在必要，不要求为了表面统一改为 Summary Header；但 Time Radar historical blue full-surface Hero 不是 canonical visual evidence，不能把 saturated blue Hero 升格为 Series Default。两种 Header 的领域 controls、状态行为和 DOM 可以不同，其 shared page-level visual grammar 由本节与第 3.8 节统一。

### 3.8 Shared Primitive Series Defaults

以下值是 Radar Series 公共 primitive 的默认 presentation，不是可由每个 App 自由选择上下边界的 reference range。实现不要求真的声明同名 CSS custom properties，但对应 primitive **SHOULD** 使用相同默认值。只有内容约束、accessibility、safe-area 或 domain-specific behavior 等第 1.1 节允许的真实理由才能偏离，并应留下 deviation record；视觉偏好和实现方便不是偏离理由。

| Conceptual token | Series Default | Scope and behavior |
| --- | ---: | --- |
| `--radar-desktop-breakpoint` | `700px` | 从移动 Bottom Navigation 转换为 desktop rail 的默认断点 |
| `--radar-rail-width` | `92px` | Desktop rail 宽度 |
| `--radar-brand-height` | `92px` | Desktop Brand block 基础高度；不规定内部 DOM |
| `--radar-brand-glyph-size` | `24px` | Brand 主 glyph 尺寸 |
| `--radar-brand-icon-frame-size` | `40px` | Brand icon frame 的 width 与 height |
| `--radar-brand-icon-frame-radius` | `12px` | Brand icon frame radius |
| `--radar-brand-icon-frame-border` | `none` | Brand icon frame 默认不增加额外 border；需要增强特殊背景对比时记录 deviation |
| `--radar-brand-internal-gap` | `7px` | Brand icon/identity 内容之间的默认垂直距离 |
| `--radar-brand-nav-gap` | `14px` | Brand 与第一项 primary navigation 之间的距离 |
| `--radar-brand-product-name-size` | `13px` | Brand product name 字号 |
| `--radar-brand-product-name-weight` | `700` | Brand primary product identity 字重 |
| `--radar-brand-product-name-line-height` | `1.2` | Brand primary product identity 行高 |
| `--radar-brand-product-name-letter-spacing` | `.03em` | 英文 Radar primary product identity 字距 |
| `--radar-brand-divider` | `none` | Desktop Brand block 默认不增加 bottom border、divider 或 separator line |
| `--radar-nav-item-height` | `64px` | Desktop primary navigation item 基础高度 |
| `--radar-nav-glyph-size` | `22px` | 常规 primary navigation glyph 尺寸 |
| `--radar-nav-label-size` | `11px` | Primary navigation 可见标签字号 |
| `--radar-nav-icon-label-gap` | `3px` | Primary navigation icon 到 label 的距离 |
| `--radar-content-max-width` | `960px` | 常规主内容 max-width，不是固定 width |
| `--radar-page-top-desktop` | `40px` | Desktop page top padding |
| `--radar-page-x-desktop` | `32px` | Desktop page horizontal padding |
| `--radar-page-top-mobile` | `18px` | Mobile page top padding；实际值需至少覆盖相关 top safe area |
| `--radar-page-x-mobile` | `16px` | Mobile page horizontal padding |
| `--radar-page-x-compact` | `13px` | 约 `340px` 以下的极窄屏 horizontal fallback，不是 App 级替代默认值 |
| `--radar-summary-title-desktop` | `28px` | Summary Header desktop h1；Functional Hero 默认直接复用，不另建近似 title token |
| `--radar-summary-title-mobile` | `26px` | Summary Header mobile h1；Functional Hero 默认直接复用；不限制用户字体缩放 |
| `--radar-summary-description` | `14px` | Page Header short explanation，语义上属于 body text 而非 auxiliary text |
| `--radar-summary-eyebrow` | `11px` | Page Header eyebrow 字号 |
| `--radar-summary-count` | `22px` | Desktop/mobile 共用的 attention count 字号；分别约为 h1 的 `0.79` 与 `0.85`，保持接近 `0.82` 的统一目标 |
| `--radar-summary-count-unit` | `10px` | Attention Count unit 字号 |
| `--radar-summary-count-gap` | `4px` | Attention Count number 到 unit 的距离 |
| `--radar-summary-padding-desktop` | `20px` | Summary Header desktop padding；Functional Hero 默认直接复用，可由 controls 自然增加高度 |
| `--radar-summary-padding-mobile` | `18px` | Summary Header mobile padding；Functional Hero 默认直接复用，可由 controls reflow 自然增加高度 |
| `--radar-summary-identity-title-gap` | `7px` | Page Header eyebrow/identity 到 h1 的默认距离 |
| `--radar-summary-title-description-gap` | `7px` | Page Header h1 到 short description 的默认距离 |
| `--radar-block-gap` | `16px` | Summary Header 或 Functional Hero 到其后第一个正常内容块的默认间距，不区分 Weather、section、visualization 或 EmptyState |
| `--radar-empty-padding` | `32px 20px` | EmptyState block padding |
| `--radar-empty-icon-frame-size` | `48px` | EmptyState icon frame 的 width 与 height |
| `--radar-empty-icon-frame-radius` | `14px` | EmptyState icon frame radius |
| `--radar-empty-title-size` | `17px` | EmptyState title 字号 |
| `--radar-section-title-size` | `17px` | Section Heading h2 字号 |
| `--radar-section-heading-min-height` | `30px` | Section Heading row 的基础 min-height |
| `--radar-section-heading-internal-gap` | `12px` | Section Heading row 内标题、badge 等内容之间的 horizontal gap |
| `--radar-section-content-gap` | `10px` | Section Heading 到所属内容的距离 |
| `--radar-button-min-height` | `42px` | 常规 Series Button min-height |
| `--radar-button-padding-x` | `15px` | Series Button horizontal padding |
| `--radar-button-radius` | `11px` | Series Button radius |
| `--radar-button-gap` | `7px` | Series Button icon/text gap |
| `--radar-button-icon-size` | `17px` | Series Button 常规 icon 尺寸 |

#### Desktop Brand

- **SHOULD + Series Default**：Brand block height 为 `92px`；glyph 为 `24px`；icon frame 为 `40×40px`、radius `12px`，使用当前 App 的 `accent-soft`，glyph 使用对应 `accent` 或 `accent-strong` role，默认 `border: none`。soft accent surface 已经建立 Brand frame 层级；只有特殊 shell 背景导致对比不足时才能增加 border，并按第 1.1 节记录 deviation。
- **SHOULD + Series Default**：Brand internal vertical gap 为 `7px`；Brand 到 primary navigation 为 `14px`。
- **SHOULD + Series Default**：英文 Radar primary product identity 为 `13px / 700 / 1.2`，letter-spacing 为 `.03em`，使用 `text-primary` role。Product name 内容可以不同，但 display name 使用第 2.2 节的 canonical Title Case，不得通过 `text-transform: uppercase` 改写；不同 Radar 也不得自行选择 normal 或其他 typography presentation。真实约束需要不同 typography 时按第 1.1 节记录 deviation。
- **SHOULD + Series Default**：Desktop navigation Brand 的英文产品名固定分为上下两行，第一行是产品前缀（如 `Time` / `Item` / `Garden`），第二行是 `Radar`；两行居中，沿用相同的 primary product-name typography 和 canonical Title Case，不依赖容器宽度自动换行。导航 Brand 不显示中文译名、本地副标题或 tagline；完整可访问名称仍为 `Time Radar` 等。此规则仅适用于导航 Brand，首页 Header identity 和 metadata 保持完整产品名。
- **SHOULD + Series Default**：App 显示 Brand icon 时使用统一 soft accent frame；裸 glyph 不再是普通默认 presentation。
- **SHOULD + Series Default**：Desktop Brand block 不增加 bottom border、divider 或 separator line。Brand block、icon frame、typography 与 `14px` Brand-to-navigation gap 已构成默认层级；特殊 shell 背景确实需要额外分隔时按第 1.1 节记录 deviation。
- **CONTENT DIFFERENCE**：具体 glyph 和产品前缀由 App 身份决定；导航 Brand 的两行英文布局与不显示本地副标题遵守上述 shared presentation。

#### Radar Page Header Family and Attention Count

- **SHOULD + Series Default**：Summary Header 与 Functional Hero 的 Desktop title 均为 `28px`，Mobile title 均为 `26px`；title 使用 `700 / 1.12` 与 `-.035em` letter-spacing。Functional Hero 直接复用 summary title token，不创建仅相差 `1–2px` 的独立 token。
- **SHOULD + Series Default**：两者的 short description 均为 `14px / 400 / 1.55`；eyebrow 均为 `11px / 700` 与 `.15em` letter-spacing。
- **SHOULD + Series Default**：完整 Radar product identity 使用第 2.2 节的 canonical Title Case；current Chinese Home task title 默认使用“现在值得关注”。这两层遵守第 3.7 节的 semantic hierarchy，不因 typography token 相同或相近而合并职责。
- **SHOULD + Series Default**：两者的 Desktop padding 均为 `20px`，Mobile padding 均为 `18px`；eyebrow 到 title、title 到 short description 均为 `7px`；Header 到下一正常内容块均为 `16px`。Controls 和 supporting details 可以自然增加 Functional Hero 高度，不产生固定 Hero height。
- **SHOULD + Series Default**：两者的 outer surface 均使用 light surface、`1px` border、`17px` radius 与 low-strength shadow，不使用高饱和大面积 accent 作为默认 presentation。
- **SHOULD + Series Default**：Attention Count 使用 inline presentation，不添加独立 border、surface 或 container padding。number 为 `22px / 700 / 1` 与 `-.03em` letter-spacing；unit 为 `10px / 400`；number 到 unit 为 `4px`。
- **SHOULD**：视觉层级保持 `title > count > description`。特殊领域确需 boxed status presentation 时必须记录 deviation，而不是把 boxed count 视为普通 variation。
- **CONTENT DIFFERENCE / DOMAIN-SPECIFIC**：Attention Count 是 Summary Header 可以承担的内容职责，不是 Functional Hero 的 required slot。Functional Hero 可以在相应区域放置不同的领域 controls，同时继续保持 page title 为最高层级。

`22px` Attention Count 在 desktop 与 mobile 共用一个 token，避免 count 本身随断点产生另一套尺度，同时在两种 h1 下都维持次于 title、强于 description 的层级。

Series Default 不产生固定 Header 高度或统一 `min-height`。相同 typography、padding 与 internal spacing 下，文案长度、controls、supporting details 和换行可以自然形成不同高度。Mobile top padding 应表达为 `max(18px, env(safe-area-inset-top))` 或等价行为；safe area 扩大最终值不构成 deviation。

本轮不为 Functional Hero 新增独立 Series token。Title、eyebrow、description、outer padding、surface language、large-header radius 与 block gap 均复用现有 Summary Header defaults；controls gap 与 supporting-details gap 暂由真实内容布局在通用 spacing scale 内决定。只有多个 Radar App 形成稳定、重复的精确值后，才评估新增 token，避免制造无意义的近似重复。

#### EmptyState

- **SHOULD + Series Default**：使用 `1px` dashed border、`16px` radius 与 `32px 20px` padding；不设置统一固定 height 或 `min-height`，由内容自然撑开。
- **SHOULD + Series Default**：icon frame 为 `48×48px`、radius `14px`，使用 `accent-soft`；icon glyph 为 `24px`；icon 到 title 为 `14px`。
- **SHOULD + Series Default**：title 为 `17px / 700`；description 为 `13px / 1.6`，`max-width` 约 `440px`；title 到 description 为 `7px`，description 到 CTA 为 `16px`。
- **CONTENT DIFFERENCE**：description、CTA 是否存在及 CTA 文案由当前空状态决定。不得为了 CTA 数量或文案长度不同强制 EmptyState 等高。

#### Primary Navigation

- **SHOULD + Series Default**：保持本节表格及第 5 节既有 geometry；inactive label 为 `11px / 400`，active label 为 `11px / 700`，icon 到 label 为 `3px`。
- **SHOULD + Series Default**：Desktop active destination 使用 `accent-soft` surface、`12px` radius，以及 `accent-strong` text/icon。
- **SHOULD + Series Default**：Mobile active destination 不增加额外 surface，使用 `accent` color 与 active weight。
- **SHOULD + Series Default**：代表 Radar 产品首页、默认进入页面或“当前重点 / Radar overview”的 shared Home destination，其默认可见 label 使用“首页”。产品实现历史不是把同一 Home 语义命名为“雷达”的偏离理由。
- **CONTENT DIFFERENCE / DOMAIN-SPECIFIC**：目的地数量由领域信息架构决定；glyph 可以作为 content / domain difference 不同；非 Home destination 的 label 与 Add CTA 是否存在仍由产品任务决定。只有目的地确实不是 Home，而是独立领域 workspace 时，才能为其使用其他准确名称。

#### Section Heading

- **SHOULD + Series Default**：heading row 使用 `30px` min-height 与 `12px` internal horizontal gap；h2 为 `17px / 700`，letter-spacing 为 `-.015em`；heading 到所属 content 为 `10px`。这些值统一基础 geometry，不要求所有 Section Heading 使用完全相同的内容。
- **SHOULD + Series Default**：count badge 沿用统一 token：`25px` height、`25px` min-width、`0 7px` padding、`20px` radius、`12px` type、neutral-soft surface 与 muted text role。

#### Series Button

- **SHOULD + Series Default**：font-size 为 `14px`，font-weight 为 `700`，min-height 为 `42px`，horizontal padding 为 `15px`，radius 为 `11px`，icon/text gap 为 `7px`，常规 icon 为 `17px`。
- **MUST**：primary、secondary 与 danger 的既有语义保持不变；尺寸默认不改变 danger 语义或页面主要动作层级。

## 4. Motion System

### 4.1 General principles

- **MUST**：动画用于解释状态变化、层级关系和操作反馈，不得延迟主要任务。
- **MUST**：实现 `prefers-reduced-motion: reduce`；非必要 transition、animation 和 smooth scrolling 必须停用或改为即时。
- **MUST**：隐藏的浮层不得继续接收 pointer 或键盘交互。
- **SHOULD**：微交互快速克制。当前推荐范围：press/hover `100–160ms`，backdrop `160–200ms`，Sheet/Dialog 位移 `180–240ms`。
- **SHOULD**：使用标准 ease-out 进入、ease-in 或更短时长退出；同一 primitive 在系列中使用同一方向和大致节奏。
- **SHOULD**：普通一级页面切换不使用装饰性整页转场，除非未来有经过验证的系列方案。

具体 `120ms`、`180ms`、`220ms` 是当前 reference value，不是 **MUST**。

### 4.2 Press and expandable content

- **SHOULD**：可点击按钮提供轻微 press feedback；当前 reference 为约 `scale(.98)`。
- **SHOULD**：展开图标在约 `160–200ms` 内旋转，内容出现不得造成不可预测的页面跳跃。
- **MUST**：展开按钮使用 `aria-expanded`，并在存在独立内容容器时使用 `aria-controls`。
- **OPTIONAL**：复杂领域图形可以有 hover、selection 和 tooltip transition，但必须支持键盘或等价触控路径。

### 4.3 Overlay motion

- **SHOULD**：Bottom Sheet 从底部进入，backdrop 同步淡入；关闭方向与打开相反。
- **SHOULD**：Dialog 以淡入配合轻微 scale/translate 表达居中浮层，不使用长距离移动。
- **SHOULD**：Toast 采用短距离淡入/位移；出现和消失不能推动页面布局。
- **OPTIONAL**：drag-to-dismiss。只有实现明确阈值、取消手势和可访问替代路径时才启用。

## 5. Navigation Behavior

### 5.1 Bottom Navigation

- **MUST**：Bottom Navigation 代表一级目的地；不能用它承载临时筛选或详情层级。
- **MUST**：当前目的地具有可见 active 状态和 `aria-current="page"`。
- **MUST**：切换到不同一级目的地后，目标页主滚动容器回到顶部。
- **SHOULD**：再次点击当前一级目的地时，如果页面已滚动，应回到顶部。
- **SHOULD**：移动端固定在底部，桌面端可转换为左侧 rail；两种形态保持相同目的地、顺序和 active 语义。
- **OPTIONAL**：中间突出显示的 Add action。只有“新增”是跨页面高频主任务时使用。
- **DOMAIN-SPECIFIC**：入口数量、非 Home destination 的名称、图标和目标页面。Time Radar 的三入口与 Item Radar 的五入口都可以符合规范；如果其中一个 destination 的语义职责是产品 Home，则其可见 label **SHOULD** 使用第 3.8 节的 Series Default“首页”。

滚动返回可以即时完成；若使用 smooth scrolling，必须尊重 reduced motion。具体滚动动画仍属于 **SHOULD** 层级，不应阻止顶部归位这一 **MUST** 结果。

这里的 scroll reset 只作用于页面级主滚动容器，不得顺带重置领域内部的 scroll、zoom、selection 或 viewport。Time Radar 的横向时间轴位置、时间尺度和 selection 等属于 **DOMAIN-SPECIFIC** 状态；除非对应领域规则明确要求，否则一级页面切换回顶不能改变这些状态。

### 5.2 Desktop rail and brand

- **SHOULD**：Desktop rail 提供明确的 App identity / Brand area，并在视觉与语义层级上和 primary navigation 分离。
- **OPTIONAL**：Brand area 可以包含与产品身份一致的 App icon 与 product name；除非产品已有明确导航需求，否则它不需要成为可点击目的地。
- **SHOULD**：Desktop primary navigation 从 Brand 下方靠顶部开始向下排列，而不是默认在整个 viewport 内整体垂直居中；剩余空间留在导航之后。
- **MUST**：从 Bottom Navigation 转换为 desktop rail 时，primary navigation 的目的地、顺序、active state、`aria-current` 和 Add action 语义保持不变。
- **SHOULD**：移动端继续使用 Bottom Navigation 时不复制 desktop Brand，也不因此在页面顶部增加无任务价值的固定占位；只有明确的移动端产品身份或导航需求才应偏离。

Desktop rail、Brand 与 primary navigation 的 geometry 和 presentation **SHOULD** 使用第 3.8 节定义的 Series Default。内容换行、safe area、用户字体缩放或已记录的领域约束可以改变最终 rendered size；具体 glyph、非 Home label、secondary identity 文案与 DOM 结构仍可不同，但不得借此改写 canonical product casing、shared Home label 或 shared primitive 的默认 typography、icon frame、spacing 与 active presentation。

### 5.3 Detail and back behavior

- **MUST**：详情返回应回到用户进入详情时的来源一级页面，而不是固定跳到某个列表。
- **MUST**：返回后恢复来源页与任务相关的筛选、分段选择和展开上下文。
- **SHOULD**：恢复来源列表的滚动位置，尤其当用户从长列表中进入详情时。
- **SHOULD**：进入一个新的详情对象时从详情顶部开始。
- **OPTIONAL**：把页面与详情状态映射到 URL/browser history。即使不使用路由库，也必须提供等价、可预测的应用内返回。

### 5.4 State retention

- **SHOULD**：短期 UI 状态在“列表 → 详情 → 返回”任务链中保留。
- **SHOULD**：切换到无关一级页面后，临时展开状态可以重置；搜索或筛选是否跨 tab 保留由任务成本决定。
- **DOMAIN-SPECIFIC**：时间轴模式、生命周期筛选、图例展开等状态的持久化范围。

## 6. Interaction Primitives

所有 overlay primitive 的可访问性契约优先于当前 reference implementation。

### 6.1 Button

Visual contract：

- **MUST**：至少提供 primary、secondary 和 danger 语义；ghost 作为 **OPTIONAL** 低强调变体。
- **MUST**：同一页面只能有清晰的主要动作层级，danger 不得伪装成普通 primary。
- **SHOULD**：Series Button 使用第 3.8 节定义的 `14px / 700`、`42px` min-height、`15px` horizontal padding、`11px` radius、`7px` icon/text gap 与 `17px` 常规 icon Series Default。
- **SHOULD**：只有 accessibility、safe-area、内容约束或 domain-specific behavior 需要更大触控目标时才偏离，并记录 deviation；不得由各 App 自由选择另一套常规 Button 尺寸。

Behavior contract：

- **MUST**：disabled 状态不可触发，并同时具有视觉与语义状态。
- **MUST**：异步提交必须防止重复触发，并提供进行中反馈。
- **SHOULD**：按压反馈快速且不造成布局移动。

### 6.2 IconButton

- **MUST**：具有 `aria-label`；可见 tooltip/title 是 **SHOULD**。
- **SHOULD**：触控区域至少约 `40×40px`，即使图标本身更小。
- **MUST**：关闭、返回、更多等常见图标保持系列一致语义。

### 6.3 Bottom Navigation

- **MUST**：为独立 `nav` landmark，带主导航可访问名称。
- **MUST**：固定区域和内容区域同时考虑 bottom safe area。
- **MUST**：按钮标签在默认状态下可见；不能只依赖图标猜测目的地。
- **SHOULD**：label typography、icon/label gap 与 active presentation 使用第 3.8 节定义的 Primary Navigation Series Default；Desktop 使用 `accent-soft` surface，Mobile 不增加额外 active surface。

### 6.4 Drawer / Bottom Sheet

Visual contract：

- **MUST**：从视口边缘进入，并有区分背景层级的 backdrop。
- **MUST**：底部 Sheet 处理 bottom safe area，内容超高时仅 Sheet 内容区滚动。
- **SHOULD**：顶部提供标题和明确关闭按钮；grabber 只是视觉/手势提示，不能成为唯一关闭方式。

Behavior contract：

- **MUST**：打开后锁定背景 body scroll。
- **MUST**：焦点进入 Sheet，Tab 焦点保持在浮层内，关闭后恢复到触发控件。
- **MUST**：支持 `Escape` 关闭，除非关闭会绕过强制决策。
- **SHOULD**：点击 backdrop 关闭非破坏性、无未保存变更的 Sheet。
- **MUST**：存在未保存变更时，backdrop、Escape、导航和关闭按钮使用同一离开策略；不得静默丢弃重要输入。
- **OPTIONAL**：drag-to-dismiss。

### 6.5 Dialog

Visual contract：

- **MUST**：居中浮层、明确标题、有限宽度、可滚动高度和 backdrop。
- **MUST**：动作区清晰区分取消与确认；破坏性确认使用 danger role。
- **SHOULD**：确认动作位于阅读顺序末端；长表单使用 Sheet 或 Page，而不是不断增高的 Dialog。

Behavior contract：

- **MUST**：使用 `role="dialog"`、`aria-modal="true"` 和可访问标题。
- **MUST**：实现初始焦点、focus trap、`Escape`、body scroll lock 和关闭后的 focus restore。
- **SHOULD**：点击 backdrop 等同取消；存在未保存输入时遵循统一离开策略。
- **MUST**：不得使用浏览器原生 `alert()` / `confirm()` 代替系列 Dialog，除非运行环境无法渲染应用 UI。

### 6.6 Toast

Visual contract：

- **MUST**：浮于内容之上且不改变页面布局；不得被 Bottom Navigation 或 safe area 遮挡。
- **MUST**：支持 success、error、info 语义；颜色之外提供清楚文本。
- **SHOULD**：移动端位于 Bottom Navigation 上方，桌面端位于不遮挡主要任务的位置。

Behavior contract：

- **MUST**：提供合适的 live-region 语义；普通反馈使用 status，需立即关注的错误可使用 alert。
- **MUST**：用户可以关闭非瞬时 Toast。
- **SHOULD**：普通 Toast 约 `4–6s` 自动消失；包含 Undo 或需要阅读的内容时允许更长或暂停计时。
- **OPTIONAL**：Undo action。只有操作真正可逆且恢复逻辑可靠时提供，不要求所有 Toast 具有 Undo。

### 6.7 EmptyState

- **MUST**：解释当前为空的含义，不能只显示“暂无数据”。
- **SHOULD**：当存在明确下一步时提供一个主 action；纯状态型空结果可以不提供 action。
- **SHOULD**：使用第 3.8 节定义的 dashed border、自然内容高度、padding、icon frame、typography 与 spacing Series Default，且不能比真实数据状态更抢眼。
- **OPTIONAL**：插图、重试、清除筛选或创建入口；description 与 CTA 是否存在属于内容差异，不改变 EmptyState 默认 presentation，也不要求不同内容等高。
- `action`、`className` 等 React prop 形态属于实现细节，不属于规范。

### 6.8 Form controls

- **MUST**：每个输入具有可见 label 或等价的明确可访问名称；placeholder 不能替代 label。
- **MUST**：必填、hint、error 和 disabled 状态具有一致语义与视觉角色。
- **MUST**：校验失败时保留用户输入，显示字段附近的可操作错误，并把焦点或视线引导到首个错误。
- **MUST**：日期、数字和领域单位的校验在提交前完成；服务端/外部集成错误应与字段错误区分。
- **SHOULD**：输入最小高度约 `44px`；相互独立的字段在窄屏堆叠。
- **SHOULD**：长表单的主要提交动作在移动端保持易达，但不得遮挡最后一个字段。

### 6.9 Destructive confirmation

- **MUST**：不可逆或高影响操作在执行前使用系列 Dialog 明确对象、影响范围和确认动作。
- **MUST**：确认按钮使用具体动词，例如“删除记录”而非“确定”。
- **MUST**：取消为安全默认路径；不得把危险动作放在键盘默认提交路径上。
- **SHOULD**：可可靠撤销的轻量删除可以执行后提供 Undo，但这不会自动取消高影响操作的事前确认要求。

### 6.10 Expandable card

- **MUST**：整个明确的 summary 区域可操作，并使用 `aria-expanded`。
- **MUST**：展开内容仍属于同一卡片，不得让用户误以为进入新页面。
- **SHOULD**：一次只展开一个同级卡片，除非比较多个对象是明确任务。
- **SHOULD**：展开后保持标题可见，避免不必要的自动滚动。
- **DOMAIN-SPECIFIC**：展开内容、状态计算、时间段 selection 和图表交互。

## 7. Feedback Rules

### 7.1 Success and error

- **SHOULD**：成功保存使用非阻塞 Toast；如果结果在当前界面已立即可见，可以使用更轻的确认。
- **MUST**：用户可修复的输入错误显示在相关字段或表单内，不应只显示 Toast。
- **MUST**：全局、存储、解析或网络错误提供清楚原因和可执行下一步；不得吞掉错误。
- **SHOULD**：长时间异步任务显示 loading 状态并禁用重复触发。

### 7.2 Undo

- **OPTIONAL**：Toast 可以承载 Undo。
- **MUST**：提供 Undo 时，恢复内容必须完整，包括关联记录和派生状态。
- **SHOULD**：Undo 窗口与 Toast 生命周期一致，并在成功撤销后提供明确结果。

Item Radar 的删除物品 Undo 是参考实现；Time Radar 不需要为了系列一致而给所有删除增加 Undo。

### 7.3 Import and export

- **MUST**：导入前验证文件格式与 schema；无效文件不能部分覆盖当前数据。
- **MUST**：会覆盖现有数据的导入，在读取并验证文件后、实际写入前使用系列 Dialog 确认影响。
- **SHOULD**：导入失败说明是 JSON 解析、schema 不兼容还是存储失败。
- **SHOULD**：导入控件在取消或完成后清空 file input，允许再次选择同一文件。
- **SHOULD**：导出无需确认；成功下载可使用轻量反馈。

### 7.4 Empty and validation states

- **MUST**：首次使用、筛选无结果、加载失败和真实空数据使用不同文案。
- **SHOULD**：筛选无结果优先提供清除筛选；首次使用优先提供创建入口。
- **MUST**：外部数据 loading、empty、error 和 stale snapshot 不能混为一个状态。

## 8. Page / Sheet / Dialog selection

容器选择应先依据本节的任务复杂度、上下文连续性和可用性判断。当 reference implementation 当前使用的容器与新任务的合理选择不同时，**SHOULD** 以任务判断为准，不为了“和 Item Radar 或 Time Radar 一样”而复制容器形式。Item Radar 使用 Add Page 不代表所有新增任务都必须使用 Page；Time Radar 使用 Quick Add Sheet 也不代表所有快速添加都必须使用 Sheet。Reference 是实现证据，不是容器选择的硬编码。

### 8.1 Use a Page

使用 Page 的默认条件：

- **SHOULD**：任务包含长表单、多组规则、多个决策步骤或需要充分阅读空间。
- **SHOULD**：任务完成后形成可导航对象，或用户可能在填写中参考其他页面信息。
- **SHOULD**：需要稳定 URL/history、深链接或可靠的详情返回上下文。

Item Radar 的 Add Page 是复杂生命周期表单的合理 reference，不要求改成 Sheet。

### 8.2 Use a Drawer / Bottom Sheet

使用 Sheet 的默认条件：

- **SHOULD**：任务是快速补充、短表单或对当前页面对象的轻量编辑。
- **SHOULD**：保留背景上下文能帮助用户完成操作。
- **SHOULD**：字段在手机键盘出现后仍能在 Sheet 内可靠滚动和提交。

Time Radar 的 Quick Add Sheet 是短日期事件输入的合理 reference，不要求其他 Radar 复制相同字段。

### 8.3 Use a Dialog

- **MUST**：Dialog 用于确认、短决策或小规模编辑，不作为复杂导航容器。
- **MUST**：破坏性确认使用 Dialog，而不是 Page、Toast 或 native confirm。
- **SHOULD**：需要连续填写超过一个屏幕的任务改用 Page 或 Sheet。

## 9. Domain boundaries

以下能力明确为 **DOMAIN-SPECIFIC**，不得进入系列公共 primitive 或硬约束。

**DOMAIN-SPECIFIC** 主要授权领域结构、数据表达、controls 内容与行为不同；它不会自动授权改变 page title scale、page-level typography hierarchy、shared surface language、outer spacing rhythm、surrounding composition 或 common control accessibility。领域 visualization 可以不同，但不能仅以“这是 timeline / map / chart”为理由把 Page Header 缩成 toolbar，或绕过 Radar Page Header family 的 Series Default；真实约束需要偏离时仍按第 1.1 节记录 deviation。

### 9.1 Time Radar

- 时间轴映射、非线性时间尺度和日/周模式。
- 等待时间与持续时间区段。
- timeline pointer、hover、selection、tooltip 和精度层。
- event visualization、事件分组和未来时间窗口。
- Calendar/ICS 地址、代理、同步、解析和缓存策略。
- 手动事件与外部日历事件的领域区分。

### 9.2 Item Radar

- lifecycle model 和四类生命周期规则。
- 生命周期状态、严重度、行动排序和 detail-only 状态。
- lifecycle history、事件重建和业务日期排序。
- item template、物品独立规则和记录类型。
- 趋势计算、周期分析、图表和价值分析。

领域能力可以复用系列视觉角色和反馈规则，但不得被抽成 Radar 通用业务模型。

## 10. Current difference classification

| 当前差异 | 分类 | 规范判断 |
| --- | --- | --- |
| Time 三个、Item 五个 Bottom Navigation 入口 | **DOMAIN-SPECIFIC** | 一级导航契约必须一致；入口数量可以由领域决定，不要求统一。 |
| Primary Navigation destination glyph | **CONTENT DIFFERENCE / DOMAIN-SPECIFIC** | glyph 可以随产品内容与领域 workspace 不同，同时继续使用共同的 frame、size 与 active presentation。 |
| Shared Home destination 当前使用“首页”或“雷达”等不同 label | **SHOULD + Series Default** | 语义职责同为产品 Home / 默认进入页 / Radar overview 时，默认可见 label 使用“首页”；只有目的地确实不是 Home 时才使用其他领域名称。 |
| Non-home destination label | **DOMAIN-SPECIFIC** | 由真实目标页面与领域任务命名，不要求跨 App 统一。 |
| Time Quick Add Sheet、Item Add Page | **SHOULD** | 按任务复杂度选择容器；两种当前选择都合理，不要求改成同一形式。 |
| Item Toast 支持 Undo、Time 主要为关闭型 | **OPTIONAL** | Toast 是公共 primitive；Undo 是可选能力。 |
| EmptyState 的 `action` / `className` API 不同 | **SHOULD + OPTIONAL** | shared presentation 使用第 3.8 节 Series Default；description 与 CTA 可选；组件 prop 形态不是规范。 |
| Dialog API 和内容能力不同 | **MUST** | 可访问性、取消/确认、danger 语义和 focus 行为必须一致；内部 API 可不同。 |
| 覆盖型导入的确认流程 | **MUST** | Item Radar 已采用“读取与验证 → 系列 Dialog 确认 → 替换数据”；其他 App 的历史候选项应独立核验。 |
| Drawer/Dialog/Toast/card 动画数值不同 | **SHOULD** | 统一节奏范围和方向；当前证据不足以把单一毫秒值设为 MUST。 |
| Garden 与 Item 的 Brand glyph、identity 文案不同 | **CONTENT DIFFERENCE** | shared icon frame、product-name typography 与 spacing 使用第 3.8 节 Series Default；具体 glyph 与产品前缀可以不同；导航 Brand 使用上下两行英文名称且无本地副标题，完整 Radar display name 不得改为全大写。 |
| Page Header product identity 与 Home H1 copy 不同 | **SHOULD + Series Default / CONTENT DIFFERENCE** | Product identity 由 App 决定并使用 canonical casing；当前标准中文 Home H1 使用“现在值得关注”。真实且更具体的领域任务可以采用准确标题，但不得用产品名或其翻译替代 task title。 |
| Item / Garden 使用 Summary Header，Time 使用 Functional Hero | **SHOULD + DOMAIN-SPECIFIC** | 根据 Header 是否承担领域控制选择类型；不统一内容、controls、状态行为或 DOM，但两种类型默认共享 Radar Page Header family presentation。 |
| Time historical blue full-surface Hero | **SHOULD** | Time 的日/周、legend 与 timeline explanation 是 Functional Hero 类型证据；大面积 saturated blue 不是 canonical visual evidence。若无真实领域或状态理由，应回到 light-surface Series Default，确需保留时记录 deviation。 |
| Garden 提供完整 PWA，Item/Time 仅有基础 Web identity | **OPTIONAL + SHOULD** | 基础 favicon 和 metadata 应与产品一致；完整 PWA 由产品需求决定。 |
| Time timeline selection、Item lifecycle card 展开 | **DOMAIN-SPECIFIC** | 共同遵守可访问的 expandable/selection 基础契约，不统一内容行为。 |

### Unresolved decisions

以下事项证据不足，需在 Conformance Pass 或真实用户测试后决定：

- 一级页面“再次点击当前 tab”是否升级为 **MUST** 回顶；当前为 **SHOULD**。
- 页面切换回顶应默认即时还是短 smooth；结果必须回顶，动画方式暂为 **SHOULD**。
- Dialog 与 Toast 的单一精确 duration/easing token；当前只定义推荐范围。
- 搜索、筛选和展开状态跨一级 tab 的保留时长。

## 11. Conformance Candidates

本节记录实现差距与已完成的跟进。Item Radar 状态于 2026-10-11 按当前代码更新；其他 App 的历史描述不替代各自工作区的实时核验。

Item Radar 本轮跟进与验证（2026-10-11）：

- 已移除 Web viewport 对用户缩放的限制；Desktop Brand 显式使用 `Item` / `Radar` 两行居中，提供完整可访问名称，首页 identity 使用 `Item Radar`。
- 已补齐物品编辑的购买日期、购买价格与货币错误聚焦，保留输入与字段错误提示。
- 本地验证：66 项测试、Web production build、Web / 微信 TypeScript 检查与 `git diff --check` 通过。Build 保留现有大 chunk 提示。
- 隔离 Chromium 浏览器验证：`320 / 340 / 375 / 699 / 700 / 1280px` 下五个一级页面无横向溢出；首页 title 为 desktop `28px` / mobile `26px`，Brand 为 `13px / 700 / 1.2`；实际中文标题字体为 `Noto Sans SC`。桌面与 320px 首页截图已检查 hierarchy 与 composition。
- 浏览器交互验证：三个错误字段聚焦、嵌套货币确认 Dialog 的 Tab 循环 / Escape / body scroll lock / focus restore、无效导入不打开覆盖确认、取消有效导入保留数据，以及 reduced-motion 均通过。
- 浏览器模拟验证：top/right/left/bottom safe-area inset 为 `30 / 24 / 20 / 34px` 时 page padding 与 Bottom Navigation 响应正确；200% CSS zoom 下首页无横向溢出且截图已检查。上述模拟不代替真实移动设备与系统 text scaling 验收，也不代表第 12 节所有跨 App checklist 已全部完成。

### High priority

- Item Radar 的 JSON / IR1 导入已先解析与 schema 验证，再使用系列 Dialog 确认替换；Time Radar 的历史导入候选项仍需在其工作区独立核验。
- Item Radar 的 modal 已通过 `useModalDialog` 实现初始焦点、Tab 循环、Escape、body scroll lock 和 focus restore；本轮已在浏览器验证物品编辑与嵌套货币确认的键盘行为，其他 modal 场景仍需持续覆盖。Time Radar 的 Dialog/Sheet 需独立核验。
- Item Radar 新增与记录编辑表单已有错误字段定位，物品编辑已补齐购买日期、价格与货币的错误聚焦；后续新字段仍需遵守首个错误定位契约。Time Radar 表单需独立核验。

### Medium priority

- Time Radar Quick Add Sheet 点击 backdrop 会直接关闭，尚未对已修改但未保存的表单使用统一离开策略。
- Time Radar 的 JavaScript smooth scroll 需要显式确认 reduced-motion 行为。
- Item Radar 已定义 motion token 和 reduced-motion CSS；Dialog / Toast 的退出生命周期与跨 App motion 一致性仍可继续优化。
- Item Radar 编辑型 modal 已使用 dialog aria contract 和统一 backdrop 取消行为；未保存输入的离开策略仍需按任务影响评估。
- Item Radar Toast 已区分 error alert / assertive 与普通 status / polite；focus / hover 暂停计时仍为后续优化，其他 App 需独立核验。
- Time Radar historical Functional Hero 需要在后续独立 implementation pass 中检查 page-title scale、identity-first hierarchy、light-surface default、padding、controls reflow、supporting-details nesting 与 `16px` block rhythm；其日/周、legend、timeline explanation 和领域状态行为继续受到保护。
- Item Radar Desktop Brand 与 Radar Page Header identity 已采用 canonical Title Case；导航 Brand 显式使用 `Item` / `Radar` 两行居中，无本地副标题，完整可访问名称为 `Item Radar`。
- Garden Radar 的 canonical `Garden Radar` casing 与 Home navigation label“首页”已于 2026-10-11 在 commit `51f7080` 中修正；Home H1 保持“现在值得关注”。导航 Brand 尚需显式实现产品前缀 / `Radar` 两行布局，不能只依赖当前宽度自动换行。
- Time Radar 导航 Brand 已采用 `Time` / `Radar` 两行英文布局并删除中文副标题；Item Radar 本轮已采用对应两行布局。
- 各 App 仍需按第 3.8 节和第 12 节执行独立 Conformance Pass；代码已实现不自动等于浏览器验收完成。

### Optional optimization

- 为合适的可逆操作扩展 Undo，但不要求 Time Radar 全面复制 Item Radar。
- 在具备完整无障碍替代路径后为 Bottom Sheet 增加 drag-to-dismiss。
- 评估当前 tab 再次点击回顶和筛选状态跨 tab 保留。
- 为 motion token 建立代码级变量；在至少三个 App 稳定复用前不提取共享 package。

## 12. Conformance review checklist

新 App 或现有 App 的 Conformance Pass 至少检查：

- [ ] 语义色 role 完整，状态不只依赖颜色。
- [ ] 320px 窄屏无非领域所需横向溢出。
- [ ] 固定导航、Toast、Sheet 和内容均正确处理 safe area。
- [ ] Primary Navigation 的 label typography、icon gap、Desktop/Mobile active presentation、回顶和一级层级符合规范。
- [ ] 代表产品首页、默认进入页或 Radar overview 的 Primary Navigation destination 使用 Series Default label“首页”；非 Home destination 仍按真实领域任务命名。
- [ ] Desktop rail 的 Brand 与 primary navigation 层级清楚，Brand icon frame、product-name typography 和 spacing 符合 Series Default；移动端不复制 desktop Brand。
- [ ] Desktop navigation Brand 产品前缀与 `Radar` 固定上下两行居中，无中文译名、本地副标题或 tagline，完整可访问名称保持不变。
- [ ] 可见 Radar product name 使用 canonical Title Case，例如 `Item Radar` / `Time Radar`，没有被全大写 transform 改写。
- [ ] Radar 首页根据职责合理选择 Summary Header 或 Functional Hero；两者虽然职责不同，但在实际浏览器截图中明显属于同一个 Radar Series Page Header family。
- [ ] Radar 首页 Page Header 的 product identity 与 H1 task title 语义不同；H1 不默认重复产品名称或其翻译。
- [ ] 当前标准中文 Radar Home 使用“现在值得关注”，除非有真实领域任务理由采用更具体的 task title。
- [ ] Functional Hero 的 page title 是组件内最高视觉层级，不会被 controls 或大面积 accent 压过。
- [ ] Functional Hero 默认使用 Radar Page Header family 的 surface、typography、padding 和 block rhythm；strong accent presentation 若存在，具有真实理由和完整 deviation record。
- [ ] Narrow viewport 优先 reflow Functional Hero controls，而不是缩小 page title、压缩 touch target 或隐藏必要 label。
- [ ] Expandable supporting details 展开后仍被读作同一个 Page Header，而不是独立 dashboard panel。
- [ ] DOMAIN-SPECIFIC controls / visualization 没有意外改变 shared page-level hierarchy、surface language、outer spacing 或 common control accessibility。
- [ ] Shell、Page geometry、Brand、Radar Page Header family、Attention Count、EmptyState、Primary Navigation、Section Heading 与 Series Button 使用第 3.8 节 Series Default；任何偏离均有完整 deviation record。
- [ ] favicon、`<title>`、description 和 `theme-color` 与当前产品身份一致；若实现 PWA，再独立检查 manifest、离线与更新能力。
- [ ] 详情返回恢复来源、筛选和滚动上下文。
- [ ] Button、IconButton、Dialog、Sheet、Toast、EmptyState、Form 和 expandable card 满足 visual/behavior contract。
- [ ] 所有 modal overlay（例如 Dialog、Drawer、Bottom Sheet）满足初始焦点、focus containment/trap、Escape、body scroll lock 和关闭后的 focus restore 契约；Toast 等非 modal overlay 按各自 primitive contract 检查。
- [ ] reduced motion 覆盖 CSS 和 JavaScript 触发的平滑滚动。
- [ ] destructive、import/export、validation 和 Undo 符合反馈规则。
- [ ] Layout-only wrapper 默认保持 transparent；新增 outer surface 具有真实分组、scroll/clipping、coordinate system、selection context 或功能层级理由。
- [ ] 领域代码未被错误抽入公共 primitive。
- [ ] 自动化检查、键盘检查和真实窄屏浏览器验证均完成；除 computed token 与 typography token parity 外，也已检查页面级 hierarchy、composition 与 semantic hierarchy parity。

## Using this specification for a new Radar app

未来 Codex 实现新的 Radar App 时必须遵循以下顺序：

1. 先完整阅读 `RADAR_SERIES.md`，把 **MUST / SHOULD / OPTIONAL / DOMAIN-SPECIFIC** 转成实现清单。
2. 以 Item Radar 为 canonical implementation reference，理解系列视觉层级、移动端页面结构和常规交互。
3. 涉及复杂时间可视化、pointer/selection、Functional Hero controls 或 Sheet 类快速输入时，再参考 Time Radar；只把其领域 controls 与行为作为证据，不把 historical blue full-surface Hero 当作 canonical visual presentation。
4. 涉及 desktop Brand、Summary Header 或 Web App identity 时，可以把 Item / Garden Radar 作为实现证据；shared primitive presentation 遵守第 3.8 节，不机械复制其领域文案、DOM 或 PWA 范围。
5. 不从空白 React/Vite 项目重新设计一套与 Radar 系列无关的视觉语言；应从本文的 role、布局和 primitive contract 开始。
6. 不复制 Item Radar、Time Radar 或 Garden Radar 的领域逻辑、数据 schema、计算模型或集成代码。
7. 不因为 reference code 中存在某个数值、prop、页面数量或历史行为，就自动把它视为系列硬约束。
8. 遇到偏离 **SHOULD** 的领域理由时，使用下方轻量格式记录原因和替代行为。
9. 实现完成后依据本文 checklist 进行独立 conformance review，并把结果分成 **MUST** 修复项、已记录的 **SHOULD** deviation 和后续优化。

只在偏离 Series Default 或其他 **SHOULD** 时使用以下记录：

```text
Deviation:
- Token:
- Default:
- Actual:
- Reason:
- Scope:
```

填写 deviation 不能让对 **MUST** 的偏离自动合规。`Reason` 必须是具体的领域、可访问性或真实布局约束，不能只是“更好看”或“实现方便”；`Actual` 描述实际采用的尺度；`Scope` 说明受影响的页面、primitive 或领域。不需要为此建立额外审批流程或文档体系。

本规范不创建 monorepo、共享 package 或 starter template。只有当多个 Radar App 的实现经过重复 conformance 验证并形成稳定 API 后，才应重新评估代码复用形式。
