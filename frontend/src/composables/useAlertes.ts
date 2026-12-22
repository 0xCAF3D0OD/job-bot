import { computed, nextTick, onMounted, ref } from "vue";
import { useRoute } from "vue-router";

import { api, type AlertsPage } from "../api/client";
import type { SavedSearches } from "../lib/alerts/searchCriteria";
import { alertsBand, searchGroups, type SearchGroup } from "../lib/alerts/alertsState";
import { onReturn } from "./useReturn";
import { usePhone } from "./usePhone";
import { offerUndo } from "./useUndo";

// La logique de Mes alertes e-mail (déplacée telle quelle depuis views/AlertsView.vue le 22.12, pour la page neuve du
// téléphone, pages/AlertesTelephone.vue, décision de Kevin du 22.12 « cartes à entête ») : la page des recherches et
// des sites, l'assistant, « Ajouter une recherche », « Ne plus suivre », la confirmation, « Mettre à jour ».
export function useAlertes() {
  const page = ref<AlertsPage | null>(null);
  // Ordinateur (maquette AlertesOrdinateur du 9 novembre, §2.8) : une page à elle, sur 880 px, à toutes les largeurs
  // au-dessus du téléphone. Le retour à Candidatures, le titre « Mes alertes e-mail », la phrase et « + Ajouter une
  // recherche » ; puis les familles (À confirmer, Actives, À créer), une carte par alerte. Plus de bandeau.
  // Téléphone (maquette du 8 novembre, AlertesTel) : le retour aux candidatures, le titre « Alertes e-mail », la phrase,
  // le bandeau pêche et la même liste.
  const { phone } = usePhone();
  const mode = ref<"auto" | "wizard" | "manage">("auto");
  // « Créer » sur une ligne : le pas à pas de ce site, pour cette recherche.
  const focus = ref<{ site: string; terms: string } | null>(null);

  // Rien de créé ni reçu : on commence par l'assistant.
  const nothingYet = computed(
    () => !!page.value && page.value.searches.every((s) => !s.active || s.cells.every((c) => c.status === "todo")),
  );
  const view = computed(() => (mode.value !== "auto" ? mode.value : nothingYet.value ? "wizard" : "summary"));
  // Ordinateur, rien en place et l’assistant ouvert sans site choisi : l’en-tête de AlertesOrdinateurVide.
  const deskEmpty = computed(() => !phone.value && view.value === "wizard" && nothingYet.value && !focus.value);
  // Avec au moins une recherche : la carte « Ta recherche » et les sites (option A de Kevin, 17.11) ; sans recherche,
  // l'assistant reste l'entrée (aucune planche pour ce cas).
  const deskStart = computed(() => deskEmpty.value && !!page.value?.searches.some((s) => s.active));

  // La page n'a pas pu être lue (téléphone, planche AlertesErreur du 22.12 : « Réessayer »).
  const loadFailed = ref(false);
  async function load(): Promise<void> {
    try {
      const { data } = await api.GET("/api/alert-searches");
      if (data) page.value = data;
      loadFailed.value = !data && !page.value;
    } catch {
      loadFailed.value = !page.value;
    }
  }

  async function backToSummary(): Promise<void> {
    mode.value = "auto";
    focus.value = null;
    await load();
  }

  // Ordinateur (planche AlertesOrdinateurSite, paquet du 13 novembre) : le panneau « Alerte <site> » s'ouvre à droite,
  // au-dessus de la page, qui ne change pas ; le téléphone garde le pas à pas en pleine page.
  const deskFocus = ref<{ site: string; terms: string } | null>(null);
  function create(site: string, terms: string): void {
    if (!phone.value) {
      deskFocus.value = { site, terms };
      return;
    }
    focus.value = { site, terms };
    mode.value = "wizard";
  }
  async function deskDone(): Promise<void> {
    const from = deskFocus.value;
    deskFocus.value = null;
    await load();
    // Après le dernier site, la carte d'où l'on venait a pu changer de famille (« À créer » → « Actives ») et le
    // focus, rendu à un élément retiré, retombe sur la page : on le pose sur la carte de ce site, là où elle est.
    await nextTick();
    if (!from || (document.activeElement && document.activeElement !== document.body)) return;
    const id = page.value?.searches.find((s) => s.terms === from.terms)?.id;
    document.querySelector<HTMLElement>(`[data-test="alert-card-${id}-${from.site}"]`)?.focus();
  }

  // Un site demande de confirmer l'alerte (docs/65 §3) : la personne ouvre le lien elle-même.
  // « Mettre à jour » (bug 9) : le serveur rend la page à jour, sans l'encart.
  const updating = ref(false);
  async function updateCriteria(): Promise<void> {
    if (updating.value) return;
    updating.value = true;
    try {
      const { data } = await api.POST("/api/alert-searches/update-searches");
      if (data) page.value = data;
    } finally {
      updating.value = false;
    }
  }

  async function confirmed(searchId: number): Promise<void> {
    const { data } = await api.POST("/api/alert-searches/confirmations/{search_id}", {
      params: { path: { search_id: searchId } },
    });
    if (data) page.value = data;
  }

  const now = ref(new Date());
  const groups = computed<SearchGroup[]>(() => (page.value ? searchGroups(page.value, now.value) : []));
  const band = computed(() => (page.value ? alertsBand(page.value, now.value) : null));
  async function bandAction(): Promise<void> {
    const current = band.value;
    if (!current) return;
    if (current.kind === "code") {
      await nextTick();
      document.getElementById("site-messages")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (current.kind === "confirm") {
      window.open(current.url, "_blank", "noopener,noreferrer");
      await confirmed(current.searchId);
    } else {
      create(current.site, current.terms);
    }
  }

  // « + Ajouter » : une recherche, des mots et un lieu ; elle arrive « à créer » sur chaque site.
  const adding = ref(false);
  // « Modifier » de la carte « Ta recherche » : le volet du même nom (critères du Profil, Kevin 17.11).
  const editing = ref(false);
  const form = ref({ terms: "", location: "" });
  const addError = ref("");
  const addFailed = ref(false);
  async function add(): Promise<void> {
    addError.value = "";
    addFailed.value = false;
    if (!form.value.terms.trim()) {
      addError.value = "Indique au moins un mot.";
      document.querySelector<HTMLInputElement>("[data-test=add-search-terms]")?.focus();
      return;
    }
    // Une seule source, les critères du Profil (Kevin, 17.11) : le poste et le lieu s'y ajoutent, puis les recherches
    // sont recalculées (poste × lieu), avec les mêmes limites que le volet « Ta recherche ».
    const current = page.value;
    const criteria = await import("../lib/alerts/searchCriteria");
    const loaded = current && (await criteria.loadSearchCriteria(current));
    if (!current || !loaded) {
      addFailed.value = true;
      return;
    }
    const terms = form.value.terms.trim();
    const place = form.value.location.trim();
    const same = (list: string[], value: string) => list.some((v) => v.toLowerCase() === value.toLowerCase());
    const next = {
      roles: same(loaded.roles, terms) ? loaded.roles : [...loaded.roles, terms],
      places: !place || same(loaded.places.map(criteria.searchPlace), criteria.searchPlace(place)) ? loaded.places : [...loaded.places, place],
      rate: loaded.rate,
    };
    if (next.roles.length > criteria.MAX_ROLES) {
      addError.value = "3 postes au maximum. Retire un poste dans « Ta recherche ».";
      return;
    }
    const count = criteria.combinations(next).length;
    if (count > criteria.MAX_SEARCHES) {
      addError.value = `${criteria.limitMessage(count)}.`;
      return;
    }
    // Une recherche demandée ici, même mise de côté par « Ne plus suivre », est de nouveau suivie.
    const saved = await criteria.saveSearchCriteria(next, current, { terms, location: place ? criteria.searchPlace(place) : null });
    if (!saved) {
      addFailed.value = true;
      return;
    }
    searchSaved(saved);
    adding.value = false;
    form.value = { terms: "", location: "" };
  }

  // Après « Ta recherche » ou « + Ajouter une recherche » : la page à jour ; une recherche supprimée qui était déjà
  // créée sur un site, le site continuera d'écrire : le rappel (Kevin, 17.11).
  const stillWriting = ref<SavedSearches["stillWriting"]>([]);
  function searchSaved(saved: SavedSearches): void {
    if (saved.page) page.value = saved.page;
    editing.value = false;
    stillWriting.value = saved.stillWriting;
  }
  const writingMessage = computed(() => {
    const names = stillWriting.value.map((s) => s.name);
    if (!names.length) return "";
    const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} et ${names[names.length - 1]}` : names[0];
    return `Pense à supprimer aussi l’alerte sur ${list}, sinon ${names.length > 1 ? "ils continueront" : "il continuera"} de t’écrire.`;
  });

  // « Ne plus suivre » : tout de suite à l'écran, « Annuler » pendant 6 s (§4). La recherche reste enregistrée, en pause :
  // c'est l'exclusion de ce poste × lieu, qu'un recalcul ne recrée pas ; les critères du Profil ne changent pas (ils
  // trient aussi les offres). Retirer un poste ou un lieu partout passe par « Ta recherche » (Kevin, 17.11, 14 h 27).
  async function remove(group: SearchGroup, message = `Tu ne suis plus ${group.terms}. Tes critères du Profil ne changent pas.`): Promise<void> {
    const before = page.value;
    if (!before) return;
    page.value = { ...before, searches: before.searches.map((s) => (group.ids.includes(s.id) ? { ...s, active: false } : s)) };
    await offerUndo({
      message,
      commit: async (keepalive) => {
        let latest: AlertsPage | undefined;
        for (const id of group.ids) {
          const { data } = await api.PATCH("/api/alert-searches/{search_id}", {
            params: { path: { search_id: id } },
            body: { active: false },
            keepalive,
          });
          if (!data) return false;
          latest = data;
        }
        if (latest) page.value = latest;
      },
      restore: () => {
        page.value = before;
      },
    });
  }

  // Venu de la recherche globale (série du 27.10, point 2) : « Créer les alertes » amène à la carte de
  // cette recherche (?recherche=…), « Modifier » au tableau des recherches (?gerer=1).
  // Sans routeur (tests du composant seul), pas d'adresse à lire.
  const route = useRoute() as ReturnType<typeof useRoute> | undefined;
  const highlighted = ref<string | null>(null);
  async function arrive(): Promise<void> {
    const query = route?.query ?? {};
    if (query.gerer) {
      mode.value = "manage";
      return;
    }
    const wanted = typeof query.recherche === "string" ? query.recherche.trim().toLowerCase() : "";
    const group = groups.value.find((g) => g.terms.trim().toLowerCase() === wanted);
    if (!group) return;
    highlighted.value = group.terms;
    await nextTick();
    const card = document.querySelector<HTMLElement>(`[data-test^="alert-card-${group.ids[0]}-"]`);
    card?.scrollIntoView?.({ behavior: "smooth", block: "center" });
  }

  onMounted(async () => {
    await load();
    await arrive();
  });
  onReturn(load);

  return {
    page,
    phone,
    mode,
    focus,
    nothingYet,
    view,
    deskEmpty,
    deskStart,
    load,
    loadFailed,
    backToSummary,
    deskFocus,
    create,
    deskDone,
    updating,
    updateCriteria,
    confirmed,
    now,
    groups,
    band,
    bandAction,
    adding,
    editing,
    form,
    addError,
    addFailed,
    add,
    stillWriting,
    searchSaved,
    writingMessage,
    remove,
    highlighted,
    arrive,
  };
}
