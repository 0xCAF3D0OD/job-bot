"""Code mort du serveur (vulture), bloquant en CI avec --strict (décisions de Kevin du 9.12.2026).

Lance vulture sur backend/src, puis sépare ses résultats en deux listes :
  - « à examiner » : fonctions, méthodes, classes, variables ou branches que rien n'appelle ;
  - « faux positifs exclus » : usages dynamiques que vulture ne peut pas voir (règles ci-dessous).

Exceptions documentées (usages dynamiques) :
  1. Migrations Alembic (db/migrations) : chargées par Alembic, jamais importées.
  2. Fonctions décorées par une route FastAPI (@router.*, @tokens_router.*, @app.*), y compris les routes
     Get'emAll : appelées par le serveur web.
  3. Commandes de la ligne de commande (@register) : appelées par cli/.
  4. Validateurs Pydantic (@field_validator, @model_validator), écouteurs SQLAlchemy (@event.listens_for),
     propriétés et caches (@property, @cache) : appelés par la bibliothèque.
  5. Champs déclarés dans le corps d'une classe (`nom: type` ou `nom: type = valeur`) : champs de schéma
     Pydantic, de modèle SQLAlchemy, de dataclass, de TypedDict ou de NamedTuple, lus par la sérialisation,
     la base ou l'appelant ; et `model_config`, `__tablename__`, `__table_args__`.
  6. Méthodes et attributs à nom fixé par une bibliothèque (LIBRARY ci-dessous) : `dispatch` (middleware
     Starlette), `afterFlowable` (reportlab), `handle_starttag`, `handle_data`, `handle_endtag` (HTMLParser),
     `should_exit` (uvicorn), `isolation_level` (psycopg), `handlers`, `disabled` (logging), réglages de page
     et de paragraphe de python-docx (`page_width`, `space_after`, `rgb`, …) : lus par la bibliothèque.
  7. Membres d'une énumération (classe StrEnum, Enum, IntEnum) : lus par leur valeur (base, JSON).
  8. Écriture d'un attribut déclaré comme champ d'un modèle SQLAlchemy ou d'un schéma Pydantic
     (`user.password_changed_at = now`, `out.has_logo = True`) : l'écriture est enregistrée en base ou
     renvoyée au client, vulture ne voit que l'absence de lecture en Python.
  9. Classes citées seulement dans une annotation entre guillemets (`list["ScorePoint"]`) : vulture ne lit pas
     ces références différées.
  10. Noms gardés par décision (KEPT ci-dessous) : `FAMILIES` (db/policies.py), la table de référence des
      familles de données, vérifiée par test_policies (décision de Kevin du 9.12.2026).

Rien n'est supprimé par ce script. Usage : python3 scripts/code_mort_serveur.py [--strict]
(--strict rend un code de sortie 1 s'il reste quelque chose « à examiner » ; sans lui, toujours 0).
"""

from __future__ import annotations

import ast
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BACKEND = ROOT / "backend"
DECORATORS = "@router.*,@tokens_router.*,@app.*,@register,@field_validator,@model_validator,@event.listens_for,@property,@cache"
NAMES = {"model_config", "__tablename__", "__table_args__"}
LIBRARY = {
    "dispatch", "afterFlowable", "handle_starttag", "handle_data", "handle_endtag", "should_exit",
    "isolation_level", "handlers", "disabled",
    # python-docx : section et paragraph_format
    "page_height", "page_width", "left_margin", "right_margin", "top_margin", "bottom_margin",
    "space_after", "space_before", "line_spacing", "line_spacing_rule", "left_indent", "alignment", "rgb",
}
KEPT = {"FAMILIES"}
PERSISTED = {"BaseModel", "Base", "DeclarativeBase", "BaseSettings"}
ENUMS = {"StrEnum", "Enum", "IntEnum"}
LINE = re.compile(r"(?P<file>.+?):(?P<line>\d+): unused (?P<kind>\w+(?: \w+)?) '(?P<name>[^']+)' \((?P<conf>\d+)% confidence")


def class_fields(path: Path) -> set[int]:
    """Lignes des champs déclarés directement dans le corps d'une classe (règle 5)."""
    tree = ast.parse(path.read_text(encoding="utf-8"))
    lines: set[int] = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.ClassDef):
            for item in node.body:
                if isinstance(item, ast.AnnAssign):
                    lines.add(item.lineno)
    return lines


def base_names(node: ast.ClassDef) -> set[str]:
    return {b.id if isinstance(b, ast.Name) else b.attr for b in node.bases if isinstance(b, ast.Name | ast.Attribute)}


def scan(src: Path) -> tuple[set[str], set[tuple[Path, int]], set[tuple[Path, str]]]:
    """Champs de modèles et schémas (règle 8), lignes de membres d'énumération (règle 7),
    noms cités dans une annotation entre guillemets, par fichier (règle 9)."""
    bases: dict[str, set[str]] = {}
    fields: dict[str, set[str]] = {}
    enum_lines: set[tuple[Path, int]] = set()
    quoted: set[tuple[Path, str]] = set()
    for path in src.rglob("*.py"):
        tree = ast.parse(path.read_text(encoding="utf-8"))
        for node in ast.walk(tree):
            if isinstance(node, ast.ClassDef):
                bases[node.name] = base_names(node)
                fields[node.name] = {i.target.id for i in node.body if isinstance(i, ast.AnnAssign) and isinstance(i.target, ast.Name)}
                if bases[node.name] & ENUMS:
                    enum_lines |= {(path, i.lineno) for i in node.body if isinstance(i, ast.Assign)}
            annotations = []
            if isinstance(node, ast.AnnAssign):
                annotations.append(node.annotation)
            elif isinstance(node, ast.arg) and node.annotation:
                annotations.append(node.annotation)
            elif isinstance(node, ast.FunctionDef | ast.AsyncFunctionDef) and node.returns:
                annotations.append(node.returns)
            for ann in annotations:
                for c in ast.walk(ann):
                    if isinstance(c, ast.Constant) and isinstance(c.value, str):
                        quoted |= {(path, w) for w in re.findall(r"[A-Za-z_]\w*", c.value)}
    persisted, changed = set(PERSISTED), True
    while changed:
        changed = False
        for name, b in bases.items():
            if name not in persisted and b & persisted:
                persisted.add(name)
                changed = True
    model_fields = set().union(*(fields[n] for n in persisted if n in fields))
    return model_fields, enum_lines, quoted


def main() -> int:
    strict = "--strict" in sys.argv
    out = subprocess.run(
        ["uv", "run", "vulture", "src", "--min-confidence", "60", "--exclude", "src/jobbot/db/migrations", "--ignore-decorators", DECORATORS],
        cwd=BACKEND, capture_output=True, text=True, check=False,
    ).stdout
    keep, skipped = [], []
    cache: dict[Path, set[int]] = {}
    model_fields, enum_lines, quoted = scan(BACKEND / "src")
    for raw in out.splitlines():
        m = LINE.match(raw)
        if not m:
            continue
        path = BACKEND / m["file"]
        if m["name"] in NAMES:
            skipped.append((raw, "5. nom réservé (modèle, schéma)"))
            continue
        if m["name"] in KEPT:
            skipped.append((raw, "10. gardé par décision (table de référence)"))
            continue
        if m["name"] in LIBRARY:
            skipped.append((raw, "6. nom fixé par une bibliothèque"))
            continue
        if m["kind"] == "variable" and (path, int(m["line"])) in enum_lines:
            skipped.append((raw, "7. membre d'énumération"))
            continue
        if m["kind"] == "attribute" and m["name"] in model_fields:
            skipped.append((raw, "8. écriture d'un champ de modèle ou de schéma"))
            continue
        if m["kind"] == "class" and (path, m["name"]) in quoted:
            skipped.append((raw, "9. classe citée dans une annotation entre guillemets"))
            continue
        if m["kind"] in ("variable", "attribute"):
            fields = cache.setdefault(path, class_fields(path))
            if int(m["line"]) in fields:
                skipped.append((raw, "5. champ de classe (schéma, modèle, dataclass)"))
                continue
        keep.append(raw)
    print(f"## Code mort du serveur (vulture)\n\nÀ examiner : {len(keep)} · faux positifs exclus : {len(skipped)}\n")
    print("### À examiner\n")
    print("\n".join(f"- {k}" for k in keep) or "Rien.")
    by_rule: dict[str, int] = {}
    for _, rule in skipped:
        by_rule[rule] = by_rule.get(rule, 0) + 1
    print("\n### Faux positifs exclus\n")
    print("\n".join(f"- {rule} : {n}" for rule, n in sorted(by_rule.items())) or "Aucun.")
    return 1 if strict and keep else 0


if __name__ == "__main__":
    sys.exit(main())
