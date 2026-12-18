"""Texte UTF-8 relu en Windows-1252 (« â€“ », « Ã© », « Â » devant une espace insécable).

Deux causes à l'import : un e-mail qui annonce `charset=windows-1252` (ou iso-8859-1) mais
dont le corps est en UTF-8, et un site qui sert déjà le texte abîmé. `utf8_body` traite la
première ; `repair` répare la seconde sur chaque offre importée. Fonctions pures, sans base.
"""

import re

# Les jeux d'un octet qu'un expéditeur annonce à tort pour un corps en UTF-8.
SINGLE_BYTE = {"us-ascii", "ascii", "iso-8859-1", "latin-1", "latin1", "windows-1252", "cp1252"}


def _byte(char: str) -> int | None:
    """L'octet dont `char` est la lecture Windows-1252 (ou Latin-1 pour 0x80 à 0x9F)."""
    try:
        data = char.encode("cp1252")
    except UnicodeEncodeError:
        code = ord(char)
        return code if 0x80 <= code <= 0x9F else None
    return data[0] if len(data) == 1 else None


def _chars(low: int, high: int) -> str:
    found = (chr(c) for c in range(0x80, 0x2200))
    return "".join(re.escape(c) for c in found if (b := _byte(c)) is not None and low <= b <= high)


_CONT = _chars(0x80, 0xBF)
# Une suite d'octets UTF-8 valide, telle qu'elle se lit en Windows-1252 : un octet de tête
# (C2 à F4) suivi de 1 à 3 octets de continuation (80 à BF).
_MOJIBAKE = re.compile(
    f"[{_chars(0xC2, 0xDF)}][{_CONT}]"
    f"|[{_chars(0xE0, 0xEF)}][{_CONT}]{{2}}"
    f"|[{_chars(0xF0, 0xF4)}][{_CONT}]{{3}}"
)


def _decode(match: re.Match[str]) -> str:
    data = bytes(b for c in match.group(0) if (b := _byte(c)) is not None)
    try:
        return data.decode("utf-8")
    except UnicodeDecodeError:
        return match.group(0)


def repair(value: str | None) -> str | None:
    """« IngÃ©nieur » redevient « Ingénieur ». Un texte sain ne change pas : un « é » ou un
    « Â » seul n'est pas une suite UTF-8. Deux passes au plus, pour un texte abîmé deux fois."""
    if not value:
        return value
    for _ in range(2):
        fixed = _MOJIBAKE.sub(_decode, value)
        if fixed == value:
            break
        value = fixed
    return value


def utf8_body(payload: bytes, declared: str | None, content: str) -> str:
    """Le corps d'un e-mail : en UTF-8 s'il l'est, même quand l'en-tête annonce un jeu d'un
    octet. Un vrai texte Windows-1252 accentué n'est presque jamais de l'UTF-8 valide."""
    if (declared or "").lower() not in SINGLE_BYTE or payload.isascii():
        return content
    try:
        return payload.decode("utf-8")
    except UnicodeDecodeError:
        return content
