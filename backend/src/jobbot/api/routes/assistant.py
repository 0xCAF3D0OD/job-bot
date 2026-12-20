"""Assistant (docs/24) : discussions, réponse au fil de l'écriture (flux SSE)."""

import json
from collections.abc import AsyncIterator
from datetime import UTC, date, datetime
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Request, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import delete, select

from jobbot.api.deps import get_runtime
from jobbot.api.erreurs import Erreur
from jobbot.assistant import actions, service
from jobbot.db.models import ChatAction, ChatConversation, ChatMessage
from jobbot.droits import regles as droits_rules
from jobbot.droits import service as droits
from jobbot.profiles import service as profiles

router = APIRouter(prefix="/api/assistant", tags=["assistant"])


class AssistantStatus(BaseModel):
    available: bool
    model: str


class ConversationOut(BaseModel):
    id: int
    title: str
    updated_at: datetime


class RightsLinkOut(BaseModel):
    """Sous une réponse qui a lu docs/droits (§72r) : le lien, l'action, la source."""

    subject: str
    to: str
    action: str | None
    source: str
    verified: date


class ChatMessageOut(BaseModel):
    id: int
    role: str
    content: str
    created_at: datetime
    droits: RightsLinkOut | None = None


class ChatActionOut(BaseModel):
    """Proposition de l'assistant (docs/52) et son état."""

    id: int
    kind: Literal["offer_status", "offer_expiry", "application_status"]
    label: str
    state: Literal["proposed", "done", "undone", "declined", "stale"]
    created_at: datetime
    # Pourquoi rien n'a été fait, en code (proposition qui ne vaut plus, annulation impossible).
    note: str | None = None


def _action_out(action: ChatAction, note: str | None = None) -> ChatActionOut:
    return ChatActionOut.model_validate(actions.as_dict(action) | {"note": note})


class ConversationDetail(ConversationOut):
    messages: list[ChatMessageOut]
    actions: list[ChatActionOut]


class FocusIn(BaseModel):
    """Élément choisi sur la page : l'offre ouverte, la carte, le jour ou le mois affiché."""

    offer_id: int | None = None
    application_id: int | None = None
    day: date | None = None
    month: Annotated[str, Field(pattern=r"^\d{4}-(0[1-9]|1[0-2])$")] | None = None
    # Un document joint avec « + » (PR 19) : un CV ou un fichier déposé dans Documents.
    document_id: int | None = None


class QuestionIn(BaseModel):
    conversation_id: int | None = None
    text: Annotated[str, Field(min_length=1, max_length=4000)]
    # Chemin de la page ouverte (/candidatures/suivi?jour=…), sans domaine.
    page: Annotated[str, Field(max_length=300)] | None = None
    focus: FocusIn | None = None

    @field_validator("text")
    @classmethod
    def _strip(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("question vide")
        return value

    @field_validator("page")
    @classmethod
    def _path(cls, value: str | None) -> str | None:
        return value if value and value.startswith("/") else None


@router.get("/status", operation_id="getAssistantStatus")
async def get_status(request: Request) -> AssistantStatus:
    return AssistantStatus(
        available=get_runtime(request).settings.llm_configured, model=service.MODEL
    )


@router.get("/conversations", operation_id="listConversations")
async def list_conversations(request: Request) -> list[ConversationOut]:
    async with get_runtime(request).sessionmaker() as session:
        rows = await session.scalars(
            select(ChatConversation)
            .where(ChatConversation.updated_at >= datetime.now(UTC) - service.KEEP)
            .order_by(ChatConversation.updated_at.desc())
            .limit(50)
        )
        return [ConversationOut(id=c.id, title=c.title, updated_at=c.updated_at) for c in rows]


@router.get("/conversations/{conversation_id}", operation_id="getConversation")
async def get_conversation(request: Request, conversation_id: int) -> ConversationDetail:
    async with get_runtime(request).sessionmaker() as session:
        conversation = await session.get(ChatConversation, conversation_id)
        if conversation is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "discussion_introuvable")
        rows = await session.scalars(
            select(ChatMessage)
            .where(ChatMessage.conversation_id == conversation_id)
            .order_by(ChatMessage.id)
        )
        proposals = await session.scalars(
            select(ChatAction)
            .where(ChatAction.conversation_id == conversation_id)
            .order_by(ChatAction.id)
        )
        # Les chiffres de Tes droits sont mis à l'affichage, jamais gardés dans la réponse (§72t).
        rules = droits_rules.load()
        filled = droits.values(droits.figures(rules, await droits.load(session)))
        messages = []
        for m in rows:
            content, subject = (
                droits.split(m.content) if m.role == "assistant" else (m.content, None)
            )
            messages.append(
                ChatMessageOut(
                    id=m.id,
                    role=m.role,
                    content=droits.fill(content, filled) if m.role == "assistant" else content,
                    created_at=m.created_at,
                    droits=RightsLinkOut(**droits.link(rules, subject)) if subject else None,
                )
            )
        return ConversationDetail(
            id=conversation.id,
            title=conversation.title,
            updated_at=conversation.updated_at,
            messages=messages,
            actions=[_action_out(a) for a in proposals],
        )


@router.delete(
    "/conversations/{conversation_id}",
    operation_id="deleteConversation",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_conversation(request: Request, conversation_id: int) -> None:
    async with get_runtime(request).sessionmaker.begin() as session:
        await session.execute(
            delete(ChatConversation).where(ChatConversation.id == conversation_id)
        )


@router.delete(
    "/conversations", operation_id="deleteConversations", status_code=status.HTTP_204_NO_CONTENT
)
async def delete_conversations(request: Request) -> None:
    async with get_runtime(request).sessionmaker.begin() as session:
        await session.execute(delete(ChatConversation))


def _sse(event: service.Event) -> str:
    return f"event: {event.type}\ndata: {json.dumps(event.data, ensure_ascii=False)}\n\n"


@router.post(
    "/messages",
    operation_id="askAssistant",
    response_class=StreamingResponse,
    responses={200: {"content": {"text/event-stream": {}}}},
)
async def ask(request: Request, body: QuestionIn) -> StreamingResponse:
    """Réponse en flux SSE : conversation, text (morceaux), tool (lecture), error, done."""
    runtime = get_runtime(request)
    async with runtime.sessionmaker() as session:
        profile = await profiles.resolve(session, request.headers.get(profiles.HEADER))
    events = service.answer(
        runtime,
        conversation_id=body.conversation_id,
        text=body.text,
        page=body.page,
        focus=service.Focus(**body.focus.model_dump()) if body.focus else None,
        profile_id=profile.id,
    )
    # Les refus (IA absente, plafond, discussion introuvable) avant tout envoi : erreur HTTP.
    try:
        first = await anext(events)
    except service.AssistantUnavailable as exc:
        raise Erreur(status.HTTP_409_CONFLICT, exc.code, **exc.values) from None

    async def stream() -> AsyncIterator[str]:
        yield _sse(first)
        async for event in events:
            yield _sse(event)

    return StreamingResponse(
        stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


# --- Propositions (docs/52) : seul un clic de Kevin les fait ---------------------------


async def _decide(request: Request, action_id: int, decision: str) -> ChatActionOut:
    async with get_runtime(request).sessionmaker.begin() as session:
        action = await session.get(ChatAction, action_id, with_for_update=True)
        if action is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "proposition_introuvable")
        try:
            if decision == "confirm":
                await actions.confirm(session, action)
            elif decision == "undo":
                await actions.undo(session, action)
            else:
                await actions.decline(action)
        except actions.ActionRefused as exc:
            # L'état « stale » éventuel est gardé ; le reste de la base n'a pas bougé.
            # Un code pour l'écran (jobbot/api/erreurs.py) ; le refus détaillé est pour l'IA.
            stale = "changé depuis" in str(exc) or "déjà décidée" in str(exc)
            return _action_out(action, note="action_perimee" if stale else "action_impossible")
        return _action_out(action)


@router.post("/actions/{action_id}/confirm", operation_id="confirmAssistantAction")
async def confirm_action(request: Request, action_id: int) -> ChatActionOut:
    return await _decide(request, action_id, "confirm")


@router.post("/actions/{action_id}/undo", operation_id="undoAssistantAction")
async def undo_action(request: Request, action_id: int) -> ChatActionOut:
    return await _decide(request, action_id, "undo")


@router.post("/actions/{action_id}/decline", operation_id="declineAssistantAction")
async def decline_action(request: Request, action_id: int) -> ChatActionOut:
    return await _decide(request, action_id, "decline")
