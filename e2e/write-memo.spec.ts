import { test, expect } from '@playwright/test';
import { writeMemo } from '../server/writeMemo';

// The read kept until the next write (server/writeMemo.ts): one read for many
// callers, a fresh one after a write or after the time is up, none kept on error.

function rig(ttlMs = 30_000) {
  let epoch = 0; let t = 0; let reads = 0;
  const get = writeMemo(async () => ++reads, () => epoch, ttlMs, () => t);
  return { get, write: () => { epoch += 1; }, wait: (ms: number) => { t += ms; }, reads: () => reads };
}

test('callers share one read', async () => {
  const r = rig();
  expect(await Promise.all([r.get(), r.get(), r.get()])).toEqual([1, 1, 1]);
  expect(await r.get()).toBe(1);
  expect(r.reads()).toBe(1);
});

test('a write drops it', async () => {
  const r = rig();
  await r.get();
  r.write();
  expect(await r.get()).toBe(2);
});

test('so does time', async () => {
  const r = rig(1000);
  await r.get();
  r.wait(999);
  expect(await r.get()).toBe(1);
  r.wait(1);
  expect(await r.get()).toBe(2);
});

test('a write during a read leaves that read stale', async () => {
  let epoch = 0; let reads = 0; let release!: () => void;
  const gate = new Promise<void>((res) => { release = res; });
  const get = writeMemo(async () => { const n = ++reads; if (n === 1) await gate; return n; }, () => epoch, 30_000);
  const first = get();
  epoch += 1; release();
  await first;
  expect(await get()).toBe(2);
});

test('a failed read is not kept', async () => {
  let reads = 0;
  const get = writeMemo(async () => { if (++reads === 1) throw new Error('db down'); return reads; }, () => 0, 30_000);
  await expect(get()).rejects.toThrow('db down');
  expect(await get()).toBe(2);
});
