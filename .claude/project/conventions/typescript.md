# Convention — TypeScript

- `strict: true` everywhere. No `any` without a `// reason:` comment.
- **Nullability:** the config's canonical `"T | None"` means **`T | null`** in
  this codebase (prefer `null` over `undefined` for "absent"; reserve `undefined`
  for "not provided"). Parsers normalize missing frontmatter fields to `null`.
- **States are typed unions**, never magic strings (`enums_for_states: true`).
  The RETRO state machine is a discriminated union in `domain/`.
- Domain layer is **pure**: no `fs`, no `child_process`, no `process.env`.
  Unit-testable without mocks.
- Shared API shapes live in `packages/contracts` as **zod** schemas; derive TS
  types with `z.infer`. Never hand-redeclare a contract type.
- File size ≤ 400 LOC (backend) / 300 LOC (frontend); function ≤ 50 LOC.
- **Rendering external date fields:** a field whose contract type is `z.string()` and
  whose value is an external `YYYY-MM-DD` (e.g. vault frontmatter `date`) is rendered
  VERBATIM as a string. Do NOT wrap it in `new Date(...)` for display — that yields a
  verbose `toString()` and a timezone off-by-one (`2026-06-06` → "Jun 05"). [S5a]
- **React type imports** are named type-only — `import type { KeyboardEvent } from "react"` —
  never the `React.X` namespace. See review-checks/code-reviewer §8.

## Control bytes in text artifacts (RETRO-S9 D-1/D-2 — occurred twice in one cycle)
Never write RAW control bytes (esp. 0x00) into source, tests, stories, or docs.
When a cannot-occur-in-data delimiter is needed, write the ESCAPE SEQUENCE as
text ("\x00" in TS, "\u0000" in JSON) — never the byte itself. A raw NUL makes
`file` classify the artifact as binary and `grep` SILENTLY return zero matches:
a rule-19 R-CONTROL false negative aimed at every future reviewer of that file.
