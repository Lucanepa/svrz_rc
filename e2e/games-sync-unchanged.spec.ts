import { test, expect } from '@playwright/test';
import { gamesByExternalId, isGameUnchanged } from '../server/gamesSync';

// The hourly import used to rewrite every kept game, changed or not. These
// decide which stored rows it may leave alone.
const stored = {
  external_id: '408001', match_no: '408001', league: '3L ♂ A', match_date: '2026-11-06T19:00:00.000000+00:00',
  location: 'Halle 1, Weg 2, 8000 Zürich', home_team: 'Heim', away_team: 'Gast',
  first_referee: 'Kevin León', first_referee_id: '90003', second_referee: '', second_referee_id: '',
  first_line_judge: '', second_line_judge: '', is_rd_game: false, is_ld_game: false, is_rsv_game: false,
  maps_url: '', game_result: '',
};

test('an identical row is unchanged, whatever order its columns come in', () => {
  expect(isGameUnchanged(stored, { ...stored })).toBe(true);
  expect(isGameUnchanged(stored, Object.fromEntries(Object.entries(stored).reverse()))).toBe(true);
});

test('a change in any single written column is a change', () => {
  for (const [key, value] of Object.entries(stored)) {
    const other = typeof value === 'boolean' ? !value : `${value}x`;
    expect(isGameUnchanged(stored, { ...stored, [key]: other }), key).toBe(false);
  }
});

test('what the merge keeps is not a change: a blank number on the same name, a score not published yet', () => {
  const played = { ...stored, game_result: '3:0 (25:1 / 25:2 / 25:3)' };
  expect(isGameUnchanged(played, { ...stored, first_referee_id: '' })).toBe(true);
});

test('a slot that was emptied, and a new name without a number, are changes', () => {
  expect(isGameUnchanged(stored, { ...stored, first_referee: '', first_referee_id: '' })).toBe(false);
  expect(isGameUnchanged(stored, { ...stored, first_referee: 'New Person', first_referee_id: '' })).toBe(false);
});

test('a column the stored row was read without counts as changed', () => {
  const { location: _location, ...partial } = stored;
  expect(isGameUnchanged(partial, { ...stored, location: '' })).toBe(false);
});

test('rows are found by external id; an id on two rows, or none, is left to the full lookup', () => {
  const found = gamesByExternalId([
    { external_id: '1', n: 'a' }, { external_id: '2', n: 'b' }, { external_id: '2', n: 'c' },
    { external_id: '2', n: 'd' }, { external_id: '', n: 'manual' },
  ]);
  expect([...found.keys()]).toEqual(['1']);
});
