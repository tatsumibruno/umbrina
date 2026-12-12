---
name: gtd-new-task
description: Lead only. Use when the person asks the Umbrina lead for new work ("cria um ticket", "quero que...", a bug report, an idea), to turn it into a well-written gtd task and route it to the right agent.
---

# Create and route a task (lead)

## 1. Write the task

- Title: short, in the person's words, says the outcome (`Fases escolhíveis no menu`, not `Mexer no menu`).
- Notes: what the person asked, verbatim where it matters, plus anything they said about scope, priority or
  constraints. Don't invent acceptance criteria: that's the pm's job.

```bash
gtd add "<title>" --project Umbrina --notes "<notes>"     # prints the new id
```

If the request is vague in a way only the person can settle (which stage? phone or tablet?), ask now, in the
conversation, before creating it.

## 2. Route it

| Request | First agent | Why |
|---|---|---|
| New feature, anything with criteria to define | `pm` | refines goal, criteria, out of scope; contract if design + code |
| Pure bug fix with a clear repro | `developer` | branch `gtd/ID-slug` from `main` |
| Only images or copy, no code | `design` | branch `gtd/ID-slug` from `main` |
| "Just an idea", "someday" | nobody | `gtd status ID someday` |

```bash
gtd agents                                      # terminals by tab name: umbrina / pm, design, developer
gtd assign ID TERMINAL
```

Write what the agent needs in the notes first (**gtd-handoff-brief**), since `assign` sends title + notes.
Never assign to your own terminal: you coordinate, you don't implement.

## 3. Tell the person

One line: `#ID criado, com o pm` (or why it's waiting). The person may be on a phone: keep it short.
