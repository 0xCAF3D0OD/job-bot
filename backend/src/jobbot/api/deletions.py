"""Noter une suppression de compte avant de l'effacer (décision de Kevin du 2.12.2026) : une
restauration ne doit jamais faire revenir un compte supprimé (`backup.replay_deletions`)."""

from fastapi import HTTPException, status

from jobbot import backup
from jobbot.log import get_logger
from jobbot.runtime import Runtime

log = get_logger(__name__)


def record_deletion(runtime: Runtime, account: int) -> None:
    """Sans la note, pas de suppression : une restauration ferait revenir le compte."""
    try:
        backup.record_deletion(runtime.settings, account)
    except (OSError, backup.BackupError) as exc:
        # Ni chemin ni détail au client (J-3) ; le type d'erreur au journal.
        log.error("account_deletion_not_recorded", account=account, error=type(exc).__name__)
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "suppression impossible pour l'instant : réessaie plus tard",
        ) from None
