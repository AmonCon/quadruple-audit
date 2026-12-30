---
name: quadruple-audit
version: 1.7.0
description: '四轮审查（quadruple-audit）。仅在用户明确指定，或支付、授权、数据完整性、并发/竞态、不可逆持久化等高风险审计（security / data loss / race condition），以及高风险/争议结论独立复核时使用；常规 PR 审查、小改动和纯界面检查勿用。'
---

# 四轮审查

## 触发与按需加载（Read when）

- 常规代码审查、小改动与纯界面检查走直接审查，不启动四轮流程。
- 模式与预算：`lightweight`（`<= 6`）、`standard`（默认，`<= 10`）、`full`（`<= 20`）、`claim-verification`（纯已有结论复核，不跑阶段一；混合盲区排查记为 `claim-verification + <mode>`）。仅含阶段一的模式允许在阶段一后显式重路由一次（`initial -> final`）。

| 场景 | 按需加载文件 |
|---|---|
| 纯 `claim-verification`（仅复核已有结论） | 仅读 [claim-verification.md](references/claim-verification.md)（仅在需要严重度分级或复杂冲突细则时补读 [evidence-and-report.md](references/evidence-and-report.md)） |
| 新审计或混合双轨 `claim-verification + <mode>` | 执行前读 [workflow.md](references/workflow.md)；定级与裁决读 [evidence-and-report.md](references/evidence-and-report.md)；派发包与终稿按需读 [templates.md](references/templates.md) |

## 五条铁律

1. **只读与两阶段闸门**：Phase 1–4 严格只读（禁止修改仓库文件，修前证据冻结于宿主报告或产物通道）；仅在用户明确授权修复时进入 Phase 5，详见 [workflow.md](references/workflow.md)。
2. **盲复现与侧信道禁令**：Phase 2 仅接收 `where`、纯客观 `what`、最小客观 `trigger` 与 `evidence`，严禁传递提出者推理、`affected`、`severity` 及共享消息板或父会话历史，详见 [workflow.md](references/workflow.md)。
3. **第三人反证与隔离降级**：否定项须经第三位独立读者以直接反证复核，单上下文降级禁主观自排，详见 [evidence-and-report.md](references/evidence-and-report.md)。
4. **数据库与凭证边界**：凭本任务明确授权访问，严禁子代理私自搜寻或读取凭证；受限代跑须只读事务并标注降级，详见 [workflow.md](references/workflow.md)。
5. **诚实终态与硬决策矩阵**：严格按 `runStatus`、封闭四态机与硬性结论决策矩阵裁决，未完成项不得放行 `APPROVE`，详见 [evidence-and-report.md](references/evidence-and-report.md)。
