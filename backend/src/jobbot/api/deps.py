"""Ce que les routes partagent : le Runtime de l'application, posé sur app.state au démarrage."""

from fastapi import Request

from jobbot.runtime import Runtime


def get_runtime(request: Request) -> Runtime:
    runtime: Runtime = request.app.state.runtime
    return runtime
