"""Couleur d'une entreprise, tirée de son logo, et teinte du haut de la fiche (paquet
fiche-logo-teinte du 18.12, LISEZMOI §3 ; décision de Kevin du 18.12, 14 h).

La couleur est calculée une seule fois par entreprise, côté serveur, quand le logo est
téléchargé, puis gardée dans `company_logos.color` ; le téléphone et l'ordinateur la lisent, le
navigateur ne calcule rien.

- Couleur : la couleur vive la plus présente du logo. Un pixel (ou une couleur d'un SVG) dont la
  saturation est sous 45 % ou la luminosité sous 35 % (TSL de Photoshop, la valeur du modèle HSV)
  est ignoré : le blanc, le gris et le noir ne comptent pas. Aucune couleur vive : chaîne vide.
- Teinte : la couleur mélangée au fond de la zone (#1B1F2A en clair, #171411 en sombre), à 18 %
  au plus (jeton --hero-tint-max). Si le blanc, le gris de la zone ou un lien n'y tiennent plus
  4,5:1, ou une note 3:1, la part baisse par paliers de 2 %, jusqu'à 0.
"""

import colorsys
import io
import re
import warnings
from collections import Counter
from functools import lru_cache

from PIL import Image

# Seuils du LISEZMOI §3 (saturation et luminosité, de 0 à 1).
MIN_SATURATION = 0.45
MIN_VALUE = 0.35
# Une valeur d'alpha en dessous est tenue pour transparente (comme generic.ALPHA_VISIBLE).
ALPHA_VISIBLE = 16
# Côté de l'image réduite pour compter les couleurs, et pas de regroupement par canal.
SAMPLE_SIDE = 64
BUCKET = 16
MAX_PIXELS = 4_000_000

# --hero-tint-max (docs/mobile/tokens.css), en part de 1 ; paliers de 2 %.
TINT_MAX = 0.18
TINT_STEP = 0.02
# Fonds de la zone du haut de la fiche du téléphone.
BACKGROUNDS = {"light": "#1B1F2A", "dark": "#171411"}
# Ce qui doit rester lisible sur la teinte : texte (4,5:1) et notes en grand (3:1).
# --hero-text, blanc, --hero-muted, --hero-link ; --hero-good, --hero-mid (OfferDetail.vue).
TEXT_COLORS = ("#FFFFFF", "#F3EEE6", "#ABA398", "#AEBDFF")
LARGE_COLORS = ("#62D497", "#F2A766")

_HEX = re.compile(r"#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b")
_RGB = re.compile(r"rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})")


def _vivid(red: int, green: int, blue: int) -> bool:
    _, saturation, value = colorsys.rgb_to_hsv(red / 255, green / 255, blue / 255)
    return saturation >= MIN_SATURATION and value >= MIN_VALUE


def _hex(red: float, green: float, blue: float) -> str:
    return "#{:02X}{:02X}{:02X}".format(*(round(channel) for channel in (red, green, blue)))


def _rgb(color: str) -> tuple[int, int, int]:
    value = color.lstrip("#")
    if len(value) == 3:
        value = "".join(char * 2 for char in value)
    return int(value[0:2], 16), int(value[2:4], 16), int(value[4:6], 16)


def _raster_color(data: bytes) -> str:
    with warnings.catch_warnings():
        warnings.simplefilter("error", Image.DecompressionBombWarning)
        with Image.open(io.BytesIO(data)) as image:
            width, height = image.size
            if width * height > MAX_PIXELS:
                image.draft("RGB", (SAMPLE_SIDE * 4, SAMPLE_SIDE * 4))
            rgba = image.convert("RGBA")
    rgba.thumbnail((SAMPLE_SIDE, SAMPLE_SIDE))
    # Les pixels vifs, regroupés par couleur proche ; la couleur gardée est la moyenne du groupe
    # le plus nombreux.
    groups: dict[tuple[int, int, int], list[tuple[int, int, int]]] = {}
    raw = rgba.tobytes()
    for start in range(0, len(raw), 4):
        red, green, blue, alpha = raw[start : start + 4]
        if alpha < ALPHA_VISIBLE or not _vivid(red, green, blue):
            continue
        key = (red // BUCKET, green // BUCKET, blue // BUCKET)
        groups.setdefault(key, []).append((red, green, blue))
    if not groups:
        return ""
    pixels = max(groups.values(), key=len)
    return _hex(*(sum(pixel[band] for pixel in pixels) / len(pixels) for band in range(3)))


def _svg_color(data: bytes) -> str:
    """SVG : sans le dessiner, la couleur vive la plus souvent écrite (fill, stroke, style)."""
    text = data.decode("utf-8", errors="replace")
    found: Counter[tuple[int, int, int]] = Counter()
    for match in _HEX.finditer(text):
        found[_rgb(match.group(0))] += 1
    for match in _RGB.finditer(text):
        red, green, blue = (min(int(group), 255) for group in match.groups())
        found[(red, green, blue)] += 1
    for (red, green, blue), _count in found.most_common():
        if _vivid(red, green, blue):
            return _hex(red, green, blue)
    return ""


def brand_color(data: bytes, media_type: str) -> str:
    """La couleur vive la plus présente du logo (« #RRGGBB »), ou « » s'il n'en a pas."""
    try:
        if media_type == "image/svg+xml":
            return _svg_color(data)
        return _raster_color(data)
    except (OSError, ValueError, Image.DecompressionBombWarning, Image.DecompressionBombError):
        return ""


def _luminance(color: str) -> float:
    def linear(channel: int) -> float:
        value = channel / 255
        return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4

    red, green, blue = (linear(channel) for channel in _rgb(color))
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue


def contrast(first: str, second: str) -> float:
    lighter, darker = sorted((_luminance(first), _luminance(second)), reverse=True)
    return (lighter + 0.05) / (darker + 0.05)


def _mix(color: str, background: str, part: float) -> str:
    return _hex(
        *(
            part * front + (1 - part) * back
            for front, back in zip(_rgb(color), _rgb(background), strict=True)
        )
    )


@lru_cache(maxsize=4096)
def tint(color: str, theme: str) -> str | None:
    """Fond teinté de la zone du haut pour ce thème ; None sans couleur ou à 0 %."""
    if not color:
        return None
    background = BACKGROUNDS[theme]
    steps = round(TINT_MAX / TINT_STEP)
    for step in range(steps, 0, -1):
        mixed = _mix(color, background, step * TINT_STEP)
        if all(contrast(text, mixed) >= 4.5 for text in TEXT_COLORS) and all(
            contrast(large, mixed) >= 3 for large in LARGE_COLORS
        ):
            return mixed
    return None
