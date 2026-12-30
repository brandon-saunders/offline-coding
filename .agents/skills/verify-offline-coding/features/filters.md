# Tracker search

Use `node .agents/skills/verify-offline-coding/scripts/verify.mjs filters`.
In the Problems sidebar search for Two Sum. Valid Sudoku should disappear.
Collapse the sidebar. The main search must still contain Two Sum and show
its row. Enter a query matching neither fixture. Expand the sidebar and
verify the empty state. Clear the query and verify the list collection returns.
Inspect the collapsed and cleared screenshots. Scope controls to the
active region because both filter groups can exist in the document.
