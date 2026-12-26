// A short per-key memory for app_settings reads. One page load asks for a dozen
// settings (and several handlers ask for manual_games / test_mode again), each
// a round trip for a row that changes a few times a season. Kept here so a spec
// can drive it without a database (e2e/settings-cache.spec.ts).
//
// Every write in the API goes through setSetting, which calls invalidate();
// the TTL only bounds a row edited by hand in Postgres. Settings are global,
// never per user, so nothing here can mix one viewer's data into another's.
// An error is never cached, and a row that does not exist is (as "no row").

export type SettingsCache<T> = {
  /** The row for `key`: cached, or read once via `load` (concurrent callers share the read). */
  get(key: string, load: () => Promise<T | null>): Promise<T | null>;
  /** Forget `key`; a read already in flight will not put its older answer back. */
  invalidate(key: string): void;
  /** Forget everything (sign-out of the whole process, tests). */
  clear(): void;
};

export function createSettingsCache<T extends object>(opts: { ttlMs: number; now?: () => number }): SettingsCache<T> {
  const now = opts.now ?? Date.now;
  const entries = new Map<string, { value: T | null; expiresAt: number }>();
  const inflight = new Map<string, Promise<T | null>>();
  const generation = new Map<string, number>();
  // A copy per caller: a handler that edits the row it was given must not edit the cache.
  const copy = (v: T | null): T | null => (v ? { ...v } : v);

  return {
    async get(key, load) {
      const hit = entries.get(key);
      if (hit && hit.expiresAt > now()) return copy(hit.value);
      let pending = inflight.get(key);
      if (!pending) {
        const startedIn = generation.get(key) ?? 0;
        pending = load().then((value) => {
          if ((generation.get(key) ?? 0) === startedIn) entries.set(key, { value, expiresAt: now() + opts.ttlMs });
          return value;
        }).finally(() => { if (inflight.get(key) === pending) inflight.delete(key); });
        inflight.set(key, pending);
      }
      return copy(await pending);
    },
    invalidate(key) {
      generation.set(key, (generation.get(key) ?? 0) + 1);
      entries.delete(key);
      inflight.delete(key);
    },
    clear() {
      for (const key of new Set([...entries.keys(), ...inflight.keys()])) generation.set(key, (generation.get(key) ?? 0) + 1);
      entries.clear();
      inflight.clear();
    },
  };
}
