import { create } from "zustand";

import { notificationsApi } from "./api/notificationsApi";
import type { AppNotification } from "./types";

interface NotificationsState {
  items: AppNotification[] | null;
  error: string | null;
  load: () => Promise<void>;
  /** Naujas pranešimas iš Realtime */
  add: (n: AppNotification) => void;
  markRead: (ids: string[] | null) => Promise<void>;
  reset: () => void;
}

export const useNotificationsStore = create<NotificationsState>((set, get) => ({
  items: null,
  error: null,
  load: async () => {
    try {
      set({ items: await notificationsApi.list(), error: null });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : String(e) });
    }
  },
  add: (n) => {
    const items = get().items ?? [];
    if (items.some((i) => i.id === n.id)) return;
    set({ items: [n, ...items] });
  },
  markRead: async (ids) => {
    const now = new Date().toISOString();
    // Iš karto atnaujinamas vaizdas; serveris — fone
    set({
      items: (get().items ?? []).map((i) =>
        !i.readAt && (ids === null || ids.includes(i.id))
          ? { ...i, readAt: now }
          : i,
      ),
    });
    await notificationsApi.markRead(ids).catch(() => undefined);
  },
  reset: () => set({ items: null, error: null }),
}));

export const useUnreadCount = () =>
  useNotificationsStore(
    (s) => s.items?.filter((i) => i.readAt === null).length ?? 0,
  );
