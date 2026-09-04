---
id: LL-008
title: "Safe by construction" is asserted per threat class — XSS, network and parse cost are three measurements
applies_to: [architect-reviewer, security-reviewer, backend-developer, frontend-developer]
source: RETRO-REQ-20260903-S7b
severity: MEDIUM
---

# LL-008 — The threat class that was not measured

**Incident (S7b, Fase 5.5 MEDIUM):** react-markdown + remark-gfm rendered
files read from registered projects. Verified: 31 hostile payloads neutralized
(XSS), `components.img` returns a `<span>` so no network request can originate
from third-party content (network). Told to the user as "safe by construction".
Unmeasured: the GFM parser is superlinear — 16/32/64/128 KiB tables took
75/203/796/2 549 ms (plain text 6/6/14/33 ms) — with `MAX_READ_BYTES` = 1 MiB,
8× the worst case measured. Fix: `MD_RENDER_MAX_BYTES` = 64 KiB as an early
return BEFORE `<Markdown>` (`markdown.tsx:66`), 1 075 ms → 0,001 ms.

**Rule:** for every dependency that parses content the app does not author,
the freeze §Instrumentos carries a scaling table (four doublings up to the read
cap, adversarial vs plain shape); the render cap is ≤ the largest size under
the threshold and sits before the parser; the safety claim is written per class
with its mark — `safe(XSS) [VERIFICADO …]`, `safe(cost) [MEDIDO …]` — never one
word for three classes. 5.5 is not omittable for such a diff.

**How to apply:** architect at freeze (table in §Instrumentos), security
reviewer verifies the table rather than producing it, orchestrator's prompt
claims (`orchestrator-prompt-claims.md`) treat "seguro" as an absolute word.
Convention: `instrument-calibration.md` check 7.
