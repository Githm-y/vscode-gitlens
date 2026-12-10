# 构建指南

GitLens 是一个 pnpm workspaces 的 VS Code 扩展 monorepo。构建统一由 [`scripts/build.mjs`](../scripts/build.mjs) 驱动：它编排 webpack 的多套编译配置、oxlint 的静态检查/类型检查、代码生成，以及格式化与各类校验。直接调用 `webpack` 也能编译，但会绕过这些检查与生成步骤。

测试的构建与运行见 [testing.md](testing.md)；架构与目录见 [architecture.md](architecture.md)。

## 1. 环境要求

| 依赖     | 版本                    |
| -------- | ----------------------- |
| Node.js  | `>= 24`                 |
| pnpm     | `>= 11`（固定 11.26.0） |
| Corepack | `>= 0.31.0`             |
| Git      | `>= 2.7.2`              |

pnpm 通过 corepack 提供，版本由 `package.json` 的 `packageManager` 字段锁定：

```bash
corepack enable
node -v && pnpm -v
```

## 2. 首次构建

在仓库根目录执行：

```bash
pnpm install
pnpm run build
```

`build` 是一次**完整**的开发构建：先格式化代码，再并行执行 webpack 的 5 个编译任务，同时跑 oxlint（lint + 类型检查）、依赖检查、颜色 token 校验和 l10n 校验。全部通过后产物位于 `dist/`。

首次构建包含大量代码生成与图标/许可证处理，耗时明显长于后续增量构建。若只想要可运行的产物、不需要检查：

```bash
pnpm run build:quick
```

需要从零恢复环境（清空产物并强制重装依赖）时：

```bash
pnpm run rebuild   # = pnpm run reset && pnpm run build
pnpm run reset     # = pnpm run clean && pnpm install --force
```

## 3. 常用命令

| 命令                                  | 作用                                                                   |
| ------------------------------------- | ---------------------------------------------------------------------- |
| `pnpm run build`                      | 完整开发构建（含格式化、lint/类型检查、代码生成、全部校验）            |
| `pnpm run build:quick`                | 跳过格式化、lint/类型检查、文档与资源生成、codegen 的快速构建          |
| `pnpm run watch`                      | 监听并增量构建（首次仍为完整构建，之后增量 lint + 编译）               |
| `pnpm run watch:quick`                | 同上，但跳过 lint/类型检查与 codegen                                   |
| `pnpm run build:extension`            | 只构建扩展主进程 + 浏览器（webworker）两个目标                         |
| `pnpm run build:extension:node`       | 只构建桌面版扩展（`dist/gitlens.js`）                                  |
| `pnpm run build:extension:web`        | 只构建 Web 版扩展（`dist/browser/gitlens.js`）                         |
| `pnpm run build:webviews`             | 只构建 webview 应用                                                    |
| `pnpm run build:webviews:quick`       | 同上，跳过检查                                                         |
| `pnpm run build:tests`                | 只构建单元测试（esbuild → `out/tests/`）                               |
| `pnpm run bundle`                     | **生产模式**完整构建（压缩、无 sourcemap、不生成 dev 文档/清单）       |
| `pnpm run bundle:quick`               | 生产模式快速构建                                                       |
| `pnpm run bundle:e2e`                 | E2E 测试用的生产构建（保留调试信息）                                   |
| `pnpm run package`                    | 生成 VSIX（会先触发 `vscode:prepublish` → `pnpm run bundle`）          |
| `pnpm run check`                      | 只做校验：依赖、颜色 token、oxlint 类型感知检查、l10n（不产出 bundle） |
| `pnpm run check:fix`                  | 同上，并自动修复                                                       |
| `pnpm run fmt` / `pnpm run fmt:check` | 格式化 / 仅检查格式                                                    |
| `pnpm run clean`                      | 删除 `dist`、`out`、`.vscode-test*`、`*.tsbuildinfo`                   |
| `pnpm run dev:launch`                 | 启动一个加载当前构建的 VS Code 开发宿主窗口（可加 `--build`）          |

`watch` 系列还有细分目标：`watch:extension`、`watch:webviews`、`watch:tests`。

## 4. 构建模式与开关

构建脚本接受这些参数（通过 npm script 已封装好）：

| 参数              | 含义                                                                                                |
| ----------------- | --------------------------------------------------------------------------------------------------- |
| `--mode`          | `development`（默认，带 sourcemap、不压缩）或 `production`（压缩、去 sourcemap、体积预算）          |
| `--quick`         | 跳过格式化、lint/类型检查、文档生成、图标/许可证生成（生产模式除外）、codegen、custom-elements 清单 |
| `--build=<目标>`  | `extension` / `webviews` / `unit-tests`，可重复                                                     |
| `--target=<目标>` | `node` / `webworker`，配合 `--build=extension`                                                      |
| `--webview=<名>`  | 只编译指定 webview（如 `graph`、`settings`），见 `webpack.config.mjs` 中的清单                      |
| `--watch`         | 监听模式                                                                                            |
| `--stats`         | 生产构建时输出 webview 体积统计（供 Graph 体积预算使用）                                            |
| `--analyzeBundle` | 生成 bundle 分析报告（`out/*-bundle-report.html`）                                                  |

要点：

- 一次性构建（非 `watch`）带 `--fail-on-warnings`，webpack 的**任何警告都会让构建以非零退出**；同时 webpack 的 `performance` 体积上限在超限时也是警告，因此生产构建会因体积超预算而失败。
- `--quick` 会跳过代码生成。改了 `contributions.json`、命令或 l10n 消息后，不要只跑 quick，否则 `package.json`、命令类型、`custom-elements.json` 不会更新。
- 一次性且非 `quick` 的构建会先执行格式化（本地为 `pnpm run fmt`；`CI` 环境下改为 `pnpm run fmt:check`），因此本地构建可能改动工作区文件；`watch` 不做这一步。
- 生产构建（`bundle`）不生成 `custom-elements.json` 和 dev 文档，但许可证、图标与贡献点仍会生成。

## 5. 内部结构：webpack 编译配置

`webpack.config.mjs` 导出多个具名配置：

| 配置名                | 目标      | 产物与职责                                                                                             |
| --------------------- | --------- | ------------------------------------------------------------------------------------------------------ |
| `common`              | node      | 无入口，纯代码生成：文档（`docs/telemetry-events.md`）、`ThirdPartyNotices.txt`、图标字体              |
| `extension:node`      | node      | `dist/gitlens.js`、`dist/rebaseTodoEditor.js`；生成 `contributions` / `package.json` 贡献点 / 命令类型 |
| `extension:webworker` | webworker | `dist/browser/gitlens.js`（Web 版扩展）                                                                |
| `webviews:common`     | web       | 复制 webview 静态资源（media、codicon 字体等）                                                         |
| `webviews`            | web       | 各 webview 应用 → `dist/webviews/*.js`（含 HTML/CSS/CSP 注入）                                         |
| `unit-tests`          | node      | 无 webpack 入口，实际由 esbuild 把 `src/**/__tests__/*.test.ts` 打包到 `out/tests/`                    |

一次性完整构建时，`build.mjs` 会把上述配置拆成 5 个独立 webpack 进程并行执行（共享进程内状态的 `webviews:common` 与 `webviews` 放在一起），并同时运行：

- `oxlint --type-aware --type-check --deny-warnings`（lint + 类型检查，tsgo 后端）
- `check-deps.mjs`（依赖约束）、`check-color-tokens.mjs`（颜色 token）、`localization.mjs check`（l10n 词条）

任一任务失败，整体构建失败；所有任务都会跑完再汇总（不会中途丢弃其它进程）。

`@gitlens/*`、`@gitkraken/*` 等 workspace 包通过 alias 直接从各自的 `src/` 参与打包，因此只构建扩展时无需先 `build:packages`；`build:packages`（`tsc -b`）在构建单元测试时由脚本自动执行。

## 6. 产物结构

```
dist/
├── gitlens.js              # 桌面版扩展主入口（package.json "main"）
├── rebaseTodoEditor.js     # Git 序列编辑器（仅桌面）
├── rebaseTodoEditor.sh/.cmd
├── glicons.woff2           # GL 图标字体及其它图标资源
├── browser/
│   └── gitlens.js          # Web 版扩展入口（package.json "browser"）
└── webviews/
    ├── *.js / *.css        # 各 webview 应用（graph、settings、timeline…）
    ├── *.html
    └── media/
out/
├── tests/                  # 单元测试产物（vscode-test 读取）
├── webviews-stats.json     # webview 体积统计（--stats）
├── *-bundle-report.html    # bundle 分析报告（--analyzeBundle）
└── perf/                   # 体积预算检查结果（benchmark:graph:bundle 写入）
```

## 7. 日常开发流程

```bash
pnpm run watch
```

watch 首次会做完整构建，之后增量编译，并对改动文件做增量 oxlint 检查。然后在 VS Code 中：

- 按 `F5` 选择 `Watch & Run`（桌面）或 `Watch & Run (web)`（Web 扩展）；
- 或从终端 `pnpm run dev:launch --build`，在当前 worktree 上打开开发宿主窗口。

扩展代码改动后执行 `Reload Window` 即可生效；webview 改动刷新对应 webview 面板即可。watch/开发构建带 sourcemap，可直接在 `dist/` 对应的 TS 源码上断点。launch 配置同时提供 `Build & Run` 系列，对应不跑 watch 的一次性构建。

## 8. 生产打包

```bash
pnpm run bundle     # 生产 bundle（不含打包）
pnpm run package    # 生成 .vsix
```

`pnpm run package` 使用 `vsce package --no-dependencies`；`vsce` 会先触发 `vscode:prepublish`，即 `scripts/prepublish.mjs` 再跑一次 `pnpm run bundle`。已经构建好、想跳过重复构建时设置 `GL_SKIP_BUNDLE=1`。预发布包用 `pnpm run package-pre`。

## 9. 质量门禁

| 命令                              | 说明                                                                                                         |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `pnpm run check`                  | 提交前必跑：依赖检查、颜色 token、oxlint（类型感知 + 类型检查）、l10n 词条是否过期                           |
| `pnpm run lint:ci`                | CI 完整 lint（追加 trojan-source、禁用依赖等较慢规则，含 stylelint）                                         |
| `pnpm run fmt:check`              | 仅校验格式                                                                                                   |
| `pnpm run generate:l10n`          | 新增/修改 `l10n.t()` 消息后重新导出词条目录                                                                  |
| `pnpm run benchmark:graph:bundle` | 改动 `src/webviews/apps/` 或 `packages/components` 后必须跑：生产 webview bundle + Graph 体积预算（CI 强制） |

`build`/`check` 都不会跑体积预算，改 webview 相关代码后需单独执行最后一项。

## 10. 常见问题

- **构建失败但看不出原因**：先看是哪个子进程失败（webpack 某个 config、oxlint、check-deps、颜色或 l10n）。因为使用 `--fail-on-warnings`，一个警告也算失败。
- **产物过期/行为诡异**：`pnpm run clean` 后重建；依赖异常用 `pnpm run reset`（会强制重装）。
- **`package.json` 的 `contributes` 手改被覆盖**：命令、菜单、快捷键、视图必须改 `contributions.json`，由构建生成到 `package.json`。
- **不要手动编辑生成物**：`src/constants.commands.generated.ts`、`custom-elements.json`、`docs/telemetry-events.md`、`ThirdPartyNotices.txt`；l10n 词条目录由 `pnpm run generate:l10n` 导出。
- **内存/耗时**：完整构建会并行多个进程，机器紧张时改用目标构建（`build:extension`、`build:webviews`）或 `--quick`。
- **只改了一个 webview 想快速验证**：`node ./scripts/build.mjs --build=webviews --webview=graph`（开发模式）。
- **Web 版验证**：`pnpm run build:extension:web` 后使用 `Run (web)` / `Watch & Run (web)`；本地浏览器宿主用 `pnpm run web`。
