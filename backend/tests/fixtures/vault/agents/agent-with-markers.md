---
name: agent-with-markers
description: "Fixture agent with body markers, used to prove edge extraction (AC 6-8) and skillLinks preloaded-wins (freeze section 2.2)."
model: sonnet
maxTurns: 42
tools: [Read, Write]
disallowedTools: NotebookEdit
skills: [fixture-skill]
memory: persistent
---

You are a fixture agent used only by backend tests.

**Phase:** 4
**Receives from:** `agent-broken-ref`
**Delivers to:** `agent-no-markers`

Body text also references the skill `fixture-skill` again here to prove
the preloaded-wins rule: frontmatter already declares it, so this backtick
mention must not downgrade it to "uses".

This paragraph is deliberately verbose and mentions the word raw in plain
prose, so the no-raw-field guarantee test (AC 14) rules out a false
negative from an otherwise-trivial fixture body.
