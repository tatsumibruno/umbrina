---
name: design-spec
description: Use when Umbrina needs asset production, pt-BR copy or visual and animation decisions.
---

# Deliver design decisions and assets

Read AGENTS.md's Images section and the task contract. Claim the task via
`role-worktree`. Design owns assets and the Images section; developer implements
layout, HUD, animation logic and copy placement in code.

Use exact existing slots unless a new one is explicitly contracted. Inspect actual
format, dimensions, alpha transparency, bottom alignment and seamless edges, plus
the cozy picture-book style and stage palette. PNG dimensions alone do not prove
transparency or visual quality. Keep stage-specific fallbacks and the shared identity.

Supply final short pt-BR copy and concrete colors, sizes/timings or layout decisions.
PM records shared decisions in the contract before parallel implementation. For small
sequential work, put the decisions in the handoff or reference a committed spec.
If image generation is unavailable, report the missing deliverables and prompts;
do not label required but absent assets complete.

Commit only owned paths. Use an identified preview when visual inspection applies;
record its evidence and stop it. `gtd-turn-end`: sequential → developer; parallel
part → lead for integration. No push and no removal of the shared task worktree.
