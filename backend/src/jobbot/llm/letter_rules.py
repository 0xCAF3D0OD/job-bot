"""Les règles de rédaction de la lettre, vérifiées sans l'IA (décision de Kevin du 10.12.2026).

Une lettre Pictet (DevOps) avouait ses manques en conclusion, ouvrait sur « That … » sans rien
avant, ne disait jamais pour quel poste elle était écrite, ouvrait chaque paragraphe sur une
rubrique de l'annonce (« On infrastructure as code, … »), commençait par la nationalité et le
domicile, se disait « junior », et réécrivait « 1-3 min → 2-5 secondes » en « one to five minutes
to roughly five seconds ». Les règles sont dans docs/regles-lettre.md ; ce module vérifie celles
qu'un code peut vérifier, en français, en anglais et en allemand.

Deux familles :
- les métriques (`metrics`, `metric_problems`) : un nombre ou un intervalle suivi d'une unité est
  une chaîne figée du profil ; la lettre le recopie tel quel (seule l'unité peut être traduite),
  sans l'arrondir ni l'adoucir (« environ », « roughly »). Branché sur llm/claims.py ;
- la forme (`check`) : aveu de manque, démonstratif en tête, phrase 1 qui ne dit pas le poste,
  paragraphe ouvert sur une catégorie, logistique, auto-étiquette de séniorité, plus de 4
  paragraphes, trop de technologies dans une phrase, tournure de texte généré (llm/style.py).

Une phrase signalée part à la correction ; ce qui reste ensuite est réglé par `enforce` (phrase
retirée, mot retiré, paragraphes regroupés) ou reste « à revoir » dans la relecture.
"""

import re
import unicodedata
from dataclasses import dataclass
from typing import Any

MAX_PARAGRAPHS = 4
MAX_TECH_PER_SENTENCE = 3

# --- Préparation du texte -------------------------------------------------------------------

_SAME_LENGTH = {
    "\u2010": "-", "\u2011": "-", "\u2012": "-", "\u2013": "-", "\u2014": "-", "\u2212": "-",
    "\u2019": "'", "\u2018": "'", "\u00a0": " ", "\u202f": " ", "\u2009": " ",
}  # fmt: skip


def _prep(text: str) -> str:
    """Minuscules sans accents, tirets et apostrophes unifiés, MÊME LONGUEUR que le texte (pour
    retrouver la chaîne d'origine d'une métrique)."""
    out = []
    for char in text:
        char = _SAME_LENGTH.get(char, char)
        base = unicodedata.normalize("NFKD", char)[:1] or char
        lowered = base.lower()
        out.append(lowered if len(lowered) == 1 else base)
    return "".join(out)


_SENTENCE = re.compile(r"(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Ý«\"(])")


def sentences(text: str) -> list[str]:
    return [s.strip() for s in _SENTENCE.split(text) if s.strip()]


# --- Métriques ------------------------------------------------------------------------------

_WORD_NUMBERS = {
    "un": 1, "une": 1, "deux": 2, "trois": 3, "quatre": 4, "cinq": 5, "six": 6, "sept": 7,
    "huit": 8, "neuf": 9, "dix": 10, "onze": 11, "douze": 12, "quinze": 15, "vingt": 20,
    "trente": 30, "quarante": 40, "cinquante": 50, "cent": 100,
    "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "seven": 7, "eight": 8, "nine": 9,
    "ten": 10, "eleven": 11, "twelve": 12, "fifteen": 15, "twenty": 20, "thirty": 30,
    "forty": 40, "fifty": 50, "hundred": 100,
    "ein": 1, "eine": 1, "einer": 1, "zwei": 2, "drei": 3, "vier": 4, "funf": 5, "sechs": 6,
    "sieben": 7, "acht": 8, "neun": 9, "zehn": 10, "zwolf": 12, "zwanzig": 20, "dreissig": 30,
    "vierzig": 40, "funfzig": 50, "hundert": 100,
}  # fmt: skip
_UNITS = {
    "ms": r"ms|millisec\w*|millisekunden?",
    "s": r"s|sec|secs|seconds?|secondes?|sekunden?|sek",
    "min": r"min|mins|minutes?|minuten?",
    "h": r"h|hrs?|hours?|heures?|stunden?|std",
    "jour": r"days?|jours?|journees?|tage?n?",
    "semaine": r"weeks?|semaines?|wochen?",
    "mois": r"months?|mois|monate?n?",
    "an": r"years?|ans?|annees?|jahre?n?",
    "pourcent": r"%|percent|per cent|pour ?cent|prozent",
    "octet": r"[kmgt]b|kilobytes?|megabytes?|gigabytes?|terabytes?|kilo-?octets?"
    r"|mega-?octets?|giga-?octets?|tera-?octets?",
}
_NUM = (
    r"(?<![\w.,'])(?:\d{1,3}(?:'\d{3})+(?!\d)|\d+(?:[.,]\d+)?)"
    r"|\b(?:" + "|".join(sorted(_WORD_NUMBERS, key=len, reverse=True)) + r")\b"
)
_RANGE = r"\s*(?:-|to|a|bis|et|and|ou|or)\s*"
_UNIT = "|".join(f"(?P<u_{name}>{pattern})" for name, pattern in _UNITS.items())
_METRIC = re.compile(rf"(?P<a>{_NUM})(?:{_RANGE}(?P<b>{_NUM}))?\s?(?:{_UNIT})(?![\w])")
_APPROX = re.compile(
    r"(?:roughly|about|around|approximately|approx\.?|nearly|almost|some|over|more than"
    r"|less than|under|up to|circa|environ|env\.|pres de|presque|quelque|plus de|moins de"
    r"|jusqu'a|jusqu a|etwa|rund|ungefahr|fast|knapp|uber|mehr als|weniger als|bis zu|ca\.|~)"
    r"\s*$"
)


@dataclass(frozen=True)
class Metric:
    """Une métrique : la chaîne d'origine, ses nombres (triés), son unité, et si elle est adoucie
    (« environ », « roughly ») dans le texte."""

    text: str
    numbers: tuple[float, ...]
    unit: str
    approx: bool

    @property
    def key(self) -> tuple[tuple[float, ...], str, bool]:
        return (self.numbers, self.unit, self.approx)


def _value(token: str) -> float:
    token = token.strip()
    if token in _WORD_NUMBERS:
        return float(_WORD_NUMBERS[token])
    return float(token.replace("'", "").replace(",", "."))


def metrics(text: str) -> list[Metric]:
    """Les métriques d'un texte (un nombre ou un intervalle suivi d'une unité)."""
    prepared = _prep(text)
    found: list[Metric] = []
    for match in _METRIC.finditer(prepared):
        unit = next(
            name[2:] for name, value in match.groupdict().items() if name.startswith("u_") and value
        )
        numbers = tuple(sorted(_value(match.group(g)) for g in ("a", "b") if match.group(g)))
        before = prepared[max(0, match.start() - 20) : match.start()]
        approx = bool(_APPROX.search(before))
        found.append(Metric(text[match.start() : match.end()], numbers, unit, approx))
    return found


def frozen_metrics(sources: list[str]) -> list[str]:
    """Les métriques du profil, mot pour mot et sans doublon, à donner à la rédaction."""
    seen: dict[str, None] = {}
    for source in sources:
        for metric in metrics(source):
            seen.setdefault(metric.text.strip(), None)
    return list(seen)


def metric_problems(
    sentence: str, sources: list[str], *, years: set[int] | None = None
) -> list[str]:
    """Les métriques d'une phrase qui ne sont pas recopiées d'une source (nombres, unité et
    adoucissement compris). `years` : les durées en années que la source permet (2021-2025)."""
    allowed = {m.key for source in sources for m in metrics(source)}
    problems = []
    for metric in metrics(sentence):
        if metric.key in allowed:
            continue
        if (
            metric.unit == "an"
            and not metric.approx
            and len(metric.numbers) == 1
            and int(metric.numbers[0]) in (years or set())
        ):
            continue
        problems.append(metric.text.strip())
    return problems


# --- Forme de la lettre ---------------------------------------------------------------------


def _rx(*patterns: str) -> re.Pattern[str]:
    """Des motifs en mots entiers ; un motif qui finit par une espace ou une apostrophe
    (« je n'ai pas d' ») peut être suivi d'une lettre."""
    return re.compile(r"(?<![\w])(?:" + "|".join(patterns) + r")(?!(?<=\w)\w)")


# Un aveu de manque ou de limite : se traite à l'oral, jamais dans la lettre.
_ADMISSION = _rx(
    # Les annonces d'un aveu (lettre Auterion du 11.12.2026 : « To be transparent: my experience
    # consists of two internships… »).
    r"to be (?:fully |completely )?(?:transparent|honest|frank|clear)",
    r"in (?:all )?(?:transparency|honesty)",
    r"(?:pour etre|en toute) (?:transparent|transparence|honnete|honnetete|franc|franchise)",
    r"(?:ehrlich|offen) gesagt",
    r"um (?:ehrlich|transparent) zu sein",
    r"(?:experience|background) (?:consists|is limited|comes)"
    r" (?:only |mainly |largely )?(?:of|to|from)",
    r"(?:only|just) (?:two|three|\w+) internships",
    r"(?:is|lies) outside (?:the|my)",
    r"where i have been (?:searching|looking)",
    r"(?:se trouve|est|sont|reste) en dehors (?:des|de la|de ma|du)",
    r"ausserhalb (?:der|meiner|des)",
    r"rather than \w+ years",
    r"(?:do|does|did) not (?:yet )?have",
    r"don'?t (?:yet )?have",
    r"have not (?:yet )?(?:had|worked|used)",
    r"haven'?t (?:yet )?(?:had|worked|used)",
    r"(?:my|i have) (?:limited|little) (?:experience|exposure)",
    r"(?:lack|lacking) (?:of )?(?:experience|professional|direct)",
    r"comes? mainly from internships",
    r"mainly from internships",
    r"although i (?:am|have|do)",
    r"while i (?:lack|do not|don'?t|have not|haven'?t)",
    r"my english is (?:at )?(?:a )?b[12]",
    r"(?:my )?\w+ is at (?:a )?[abc][12] level",
    r"not (?:yet )?(?:fluent|native)",
    r"i am (?:still )?(?:new|learning)",
    r"je n'?ai pas (?:encore )?(?:d'|de |eu|travaille|utilise|les)",
    r"je ne (?:dispose|possede) pas",
    r"(?:bien|meme) (?:que|si) je (?:n'|ne )",
    r"mon experience (?:vient|provient) (?:surtout|principalement|essentiellement)",
    r"plutot que (?:de )?\w+ ans",
    r"(?:mon|ma) (?:anglais|allemand|niveau d'\w+) (?:est|reste)"
    r" (?:de niveau |au niveau )?[abc][12]",
    r"niveau [abc][12]",
    r"(?:il me manque|me manque|manque d'experience|peu d'experience|experience limitee)",
    r"ich habe (?:noch )?(?:keine|wenig|nicht)",
    r"(?:obwohl|auch wenn) ich (?:noch )?(?:keine|nicht|wenig)",
    r"fehlende? (?:erfahrung|praxis)",
    r"auf (?:dem )?niveau [abc][12]",
)
_DEMONSTRATIVE = re.compile(
    r"^(?:that|this|these|those|such|cette|cet|ce|ces|tel|telle|tels|telles|cela|ceci"
    r"|dies|diese|dieser|dieses|diesen|solch\w*|jene\w*)(?![\w])"
)
_OPENING = {
    "en": re.compile(r"\bi am (?:writing to )?apply(?:ing)?\b|\bi am submitting\b"),
    "fr": re.compile(
        r"\bje (?:vous )?(?:postule|adresse ma candidature|presente ma candidature"
        r"|soumets ma candidature|propose ma candidature)"
    ),
    "de": re.compile(r"\b(?:hiermit )?bewerbe ich mich\b|\bich bewerbe mich\b"),
}
_CATEGORY = re.compile(
    r"^(?:on (?!the recommendation|the advice|behalf)[^,.]{3,80},"
    r"|(?:regarding|concerning|as for|as regards|in terms of|when it comes to|with regard to"
    r"|in the (?:area|field) of|on the [\w ]{3,40} side)\b"
    r"|(?:en matiere d|concernant\b|cote |du cote d|pour ce qui est d|s'agissant d|au niveau d"
    r"|sur le plan d|quant a\b|en ce qui concerne\b)"
    r"|(?:im bereich\b|was [^,.]{3,40} betrifft|bezuglich\b|hinsichtlich\b|in sachen\b"
    r"|zum thema\b))"
)
# La logistique sur soi : nationalité, domicile, permis, mobilité.
_LOGISTICS = _rx(
    r"swiss (?:national|citizen)",
    r"(?:national|citizen) of",
    r"nationality",
    r"i (?:live|reside|am based|am located) in",
    r"living in",
    r"(?:willing|ready|happy|able) to relocate",
    r"relocat\w*",
    r"commut\w*",
    r"(?:work|residence|b|c) permit",
    r"de nationalite",
    r"nationalite",
    r"citoyen(?:ne)? suisse",
    r"(?:je suis |etant )?domicilie\w*",
    r"j'habite",
    r"je reside",
    r"(?:pret|prete|dispose|disposee) a (?:demenager|me deplacer)",
    r"demenag\w*",
    r"permis (?:b|c|g|de travail|de sejour|de conduire)",
    r"trajet",
    r"mobilite geographique",
    r"staatsburger\w*",
    r"staatsangehorigkeit",
    r"wohnhaft",
    r"ich wohne",
    r"wohnsitz",
    r"umzug\w*",
    r"umzuziehen",
    r"(?:arbeits|aufenthalts)bewilligung",
    r"pendel\w*",
    r"(?:is|est|liegt) (?:well )?(?:within|dans|im) (?:that|this|ce|cette|diesem)"
    r" (?:area|zone|rayon|gebiet)",
)
# Ce qui, dans l'annonce, rend une mention logistique utile.
_OFFER_LOGISTICS = _rx(
    r"resident\w*",
    r"residence",
    r"relocat\w*",
    r"permit\w*",
    r"nationalit\w*",
    r"citizen\w*",
    r"eu/efta",
    r"ue/aele",
    r"based in switzerland",
    r"domicil\w*",
    r"residant\w*",
    r"resid\w*",
    r"permis",
    r"demenag\w*",
    r"mobilite",
    r"wohnsitz",
    r"wohnhaft",
    r"bewilligung",
    r"staatsangehorigkeit",
    r"umzug\w*",
)
_SENIORITY = _rx(
    r"junior",
    r"entry[- ]level",
    r"beginner",
    r"novice",
    r"graduate (?:role|position|engineer)",
    r"debutant\w*",
    r"jeune diplome\w*",
    r"premier emploi",
    r"berufseinsteiger\w*",
    r"einsteiger\w*",
    r"berufsanfanger\w*",
)
_SENIORITY_WORD = re.compile(
    r"\s*\b(?:junior|Junior|JUNIOR|entry-level|Entry-level|débutante?|Einsteiger(?:in)?)\b",
)
# Les noms de technologies (pour la densité) : les plus courants des annonces suisses.
_TECH = _rx(
    *(
        re.escape(t)
        for t in (
            "aws",
            "azure",
            "gcp",
            "google cloud",
            "docker",
            "kubernetes",
            "k8s",
            "k3s",
            "openshift",
            "helm",
            "argocd",
            "argo cd",
            "flux",
            "terraform",
            "opentofu",
            "pulumi",
            "ansible",
            "puppet",
            "chef",
            "saltstack",
            "packer",
            "vagrant",
            "jenkins",
            "gitlab ci",
            "gitlab",
            "github actions",
            "github",
            "azure devops",
            "circleci",
            "teamcity",
            "bamboo",
            "prometheus",
            "grafana",
            "loki",
            "elk",
            "elasticsearch",
            "kibana",
            "logstash",
            "opensearch",
            "datadog",
            "splunk",
            "dynatrace",
            "new relic",
            "nagios",
            "zabbix",
            "linux",
            "debian",
            "ubuntu",
            "rhel",
            "centos",
            "windows server",
            "bash",
            "powershell",
            "python",
            "go",
            "golang",
            "java",
            "kotlin",
            "scala",
            "rust",
            "c#",
            "c++",
            ".net",
            "node.js",
            "nodejs",
            "typescript",
            "javascript",
            "php",
            "ruby",
            "perl",
            "sql",
            "postgresql",
            "postgres",
            "mysql",
            "mariadb",
            "oracle",
            "mongodb",
            "redis",
            "kafka",
            "rabbitmq",
            "nginx",
            "apache",
            "haproxy",
            "traefik",
            "istio",
            "linkerd",
            "consul",
            "vault",
            "nomad",
            "keycloak",
            "fastapi",
            "django",
            "flask",
            "spring",
            "vue",
            "vue.js",
            "react",
            "angular",
            "svelte",
            "celery",
            "airflow",
            "spark",
            "hadoop",
            "snowflake",
            "s3",
            "ec2",
            "eks",
            "aks",
            "gke",
            "lambda",
            "cloudformation",
            "cdk",
            "bicep",
            "sonarqube",
            "nexus",
            "artifactory",
            "harbor",
            "trivy",
            "cloudfront",
            "api gateway",
            "route 53",
            "dynamodb",
            "sqs",
            "sns",
            "rds",
            "ecs",
            "fargate",
            "selinux",
            "systemd",
            "git",
            "jira",
            "confluence",
            "vmware",
            "proxmox",
            "hyper-v",
            "openstack",
            "cloudflare",
            "hetzner",
            "infomaniak",
        )
    )
)


_PARENTHESES = re.compile(r"\([^()]*\)")


def narrative(sentence: str) -> str:
    """La partie narrative d'une phrase : sans ce qui suit un deux-points ni ce qui est entre
    parenthèses. Une énumération assumée (« une pile AWS : Lambda, API Gateway, S3, CloudFront »)
    ne compte pas dans la densité (décision de Kevin du 10.12.2026)."""
    return _PARENTHESES.sub(" ", sentence).split(":", 1)[0]


@dataclass(frozen=True)
class Issue:
    """Une règle de rédaction non suivie : le paragraphe (0 : l'objet), la phrase, la règle, ce
    qu'il faut faire, et si la phrase peut être retirée telle quelle à la fin."""

    paragraph: int
    sentence: str
    rule: str
    message: str
    drop: bool = False

    def text(self) -> str:
        return f"{self.message} : « {self.sentence} »" if self.sentence else self.message


def _strip_title(prepared: str, title: str) -> str:
    """La phrase sans le titre de l'annonce (« Junior DevOps Engineer » se cite tel quel)."""
    wanted = _prep(title).strip()
    return prepared.replace(wanted, " ") if wanted else prepared


def offer_mentions_logistics(offer_text: str) -> bool:
    return bool(_OFFER_LOGISTICS.search(_prep(offer_text)))


def verified_reference(reference: str | None, offer_text: str) -> str | None:
    """La référence relevée par l'IA, gardée seulement si l'annonce la contient mot pour mot."""
    value = " ".join((reference or "").split())
    if not value or len(value) > 60:
        return None
    haystack = " ".join((offer_text or "").split()).casefold()
    return value if value.casefold() in haystack else None


def check(
    letter: dict[str, Any],
    *,
    language: str,
    offer_title: str = "",
    offer_text: str = "",
    reference: str | None = None,
) -> list[Issue]:
    """Les règles de rédaction que la lettre ne suit pas (docs/regles-lettre.md)."""
    paragraphs = [p.get("text", "") for p in letter.get("paragraphs") or []]
    issues: list[Issue] = []
    if not paragraphs:
        return issues
    logistics_ok = offer_mentions_logistics(offer_text)
    subject = _strip_title(_prep(letter.get("subject") or ""), offer_title)
    if _SENIORITY.search(subject):
        issues.append(Issue(0, letter.get("subject") or "", "seniorite", "Objet sans « junior »"))

    first = sentences(paragraphs[0])[:1]
    first_sentence = first[0] if first else ""
    head = _prep(first_sentence)
    if _DEMONSTRATIVE.match(head):
        issues.append(
            Issue(
                1,
                first_sentence,
                "demonstratif",
                "Première phrase autonome, sans démonstratif qui renvoie hors du texte",
            )
        )
    opening = _OPENING.get(language, _OPENING["fr"])
    if not opening.search(head):
        issues.append(
            Issue(
                1,
                first_sentence,
                "ouverture",
                "La première phrase dit le poste visé (« I am applying for … », « Je postule au"
                " poste de … »)",
            )
        )
    elif reference and _prep(reference) not in head:
        issues.append(
            Issue(
                1,
                first_sentence,
                "reference",
                f"La première phrase donne la référence de l'annonce ({reference})",
            )
        )

    last = len(paragraphs)
    logistics_seen = 0
    for index, text in enumerate(paragraphs, start=1):
        prepared_paragraph = _prep(text)
        if _CATEGORY.search(prepared_paragraph):
            issues.append(
                Issue(
                    index,
                    sentences(text)[0],
                    "categorie",
                    "Ouvre le paragraphe sur une réalisation, pas sur une rubrique de l'annonce",
                )
            )
        for sentence in sentences(text):
            prepared = _prep(sentence)
            if _ADMISSION.search(prepared):
                issues.append(
                    Issue(index, sentence, "aveu", "Pas d'aveu de manque ni de limite", drop=True)
                )
                continue
            if _LOGISTICS.search(prepared):
                logistics_seen += index == last
                if not logistics_ok:
                    issues.append(
                        Issue(
                            index,
                            sentence,
                            "logistique",
                            "Nationalité, domicile ou mobilité : l'annonce n'en parle pas",
                            drop=True,
                        )
                    )
                elif index != last:
                    issues.append(
                        Issue(
                            index,
                            sentence,
                            "logistique",
                            "Nationalité, domicile ou mobilité : une courte mention dans le"
                            " dernier paragraphe seulement",
                            drop=True,
                        )
                    )
                elif logistics_seen > 1 or len(sentence.split()) > 30:
                    issues.append(
                        Issue(
                            index,
                            sentence,
                            "logistique",
                            "Nationalité, domicile ou mobilité : une seule proposition courte",
                        )
                    )
            if _SENIORITY.search(_strip_title(prepared, offer_title)):
                issues.append(
                    Issue(index, sentence, "seniorite", "Jamais d'étiquette « junior » sur soi")
                )
            techs = {m.group(0) for m in _TECH.finditer(narrative(prepared))}
            if len(techs) > MAX_TECH_PER_SENTENCE:
                issues.append(
                    Issue(
                        index,
                        sentence,
                        "technologies",
                        f"{len(techs)} technologies dans une phrase : {MAX_TECH_PER_SENTENCE}"
                        " au plus, ou une énumération après deux-points ou entre parenthèses",
                    )
                )
    issues += _style_issues(paragraphs, language)
    if len(paragraphs) > MAX_PARAGRAPHS:
        issues.append(
            Issue(
                0,
                "",
                "paragraphes",
                f"{len(paragraphs)} paragraphes : {MAX_PARAGRAPHS} au plus",
            )
        )
    return issues


# Les tournures de texte généré (décision de Kevin du 16.12.2026, préférence 18) : à revoir et
# corrigées automatiquement, rien n'est retiré. Le tiret et le markdown sont corrigés par le code.
STYLE_SIGNS = ("connecteur", "participe", "emphase", "parallele", "cliche", "resume")


def _style_issues(paragraphs: list[str], language: str) -> list[Issue]:
    from jobbot.llm import style  # style lit `sentences` ici : import à l'appel

    return [
        Issue(index, finding.sentence, finding.id, style.MESSAGES[finding.id])
        for index, text in enumerate(paragraphs, start=1)
        for finding in style.findings(text, language)
        if finding.id in STYLE_SIGNS
    ]


def correction_lines(issues: list[Issue]) -> list[str]:
    return [f"- {issue.text()}" for issue in issues]


_OPENING_TEXT = {
    "en": "I am applying for the {title} position{ref}.",
    "fr": "Je postule au poste {de}{title}{ref}.",
    "de": "Hiermit bewerbe ich mich um die Stelle als {title}{ref}.",
}


def opening_sentence(language: str, title: str, reference: str | None) -> str | None:
    """La phrase 1 écrite par le code, quand la lettre ne dit pas le poste : le titre exact de
    l'annonce et sa référence vérifiée. None sans titre (candidature spontanée comprise)."""
    title = " ".join((title or "").split())
    if not title:
        return None
    ref = f" ({reference})" if reference else ""
    # Élision devant a, e, i, o, u, y et les voyelles accentuées, jamais devant « h » : un titre
    # anglais (« Head of Platform ») garde « de » (Kevin, 16.12.2026). Casse du titre inchangée.
    de = "d'" if _prep(title[0]) in "aeiouy" else "de "
    return _OPENING_TEXT.get(language, _OPENING_TEXT["fr"]).format(title=title, ref=ref, de=de)


def enforce(
    letter: dict[str, Any], issues: list[Issue], *, opening: str | None = None
) -> dict[str, Any]:
    """Ce qu'un code peut régler sans rien inventer : la phrase d'aveu ou de logistique retirée,
    le mot « junior » retiré, les paragraphes au-delà du quatrième regroupés avec lui, et la
    phrase 1 (`opening`, le titre et la référence de l'annonce) ajoutée en tête quand la lettre
    ne dit pas le poste. Un paragraphe vidé disparaît, jamais la lettre entière."""
    dropped: dict[int, set[str]] = {}
    for issue in issues:
        if issue.drop and issue.paragraph >= 1:
            dropped.setdefault(issue.paragraph, set()).add(issue.sentence)
    seniority = {i.paragraph for i in issues if i.rule == "seniorite"}
    paragraphs: list[dict[str, Any]] = []
    for index, paragraph in enumerate(letter.get("paragraphs") or [], start=1):
        kept = [
            s for s in sentences(paragraph.get("text", "")) if s not in dropped.get(index, set())
        ]
        text = " ".join(kept)
        if index in seniority:
            text = _strip_seniority(text)
        if text:
            paragraphs.append({**paragraph, "text": text})
    if not paragraphs:
        return letter
    if len(paragraphs) > MAX_PARAGRAPHS:
        head, tail = paragraphs[: MAX_PARAGRAPHS - 1], paragraphs[MAX_PARAGRAPHS - 1 :]
        merged = {
            **tail[0],
            "text": " ".join(p["text"] for p in tail),
            "chunk_ids": list(dict.fromkeys(i for p in tail for i in p.get("chunk_ids", []))),
        }
        paragraphs = [*head, merged]
    if opening and any(i.rule == "ouverture" for i in issues):
        first = paragraphs[0]
        paragraphs[0] = {**first, "text": f"{opening} {first['text']}".strip()}
    result = {**letter, "paragraphs": paragraphs}
    if 0 in seniority and letter.get("subject"):
        result["subject"] = _strip_seniority(letter["subject"]) or letter["subject"]
    return result


def _strip_seniority(text: str) -> str:
    stripped = _SENIORITY_WORD.sub("", text)
    return " ".join(re.sub(r"\s+([,.;:])", r"\1", stripped).split())


def _bare(text: str) -> str:
    """Le texte sans accents ni cédilles, casse gardée."""
    return "".join(unicodedata.normalize("NFKD", c)[:1] or c for c in text)


def restore_names(letter: dict[str, Any], names: list[str]) -> dict[str, Any]:
    """Un nom de projet ou d'entreprise s'écrit comme dans le profil : « Allo Remplacant » redevient
    « Allô Remplaçant » (lettre Auterion du 11.12.2026). Seuls les noms accentués sont touchés, et
    seulement leur forme exacte sans accents."""
    accented = {_bare(n): n for n in (" ".join(n.split()) for n in names) if n and _bare(n) != n}
    if not accented:
        return letter
    pattern = re.compile(r"(?<!\w)(" + "|".join(map(re.escape, accented)) + r")(?!\w)")
    paragraphs = [
        {**p, "text": pattern.sub(lambda m: accented[m.group(1)], p.get("text", ""))}
        for p in letter.get("paragraphs") or []
    ]
    return {**letter, "paragraphs": paragraphs}
