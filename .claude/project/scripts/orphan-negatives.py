#!/usr/bin/env python3
"""Orphan negative spy assertions (kuraka-control; RETRO-S7 F#2, RETRO-S7b F#1,
RETRO-S7b Phase 7: fail-closed).

A `vi.spyOn(<obj>, "<method>")` whose ONLY assertions are negative cannot fail
when the spy is bound to a different object than the one the module under test
calls (S7: `import * as fsp` vs default import -> the negative passed with ANY
implementation). Rule: every spied TARGET (obj.method) asserted negatively
needs, in the same file, a positive twin on the same target.

Recognized NEGATIVE shapes (any -> needs a positive twin on the target):
  expect(<v>).not.toHaveBeenCalled*            expect(<v>).toHaveLength(0)
  expect(<v>).toHaveBeenCalledTimes(0)         expect(<spy>.mock.calls.some(...)).toBe(false)
  expect(<alias of spy.mock.calls.some(...)>).toBe(false)
Recognized POSITIVE shapes:
  expect(<v>).toHaveBeenCalled*                expect(<v>).toHaveLength(N>0)
  expect(<v>).toHaveBeenCalledTimes(N>0)       expect(<spy>.mock.calls.some(...)).toBe(true)
  expect(<alias of spy.mock.calls.some(...)>).toBe(true)
where <v> is the spy variable or any variable assigned from `<spy>.mock.calls`
(directly or via `.filter(...)`; the assignment line precedes the assertion).

FAIL-CLOSED (LL-021): an `expect(` line that names a tracked spy variable and
matches NONE of the shapes above is printed as UNCLASSIFIED and the run exits 3.
S7b F#1 proved that an unrecognized shape read as `clean` (exit 0 over a file
WITH an orphan); enumerating shapes one by one is whack-a-mole, silence is not
clean. Classify the shape (add it as neg/pos, or restructure the test) before
trusting the gate.

SCOPE (declared): only `vi.spyOn` variables are tracked. `vi.fn()` mocks
installed via `vi.stubGlobal` / assignment / `vi.mock` factories are OUTSIDE
(26 of 35 mock-using test files on 2026-09-04) -- FU-S7b-2.

Exit codes: 0 clean | 1 orphan(s) found | 2 no target files (NOT clean) |
3 unclassified shape(s) on a tracked spy (instrument cannot vouch).

Calibration (pasted, Phase 7 S7b, synthetic fixtures in scratchpad):
  twin present                          -> clean, exit 0
  expect(spy.mock.calls[0][0]).toBe(x)  -> UNCLASSIFIED, exit 3
  .some(...).toBe(false) without twin   -> ORPHAN, exit 1
  .some(...).toBe(false) + .toBe(true)  -> clean, exit 0
  not.toHaveBeenCalled without twin     -> ORPHAN, exit 1
  tree, FIRST fail-closed run           -> 1 UNCLASSIFIED (projectRegistry.test.ts:504,
                                           alias of .mock.calls.some -> toBe(true)): a 4th live
                                           shape the ad-hoc census had missed; classified above
  tree (9 vi.spyOn files), after         -> clean, exit 0
"""
import re, sys
if len(sys.argv) < 2:  # sin ficheros NO es "limpio": es instrumento sin objetivo.
    print("usage: orphan-negatives.py <test files>", file=sys.stderr)
    print("INSTRUMENT-NO-TARGET: 0 ficheros; esto NO es un arbol limpio", file=sys.stderr)
    sys.exit(2)
SPY = re.compile(r'(?:const|let)\s+(\w+)\s*=\s*vi\.spyOn\(\s*([\w.]+)\s*,\s*"([^"]+)"')
ALIAS_FROM_MOCK_CALLS = re.compile(r'(?:const|let)\s+(\w+)\s*=\s*(\w+)\.mock\.calls\b')
NEG = re.compile(r'expect\((\w+)\)\.not\.toHaveBeenCalled')
POS = re.compile(r'expect\((\w+)\)\.toHaveBeenCalled')
COUNT_ZERO = re.compile(r'expect\((\w+)\)\.(?:toHaveLength|toHaveBeenCalledTimes)\(0\)')
COUNT_NONZERO = re.compile(r'expect\((\w+)\)\.(?:toHaveLength|toHaveBeenCalledTimes)\((\d+)\)')
SOME_NEG = re.compile(r'expect\((\w+)\.mock\.calls\.some\(.*\)\)\.toBe\(false\)')
SOME_POS = re.compile(r'expect\((\w+)\.mock\.calls\.some\(.*\)\)\.toBe\(true\)')
BOOL_FALSE = re.compile(r'expect\((\w+)\)\.toBe\(false\)')  # only for ALIAS vars
BOOL_TRUE = re.compile(r'expect\((\w+)\)\.toBe\(true\)')
rc = 0
unclassified = 0
for f in sys.argv[1:]:
    var2target, neg, pos, aliases = {}, {}, {}, set()
    for lineno, line in enumerate(open(f, encoding="utf-8"), 1):
        m = SPY.search(line)
        if m:
            var2target[m.group(1)] = f"{m.group(2)}.{m.group(3)}"
        ma = ALIAS_FROM_MOCK_CALLS.search(line)
        if ma:
            target = var2target.get(ma.group(2))
            if target:  # only alias vars derived from a KNOWN spy var
                var2target[ma.group(1)] = target
                aliases.add(ma.group(1))
        matched = False
        for rx, acc in ((NEG, neg), (POS, pos), (SOME_NEG, neg), (SOME_POS, pos)):
            for v in rx.findall(line):
                t = var2target.get(v)
                if t:
                    acc[t] = acc.get(t, 0) + 1
                    matched = True
        for rx, acc in ((BOOL_FALSE, neg), (BOOL_TRUE, pos)):
            for v in rx.findall(line):
                if v in aliases:
                    t = var2target[v]
                    acc[t] = acc.get(t, 0) + 1
                    matched = True
        mz = COUNT_ZERO.search(line)
        if mz and var2target.get(mz.group(1)):
            t = var2target[mz.group(1)]
            neg[t] = neg.get(t, 0) + 1
            matched = True
        mn = COUNT_NONZERO.search(line)
        if mn and int(mn.group(2)) > 0 and var2target.get(mn.group(1)):
            t = var2target[mn.group(1)]
            pos[t] = pos.get(t, 0) + 1
            matched = True
        if not matched and "expect(" in line:
            for v in var2target:
                if re.search(r'\b' + re.escape(v) + r'\b', line):
                    print(f"UNCLASSIFIED {f}:{lineno} var={v} target={var2target[v]} :: {line.strip()[:100]}")
                    unclassified += 1
                    break
    for t, n in neg.items():
        if pos.get(t, 0) == 0:
            print(f"ORPHAN {f} target={t} neg={n} pos=0"); rc = 1
if unclassified:
    print(f"FAIL: {unclassified} unclassified shape(s) on tracked spies -- instrument cannot vouch (exit 3)")
    sys.exit(3)
print("clean: every negatively-asserted spy target has a positive twin" if rc == 0 else "FAIL")
sys.exit(rc)
