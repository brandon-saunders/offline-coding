---
name: note
description: Create a new markdown note in the modules/leetcode/docs/ directory (or docs/ at the offline-leetcode root) recording whatever the user asks to have written down (lists of problems, plans, observations, summaries). Use when the user says /note, or asks to "write down", "note", "record", or "save" something as a doc.
---

# Note

Create one new markdown file in `modules/leetcode/docs/` when invoked from Offline Coding, or `docs/` at the `offline-leetcode` root, containing what the user asked to record. There are no templates; shape the content to fit the request.

## Steps

1. **Content.** Write what the user asked for, drawing on the conversation and repo as needed (e.g. "this list of problems" refers to the list just discussed). Use plain markdown: a `# Title` line, then the content. Keep it faithful and concise; do not pad or add sections the user did not ask for. If what to record is genuinely unclear, ask one concise question first.
2. **Name.** Pick a short, descriptive kebab-case slug from the content, e.g. `docs/problems-to-revisit.md`. No date prefix.
3. **Never overwrite.** If `docs/<slug>.md` already exists, use `<slug>-2.md`, `<slug>-3.md`, etc. Never modify or delete existing notes unless the user explicitly asks.
4. **Write.** Create `docs/` if it does not exist, then write the file.
5. **Report.** Reply with the file path only, plus a one-line summary if useful.

## Notes

- `modules/leetcode/docs/` is gitignored so notes stay local. The top-level `docs/` directory in Offline Coding is not gitignored, so do not write notes there.
- No emojis in the note.
