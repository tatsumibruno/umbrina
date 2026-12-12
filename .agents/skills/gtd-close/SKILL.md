---
name: gtd-close
description: Lead only. Use when the person approves an Umbrina task in review ("aprovado", "pode fechar", "manda pro main"): merge its branch into main, push with the personal GitHub account, close the task and clean up branches and worktrees. Never without the person's explicit approval.
---

# Close an approved task (lead)

Pushing to `main` publishes the game to GitHub Pages for real players. Do it only when the person said so for this
task, in this conversation. "Aprovado" without "push" → merge locally and ask before pushing.

## 1. Check

```bash
gtd context ID                                    # status review, the branch in the last notes
cd ~/umbrina
git status --short                                # must be clean, on main
git fetch -q origin && git status -sb | head -1   # main == origin/main
git log --oneline main..gtd/ID-slug
```

Anything unexpected (dirty tree, main behind, commits from other tasks on the branch): stop and tell the person.

## 2. Merge

```bash
git merge --no-ff gtd/ID-slug -m "[GTD #ID] <task title in English>"
node --test
```

## 3. Push (only with approval)

The remote must be the personal account; check before pushing:

```bash
git remote get-url origin                         # git@github-personal:tatsumibruno/umbrina.git
ssh -T git@github-personal 2>&1 | head -1         # "Hi tatsumibruno!"
git log -1 --format='%an <%ae>'                   # personal name and email
git push origin main
```

If any of these doesn't match, don't push: tell the person what you saw.

## 4. Close and clean up

```bash
gtd status ID done
git branch -d gtd/ID-slug gtd/ID-slug-design gtd/ID-slug-dev 2>/dev/null
```

Worktrees were created in the container and have container paths: remove leftovers from there, never with
`git worktree prune` on the host (it would drop every container worktree):

```bash
~/umbrina/.devcontainer/dev.sh git worktree remove .worktrees/ID-dev    # one per leftover in .worktrees/
```

Tell the person in one line: `#ID no main e publicado (deploy em ~1 min)`.
