import { defineComponent, h } from "vue";
import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const GET = vi.fn();
const POST = vi.fn();
vi.mock("../api/client", () => ({
  api: {
    GET: (...args: unknown[]) => GET(...args),
    POST: (...args: unknown[]) => POST(...args),
  },
}));

import { COLLECT_BAR_MS, COLLECT_POLL_MS, COLLECT_WAIT_MS, useCollectWatch } from "./useCollectWatch";

const status = (success: string | null, failure: string | null = null) => ({
  data: { collect: { configured: true, last_success_at: success, last_failure_at: failure, last_error: null } },
});

function setup(arrived: boolean) {
  const reload = vi.fn(async () => arrived);
  let watch!: ReturnType<typeof useCollectWatch>;
  const wrapper = mount(defineComponent({ setup: () => ((watch = useCollectWatch(reload)), () => h("div")) }));
  return { watch, reload, wrapper };
}

describe("useCollectWatch (Collecter maintenant, réponse de Kevin du 2.12)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    GET.mockReset();
    POST.mockReset();
  });
  afterEach(() => vi.useRealTimers());

  it("des offres arrivent : la liste se relit, sans barre", async () => {
    GET.mockResolvedValueOnce(status("2026-12-01T06:00:00Z")).mockResolvedValue(status("2026-12-02T15:00:00Z"));
    POST.mockResolvedValue({ data: { result: "queued" } });
    const { watch, reload } = setup(true);
    const done = watch.collect();
    await vi.advanceTimersByTimeAsync(0);
    expect(watch.collecting.value).toBe(true);
    await vi.advanceTimersByTimeAsync(COLLECT_POLL_MS);
    await done;
    expect(reload).toHaveBeenCalledOnce();
    expect(watch.collecting.value).toBe(false);
    expect(watch.bar.value).toBeNull();
  });

  it("aucune offre : « Aucune nouvelle offre pour l’instant », 6 s", async () => {
    GET.mockResolvedValueOnce(status(null)).mockResolvedValue(status("2026-12-02T15:00:00Z"));
    POST.mockResolvedValue({ data: { result: "already_queued" } });
    const { watch } = setup(false);
    const done = watch.collect();
    await vi.advanceTimersByTimeAsync(COLLECT_POLL_MS);
    await done;
    expect(watch.bar.value).toEqual({ text: "Aucune nouvelle offre pour l’instant", retry: false });
    await vi.advanceTimersByTimeAsync(COLLECT_BAR_MS);
    expect(watch.bar.value).toBeNull();
  });

  it("échec : « La collecte n’a pas abouti » avec « Réessayer » (refus, échec, ou pas de fin)", async () => {
    // Refus du serveur (collecte non configurée).
    GET.mockResolvedValue(status(null));
    POST.mockResolvedValue({ data: undefined, response: { status: 409 } });
    const { watch } = setup(false);
    await watch.collect();
    expect(watch.bar.value).toEqual({ text: "La collecte n’a pas abouti", retry: true });
    // La collecte finit en échec.
    GET.mockReset();
    GET.mockResolvedValueOnce(status(null)).mockResolvedValue(status(null, "2026-12-02T15:00:00Z"));
    POST.mockResolvedValue({ data: { result: "queued" } });
    watch.retry();
    expect(watch.bar.value).toBeNull();
    await vi.advanceTimersByTimeAsync(COLLECT_POLL_MS);
    expect(watch.bar.value?.text).toBe("La collecte n’a pas abouti");
    // Pas de fin dans le délai.
    GET.mockReset();
    GET.mockResolvedValue(status(null));
    const late = watch.collect();
    await vi.advanceTimersByTimeAsync(COLLECT_WAIT_MS + COLLECT_POLL_MS);
    await late;
    expect(watch.bar.value).toEqual({ text: "La collecte n’a pas abouti", retry: true });
  });
});
