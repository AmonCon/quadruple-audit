# 证据、严重度与报告

本页是交接字段、严重度分级、封闭四态机、`single-context-fallback`、`runStatus` 与硬性结论决策矩阵的唯一规范源。标准 YAML/Markdown 骨架见 [交接与报告模板](templates.md)。

## 证据与交接字段

取证记录按**候选级**与**单元覆盖级**两层分离，避免覆盖清单随单条候选重复膨胀：

- **候选级**：
  - `id`、`where`（路径与行段；非代码支持 `file#section` 或 `yaml.key.path`）。
  - `what`：纯客观行为断言，严禁含严重度词、定性结论或臆测后果。
  - `trigger`：最小客观触发前置条件（输入、状态、交错时序、配置开关），严禁定性措辞或臆测影响。
  - `evidence`：源码片段、获准查询及结果、命令及退出码，严禁夹带解释性推论。
  - `affected`：角色、数据或调用方的可观察影响，未确证写「影响待确认」。
  - `severity`、`evidenceType`、`relatedInvariants`（可选，仅引用编号）。
- **`evidenceType` 消费规则**：
  - `runtime_observed`：实测、命令或获准查询直接观察，可支撑确认或确定性反证。
  - `static_proof`：完整调用链、Schema、迁移、跨文档契约矛盾或类型/编译规则构成的闭合推导，可支撑静态确认或静态反证（须注明 `运行态未观测`）。
  - `hypothesis`：局部线索或未闭合推理，不得直接「确认」；无具体 `where` 与可验证触发条件的纯猜测不立候选，直接记入单元 `uncovered`。
- **单元覆盖级**：`readFiles`、`skipped`、`invariantChecks`、`uncovered`（统一汇入覆盖补查与覆盖账本）。
- **复现记录**：
  - 核心：`status`（`reproduced` | `refuted` | `inconclusive`）、`evidenceType`、`note`（实际读取的行、命令与原始输出）、`observedImpact`（独立判断的可观察后果）。
  - 微调与衍生：`correctedWhat`（仅同根因微调）、`correctedTrigger`、`suggestedImprovement`（行为存在但确证无缺陷后果时附改进建议）、`newCandidates`（数组，含 `where`/`what`/`trigger`/`evidence`/`estimatedSeverity`，实质新缺陷另走复现）。
  - 阻塞：`blocker`、`validationPlan`（`inconclusive` 或影响待证必填）。
- **覆盖补查记录**：`uncoveredChecked`、`gaps`、`newFindings`（结构同阶段一候选）。
- **第三人反证复核记录**：`reviewerRole`（`third-party-independent` | `single-context-fallback`）、`verdict`（`still_refuted` | `overturned_with_proof` | `inconclusive_conflict`）、`evidence`、`reason`。

## 严重度

- 先按可观察后果分级，再用影响面、可恢复性与触发可能性决定同档优先级；实际触发条件与后果以独立复现为准。
- 现实可达的稀有条件（竞态窗口、边界日期、合法数据组合）不降低后果等级；若前提需突破更高信任边界（如已获 root/DBA/管理员权限）或上游存在强制拦截导致路径不可达，按实际可达成后果降级或归为 `suggestion`。
- 前端暴露且后端确实拒绝、无敏感数据时，按实际可观察后果定级或归为 `suggestion`。
- **下界确认 + 上界标注**：已确证达到 `medium` 或 `low` 门槛、仅不确定是否升 `high` 时，保留在「确认的问题」按已确证下界定级，并标明潜在影响上界与补证条件；仅当连最低缺陷门槛都无法确证时才整体列为「存疑」。

| 等级（`severity`） | 判据 |
|---|---|
| `high` | 确证的跨租户、PII、凭证或资金等高敏未授权读写、提权或泄露；全量或大范围不可用；核心业务、资金或历史数据丢失或不可自动恢复的损坏（局部但需人工回填/重算或无法回滚仍属 `high`）；普遍影响且已持久化、无法回滚的错误结果。 |
| `medium` | 局部可恢复的崩溃、错误结果或数据不一致；非核心数据可低成本人工订正的局部持久化错误；公开或低敏非私密信息未授权读；误导性成功或失败反馈（如更新零行掩盖授权或持久化失败）。 |
| `low` | 可观察、局部、轻微且可逆，未触及安全边界或持久化数据正确性（含极低敏边缘信息暴露）。 |
| `suggestion` | 改进建议。当前无可观察错误结果，仅改善可维护性、纵深防御、内部流程或健壮性；确认最终状态正确且不掩盖失败的幂等空操作亦属此类。 |

## 四态判定与状态转移

缺陷主张严格封闭划分为四态：`确认` | `存疑` | `未复核` | `已排除`。「改进建议」为独立非缺陷节，仅收录复现成立的原始 `suggestion` 项，以及从已排除缺陷项提炼的非缺陷改进（须标注 `源自已排除项 C#`）。

- **确认**：具备受影响方、触发条件、可观察结果和可复核证据（`runtime_observed` 或完整 `static_proof`）。可以没有确认项。
- **存疑**：已执行独立复现或第三人反证复核，但复现条件不足、行为已确认而影响待证、或第三人复核存在未解冲突。不使用正式严重度，必填 `potentialSeverityUpperBound`、`blocker`、`validationPlan`。
- **未复核**：尚未执行独立复现（跳过、限流或权限中断）。须写明未复核原因；如列严重度，须标为估计严重度。证据不足不构成对主张的否定。
- **已排除**：须经第三位独立读者反证复核，且具备以下三类直接反证之一：① 目标路径/符号/接口确实不存在；② 完整静态确定性反证（闭合调用链、Schema 约束、编译/类型系统直接证伪）；③ 可复现的运行态确定性反证（查询、测试、命令输出）。引用指错时先查真正位置；行为轻微不得据此排除，应按实际后果降级。
- **`single-context-fallback` 规范规则**：
  - 排除侧：无隔离时，`high` 与 `medium` 主张均**禁止主观自排**；必须换入口复查并具备上述三类确定性反证之一方可降级排除（并明示无独立第三人），否则归入「存疑」。
  - 确认侧：`high` 确认须具备 `runtime_observed`，或在运行态未授权时具备换入口核实的闭合 `static_proof`（同时标注 `运行态未观测` 与 `单上下文降级`）；局部推理或 `hypothesis` 一律归入「存疑」，禁止 `APPROVE`（若无未修复 `high`/`medium` 确认项，则判 `NEEDS DISCUSSION`）。

| 复现 / 反查结果 | 终稿状态 | 处理规则 |
|---|---|---|
| `reproduced`（具缺陷后果） | **确认** | 按已确证下界定级；影响上界未证时标明潜在上界与补证条件 |
| 缺陷主张，复现者（盲于原 `severity`）认定行为存在但确证无缺陷后果 → `status: refuted`（附直接反证）+ 可选 `suggestedImprovement` | **已排除**（+ **改进建议**） / **确认** / **存疑** | 触发阶段三第三人反证复核：`still_refuted`（具三类直接反证之一）→ 原缺陷入**已排除**，可选 `suggestedImprovement` 入**改进建议**并标注 `源自已排除项 C#`；`overturned_with_proof` → 走统一确认四要素核验（齐备→**确认**；缺要素→至多一次定向 `validationPlan` 补证，仍缺→**存疑**；禁回环）；`inconclusive_conflict` → **存疑**（终止震荡） |
| `reproduced`（行为复现但影响待证） | **存疑** | 必填 `potentialSeverityUpperBound`、`blocker`、`validationPlan` |
| `inconclusive` | **存疑** | 必填 `potentialSeverityUpperBound`、`blocker`、`validationPlan` |
| `refuted` + 第三人 `still_refuted`（具三类直接反证之一） | **已排除** | 保留原主张、直接反证类型与证据、第三人反查结论 |
| `refuted` + 第三人 `overturned_with_proof` | **确认** / **存疑** | 交阶段四核验确认四要素：齐备则**确认**；缺要素仅允许按 `validationPlan` 做一次定向补证，仍不齐备归**存疑**，严禁回环重走反证复核 |
| `refuted` + 第三人 `inconclusive_conflict`（或未完成第三人复核） | **存疑** | 终止震荡不再回派；记录冲突点、潜在上界与补证方法 |
| 原始 `suggestion` 主张：`reproduced` / 采纳 | **改进建议** | 直接入「改进建议」节，不入「已排除」 |
| 原始 `suggestion` 主张：`refuted` | **已排除** | 由裁决者核验反证或交第三人批量复核后入「已排除」 |
| 原始 `suggestion` 主张：`inconclusive` | **存疑建议** | 记入「改进建议」或附注，不阻断 `APPROVE` |
| 复现产出 `newCandidates` | 按新候选走四态 / 超限则**未复核** | 在 `maxExpansionRounds = 1` 与 `budgetCap` 内另走独立复现；超限或耗尽直接记为**未复核**（若 `estimatedSeverity: high`，触发 `truncated` 并禁止 `APPROVE`（若无未修复 `high`/`medium` 确认项，则判 `NEEDS DISCUSSION`）） |
| 未派发独立复现（跳过 / 限流 / 中断） | **未复核** | 写明未复核原因与估计严重度（如有）；高危未复核禁止 `APPROVE`（若无未修复 `high`/`medium` 确认项，则判 `NEEDS DISCUSSION`） |

## 统一 `runStatus` 定义

- `complete`：准备阶段全部 `requiredEvidence` 已达成，且全部必做 `high` 主张（含拆包后的合并成员与有效 `newCandidates`/`newFindings`）、其必做阶段三第三人反证复核、以及必做阶段四独立终稿复核（`full` 必做，`standard` 存在任意确认 `high` 时必做）均已完成。
- `truncated`：未受权限或环境阻断，但因 `budgetCap`、`maxExpansionRounds`、单单元工具上限或早停熔断导致上述任意必做项未完成。
- `blocked`：因权限、环境、凭证、核心源码不可达或外部依赖缺失导致无法获取必需证据（与 `truncated` 同时存在时优先标 `blocked`）。

## 硬性结论决策矩阵与报告层级

### PR / 模块审计结论矩阵（`lightweight` / `standard` / `full` / 混合双轨）

| 条件 | 强制结论标签 |
|---|---|
| 存在任意未修复的 `high` 或 `medium` 确认项（即便同时 `blocked`/`truncated` 或存在高危「存疑」/「未复核」） | **必须 `NEEDS CHANGES`**（并在报告头注明 `runStatus` 与限制） |
| 无未修复 `high`/`medium` 确认项，且 `runStatus` 为 `blocked`/`truncated`，或存在影响结论的高危「存疑」/「未复核」 | **禁止 `APPROVE`，必须 `NEEDS DISCUSSION`** |
| `runStatus = complete`，无未修复 `high`/`medium` 确认项，且无影响结论的高危「存疑」/「未复核」 | **允许 `APPROVE`**（可附 `low` 与 `suggestion`） |
| 已授权 Phase 5 修复（同时输出 `修前结论` 与 `交付结论`） | 目标 `high`/`medium` 全部修复并经独立回归验证通过、无新增未修复 `high`/`medium` 且无阻塞缺口 → `APPROVE (after verified fixes)`；部分修复或回归失败 → `NEEDS CHANGES`；回归受阻 → `NEEDS DISCUSSION` |

### 纯 `claim-verification` 专属结论（严禁输出 `APPROVE`）

- `CLAIM CONFIRMED`：待复核主张经独立复现确认成立（或经第三人翻案且确认四要素齐备）。
- `CLAIM REFUTED`：待复核主张经第三人直接反证维持否定（若顺带发现其他未核实高危线索，须在「覆盖与降级」单独列出并建议另启审查，不将原主张改判为存疑）。
- `CLAIM INCONCLUSIVE`：主张存疑、受阻或缺少必需验证。

多条主张并查时逐条标注结论，总标题按最严重结果汇总：`CLAIM CONFIRMED > CLAIM INCONCLUSIVE > CLAIM REFUTED`。

### 报告层级与紧凑原则

- **固定节序**：`结论 + 高/中危可执行摘要表 → 确认的问题 → 存疑 → 未复核 → 系统性缺陷 → 改进建议 → 已排除 → 确定性检查 → 终稿复核 → 覆盖账本`（空节可合并简述）。
- **报告头紧凑原则**：`runStatus = complete` 且无降级时报告头保持紧凑；仅在出现 `blocked` / `truncated` / `single-context-fallback` / `db-proxy-degraded` 时在顶部展开降级与限制详情。

| 条目 | 内容要求 |
|---|---|
| 高/中危可执行摘要表 | 汇总全部确认及影响结论的高/中危条目（编号、状态、严重度、位置、一句话后果、动作），置于结论后便于快速决策。 |
| 确认的问题 | 按严重度列编号、受影响方、可观察结果、触发条件、位置、`evidenceType`、证据、潜在上界（如有）与修复方向。 |
| 存疑 | 类型、位置、`potentialSeverityUpperBound`、`blocker`、`validationPlan`。 |
| 未复核 | 位置、估计严重度（如有）、未复核理由。 |
| 系统性缺陷 | 标注同一缺陷模式与关联编号，保留各自独立条目。 |
| 改进建议 | 原始 `suggestion` 与源自已排除缺陷项的改进（标注 `源自已排除项 C#`）。 |
| 已排除 | 原主张、直接反证类型与证据、第三人反查结论。 |
| 确定性检查 | 命令、退出码、关键输出与基线说明（含范围外既有基线失败说明）。 |
| 终稿复核 | 复核者身份（独立新读者 vs 裁决者自查）、核对条数、引用修正数、实质退回/降级数；缺独立复核时写明原因。 |
| 覆盖账本 | 逐项对照 `inScope`、`invariants` 与 `requiredEvidence`，列明已查证据/结论与未查原因/影响。 |
