# 交接与报告模板

按需加载本页。以下骨架用于统一各阶段交接边界与报告结构，字段名与枚举严格对齐 [四轮工作流程](workflow.md) 与 [证据与报告](evidence-and-report.md)。纯 `claim-verification` 精简模板见 [claim-verification.md](claim-verification.md)。

## Phase 0 · 准备与冻结上下文

```yaml
question: "<本次要回答的核心审查问题>"
inScope: ["<路径或模块>"]
outOfScope: ["<明确排除项>"]
invariants: ["<必须满足的行为不变量，无则写 none>"]
requiredEvidence: ["<支撑 complete 终态所必需的检查或证据>"]
risk: high | medium | low
mode: lightweight | standard | full | claim-verification  # 重路由记 initial -> final；双轨记 claim-verification + <mode>
budgetCap: { maxUnits: 10, maxExpansionRounds: 1 }
partitions: ["<默认单分区；独立子系统才拆分>"]
routing: ["<实际分派的证据通道>"]
contextPack:  # 准备阶段冻结只读，禁止阶段一回写新发现或异常堆栈
  coordinates: ["<路径:行段 / file#section / yaml.key.path / Schema / 测试位置>"]
  baselineChecks:
    - cmd: "<准备前低成本确定性命令>"
      exitCode: 0  # 允许记录范围外既有基线非零退出码（outOfScopeBaseline: true），不误判为 blocked/NEEDS CHANGES
      outOfScopeBaseline: false
      rawSummary: "<原始输出摘要>"
```

## Phase 1 · 取证派发与输出骨架

**派发简包：**
```yaml
role: phase1-acquirer
perspective: "<契约与边界 | 数据与持久化 | 安全与权限 | 状态与并发 | 资源与环境 | 运行事实>"
question: "<同 Phase 0>"
scopeAndBoundaries: { inScope: ["..."], outOfScope: ["..."], permissions: "<只读/DB 授权边界>" }
contextPack: "<冻结只读基线>"
```

**输出骨架：**
```yaml
perspective: "<视角名>"
candidates:  # 须具具体 where、纯客观 what 与最小客观 trigger；纯猜测入 coverage.uncovered
  - id: C1
    where: "<path:start-end | file#section | yaml.key.path>"
    what: "<纯客观行为断言，严禁严重度、定性词或臆测后果>"
    trigger: "<最小客观触发前置条件：输入/状态/交错时序/配置开关，禁定性措辞>"
    evidence: "<源码片段 / 获准查询原始输出 / 命令与退出码>"
    affected: "<可观察受影响方；未确证写 影响待确认>"
    severity: high | medium | low | suggestion
    evidenceType: runtime_observed | static_proof | hypothesis
    relatedInvariants: ["<可选：不变量编号>"]
coverage:
  readFiles: ["<已读路径:行段>"]
  skipped: [{ target: "<未读目标>", reason: "<跳过原因>" }]
  invariantChecks: [{ invariant: "<不变量>", result: pass | fail | unverified, evidence: "<指针>" }]
  uncovered: [{ clue: "<未覆盖线索或纯猜测>", impact: "<潜在影响>" }]
```

**`what + trigger` 写法示例（反例 → 正例）：**
- ❌ 反例：`what: "严重越权漏洞，攻击者可窃取他人订单"` / `trigger: "恶意用户构造请求即可"`
- ✅ 正例：`what: "GET /orders/:id 仅校验登录态，未比对 order.userId 与 session.userId 即返回订单记录"` / `trigger: "已登录用户 A 传入归属用户 B 的有效 orderId"`

## Phase 2 · 盲复现派发与记录

**盲复现派发包（严禁附带提出者推理、`affected`、`severity`、`relatedInvariants` 及共享板/父历史）：**
```yaml
role: phase2-reproducer
scopeAndBoundaries: { inScope: ["..."], outOfScope: ["..."], permissions: "<只读/DB 授权边界>" }
toolCap: { maxReadOrSearch: 15, maxDeterministicCmds: 3 }
claim:
  id: C1
  where: "<path:start-end>"
  what: "<纯客观行为断言>"
  trigger: "<最小客观触发前置条件>"
  evidence: "<原始证据；复现者须独立核验上游守卫，不得盲信原命令>"
```

**复现记录：**
```yaml
id: C1
status: reproduced | refuted | inconclusive
evidenceType: runtime_observed | static_proof | hypothesis
note: "<实际读取的行、独立核验结果、命令退出码与原始输出>"
observedImpact: "<复现者独立判断的可观察后果>"
correctedWhat: "<可选：仅限同根因精确化微调>"
correctedTrigger: "<可选：独立核实后的最小客观触发条件>"
suggestedImprovement: "<可选：行为存在但确证无缺陷后果时的非缺陷改进建议>"
newCandidates:  # 可选：实质不同新缺陷另走复现（受 maxExpansionRounds = 1 约束）
  - { where: "<path:start-end>", what: "<纯客观断言>", trigger: "<最小客观触发>", evidence: "<客观证据>", estimatedSeverity: high | medium | low }
blocker: "<inconclusive 或影响待证必填：缺少的具体事实>"
validationPlan: "<inconclusive 或影响待证必填：可安全补证的角色与方法>"
```

## Phase 3 · 覆盖补查与第三人反证复核

**覆盖补查记录：**
```yaml
coverageSweep:
  uncoveredChecked: [{ clue: "<来自阶段一的 uncovered>", status: cleared | gap | deferred, evidence: "<证据或原因>" }]
  gaps: ["<确认存在但尚未覆盖的缺口与影响>"]
  newFindings: []  # 结构同 Phase 1 candidates；受单谱系 maxExpansionRounds = 1 约束
```

**第三人反证复核派发包（复核者既非提出者亦非复现者；严禁附带提出者推理与 `severity`）：**
```yaml
role: phase3-refutation-reviewer
scopeAndBoundaries: { inScope: ["..."], outOfScope: ["..."], permissions: "<只读/DB 授权边界>" }
originalClaim: { id: C1, where: "<path:start-end>", what: "<纯客观断言>", trigger: "<最小客观触发>", evidence: "<原始证据>" }
reproducerRecord: { status: refuted, note: "<复现记录>", evidence: "<复现反证>" }
```

**第三人反证复核记录：**
```yaml
refutationReview:
  - id: C1
    reviewerRole: third-party-independent | single-context-fallback
    verdict: still_refuted | overturned_with_proof | inconclusive_conflict
    evidence: "<三类直接反证之一或翻案实证>"
    reason: "<维持否定、翻案或判定冲突的依据>"
```

## Phase 4 · 独立终稿复核与完整版报告骨架

**独立终稿复核派发包（`standard`/`full` 存在任意确认 `high` 时必派；复核者既非提出者亦非复现者）：**
```yaml
role: phase4-final-reviewer
scopeAndBoundaries: { inScope: ["..."], outOfScope: ["..."], permissions: "<只读边界>" }
itemsToVerify:
  - { id: C1, proposedSeverity: high, where: "<path:start-end>", what: "<主张>", trigger: "<触发>", observedImpact: "<后果>", evidence: "<证据指针>" }
checkTargets: ["逐条回查原路径与行号", "核验四要素与严重度", "指出引用偏差或证据不足项"]
```

**完整版报告骨架（混合双轨亦使用本骨架，正文分节呈现轨道 A 与轨道 B；纯 `claim-verification` 见 [claim-verification.md](claim-verification.md) 且仅用 `CLAIM CONFIRMED | CLAIM REFUTED | CLAIM INCONCLUSIVE`）：**
```markdown
- **结论**：`APPROVE` | `NEEDS CHANGES` | `NEEDS DISCUSSION`（Phase 5 交付时列 `修前结论` / `交付结论`）
- **元信息**：`runStatus`: `complete` | `truncated` | `blocked` ｜ `mode`: `<mode / initial -> final / claim-verification + mode>` ｜ `isolationMode`: `isolated-subagents` | `single-context-fallback` ｜ 单元：`计划 <N> / 实派 <M>`（未派原因：`<原因或无>`）｜ `requiredEvidence`：`<已齐备 / 缺项>`
- **降级与限制说明**（仅在 `blocked` / `truncated` / `single-context-fallback` / `db-proxy-degraded` 时展开）：`<受限范围与影响>`

### 高/中危可执行摘要表
| 编号 | 状态 | 严重度 / 上界 | 位置 | 一句话后果 | 建议动作 |
|---|---|---|---|---|---|
| `C1` | `确认` / `存疑` / `未复核` | `high` / `medium` | `<path:line>` | `<可观察后果>` | `<修复 / 补证>` |

### 确认的问题
- **`C1` [high | medium | low]**（`evidenceType`）
  - **位置**：`<path:start-end>`
  - **受影响方与后果**：`<affected + observedImpact>`（潜在上界与补证条件：`<如有>`）
  - **触发条件**：`<trigger>`
  - **证据**：`<可复查指针与原始输出>`
  - **修复方向**：`<最小修复建议>`

### 存疑
- `<编号 | 位置 | potentialSeverityUpperBound | blocker | validationPlan>`

### 未复核
- `<编号 | 位置 | 估计严重度（如有） | 未复核理由>`

### 系统性缺陷
- `<缺陷模式与关联编号，保留各自独立条目>`

### 改进建议
- `<原始 suggestion 或源自已排除项的改进（标注 源自已排除项 C#）>`

### 已排除
- `<编号 | 原主张 | 直接反证类型与证据 | 第三人反查结论>`

### 确定性检查
- `<命令 | 退出码 | 关键结果 | 基线说明（含范围外既有失败标注）>`

### 终稿复核
- 复核者身份：`independent-final-reviewer` | `adjudicator-self-check` ｜ 核对条数：`<K>` ｜ 引用修正数：`<R>` ｜ 实质退回/降级数：`<D>`（缺独立复核时写明原因）

### 覆盖账本
| 范围 / 不变量 / 必需证据 | 状态 | 证据指针或未覆盖原因 | 对结论的影响 |
|---|---|---|---|
| `<项>` | `已查-通过` / `已查-发现问题` / `未覆盖` | `<路径/命令或阻塞原因>` | `<影响说明>` |
```

## Phase 5 · 授权修复回归表骨架

```markdown
### 修复与独立回归验证（`修前 -> 修后`）
| 编号 | 修前严重度与证据指针 | 修复改动 | 回归验证者 | 回归结果 | 验证证据 |
|---|---|---|---|---|---|
| `C1` | `high`（`<修前冻结证据指针>`） | `<文件与改动摘要>` | `independent-verifier` / `coordinator` | `verified` / `failed` / `blocked` | `<测试/命令/复现对比输出>` |
```
