"""Les copies des sauvegardes sur le Mac (make prod-sauvegardes) : 6 mois au plus, comme sur le
serveur (décision de Kevin du 2.12.2026, point 1)."""

import subprocess
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[2] / "deploy" / "prod" / "elaguer-copies.sh"
CHIFFRE = b"JOBA1SV1" + b"\0" * 40


def _elaguer(dossier: Path, aujourdhui: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["bash", str(SCRIPT), str(dossier), aujourdhui],
        capture_output=True,
        text=True,
        check=True,
    )


def test_old_copy_removed_recent_kept(tmp_path: Path) -> None:
    vieille = tmp_path / "jobA1-2026-05-01-0300.jobA1backup"
    limite = tmp_path / "jobA1-2026-05-30-0300.jobA1backup"  # 186 jours avant le 2.12
    recente = tmp_path / "jobA1-2026-11-30-0300.jobA1backup"
    avant = tmp_path / "jobA1-2026-12-01-1015-avant-restauration.jobA1backup"
    liste = tmp_path / "suppressions.json"
    for f in (vieille, limite, recente, avant):
        f.write_bytes(CHIFFRE)
    liste.write_text("{}")
    sortie = _elaguer(tmp_path, "2026-12-02")
    assert not vieille.exists()
    assert limite.exists() and recente.exists() and avant.exists()
    # La liste des comptes supprimés n'est pas une sauvegarde : elle reste.
    assert liste.exists()
    assert "effacées : 1" in sortie.stdout and sortie.stderr == ""


def test_most_recent_copy_always_kept(tmp_path: Path) -> None:
    seule = tmp_path / "jobA1-2025-01-01-0300.jobA1backup"
    seule.write_bytes(CHIFFRE)
    _elaguer(tmp_path, "2026-12-02")
    assert seule.exists()


def test_unencrypted_copy_reported(tmp_path: Path) -> None:
    (tmp_path / "jobA1-2026-12-01-0300.jobA1backup").write_bytes(b"PGDMP en clair")
    sortie = _elaguer(tmp_path, "2026-12-02")
    assert "en-tête chiffré" in sortie.stderr


def test_empty_folder(tmp_path: Path) -> None:
    assert _elaguer(tmp_path, "2026-12-02").returncode == 0
