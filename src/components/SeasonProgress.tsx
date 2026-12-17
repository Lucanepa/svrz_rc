// The season in numbers (asked 2026-09-30): one view, drawn in two places —
// every coach's Saison tab and the head of the chair's Planung board — from
// one server computation (server/planning.ts → seasonProgress), so the two can
// never disagree. Aggregates only: nobody is named here.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { getSeasonProgress, type SeasonProgress } from '../lib/pocketbase';
import { monthLabel } from '../lib/statsLabels';
import { groupLabel } from '../lib/coacheeGroup';
import { dayLabel } from '../lib/appTime';
import { BarList, ColumnChart, StatTile, fmtInt, SERIES } from './StatsCharts';
import { SkeletonRows } from './Skeleton';

type Kind = 'done' | 'observed' | 'planned';
const KINDS: Kind[] = ['done', 'observed', 'planned'];
// The chart stacks Filed, Observed, Planned in this order: SERIES[0..2].
const KIND_COLOR: Record<Kind, string> = { done: SERIES[0], observed: SERIES[1], planned: SERIES[2] };
type Pick = { kind: Kind; month: string | null };

type Lang = 'DE' | 'EN';

const STR = {
  DE: {
    visits: 'Abgegeben', of: (goal: number) => `von ${fmtInt(goal)} (Pensum aller RCs)`,
    planned: 'Geplant',
    covered: 'Coachees beobachtet', coveredSub: (n: number) => `von ${fmtInt(n)} aktiven`,
    waiting: 'Noch ohne Besuch', waitingSub: (n: number) => (n ? `${fmtInt(n)} mit weiterem Besuch gewünscht` : 'und nicht gebucht'),
    left: 'Tage bis Saisonende', leftSub: (d: string) => (d ? `letztes Spiel ${d}` : ''),
    byMonth: 'Pro Monat', done: 'Abgegeben', seen: 'Beobachtet', booked: 'Geplant',
    openList: (kind: string, n: number, where: string) => `${kind} · ${where}: ${n}`, wholeSeason: 'ganze Saison', close: 'Schliessen',
    seenSub: 'Bericht offen', bookedSub: 'steht an', none: 'Keine Einträge.',
    byGroup: 'Beobachtet pro Gruppe', noGroup: 'ohne Gruppe',
    fail: 'Die Saison konnte nicht geladen werden.',
  },
  EN: {
    visits: 'Filed', of: (goal: number) => `of ${fmtInt(goal)} (all coaches' targets)`,
    planned: 'Planned',
    covered: 'Coachees observed', coveredSub: (n: number) => `of ${fmtInt(n)} active`,
    waiting: 'No visit yet', waitingSub: (n: number) => (n ? `${fmtInt(n)} with a further visit wanted` : 'and not booked'),
    left: 'Days to season end', leftSub: (d: string) => (d ? `last game ${d}` : ''),
    byMonth: 'Per month', done: 'Filed', seen: 'Observed', booked: 'Planned',
    openList: (kind: string, n: number, where: string) => `${kind} · ${where}: ${n}`, wholeSeason: 'whole season', close: 'Close',
    seenSub: 'report open', bookedSub: 'still to come', none: 'No entries.',
    byGroup: 'Observed per group', noGroup: 'no group',
    fail: 'Could not load the season.',
  },
};

/** The figures themselves. `compact` is the Planung head: tiles only. */
export function SeasonProgressView({ progress, lang, compact }: { progress: SeasonProgress; lang: Lang; compact?: boolean }) {
  const L = STR[lang];
  const p = progress;
  const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)} %` : '–');
  const [pick, setPick] = useState<Pick | null>(null);
  // Kept while the panel closes, so it shrinks with its rows still in it.
  const shown = useRef<Pick | null>(null);
  if (pick) shown.current = pick;
  const toggle = (next: Pick) => setPick((cur) => (cur && cur.kind === next.kind && cur.month === next.month ? null : next));
  const kindName = (k: Kind) => (k === 'done' ? L.done : k === 'observed' ? L.seen : L.booked);
  const shownPick = shown.current;
  const rows = shownPick ? p.entries.filter((e) => e.kind === shownPick.kind && (shownPick.month === null || e.month === shownPick.month)) : [];
  const where = shownPick?.month ? `${monthLabel(shownPick.month, lang)} ${shownPick.month.slice(0, 4)}` : L.wholeSeason;
  const figure = (k: 'observed' | 'planned', n: number, sub: string) => {
    const body = (
      <>
        <span className="flex items-center gap-1 text-[11px] text-stone-500 leading-tight"><span className="inline-block h-2 w-2 rounded-full" style={{ background: KIND_COLOR[k] }} />{kindName(k)}</span>
        <span className="block text-2xl font-semibold text-stone-800 tabular-nums leading-tight mt-0.5">{fmtInt(n)}</span>
        <span className="block text-[11px] text-stone-500 leading-tight">{sub}</span>
      </>
    );
    return compact
      ? <div className="min-w-0">{body}</div>
      : <button type="button" onClick={() => toggle({ kind: k, month: null })} aria-expanded={pick?.kind === k && pick.month === null} className={`min-w-0 flex flex-col items-start justify-start text-left rounded-lg -m-1 p-1 transition-colors ${pick?.kind === k && pick.month === null ? 'bg-stone-100' : ''}`}>{body}</button>;
  };
  return (
    <div className="space-y-4" data-testid="season-progress">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <StatTile hero label={L.visits} value={fmtInt(p.visits.done)} sub={p.visits.goal > 0 ? `${L.of(p.visits.goal)} · ${pct(p.visits.done, p.visits.goal)}` : undefined} />
        <div className="rounded-xl border border-stone-200/70 bg-white px-3 py-2.5 min-w-0 grid grid-cols-2 gap-2" data-testid="season-open-tile">
          {figure('planned', p.visits.planned, L.bookedSub)}
          {figure('observed', p.visits.observed, L.seenSub)}
        </div>
        <StatTile label={L.covered} value={pct(p.coachees.observed, p.coachees.active)} sub={`${fmtInt(p.coachees.observed)} ${L.coveredSub(p.coachees.active)}`} />
        {compact
          ? <StatTile label={L.waiting} value={fmtInt(p.coachees.waiting)} sub={L.waitingSub(p.coachees.furtherWanted)} />
          : <StatTile label={L.left} value={p.daysLeft == null ? '–' : fmtInt(p.daysLeft)} sub={L.leftSub(p.lastGameDate ? dayLabel(p.lastGameDate, { year: true }) : '')} />}
      </div>
      {!compact && (
        <>
          {p.byMonth.length > 0 && (
            <section>
              <h3 className="text-sm font-semibold text-stone-800 mb-1">{L.byMonth}</h3>
              <ColumnChart
                series={[L.done, L.seen, L.booked]}
                slotWidth={40}
                height={160}
                onSelect={(key, series) => toggle({ kind: KINDS[series], month: key })}
                selected={pick?.month ? { key: pick.month, series: KINDS.indexOf(pick.kind) } : null}
                data={p.byMonth.map((m) => ({ key: m.month, label: monthLabel(m.month, lang), values: [m.done, m.observed, m.planned], hint: `${monthLabel(m.month, lang)} ${m.month.slice(0, 4)}` }))}
              />
              {/* grid-rows 0fr → 1fr: the panel grows to its own height, no measuring. */}
              <div className={`grid transition-[grid-template-rows,opacity] motion-reduce:transition-none ${pick ? 'duration-[220ms] grid-rows-[1fr] opacity-100' : 'duration-150 grid-rows-[0fr] opacity-0'}`} data-testid="season-list" aria-hidden={!pick}>
                <div className="overflow-hidden">
                  {shownPick && (
                    <div className="mt-2 rounded-xl border border-stone-200/70 bg-white p-3">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-semibold text-stone-800 tabular-nums flex items-center gap-1.5 pt-0.5">
                          <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: KIND_COLOR[shownPick.kind] }} />
                          {L.openList(kindName(shownPick.kind), rows.length, where)}
                        </h4>
                        <button type="button" onClick={() => setPick(null)} className="text-xs text-stone-500 h-9 px-3 -mt-2 -mr-2 rounded-lg hover:bg-stone-100 active:bg-stone-100" tabIndex={pick ? 0 : -1}>{L.close}</button>
                      </div>
                      {rows.length === 0 ? <p className="text-xs text-stone-400 mt-1">{L.none}</p> : (
                        <ul className="mt-1 divide-y divide-stone-100 max-h-[min(55vh,26rem)] overflow-y-auto overscroll-contain [mask-image:linear-gradient(to_bottom,black_calc(100%-20px),transparent)] pb-4" key={`${shownPick.kind}-${shownPick.month ?? 'all'}`}>
                          {rows.map((e, i) => (
                            <li key={`${e.date}-${e.coachee}-${i}`} className="anim-row-in py-2 flex items-baseline justify-between gap-3" style={{ animationDelay: `${Math.min(i, 8) * 30}ms` }}>
                              <span className="min-w-0">
                                <span className="block text-sm text-stone-800 truncate">{e.coachee || '–'}</span>
                                <span className="block text-[11px] text-stone-500 truncate">{e.label}</span>
                              </span>
                              <span className="text-xs text-stone-500 tabular-nums shrink-0">{dayLabel(e.date)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}
          {p.byGroup.length > 0 && (
            <section>
              <h3 className="text-sm font-semibold text-stone-800 mb-1">{L.byGroup}</h3>
              <BarList
                color={SERIES[0]}
                max={100}
                format={(n) => `${Math.round(n)} %`}
                rows={p.byGroup.map((g) => ({
                  key: g.group || '-',
                  label: g.group ? (groupLabel(g.group, lang) || g.group) : L.noGroup,
                  value: g.active > 0 ? (g.observed / g.active) * 100 : 0,
                  sub: `${fmtInt(g.observed)} / ${fmtInt(g.active)}`,
                }))}
              />
            </section>
          )}
        </>
      )}
    </div>
  );
}

/** The coach app's Saison tab: fetches on its own, one loading state until the
 *  first answer, the old figures kept while a later one is on its way. */
export default function SeasonTab({ lang, season, seasonSettled }: { lang: Lang; season: number; seasonSettled: boolean }) {
  const L = STR[lang];
  const [progress, setProgress] = useState<SeasonProgress | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const seq = useRef(0);
  const load = useCallback(async () => {
    const ticket = ++seq.current;
    setLoading(true); setErr('');
    try {
      const p = await getSeasonProgress(season);
      if (ticket === seq.current) setProgress(p);
    } catch { if (ticket === seq.current) setErr(L.fail); }
    finally { if (ticket === seq.current) setLoading(false); }
  }, [season, L]);
  // Asked for once the stored season is known — the local guess before it is
  // last season's in August — and again on every visit to the tab.
  useEffect(() => { if (seasonSettled) void load(); }, [seasonSettled, load]);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <h2 className="text-xl font-bold text-stone-900">{lang === 'DE' ? 'Saison' : 'Season'} {season}/{String(season + 1).slice(2)}</h2>
        {loading && progress && <Loader2 size={14} className="animate-spin text-stone-400" />}
      </div>
      {progress ? <SeasonProgressView progress={progress} lang={lang} />
        : err ? <p className="text-sm text-red-700">{err}</p>
        : <SkeletonRows rows={6} />}
    </div>
  );
}

