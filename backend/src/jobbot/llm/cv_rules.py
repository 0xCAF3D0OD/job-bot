"""Règles du CV que le code applique seul (réponses de Kevin du 11.12.2026, confirmées le 14.12).

- Le titre ne dit jamais de séniorité : ni « Junior », ni un mot plus fort (« Senior », « Lead »,
  « Expert »…). Exemple de Kevin : « DevOps / Platform Engineer ».
- Une certification n'apparaît qu'une fois, dans Formation : une phrase qui la cite ailleurs
  (résumé, expériences, compétences) est retirée.
- Une certification n'est dite obtenue que si le profil donne une date d'obtention
  (docs/regles-lettre.md) : `obtained_without_date` le repère, pour la lettre comme pour le CV.
"""

import re

from jobbot.llm.letter_rules import sentences

# Les mots de séniorité, du plus faible au plus fort, en fr, en et de.
_SENIORITY = re.compile(
    r"(?<!\w)(?:junior|entry[- ]level|d[ée]butant(?:e)?|einsteiger(?:in)?|stagiaire|trainee"
    r"|senior|s[ée]nior|lead|principal|staff|expert(?:e)?|confirm[ée](?:e)?"
    r"|exp[ée]riment[ée](?:e)?|chef|head of|erfahren(?:e|er)?|leitend(?:e|er)?)(?!\w)",
    re.IGNORECASE,
)


# Un séparateur (espace, tirets, barre oblique, virgule, point médian) laissé en bord de titre.
_EDGES = re.compile("^[\\s\\-\u2013\u2014/|,\u00b7:]+|[\\s\\-\u2013\u2014/|,\u00b7:]+$")


def clean_headline(headline: str) -> str:
    """Le titre sans mot de séniorité ; un séparateur laissé seul en tête ou en fin disparaît."""
    text = _SENIORITY.sub("", headline)
    text = re.sub(r"\s+([,;:])", r"\1", " ".join(text.split()))
    return _EDGES.sub("", text)


_CERT_WORD = re.compile(r"certif|zertifi", re.IGNORECASE)
# « Certified Kubernetes Administrator (CKA) » : le nom long, puis le sigle entre parenthèses.
_LONG_AND_SHORT = re.compile(r"([A-Z][\w-]*(?:\s+[A-Z][\w-]*){1,5})\s*\(([A-Z][A-Z0-9-]{1,9})\)")


def certification_names(texts: list[str]) -> list[str]:
    """Les noms d'une certification dans un titre ou un texte de bloc : le sigle entre
    parenthèses ou en capitales (« CKA ») et le nom long qui le précède (« Certified Kubernetes
    Administrator »)."""
    names: list[str] = []
    for text in texts:
        if not _CERT_WORD.search(text):
            continue
        for match in _LONG_AND_SHORT.finditer(text):
            names += [match.group(1), match.group(2)]
        for match in re.finditer(r"\b(?:certification|Zertifizierung)\s+([A-Z]{2,6})\b", text):
            names.append(match.group(1))
        for match in re.finditer(r"\b([A-Z]{2,6})\s+(?:certification|Zertifizierung)\b", text):
            names.append(match.group(1))
    generic = {"Certified", "Certification", "Certificate"}
    return list(dict.fromkeys(n.strip() for n in names if n.strip() not in generic))


def mentions(sentence: str, names: list[str]) -> bool:
    for name in names:
        flags = 0 if name.isupper() else re.IGNORECASE
        if re.search(rf"(?<!\w){re.escape(name)}(?!\w)", sentence, flags):
            return True
    return False


def without_certifications(text: str, names: list[str]) -> str:
    """Le texte sans les phrases qui citent une de ces certifications."""
    if not names:
        return text
    return " ".join(s for s in sentences(text) if not mentions(s, names))


# « obtenue » : la phrase dit la certification acquise, et rien ne dit qu'elle se prépare.
_OBTAINED = re.compile(
    r"(?<!\w)(?:certified|hold(?:s|ing)?|obtained|earned|passed|achieved|certifi[ée]e?s?"
    r"|titulaire|obtenu(?:e)?|r[ée]ussi|zertifiziert(?:e|er)?|erworben|bestanden)(?!\w)",
    re.IGNORECASE,
)
_PREPARING = re.compile(
    r"prepar|pr[ée]par|in progress|en cours|underway|studying|pursuing|working towards?"
    r"|vorbereit|in arbeit|geplant|pr[ée]vu|planned|scheduled",
    re.IGNORECASE,
)
_DATED = re.compile(
    r"(?:obtenu|obtained|earned|passed|achieved|r[ée]ussi|erworben|bestanden|depuis|since|seit"
    r"|certifi\w*|zertifiziert)\D{0,40}(?:19|20)\d\d",
    re.IGNORECASE,
)


def obtained_without_date(sentence: str, sources: list[str]) -> bool:
    """Vrai si la phrase dit obtenue une certification que le profil ne date pas."""
    if not _CERT_WORD.search(sentence) and not _OBTAINED.search(sentence):
        return False
    if _PREPARING.search(sentence) or not _OBTAINED.search(sentence):
        return False
    names = certification_names([sentence, *sources])
    named = [n for n in names if mentions(sentence, [n])]
    if not named and not _CERT_WORD.search(sentence):
        return False
    for source in sources:
        for part in sentences(source):
            relevant = not named or mentions(part, named)
            if relevant and _DATED.search(part) and not _PREPARING.search(part):
                return False
    return True
