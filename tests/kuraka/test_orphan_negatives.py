"""Regresion de arbol completo para el detector de huerfanos (S7b-C, AC1-AC3).

Cubre el suelo de seguridad (Phases 3.9/7): corre `orphan-negatives.py`
sobre TODOS los `*.test.ts(x)` bajo backend/ y frontend/ que usan
`vi.spyOn(`. El papel de DIFF (Phases 4/5) vive en
`.claude/project/conventions/green-gate-reach.md` como comando de
orquestador, no aqui (rules/19 R-CONTROL: exit 2 != exit 0 != exit 1,
ver los tres tests de este modulo).
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

import pytest

EXCLUDED_DIR_NAMES = {"node_modules", "dist"}


def _collect_spy_test_files(repo_root: Path) -> list[Path]:
    """`**/*.test.ts(x)` bajo backend/ y frontend/ que contienen `vi.spyOn(`.

    Excluye cualquier ruta con un segmento `node_modules` o `dist` (E-10).
    """
    files: list[Path] = []
    for root_name in ("backend", "frontend"):
        root = repo_root / root_name
        if not root.is_dir():
            continue
        for pattern in ("*.test.ts", "*.test.tsx"):
            for candidate in root.rglob(pattern):
                if EXCLUDED_DIR_NAMES & set(candidate.parts):
                    continue
                try:
                    text = candidate.read_text(encoding="utf-8")
                except (UnicodeDecodeError, OSError):
                    continue
                if "vi.spyOn(" in text:
                    files.append(candidate)
    return sorted(files)


@pytest.fixture()
def orphan_script(repo_root: Path) -> Path:
    script = repo_root / ".claude" / "project" / "scripts" / "orphan-negatives.py"
    if not script.is_file():
        pytest.skip("orphan-negatives.py not mounted (no .claude/project layer)")
    return script


def test_should_pair_negative_spy_assertions_with_a_positive_twin(
    repo_root: Path, orphan_script: Path
) -> None:
    # Arrange
    files = _collect_spy_test_files(repo_root)
    if not files:
        pytest.skip("no *.test.ts(x) with vi.spyOn( under backend/frontend")

    # Act
    result = subprocess.run(
        [sys.executable, str(orphan_script), *[str(f) for f in files]],
        capture_output=True,
        text=True,
    )

    # Assert
    assert result.returncode == 0, (
        f"orphan-negatives.py found unpaired negative spy assertions "
        f"(returncode={result.returncode}):\n{result.stdout}\n{result.stderr}"
    )


def test_should_flag_a_planted_orphan(tmp_path: Path, orphan_script: Path) -> None:
    # Arrange
    planted = tmp_path / "planted.test.ts"
    planted.write_text(
        'const spy = vi.spyOn(fs, "readFileSync");\n'
        "expect(spy).not.toHaveBeenCalled();\n",
        encoding="utf-8",
    )

    # Act
    result = subprocess.run(
        [sys.executable, str(orphan_script), str(planted)],
        capture_output=True,
        text=True,
    )

    # Assert
    assert result.returncode == 1
    assert "ORPHAN" in result.stdout


def test_should_exit_2_when_given_no_targets(orphan_script: Path) -> None:
    # Arrange / Act
    result = subprocess.run(
        [sys.executable, str(orphan_script)],
        capture_output=True,
        text=True,
    )

    # Assert
    assert result.returncode == 2
    assert "INSTRUMENT-NO-TARGET" in result.stderr
