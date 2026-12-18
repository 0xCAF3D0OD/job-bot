"""Couleur tirée du logo et teinte du haut de la fiche (paquet fiche-logo-teinte du 18.12)."""

import io
import re
from pathlib import Path

from PIL import Image, ImageDraw

from jobbot.logos import color

TOKENS = Path(__file__).resolve().parents[2] / "docs" / "mobile" / "tokens.css"


def png(image: Image.Image) -> bytes:
    out = io.BytesIO()
    image.save(out, "PNG")
    return out.getvalue()


def test_the_most_present_vivid_color_wins() -> None:
    image = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.rectangle((0, 0, 79, 50), fill=(46, 125, 107, 255))  # vert, le plus présent
    draw.rectangle((0, 51, 79, 65), fill=(232, 89, 12, 255))  # orange
    draw.rectangle((0, 66, 79, 79), fill=(20, 20, 20, 255))  # noir : ignoré
    assert color.brand_color(png(image), "image/png") == "#2E7D6B"


def test_black_white_and_grey_are_ignored() -> None:
    image = Image.new("RGB", (64, 64), "white")
    draw = ImageDraw.Draw(image)
    draw.rectangle((10, 10, 40, 40), fill=(0, 0, 0))
    draw.rectangle((40, 40, 60, 60), fill=(128, 128, 128))
    # Peu saturé (sous 45 %) ou sombre (sous 35 %) : pas une couleur vive.
    draw.rectangle((0, 0, 9, 63), fill=(150, 120, 110))
    draw.rectangle((50, 0, 63, 30), fill=(60, 10, 10))
    assert color.brand_color(png(image), "image/png") == ""


def test_svg_takes_the_most_written_vivid_color() -> None:
    svg = (
        b'<svg xmlns="http://www.w3.org/2000/svg"><rect fill="#000"/><rect fill="#000"/>'
        b'<path fill="#E8590C"/><path style="fill:#e8590c"/><circle fill="rgb(46,125,107)"/></svg>'
    )
    assert color.brand_color(svg, "image/svg+xml") == "#E8590C"
    assert color.brand_color(b'<svg><rect fill="#111"/></svg>', "image/svg+xml") == ""


def test_unreadable_image_has_no_color() -> None:
    assert color.brand_color(b"pas une image", "image/png") == ""


def test_tint_matches_the_planches() -> None:
    # LISEZMOI §2 : le vert #2E7D6B et l'orange #E8590C à 18 %.
    assert (color.tint("#2E7D6B", "light"), color.tint("#2E7D6B", "dark")) == ("#1E3036", "#1B2721")
    assert (color.tint("#E8590C", "light"), color.tint("#E8590C", "dark")) == ("#402925", "#3D2010")
    assert color.tint("", "light") is None


def test_tint_lowers_until_every_contrast_holds() -> None:
    for brand in ("#FFD400", "#62D497", "#FF2D55", "#00E5FF", "#E8590C", "#7A5CFF"):
        for theme in ("light", "dark"):
            mixed = color.tint(brand, theme)
            if mixed is None:
                continue
            assert all(color.contrast(text, mixed) >= 4.5 for text in color.TEXT_COLORS)
            assert all(color.contrast(note, mixed) >= 3 for note in color.LARGE_COLORS)


def test_tint_max_follows_the_token() -> None:
    found = re.search(r"--hero-tint-max:\s*(\d+)%", TOKENS.read_text(encoding="utf-8"))
    assert found and int(found.group(1)) / 100 == color.TINT_MAX
