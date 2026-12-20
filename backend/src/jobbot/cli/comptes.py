"""Comptes : mot de passe de connexion, testeurs de Get'emAll."""

import argparse
import asyncio
import sys

from jobbot.cli.commun import cli_settings
from jobbot.core.plural import plural


def cmd_set_password(args: argparse.Namespace) -> int:
    """Le mot de passe est saisi au clavier, sans écho ; il n'apparaît ni à l'écran, ni dans
    l'historique du terminal, ni dans les journaux. Les sessions ouvertes sont fermées."""
    import getpass

    from sqlalchemy import func, select

    from jobbot import accounts
    from jobbot.auth import passwords, service
    from jobbot.db.models import User
    from jobbot.runtime import Runtime

    settings = cli_settings()

    async def existing_username() -> str:
        runtime = Runtime.create(settings, "admin")
        try:
            async with runtime.sessionmaker() as session:
                return await session.scalar(select(User.username).order_by(User.id)) or ""
        finally:
            await runtime.dispose()

    # Saisies au clavier hors de la boucle asynchrone.
    default = args.username or asyncio.run(existing_username())
    username = (input(f"Identifiant [{default}] : ") or default).strip()
    if not username:
        print("Identifiant vide : rien n'est changé.", file=sys.stderr)
        return 1
    password = getpass.getpass("Nouveau mot de passe : ")
    if problem := passwords.check_strength(password):
        print(f"Mot de passe refusé : {passwords.READABLE[problem]}.", file=sys.stderr)
        return 1
    if getpass.getpass("Encore une fois : ") != password:
        print("Les deux saisies diffèrent : rien n'est changé.", file=sys.stderr)
        return 1
    password_hash = passwords.hash_password(password)

    async def save() -> tuple[bool, int]:
        runtime = Runtime.create(settings, "admin")
        try:
            async with runtime.sessionmaker.begin() as session:
                user = await session.scalar(
                    select(User).where(func.lower(User.username) == username.lower())
                )
                if user is None:
                    # Le compte créé d'office (docs/65) prend l'identifiant choisi.
                    user = await session.scalar(
                        select(User).where(User.password_hash == accounts.UNUSABLE_PASSWORD)
                    )
                    adopted = user is not None
                    if user is not None:
                        user.username = username
                else:
                    adopted = False
                created = user is None or adopted
                if user is None:
                    user = User(username=username, password_hash=password_hash)
                    session.add(user)
                    await session.flush()
                else:
                    user.password_hash = password_hash
                    user.password_changed_at = func.now()
                return created, await service.end_all_sessions(session, user.id)
        finally:
            await runtime.dispose()

    created, closed = asyncio.run(save())
    what = "Compte créé" if created else "Mot de passe changé"
    print(f"{what} pour « {username} » ; {plural(closed, 'session fermée', 'sessions fermées')}.")
    return 0


def cmd_getemall_tester(args: argparse.Namespace) -> int:
    """Phase de test de Get'emAll (docs/140) : seuls les comptes marqués relient l'app. Retirer
    la marque coupe aussi la lecture du suivi (la base ne reconnaît plus le jeton)."""
    from sqlalchemy import func, select

    from jobbot.db.models import User
    from jobbot.runtime import Runtime

    settings = cli_settings()
    tester = not args.retirer

    async def save() -> bool:
        runtime = Runtime.create(settings, "admin")
        try:
            async with runtime.sessionmaker.begin() as session:
                user = await session.scalar(
                    select(User).where(func.lower(User.username) == args.username.lower())
                )
                if user is None:
                    return False
                user.getemall_tester = tester
                return True
        finally:
            await runtime.dispose()

    if not asyncio.run(save()):
        print(f"Aucun compte « {args.username} ».", file=sys.stderr)
        return 1
    what = "est maintenant testeur" if tester else "n'est plus testeur"
    print(f"« {args.username} » {what} de Get'emAll.")
    return 0
