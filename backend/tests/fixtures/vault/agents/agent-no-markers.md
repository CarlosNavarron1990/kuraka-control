---
name: agent-no-markers
description: "Fixture agent with no recognized body markers (S9-2 AC 10)."
model: haiku
skills: []
---

This fixture agent has no Receives-from or Delivers-to markers and no
phase markers at all — it proves the AC 10 safe default (a node is still
produced, with zero edges, never a throw).

It mentions the skill `fixture-skill` in plain body prose (backtick
reference only, not declared in frontmatter `skills:`), which is exactly
the case the `skillLinks` "uses" classification (freeze section 2.2)
exists for.
