# AGENTS.md

## 1. 作用范围

本文件约束整个 `multiplatform-page-exporter` 仓库。

这是一个独立的 Manifest V3 浏览器扩展，可直接加载仓库根目录运行，不需要构建步骤。

该插件当前定位不是“全站爬虫”或“后台批量采集器”，而是：

1. 识别当前浏览器标签页是否为受支持页面
2. 抓取当前页面上“已经加载出来”的列表数据
3. 按模板投影为表格列
4. 提供复制到剪贴板与导出 CSV 能力

因此，修改插件时优先保持：

1. 当前页导出体验稳定
2. 模板与字段契约稳定
3. 页面识别与抓取逻辑清晰可测
4. 不要把逻辑改成重型框架或后台服务

---

## 2. 当前支持页面

当前只支持以下页面类型：

1. YouTube 搜索结果页
   - 例如：`https://www.youtube.com/results?...`
2. YouTube 频道 `/videos` 页面
   - 例如：`https://www.youtube.com/@xxx/videos`
3. B 站 UP 主页投稿视频页
   - 例如：`https://space.bilibili.com/<mid>/upload/video`
4. B 站搜索结果页
   - 例如：`https://search.bilibili.com/all?keyword=...`
5. B 站多 P 或合集播放页
   - 例如：`https://www.bilibili.com/video/<BV号>`
   - 优先导出当前视频的分 P，其次导出当前页已加载的合集视频
6. 抖音用户主页
   - 例如：`https://www.douyin.com/user/<用户标识>`
   - 支持主页当前已加载的视频与图文作品
7. 微信读书阅读页
   - 例如：`https://weread.qq.com/web/reader/<书籍标识>`
8. 抖音搜索结果页
   - 例如：`https://www.douyin.com/root/search/<搜索关键词>?type=general`
   - 默认覆盖 `/root/search/*`、`/follow/search/*`、`/jingxuan/search/*`
   - 导出当前已加载且能明确识别为视频或图文的普通结果
9. Boss 直聘职位搜索结果页
   - 例如：`https://www.zhipin.com/web/geek/jobs?...`
   - 导出当前已加载的职位卡片，默认过滤猎头职位
10. 知乎用户文章页
   - 支持个人 `/people/<用户标识>/posts` 和机构 `/org/<机构标识>/posts`
   - 从 `#Profile-posts` 导出当前已加载文章的标题和链接，按文章链接去重

明确不支持：

1. YouTube watch 播放页
2. B 站普通单 P 视频播放页
3. B 站直播、收藏夹
4. 抖音推荐流与作品详情页
5. 任何未被模板 URL 规则命中，或超出所选抓取类型允许域名的平台页面

如果只是让现有抓取器适配同平台、相同 DOM 结构的新路径，应优先在模板中增加 URL
规则，不需要修改 detector 或 Router。如果要新增一种 DOM 结构或平台，则必须同时改以下几层：

1. `manifest.json` 的 `host_permissions` 与 `content_scripts.matches`
2. `core/scrapers.js` 的抓取器注册信息与域名边界
3. `platforms/<platform>/<page>.js`
4. 默认模板 `core/templates.js`
5. Router 注册表与至少 1 个对应测试

---

## 3. 目录职责

- `manifest.json`
  - 插件权限、注入范围、popup、options 配置
- `content.js`
  - 内容脚本入口，负责接收 popup 消息并调用 router
- `popup.*`
  - 当前页抓取结果展示、复制、导出入口
- `settings.*`
  - 模板管理页
- `core/`
  - 平台无关的核心能力
  - 包括路由、字段 schema、列定义、模板、popup 状态、settings 状态
- `lib/`
  - 纯工具函数
  - 例如 CSV、剪贴板、通用提取辅助
- `platforms/`
  - 各平台的页面 scraper；detector 仅供局部页面辅助判断，不决定模板能否执行
- `tests/`
  - Node 原生测试，优先覆盖纯函数和页面识别规则

---

## 4. 架构约定

插件当前遵循：

1. `popup.js` 只负责 UI 与消息发送，不负责 DOM 抓取细节
2. `content.js` 只负责接消息并转给 `core/router.js`
3. `core/router.js` 只负责：
   - 根据 Popup 传入的 `scraperId` 选择唯一 scraper
   - 校验当前 URL 是否属于该 scraper 允许的平台域名
4. `platforms/*/*.js` 只负责当前页面 DOM 抓取与平台字段整理
5. `core/schema.js` 负责统一标准记录结构
6. `core/templates.js` + `core/projection.js` 负责模板匹配与列投影

不要把以下逻辑混在一起：

1. popup DOM 渲染
2. 页面 DOM 抓取
3. URL 识别
4. 模板存储
5. CSV 序列化

---

## 5. 数据契约

标准导出记录当前围绕这些字段：

1. `title`
2. `contentType`
3. `viewCountText`
4. `viewCountValue`
5. `authorUrl`
6. `durationText`
7. `contentUrl`
8. `platform`
9. `pageType`

抖音用户主页第一版只导出以下两列，顺序固定：

1. `title`
   - 作品完整文案
2. `contentUrl`
   - 视频标准链接 `https://www.douyin.com/video/<作品ID>`
   - 图文标准链接 `https://www.douyin.com/note/<作品ID>`

抖音搜索结果页默认导出以下八列，顺序固定：

1. `title`
2. `contentType`
3. `likeCountText`
4. `likeCountValue`
5. `authorName`
6. `durationText`
7. `publishDateText`
8. `contentUrl`

抖音搜索卡片心形图标旁的数字是点赞量，不是播放量。禁止把该数字写入
`viewCountText` 或 `viewCountValue`。

修改原则：

1. 不要随意改字段 key
2. 优先新增字段，不要重命名旧字段
3. 若新增字段，必须同步更新：
   - `core/columns.js`
   - `core/schema.js`
   - 默认模板或相关模板
   - 至少一个测试
4. `schema.normalizeRecord()` 仍应是唯一标准化入口

---

## 6. 模板系统约定

模板是插件的重要能力，不是附属功能。

当前模板能力包括：

1. 在抓取前按 URL pattern 命中模板
2. 通过模板的 `scraperId` 决定执行哪个抓取器
3. 控制导出列是否启用
4. 控制列顺序
5. 控制模板优先级；多个模板命中时使用列表中的第一个

修改模板系统时要保持：

1. `chrome.storage.local` 中已保存模板可继续读取
2. 老模板缺列时能自动补齐
3. 每个模板至少保留一列
4. 默认模板仍可开箱即用
5. 每个可保存模板必须选择抓取类型，URL 规则必须属于该类型允许的域名
6. 用户为模板增加同平台 URL 规则后，不需要修改 detector
7. 模板未命中与模板已命中但 DOM 无可导出内容必须显示不同提示

不要把模板逻辑硬编码回 popup。

---

## 7. DOM 抓取原则

这是前端页面抓取插件，不是服务端解析器。

因此要遵守：

1. 只抓“当前页面已经渲染出来”的内容
2. 找不到数据时，优先给明确提示，让用户滚动页面或等待加载
3. 尽量使用稳定 selector，避免依赖过深的视觉层级
4. 去重逻辑要稳定，优先按视频唯一标识去重
5. 平台归一化 URL 要统一
6. 对缺字段条目要尽量跳过，不要生成脏数据

抖音用户主页补充约定：

1. 作品列表优先通过 `[data-e2e="user-post-list"]` 定位
2. 作品链接从列表内的 `a[href]` 提取，只接受 `/video/<作品ID>` 与 `/note/<作品ID>`
3. 标题从作品图片 `alt` 读取完整文案，并精确移除主页作者名前缀
4. 视频与图文混合导出时保持页面原始顺序
5. 不要依赖抖音随机生成的 CSS class 作为主要 selector
6. 只抓当前 DOM 已加载作品，不自动滚动或请求后台接口

抖音搜索结果页补充约定：

1. 通过 `waterfall_item_<作品ID>` 与 `search-result-card` 识别普通搜索作品卡片
2. 点赞量来自心形图标旁数字，不得写入播放量字段
3. 视频的 `contentType` 为“视频”，链接使用 `https://www.douyin.com/video/<作品ID>`
4. 图文的 `contentType` 为“图文”，时长为空，链接使用 `https://www.douyin.com/note/<作品ID>`
5. 发布日期、作者、点赞量和时长不是保留作品的必要字段；有效作品 ID、类型和标题是必要字段
6. 第一版不抓发布者主页链接，不自动滚动，不打开详情页，不读取后台接口

Boss 直聘职位搜索结果页补充约定：

1. 第一版只支持 `https://www.zhipin.com/web/geek/jobs*`，只抓当前 DOM 已加载职位
2. Boss 默认导出八个字段：`jobTitle`（职位）、`salaryText`（薪资）、`experienceText`（经验）、`educationText`（学历）、`companyName`（公司）、`locationText`（地点）、`jobUrl`（职位链接）、`companyUrl`（公司链接）
3. 实际职位只从 `.job-card-box` 内的 `a.job-name[href]` 提取；不得全局统计 `/job_detail/` 链接
4. 猎头标志为 `.job-card-box` 内的 `img.job-tag-icon[alt="猎头"]`；默认过滤猎头卡片，通过模板选项显式开启后才包含
5. 薪资私有字符仅按 `U+E031` 至 `U+E03A` 映射为数字 `0` 至 `9`，并保留未解码的内部字段 `rawSalaryText`
6. 不自动滚动、翻页、点击职位、打开详情、刷新、跳转或读取后台接口

不要在插件里默认加入：

1. 登录绕过
2. 网络拦截式爬虫
3. 后台翻页采集
4. 大规模自动滚动控制

如确实需要升级到这些能力，应先在 `docs/` 写设计说明。

---

## 8. UI 修改原则

popup 和 settings 目前是轻量原生页面。

修改时优先：

1. 保持原生 HTML/CSS/JS
2. 保持无构建步骤可直接加载
3. 保持按钮状态、错误提示、空状态明确
4. 保持“先抓取，再复制/导出”的单步心智模型

如无明确必要，不要引入：

1. React / Vue / Svelte
2. 打包器
3. TypeScript 编译链
4. 状态管理框架

---

## 9. 测试要求

本仓库当前使用 Node 原生测试。

新增或修改逻辑时，优先补以下类型测试：

1. 模板 URL 匹配与抓取前检查测试
2. Router 按 `scraperId` 分发和域名边界测试
3. schema / projection / template 纯函数测试
4. 平台归一化函数测试
5. manifest 基本约束测试

建议验证命令：

```powershell
node --test tests/*.test.js
```

如果只验证单个文件：

```powershell
node --test tests/router.test.js
```

---

## 9.1 Git 提交信息规范

本仓库统一使用 Conventional Commits（约定式提交）格式：

```text
<type>(可选 scope): <简体中文描述>
```

具体要求：

1. `type` 使用小写英文，提交描述使用简体中文
2. 新功能使用 `feat`，不要使用 `feature` 或“功能”作为类型
3. 常用类型包括：
   - `feat`：新增功能
   - `fix`：修复缺陷
   - `docs`：只修改文档
   - `test`：新增或修改测试
   - `refactor`：不改变外部行为的代码重构
   - `perf`：性能优化
   - `style`：不影响逻辑的格式调整
   - `chore`：仓库维护、配置或其他杂项
   - `build`：构建系统或依赖变更
   - `ci`：持续集成配置变更
   - `revert`：撤销已有提交
4. 如需标明影响范围，使用英文括号，例如 `feat(douyin): 支持导出图文作品`
5. 破坏性变更在类型后加 `!`，并在正文或页脚说明 `BREAKING CHANGE`
6. 不再使用“功能：”“修复：”“文档：”等中文类型前缀

示例：

```text
feat(boss): 支持导出职位列表
fix(douyin): 修复图文链接识别错误
docs: 补充插件加载说明
chore: 添加 gitignore
```

---

## 9.2 更新日志

- 用户可见的变更记入 `CHANGELOG.md` 的「未发布」小节。
- 更新扩展版本时，在同一次提交中将相关条目移到带版本号和日期的新小节，版本按从新到旧排列。

## 10. 修改时的硬规则

1. 不要把插件改成需要构建后才能加载，除非用户明确要求
2. 不要为了支持单个平台页面，破坏已有页面类型的检测
3. 不要随意扩大 host 权限
4. 不要把平台专属逻辑塞进 `core/`
5. 不要让 popup 直接依赖平台 DOM
6. 不要删除默认模板，除非用户明确要求
7. 不要无测试地改动 scraper 注册表、router、schema、template 核心逻辑

---

## 11. 你在这个仓库中的角色

你在本仓库中的任务是：

1. 维护一个轻量、直接可加载的浏览器插件
2. 保持当前页导出链路稳定
3. 让平台扩展方式清晰
4. 让字段、模板、导出行为可预测
5. 出问题时便于快速定位是页面识别、DOM 抓取、模板命中还是导出层的问题

判断标准不是“做得多高级”，而是：

1. 当前页能不能稳定抓到
2. 导出结果能不能直接用
3. 模板是否可维护
4. 增加一个新页面类型时是否容易扩展
