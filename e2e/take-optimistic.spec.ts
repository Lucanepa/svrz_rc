import { test, expect, type Page } from '@playwright/test';
import { stubSignedInApp, GAME } from './support/app';

// Taking a game shows at once and is put back, with the server's reason, when
// the server refuses. The late-take mail is NOT optimistic: it still waits for
// the take to land (e2e/late-take.spec.ts).

const FREE = { ...GAME, id: 'g-free', matchNo: '2400778', assignedRc: '', assignedRcId: '' };
const TAKE = /Take game|Spiel übernehmen/;
const EARLY_NOW = new Date('2026-11-14T08:00:00Z'); // before the 10:00 run: no mail dialog in between

async function open(page: Page, answer: (route: import('@playwright/test').Route) => Promise<void>) {
  await stubSignedInApp(page);
  await page.route('**/api/eligible-games*', (r) => r.fulfill({ json: [FREE] }));
  await page.route('**/api/games/*/assign-rc', answer);
  await page.clock.setFixedTime(EARLY_NOW);
  await page.goto('/games');
  await page.getByRole('button', { name: new RegExp(FREE.homeTeam) }).first().click();
  await expect(page.getByRole('button', { name: TAKE })).toBeVisible();
}

test('the take shows before the server answers, and stays when it lands', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((r) => { release = r; });
  await open(page, async (r) => { await gate; await r.fulfill({ json: { ok: true } }); });

  await page.getByRole('button', { name: TAKE }).click();
  // The request is still held: the row already says it is taken.
  await expect(page.getByRole('button', { name: TAKE })).toHaveCount(0);
  release();
  await expect(page.getByRole('button', { name: TAKE })).toHaveCount(0);
});

test('a refused take is rolled back and says why', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((r) => { release = r; });
  await open(page, async (r) => {
    await gate;
    await r.fulfill({ status: 409, json: { error: 'Dieses Spiel gehört schon jemand anderem.' } });
  });

  await page.getByRole('button', { name: TAKE }).click();
  await expect(page.getByRole('button', { name: TAKE })).toHaveCount(0);
  release();
  // Back to free, with the server's reason on screen.
  await expect(page.getByRole('button', { name: TAKE })).toBeVisible();
  await expect(page.getByText(/schon jemand anderem|already/i).first()).toBeVisible();
});
