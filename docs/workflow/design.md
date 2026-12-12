# Reliable Umbrina development workflow

Approved direction: retain Herdr/GTD and the four roles; add small standard-library
helpers and executable checks. The user authorized implementation on
`gtd/workflow-skills`. No merge to main or publication is authorized.

Alternatives considered: documentation alone leaves mechanical mistakes unchecked;
a full orchestrator adds unnecessary maintenance. Skills plus helpers keep the board
as the coordination authority and Git as the source of versioned evidence.

## Contract

- Sequential tasks share one branch and one worktree. Preparation is repeatable;
  ownership transfers explicitly. Parallel parts use distinct branches/worktrees
  only after the PM commits a stable contract.
- Helpers never call GTD, send messages, push, merge, delete worktrees, or discard edits.
- Full verification checks every JavaScript file individually, CORE paths/coverage,
  CDN consistency and the Node suite. Successful evidence belongs to a clean exact
  commit. Partial checks cannot authorize a handoff as verified.
- Previews bind a dedicated localhost port, identify their root/commit, and stop only
  via their own authenticated control endpoint. State belongs to the Git worktree,
  not the published site. Repeating start/stop is safe.
- Handoff produces a compact GTD block with commit, evidence and next step. Technical
  review and PM acceptance are separate. Publication requires recorded approval of
  the reviewed version and explicit publication authorization.
- Relay decisions must reconcile board history before retrying. A repeated event
  cannot create duplicate subtasks. Return to lead means coordination, not self-assignment.
- Browser checks and real-body camera checks remain explicit human/agent evidence;
  automated checks must not claim to cover them.

Implementation: Python 3 standard library, Git and Node 22+. Keep the static game,
relative paths, camera privacy and optional-image behavior unchanged.
