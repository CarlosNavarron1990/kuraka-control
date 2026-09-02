#!/usr/bin/env python3
"""Orphan negative spy assertions (kuraka-control, from RETRO-S7 F#2).

A `vi.spyOn(<obj>, "<method>")` whose ONLY assertions are `not.toHaveBeenCalled*`
cannot fail when the spy is bound to a different object than the one the module
under test calls (S7: `import * as fsp` vs default import -> spy blind, the
negative passed with ANY implementation). Rule: every spied TARGET (obj.method)
asserted negatively needs, in the same file, a positive `toHaveBeenCalled*` twin
on the same target. Exit 1 on any orphan. Usage: orphan-negatives.py <test files>
"""
import re, sys
if len(sys.argv) < 2:  # sin ficheros NO es "limpio": es instrumento sin objetivo.
    # exit 2 != exit 1 a proposito: 1 = huerfanos hallados (veredicto real),
    # 2 = el instrumento no miro nada (rules/19: procedencia del exit code).
    print("usage: orphan-negatives.py <test files>", file=sys.stderr)
    print("INSTRUMENT-NO-TARGET: 0 ficheros; esto NO es un arbol limpio", file=sys.stderr)
    sys.exit(2)
SPY = re.compile(r'(?:const|let)\s+(\w+)\s*=\s*vi\.spyOn\(\s*([\w.]+)\s*,\s*"([^"]+)"')
NEG = re.compile(r'expect\((\w+)\)\.not\.toHaveBeenCalled')
POS = re.compile(r'expect\((\w+)\)\.toHaveBeenCalled')
rc = 0
for f in sys.argv[1:]:
    var2target, neg, pos = {}, {}, {}
    for line in open(f, encoding="utf-8"):
        m = SPY.search(line)
        if m:
            var2target[m.group(1)] = f"{m.group(2)}.{m.group(3)}"
        for rx, acc in ((NEG, neg), (POS, pos)):
            for v in rx.findall(line):
                t = var2target.get(v)
                if t:
                    acc[t] = acc.get(t, 0) + 1
    for t, n in neg.items():
        if pos.get(t, 0) == 0:
            print(f"ORPHAN {f} target={t} neg={n} pos=0"); rc = 1
print("clean: every negatively-asserted spy target has a positive twin" if rc == 0 else "FAIL")
sys.exit(rc)
