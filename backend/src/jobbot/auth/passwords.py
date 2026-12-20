"""Mots de passe hachés avec scrypt (bibliothèque standard), jamais gardés en clair."""

import base64
import hashlib
import hmac
import secrets

import httpx

from jobbot.log import get_logger

# Paramètres scrypt : environ 16 Mo de mémoire et quelques dizaines de ms par essai.
N, R, P = 2**14, 8, 1
KEY_LENGTH = 64
# 15 caractères au moins pour tout nouveau mot de passe : invitation, demande de compte,
# `jobbot set-password` et « Mot de passe oublié » (NIST SP 800-63B, décisions de Kevin du
# 1.12.2026). La connexion ne vérifie pas la longueur : un mot de passe plus court, choisi avant,
# reste valable jusqu'au prochain changement.
MIN_LENGTH = 15
# Un mot de passe choisi depuis « Mot de passe oublié » : en plus, 200 caractères au plus (la
# limite des formulaires, bien plus que les 64 demandés), collage autorisé, aucune règle de
# composition, pas un mot de passe fuité.
NEW_MIN_LENGTH = MIN_LENGTH
MAX_LENGTH = 200
# Le refus d'un mot de passe connu des fuites (décision de Kevin du 1.12.2026, planche
# MotDePasseNouveauFuite) : un code, la phrase est dans l'interface
# (frontend/src/lib/erreursPhrases.ts).
PWNED_REFUSAL = "mot_de_passe_compromis"
PWNED_URL = "https://api.pwnedpasswords.com/range/"
PWNED_TIMEOUT_S = 5

log = get_logger(__name__)


def _b64(data: bytes) -> str:
    return base64.b64encode(data).decode("ascii")


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    key = hashlib.scrypt(password.encode(), salt=salt, n=N, r=R, p=P, dklen=KEY_LENGTH)
    return f"scrypt${N}${R}${P}${_b64(salt)}${_b64(key)}"


def verify_password(password: str, stored: str) -> bool:
    try:
        scheme, n, r, p, salt, key = stored.split("$")
        if scheme != "scrypt":
            return False
        expected = base64.b64decode(key)
        found = hashlib.scrypt(
            password.encode(),
            salt=base64.b64decode(salt),
            n=int(n),
            r=int(r),
            p=int(p),
            dklen=len(expected),
        )
    except (ValueError, TypeError):
        return False
    return hmac.compare_digest(found, expected)


def check_strength(password: str) -> str | None:
    """Code du refus (catalogue de jobbot/api/erreurs.py), ou None si le mot de passe convient."""
    if len(password) < MIN_LENGTH:
        return "mot_de_passe_court"
    if password.strip() != password:
        return "mot_de_passe_espaces"
    return None


def check_new(password: str) -> str | None:
    """La règle d'un mot de passe choisi depuis « Mot de passe oublié » (sans la liste des
    mots de passe fuités, voir `is_pwned`) : raison du refus, ou None."""
    if len(password) < NEW_MIN_LENGTH:
        return "mot_de_passe_court"
    if len(password) > MAX_LENGTH:
        return "mot_de_passe_long"
    if password.strip() != password:
        return "mot_de_passe_espaces"
    return None


def limits(code: str) -> dict[str, int]:
    """Les nombres qui vont avec un refus, pour la phrase de l'interface."""
    if code == "mot_de_passe_court":
        return {"min": MIN_LENGTH}
    if code == "mot_de_passe_long":
        return {"max": MAX_LENGTH}
    return {}


# Les refus en clair, pour la ligne de commande de l'exploitant.
READABLE = {
    "mot_de_passe_court": f"au moins {MIN_LENGTH} caractères",
    "mot_de_passe_long": f"{MAX_LENGTH} caractères au plus",
    "mot_de_passe_espaces": "pas d'espace au début ni à la fin",
}


async def is_pwned(password: str, client: httpx.AsyncClient | None = None) -> bool:
    """Le mot de passe figure dans les fuites connues (Have I Been Pwned, API k-anonyme) :
    seuls les 5 premiers caractères de son empreinte SHA-1 partent, la réponse est complétée
    de lignes vides (« Add-Padding ») pour que sa taille ne trahisse rien. Service injoignable :
    le mot de passe est accepté, et le journal le dit (jamais le mot de passe ni l'empreinte)."""
    digest = hashlib.sha1(password.encode(), usedforsecurity=False).hexdigest().upper()
    prefix, suffix = digest[:5], digest[5:]
    try:
        if client is None:
            async with httpx.AsyncClient(timeout=PWNED_TIMEOUT_S) as own:
                response = await own.get(PWNED_URL + prefix, headers={"Add-Padding": "true"})
        else:
            response = await client.get(PWNED_URL + prefix, headers={"Add-Padding": "true"})
        response.raise_for_status()
    except httpx.HTTPError as exc:
        log.warning("pwned_check_unavailable", error=type(exc).__name__)
        return False
    for line in response.text.splitlines():
        found, _, count = line.partition(":")
        if found.strip() == suffix and count.strip() not in ("", "0"):
            return True
    return False
