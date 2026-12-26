import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createSettingsCache } from '../server/settingsCache';

// The settings rows are read a dozen times per page load. The cache must answer
// repeats from memory, forget a key the moment it is written, never keep an
// error, and never hand out the cached object itself.

const setup = () => {
  let t = 0;
  let reads = 0;
  let stored: Record<string, unknown> | null = { value: 'a' };
  const cache = createSettingsCache<Record<string, unknown>>({ ttlMs: 1000, now: () => t });
  const load = async () => { reads += 1; return stored; };
  return { cache, load, reads: () => reads, set: (v: Record<string, unknown> | null) => { stored = v; }, tick: (ms: number) => { t += ms; } };
};

test('a repeat read inside the TTL costs no query; after the TTL it does', async () => {
  const s = setup();
  await s.cache.get('k', s.load); await s.cache.get('k', s.load);
  expect(s.reads()).toBe(1);
  s.tick(1001);
  await s.cache.get('k', s.load);
  expect(s.reads()).toBe(2);
});

test('concurrent first reads share one query', async () => {
  const s = setup();
  await Promise.all([s.cache.get('k', s.load), s.cache.get('k', s.load), s.cache.get('k', s.load)]);
  expect(s.reads()).toBe(1);
});

test('a write (invalidate) shows at once; other keys stay cached', async () => {
  const s = setup();
  await s.cache.get('k', s.load); await s.cache.get('other', s.load);
  s.set({ value: 'b' });
  s.cache.invalidate('k');
  expect((await s.cache.get('k', s.load))?.value).toBe('b');
  await s.cache.get('other', s.load);
  expect(s.reads()).toBe(3);
});

test('a read that was in flight during a write does not put its old answer back', async () => {
  const s = setup();
  let release!: () => void;
  const slow = new Promise<void>((r) => { release = r; });
  const old = s.cache.get('k', async () => { await slow; return { value: 'old' }; });
  s.cache.invalidate('k');
  release();
  await old;
  expect((await s.cache.get('k', async () => ({ value: 'new' })))?.value).toBe('new');
});

test('an error is not cached, and a missing row is', async () => {
  const s = setup();
  let fail = true;
  const flaky = async () => { if (fail) throw new Error('db down'); return null; };
  await expect(s.cache.get('k', flaky)).rejects.toThrow('db down');
  fail = false;
  expect(await s.cache.get('k', flaky)).toBeNull();
  let again = 0;
  await s.cache.get('k', async () => { again += 1; return null; });
  expect(again).toBe(0);
});

test('a caller that edits its row does not edit the cache', async () => {
  const s = setup();
  const first = await s.cache.get('k', s.load);
  first!.value = 'edited';
  expect((await s.cache.get('k', s.load))?.value).toBe('a');
});

test('the API writes settings only through setSetting, which drops the key', () => {
  const src = readFileSync('server/index.ts', 'utf8');
  const writes = src.match(/withCollection\(\['app_settings'\], \(c\) => c\.(create|update|delete)/g) ?? [];
  expect(writes).toHaveLength(2);
  expect(src).toMatch(/finally \{\s*settingRows\.invalidate\(key\);/);
});
