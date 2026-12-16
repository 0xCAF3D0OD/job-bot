"""Les règles de rédaction de la lettre (décision de Kevin du 10.12.2026, docs/regles-lettre.md) :
les phrases réelles de la lettre Pictet, une par règle, et leur version correcte. Sans l'IA."""

from jobbot.llm import claims, letter_rules
from jobbot.llm.letter import parse_output, request_params
from jobbot.llm.scoring import OfferData, ProfileChunkData

TITLE = "DevOps Engineer"
OFFER = (
    "Pictet is looking for a DevOps Engineer (Ref. DOE/CRO/CK) to join its platform team. "
    "You treat the platform as a product. 3 years of experience. "
    "Swiss resident or willing to relocate."
)
NAGRA = ProfileChunkData(
    3,
    "experience",
    "Nagra, stage DevOps",
    "Pipeline de déploiement : temps réduit de 1-3 min à 2-5 secondes.",
)


def _letter(*paragraphs: str, subject: str = "Application: DevOps Engineer") -> dict[str, object]:
    return {
        "subject": subject,
        "paragraphs": [{"text": p, "chunk_ids": [3]} for p in paragraphs],
    }


def _rules(letter: dict[str, object], offer: str = OFFER) -> set[str]:
    issues = letter_rules.check(
        letter, language="en", offer_title=TITLE, offer_text=offer, reference="DOE/CRO/CK"
    )
    return {i.rule for i in issues}


GOOD_OPENING = (
    "I am applying for the DevOps Engineer position (DOE/CRO/CK). Your aim of running the "
    "platform as a product is what draws me to this team."
)
GOOD_CLOSING = "I live in Renens. I would welcome the chance to discuss this with you."


def test_a_good_letter_passes() -> None:
    letter = _letter(
        GOOD_OPENING,
        "I run alloremplacant.ch, a platform built with Docker and Terraform.",
        GOOD_CLOSING,
    )
    assert _rules(letter) == set()


def test_the_admission_paragraph_is_flagged_and_dropped() -> None:
    admission = (
        "My experience comes mainly from internships and my own production platform rather "
        "than three years in a single role, and my English is at B2 level."
    )
    letter = _letter(GOOD_OPENING, admission + " " + GOOD_CLOSING)
    issues = letter_rules.check(letter, language="en", offer_title=TITLE, offer_text=OFFER)
    assert [i.rule for i in issues] == ["aveu"]
    kept = letter_rules.enforce(letter, issues)
    assert kept["paragraphs"][1]["text"] == GOOD_CLOSING
    # En français et en allemand aussi.
    fr = "Mon expérience vient surtout de stages, et mon anglais est de niveau B2."
    de = "Ich habe noch keine drei Jahre Berufserfahrung."
    assert "aveu" in _rules(_letter(GOOD_OPENING, fr))
    assert "aveu" in _rules(_letter(GOOD_OPENING, de))


def test_a_demonstrative_first_sentence_is_flagged() -> None:
    letter = _letter(
        "That product-oriented view of a platform is exactly the kind of work I have been doing."
    )
    assert {"demonstratif", "ouverture"} <= _rules(letter)
    assert "demonstratif" in _rules(_letter("Cette vision produit de la plateforme me parle."))


def test_the_first_sentence_says_the_position_and_reference() -> None:
    no_reference = _letter("I am applying for the DevOps Engineer position at Pictet.")
    assert _rules(no_reference) == {"reference"}
    fr = letter_rules.check(
        _letter("Je postule au poste de DevOps Engineer (DOE/CRO/CK)."),
        language="fr",
        offer_title=TITLE,
        offer_text=OFFER,
        reference="DOE/CRO/CK",
    )
    assert fr == []
    # Le référent ouvre la phrase sans la casser.
    referred = _letter(
        "On the recommendation of Anne Muster, I am applying for the DevOps Engineer position "
        "(DOE/CRO/CK)."
    )
    assert _rules(referred) == set()


def test_the_reference_is_kept_only_when_the_offer_has_it() -> None:
    assert letter_rules.verified_reference(" DOE/CRO/CK ", OFFER) == "DOE/CRO/CK"
    assert letter_rules.verified_reference("DOE-2026-1", OFFER) is None
    assert letter_rules.verified_reference(None, OFFER) is None


def test_paragraphs_open_on_an_achievement_not_a_category() -> None:
    category = "On infrastructure as code and containers, I run alloremplacant.ch."
    assert "categorie" in _rules(_letter(GOOD_OPENING, category))
    assert "categorie" in _rules(_letter(GOOD_OPENING, "En matière de conteneurs, j'ai…"))
    assert "categorie" not in _rules(_letter(GOOD_OPENING, "I run alloremplacant.ch."))


def test_logistics_only_at_the_end_and_only_when_asked() -> None:
    opening = (
        "I am applying for the DevOps Engineer position (DOE/CRO/CK). I am a Swiss national "
        "living in Renens, and Geneva is well within that area."
    )
    letter = _letter(opening, "I run alloremplacant.ch.", GOOD_CLOSING)
    issues = letter_rules.check(
        letter, language="en", offer_title=TITLE, offer_text=OFFER, reference="DOE/CRO/CK"
    )
    assert [(i.rule, i.paragraph) for i in issues] == [("logistique", 1)]
    kept = letter_rules.enforce(letter, issues)
    assert kept["paragraphs"][0]["text"] == (
        "I am applying for the DevOps Engineer position (DOE/CRO/CK)."
    )
    # Une annonce qui n'en parle pas : la mention de la fin est retirée aussi.
    silent = "Pictet is looking for a DevOps Engineer (Ref. DOE/CRO/CK)."
    assert "logistique" in _rules(_letter(GOOD_OPENING, GOOD_CLOSING), offer=silent)


def test_no_seniority_label() -> None:
    letter = _letter(
        "I am applying for the DevOps Engineer position (DOE/CRO/CK), a junior DevOps role.",
        subject="Application for a junior DevOps role",
    )
    issues = letter_rules.check(
        letter, language="en", offer_title=TITLE, offer_text=OFFER, reference="DOE/CRO/CK"
    )
    assert [(i.rule, i.paragraph) for i in issues] == [("seniorite", 0), ("seniorite", 1)]
    fixed = letter_rules.enforce(letter, issues)
    assert fixed["subject"] == "Application for a DevOps role"
    assert "junior" not in fixed["paragraphs"][0]["text"]
    # Le titre exact de l'annonce se cite tel quel.
    junior_title = letter_rules.check(
        _letter("I am applying for the Junior DevOps Engineer position."),
        language="en",
        offer_title="Junior DevOps Engineer",
        offer_text="Junior DevOps Engineer",
    )
    assert junior_title == []


def test_density() -> None:
    eight = (
        "At Nagra I worked with Docker, Kubernetes, Helm, Terraform, Ansible, GitLab CI, "
        "Prometheus and Grafana."
    )
    assert "technologies" in _rules(_letter(GOOD_OPENING, eight))
    five = _letter(GOOD_OPENING, "a.", "b.", "c.", GOOD_CLOSING)
    issues = letter_rules.check(five, language="en", offer_title=TITLE, offer_text=OFFER)
    assert "paragraphes" in {i.rule for i in issues}
    merged = letter_rules.enforce(five, issues)
    assert len(merged["paragraphs"]) == 4
    assert merged["paragraphs"][3]["text"] == "c. " + GOOD_CLOSING


def test_metrics_are_frozen_strings() -> None:
    """Le CV dit 1-3 min vers 2-5 secondes ; la lettre avait écrit « one to five minutes to
    roughly five seconds ». Chaque nombre est dans le profil : seul le contrôle des métriques le
    voit."""
    bad = _letter(
        "At Nagra, deployments went down from one to five minutes to roughly five seconds."
    )
    flags = claims.check(bad, [NAGRA])
    assert len(flags) == 1
    assert flags[0].reasons == ("chiffre « one to five minutes », « five seconds »",)
    good = _letter("At Nagra, deployments went down from 1-3 min to 2-5 seconds.")
    assert claims.check(good, [NAGRA]) == []
    # Adoucie, une métrique exacte n'est plus celle du profil.
    soft = _letter("At Nagra, deployments went from about 1-3 minutes to 2-5 seconds.")
    assert claims.check(soft, [NAGRA])


def test_the_writer_receives_the_frozen_metrics_and_the_reference() -> None:
    offer = OfferData(1, TITLE, "Pictet", "Genève", None, None, OFFER, False)
    params = request_params("m", "low", [NAGRA], offer, language="en")
    content = params["messages"][0]["content"]
    assert "<metriques>\n- 1-3 min\n- 2-5 secondes\n</metriques>" in content
    raw = (
        '{"language": "en", "subject": "Application", "salutation": "Dear Sir or Madam,",'
        ' "closing": "Yours faithfully,", "refusal": null, "reference": "DOE/CRO/CK",'
        ' "paragraphs": [{"text": "I am applying.", "chunk_ids": [3]}],'
        ' "employer": {"address": null, "contact_name": null, "contact_phone": null}}'
    )
    assert parse_output(raw, [NAGRA], offer_text=OFFER).reference == "DOE/CRO/CK"
    assert parse_output(raw, [NAGRA], offer_text="Autre annonce").reference is None


def test_an_explicit_enumeration_is_not_narrative_density() -> None:
    """Réponse de Kevin du 10.12 : une pile après un deux-points ou entre parenthèses est libre."""
    listed = "I built a serverless AWS stack: Lambda, API Gateway, S3 and CloudFront."
    bracketed = "I built a serverless stack (Lambda, API Gateway, S3, CloudFront) for alerts."
    narrative = "I used Lambda, S3, CloudFront and Docker to ship alerts."
    assert "technologies" not in _rules(_letter(GOOD_OPENING, listed))
    assert "technologies" not in _rules(_letter(GOOD_OPENING, bracketed))
    assert "technologies" in _rules(_letter(GOOD_OPENING, narrative))


def test_metrics_follow_the_language_but_keep_their_numbers() -> None:
    """Le connecteur d'intervalle et le séparateur décimal suivent la langue de la lettre."""
    source = ProfileChunkData(
        3, "experience", "Nagra", "De 1-3 min à 2-5 s, 99,9 % de disponibilité."
    )
    fr = _letter("Chez Nagra, les déploiements sont passés de 1 à 3 min à 2 à 5 secondes.")
    en = _letter("At Nagra, availability reached 99.9% and deployments 2 to 5 seconds.")
    assert claims.check(fr, [source]) == []
    assert claims.check(en, [source]) == []
    assert claims.check(_letter("Availability reached 99.8%."), [source])


AUTERION_OFFER = "Auterion is hiring a hands-on DevOps Engineer for its Web Apps team in Zurich."
AUTERION = [
    "Your advertisement for a hands-on DevOps Engineer within the Web Apps team caught my "
    "attention because it combines ownership of cloud infrastructure with automation and "
    "application work. I am looking for a junior DevOps or Platform Engineer role, and the scope "
    "you describe matches both my technical profile and the way I like to work.",
    "I provisioned a complete serverless AWS infrastructure with Terraform during my internship "
    "at NAGRA Kudelski.",
    "To be transparent: my experience consists of two internships plus my own production "
    "platform, and Zurich is outside the French-speaking cantons where I have been searching so "
    "far. My German is at B2 level and my English at B2, and I am genuinely interested in "
    "working in a German-speaking environment. I would be glad to discuss how my profile fits "
    "your team in an interview.",
]


def test_the_auterion_letter_is_fixed_without_the_review() -> None:
    """Lettre envoyée le 11.12.2026 : pas de phrase 1, « junior », un paragraphe d'aveu. Le code
    seul la remet aux contraintes dures, sans relecture par l'IA."""
    letter = _letter(*AUTERION, subject="Application for the DevOps Engineer position")
    issues = letter_rules.check(letter, language="en", offer_title=TITLE, offer_text=AUTERION_OFFER)
    rules = {i.rule for i in issues}
    assert {"ouverture", "seniorite", "aveu"} <= rules
    opening = letter_rules.opening_sentence("en", TITLE, None)
    fixed = letter_rules.enforce(letter, issues, opening=opening)
    texts = [p["text"] for p in fixed["paragraphs"]]
    assert texts[0].startswith("I am applying for the DevOps Engineer position. Your advertisement")
    assert "junior" not in texts[0]
    # Les deux phrases d'aveu partent (la seconde porte aussi le niveau B2) ; la demande
    # d'entretien reste.
    assert texts[2] == "I would be glad to discuss how my profile fits your team in an interview."
    left = letter_rules.check(fixed, language="en", offer_title=TITLE, offer_text=AUTERION_OFFER)
    # « caught my attention » reste à revoir : une préférence de style (16.12), rien n'est retiré.
    assert {i.rule for i in left} <= {"demonstratif", "categorie", "technologies", "cliche"}


def test_the_opening_sentence_in_each_language() -> None:
    assert letter_rules.opening_sentence("fr", "Ingénieur DevOps", "R-12") == (
        "Je postule au poste d'Ingénieur DevOps (R-12)."
    )
    assert letter_rules.opening_sentence("de", "DevOps Engineer", None) == (
        "Hiermit bewerbe ich mich um die Stelle als DevOps Engineer."
    )
    assert letter_rules.opening_sentence("en", "  ", None) is None


def test_project_names_get_their_accents_back() -> None:
    """Lettre Auterion (11.12) : « Allo Remplacant » au lieu de « Allô Remplaçant »."""
    letter = _letter("I run Allo Remplacant, a platform in production.")
    fixed = letter_rules.restore_names(letter, ["Allô Remplaçant", "NAGRA Kudelski"])
    assert fixed["paragraphs"][0]["text"] == "I run Allô Remplaçant, a platform in production."
    untouched = _letter("Allo, Remplacant-X stays as it is.")
    assert letter_rules.restore_names(untouched, ["Allô Remplaçant"]) == untouched
