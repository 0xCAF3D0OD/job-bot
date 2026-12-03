"""La demande « recherche web » à l'IA, commune aux offres du web, à l'employeur, à l'adresse
du registre et aux formations : un modèle, l'outil `web_search` limité en nombre d'usages et
placé en Suisse, la consigne du module et ses données entre balises.

Pas de format JSON imposé : il est incompatible avec les citations de la recherche web.
"""

from typing import Any


def clean(value: str, limit: int | None = 150) -> str:
    """Une donnée sur une ligne, sans `<` ni `>` (elle ne peut pas ouvrir ni fermer une balise
    du message), coupée à `limit` caractères (None : pas de coupe)."""
    text = " ".join(value.replace("<", " ").replace(">", " ").split())
    return text if limit is None else text[:limit]


def web_search_request(
    *, model: str, max_tokens: int, instructions: str, content: str, max_uses: int
) -> dict[str, Any]:
    return {
        "model": model,
        "max_tokens": max_tokens,
        "system": [{"type": "text", "text": instructions}],
        "messages": [{"role": "user", "content": content}],
        "tools": [
            {
                "type": "web_search_20250305",
                "name": "web_search",
                "max_uses": max_uses,
                "user_location": {"type": "approximate", "country": "CH"},
            }
        ],
    }
