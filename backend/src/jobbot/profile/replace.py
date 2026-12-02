"""« Remplacer ton CV ? » (bug 8 ; accord de Kevin du 2.12.2026, docs/decisions/
2026-12-02-1210-remplacer-cv.md).

Le nouveau CV est déposé avec `replaces_id` et sa lecture part tout de suite. L'ancien document
reste entier tant que cette lecture n'a pas réussi :

- lecture réussie : dans une seule transaction, les postes et les blocs repris de l'ancien CV
  sont remplacés par ceux du nouveau, l'ancien document est effacé (ligne et texte), puis son
  fichier ; la note des offres est refaite ;
- lecture impossible : le nouveau document est retiré (ligne et fichier) et rien d'autre ne
  change ; la cloche le dit.

Ce que la personne a ajouté ou modifié elle-même est gardé : un bloc sans document, un bloc
corrigé depuis une note (`origin`), ou un bloc repris du CV puis modifié (ou mis de côté) après
coup. Les lettres et CV déjà envoyés (`drafts`) ne sont pas touchés : ils gardent leur copie.
Aucun nom de fichier ni contenu n'est journalisé (J-3).
"""

from datetime import timedelta

from sqlalchemy import select

from jobbot.db.models import Document, ProfileChunk
from jobbot.llm.proposals import Proposal
from jobbot.log import get_logger
from jobbot.runtime import Runtime

log = get_logger(__name__)

# Un bloc repris du CV puis touché par la personne : sa date de modification s'écarte de sa
# date de création. La création et sa première écriture tiennent dans la même transaction.
EDITED_AFTER = timedelta(seconds=2)


def untouched(chunk: ProfileChunk) -> bool:
    """Un bloc repris du CV et laissé tel quel : c'est lui que le nouveau CV remplace."""
    if chunk.origin is not None:
        return False
    if chunk.created_at is None or chunk.updated_at is None:
        return True
    return chunk.updated_at - chunk.created_at < EDITED_AFTER


async def apply(
    runtime: Runtime, document_id: int, found: list[Proposal], *, keep_blocks: bool = False
) -> str | None:
    """La lecture du nouveau CV a réussi : le remplacement, en une transaction. Renvoie la clé
    du fichier de l'ancien document à effacer du stockage, ou None s'il n'y a rien à faire.

    `keep_blocks` : sans IA configurée, rien ne lit les éléments du nouveau CV ; l'ancien
    document est effacé, mais ses blocs restent, puisque rien ne les remplace."""
    async with runtime.sessionmaker.begin() as session:
        document = await session.get(Document, document_id)
        if document is None or document.replaces_id is None:
            return None
        old = await session.get(Document, document.replaces_id)
        document.replaces_id = None
        if old is None:
            return None
        chunks = list(
            await session.scalars(select(ProfileChunk).where(ProfileChunk.document_id == old.id))
        )
        replaced = set() if keep_blocks else {chunk.id for chunk in chunks if untouched(chunk)}
        for chunk in chunks:
            if chunk.id in replaced:
                await session.delete(chunk)
        # Un élément que l'IA dit déjà présent dans un bloc gardé n'est pas ajouté une deuxième
        # fois ; déjà présent dans un bloc remplacé, il revient, repris du nouveau CV.
        added = 0
        for proposal in found:
            if proposal.duplicate_of is not None and proposal.duplicate_of not in replaced:
                continue
            session.add(
                ProfileChunk(
                    document_id=document.id,
                    kind=proposal.kind,
                    title=proposal.title,
                    content=proposal.content,
                    tags=list(proposal.tags),
                    active=True,
                )
            )
            added += 1
        key = old.storage_key
        # Les blocs modifiés gardent leur contenu, sans lien vers un document effacé (SET NULL).
        await session.delete(old)
    log.info(
        "cv_replaced",
        document_id=document_id,
        replaced_id=old.id,
        removed=len(replaced),
        kept=len(chunks) - len(replaced),
        added=added,
    )
    return key


async def cancel(runtime: Runtime, document_id: int) -> bool:
    """La lecture du nouveau CV a échoué : il est retiré, l'ancien reste tel quel. Renvoie True
    si un remplacement était en attente."""
    async with runtime.sessionmaker.begin() as session:
        document = await session.get(Document, document_id)
        if document is None or document.replaces_id is None:
            return False
        key = document.storage_key
        await session.delete(document)
    runtime.storage.delete(key)
    log.info("cv_replace_cancelled", document_id=document_id)
    return True
