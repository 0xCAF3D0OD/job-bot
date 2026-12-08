"""Ce que les commandes partagent : la configuration lue (ou l'arrêt avec le code 2), l'âge de la
dernière sauvegarde, une taille de fichier en clair."""

import sys
from datetime import datetime, timedelta

from jobbot.log import configure_logging
from jobbot.settings import ConfigError, Settings, load_settings

EXIT_CONFIG_ERROR = 2


def cli_settings() -> Settings:
    try:
        settings = load_settings()
    except ConfigError as exc:
        print(f"Configuration invalide :\n{exc}", file=sys.stderr)
        raise SystemExit(EXIT_CONFIG_ERROR) from exc
    configure_logging(settings)
    return settings


def backup_age(status: dict[str, object], now: datetime) -> str | None:
    """L'âge de la dernière sauvegarde réussie, en clair (« 3 h »), si elle a moins de 24 h."""
    from jobbot import backup

    last = backup._when(status.get("last_at"))
    if last is None or now - last > timedelta(hours=24):
        return None
    hours = int((now - last).total_seconds() // 3600)
    return f"{hours} h" if hours else "moins d'une heure"


def size_label(size: int) -> str:
    return f"{size / 1_000_000:.1f} Mo" if size >= 1_000_000 else f"{max(1, round(size / 1000))} Ko"
