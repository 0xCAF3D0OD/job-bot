import type { StatusResponse } from "../api/client";

export type Level = "ok" | "warn" | "down";

interface Indicator {
  label: string;
  level: Level;
  detail: string;
}

const relative = new Intl.RelativeTimeFormat("fr", { numeric: "auto" });

export function sinceText(iso: string, now: Date = new Date()): string {
  const seconds = Math.round((new Date(iso).getTime() - now.getTime()) / 1000);
  const minutes = Math.round(seconds / 60);
  if (Math.abs(seconds) < 60) return relative.format(seconds, "second");
  if (Math.abs(minutes) < 60) return relative.format(minutes, "minute");
  return relative.format(Math.round(minutes / 60), "hour");
}

/** Traduit la réponse de /api/status (ou son absence) en trois voyants. */
export function indicators(status: StatusResponse | null, now: Date = new Date()): Indicator[] {
  if (status === null) {
    return [
      { label: "API", level: "down", detail: "injoignable" },
      { label: "Base de données", level: "down", detail: "inconnue (pas de connexion)" },
      { label: "Worker", level: "down", detail: "inconnu (pas de connexion)" },
      { label: "Collecte", level: "down", detail: "inconnue (pas de connexion)" },
    ];
  }

  const { database, worker, collect } = status;
  // Compte invité (docs/108 §3) : le serveur ne donne pas le détail technique.
  if (!database || !worker) {
    return [{ label: "Plateforme", level: status.ok ? "ok" : "warn", detail: status.ok ? "fonctionne" : "une partie du service ne répond pas pour l’instant" }];
  }
  let db: Indicator;
  if (!database.ok) {
    db = { label: "Base de données", level: "down", detail: "injoignable" };
  } else if (!database.up_to_date) {
    db = {
      label: "Base de données",
      level: "warn",
      detail: `migration ${database.revision ?? "aucune"}, attendue ${database.head ?? "?"} : lancer make migrate`,
    };
  } else {
    db = { label: "Base de données", level: "ok", detail: `migration ${database.revision}` };
  }

  let wk: Indicator;
  if (worker.healthy && worker.last_heartbeat_at) {
    wk = { label: "Worker", level: "ok", detail: `dernier heartbeat ${sinceText(worker.last_heartbeat_at, now)}` };
  } else if (worker.last_heartbeat_at) {
    wk = { label: "Worker", level: "down", detail: `silencieux, dernier heartbeat ${sinceText(worker.last_heartbeat_at, now)}` };
  } else {
    wk = { label: "Worker", level: "down", detail: "aucun heartbeat reçu" };
  }

  let col: Indicator;
  if (!collect.configured) {
    col = { label: "Collecte", level: "warn", detail: "non configurée" };
  } else if (collect.last_error) {
    col = { label: "Collecte", level: "down", detail: "dernière collecte en échec" };
  } else if (collect.last_success_at) {
    col = { label: "Collecte", level: "ok", detail: `dernière collecte ${sinceText(collect.last_success_at, now)}` };
  } else {
    col = { label: "Collecte", level: "warn", detail: "configurée, pas encore exécutée" };
  }

  return [{ label: "API", level: "ok", detail: `version ${status.version} (${status.env})` }, db, wk, col];
}
