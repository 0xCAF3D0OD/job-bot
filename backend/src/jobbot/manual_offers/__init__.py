"""Ajouter une offre trouvée ailleurs (docs/111) : un lien ou un texte devient une offre.

La lecture se fait dans l'ordre : le balisage `JobPosting` de la page (celui dont se nourrit
Google Jobs), sans IA ; sinon le texte de la page, ou le texte collé, lu par l'IA avec le
lecteur des alertes (docs/20), le nom de la personne retiré. Une page protégée contre les
robots n'est jamais contournée : on propose de coller le texte.

Le paquet : `common` (brouillon, erreurs, journal), `extract` (lecture sans IA), `fetch`
(téléchargement, robots.txt), `read_ai` (lecture par l'IA), `service` (ajout, doublons, texte
complet). Les noms utilisés ailleurs restent lisibles ici, comme avant.
"""

from jobbot.manual_offers.common import (
    MAX_TEXT as MAX_TEXT,
)
from jobbot.manual_offers.common import (
    SOURCE as SOURCE,
)
from jobbot.manual_offers.common import (
    Draft as Draft,
)
from jobbot.manual_offers.common import (
    NoAnnouncement as NoAnnouncement,
)
from jobbot.manual_offers.common import (
    OfferNotFound as OfferNotFound,
)
from jobbot.manual_offers.common import (
    ReadProblem as ReadProblem,
)
from jobbot.manual_offers.common import (
    log as log,
)
from jobbot.manual_offers.extract import (
    MAX_PDF_BYTES as MAX_PDF_BYTES,
)
from jobbot.manual_offers.extract import (
    PDF_NOT_ONE as PDF_NOT_ONE,
)
from jobbot.manual_offers.extract import (
    PDF_TOO_BIG as PDF_TOO_BIG,
)
from jobbot.manual_offers.extract import (
    contract_from_posting as contract_from_posting,
)
from jobbot.manual_offers.extract import (
    draft_from_posting as draft_from_posting,
)
from jobbot.manual_offers.extract import (
    job_posting as job_posting,
)
from jobbot.manual_offers.extract import (
    main_text as main_text,
)
from jobbot.manual_offers.extract import (
    pdf_text as pdf_text,
)
from jobbot.manual_offers.fetch import (
    MIN_PASTED as MIN_PASTED,
)
from jobbot.manual_offers.fetch import (
    fetch_page as fetch_page,
)
from jobbot.manual_offers.fetch import (
    read_link as read_link,
)
from jobbot.manual_offers.fetch import (
    robots_allowed as robots_allowed,
)
from jobbot.manual_offers.read_ai import (
    file_text as file_text,
)
from jobbot.manual_offers.read_ai import (
    manual_file_text as manual_file_text,
)
from jobbot.manual_offers.read_ai import (
    read_with_ai as read_with_ai,
)
from jobbot.manual_offers.service import (
    DAILY_LIMIT as DAILY_LIMIT,
)
from jobbot.manual_offers.service import (
    READ_RETRY_AFTER as READ_RETRY_AFTER,
)
from jobbot.manual_offers.service import (
    _complete as _complete,
)
from jobbot.manual_offers.service import (
    about_trade as about_trade,
)
from jobbot.manual_offers.service import (
    add as add,
)
from jobbot.manual_offers.service import (
    added_today as added_today,
)
from jobbot.manual_offers.service import (
    check_offer as check_offer,
)
from jobbot.manual_offers.service import (
    clean_pasted as clean_pasted,
)
from jobbot.manual_offers.service import (
    fill as fill,
)
from jobbot.manual_offers.service import (
    read as read,
)
from jobbot.manual_offers.service import (
    read_given_link as read_given_link,
)
from jobbot.manual_offers.service import (
    read_offer as read_offer,
)
from jobbot.manual_offers.service import (
    read_pending_texts as read_pending_texts,
)
from jobbot.manual_offers.service import (
    same_offer as same_offer,
)
from jobbot.manual_offers.service import (
    save_description as save_description,
)
from jobbot.manual_offers.service import (
    trade as trade,
)
from jobbot.manual_offers.service import (
    unfill as unfill,
)
