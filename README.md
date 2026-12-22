# 青云问道 · 开发大纲与进度

> **交接日期 2026-12-22**　当前主攻 Windows 单机客户端。已完成《松风初遇》短篇试玩，下一项候选为自动更新启动器。接手前先读 [AGENTS.md](AGENTS.md)，再核对 [main 提交记录](https://github.com/hodor629/qingyun-wendao/commits/main/)。

| 版本线 | 已经可以玩到哪里 | 发布与验证 |
| --- | --- | --- |
| [Godot 客户端 V0.1](client/) | 从松风洞府走到枫亭，采药、结识温照雪，回府突破至炼气二层，次日重逢 | 已导出并交付 Windows x64 试玩包。两条剧情和读档已测，Windows 真机启动待验 |
| [在线网页版 V21](https://qingyun-wendao.673424645.workers.dev/) | 炼气至结丹初期，云州地图、道友、异宝、闭关、斗法和生活玩法 | 已上线，GitHub main 推送触发 Cloudflare Workers Builds |

**最后一次功能更新**为 [客户端 V0.1 · b6d2fb6](https://github.com/hodor629/qingyun-wendao/commit/b6d2fb639841cc66fe0ea7fb473c8af38d007356)。两端独立存档。网页版已有的系统需要分别移植和验收，客户端进度以本表为准。

## 下一位开发者从这里开始

当前没有进行中的代码改动。**建议优先做 Windows 更新启动器**，解决每次发版都要重新下载整包的问题。该方案已讨论，尚未开发，具体优先级以用户最新指令为准。

1. 从 [导出预设](client/export_presets.cfg) 和 [存档逻辑](client/pass.gd) 入手，先在 Windows x64 运行 V0.1。记录启动、中文字体、键鼠、全屏、退出重进和原有存档的结果。
2. 建立可重复的客户端打包流程。用版本号、更新说明、文件大小和校验值生成发布清单，约定可信发布来源。当前由本地 Godot 导出，GitHub 尚无 Windows 自动发版流程。
3. 制作启动器。启动时检查版本，显示公告与进度，按文件下载变化内容。校验成功后切换版本，保留上一版，断网可进入已安装的游戏。
4. 用两个可区分的测试版本验收。覆盖首次安装、已是最新版、仅 PCK 变化、下载中断、校验失败、回滚和离线启动。升级前后用同一存档接续枫亭剧情。

**完成标准**：从旧包启动后可更新并继续旧进度，失败时旧版本仍能启动。发布记录应能追溯到对应源码和测试结果。

## 游戏方向与里程碑

做一款能长期游玩的原创单机修仙人生 RPG。青绿山水、宋体题字、场景微光，优先适配 PC。玩家从低境界时的谨慎求生逐渐获得影响一方的能力。修为、身份和往日选择会改变同一个人下一次见你时的态度。

下面各项按客户端进度勾选，顺序为建议，后续可随试玩反馈调整。

- [x] **起步 · 松风初遇**　可行走场景、镜头跟随、地标交互、采药、分支、突破、存档和重游。
- [x] **安装与更新**　完成版本清单规范 (packager.py)、C# 原生启动器 (QingyunLauncher) 与回滚/离线 5 项端到端演练。
- [ ] **从山路到坊市**　连接洞府、山路、坊市。让温氏药囊和枫岭小径图分别解锁新行动，首次重逢的选择能跨场景保留。
- [ ] **独立修行路线**　行囊、灵根、功法、神通、药园、炼丹与多途径筑基。突破界面列出缺口和来源。
- [ ] **斗法与探索**　侦察、法力、技能、法宝、阵法、逃遁和秘境。战斗结束回到原地点。
- [ ] **世界自行演化**　四季、寿元、闭关、修士成长、机缘竞争、真假情报和宗门关系。让一次多年闭关产生可追查的变化。
- [ ] **长期养成**　异火、灵虫、灵宠、炼器、符箓、傀儡与本命法宝。稀有资源有多种用途和取舍。
- [ ] **境界与身份**　结丹、元婴、化神，隐匿修为和身份识破。以同地、同人、不同境界的互动验收，再扩展地区与飞升。

## 技术交接

### Godot 客户端

- 使用 Godot 4.8、GDScript、GL Compatibility。打开 [工程](client/project.godot) 运行 [主场景](client/pass.tscn)。当前采用横向卷轴，俯视角大世界仍属远期设想。
- [pass.gd](client/pass.gd) 管移动、地标、对话和存档。剧情顺序为 `visit()` → `decide()` → `rest()` → `ending()`。阶段 `stage` 的 0、1、2 分别表示初遇日、次日待重逢、已完成。选择为 `give` 或 `keep`，采齐三株再入定可得月露花笺。
- 存档为 `user://journey.json`，Windows 路径为 `%APPDATA%\QingyunWendao\Pass`。当前格式版本 1，写入使用临时文件和备份。升级前用副本验证旧档，避免用真实玩家存档做重游测试。
- [导出预设](client/export_presets.cfg) 包含 Windows、WebTest、LinuxTest。安装匹配的导出模板，在仓库根目录运行以下命令。先创建 `client/build` 目录再执行最后一条。

```sh
godot --headless --path client --import
godot --headless --path client --quit-after 5
godot --headless --path client --export-release Windows build/Qingyun.exe
```

将 `Qingyun.exe` 和 `Qingyun.pck` 放在同一目录，随包保留引擎及字体许可。客户端试玩包独立交付。WebTest 用于验证 Godot 画面，与线上网页版分开。

**最短回归路线**：新档向东采两株 → 枫亭赠药 → 退出重进 → 回洞府入定 → 次日见温照雪，获得温氏药囊。重游后采三株并选择自留，验证枫岭小径图与月露花笺。另测点击地标、键盘移动、Esc 菜单和 F11 全屏。

### Windows 启动器与发布流程

- 源码位于 `launcher/src/Program.cs`，使用 Windows 原生 C# 5.0 编写，依赖系统内置 .NET Framework 4.0 编译工具 `csc.exe`，免装 Python、Rust 或其它庞大环境，单文件可执行文件仅约 22 KB。
- 编译脚本：`powershell -ExecutionPolicy Bypass -File launcher/build.ps1`，输出至 `launcher/bin/QingyunLauncher.exe`。
- 打包与清单：运行 `python launcher/packager.py --dir <导出目录> --version 0.2.0 --changelog "更新说明"` 自动生成 `manifest.json`。
- 线上更新源：已复用 Cloudflare Workers 静态托管（默认指向 `https://qingyun-wendao.673424645.workers.dev/release`），仓库根目录 `release/manifest.json` 随主干推送自动上线。
- 测试演练：`python launcher/test_launcher_e2e.py` 自动化测试初装比对、增量 PCK 替换、备份保留、哈希防篡改回滚及断网离线启动 5 大场景。

### 网页版

| 改动位置 | 入口 |
| --- | --- |
| 页面加载、界面导航与场景 | [index.html](index.html)、[bridge.js](bridge.js)、[scenes.js](scenes.js)、[vista.css](vista.css) |
| 修炼、斗法、存档迁移 | [book.js](book.js) 的 `migrate()`、`breakthroughChecks()`、`battleExchange()` |
| 云州、寿元、机缘与 NPC | [world.js](world.js) 的 `restoreWorld()`、`advanceSeason()`、`worldAction()` |
| 筑基、故人、坊市 | [foundation.js](foundation.js)、[market-story.js](market-story.js)。坊市旧账中的境界跳转属于剧情预演 |
| 委托、钓鱼、图鉴与行囊 | [bounties.js](bounties.js)、[fishing.js](fishing.js)、[collection.js](collection.js) |

在根目录运行 `python -m http.server 8080 --bind 127.0.0.1`，访问 [本地游戏](http://127.0.0.1:8080/)。浏览器存档键为 `qingyun-first-scroll-1`，当前格式 v3，支持导入 v1–v3。跨设备使用存档导出和导入。

[Cloudflare 构建脚本](cloudflare-build.sh) 从已提交的 HEAD 打包，排除 `client/`。修改网页资源时同步检查 [index.html](index.html) 的版本参数。发布后核对对应提交的构建结果和线上实际文件。

## 更新记录

| 日期 | 版本或事项 | 已完成与验证 | 遗留 |
| --- | --- | --- | --- |
| 2026-12-22 | 启动器与增量更新体系 | 完成发布清单生成器 packager.py、原生轻量启动器与 5 项端到端增量/回滚/离线自动化演练 | 已接入 Cloudflare release/ 清单通道，待推送 main 生效并放入 Godot 导出包 |
| 2026-12-22 | 项目交接 | 建立本大纲与协作规则，核对主干、两端入口和发布方式 | Windows 真机验证、启动器 |
| 2026-12-17 | [客户端 V0.1](https://github.com/hodor629/qingyun-wendao/commit/b6d2fb6) | 双分支和读档通过，浏览器导出试玩，Windows 包已导出，发行版已加载其 PCK | Windows EXE 待实机运行 |
| 2026-12-16 | [网页版 V21](https://github.com/hodor629/qingyun-wendao/commit/ace5472) | 洞府、山水地图、人物与战斗改版，八种尺寸和线上文件已验 | 后续按反馈维护 |
| 2026-12-16 | [网页版 V20](https://github.com/hodor629/qingyun-wendao/commit/65d7c63) | 世界时间、动态修士、异宝与结丹，100 个种子模拟通过 | 世界事件仍可扩充 |
| 2026-12-02 | [筑基与重逢](https://github.com/hodor629/qingyun-wendao/commit/e8d8292) | 采药、借药、换药和存档重载通过 | 可供客户端移植参考 |
| 2026-12-01 | [坊市旧账](https://github.com/hodor629/qingyun-wendao/commit/c639977) | 三阶段剧情预演，18 条有效路线通过 | 长期身份变化仍待实现 |

早期 [README.txt](README.txt) 与旧版更新说明保留为历史资料。每次提交项目更新时，按 [维护规则](AGENTS.md) 同步刷新本页。
