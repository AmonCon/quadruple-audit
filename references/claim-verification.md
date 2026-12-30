# 已有结论独立复核（`claim-verification`）

用于**纯已有结论复核**（不跑阶段一），默认 `<= 6` 单元。需严重度细分或复杂冲突细则时补读 [evidence-and-report.md](evidence-and-report.md)。

## 1. 准入门禁

- 缺 `where` 或原始 `evidence` 时，先做一次**纯坐标定位**（只查位置与原代码，不推理）再进盲复现。
- 若同时要求排查其他盲区，切换双轨 `claim-verification + <mode>`，改读 [workflow.md](workflow.md) 与 [evidence-and-report.md](evidence-and-report.md)。

## 2. 盲复现派发

- 冷启动独立读者，仅传 `where`/`what`/`trigger`/`evidence` 与范围/权限边界；禁附原推理、`severity` 及父会话历史。
- 复现者须独立核验上游守卫与调用链，不盲信原命令；单单元软上限 `<= 15` 次读/检索或 `<= 3` 条命令，触限收口 `inconclusive` 并填 `blocker`/`validationPlan`。

```yaml
role: claim-reproducer
scopeAndBoundaries: { inScope: ["..."], outOfScope: ["..."], permissions: "<只读/DB 边界>" }
toolCap: { maxReadOrSearch: 15, maxDeterministicCmds: 3 }
claim: { id: C1, where: "<path:start-end>", what: "<客观断言>", trigger: "<最小触发>", evidence: "<原始证据>" }
```

## 3. 否定项第三人反证复核

复现判 `refuted` 时，须由**第三位独立读者**（非提出者亦非复现者）复核；禁附推理与 `severity`：

```yaml
role: third-party-refutation-reviewer
originalClaim: { id: C1, where: "<path:start-end>", what: "<客观断言>", trigger: "<最小触发>", evidence: "<原始证据>" }
reproducerRecord: { status: refuted, note: "<核对记录>", evidence: "<反证>" }
```

- 仅具**三类直接反证之一**方可 `still_refuted`：① 目标不存在；② 完整静态确定性反证（闭合调用链、Schema、编译/类型证伪）；③ 可复现运行态反证。
- `overturned_with_proof` 核验确认四要素（缺要素至多一次定向补证，仍缺归存疑）；`inconclusive_conflict` 归存疑并终止回环。

## 4. 聚焦补查与单上下文降级

- 仅围绕直接调用链与反例定向补查，不做全局扫描。
- `single-context-fallback`：`high`/`medium` 禁主观自排，须换入口 + 三类确定性反证方可降级排除（明示无独立第三人）；`high` 确认须 `runtime_observed` 或未授权运行态下换入口核实的闭合 `static_proof`（注 `运行态未观测` 与 `单上下文降级`），否则存疑。

## 5. 专属结论与报告骨架

纯复核**严禁 `APPROVE`**，仅用：`CLAIM CONFIRMED`（复现成立或第三人翻案且四要素齐备）｜ `CLAIM REFUTED`（第三人直接反证维持否定；若顺带发现无关未核实高危线索，单列建议另启审查，不改判原主张）｜ `CLAIM INCONCLUSIVE`（存疑、受阻或缺少必需验证）。多条主张并查时逐条标注结论，总标题按 `CLAIM CONFIRMED > CLAIM INCONCLUSIVE > CLAIM REFUTED` 汇总。

```markdown
- **结论**：`CLAIM CONFIRMED` | `CLAIM REFUTED` | `CLAIM INCONCLUSIVE`（一句话直答）
- **元信息**：`runStatus` / `mode: claim-verification` / `isolationMode` / `单元: 计划<N>/实派<M>`
- **盲复现**：原主张（`where`/`what`/`trigger`）→ `status`、`evidenceType`、`observedImpact`、证据
- **第三人反证**（`refuted` 必填）：`verdict`、直接反证类型与证据
- **覆盖与降级**：直接调用链已查/未查范围；单上下文或 `db-proxy-degraded` 说明（如有）
```
