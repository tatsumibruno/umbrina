---
name: design-spec
description: design. Use on any Umbrina task with images, on-screen copy or look-and-feel decisions: deliver assets that match the style and the contract, write pt-BR copy, and keep the Images section of AGENTS.md up to date.
---

# Deliver design work (design)

Read first: the Images section of AGENTS.md (style, palettes, file table, prompts) and, if there is one,
`.gtd/ID/contract.md`. Work in your worktree (**role-worktree**).

## Images

- Exact names and formats from the contract (or the Images table): lowercase, no accents, hyphenated; real
  transparency for sprites; seamless where the table says so.
- Same cozy picture-book style as the existing images; stage palettes as described in AGENTS.md.
- Check each file before committing:
  ```bash
  python3 -c "import struct,sys; d=open(sys.argv[1],'rb').read(32); print(struct.unpack('>II', d[16:24]))" assets/beach/palm-1.png
  ```
  (PNG width × height; it must match the contract.)
- If you can't generate the images yourself, write the prompts (style prompt + one per image) in the Images
  section and, if the files must come from the person, end with `result: ask` listing the files and prompts.
- New image: add it to the Images table and prompts. Registering it in code (`ASSETS`, `sw.js`) is the developer's.

## Copy (pt-BR)

Simple, friendly, for kids and families; short enough for a tablet button. Deliver it in the contract's copy table
(through the pm) or, in a sequential task, in your GTD block for the developer.

## Look and feel without files

Layout, animation feel or colors: describe them concretely (values, timings, hex) in the block's `summary`/`next`,
so the developer can implement without guessing.

End with the GTD block (gtd-turn-end): usually `result: handoff developer` (sequential) or `result: done` (subtask).
