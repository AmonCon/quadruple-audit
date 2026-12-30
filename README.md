# quadruple-audit

[![Version](https://img.shields.io/badge/version-1.7.0-blue)](https://github.com/AmonCon/quadruple-audit/releases) [![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

四轮审查：一套面向 AI 编程智能体的审查流程，目标是让每个结论**都能被独立复核**，并且让「查了什么」「没查什么」在输出里分得开。

> **成本与安全闸门（v1.7.0）：** 默认走 **`standard` 档**（2–3 个不同证据通道、默认单分区、`budgetCap <= 10`）；`lightweight`（`<= 6`）、`full`（`<= 20`）、`claim-verification`（纯已有结论复核，`<= 6`）。通过冻结 `contextPack`、最小客观 `trigger`、单元配额与早停熔断控制开销；含阶段一的模式至多在阶段一后显式重路由一次（`initial -> final`）。Phase 1–4 严格只读，仅在用户明确授权修复后进入 **Phase 5（独立预算与独立回归验证）**。完整规范见 [`SKILL.md`](SKILL.md) 与 [`references/`](references/)。

## 它解决什么问题

模型审查自己刚写完的代码，会漏掉自己的错误。原因不是不努力，而是上下文：它得出「这里没问题」之后，这个判断已经留在上下文里，再让它「重新检查」，它会顺着原有思路找理由。

一个具体例子：让模型检查自己算的 `11 × 11 = 121`，连查五遍，五遍都说对——因为它在第二轮已经看过「121」这个答案，回不到不知道的状态。

所以本流程的每一层取证都由**没看过上一层答案的读者**完成：

- 复现者只拿到 `where / what / trigger / evidence` 四个字段（`trigger` 为最小客观触发前置条件，无前置条件时可省），拿不到提出者的推理过程。
- 它必须自己打开文件、自己跑查询、自己看命令输出。
- 它的结论可以推翻提出者。

## 四个阶段

四个编号阶段，外加前置的「准备与路由」与按需的候选归类。详见 [references/workflow.md](references/workflow.md) 与 [references/templates.md](references/templates.md)。

| 阶段 | 谁在做 | 拿到什么 | 产出 |
|------|--------|----------|------|
| 准备与路由 | 编排层 | 用户原话 + 静态检索 + 基线检查 | `question` / `inScope` / `outOfScope` / `invariants` / `requiredEvidence` / `risk` / `mode` / `budgetCap` / 冻结只读 `contextPack` / `partitions` / `routing` |
| 一 · 取证 | 按证据通道路由的视角单元 | 冻结 `contextPack` + 本区客观坐标（不含主观结论） | 候选级发现（`id` / `where` / `what` / `trigger` / `evidence` / `affected` / `severity` / `evidenceType`）+ 单元覆盖级记录（`readFiles` / `skipped` / `invariantChecks` / `uncovered`） |
| 归类（按需） | 编排层或独立归类者 | 候选的 `where` + `what` + `trigger` | 同根因合并或按故障机理保留独立条目（不丢成员位置与证据） |
| 二 · 独立复现 | 隔离复现者（`high` 逐条、`medium` 同模块打包） | 仅 `where` / `what` / `trigger` / `evidence` + 共同范围与权限边界 | `reproduced` / `refuted` / `inconclusive` + `note` / `observedImpact` / `correctedWhat` / `correctedTrigger`（实质新缺陷写入 `newCandidates` 另行复现） |
| 三 · 反查 | 覆盖补查（与阶段二并行）+ 第三人反证复核 | 阶段一覆盖清单 / `refuted` 项及直接反证 | `uncoveredChecked` / `gaps` / `newFindings`（`maxExpansionRounds = 1`）；第三人输出 `still_refuted` / `overturned_with_proof` / `inconclusive_conflict` |
| 四 · 裁决 | 裁决者 + 按需独立终稿核对 | 结构化记录 + 确定性检查输出 | 按硬决策矩阵产出结论、报告头（含 `runStatus` / `mode` / `isolationMode` / `requiredEvidence` 达成概况）、确认/存疑/未复核/系统性缺陷/`suggestion`/已排除、确定性检查、`终稿复核` 与覆盖账本 |

另有可选 **Phase 5（授权修复与独立回归）**：仅在用户明确授权修复后启用，使用独立预算，且全部 `high` 项修复须由未编写该补丁的独立验证者回归核验。

同根因候选仅在一个修复动作能解决且故障机理一致时合并；同缺陷模式但故障机理或后果不同时，保留独立条目并在「系统性缺陷」中归组。

严重度先按后果分档（`high` / `medium` / `low` / `suggestion`），再用影响面和可恢复性微调；证据强弱用 `evidenceType`（`runtime_observed` / `static_proof` / `hypothesis`）表达，不再混用无枚举的置信度字段。所有发现都标 `high`，等于没有分级。

## 为什么是四轮

这个数字来自实测，不是设计出来的。

最初的问题很简单：让模型复查自己刚写的代码，一轮经常不准；再查一遍、再查一遍，第二轮、第三轮仍会出错——它看得见自己前面的结论，就回不到「不知道」的状态，倾向于顺着原思路找理由。反复试下来，到第四轮、用前面没用过的角度把前三轮的结果都过一遍之后，结论才基本稳定。

把这段经验拆开，得到两条比「四」更重要的东西：

1. **问题出在上下文污染，不在轮次数量。** 复查者看得见上一轮的答案，单纯加轮次是在赌运气。
2. **让第四轮稳下来的，是「新角度」而不是「又一遍」。**

所以现在的四轮不是「把同一件事再审四遍」，而是四种不同的操作：取证、证伪、覆盖审计、收敛。每一轮由没看过上一轮答案的读者完成；第四轮（裁决）不回顾前三轮的思考过程——那会让证据在转述里蒸发——只处理它们的结构化结果。

「四」是起点，不是信仰：哪个阶段产生不了新信息，就合并或删掉它。实测收敛是当时的经验观察，不是保证——本流程保证的是每个结论可独立复核，不是「绝不出错」。

## 为什么不是「N 个视角并行」就够了

阶段一的所有视角，无论 N 多大，做的都是同一件事：读东西、产出主张。它们是**生产者**。

后面三轮做的是另外三类操作：**证伪**（拿结论回源头重推，且看不到提出者的推理）、**覆盖面审计**（只问哪块没人看过）、**收敛**（去重、统一标尺、跑命令）。

加视角能提高召回，换不来证伪。所以这里的 N 只由真实存在的证据通道数量决定（`standard` 默认 2–3 个，`full` 2–5 个）；只有明显跨独立大子系统时才按**稀疏路由**切分区，不把中等功能强拆成碎片，也不做无意义的满矩阵乘法。

「复现 ≠ 视角」这一点有实测支持：一次真实审查里，三个复现者全部修正了提出者的因果链。分区扇出的收益尚未单独测量，因此默认保持单分区，只在必要时切分。

四个设计要点：

1. **视角按证据通道分化。** 6 个可选视角：`契约与边界`、`数据与持久化`、`安全与权限`、`状态与并发`、`资源与环境`、`运行事实`。如果几个视角只是措辞不同、看的都是同一份文本，那是几份相关误差，会一起漏掉同一块。
2. **否定必须被第三位独立读者反证复核一次才能进「已排除」。** 把真实问题判成不存在的代价，远高于误报。所以「已排除」须经第三位独立读者反证复核，且具备三类直接反证之一：① 目标路径/符号/接口不存在；② 完整静态确定性反证；③ 可复现运行态直接反证。说不清、验证不了、价值低都不是理由。
3. **确定性检查由退出码决定。** `npm test` 的退出码是事实，「子智能体说测试通过了」不是。
4. **存疑不是垃圾桶。** 判断不了的发现必须点名缺哪个事实、谁能怎么补；写不出具体 blocker 的，不算存疑，算没查完。

## 安装

一行安装——任何机器、任何 agent，不需要先 clone 仓库，也不把远程脚本直接管进 shell：先落盘，再执行。

macOS / Linux / Git Bash：

```bash
curl -fsSL https://github.com/AmonCon/quadruple-audit/raw/main/install.sh -o install-qa.sh && bash install-qa.sh && rm install-qa.sh
```

Windows PowerShell（同样先落盘；`irm ... | iex` 也能用，但落盘方式可审查、可留存）：

```powershell
irm https://github.com/AmonCon/quadruple-audit/raw/main/install.ps1 -OutFile install-qa.ps1; powershell -ExecutionPolicy Bypass -File install-qa.ps1; Remove-Item install-qa.ps1
```

**验证状态（诚实说明）**：

- **Windows** PowerShell 安装器端到端实测（远程拉取、本地克隆、覆盖旧副本、镜像回退）。
- **macOS** 实测通过（2026-10-23，MacBook Pro，系统自带 bash 3.2 / BSD tar），两条路都跑通了：
  - 镜像取整包 → `tar` 解包 → 本地 `install.sh` 安装，装到 `~/.agents/skills/quadruple-audit`，版本回读一致；
  - 只下载 `install.sh` 单独执行（不给它本地包），它自己拉取仓库、解包、安装成功。
- **Linux** 实测通过（2026-10-23，Ubuntu 24.04 / 内核 6.8 / bash 5.2.21 / GNU tar 1.35 / curl 8.5.0，阿里云 ECS）：`install.sh` 自举拉取 → 装到 `~/.claude/skills/quadruple-audit`，`version: 1.2.4`（当次实测的版本；当前版本以 `SKILL.md` 的 `version:` 为准），文件完整（`SKILL.md` / `README.md` / `LICENSE` / `examples/sample-report.md`）；冒烟夹具在该机 `node v22` 上运行，如设计般以**退出码 1** 失败（断言 `未删除任何行却返回了 success:true`）。

实测中的一个细节值得记下来：同一台机器上 `raw.githubusercontent.com` 可能连不上，而 `github.com` 的归档下载可用——**被墙的往往只是 raw 域名**。所以安装脚本本身从镜像取、或用镜像整包，通常就够；脚本内部的镜像回退是为 github.com 也连不上时准备的。Linux 那台恰好反过来：`github.com` 直连可用，镜像没被触发。

遇到问题请开 issue。审查流程本身与操作系统无关：它只要求 agent 能读文件、跑命令。

**连不上 GitHub 时（中国大陆常见）**：`raw.githubusercontent.com` 与 github.com 经常不可达。安装器内部会依次尝试 GitHub 和三个公共镜像（ghproxy.net / gh-proxy.com / ghfast.top）；但**第一步下载安装脚本**也可能失败——那就直接用镜像取整包，完全绕开 raw 域名：

```bash
# macOS / Linux
curl -fsSL https://ghproxy.net/https://github.com/AmonCon/quadruple-audit/archive/refs/heads/main.tar.gz -o qa.tar.gz \
  && tar -xzf qa.tar.gz \
  && bash quadruple-audit-main/install.sh \
  && rm -rf qa.tar.gz quadruple-audit-main
```

```powershell
# Windows
irm https://ghproxy.net/https://github.com/AmonCon/quadruple-audit/archive/refs/heads/main.tar.gz -OutFile qa.tar.gz; tar -xzf qa.tar.gz; powershell -ExecutionPolicy Bypass -File quadruple-audit-main\install.ps1; Remove-Item -Recurse -Force qa.tar.gz, quadruple-audit-main
```

有自己的代理或镜像时，设 `QUADRUPLE_AUDIT_MIRROR=<前缀>`，安装器只用它（例：`QUADRUPLE_AUDIT_MIRROR=https://ghproxy.net bash install-qa.sh`）。

脚本会自动探测本机的 agent 技能目录（Claude Code、ZCode、通用 `~/.agents/skills` 等），拉取最新文件装进去，并打印装到的**版本号和路径**。**只装第一个探测到的目录**（优先 `~/.claude/skills`）；机器上同时存在多个技能目录时，脚本会列出被跳过的目录，按提示设环境变量 `QUADRUPLE_AUDIT_SKILLS_DIR` 再跑一次即可。

网络环境拿不到 GitHub 内容时，也可以直接 `git clone` 本仓库后运行 `./install.sh`（Windows：`powershell -ExecutionPolicy Bypass -File install.ps1`）。或者手动放到任意一个技能目录：

| 宿主 | 路径 |
|------|------|
| Claude Code（全局） | `~/.claude/skills/quadruple-audit/` |
| ZCode / 多数 agent（全局） | `~/.agents/skills/quadruple-audit/` |
| 项目级（任何 agent） | `<repo>/.claude/skills/quadruple-audit/` |

Windows 上把 `~` 换成 `%USERPROFILE%`（例如 `%USERPROFILE%\.agents\skills\quadruple-audit\`）。

更新：重跑一遍上面同样的命令即可（克隆安装的则 `git pull` 后重跑脚本）；卸载：删掉技能目录。

## 通用性

这个技能不绑定任何东西：不需要 npm 包、不需要构建步骤、不需要第三方服务、不需要 API 密钥，也不挑宿主。任何能读文件、能派子智能体的 agent（Claude Code、ZCode、Cursor、Codex、自建工具……），在任何操作系统、任何项目、任何机器上都能跑。

**审查是只读的。** 审出问题不等于被授权修复：不修改被审查的文件、不跑迁移、不写库、不建单不扣库存、不部署不提交。需要查库时只用 `SELECT`、串行、带 `LIMIT`，密钥不进报告和账本。想验证并发与写入路径，用状态机枚举，而不是真的写进去——这条边界写在 [`SKILL.md`](SKILL.md) 的「五条铁律」与 [`references/workflow.md`](references/workflow.md) 的「数据与运行证据」两节。

安装只影响「你的 agent 多了一个技能」，不影响被审查的项目：审查者在运行时自己读文件、自己跑命令，项目的凭据不经过技能本体（数据库与凭证边界见 [`SKILL.md`](SKILL.md) 的「五条铁律」）。

## 使用

**用法一 · 直接检查。** 把一个功能、一个模块或一个问题交给它，从零取证（默认走 `standard` 档，授权明确时直接推进）：

```
/quadruple-audit 检查社区帖子的收藏功能是否正常
```

**用法二 · 复核已有的结论（`claim-verification` 快通道）。** 另一个审查者（人或 AI Agent）给出了具体发现时，把它的 `where / what / trigger / evidence`（`trigger` 无前置条件时可省）原样交给本流程，让结论回源头重推一遍：

```
/quadruple-audit 复核这条结论是否属实：
where: services/favorite/index.ts:115
what: 已收藏时点击 → 23505 → 卡在未收藏
trigger: 用户已收藏该帖子后再次点击收藏按钮
evidence: <你亲眼看到的行内容 / SQL 与返回 / 命令与退出码>
```

纯已有结论复核走 [`references/claim-verification.md`](references/claim-verification.md)（不跑阶段一，默认 `<= 6` 单元）：给定的 `where / what / trigger / evidence` 直接进入盲复现，`refuted` 时进第三人反证复核，覆盖补查仅覆相关调用链，且输出专属结论 `CLAIM CONFIRMED` / `CLAIM REFUTED` / `CLAIM INCONCLUSIVE`（**严禁输出 `APPROVE`**）。若同时要求排查盲区，则切为混合双轨 `claim-verification + <mode>`。

想先验证它好不好使？拿 [`examples/fixture/`](examples/fixture/) 跑一次冒烟测试：一个零依赖的迷你项目，埋了 3 个真问题和 1 个陷阱（若被提出，应被否掉；不保证被提出），期望产出见 [`examples/fixture-expected.md`](examples/fixture-expected.md)。

想验证「否定 + 第三人反证复核」链路，用「用法二」把 `fixture-expected.md` 里那条假结论原样交给流程；盲审不保证会主动提出它，没提出时「已排除」为空是正常的。

## 隔离模式（`isolationMode`）、`mode` 与降级说明

流程与宿主无关，不绑定特定编排器。报告头显式记录本次实际采用的隔离级别与运行档位，两者相互独立：

- **`isolationMode`**：
  - **`isolated-subagents`（默认，推荐）**：借助宿主子智能体为复现者与第三人反证复核者提供不继承既有推理的独立上下文。模板见 [`references/templates.md`](references/templates.md)。
  - **`single-context-fallback`（退化兜底）**：宿主不支持独立子智能体时使用。单上下文下对 `high` / `medium` **禁止主观自排除**，须换入口复查并具备三类直接反证之一方可降级排除（并明示无独立第三人），否则归入「存疑」；`high` 确认须有 `runtime_observed` 或未授权运行态下换入口核实的闭合 `static_proof`。
- **`mode`**：`lightweight` / `standard` / `full` / `claim-verification`；含阶段一的模式在阶段一后若重路由记为 `initial -> final`；既复核已有结论又排查盲区时记为混合双轨 `claim-verification + <mode>`（轨道 A 预留最终 `budgetCap` 的 30%–40%，严禁向轨道 B 阶段一注入已有主张）。
- **`db-proxy-degraded`**：无受控只读 DB 工具、由主代理受限代跑单条 `SELECT` 或只读 `EXPLAIN`（`READ ONLY` 事务 + `statement_timeout` + `LIMIT`）时，须原样回传查询表输出，并在报告头与降级说明中标注 `db-proxy-degraded`。

## 它实际审出了什么

三条发现来自两次真实审查（同一个中型 React + Supabase 项目的收藏功能，均已脱敏）。第一条出自本仓库附带的完整样例报告（[`examples/sample-report.md`](examples/sample-report.md)）；第二、三条出自另一次审查，其完整报告未随仓库发布。三条分别说明这套流程的三个不同作用：

**一、抓到一处持久性数据错误。** 同一批计数触发器在历史上有两份同时生效，每次收藏被加了两次；后来只删掉了多余那个，**从没回填过**。也就是说详情页显示的收藏数接近真实值两倍，而且不会自愈。

**二、把夸大降了级。** 提出者报「软件收藏计数不更新，medium」。复现者回源头查完，发现那个字段**在整个仓库里没有任何组件渲染**，从不展示也不排序，于是从确认项降为改进建议，定为 `suggestion`（非缺陷级；注意这不同于样例 #8 那种会掩盖授权失败的 0 行成功，后者按 `medium` 处理）。同时它补充：同类的 rating 计数器有完全相同的缺失。

**三、否掉了一个编造的崩溃。** 一条发现说「外键错误未处理会白屏」。复现者打开代码发现 `throw` 就在同一个 `try` 块里，下面紧跟 `catch`，链路根本不逃逸。第三人反证复核员不服，**真的跑了那段代码**（注入真实的 23503 错误，四条路径全返回普通对象、无一逃逸），然后把原判维持为「不成立」，同时指出真问题是个更轻的：数据库原文会直接显示给用户。

第三条最能说明为什么要有第二阶段：**没有它，这条编造的崩溃会直接进报告。**

## 成本与档位

历史上（v1.2–v1.4）未做坐标包、稀疏路由与复现打包时，满配四轮非常贵，实测数字：

| 场景（历史实测基线） | 消耗 |
|---|---|
| 旧版完整四轮（3 视角、无分区、34 条候选） | 约 5300 万 token |
| 旧版完整四轮（3 视角 × 3 分区、51 条候选） | 约 6000 万 token |
| 单视角，加「先定位再读」约束后 | 从 960 万降到 550 万（-43%） |
| 状态与并发视角（5 文件分区）+ 4 条 high/medium 复现 | 视角 1220 万 + 复现 1850 万 = 约 3070 万 |
| 轻量模式（锚定 + 单视角 + 仅复现 high/medium） | 数百万 token，约为旧版完整四轮的 1/10 |

v1.7.0 通过冻结 `contextPack`、`budgetCap` 单元配额、单单元工具软上限、三类早停熔断、复现分级打包与 `maxExpansionRounds = 1` 控制开销；阶段一后至多显式重路由一次（`initial -> final`）。完整规则见 [`references/workflow.md`](references/workflow.md) 与 [`references/evidence-and-report.md`](references/evidence-and-report.md)：

| 档位 (`mode`) | 适用场景 | 路由与配额 (`budgetCap`) |
|---|---|---|
| `lightweight` | 用户指定或中低风险小范围定向审查 | 1 个对口通道，单元上限 `<= 6` |
| **`standard`（默认）** | **常规高风险模块 / PR 审查** | **2–3 个不同证据通道（默认单分区），单元上限 `<= 10`** |
| `full` | 资金、跨边界授权、不可逆持久化或用户显式指定 | 2–5 个证据通道稀疏路由，单元上限 `<= 20` |
| `claim-verification` | 复核已有结论（纯快通道） | 不跑阶段一，默认 `<= 6`；专属结论 `CLAIM CONFIRMED` / `CLAIM REFUTED` / `CLAIM INCONCLUSIVE`（禁 `APPROVE`），见 [`references/claim-verification.md`](references/claim-verification.md) |

混合双轨 `claim-verification + <mode>` 沿用主模式预算并为已有主张预留 30%–40%；Phase 5 授权修复与独立回归使用独立预算。PR / 模块审计结论严格按硬决策矩阵裁决（`NEEDS CHANGES` / `NEEDS DISCUSSION` / `APPROVE`），详见 [`references/evidence-and-report.md`](references/evidence-and-report.md)。

## 什么时候不该用

| 情况 | 用什么 |
|---|---|
| 改文案、调样式、单行修改 | 不用，直接改 |
| 目标明确、只有一条路径 | 一轮普通审查，或 `lightweight` |
| 已审过，只想复核某个具体点 | 用法二（纯 `claim-verification`：盲复现；否定时加第三人反证复核），不要重跑阶段一 |
| 日常功能上线前排雷、既想全面又要可控 | **`standard`（默认）** |
| 支付、权限、数据删除、资金结算 | **`full`**，值得这个成本 |
| 首次接触陌生代码库 | 先跑 `standard` 摸底，再对高危模块单独跑 `full` |

判断标准是**错了要付什么代价**。代价低的走轻量流程，并在覆盖账本说明跳过了什么。

## 已知局限

写清楚这些，比声称「更准」诚实。

- **不保证召回。** 视角只能覆盖它们想到的通道，想不到的仍然漏。
- **没有基准数据。** 本流程提高的是「结论可复核」和「覆盖可见」，不是已被证明的准确率提升。没有对照实验前不应这样宣称。
- **确定性检查只覆盖项目已有的检查。** 项目没写测试，第四阶段变不出测试。
- **状态机枚举验证的是抽象，不是代码。** 穷举只对提取出的状态机负责，反例必须回源复现；「枚举通过」不能写成「并发已验证无问题」。
- **退化到 `single-context-fallback` 时对抗性显著削弱。**
- **终稿反查核对记录、证据与结论是否一致，不重新判断问题是否成立。** 它能抓「报告写错了」和「严重度超过证据」，抓不到「该审的没审」。
- **「已排除」的门槛降低误删，不消除误删。** 它挡的是没有证据的否定；否定本身如果建立在读错的代码上，门槛拦不住。

## 文件

| 文件 | 作用 |
|------|------|
| [`SKILL.md`](SKILL.md) | 精简主入口：`触发与按需加载`、`五条铁律` |
| [`references/workflow.md`](references/workflow.md) | 执行规范：Phase 0–5 编排、路由、预算、熔断与数据/运行边界 |
| [`references/evidence-and-report.md`](references/evidence-and-report.md) | 证据与报告规范：字段、`evidenceType`、严重度、封闭四态机、降级与硬决策矩阵 |
| [`references/templates.md`](references/templates.md) | 可直接复制的 Phase 0–5 结构化交接、报告与回归表骨架 |
| [`references/claim-verification.md`](references/claim-verification.md) | 纯已有结论复核快通道规范与专属结论骨架（禁 `APPROVE`） |
| [`examples/sample-report.md`](examples/sample-report.md) | 一次真实审查的完整脱敏输出（附 v1.3.0 / v1.7.0 口径对照说明） |
| [`examples/fixture/`](examples/fixture/) + [`examples/fixture-expected.md`](examples/fixture-expected.md) | 冒烟测试：零依赖迷你项目，埋了 3 个真问题 + 1 个陷阱（若被提出应被否掉；不保证被提出），附期望产出 |
| `install.sh` / `install.ps1` | 一行安装脚本（位于代码仓库根目录，不随技能目录安装） |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | 最需要什么贡献、改流程时必须守住的三条 |
| [`LICENSE`](LICENSE) | MIT |

## 贡献

最有价值的贡献是**反例**：一个本该被审出来、但没审出来的案例，连同当时的输入。比改进提示词措辞有价值得多。反例和误报直接开 issue——仓库备了两个模板（missed-case / false-positive）。

修改流程时请守住三条，它们是这套方法成立的前提：

1. 复现者拿不到提出者的推理。
2. 被否定的发现须经第三位独立读者反证复核，且具备三类直接反证之一（目标不存在、完整静态确定性反证、可复现运行态直接反证）方可进「已排除」。
3. 输出里必须区分「查了没问题」和「没查」。

## 许可

采用 MIT 许可证，见 `LICENSE`。
