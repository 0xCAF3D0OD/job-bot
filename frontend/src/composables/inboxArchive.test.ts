import { afterEach, describe, expect, it, vi } from "vitest";

import { archiveNotification } from "./inboxArchive";
import { useInbox } from "./useInbox";
import { useUndo } from "./useUndo";

vi.mock("../api/client", () => ({ api: { GET: vi.fn(), POST: vi.fn().mockResolvedValue({ data: undefined }) } }));

const item = (id: number) => ({ id, kind: "offers", title: `N ${id}`, message: "", link: null, created_at: "2026-12-18T08:00:00Z", read_at: null });

afterEach(() => void useUndo().undo());

describe("archiveNotification (planches Notifications du 17.12)", () => {
  it("cachée tout de suite, même si la cloche relit la liste avant la fin du bandeau ; « Annuler » la remet à sa place", async () => {
    const { inbox } = useInbox();
    inbox.value = { unread: 3, items: [item(1), item(2), item(3)] };
    archiveNotification(item(2));
    expect(inbox.value.items.map((i) => i.id)).toEqual([1, 3]);
    expect(inbox.value.unread).toBe(2);
    inbox.value = { unread: 3, items: [item(1), item(2), item(3)] };
    expect(inbox.value.items.map((i) => i.id)).toEqual([1, 3]);
    await useUndo().undo();
    expect(inbox.value.items.map((i) => i.id)).toEqual([1, 2, 3]);
    expect(inbox.value.unread).toBe(3);
  });
});
