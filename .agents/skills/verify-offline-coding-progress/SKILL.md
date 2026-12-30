---
name: verify-offline-coding-progress
description: Check Offline Coding completion replay, the stage cap and undo semantics when changing readProgress or the tracker stage rules.
---

# Verify completion replay

For one problem with only successful completions and removals, the stage
equals the number of surviving completions capped at four. A fifth success
must keep Cold, and undoing one of five must leave the stage at four.

Run from the repository root with Node 26 and the configured `statechart`
and `statechart-render` launchers on PATH.

```sh
.agents/skills/verify-offline-coding-progress/scripts/verify
```

Read the printed evidence directory. Expect exit zero from all three checks.

- [Replay check](scripts/check.mjs) calls the real
  [readProgress](../../../modules/leetcode/dashboard/server/progress.ts)
  on 63 scratch histories with zero through five ordered completions and
  every subset removed afterward. It checks surviving IDs and final stage.
- [TLA+ model](Progress.tla) checks CorrectStage and deadlocks over zero
  through five active completions. Complete models the capped increment.
  Undo abstracts replay after excluding a removed ID. The chart labels show
  the active count in parentheses. Inspect `tla/report.md` and `tla/chart.svg`.
- [Lean theorem](Progress.lean) proves that one modeled completion preserves
  the upper bound for every valid starting stage. Check `lean/report.md`
  for a closed proof and review the lemma graph and proof tree.

The models are separate from TypeScript. Check the implementation and
[stage definitions](../../../modules/leetcode/dashboard/shared/types.ts)
against them before trusting a pass. The checks exclude manual stage changes,
failed attempts, duplicate IDs, concurrent writes and malformed logs. Use
[the desktop verifier](../verify-offline-coding/SKILL.md) for actual UI submissions.

Last reconciled with commit `11e2fa086bdeea98508ca9abc77d963b10d0e109`.
On relevant changes, inspect the diff since that commit, rerun the checks
and replay failures against the implementation. In a disposable copy,
changing the completion guard from `< 4` to `<= 4` must fail at five successes.
Keep this test outside the working files. Advance the recorded commit only
after reconciling the model and actual code. An intentional contract change
needs evidence before changing expectations.
