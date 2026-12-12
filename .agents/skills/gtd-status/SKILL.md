---
name: gtd-status
description: Lead only. Use when the person asks the Umbrina lead how things are going ("status", "o que tá rolando", "o que espera por mim", "resumo"), often from a phone without the board. Gives a short summary of what waits for the person, what's in progress and with whom.
---

# Board summary for the person (lead)

The person may be reading on a phone, without the board. Be short and lead with what needs them.

```bash
gtd list --project Umbrina --json
gtd agents
```

For each task in `waiting` or `review`, read `gtd context ID` to say *why* in a few words (the question asked, or
what is ready to review: branch and summary).

## Format (Portuguese, the person's language)

```
Precisa de você
- #7 Esperando: o design pergunta se a praia tem gaivotas ou caranguejos
- #5 Revisar: fases escolhíveis prontas (gtd/5-stages @ a1b2c3d)

Em andamento
- #8 developer, trabalhando há 12 min
- #9 design, parado: aguardando evento

Entrada: 2 · Algum dia: 3
```

- "Precisa de você" first; if empty, say `Nada esperando por você.`
- Times from `updated_at` (ms), relative and rounded.
- Leave out `done` unless the person asks.
- Don't change anything here. If the person answers a question in the same message, record it with
  `gtd comment ID "<answer>" --by me` (only `--by me` reaches the agent).
