"""Tables de la version 0.1. Les suivantes arrivent avec leurs versions (cadrage §5).

Un fichier par domaine (docs/AUDIT.md, S4) ; les imports `from jobbot.db.models import X`
restent les mêmes.
"""

from jobbot.db.models.accounts import (
    AccountLink as AccountLink,
)
from jobbot.db.models.accounts import (
    AlertSearch as AlertSearch,
)
from jobbot.db.models.accounts import (
    AlertSetup as AlertSetup,
)
from jobbot.db.models.accounts import (
    CalendarToken as CalendarToken,
)
from jobbot.db.models.accounts import (
    Contact as Contact,
)
from jobbot.db.models.accounts import (
    ExtensionToken as ExtensionToken,
)
from jobbot.db.models.accounts import (
    OauthLink as OauthLink,
)
from jobbot.db.models.accounts import (
    PartnerCode as PartnerCode,
)
from jobbot.db.models.accounts import (
    PartnerLink as PartnerLink,
)
from jobbot.db.models.accounts import (
    Payment as Payment,
)
from jobbot.db.models.accounts import (
    PlatformSetting as PlatformSetting,
)
from jobbot.db.models.accounts import (
    Profile as Profile,
)
from jobbot.db.models.accounts import (
    ProfileSource as ProfileSource,
)
from jobbot.db.models.accounts import (
    UsageCount as UsageCount,
)
from jobbot.db.models.accounts import (
    User as User,
)
from jobbot.db.models.accounts import (
    UserSession as UserSession,
)
from jobbot.db.models.applications import (
    AccountMilestone as AccountMilestone,
)
from jobbot.db.models.applications import (
    Application as Application,
)
from jobbot.db.models.applications import (
    ApplicationMethod as ApplicationMethod,
)
from jobbot.db.models.applications import (
    ApplicationStatus as ApplicationStatus,
)
from jobbot.db.models.applications import (
    Draft as Draft,
)
from jobbot.db.models.applications import (
    DraftKind as DraftKind,
)
from jobbot.db.models.applications import (
    ForbiddenClaim as ForbiddenClaim,
)
from jobbot.db.models.assistant import (
    ChatAction as ChatAction,
)
from jobbot.db.models.assistant import (
    ChatConversation as ChatConversation,
)
from jobbot.db.models.assistant import (
    ChatMessage as ChatMessage,
)
from jobbot.db.models.collect import (
    _SET_ASIDE_STATES as _SET_ASIDE_STATES,
)
from jobbot.db.models.collect import (
    IGNORED_KIND as IGNORED_KIND,
)
from jobbot.db.models.collect import (
    MANUAL_LINK_SOURCE as MANUAL_LINK_SOURCE,
)
from jobbot.db.models.collect import (
    PUBLIC_SEARCH_PREFIX as PUBLIC_SEARCH_PREFIX,
)
from jobbot.db.models.collect import (
    STOPPED_KIND as STOPPED_KIND,
)
from jobbot.db.models.collect import (
    WEB_LINK_SOURCE as WEB_LINK_SOURCE,
)
from jobbot.db.models.collect import (
    Offer as Offer,
)
from jobbot.db.models.collect import (
    OfferLink as OfferLink,
)
from jobbot.db.models.collect import (
    OfferSighting as OfferSighting,
)
from jobbot.db.models.collect import (
    OfferStatus as OfferStatus,
)
from jobbot.db.models.collect import (
    ParseStatus as ParseStatus,
)
from jobbot.db.models.collect import (
    Search as Search,
)
from jobbot.db.models.collect import (
    Source as Source,
)
from jobbot.db.models.collect import (
    _classify_contract as _classify_contract,
)
from jobbot.db.models.collect import (
    _locate as _locate,
)
from jobbot.db.models.collect import (
    _stamp_set_aside as _stamp_set_aside,
)
from jobbot.db.models.collect import (
    received_alert as received_alert,
)
from jobbot.db.models.common import (
    CURRENT_ACCOUNT as CURRENT_ACCOUNT,
)
from jobbot.db.models.common import (
    JobRun as JobRun,
)
from jobbot.db.models.common import (
    JobRunStatus as JobRunStatus,
)
from jobbot.db.models.common import (
    Setting as Setting,
)
from jobbot.db.models.common import (
    account_column as account_column,
)
from jobbot.db.models.companies import (
    AccountSite as AccountSite,
)
from jobbot.db.models.companies import (
    Company as Company,
)
from jobbot.db.models.companies import (
    CompanyLogo as CompanyLogo,
)
from jobbot.db.models.companies import (
    Site as Site,
)
from jobbot.db.models.companies import (
    SiteReader as SiteReader,
)
from jobbot.db.models.documents import (
    CertificateReading as CertificateReading,
)
from jobbot.db.models.documents import (
    ChunkKind as ChunkKind,
)
from jobbot.db.models.documents import (
    Document as Document,
)
from jobbot.db.models.documents import (
    EnrichStatus as EnrichStatus,
)
from jobbot.db.models.documents import (
    ProfileChunk as ProfileChunk,
)
from jobbot.db.models.documents import (
    ScoreCorrection as ScoreCorrection,
)
from jobbot.db.models.filtering import (
    Criterion as Criterion,
)
from jobbot.db.models.filtering import (
    Evaluation as Evaluation,
)
from jobbot.db.models.interviews import (
    Interview as Interview,
)
from jobbot.db.models.interviews import (
    InterviewPractice as InterviewPractice,
)
from jobbot.db.models.llm import (
    LlmBatch as LlmBatch,
)
from jobbot.db.models.llm import (
    LlmCall as LlmCall,
)
from jobbot.db.models.news import (
    NewsItem as NewsItem,
)
from jobbot.db.models.news import (
    NewsSource as NewsSource,
)
from jobbot.db.models.news import (
    Notification as Notification,
)
from jobbot.db.models.orp import (
    OrpMeeting as OrpMeeting,
)
from jobbot.db.models.orp import (
    OrpMonth as OrpMonth,
)
from jobbot.db.models.trainings import (
    Training as Training,
)
from jobbot.db.models.trainings import (
    TrainingMark as TrainingMark,
)
