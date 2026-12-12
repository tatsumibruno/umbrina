# Umbrina workflow operations

Run helpers with Python 3 inside the checkout/worktree you intend to inspect.
Git and Node 22+ must be on PATH. Python uses only its standard library; Linux/macOS
are supported (`fcntl` locks). The game remains a static site with no build step.

## Responsibilities and gates

Lead coordinates GTD and records history; PM defines criteria/contract and accepts;
design produces assets and visual/copy decisions; developer implements and tests.
The PM reviews the code before checking the criteria. The person reviews
the accepted candidate and authorizes publication. The lead publishes only that version.

Stages: refinement → design if needed → implementation → PM review and
acceptance → lead opens or updates PR → person review → authorized publication → deployment verified → done.
A failed gate returns to its owner with evidence. A task can be blocked at any stage.
The existing board status can stay doing while notes record the internal stage;
review means waiting for the person. Do not invent unsupported board statuses.

The board owns assignment/approval/history. Git owns contracts, code and reviewed
versions. Local helper state records worktree ownership and verification; it is not
a replacement board or proof of approval. Skills define transitions; helpers enforce
mechanical checks. None of the helpers calls GTD, sends messages, merges or pushes.

## Sequential task

```bash
python3 scripts/workflow.py prepare 42 stage --role pm
# cd to the absolute path printed; one task branch/worktree for every sequential role
python3 scripts/workflow.py handoff 42 --from pm --to design --summary 'Criteria ready' --evidence 'Contract path and commit' --next 'Specify visuals'
```

The next role repeats prepare with its own role and uses the same path. A role
cannot claim another active owner's worktree. Commit/preserve edits before handing
off; never force cleanups. Preparation of a dirty worktree fails without changing it.
An interrupted owner can continue editing its known worktree directly to recover;
prepare is not required to unlock its own files. Resume recorded work rather than
creating another branch. Local state is under the worktree Git directory.

Use real IDs; examples are illustrative. The branch is `gtd/42-stage`, directory
`.worktrees/42`. `.worktrees/` must be ignored in the primary checkout. The main
checkout stays on main. Helpers must run in the same host/container namespace that
owns the Git paths; they refuse inaccessible paths rather than pruning them.

## Checks and review

```bash
python3 scripts/workflow.py check --static-only  # useful while editing; no verified receipt
# Inspect diff, stage explicit task paths and commit locally.
python3 scripts/workflow.py check                # clean exact commit, full Node suite
```

Checks: Node 22+, individual syntax checks of every src JavaScript and sw.js,
.nojekyll, literal CORE paths and JS/CSS coverage, matching pinned Three/MediaPipe
URLs, then `node --test`. No network/CDN downloads occur. Full success writes
`verification.json` and `tests.log` in the worktree Git directory. Failed or partial
checks invalidate old evidence. Handoff refuses dirty or different commits.

These checks do not prove visual quality, optional IMAGES completeness, CACHE bumps,
service-worker runtime/offline behavior or body gestures. Review them explicitly.
The PM uses `technical-review` for the code and `acceptance-check` for the criteria.
Record full SHA and where the browser/review evidence can be found.
The helper's evidence field is a report, not an automated browser/review verdict.

```bash
python3 scripts/workflow.py handoff 42 --from developer --to pm --summary 'Implementation ready' --evidence 'Browser report reference' --next 'Validate criteria'
# PM, after checking every criterion and running full checks:
python3 scripts/workflow.py handoff 42 --from pm --to review --summary 'Criteria passed' --evidence 'Criterion-by-criterion report reference'
```

The printed block is the final message. It does not post to the board. Repeating an
identical handoff before the recipient claims ownership returns the identical block.
A manual blocker block can report dirty work but does not release local ownership.

After PM acceptance of a whole task, the lead pushes its task branch, opens or reuses
its PR to main, verifies the open PR head is the accepted SHA, and records its URL and
SHA before setting the board to review. The person has authorized branch pushes and
PR creation at this gate without asking each time. Container agents never push. If the
PR cannot be opened or verified, report the blocker and do not present it as ready.
After a revised candidate receives new PM acceptance, update the same PR.

## Identified previews

```bash
python3 scripts/preview.py start
python3 scripts/preview.py status
python3 scripts/preview.py stop
```

Start chooses an available localhost port and reports URL, absolute root, branch and
start commit. `/__umbrina_preview` exposes the same identity (never the shutdown
token). Inspect the URL/root before testing. Keep the checkout stable during review;
restart after a commit. Status identifies the started snapshot, not uncommitted edits.
Two worktrees receive different ports. `start --port 8000` is optional and fails if
occupied; it never kills the existing server. Start/stop retries are safe. Shutdown
uses a per-instance token, not a guessed PID. Metadata/logs stay in Git internals.

Open the printed URL with Playwright inside the container. The container publishes
no ports, so previews are not reachable from outside. To try a branch from outside,
serve its folder from the host: `python3 -m http.server 8080 -d ~/umbrina/.worktrees/ID`. Use a
fresh browser context with service workers blocked for missing-image checks, and a
separate SW-enabled context for offline tests. Restore renamed images, stop the
preview before handing off, and record checks that could not be performed.

## Parallel parts and return to coordination

Only split after final shared asset/copy decisions are committed on the parent.
For parent #42 with children #43 and #44:

```bash
python3 scripts/workflow.py prepare 42 stage --part design --task-id 43 --role design --base CONTRACT_SHA
python3 scripts/workflow.py prepare 42 stage --part dev --task-id 44 --role developer --base CONTRACT_SHA
```

Each child hands off using its child ID and `--to lead`. The lead reconciles both
children and routes the parent for integration. The integration worktree is reused:

```bash
python3 scripts/workflow.py prepare 42 stage --role developer --resume-from PARENT_HANDOFF_FULL_SHA
```

Use `--resume-from` only on a recorded lead decision or answered person/review
handoff, with its exact commit; it cannot steal an active owner's worktree. Keep
children in review until integration/acceptance; close them with the approved parent.
Do not delete their worktrees during integration. Contract changes require explicit
coordination and acknowledgment by both parts.

## Retries, failures and publishing

The lead reads history before every action. Deduplicate by event ID (or complete
result identity), and identify children by parent+part+branch. Reconcile actual board
state after interruption; an intent note alone does not prove a mutation completed.
Only one lead processes events. Same-terminal follow-ups use comments, not handoff.

`handoff lead` is a coordination result, never an assignment to the lead's terminal.
On dirty state, failed merge or missing evidence, preserve work and return a precise
blocker. Never automatically reset, force a checkout or delete a worktree.

Publish only with recorded approval of a full candidate SHA and authorization to
publish. Verify the open PR targets main and its head matches that SHA; if it differs,
return for acceptance and renewed person review and authorization. After the approved
local `--no-ff` merge, run the full check on main in the container
(the host has an older Node), then the release check on the host:

```bash
.devcontainer/dev.sh python3 scripts/workflow.py check
python3 scripts/workflow.py release-check APPROVED_FULL_SHA
```

This read-only check requires main to be that commit or its two-parent merge with an
identical tree, and requires a matching full verification receipt. It never checks
human authorization or pushes. A candidate containing newer changes needs renewed
review. If main advanced, integrate and review before release. On a failed push,
resume from the actual local/remote state. Pushing the merge to main publishes the
game and GitHub marks the PR merged. Keep the task pending until deployment
is confirmed; cleanup is separate from deployment success.

## Rehearsal and CI

`.github/workflows/checks.yml` runs the full check on pushes to main/GTD branches
and pull requests, with Node 22 and read-only repository permissions. Actions are
pinned to commit IDs. This workflow verifies only; it never deploys. The workflow
must be pushed before GitHub can execute it; local success is not a CI run.

`node --test` runs both gesture tests and workflow integration tests. Workflow tests
create disposable repositories and localhost servers: sequential transfer, repeated
preparation/handoff, ownership/dirty rejection, parallel contract inheritance,
child IDs, syntax errors beyond the first file, CORE omissions, test failure,
stale verification, port collisions, isolated shutdown and exact release versions.
They do not access GTD, publish, or exercise real webcam gestures.

Before rolling the flow out to the team, run a small real GTD task through all roles,
interrupt/resume one handoff, reject one candidate and verify the correction reaches
PM. Board event delivery and GitHub Pages are external integration checks; the local
tests deliberately do not pretend to validate them.
