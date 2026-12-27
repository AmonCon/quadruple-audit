# 交接与报告模板

按需加载本页。以下骨架仅用于统一各阶段交接边界与报告结构，宿主无关，字段名与枚举严格对齐 [四轮工作流程](workflow.md) 与 [证据与报告](evidence-and-report.md)。

## 准备与冻结上下文

```yaml
question: "<本次要回答的核心审查问题>"
inScope: ["<路径或模块>"]
outOfScope: ["<明确排除项>"]
invariants: ["<必须满足的行为不变量，无则写 none>"]
requiredEvidence: ["<支撑 complete 终态所必需的检查或证据>"]
risk: high | medium | low
mode: lightweight | standard | full | claim-verification  # 重路由记 initial -> final；混合双轨记 claim-verification + <lightweight|standard|full>
budgetCap: { maxUnits: 10, maxExpansionRounds: 1 }
partitions: ["<默认单分区；独立子系统才拆分>"]
routing: ["<实际分派的证据通道，如 契约与边界 / 数据与持久化>"]
contextPack:  # 准备阶段冻结只读，禁止阶段一回写新发现或异常堆栈
  coordinates: ["<路径:行段 / 调用点 / Schema / 迁移 / 测试位置>"]
  baselineChecks: [{ cmd: "<准备前已执行命令>", exitCode: 0, rawSummary: "<原始结果摘要>" }]
```

## 阶段一 · 取证与覆盖

```yaml
perspective: "<契约与边界 | 数据与持久化 | 安全与权限 | 状态与并发 | 资源与环境 | 运行事实>"
candidates:  # 仅放具备具体 where 与纯客观事实 what 的候选；纯猜测进 coverage.uncovered
  - id: C1
    where: "<path:start-end>"
    what: "<纯客观行为断言：在何条件下执行何行为；严禁含严重度、定性词或臆测后果>"
    evidence: "<源码片段 / 获准查询与脱敏结果 / 命令与退出码>"
    affected: "<可观察受影响方；未确证写 影响待确认>"
    conditions: "<前置数据、时序或配置条件>"
    severity: high | medium | low | suggestion
    evidenceType: runtime_observed | static_proof | hypothesis
    relatedInvariants: ["<可选：关联的不变量编号>"]
coverage:
  readFiles: ["<已读路径:行段>"]
  skipped: [{ target: "<未读目标>", reason: "<跳过原因>" }]
  invariantChecks: [{ invariant: "<不变量>", result: pass | fail | unverified, evidence: "<指针>" }]
  uncovered: [{ clue: "<未覆盖线索或纯猜测>", impact: "<潜在影响>" }]
```

## 阶段二 · 盲复现派发与记录

**派发包（禁附提出者推理、`affected`、`conditions`、`severity` 及共享板/父历史摘要）：**
```yaml
scopeAndBoundaries: { inScope: ["..."], outOfScope: ["..."], permissions: "<只读/DB 授权边界>" }
claim: { id: C1, where: "<path:start-end>", what: "<纯客观行为断言>", evidence: "<原始证据/可重跑命令>" }
```
**复现记录：**
```yaml
id: C1
status: reproduced | refuted | inconclusive
note: "<实际读取的行、重跑命令、退出码与原始输出>"
observedImpact: "<复现者独立判断的可观察后果>"
correctedWhat: "<可选：仅限同根因精确化微调>"
correctedConditions: "<可选：独立核实后的前置条件>"
newCandidate: { where: "<path:start-end>", what: "<纯客观断言>", evidence: "<客观证据>" }  # 可选：实质新缺陷须另走复现
blocker: "<inconclusive 或影响待证必填：缺少的具体事实>"
validationPlan: "<inconclusive 或影响待证必填：可安全补证的人与方法>"
```

## 阶段三 · 覆盖补查与第三人反证复核

```yaml
coverageSweep:
  uncoveredChecked: [{ clue: "<来自阶段一的 uncovered>", status: cleared | gap | deferred, evidence: "<证据或原因>" }]
  gaps: ["<确认存在但尚未覆盖的缺口与影响>"]
  newFindings: []  # 结构同阶段一 candidates；仅做一轮阶段二复现（maxExpansionRounds = 1）
refutationReview:  # 隔离可用时必须由第三位独立读者执行（既非提出者亦非复现者）
  - id: C1
    reviewerRole: third-party-independent | single-context-fallback
    verdict: still_refuted | overturned_with_proof | inconclusive_conflict
    evidence: "<独立核对的代码/命令/查询反证或翻案实证>"
    reason: "<维持否定、翻案或判定冲突的依据>"
```

## 阶段四 · 报告头与审计要素

**完整版报告头与终稿审计节（混合双轨亦使用本骨架，正文分节呈现已有主张复核轨道与盲区独立取证轨道）：**
```markdown
- **结论**：`APPROVE` | `NEEDS CHANGES` | `NEEDS DISCUSSION`（授权修复验证通过时区分：`修前结论` / `交付结论`）
- **元信息**：`runStatus`: `complete` | `truncated` | `blocked` ｜ `mode`: `<initial -> final | claim-verification + lightweight|standard|full>` ｜ `isolationMode`: `isolated-subagents` | `single-context-fallback`
- **单元统计**：计划 `<N>` / 实际派发 `<M>` / 未派原因：`<原因或无>` ｜ `requiredEvidence` 达成：`<已齐备 / 缺项>`
- **独立性降级说明**（如有）：`<single-context-fallback 限制说明 / 主代理 READ ONLY 代跑 DB 查询独立性降级说明>`

### 终稿复核
- 复核者身份：`独立新读者` | `裁决者自查` ｜ 核对条数：`<K>` ｜ 引用修正数：`<R>` ｜ 实质退回/降级数：`<D>`（缺失独立复核时写明原因）

### 覆盖账本
| 范围 / 不变量 / 必需证据 | 状态 | 证据指针或未覆盖原因 | 对结论的影响 |
|---|---|---|---|
| `<项>` | `已查-通过` / `已查-发现问题` / `未覆盖` | `<路径/命令或阻塞原因>` | `<影响说明>` |
```
**`claim-verification` 精简版骨架（仅用于纯已有结论复核；混合双轨使用上方完整版骨架）：**
```markdown
- **结论**：`<APPROVE | NEEDS CHANGES | NEEDS DISCUSSION>`（一句话直接回答待复核主张是否成立）
- **元信息**：`runStatus` / `mode: claim-verification` / `isolationMode` / 单元统计 / `requiredEvidence` 达成
- **原主张与盲复现**：原主张（`where`/`what`）→ 独立复现 `status`、`observedImpact`、实测证据
- **第三人反证复核**（仅 `refuted` 时必填）：`verdict`、直接反证与依据
- **覆盖与隔离限制**：相关调用链已查/未查范围、单上下文或 DB 代跑降级说明（如有）
```
