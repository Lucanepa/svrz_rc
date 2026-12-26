// A read kept for a few seconds, dropped the moment anything is written.
//
// `epoch` counts every successful write through server/db/records.ts. A value
// is served only while the epoch is still the one it was read under and it is
// younger than `ttlMs`. The epoch is taken BEFORE the read starts, so a write
// that lands mid-read leaves the result already stale. Staleness window: none
// for writes made by this process; at most `ttlMs` for a change made behind
// its back (psql, a migration). Concurrent callers share one read. A failed
// read is not kept.

export function writeMemo<T>(load: () => Promise<T>, epoch: () => number, ttlMs: number, now: () => number = Date.now): () => Promise<T> {
  let held: { at: number; epoch: number; value: Promise<T> } | null = null;
  return () => {
    const e = epoch();
    if (held && held.epoch === e && now() - held.at < ttlMs) return held.value;
    const value = load();
    const mine = { at: now(), epoch: e, value };
    held = mine;
    value.catch(() => { if (held === mine) held = null; });
    return value;
  };
}
