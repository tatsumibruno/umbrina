---
name: gtd-relay
description: Lead only. Use on every "[GTD evento]" message for Umbrina, when an agent in the devcontainer ended a turn, asked something or reported done. Reads the agent's GTD block from `gtd context` and records it on the board (note, handoff, review, ask), then `gtd decided`.
---

# Relay a board event (lead)

The agents in the devcontainer (`pm`, `design`, `developer`) have no `gtd`. They end every turn with a GTD block;
you are the only one who can put it on the board. You coordinate: never do the task yourself.

## 1. Read the event

```bash
gtd context ID
```

At the end of the history there is an `output` event: the last lines of the agent's screen. Find the block:

```
GTD #ID
result: done | handoff <role> | ask
branch: <branch> @ <short sha>
summary: ...
next: ...
```

If the block is missing, cut off, or for another task id, read more of the screen:

```bash
hc read TERMINAL --lines 80
```

Still nothing (the agent stopped midway, crashed, or ignored the protocol): don't guess. Either send it back
(`gtd handoff ID SAME_TERMINAL "..."` is refused; use `gtd comment ID "End your turn with the GTD block (see gtd-turn-end)." --by me`)
or ask the person with `gtd ask`.

## 2. Record it

Always first, so the history keeps what the agent did:

```bash
gtd note ID "<role> @ <branch> <sha>: <summary>"
```

## 3. Act on `result`

| result | from | do |
|---|---|---|
| `handoff <role>` | anyone | `gtd agents`, find the terminal by tab name (`umbrina / <role>`), then `gtd handoff ID TERMINAL "<brief>"`; write the brief with the **gtd-handoff-brief** skill |
| `done` | `pm`, after checking the criteria | `gtd status ID review`: it now waits for the person |
| `done` | `design` or `developer` on a subtask (notes say "part of #N") | `gtd status ID review`, then check the parent with the **feature-split** skill (step "both parts done") |
| `done` | `design` or `developer` on a whole task | hand off to `pm` to run **acceptance-check** |
| `ask` | anyone | `gtd ask ID "<question, with the options the agent gave>"` |

Never `gtd done` (it closes the task without the person's review). Closing is **gtd-close**, and only after the
person approves.

## 4. Close the event

```bash
gtd decided ID "<what you did and why, one sentence>"
```

Every event must end with `decided`, or the board escalates it to the person.
