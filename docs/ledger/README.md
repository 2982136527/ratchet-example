# Ledger policy

**账本不是工作队列。** 它记录已经发生的事、证据和规则，不记录谁在做什么、什么时候到期、
优先级。没有 assignee、due date、priority、评论线程。

## 文件

- `index.yaml`：分片与 owner 角色。
- `shards/<name>.yaml`：每个分片一个文件，只放 active 条目。
- `rules.yaml` / `guards.yaml`：晋升后的规则与守卫登记。
- `state/watermarks.yaml`：每源 reviewed-through。
- `state/audit.jsonl`：只追加的审计事件。
- `ticks/` / `archive/` / `audit/`：tick 报告、墓碑、季度审计。

## 条目

字段、计数法与预算以 Ratchet 仓库的 docs/data-model.md 为准：
https://github.com/2982136527/ratchet/blob/main/docs/data-model.md

最小约束：

- ID 为 `L-<shard>-<4 位序号>`，全局唯一、永不复用。
- 一条 active entry 一个 `class_key`；同类新事件用 `observe` 追加证据。
- `seen` 与 `open_since` 互斥；持续未修不算复发。
- 无证据不入账；`why` 必须写具体代价。
- 状态只有 `candidate` / `promoted` / `retired`。
- 退役是移动，不是删除；保留墓碑与 `replaced_by`。

预算：分片 <=150 行、<=40 条、<=8KB；超限 exit 4，不提高预算。

## 晋升

3 个独立日期，或 1 个 S1 + 1 条证据；有机械或人肉检查；`reviewed_by` 必须是第二个人。
规则写进 `rules.yaml`，守卫写进 `guards.yaml`。
