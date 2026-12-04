"""Note IA (0.4) : appels et lots envoyés à l'IA."""

from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    BigInteger,
    DateTime,
    ForeignKey,
    Numeric,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import Mapped, mapped_column

from jobbot.db.base import Base
from jobbot.db.models.common import account_column

# --- Note IA (0.4) --------------------------------------------------------------------


class LlmCall(Base):
    """Un appel facturé à l'IA (direct ou résultat d'un lot), pour le budget mensuel."""

    __tablename__ = "llm_calls"

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    purpose: Mapped[str] = mapped_column(Text)
    offer_id: Mapped[int | None] = mapped_column(ForeignKey("offers.id", ondelete="SET NULL"))
    model: Mapped[str] = mapped_column(Text)
    batch_id: Mapped[str | None] = mapped_column(Text)
    input_tokens: Mapped[int] = mapped_column(default=0)
    cache_read_tokens: Mapped[int] = mapped_column(default=0)
    cache_write_tokens: Mapped[int] = mapped_column(default=0)
    output_tokens: Mapped[int] = mapped_column(default=0)
    cost_usd: Mapped[Decimal] = mapped_column(Numeric(10, 5))
    cost_chf: Mapped[Decimal] = mapped_column(Numeric(10, 5))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True
    )


class LlmBatch(Base):
    """Lot de notes envoyé à l'API (rattrapage, renotation) : moitié prix, résultat différé."""

    __tablename__ = "llm_batches"

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    provider_batch_id: Mapped[str] = mapped_column(Text, unique=True)
    status: Mapped[str] = mapped_column(Text, default="in_progress")  # in_progress|ended|failed
    offer_ids: Mapped[list[int]] = mapped_column(ARRAY(BigInteger))
    # Consignes avec lesquelles le lot a été envoyé (« score-v1 », « score-v2 »…).
    prompt_version: Mapped[str] = mapped_column(Text, default="score-v1")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
