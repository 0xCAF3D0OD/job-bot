"""Préparer une offre écartée la retire des écartées, sans message.

Réponse de Kevin du 14.12 sur #1183.
"""

from jobbot.api.routes.writing import add_version
from jobbot.db.models import Offer, OfferStatus
from jobbot.runtime import Runtime

from .test_scoring import add_offer


async def test_first_version_takes_a_set_aside_offer_out_of_set_aside(runtime: Runtime) -> None:
    offer_id = await add_offer(runtime, 1)
    async with runtime.sessionmaker.begin() as session:
        offer = await session.get(Offer, offer_id)
        assert offer is not None
        offer.status = OfferStatus.IGNORED
    async with runtime.sessionmaker.begin() as session:
        offer = await session.get(Offer, offer_id)
        assert offer is not None and offer.set_aside_at is not None
        await add_version(
            session,
            offer_id,
            "letter",
            language="fr",
            content={"body": "Bonjour"},
            instruction=None,
            model="test",
            prompt_version="test",
        )
    async with runtime.sessionmaker() as session:
        offer = await session.get(Offer, offer_id)
        assert offer is not None
        assert offer.status == OfferStatus.PREPARING
        assert offer.set_aside_at is None
