# PROGRESS.md — OpenGame Game Jam #1 (`Foldlight / 折光叠影`)

## 1. 玩法定稿（2026-12-09）

**游戏名称**：**Foldlight（折光叠影）** — Genre: *Puzzle & Casual*

**核心玩法段落（核心循环 / 胜负条件 / 为什么好玩）**：
玩家在 6×6 的发光玻璃棋盘上，不直接挪动单颗棋子，而是**沿着任意网格折痕将一侧棋盘像折纸一样向内翻折**：被翻折区域上的三原色光珠（青 Cyan、洋红 Magenta、琥珀 Amber）会按镜像对称落到另一侧——异色重叠会熔合成二阶谐振色（紫 Violet / 翠绿 Emerald / 绯红 Coral），集齐三原色会触发全屏十字爆破的「纯白棱镜新星（Prism Nova）」，而同色重叠则会激发横纵四向共振激光；用对应颜色的光珠或光束击碎棋盘上的全部「水晶封印底座」即可进入下一幕，翻折后腾空的边缘会自动补充新光珠循环推进。**胜负条件**：单局包含由浅入深的 5 幕关卡（约 2.5–4 分钟），共享翻折能量（Folds），击碎全部 5 幕封印即获胜并结算 S+/S/A/B 评级（通关后可继续挑战无尽模式），能量耗尽仍未解开当前幕全部封印则本局失败，随时可一键重开。**为什么好玩**：它利用人类直觉的「空间镜像对称」替代传统三消的相邻交换，配合悬停折痕时的实时全息落点预览，让玩家一秒上手就能在脑中规划「一折三连融 + 同色激光穿透 + 棱镜新星回能」的连锁反应，兼具解谜的巧思深度与连锁爆破的爽快正反馈。

---

## 2. 原型与打磨完成项（2026-12-09）

- **纯静态无依赖架构**：`index.html` + `style.css` + `audio.js` + `game.js`（双击或任意静态托管即可运行，0 后端、0 外部 API/CDN 依赖）
- **20 向双向对称折纸引擎**：支持四边折痕标签悬停点击、棋盘内部折痕线悬停点击、直接拖拽任意光珠镜像折叠、以及完整键盘操作（`Tab / [ / ]` 切换折痕、`Space / Enter` 折叠、`Z` 撤回、`X` 原色轮换、`H` 智能提示、`M` 音效开关、`R` 重开、`?` 规则弹窗）
- **实时全息镜像预览**：悬停或拖拽时实时绘制抛物反射虚线、落点融合色预览徽标（`VIOLET` / `EMERALD` / `CORAL` / `LASER` / `NOVA!` / `BREAK!`）以及目标封印闪烁提示
- **视觉动效与合成音效**：60fps Canvas 3D 透视折页翻转动画、四向共振激光束、Prism Nova 彩虹冲击波、碎晶粒子与连击飘字；纯 Web Audio API 合成五声音阶水晶马林巴/竖琴和弦音效，带一键静音开关（`SFX ON / MUTED`）
- **防死局双重保障**：每次折叠后按当前剩余封印所需原色智能补充新光珠，且每幕提供 `Undo`（撤回）、`Prism Shift`（原色轮换，触发 Nova 可充能）与 2 层前瞻求解器 `Show Hint`

---

## 3. 实机自测 3 局 + 3 张实机截图（2026-12-09 已完成）

在本地静态服务器 `http://127.0.0.1:8765/`（桌面视口 `1280×840`）完成完整 3 局实机闭环测试：

- **控制台与异常检查**：全程 **0 控制台报错、0 未捕获异常**；整屏 UI 无溢出、无滚动条遮挡；逐一验证 `? RULES` 规则弹窗、`SFX ON / MUTED` 音效开关、`Show Hint (H)`、`Undo (Z)` 状态回退、`Prism Shift (X)` 原色轮换及空折页防误扣步机制均工作正常。
- **第 1 局（完整通关 Act 1 → Act 5）**：连破全部 5 幕共 20 个水晶封印，触发 `GRAND CONVERGENCE!` 胜利结算弹窗（评级 `S+`，最终得分 `45,649`，最大连击 `×13`，剩余步数 `38`），无卡死、无死局。
- **第 2 局（一键重开 + 步数耗尽失败闭环）**：从结算页点击 `PLAY AGAIN ↻` 验证状态干净重置（回到 `ACT 1 / 5`、`FOLDS LEFT 16`、`SCORE 0` 并保留最高分 `BEST 45,649`）；随后测试将步数耗尽至 `0`，正常弹出 `OUT OF FOLD ENERGY / FOLD ENERGY DEPLETED` 失败结算弹窗（评级 `C`）。
- **第 3 局（失败页重开 + 再次完整通关 Act 1 → Act 5）**：从失败弹窗点击 `PLAY AGAIN ↻` 再次打满 5 幕通关（评级 `S+`，最终得分 `70,376` 刷新 `NEW PERSONAL BEST!`，击碎封印 `20`，最大连击 `×21`）。
- **3 张实机运行高清截图**（已保存至 `screenshots/`）：
  1. `screenshots/01-fold-preview.png` — Act 1 实时全息折痕预览（镜像反射弧线、融合色与 `BREAK!` 击碎徽标）
  2. `screenshots/02-multi-seal-combo.png` — Act 4 高连击多封印棋盘（一折双破 `Shatters 2 Seals!` 实时预览与四色封印并存）
  3. `screenshots/03-victory-summary.png` — Act 5 通关 `GRAND CONVERGENCE!` 结算面板（`S+` 评级、得分与连击统计及无尽模式入口）

---

## 4. 公开仓库与 GitHub Pages 部署状态（2026-12-09）

- 已完成英文版 `README.md`（含玩法机制、混色公式、键鼠/触屏操作表、本地运行说明及 3 张实机截图嵌入）。
- 已完成本地 Git 仓库初始化（`main` 分支），配置好 `.nojekyll`、GitHub Actions Pages 自动部署工作流 `.github/workflows/pages.yml` 与一键发布脚本 `deploy-pages.sh`，预设远程地址：
  - 目标公开仓库：`https://github.com/devendrakhan289-ux/opengame-jam-1`
  - 目标 GitHub Pages 在线试玩链接：`https://devendrakhan289-ux.github.io/opengame-jam-1/`
- **当前推送待授权说明（严守红线不越权提取凭据）**：本机 `~/.local/bin/gh auth status` 当前显示未登录 GitHub（`You are not logged into any GitHub hosts`）。请主控/Liu 完成 `~/.local/bin/gh auth login` 认证（或通知启动 GitHub 设备码登录确认）后，执行 `./deploy-pages.sh` 即可在 10 秒内完成公开仓库推送与 GitHub Pages 启用。

---

## 执行进度记录

- [x] **Step 1 — 定玩法**：已完成原创折纸对称混色解谜玩法《Foldlight（折光叠影）》设计并写入 `PROGRESS.md`（2026-12-09）
- [x] **Step 2 — 搭可玩原型并打磨画面音效**：已完成 5 幕完整流程 + 无尽模式 + 3D 翻折动效 + WebAudio 合成音效（2026-12-09）
- [x] **Step 3 — 本地实机自测 3 局 + 3 张实机截图**：已完成 3 局完整胜负/重开闭环实测（0 报错、0 死局）并保存 3 张实机截图至 `screenshots/`（2026-12-09）
- [ ] **Step 4 — 公开仓库 + GitHub Pages 部署并记录链接**：本地 Git 仓库、README、Pages 工作流与 `deploy-pages.sh` 已全部就绪；等待 `gh auth login` 授权后一键推送上线
