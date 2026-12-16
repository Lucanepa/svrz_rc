import { expect, type Page } from '@playwright/test';
import { DEFAULT_SURVEY_CONFIG } from '../../src/lib/survey';

/**
 * A signed-in app with a little data behind it.
 *
 * Everything in the app now sits behind a login, and most of it behind three or
 * four data endpoints. Tests that drive the real API were at the mercy of
 * whether one was running — which is how this suite ended up asserting against
 * a login screen. Stubbing at the network boundary is what makes these tests
 * deterministic, and it belongs in one place rather than in each spec.
 */

/**
 * The suite's "now". The fixtures carry fixed dates in the 2026/27 season (GAME
 * is 15.11.2026), and against the real clock they dropped into the past one by
 * one — promotion-focus on 11.10., and GAME would have taken most of the suite
 * with it on 16.11. Every page's `Date` starts here and RUNS on from it.
 *
 * Only `Date` moves. Timers, animation frames and performance.now stay the
 * browser's own: Playwright's clock.install fakes those too, and under a loaded
 * machine its timers fell behind real time — a logger grace timer missed its
 * test's 200 ms margin, a caret set in the next frame was read before it.
 *
 * A spec that needs another moment calls `page.clock.setFixedTime` AFTER
 * stubSignedInApp — that wins. A fixture built in Node that the page has to
 * agree with (a page "created an hour ago", a draft saved "just now") uses
 * `suiteNow()`, never `Date.now()`: the real date keeps moving, this one does not.
 * Inside the page (addInitScript, evaluate) `Date.now()` already is the suite's.
 */
export const SUITE_NOW = new Date('2026-10-13T11:00:00Z');
let pinnedAtReal = 0;
/** The page's clock as Node reads it: SUITE_NOW plus the real time since the
 *  current page was pinned (SUITE_NOW itself before any page is). */
export const suiteNow = (): number => SUITE_NOW.getTime() + (pinnedAtReal ? Date.now() - pinnedAtReal : 0);
const pinned = new WeakSet<Page>();
/** Shift this page's `Date` so it reads SUITE_NOW now, in every document it
 *  loads from here on. Once per page. */
export async function pinClock(page: Page): Promise<void> {
  if (pinned.has(page)) return;
  pinned.add(page);
  // Measured against the browser's own clock, not Node's, so the offset is
  // right even when the two disagree.
  const offset = SUITE_NOW.getTime() - await page.evaluate(() => Date.now());
  pinnedAtReal = Date.now();
  const shift = (off: number) => {
    // A spec's own page.clock owns time. Chromium runs that script after this
    // one, so it wraps the shift and wins anyway; WebKit runs it first after
    // a navigation, and wrapping IT moved a setFixedTime moment by the offset.
    if ((globalThis as { __pwClock?: unknown }).__pwClock) return;
    const RealDate = Date;
    const now = () => RealDate.now() + off;
    (globalThis as { Date: DateConstructor }).Date = new Proxy(RealDate, {
      construct: (t, args, nt) => Reflect.construct(t, args.length ? args : [now()], nt),
      apply: () => new RealDate(now()).toString(),
      get: (t, p, r) => (p === 'now' ? now : Reflect.get(t, p, r)),
    });
  };
  await page.addInitScript(shift, offset);
  if (page.url() !== 'about:blank') await page.evaluate(shift, offset);
}

export const RC = { id: 'rc1', name: 'Anna Muster' };

/** How COACHEE reads in the two coachee lists, which show "Nachname, Vorname".
 *  Everywhere a name is addressed rather than looked up it stays `full_name`. */
export const COACHEE_LISTED = 'One, Ref';

export const COACHEE = {
  id: 'c1',
  full_name: 'Ref One',
  email: 'ref.one@example.ch',
  referee_level: 'N3',
  stage: '2',
  /** Linked to the register, like most of the real roster: the SV number is
   *  what the server matches a game's slot on first, and what the coachee's
   *  URL carries (`/games/90003`; the record-id form stays a valid address
   *  for every link sent before — deep-links.spec.ts pins both). */
  referee_id: '90003',
  observation_status: { needsObservation: true, count: 0 },
};

/** A coachee the register import could not link — no SV number, so every
 *  match on them is by name, and their URL stays the record id
 *  (`/games/c2`, legacy-links.spec.ts). */
export const COACHEE_UNLINKED = {
  ...COACHEE,
  id: 'c2',
  full_name: 'Ref Two',
  email: 'ref.two@example.ch',
  referee_id: '',
};

/** Held by the signed-in coach: only its holder may observe it.
 *
 *  Carries the ids the API sends beside the names — the slot's SV number,
 *  the coachee row the server resolved for it, the holder's roster id — so
 *  a spec that clones it with OTHER referees must set `firstCoacheeId` /
 *  `secondCoacheeId` to match (or to '' for a stranger): the client reads
 *  those, never the names, and a clone that renames the referee but keeps
 *  `firstCoacheeId: 'c1'` describes a game the server would never send. */
export const GAME = {
  id: 'g1',
  /** The VolleyManager match number — what the form's URL carries
   *  (`/form/2345678/1sr`; the record-id form `/form/g1/1sr` stays a valid
   *  address, path-routing.spec.ts pins both). A spec that clones GAME as
   *  ANOTHER game gives the clone its own number: two games under one
   *  number make the URL fall back to the record id. */
  matchNo: '2345678',
  league: '3L',
  date: '2026-11-15T19:30:00Z',
  location: 'Sporthalle Utogrund',
  homeTeam: 'VBC Züri Unterland',
  awayTeam: 'Volley Näfels II',
  firstReferee: COACHEE.full_name,
  secondReferee: '',
  firstRefereeId: COACHEE.referee_id,
  secondRefereeId: '',
  firstCoacheeId: COACHEE.id,
  secondCoacheeId: '',
  assignedRc: RC.name,
  assignedRcId: RC.id,
  feedbackClosedRoles: [] as string[],
  // Deliberately unscored. A game that carries a result renders its score box
  // read-only (correctable only via "unlock"), so putting one here silently
  // moved every form test onto that path — four of them then sat waiting to
  // type into a locked field. Specs that need a score bring their own; see
  // e2e/match-result.spec.ts.
  game_result: '',
};

/** A game the console made by hand, held by the signed-in coach. Its number
 *  is the generated `TEST-<yyyymmdd>-<4 base36>` shape (a typed one would do
 *  too). A manual game keeps its RECORD id in the form URL whatever its
 *  number reads (`/form/g-manual/1sr`, manual-game-visible.spec.ts): a typed
 *  number is the one that can collide with a real fixture's. */
export const GAME_MANUAL = {
  ...GAME,
  id: 'g-manual',
  matchNo: 'TEST-20260916-a1b2',
  homeTeam: 'VBC Test Heim',
  awayTeam: 'VBC Test Gast',
  isManual: true,
};

/** GAME as an API older than the ids answers it — or as the PWA cached it
 *  before they existed: no SV numbers, no resolved coachee, no holder id. The
 *  client must then fall back to the names, which is what these keys being
 *  ABSENT (not '') asks for; JSON drops an `undefined` value. */
export const GAME_NOSV = {
  ...GAME,
  firstRefereeId: undefined,
  secondRefereeId: undefined,
  firstCoacheeId: undefined,
  secondCoacheeId: undefined,
  assignedRcId: undefined,
};

/** The marks — what a game IS — as the API sends them on every list, each on
 *  a clone of GAME with its own number so two of them can share a stub.
 *
 *  GAME_RC: the signed-in coach whistles the other slot next to the coachee
 *  (4.4.10). The coach's slot resolves to nobody — a coach is not a coachee —
 *  so its ids are ''. Unassigned: an RC-Spiel is not a game to take. */
export const GAME_RC = {
  ...GAME,
  id: 'g-rc',
  matchNo: '2345680',
  homeTeam: 'VBC Voléro Zürich',
  awayTeam: 'Volley Amriswil',
  secondReferee: RC.name,
  secondRefereeId: '',
  secondCoacheeId: '',
  assignedRc: '',
  assignedRcId: '',
  isRcGame: true,
};

/** An LD game, held by the signed-in coach. */
export const GAME_LD = {
  ...GAME,
  id: 'g-ld',
  matchNo: '2345681',
  homeTeam: 'VBC Limmattal',
  awayTeam: 'Volley Uster',
  isLdGame: true,
};

/** A game VolleyManager marked as an RD-Spiel: the server forces the star,
 *  and the tooltip on it says where the star came from. */
export const GAME_VM = {
  ...GAME,
  id: 'g-vm',
  matchNo: '2345682',
  homeTeam: 'VBC Kanti Baden',
  awayTeam: 'Volley Smash 05',
  isRdGame: true,
  vmFlagged: true,
  starred: true,
};

/** Twelve minutes ago — a fresh Börse poll. */
export const BOERSE_AS_OF = new Date(suiteNow() - 12 * 60_000).toISOString();

/** The coachee's own slot (the 1. SR on GAME) is in the SR-Börse: the red
 *  verdict, and the one Infoschreiben 4.1 asks a coach to check for. */
export const BOERSE_RED = { level: 'red', reason: 'only-coachee-offered', markedSlots: ['1'], asOf: BOERSE_AS_OF };

/** Nothing offered — the verdict a current API sends on an untouched game.
 *  Distinct from the field being ABSENT, which means an older API. */
export const BOERSE_NONE = { level: 'none', reason: 'no-open-offers', markedSlots: [] as string[], asOf: BOERSE_AS_OF };

/** A row of GET /api/rc-overview/:rc/coachees (plannedGames / outstandingGames)
 *  built from a games-list fixture, so a spec can put the SAME game on Home
 *  and on the Games tab and pin that both draw the same chips. The crew is
 *  the two slots with the ids the fixture carries; the marks and the verdict
 *  ride along as the server sends them. `over` wins over everything. */
export function summaryGame(game: typeof GAME & Partial<Record<string, unknown>>, over: Record<string, unknown> = {}) {
  const g = game as Record<string, unknown>;
  const crew = ([
    { name: game.firstReferee, role: '1. SR', svNumber: game.firstRefereeId, coacheeId: game.firstCoacheeId },
    { name: game.secondReferee, role: '2. SR', svNumber: game.secondRefereeId, coacheeId: game.secondCoacheeId },
  ]).filter((r) => r.name).map((r) => ({ ...r, coachee: !!r.coacheeId }));
  const mine = crew.find((r) => r.coachee);
  return {
    gameId: game.id,
    gameDate: game.date,
    league: game.league,
    matchNo: game.matchNo,
    location: game.location,
    mapsUrl: g.maps_url ?? '',
    teams: `${game.homeTeam} vs ${game.awayTeam}`,
    refereeName: mine?.name ?? crew.map((r) => r.name).join(' / '),
    refereeRole: mine?.role,
    crew,
    coacheeId: mine?.coacheeId ?? '',
    noCoachee: !mine,
    result: game.game_result,
    firstRefereeId: game.firstRefereeId,
    secondRefereeId: game.secondRefereeId,
    assignedRc: game.assignedRc,
    assignedRcId: game.assignedRcId,
    feedbackClosedRoles: game.feedbackClosedRoles,
    starred: g.starred, vmFlagged: g.vmFlagged, isRdGame: g.isRdGame,
    isRcGame: g.isRcGame, isLdGame: g.isLdGame, isManual: g.isManual,
    boerse: g.boerse,
    ...over,
  };
}

/** A row of GET /api/coachees/:id/games: the games-list row plus which
 *  slots the coachee stands on. */
export function coacheeGame(game: typeof GAME & Partial<Record<string, unknown>>, roles: string[] = ['1. SR']) {
  return { ...game, assignedRoles: roles };
}

/** A row of GET /api/rc-games — Home's SR-Spiele: the signed-in coach on
 *  one whistle, COACHEE on the other, already played and still owing its
 *  Rückmeldung. The marks ride along the way the API sends them. */
export const MY_RC_GAME = {
  gameId: 'g-sr',
  matchNo: '2400777',
  league: '3L',
  gameDate: '2026-10-11T18:00:00Z',
  location: 'Sporthalle Buchlern',
  mapsUrl: '',
  teams: 'VBC Uni Bern vs Volley Top Luzern',
  result: '3:1',
  rcRole: '2. SR',
  coacheeName: COACHEE.full_name,
  coacheeId: COACHEE.id,
  coacheeRole: '1. SR',
  note: null,
  isRcGame: true, isLdGame: false, isRdGame: false, isRsvGame: false, isManual: false, starred: false, vmFlagged: false,
  firstRefereeId: COACHEE.referee_id, secondRefereeId: '', assignedRc: '', assignedRcId: '',
};

const EMAIL_TEMPLATE = { subject: 's', heading: 'h', intro: 'i', outro: 'o' };

export type StubOptions = {
  /** Leave the Coachees tab's "Hide planned" at its real default (on). */
  keepHidePlannedDefault?: boolean;
  /** Leave the documents card's sections folded, as a new device sees them. */
  keepDocsDefault?: boolean;
  /** Name on the session; defaults to the coach who holds GAME. */
  signedInAs?: string;
  /** Give the session admin rights (opens the admin console). */
  admin?: boolean;
  /** Let this session read the president-only surfaces. */
  surveyReader?: boolean;
  /** Draw the /admin shortcut in the toolbar. Cosmetic — grants nothing. */
  adminShortcut?: boolean;
};

/**
 * Route every API call the app makes on start-up. Register further routes after
 * calling this to override a specific one — in Playwright the last matching
 * handler wins.
 */
/** Whatever host the probe is pointed at (playwright.config.ts sets a closed
 *  local port; a reused dev server may still name the live edge). */
export const EDGE_PROBE_ROUTE = '**/edge-probe.txt*';
/** The logger's API probe (VITE_API_PROBE_URL, a closed local port in
 *  playwright.config.ts). The `**\/api/**` catch-all below would answer it, so
 *  it is routed to fail: a request that fails twice stays an outage unless a
 *  spec lets the API host answer. */
export const API_PROBE_ROUTE = 'http://127.0.0.1:9/api/health*';

export async function stubSignedInApp(page: Page, opts: StubOptions = {}): Promise<void> {
  await pinClock(page);
  const name = opts.signedInAs ?? RC.name;
  // The Coachees tab hides coachees with a booked observation by default; the
  // specs were written against the full list, so they start with it off (only
  // when nothing is stored yet, so a toggle a spec makes survives a reload).
  // coachee-hide-planned.spec.ts is the one that pins the default.
  if (!opts.keepHidePlannedDefault) {
    await page.addInitScript(() => { try { if (localStorage.getItem('svrz_hide_planned') === null) localStorage.setItem('svrz_hide_planned', '0'); } catch { /* ignore */ } });
  }
  // "Nützliche Infos & Dokumente" folds every section by default; the specs
  // that open a document from Home were written against the open list, so they
  // start with all sections open. docs-search.spec.ts pins the default.
  if (!opts.keepDocsDefault) {
    await page.addInitScript(() => { try { if (localStorage.getItem('svrz_docs_open') === null) localStorage.setItem('svrz_docs_open', JSON.stringify(['coaching', 'rules', 'regulations', 'season', 'contacts'])); } catch { /* ignore */ } });
  }
  // Catch-all first, so an endpoint nobody named still answers something valid.
  await page.route('**/api/**', (r) => r.fulfill({ json: [] }));
  // The logger's edge probe (EDGE_PROBE_URL): the edge answers, so a request
  // that fails on a visible, online page is still the API's outage — an error,
  // as every spec written before the probe expects. A spec that wants the
  // device's own network to be down routes it again to fail.
  await page.route(EDGE_PROBE_ROUTE, (r) => r.fulfill({ status: 200, contentType: 'text/plain', body: 'ok\n' }));
  await page.route(API_PROBE_ROUTE, (r) => r.abort());
  // The live stream, answered as a stream. Left to the catch-all it came back as
  // JSON, and EventSource logged a MIME-type error into every test's console —
  // noise that one spec asserts the absence of, for good reason.
  await page.route('**/api/events', (r) => r.fulfill({
    status: 200,
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache' },
    body: 'retry: 60000\n\n',
  }));
  await page.route('**/api/auth/me', (r) => r.fulfill({
    json: {
      rc: { id: RC.id, name },
      admin: opts.admin ? { email: 'admin@example.ch' } : null,
      surveyReader: Boolean(opts.surveyReader),
      adminShortcut: Boolean(opts.adminShortcut),
    },
  }));
  await page.route('**/api/admin/auth/status', (r) => r.fulfill({
    json: {
      authenticated: Boolean(opts.admin),
      email: opts.admin ? 'admin@example.ch' : '',
      // Which credential opened the console decides which half of it renders.
      role: opts.admin ? (opts.surveyReader ? 'president' : 'admin') : null,
    },
  }));
  await page.route('**/api/settings', (r) => r.fulfill({
    json: {
      default_season: 2026, test_mode: false, groups: [],
      // "All games" for this coachee, so the Niveau-target filter cannot hide
      // the fixture out from under a test.
      coachee_targets: { [COACHEE.id]: { mode: 'all' } },
      rc_mandates: {}, default_goal: 10,
    },
  }));
  await page.route('**/api/coachees*', (r) => r.fulfill({ json: [COACHEE] }));
  await page.route('**/api/eligible-games*', (r) => r.fulfill({ json: [GAME] }));
  await page.route('**/api/games/*/assign-rc', (r) => r.fulfill({ json: { ok: true } }));
  await page.route('**/api/admin/email-templates', (r) => r.fulfill({
    json: {
      feedback: EMAIL_TEMPLATE, reminder: EMAIL_TEMPLATE, survey: EMAIL_TEMPLATE,
      defaults: { feedback: EMAIL_TEMPLATE, reminder: EMAIL_TEMPLATE, survey: EMAIL_TEMPLATE },
      reminder_enabled: true,
      placeholders: { feedback: [], reminder: [], survey: [] },
    },
  }));
  // The questionnaire editor is an admin tab and mounts with the console.
  await page.route('**/api/admin/survey-config', (r) => r.fulfill({
    json: { config: DEFAULT_SURVEY_CONFIG, defaults: DEFAULT_SURVEY_CONFIG },
  }));
  // The phone hand-off (the QR) needs a signing session; the pad itself shows at once.
  await page.route('**/api/signature/start', (r) => r.fulfill({ json: { slug: 'sig-test' } }));
  await page.route('**/api/signature/sig-test', (r) => r.fulfill({
    json: { context: '', signer: '', signed: false, data: '' },
  }));
}

/** Games tab → reveal held games → expand the fixture → open its feedback form. */
/** Opens the Options sheet behind the bottom nav — language, admin, calendar,
 *  switch, log out and Load draft all live there. */
export async function openOptions(page: Page): Promise<void> {
  await page.getByRole('button', { name: /^(Options|Optionen)$/ }).click();
  await page.getByRole('dialog', { name: /^(Options|Optionen)$/ }).waitFor();
}

export async function openFeedbackForm(page: Page): Promise<void> {
  await page.getByRole('button', { name: /^(Games|Spiele)$/ }).click();
  // Games already held by a coach live behind this filter.
  await page.getByRole('button', { name: /^(Filters|Filter)$/ }).click();
  await page.getByRole('button', { name: /RC assigned|RC zugewiesen/ }).click();
  await page.getByText(GAME.homeTeam).first().click();
  await page.getByRole('button', { name: /Start observation|Beobachtung starten/ }).click();
  await expect(page.getByRole('heading', { name: /Tips & Tricks|Tipps & Tricks/ })).toBeVisible();
}

/**
 * The A–E control for one criterion of the open observation form.
 *
 * Both layouts are in the DOM at once — the desktop grid is `hidden sm:table`,
 * the phone's card list `sm:hidden` — so this asks which one is VISIBLE rather
 * than which one exists, the same test `fillFeedbackForm` in
 * e2e/feedback-email.spec.ts already makes. Criteria are addressed by POSITION
 * and not by their wording: the app picks its language off the browser's, so a
 * spec that named a criterion would pass under one Playwright project's locale
 * and silently match nothing under another. The two catalogues share their item
 * ids and their order, which is what makes the index stable.
 *
 * A selected control carries that rating's colour class (`RATING_COLORS` in
 * App.tsx) in both layouts, which is the only signal common to the two: the
 * phone's button reads "B" whether or not the B is the one chosen.
 */
export async function ratingControl(
  page: Page, criterionIndex: number, rating: 'A' | 'B' | 'C' | 'D' | 'E',
) {
  const column = ['A', 'B', 'C', 'D', 'E'].indexOf(rating);
  const cells = page.locator('td.rating-cell');
  if (await cells.count() > 0 && await cells.first().isVisible()) {
    return page.locator('tr', { has: page.locator('td.rating-cell') })
      .nth(criterionIndex).locator('td.rating-cell').nth(column);
  }
  return page.locator('div.sm\\:hidden.divide-y > div').nth(criterionIndex).locator('button').nth(column);
}

/** The open signature dialog (SignatureDialog.tsx). */
export const signatureDialog = (page: Page) => page.getByTestId('signature-dialog');

/**
 * Draw a stroke on the open signature pad and keep it. Scoped to the dialog
 * and anchored: any other canvas on the page, or a discard confirm that
 * mentions the signature, must not be what this finds.
 */
export async function signOpenPad(page: Page): Promise<void> {
  const dialog = signatureDialog(page);
  const pad = dialog.locator('canvas');
  await expect(pad).toBeVisible();
  const box = (await pad.boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 20, box.y + box.height / 3, { steps: 8 });
  await page.mouse.up();
  await dialog.getByRole('button', { name: /^(Save signature|Unterschrift speichern)$/ }).click();
}

/**
 * Everything the send path insists on — every criterion, the results strip, a
 * legal 3:0 and both signatures. The confirmation dialog only opens once the
 * form validates, so a spec cannot reach the send with an empty form.
 *
 * Every criterion gets a C. The desktop grid is five table cells per row in
 * A–E order; a phone gets the same choice as labelled buttons instead. Both
 * layouts are in the DOM at once — only one of them is on screen, so ask
 * whether the grid is visible rather than whether it exists. Work row by row
 * rather than striding a flat list of cells: a criterion marked N/A collapses
 * its five cells into one, which would shift every later row's C.
 */
export async function fillWholeForm(page: Page): Promise<void> {
  const cells = page.locator('td.rating-cell');
  if (await cells.count() > 0 && await cells.first().isVisible()) {
    const rows = page.locator('tr', { has: page.locator('td.rating-cell') });
    for (let r = 0; r < await rows.count(); r++) {
      const row = rows.nth(r).locator('td.rating-cell');
      // A–E in order, so C is the third — skip a row that has collapsed.
      if (await row.count() === 5) await row.nth(2).click();
    }
  } else {
    // The phone lays each criterion out as its own card of A–E buttons.
    const cs = page.locator('button', { hasText: /^C$/ });
    for (let i = 0; i < await cs.count(); i++) await cs.nth(i).click();
  }
  const group = (heading: RegExp) => page.getByRole('heading', { name: heading }).locator('xpath=..');
  await group(/Match Level|Spielniveau/).getByRole('button', { name: /^(Normal)$/ }).click();
  await group(/^(Motivation)$/).getByRole('button', { name: '✓' }).click();
  await group(/Outlook|Einstufung/).getByRole('button', { name: '✓' }).click();
  await group(/Further visit|Weiterer Besuch/).getByRole('button', { name: 'N', exact: true }).click();
  await group(/Referee Goal|SR-Ziel/).locator('input').fill('2L');
  // A 3:0 built from three legal sets — the match score is derived, not typed.
  for (const set of [1, 2, 3]) {
    await page.getByLabel(new RegExp(`(Set|Satz) ${set} (home|Heim)`)).fill('25');
    await page.getByLabel(new RegExp(`(Set|Satz) ${set} (away|Gast)`)).fill('20');
  }
  // Both parties sign; neither is optional. Over a remembered coach signature
  // the coach's button reads "Sign again".
  for (const index of [0, 1]) {
    await page.getByRole('button', { name: /^(Sign|Unterschreiben|Sign again|Neu unterschreiben)$/ }).nth(index).click();
    await signOpenPad(page);
  }
}

/** The form's ☰ PDF menu: Download PDF, Sent PDF, Save draft. Opens it (if
 *  shut) and returns it; the items keep their test ids. */
export async function openFileMenu(page: Page) {
  const toggle = page.getByRole('button', { name: /^(PDF & Entwurf|PDF & draft)$/ });
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
  return page.getByRole('menu');
}
