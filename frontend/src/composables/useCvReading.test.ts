import { afterEach, describe, expect, it, vi } from "vitest";

import type { DocumentOut } from "../api/client";
import { resetCvReading, useCvReading } from "./useCvReading";

const GET = vi.fn();
vi.mock("../api/client", () => ({
  api: { GET: (...a: unknown[]) => GET(...a), POST: vi.fn(), DELETE: vi.fn() },
  QUIET: {},
}));

afterEach(() => {
  vi.resetAllMocks();
  resetCvReading();
});

const doc = (extra: Partial<DocumentOut>): DocumentOut => ({
  id: 4,
  filename: "CV.pdf",
  doc_type: "pdf",
  size: 1000,
  text_status: "ok",
  uploaded_at: "2026-12-02T08:00:00Z",
  chunk_count: 0,
  kind: null,
  read_state: null,
  read_at: null,
  found: null,
  replaces_id: null,
  ...extra,
});

// « Remplacer ton CV ? » côté serveur (bug 8, décision de Kevin du 2.12).
describe("remplacer le CV", () => {
  it("suit la lecture lancée par le serveur, sans message « pas encore lu »", () => {
    const reading = useCvReading();
    reading.deposited(doc({ id: 9, read_state: "reading", replaces_id: 4 }), false);
    expect(reading.notice.value).toBeNull();
    expect(reading.cv.value?.id).toBe(9);
    expect(reading.replaceFailed.value).toBe(false);
  });

  it("dit l'échec quand le serveur a retiré le nouveau CV, et l'oublie au dépôt suivant", async () => {
    const reading = useCvReading();
    reading.documents.value = [doc({ id: 4 })];
    reading.deposited(doc({ id: 9, read_state: "reading", replaces_id: 4 }), false);
    GET.mockResolvedValue({ data: [doc({ id: 4 })] });
    await reading.load();
    expect(reading.replaceFailed.value).toBe(true);
    expect(reading.cv.value?.id).toBe(4);
    reading.deposited(doc({ id: 10 }), false);
    expect(reading.replaceFailed.value).toBe(false);
  });

  it("ne dit rien quand le remplacement a réussi", async () => {
    const reading = useCvReading();
    reading.documents.value = [doc({ id: 9, read_state: "reading", replaces_id: 4 }), doc({ id: 4 })];
    GET.mockResolvedValue({ data: [doc({ id: 9, read_state: "done" })] });
    await reading.load();
    expect(reading.replaceFailed.value).toBe(false);
  });
});
