# 灯火 · 东野圭吾的 106 个谜

[访问灯火](https://denghuo.weijia.asia/) · [浏览《白夜行》](https://denghuo.weijia.asia/books/41)

一间深夜不熄灯的小书店，献给东野圭吾与他的 106 部著作。非官方网站，由读者为纪念而制作。

前端使用 Vite 8 与 TypeScript 7，交互组件由本站实现。公共灯墙使用 Node.js 内置 HTTP 与 SQLite，建议使用 Node.js 22.14 或更新版本。

## 快速开始

```bash
npm install
npm run dev        # 本地开发，默认 http://localhost:5173
npm run build      # 类型检查 + 生产构建，产物在 dist/
npm run preview    # 预览静态构建产物
npm start          # 正式服务，默认 http://127.0.0.1:4174
npm test           # 单元测试（Vitest）
npm run typecheck  # 仅类型检查
```

> 本机 npm 若配置了 `omit=dev`，项目内的 `.npmrc` 已写入 `include=dev`，保证 devDependencies 会被安装。

## 浏览与纪念

首页画作、旅行图、夜景、读者书桌与 106 幅作品插图位于 `public/art/`。每本书都可以用独立地址打开，如 `/books/41`，兼容 `/#work/41`。每本书的画面说明在 `src/data/scenes.ts`。插画是根据小说意象生成的想象画面。旅行图是文学想象，地点顺序不代表实际交通路线。

- `#shelf` 支持书脊、画廊、目录和筛选，`#gallery` 可直达画廊，按 / 快速搜索。作品页按 Esc 返回。
- `#routes` 包含心情选书、路线与系列。`#moments` 展示地点、人物、谜面与主题。`#years` 是生平年表。
- `#booklist` 保存初次相遇和个人书架。每本作品可写私人笔记。《解忧杂货店》可留一封定期拆阅的本机信件。日期由浏览器判断，信件以明文存储，无邮件或推送。
- `#tribute` 查看公共留言、点亮本机灯。读者需主动开启投稿，提交前会说明公开范围。

## 服务与审核

正式服务使用 Node.js 同时提供页面和 API。请使用 `npm start` 验收作品直链、站点地图、分享图和域名替换。

数据库默认位于 `~/.denghuo/lights.sqlite`，用 LAMP_DIR 隔离开发和正式数据。正式进程每日自动备份，可用 `npm run backup` 手动刷新当日副本。网页审核入口 `/#admin` 默认关闭。也可以在相同数据库目录下使用以下命令。

```bash
npm run review -- pending      # 查看待审投稿
npm run review -- approve 12   # 公开指定编号
npm run review -- delete 12    # 永久删除指定投稿，含已公开内容
```

请先检查个人信息、剧透与不适当内容。公共投稿只包含书目编号、署名和留言，服务端另存编号、提交时间、审核状态和撤回凭证的摘要。请先撤回投稿再删除本机记录，否则会丢失凭证。

## 目录结构

```
denghuo/
├── index.html              仅含页面骨架、SVG 图标与 <script type="module" src="/src/main.ts">
├── server/                 HTTP、数据库与命令行审核
├── public/art/             插画资源
├── src/
│   ├── main.ts             入口：按序引入样式，启动各区块
│   ├── styles/             按区块拆分的 CSS 文件（设计变量、组件、动效）
│   ├── data/               纯数据：作品、系列、奖项、路线、主题、背景与改编、年表批注
│   ├── lib/                无 DOM 的纯逻辑：类型、筛选、统计、书单存储、献灯存储、marks 状态
│   └── ui/                 按区块的视图与交互
│       ├── shelf/          书架（书脊墙、书目表）
│       ├── years/          年份柱状图、创作分期、年表
│       ├── tribute/        灯墙、留言、献灯表单
│       ├── dialog.ts       作品卡
│       ├── series-guide.ts / routes.ts / mystery.ts / themes.ts / booklist.ts / nav.ts / roving.ts
├── tests/                  Vitest：数据完整性、筛选、统计、献灯存储、工程结构；browser/ 为无头 Chrome 回归
├── dist/                   构建产物
└── vite.config.ts / tsconfig.json / package.json
```

### 约定

- **禁止巨石文件**：`src/` 下每个 `.ts` / `.css` 不超过 300 行，`index.html` 不超过 500 行；由 `tests/structure.test.ts` 自动校验。
- **只用 TypeScript**：`src/` 中不出现手写 `.js`；`index.html` 不含内联样式与脚本逻辑。
- **逻辑与视图分离**：`src/lib/` 为纯逻辑（除 `dom.ts` 外不触碰 DOM），可在 Node 中直接单测。
- **状态流**：作品卡里点「读过 / 想读」→ `lib/marks.ts` 更新并通知 → `main.ts` 中注册的监听器统一刷新书架、系列导览进度、我的书单与作品卡按钮。

## 数据与内容

| 文件 | 内容 |
| --- | --- |
| `src/data/works.ts` | 106 部作品：日文原名、常见中文译名、初版年份、系列、体裁、原创谜面、别名/备注 |
| `src/data/series.ts` | 12 个系列（含独立作品）的展示名、徽记、配色与查询辅助 |
| `src/data/awards.ts` | 奖项/榜单条目与短名（书目表用） |
| `src/data/search-aliases.ts` | 系列检索别名（如「汤川」「加贺」「新田」） |
| `src/data/extra.ts` | 作品卡里的「创作背景」与「影视改编」 |
| `src/data/series-guide.ts` | 12 张系列导览卡：主角、写法、阅读顺序 |
| `src/data/routes.ts` | 7 条入门路线 |
| `src/data/mystery-cards.ts` | 8 张谜面翻牌 |
| `src/data/themes.ts` | 7 个人心主题 |
| `src/data/periods.ts` | 5 个创作分期 |
| `src/data/timeline-notes.ts` | 年表年份批注与作品角标 |

内容口径：

- 书目依据讲谈社公开的全著作一览整理（106 册，不含合著），初版年份与日文原名以该表为准；中文译名采用常见译名，差异在作品卡标注。
- 所有「谜面」与简介为原创文字，不摘录原文，也不代表官方简介。
- 「创作背景」「影视改编」只收可核对到公开资料的条目，不追求穷尽。
- 「系列导览」的阅读顺序、五个创作分期为本站归纳，并非官方定论。

## 本地存储

「我的书架」可导出、检查并恢复明文 JSON 档案，也可选三本书制作纪念图。档案可能包含私人信件和撤回凭证，请勿分享。恢复会替换本机记录，不会向服务器投稿。

- 书单：`localStorage['denghuo.v1.shelf']` → `{ read: number[], want: number[] }`
- 献灯留言：`localStorage['denghuo.v1.messages']` → `{ id, name, text, at, bookId }[]`

首页「我们读过的那些年」有八个回忆主题，每个主题可选择一本书，保存一段个人经历到 `denghuo.memories.v1`。书架可重读和编辑。作品页只展示这本书公开且已通过审核的留言。

另有初次相遇、私人笔记及未来信件，分别使用 denghuo.encounter.v1、denghuo.note.作品编号 和 denghuo.letter.v1。以上数据以浏览器来源区分，默认不跨设备同步。通过「传书单」可手动合并读过和想读。取书码随机生成，仅在浏览器中用于加密解密。服务只在内存中暂存密文和码的摘要，取走、超过 10 分钟或重启后失效。不会传送笔记、信件、留言及凭证。旧版的书单和留言键名保持一致，旧留言不会自动公开。

## 测试与验收

```bash
npm run typecheck      # tsc --noEmit，strict
npm test               # 单元与服务集成测试
npm run build          # 类型检查 + Vite 构建
./tests/browser/run.sh # 构建后用无头 Chrome 跑 104 项交互回归（macOS / Chrome）
```

- 单元测试覆盖：数据条数与分布（106 部 / 75 长篇 / 26 短篇集 / 5 随笔、系列计数、奖项 id 有效性）、筛选与检索（系列/体裁/奖项/年代/年份/别名/多词）、年份统计（峰值 1989、1996 各 5 部，1997 年 0 部，分期 17+20+20+24+25）、献灯映射与日期格式化、工程结构（无 JS 文件、行数上限、样式引入、`index.html` 洁净度、零运行时依赖）。
- 浏览器端回归：`tests/browser/harness.html` 以 iframe 载入 `dist/index.html`，通过 104 项交互断言（筛选、翻牌、主题、年表、书单、献灯、作品卡、键盘导航等）；`run.sh` 用无头 Chrome 执行并输出 `FAILS=0 (104 passed)`。其他系统可设 `CHROME=/path/to/chrome`。

## 许可与声明

非官方网站，与东野圭吾本人、其家属、出版社及任何版权方均无关联。书目与事实信息仅作读者整理与纪念之用。

## 正式环境

灯火使用独立的 Docker Compose 项目与数据卷，共用 Folio 的 Caddy 入口。详见[发布、验收与回滚](deploy/README.md)。
