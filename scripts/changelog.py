"""L'historique des versions, assemblé (1.6.36), numéroté dans l'ordre des fusions.

Une PR dépose un fragment sans numéro, `changelog.d/<sujet>.md` (minuscules, chiffres et tirets) :
sa première ligne est le contenu de la version, une ligne facultative « État : … » remplace l'état
par défaut (« livrée »). Le numéro n'est plus écrit dans un fichier (décision de Kevin du 8.12 :
aucune action ne pousse sur main) : à chaque assemblage, les fragments reçoivent les numéros qui
suivent le dernier `changelog.d/X.Y.Z.md`, dans l'ordre où main les a reçus (l'historique de git).
`CHANGELOG.md` n'est pas suivi par git : il est assemblé là où il sert (images du serveur, `make`).

    python3 scripts/changelog.py            # assemble CHANGELOG.md
    python3 scripts/changelog.py --check    # vérifie les fichiers de changelog.d (CI)
"""

from __future__ import annotations

import re
import subprocess
import sys
from collections.abc import Callable
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FOLDER = ROOT / "changelog.d"
TARGET = ROOT / "CHANGELOG.md"
NAME = re.compile(r"^(\d+)\.(\d+)\.(\d+)\.md$")
FRAGMENT = re.compile(r"^[a-z0-9][a-z0-9-]*\.md$")
STATE = re.compile(r"^État\s*:\s*(.+)$")

HEADER = """# Historique des versions

Une ligne par version, la plus récente en bas. Le détail de chaque version (ce qui change, ce
qui est vérifié) est dans le document de cadrage qu'elle cite.

**Ce fichier est assemblé, hors de git.** Une PR dépose `changelog.d/<sujet>.md`, sans numéro (la
première ligne : le contenu ; une ligne « État : … » facultative, sinon « livrée ») ;
`scripts/changelog.py` lui donne le numéro suivant, dans l'ordre des fusions, et assemble ce tableau.

| Version | Contenu | État |
|---|---|---|
"""


def version(path: Path) -> tuple[int, int, int]:
    match = NAME.match(path.name)
    if not match:
        raise ValueError(
            f"{path.name} : le nom doit être <sujet>.md (minuscules, chiffres, tirets) ou X.Y.Z.md"
        )
    major, minor, patch = match.groups()
    return int(major), int(minor), int(patch)


def entry(path: Path) -> tuple[str, str]:
    """Le contenu et l'état d'une version, depuis son fichier."""
    lines = [line.strip() for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
    state = "livrée"
    content: list[str] = []
    for line in lines:
        found = STATE.match(line)
        if found:
            state = found.group(1).strip()
        else:
            content.append(line)
    if len(content) != 1:
        lines_found = len(content)
        raise ValueError(
            f"{path.name} : une seule ligne de contenu attendue, {lines_found} trouvée(s)"
        )
    if "|" in content[0] or "|" in state:
        raise ValueError(f"{path.name} : pas de « | », il couperait la ligne du tableau")
    return content[0], state


def files(folder: Path = FOLDER) -> list[Path]:
    """Les versions numérotées, dans l'ordre des numéros."""
    found = [path for path in folder.iterdir() if NAME.match(path.name)]
    return sorted(found, key=version)


def fragments(folder: Path = FOLDER) -> list[Path]:
    """Les fragments pas encore numérotés, par nom."""
    return sorted(path for path in folder.iterdir() if FRAGMENT.match(path.name))


def merged_at(path: Path) -> tuple[int, str]:
    """L'ordre de fusion d'un fragment : la date du commit de main qui l'a ajouté (premier parent,
    donc la fusion elle-même, et non le commit de la PR), puis son nom. Sans historique (copie
    superficielle), le nom seul."""
    result = subprocess.run(
        ["git", "log", "--first-parent", "--diff-filter=A", "--format=%ct", "-1", "--", path.name],
        cwd=path.parent, capture_output=True, text=True, check=False,
    )
    stamp = result.stdout.strip()
    return (int(stamp) if stamp.isdigit() else 0, path.name)


def numbered(
    folder: Path = FOLDER, order: Callable[[Path], tuple[int, str]] = merged_at
) -> list[tuple[str, Path]]:
    """Toutes les versions, dans l'ordre : les fichiers déjà numérotés, puis chaque fragment avec
    le numéro suivant, dans l'ordre de fusion. Rien n'est renommé."""
    done = files(folder)
    versions = [(path.stem, path) for path in done]
    major, minor, patch = version(done[-1]) if done else (0, 0, 0)
    for path in sorted(fragments(folder), key=order):
        patch += 1
        versions.append((f"{major}.{minor}.{patch}", path))
    return versions


def assemble(
    folder: Path = FOLDER, order: Callable[[Path], tuple[int, str]] = merged_at
) -> str:
    rows = []
    for name, path in numbered(folder, order):
        content, state = entry(path)
        rows.append(f"| {name} | {content} | {state} |")
    return HEADER + "\n".join(rows) + "\n"


def check(folder: Path = FOLDER) -> list[str]:
    errors = []
    for path in folder.iterdir():
        if path.name == "README.md":
            continue
        try:
            if not FRAGMENT.match(path.name):
                version(path)
            entry(path)
        except ValueError as error:
            errors.append(str(error))
    return errors


def main(argv: list[str]) -> int:
    if "--check" in argv:
        errors = check()
        for error in errors:
            print(error, file=sys.stderr)
        count = len(files()) + len(fragments()) if not errors else "?"
        waiting = len(fragments()) if not errors else "?"
        print(f"changelog.d : {count} versions, dont {waiting} numérotées à l'assemblage, {len(errors)} erreur(s)")
        return 1 if errors else 0
    TARGET.write_text(assemble(), encoding="utf-8")
    print(f"{TARGET.name} assemblé : {len(numbered())} versions")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
