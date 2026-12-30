import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stubSignedInApp, openFeedbackForm, signOpenPad, fillWholeForm, openFileMenu, GAME } from './support/app';

const SERVER = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'server', 'index.ts'), 'utf8');

/**
 * A game taken for two referees is TWO observations of two people.
 *
 * What went wrong on 22.09.2026, on one evening's game: the coach filed the
 * 2. SR's report, went back into the same game for the 1. SR, and found the
 * 2. SR's signature — and everything else written about them — sitting on the
 * other referee's form. The form was carried across wholesale because the GAME
 * had not changed. And with one send button for the pair, "I am finished with
 * this one" had no way to say so.
 */

const GAME_2SR = { ...GAME, secondReferee: 'Ref Two' };

const rcSig = (page: Page) => page.getByAltText(/^(Referee Coach signature|Unterschrift Referee Coach)$/);
const refereeSig = (page: Page) => page.getByAltText(/^(Referee signature|Unterschrift Schiedsrichter)$/);
const targetButton = (page: Page, name: RegExp) =>
  page.getByRole('group', { name: /Observation for|Beobachtung f/ }).getByRole('button', { name });
const signAs = async (page: Page, who: 'referee' | 'rc') => {
  await page.getByRole('button', { name: /^(Sign|Unterschreiben)$/ }).nth(who === 'referee' ? 0 : 1).click();
  await signOpenPad(page);
};
const confirmSend = (page: Page) => page.getByRole('button', { name: /^(Senden|Send)$/ }).last();

async function open2SrGame(page: Page) {
  await stubSignedInApp(page);
  await page.route('**/api/eligible-games*', (r) => r.fulfill({ json: [GAME_2SR] }));
  await page.goto('/');
  await openFeedbackForm(page);
}

test('the other referee of the same game starts on an empty form', async ({ page }) => {
  await open2SrGame(page);
  // Write and sign the 2. SR's report, as a coach does at the hall.
  await targetButton(page, /^2SR/).click();
  await signAs(page, 'referee');
  await signAs(page, 'rc');
  await expect(refereeSig(page)).toBeVisible();

  // Back into the SAME game from the list. Not openFeedbackForm — the
  // held-games filter is already on from the first time, and pressing it
  // again would put the row back out of reach.
  await page.getByRole('button', { name: /^(Back|Zurück)$/ }).click();
  await page.getByRole('button', { name: /^(Games|Spiele)$/ }).click();
  await page.getByText(GAME.homeTeam).first().click();
  await page.getByRole('button', { name: /Start observation|Beobachtung starten/ }).click();
  await expect(page.getByRole('heading', { name: /Tips & Tricks|Tipps & Tricks/ })).toBeVisible();

  // The unsent 2. SR comes back as its draft — the half last written, with its
  // own ink. Waited for: the form first opens blank on the coachee's half and
  // the draft lands over it a moment later, so a check made in between was a
  // check of the blank form, passing or failing with the machine's load
  // (2026-10-18).
  await expect(targetButton(page, /^2SR/)).toHaveAttribute('aria-pressed', 'true');
  await expect(refereeSig(page)).toBeVisible();

  // The other referee: nothing of the 2. SR's may be here. Their ink above all:
  // it would satisfy the mandatory-signature gate and go out under this name.
  await targetButton(page, /^1SR/).click();
  await expect(targetButton(page, /^1SR/)).toHaveAttribute('aria-pressed', 'true');
  await expect(refereeSig(page)).toHaveCount(0);
  // The coach, though, signed the visit and does not sign twice.
  await expect(rcSig(page)).toBeVisible();
});

test.slow();
test('a send files the referee on screen, and only that one', async ({ page }) => {
  await open2SrGame(page);

  const posted: Record<string, unknown>[] = [];
  await page.route('**/api/feedback/submit', async (route) => {
    posted.push(route.request().postDataJSON());
    await route.fulfill({ status: 201, json: { id: 'fb-1sr', emailSent: true } });
  });
  await page.route(/\/api\/drafts\/parked\//, (r) => r.fulfill({
    json: r.request().method() === 'DELETE' ? { removed: 1 } : { parked: 1 },
  }));

  await fillWholeForm(page);
  await page.getByRole('button', { name: /Confirm and send|Bestätigen und senden/ }).click();
  await confirmSend(page).click();

  // Exactly one report went, and it is the one on screen.
  await expect.poll(() => posted.length, { timeout: 15000 }).toBe(1);
  expect(posted[0].role).toBe('1. SR');
});

test('a goal that says nothing is not a goal', async ({ page }) => {
  await open2SrGame(page);
  await fillWholeForm(page);
  // A dash is what gets typed to get past a required field; the goal is handed
  // to the next coach and has to say something.
  await page.getByRole('heading', { name: /Referee Goal|SR-Ziel/ }).locator('xpath=..').locator('input').fill('-');
  await page.getByRole('button', { name: /Confirm and send|Bestätigen und senden/ }).click();
  // Whose form, and only what is missing from it: on a two-referee game "the
  // bottom fields" left the coach to guess which of two forms was meant.
  await expect(page.getByText(/^1\. SR( \(.+\))?: (Bitte im unteren Bereich noch ausfüllen|Please fill in at the bottom): (SR-Ziel|Referee Goal)\.$/)).toBeVisible();
  await expect(page.getByRole('heading', { name: /Send the feedback by email|Feedback per E-Mail senden/ })).toHaveCount(0);
  // And it is marked where it is: the goal alone wears red, with the caret in it.
  const goalInput = page.getByRole('heading', { name: /Referee Goal|SR-Ziel/ }).locator('xpath=..').locator('input');
  await expect(page.locator('[data-missing="true"]')).toHaveCount(1);
  await expect(page.locator('[data-missing="true"]').locator('input')).toHaveCount(1);
  await expect(goalInput).toBeFocused();

  // Say something and it goes.
  await page.getByRole('heading', { name: /Referee Goal|SR-Ziel/ }).locator('xpath=..').locator('input').fill('N3 halten');
  await expect(page.locator('[data-missing="true"]')).toHaveCount(0);
  await page.getByRole('button', { name: /Confirm and send|Bestätigen und senden/ }).click();
  await expect(page.getByRole('heading', { name: /Send the feedback by email|Feedback per E-Mail senden/ })).toBeVisible();
});

test.slow();
test('filing one referee\'s report leaves the other referee\'s form open', async ({ page }) => {
  await open2SrGame(page);
  await page.route('**/api/feedback/submit', (r) => r.fulfill({ status: 201, json: { id: 'fb-1sr', emailSent: true } }));
  await page.route(/\/api\/drafts\/parked\//, (r) => r.fulfill({
    json: r.request().method() === 'DELETE' ? { removed: 1 } : { parked: 1 },
  }));

  await fillWholeForm(page);
  await page.getByRole('button', { name: /Confirm and send|Bestätigen und senden/ }).click();
  await confirmSend(page).click();
  // The sent report is what is on screen now.
  await openFileMenu(page);
  await expect(page.getByTestId('sent-pdf')).toBeVisible();
  await page.keyboard.press('Escape');

  // The other referee is a report nobody has written yet: not submitted, not
  // locked, and its pads take ink.
  await targetButton(page, /^2SR/).click();
  await expect(targetButton(page, /^2SR/)).toHaveAttribute('aria-pressed', 'true');
  await openFileMenu(page);
  await expect(page.getByTestId('sent-pdf')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: /Confirm and send|Bestätigen und senden/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^(Sign|Unterschreiben)$/ }).first()).toBeEnabled();
});

// ---------------------------------------------------------------------------
// Who is a coachee is decided by the season's imported list and by the admin
// console — never by a report happening to name somebody. Pinned from the
// server's source: the route needs PocketBase, and there is none here.
// ---------------------------------------------------------------------------

test.describe('A report never makes anybody a coachee (source)', () => {
  const start = SERVER.indexOf("app.post('/api/feedback/submit'");
  const submit = SERVER.slice(start, SERVER.indexOf('\n});\n', start));

  test('a real fixture resolves the referee in THIS season only', () => {
    expect(submit).toContain('{ strictSeason: !onManualGame }');
    // A Testspiel is the documented exception: it is on every season's list.
    expect(submit).toContain('const onManualGame = manualGameIds.has(String(game.id));');
  });

  test('and a referee who is not on it is filed against no coachee at all', () => {
    // The register fallback — the branch a not-found lookup lands in — writes
    // an empty relation, so nothing is counted on anybody.
    expect(submit).toContain("coachee: coachee ? coachee.id : ''");
  });

  test('the lookup itself has both doors closed under strictSeason', () => {
    const fn = SERVER.slice(SERVER.indexOf('async function findCoacheeRecord'), SERVER.indexOf('\n}\n', SERVER.indexOf('async function findCoacheeRecord')));
    expect(fn).toContain('opts.strictSeason ? coachees.find(season, query) : coachees.findOrNewest(season, query)');
    // The by-name fallback under it is the second door onto another season.
    expect(fn).toContain("opts.strictSeason && season != null");
  });
});
