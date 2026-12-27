# 证据、严重度与报告

本页定义交接字段、严重度分级、四态状态转移与报告结论矩阵。标准 YAML/Markdown 骨架见 [交接与报告模板](templates.md)。

## 证据与交接字段

取证记录按**候选级**与**单元覆盖级**两层分离，避免覆盖清单随单条候选重复膨胀：

- **候选级**：`id`、`where`（路径与行段）、`what`（纯客观行为断言，不含严重度词、定性结论或臆测后果）、`evidence`（源码片段、获准查询及结果、命令及退出码，禁止夹带解释性推论）、`affected`（角色、数据或调用方的可观察影响，未确证写「影响待确认」）、`conditions`（数据、时序、配置等前置条件）、`severity`、`evidenceType`、`relatedInvariants`（可选，仅引用编号）。
- **`evidenceType` 消费规则**（替代旧版 `confidence`）：`runtime_observed`（实测、命令或获准查询直接观察，可支撑确认或确定性反证）、`static_proof`（完整调用链、Schema、迁移或类型/编译规则构成的闭合推导，可支撑静态确认或静态反证，但须注明运行态未观测）、`hypothesis`（局部线索或未闭合推理，不得直接「确认」；无具体 `where` 与可验证触发假设的纯猜测不立候选，直接记入单元 `uncovered`）。
- **单元覆盖级**：`readFiles`、`skipped`、`invariantChecks`、`uncovered`（统一汇入覆盖补查与覆盖账本）。

复现与反查交接字段如下：

- **复现记录**：`status`（`reproduced` | `refuted` | `inconclusive`）、`note`（实际读取的行、命令与原始结果）、`observedImpact`（独立判断的可观察后果）、`correctedWhat`（仅限同一缺陷的措辞或边界微调）、`correctedConditions`、`newCandidate`（可选；若发现实质不同的新缺陷，必须另立 `newCandidate` 重走独立复现，不得借 `correctedWhat` 绕过）、`blocker`（缺少的具体事实）与 `validationPlan`（可安全补证的角色与方法，`inconclusive` 必填）。
- **覆盖补查记录**：`uncoveredChecked`、`gaps`、`newFindings`（补出的新主张执行相同证据标准，在 `maxExpansionRounds = 1` 内进入阶段二复现）。
- **第三人反证复核记录**：`reviewerRole`（明确为既非提出者亦非复现者的第三位独立读者）、`verdict`（`still_refuted` | `overturned_with_proof` | `inconclusive_conflict`）、`evidence`、`reason`。

## 严重度

先按可观察后果分级，再用影响面、可恢复性和触发可能性决定同档优先级。已验证的实际触发条件与后果以独立复现结果为准。现实可达的稀有条件（如竞态窗口、边界日期、特定合法数据组合）本身不降低后果等级；若前提需已突破更高信任边界（如已获 root/DBA/管理员权限）或上游存在强制拦截导致路径不可达，按实际可达成后果降级或归为 `suggestion`。

| 等级（`severity`） | 判据 |
|---|---|
| `high` | 确证的跨租户、PII、凭证或资金等高敏未授权读写、提权或泄露。全量或大范围不可用。核心业务、资金或历史数据的丢失或不可自动恢复的损坏（即便局部，若需人工回填/重算或无法回滚仍属 `high`）。普遍影响且已持久化、无法回滚的错误结果。 |
| `medium` | 局部可恢复的崩溃、错误结果或数据不一致。非核心数据可低成本人工订正的局部持久化错误。公开或低敏非私密信息的未授权读。误导性成功或失败反馈（如更新零行掩盖授权或持久化失败）。 |
| `low` | 可观察、局部、轻微且可逆，未触及安全边界或持久化数据正确性（含极低敏边缘信息暴露）。 |
| `suggestion` | 改进建议。当前无可观察错误结果，仅改善可维护性、纵深防御、内部流程或健壮性。确认最终状态正确且不会掩盖失败的幂等空操作亦属此类。 |

前端暴露且后端确实拒绝、无敏感数据时，按实际可观察后果判定严重度或 `suggestion`。对影响面或可恢复性证据不足的缺陷，执行**下界确认 + 上界标注**：已确证达到 `medium` 或 `low` 门槛、仅不确定是否升级为 `high` 时，保留在「确认的问题」按已确证下界定级，并注明潜在影响上界与待补证条件；仅当连最低缺陷门槛都无法确证时，才整体列为「存疑」。

## 四态判定与状态转移

按流程状态硬切分四态，消除「存疑」与「未复核」重叠：

- **确认**：具备受影响方、触发条件、可观察结果和可复核证据（`runtime_observed` 或完整 `static_proof`）。可以没有确认项。
- **存疑**：**已执行独立复现或第三人反证复核**，但复现条件不足、行为已确认而影响待证、或第三人复核存在未解冲突。存疑不使用正式严重度，但必填 `potentialSeverityUpperBound`、`blocker` 和 `validationPlan`。
- **未复核**：**尚未执行独立复现**（因低优先级按价值跳过、`budgetCap` 限流或权限中断未派发）。须写明未复核原因；如列严重度，须标为估计严重度。证据不足不构成对主张的否定。
- **已排除**：须经**第三位独立读者**反证复核，且具备以下直接反证之一：① 目标路径/符号/接口确实不存在；② 完整静态确定性反证（闭合调用链、Schema 约束、编译/类型系统直接证伪）；③ 可复现的运行态确定性反证（查询、测试、命令输出）。禁止仅凭局部代码猜测或前一位复现者结论排除。引用指错时先查真正位置；行为轻微或不值得修不得据此排除，应按实际后果降级。
- **单上下文回退覆盖规则（`single-context-fallback`）**：隔离不可用时，高危主张须具备确定性证据（`runtime_observed`，或目标不存在/编译与类型直接证伪等硬反证）方可定为「确认」或「已排除」（以换入口复查 + 确定性反证作为降级排除路径，并明示无独立第三人）；否则一律降为「存疑」（触发 `NEEDS DISCUSSION`）。

| 复现 / 反查结果 | 终稿状态 | 处理规则 |
|---|---|---|
| `reproduced`（具缺陷后果） | **确认** | 按已确证下界定级；影响上界未证时标明潜在上界与补证条件 |
| 原主张本身为 `suggestion` 且复现成立 | **改进建议** | 直接入改进建议节，不入已排除 |
| 原主张为缺陷（`high`/`medium`/`low`），复现者否定缺陷后果并拟降为 `suggestion` | **已排除** + **改进建议** / **存疑** | 须经阶段三第三位独立读者以直接反证确认无缺陷后果后，原主张方可入已排除并转改进建议；否则归存疑 |
| `reproduced`（行为复现但影响待证） | **存疑** | 必填 `potentialSeverityUpperBound`、`blocker`、`validationPlan` |
| `inconclusive` | **存疑** | 必填 `potentialSeverityUpperBound`、`blocker`、`validationPlan` |
| `refuted` + 第三人 `still_refuted`（具三类直接反证之一） | **已排除** | 保留原主张、直接反证与第三人反查结论 |
| `refuted` + 第三人 `overturned_with_proof` | **确认** / **存疑** | 交阶段四核验确认四要素：齐备则确认；缺要素时仅允许按 `validationPlan` 做一次定向补证，仍不齐备直接归存疑，严禁回环重走反证复核 |
| `refuted` + 第三人 `inconclusive_conflict`（或未完成第三人复核） | **存疑** | 终止震荡不再回派；记录冲突点、潜在上界与补证方法 |
| 复现产出 `newCandidate` | 按新候选走四态 / 耗尽则**未复核** | 在 `maxExpansionRounds = 1` 与 `budgetCap` 内另走独立复现并按四态定性（不得借 `correctedWhat` 绕过）；若轮次或预算耗尽则直接记为未复核（高危触发 `truncated` 与 `NEEDS DISCUSSION`） |
| 未派发独立复现（跳过 / 限流 / 中断） | **未复核** | 写明未复核原因与可选估计严重度 |

## 报告格式与结论矩阵

报告头必填：`runStatus`（`complete` | `truncated` | `blocked`）、`mode`（重路由记 `initial -> final`；混合双轨记 `claim-verification + <lightweight|standard|full>`）、`isolationMode`（`isolated-subagents` | `single-context-fallback`）、计划单元数、实际派发数、未派原因、`requiredEvidence` 达成概况，以及独立性降级说明（含 `single-context-fallback` 或主代理 `READ ONLY` 代跑 DB 查询时的受限范围，如有）。纯单条复核采用 `claim-verification` 精简骨架，混合双轨采用完整版报告骨架并在正文分节呈现「已有主张复核」与「盲区独立取证」（见 [templates.md](templates.md)）。单上下文回退须在报告头与受影响高危项明示独立性限制。

首句给出结论标签，严格执行以下**硬性结论决策矩阵**：

| 条件 | 允许/强制结论标签 |
|---|---|
| 存在未修复的 `high` 或 `medium` 确认项 | 必须 `NEEDS CHANGES` |
| 无未修复 `high`/`medium` 确认项，但 `runStatus` 为 `blocked`/`truncated`，或存在影响结论的高危「存疑」/「未复核」 | 禁止 `APPROVE`，必须 `NEEDS DISCUSSION` |
| `runStatus = complete`，无未修复 `high`/`medium` 确认项，且无影响结论的高危存疑/未复核 | 允许 `APPROVE`（可附 `low` 与 `suggestion`） |
| 用户授权修复且 Phase 5 独立回归验证通过 | 同时标明 `修前结论` 与 `交付结论`（如 `APPROVE (after verified fixes)`） |

按范围使用下列条目，空节可合并简述：

| 条目 | 内容 |
|---|---|
| 确认的问题 | 按严重度列编号、受影响方、可观察结果、触发条件、位置、`evidenceType`、证据、潜在上界（如有）与修复方向。已授权修复时区分修前证据与修后验证结果。 |
| 存疑 | 类型、位置、`potentialSeverityUpperBound`、`blocker`、`validationPlan`。 |
| 未复核 | 位置、估计严重度（如有）、未复核理由。 |
| 系统性缺陷 | 标注同一缺陷模式与关联编号，保留各自独立的故障条目。 |
| 改进建议 | 无实际缺陷的 `suggestion` 增益及其上下文。 |
| 已排除 | 原主张、直接反证类型与证据、第三人反查结论。 |
| 确定性检查 | 命令、退出码、关键结果与必要基线差异。 |
| 终稿复核 | **最小可审计要素**：复核者身份（独立新读者 vs 裁决者自查）、核对条目数、引用修正数、实质退回/降级数；缺失时注明原因。 |
| 覆盖账本 | **最小可审计要素**：逐项对照 `inScope`、`invariants` 与 `requiredEvidence`，分别列明已查范围/证据/结论，以及未查通道/不变量/运行环境、原因和对结论的影响。 |

`runStatus` 严格对照准备阶段 `requiredEvidence` 判定：范围与必需证据齐备为 `complete`；因时间或 `budgetCap` 未完成必需项为 `truncated`；因权限、环境或外部依赖无法获得必需证据为 `blocked`（同时有截断因素时优先标 `blocked`）。未完成时须写清阻塞点、已完成部分、受影响结论与安全补法。
