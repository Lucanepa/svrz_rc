import React, { useCallback, useState, useEffect, useRef, useMemo, useId, Suspense, lazy, type MutableRefObject } from 'react';
import { Maximize2, Minimize2, Download, ExternalLink, FileJson, Video, Loader2, ArrowLeftRight, RotateCcw, ClipboardCheck, MessageSquare, Target, Info, Languages, LogOut, ShieldAlert, ChevronDown, ChevronLeft, ChevronRight, ArrowLeft, List, CalendarDays, CalendarPlus, Copy, SlidersHorizontal, Home, Clock, Users, Eye, Send, Upload, X, CloudOff, Star, Pencil, PenLine, Lock, Mail, AlertTriangle, Check, CheckCircle2, Paperclip, Menu, CalendarCheck, Search } from 'lucide-react';
// About a megabyte of renderer, fetched the first time a coach opens a
// document and never for anyone who does not.
// Lazy chunks go through importFresh: after a deploy the old page's chunk
// URLs 404, and a reader that cannot load must reload the page or say so —
// not crash the app to the error screen (16.09.2026).
// The Saison tab carries the chart pieces of the statistics dashboard; loaded
// when the tab is opened, not with the app.
const SeasonTab = lazy(() => importFresh(() => import('./components/SeasonProgress')).catch((error: unknown) => ({
  default: () => <StaleBuildNotice inline message={error instanceof Error ? error.message : String(error)} />,
})));
const PdfReader = lazy(() => importFresh(() => import('./components/PdfReader')).catch((error: unknown) => ({
  // Rendered in the reader's place with the reader's props: a notice with the
  // way out, instead of a rejection the root boundary turns into a crash.
  default: (props: { onClose: () => void }) => <StaleBuildNotice message={error instanceof Error ? error.message : String(error)} onClose={props.onClose} />,
})));
import { USEFUL_DOCS, USEFUL_DOC_GROUPS, ATTACHABLE_DOCS, ATTACH_BUDGET_BYTES, attachedBytes, normalizeAttachedDocs, type UsefulDoc } from './lib/usefulDocs';
import { docLinkUrl, docSourceUrl, prefetchSmallDocs, storeAllDocs, storedState } from './lib/docCache';
import { INITIAL_DATA, FeedbackFormData, AssessmentSection, Results, SECTIONS_1SR_DE, SECTIONS_1SR_EN, SECTIONS_2SR_DE, SECTIONS_2SR_EN, LEGEND, SR_ZIEL_OPTIONS, OBSERVATION_GOAL, PAID_CAP, goalForMandate, RcMandateMap, EligibleGame, RcOverviewEntry, rcCoachSummary, rcCoachSummaryFeedback, rcCoachSummaryGame } from './types';
import {
  CalendarGameStatus,
  Coachee,
  CoacheeGame,
  FeedbackRecord,
  hasPocketBaseConfig,
  listCoacheeFeedbacks,
  getGameFeedback,
  shareFeedbackFile,
  loadPriorGoals,
  type PriorGoals,
  listCoacheeGames,
  listCoachees,
  loadCalendarGames,
  loadEligibleGames,
  sendGameReminder,
  getAdminAuthStatus,
  saveFeedbackToPocketBase,
  updateCoachee,
  listRefereeCoachPeople,
  assignRcToGame,
  RefereeCoachPerson,
  loadRcOverview,
  loadrcCoachSummary,
  getSettings,
  startSignature,
  getSignatureSession,
  submitSignatureSession,
  getSavedRcSignature,
  setSavedRcSignatureEnabled,
  type SavedRcSignature,
  getPresidentNote,
  savePresidentNote,
  getIcalSubscription,
  settlePendingLogout,
  parkDrafts,
  listParkedDrafts,
  unparkDrafts,
  loadMyRcGames,
  submitRcGameNote,
  apiUrl,
  type MyRcGame,
  type IcalSubscription,
} from './lib/pocketbase';
import SignatureDialog, { type SignatureRelay, type SignatureSaveStats } from './components/SignatureDialog';
import type { SigStroke } from './components/SignaturePad';
import { BoerseChip, BoerseNote, SyncFreshness, boerseRowClass, inBoerse } from './components/BoerseNote';
import {
  parsePath, routeToPath, isForeignPath,
  type AppRoute, type FeedbackSubView as RouteSubView,
} from './lib/routes';
import RcMeetingsHome from './components/RcMeetingsHome';
import SwitchRequestsHome, { SwitchRequestsTab } from './components/SwitchRequestsHome';
import PushOption from './components/PushOption';
import PasskeyOption from './components/PasskeyOption';
import { resyncPush, watchNotificationTaps } from './lib/push';
import { answerSwitch, clearSwitchRequests, isOpenRequest, pendingFor, refreshSwitchRequests, requestSwitch, useSwitchRequests, type SwitchRequestView } from './lib/switchRequests';
import InfoHint from './components/InfoHint';
import { inSeasonOrManual as inSeasonWindow, currentSeason, seasonLabel as seasonLabelOf } from './lib/season';
import { enqueueFeedback, flushOutbox, outboxCounts, discardOutboxItem, retryOutboxItem, listOutbox, foreignOutboxSummary, type OutboxItem, type OutboxPayload, type SendResult } from './lib/offlineQueue';
import {
  draftKey, putDrafts, listDrafts, getGameDrafts, setDraftStatus, deleteDraft, pruneDrafts, retireDraft,
  draftStoreAvailable, requestPersistentStorage, encodeDraftFile, decodeDraftFile,
  draftFileName, resumeHint, setResumeHint, clearResumeHint,
  draftIsStale, draftAgeDays, claimDraft, releaseDraft, subscribeDraftClaims,
  DRAFT_SCHEMA, DRAFT_MAX_BYTES, type DraftRecord, type DraftFilePart, type DraftClaimNotice,
} from './lib/formDraft';
import { planDraftSync, sameDraftContent, type DraftSyncPlan } from './lib/draftSync';
import { cn } from './lib/utils';
import { getStoredLang, setStoredLang } from './lib/prefs';
import { useScreenLang } from './lib/useScreenLang';
import { dayLabel, dayTimeLabel, shortDayLabel, clockLabel, dayKey, todayKey, shiftDayKey, zonedParts, instantOf } from './lib/appTime';
import { subscribeLive } from './lib/liveEvents';
import { IS_NATIVE } from './lib/native';
import { flushRcNotes, isNetworkFailure, queueRcNote, queuedRcNotes, type QueuedRcNote } from './lib/noteQueue';
import { richToPlain, richToDisplayHtml, sanitizeRich, appendToRich } from './lib/richText';
import { outcomeLabel, srGoalLabel } from './lib/statsLabels';
import { importFresh } from './lib/freshImport';
import StaleBuildNotice from './components/StaleBuildNotice';
import { NotebookPen, BarChart3, Signature, Sparkles } from 'lucide-react';
import NotebookSheet, { type InsertContext } from './components/NotebookSheet';
import { CameraOption, ClipAutoImport, cameraSupported } from './components/NotebookClips';
import { RichSurface, RichToolbar, RichView, appendBullet, appendCheck, markSelectedLines } from './components/RichText';
import * as notebookSync from './lib/notebookSync';
import type { PadSyncStatus } from './lib/notebookSync';
import { PAD_STRINGS, fill as padFill } from './lib/notepadStrings';
import type { NotebookPage, PadField } from './lib/notebook';
import { importBlock } from './lib/notebookImport';
import { parseResult, formatResult, validateResult, findSetError, tallyFromSets, isSetComplete, isMatchDecided, type SetScore } from './lib/matchResult';
import { normalizeCoacheeGroup, groupLabel, splitCoacheeGroups, isNewSrGroup, isPromotionGroup, newSrGroupOptions, COACHEE_GROUP_OPTIONS } from './lib/coacheeGroup';
import { bySurname, surnameFirstLabel, foldName as normName } from './lib/coacheeName';
import { tripCoachees } from './lib/doubleGame';
import { coacheeLookup, coacheeUrlToken, gameLabel, gameUrlToken, isMyGame, isMyRecord, resolveCoacheeToken, resolveGameToken, samePerson, svClaimOnSlot, type SlotRole } from './lib/identity';
import { keepGame, levelKey, levelDisplay, isTargetActive, resolveNiveauTable, visitRolesFor, type CoacheeTargetMap, type NiveauMatrix, type TargetRole } from './lib/niveauTargets';
import SvrzLogo from './SvrzLogo';
import LevelText from './components/LevelText';
import { GroupChip } from './components/CoacheeChips';
import { CrewChip, GameFlagChips, MatchResult, ObservedChip, roleObserved } from './components/GameMarks';
import { ChipLine, GameList, GameRow, LeagueLabel, MarkRow, MetaChip, SectionHead, TeamPair, type RowTone } from './components/GameRow';
import { Skeleton, SkeletonRows } from './components/Skeleton';
import AppSpinner from './components/AppSpinner';
import { useRcAuth } from './components/AuthGate';
import { isDemoMode, getSentMail, demoTips, type DemoEmail } from './lib/demo';
import { APP_VERSION, BUILD_INFO, VERSION_STAMP } from './lib/buildInfo';
import { confirmDialog, toast } from './components/ui';
import { takenAfterReminder } from './lib/reminder';
import { runOfflineCheck, type OfflineReport } from './lib/offlineReady';
import { warmFiledObservations } from './lib/offlineFirst';
import { useDocTextSearch, DOC_TEXT_MIN_QUERY, type DocTextSearch } from './lib/useDocTextSearch';
import type { DocTextResult } from './lib/docText';
import { clientLog } from './lib/logger';
import { isNoResponseMessage } from './lib/connection';
import { useTabScroll } from './lib/useTabScroll';

// Niveau string for the feedback form / PDF: raw and truthful — "N3 - 2", "N4",
// "ITA" — never a fabricated or TBD value (the red TBD is a UI-only concept).
// Empty when unknown so a stored or manually entered value is preserved.
function metaNiveau(c?: { referee_level?: string; stage?: string } | null): string {
  if (!c) return '';
  const lvl = (c.referee_level || '').trim();
  if (!lvl) return '';
  const st = (c.stage || '').trim();
  return /^\d+$/.test(st) ? `${lvl} - ${st}` : lvl;
}

// The referee register's level for whichever slot is being observed — the
// fallback for a referee who was never formally added as a coachee (the
// other referee on a game taken for someone else's coachee). '' when the
// register has nothing on file either.
function registerNiveau(game?: EligibleGame | null, role?: SlotRole): string {
  if (!game || !role) return '';
  const [level, stage] = role === '1. SR'
    ? [game.firstRefereeLevel, game.firstRefereeStage]
    : [game.secondRefereeLevel, game.secondRefereeStage];
  return metaNiveau({ referee_level: level, stage });
}

const RATINGS = ['A', 'B', 'C', 'D', 'E'];

// A/B are the two greens (exemplary → mostly exceeded), C is the neutral
// "fully achieved" standard, D/E warn and fail.
const RATING_COLORS: Record<string, string> = {
  'A': 'bg-green-400 text-white',
  'B': 'bg-green-700 text-white',
  'C': 'bg-blue-600 text-white',
  'D': 'bg-orange-500 text-white',
  'E': 'bg-red-600 text-white',
  'N/A': 'bg-stone-400 text-white',
};

// Picked option in the results row (match level, motivation, outlook, further
// visit) — the same blue as a "C", so the report reads as one scale.
const SELECTED_RESULT = 'bg-blue-600 text-white border-blue-600 font-bold';

/** Which of the results row's required fields are still empty. A dash is what
 *  a coach types to get past a required field; the goal is the one line the
 *  next coach reads first (it is handed over with the record), so it has to
 *  say something: at least one letter or digit. */
function bottomGaps(fd: FeedbackFormData) {
  const r = fd.results;
  return {
    spielniveau: !r.spielniveau,
    motivation: !r.motivation,
    einstufung: !r.einstufung,
    secondBesuch: !r.secondBesuch,
    srZiel: !/[\p{L}\p{N}]/u.test(String(r.srZiel || '')),
  };
}
/** The red a gap wears once a send has been refused over it. */
const GAP_RING = 'bg-red-50 ring-2 ring-inset ring-red-500';

const NA_ELIGIBLE_IDS = new Set(['1sr-lead-2', '2sr-lead-1']);

const UI_STRINGS = {
  DE: {
    title: "SR-Coaching Feedback",
    modeAdmin: "Admin",
    modeFeedback: "Feedback",
    languageToggleTitle: "Sprache wechseln",
    switchRole: "Wechseln zu",
    lists: "Listen",
    reset: "Zurücksetzen",
    pdf: "PDF / Drucken",
    json: "JSON Export",
    matchNo: "Spiel-Nr.",
    league: "Liga",
    date: "Datum",
    location: "Ort",
    teams: "Mannschaften",
    result: "Ergebnis",
    refLevel: "SR-Niveau",
    rc: "Referee Coach",
    group: "Gruppe",
    criteria: "Kriterien",
    matchLevel: "Spielniveau",
    motivation: "Motivation",
    rating: "Einstufung",
    secondVisit: "Weiterer Besuch",
    remarks: "Bemerkungen",
    refGoal: "SR-Ziel",
    easy: "Leicht",
    normal: "Normal",
    difficult: "Schwierig",
    select: "Wählen...",
    remarksPlaceholder: "Hier Feedback, Beobachtungen und Verbesserungsvorschläge eingeben...",
    highlights: "Highlights & Potenziale",
    improvements: "Bereiche / Potenzial zur Verbesserung",
    goalsNext: "Ziele für nächste Spiele",
    priorGoalsTitle: "Aus der letzten Beobachtung",
    priorGoalsMeta: (date: string, role: string, rc: string) => [date, role, rc ? `RC ${rc}` : ''].filter(Boolean).join(' · '),
    priorGoalsOlder: (n: number) => `${n} frühere Beobachtung${n === 1 ? '' : 'en'}`,
    priorGoalsNone: (n: number) => `${n} frühere Beobachtung${n === 1 ? '' : 'en'}, keine Ziele notiert.`,
    priorGoalsHint: "Was dem/der SR beim letzten Mal mitgegeben wurde: Darauf ist jetzt zu achten.",
    required: "Pflicht",
    goalPlaceholder: "Ziele werden basierend auf dem gewählten Niveau und den Bemerkungen festgelegt.",
    version: "Stand",
    versionDate: "12. März 2026",
    close: "Schliessen",
    copy: "Kopieren",
    copied: "In die Zwischenablage kopiert!",
    confirmReset: "Möchten Sie alle Daten löschen?",
    gamePool: "Spiele",
    coacheePool: "Coachees",
    loadCoachees: "Coachees laden",
    active: "Aktiv",
    inactive: "Inaktiv",
    noObservation: "Keine Beobachtung",
    plannedObservation: "Beobachtung geplant",
    uploadedObservation: "Beobachtung hochgeladen",
    furtherObservation: "Weitere Beobachtung nötig",
    openGames: "Spiele",
    openFeedback: "Feedbacks",
    coacheeGames: "Spiele für Coachee",
    calendar: "Kalender",
    feedbackHistory: "Feedback-Verlauf",
    sentPdf: "Gesendetes PDF",
    historyGoalsOnly: "Beobachtung einer Kollegin / eines Kollegen: Sichtbar sind nur die Ziele für nächste Spiele.",
    historyColleague: (rc: string) => `Bericht von ${rc || 'einem anderen RC'} (nur lesen)`,
    priorWholeHint: "Was beim letzten Besuch festgehalten und mit dem/der SR besprochen wurde. Das ganze Formular mit allen Kriterien öffnest du über den Feedback-Verlauf.",
    priorWants: "Will befördert werden",
    priorGoalsOnlyNote: "Nur die Ziele: das ganze Formular gibt es bei «Weiterer Besuch: Ja» oder bei Neu-SR / Beförderung aus dieser oder der letzten Saison.",
    priorCandidate: "Kandidat:in nächste Saison",
    historyNoGoals: "Keine Ziele notiert.",
    sentPdfFailed: "Das gesendete PDF konnte nicht geladen werden.",
    noFeedbacks: "Keine Feedbacks gefunden.",
    noCoacheeGames: "Keine Spiele für diesen Coachee gefunden.",
    closeMenu: "Schliessen",
    noCoachees: "Keine Coachees gefunden.",
    loadGames: "Spiele laden",
    noGames: "Keine passenden Spiele gefunden.",
    selectedGame: "Ausgewähltes Spiel",
    downloadPdf: "PDF herunterladen",
    fullscreen: "Vollbild",
    fullscreenExit: "Vollbild verlassen",
    downloadEmptyForm: "Leeres Formular herunterladen",
    emptyFormChoose: "Formular wählen",
    emptyForm1SR: "1. SR",
    emptyForm2SR: "2. SR",
    emptyFormBoth: "Beide",
    saveBackend: "Bestätigen und senden",
    saveOk: "Feedback wurde gespeichert.",
    saveOkEmail: "Feedback gespeichert und E-Mail gesendet.",
    saveOkNoEmail: "Feedback gespeichert, aber E-Mail fehlgeschlagen:",
    feedbackLocked: "Feedback eingereicht",
    reopenObservation: "Beobachtung erneut öffnen",
    reopenHint: "Beim Senden wird der eingereichte Bericht ersetzt, und die E-Mail geht erneut an den Schiedsrichter.",
    sendAgain: "Erneut senden",
    gameClosed: "Dieses Spiel wurde für diese Rolle bereits beobachtet",
    saveError: "Speichern fehlgeschlagen.",
    loading: "Lädt...",
    pbMissing: "VITE_POCKETBASE_URL fehlt. Bitte in .env setzen.",
    role1Short: "1SR",
    role2Short: "2SR",
    rolesLabel: "Rolle",
    rcShort: "RC",
    notes: "Notizen",
    notesPlaceholder: "Notizen zum Coachee...",
    saveNotes: "Notizen speichern",
    notesSaved: "Notizen gespeichert.",
    notesSaveError: "Notizen speichern fehlgeschlagen.",
    level: "Stufe",
    phone: "Telefon",
    emailLabel: "E-Mail",
    noNotes: "Keine Notizen vorhanden.",
    rcDone: "Erledigt",
    rcOutstanding: "Ausstehend",
    rcPlanned: "Geplant",
    rcNoData: "Keine RC-Daten gefunden.",
    rcBackToOverview: "Zurück zur Übersicht",
    rcDoneFeedbacks: "Erledigte Feedbacks",
    rcOutstandingGames: "Ausstehende Spiele",
    rcPlannedGames: "Geplante Spiele",
    rcNoFeedbacks: "Keine Feedbacks.",
    rcNoOutstanding: "Keine ausstehenden Spiele.",
    rcNoPlanned: "Keine geplanten Spiele.",
    manualUpload: "Manuelle Beobachtung hochladen",
    manualUploadTitle: "Manuelle Beobachtung",
    manualUploadFile: "Formular-Datei (PDF/Bild)",
    manualUploadSubmit: "Hochladen und senden",
    manualUploadSuccess: "Manuelle Beobachtung gespeichert und E-Mail gesendet.",
    manualUploadError: "Hochladen fehlgeschlagen.",
    manualUploadFileRequired: "Bitte Formular-Datei hochladen.",
    manualUploadFieldsMissing: "Bitte alle Pflichtfelder ausfüllen.",
    // Manual-upload form field labels (the dialog used to be hardcoded German).
    muRole: "Rolle", muMatchNo: "Spiel-Nr.", muLeague: "Liga", muDate: "Datum",
    muVenue: "Ort", muTeams: "Mannschaften",
    muResultSets: "Ergebnis (Sätze)", muResultPoints: "Ergebnis (Punkte)",
    muRefName: "SR-Name", muRefLevel: "SR-Niveau", muRc: "Referee Coach", muGroup: "Gruppe",
    muPlusMinus: "+/- Noten", muPlusMinusOn: "A+ bis E- verfügbar", muPlusMinusOff: "A bis E",
    muGameLevel: "Spielniveau", muEasy: "Leicht", muNormal: "Normal", muHard: "Schwierig",
    muMotivation: "Motivation", muOutlook: "Einstufung",
    muSecondVisit: "2. Besuch", muYes: "Ja", muNo: "Nein", muRefGoal: "SR-Ziel",
    muHighlights: "Positiv / Stärken", muImprovements: "Verbesserungspotenzial",
    muGoals: "Ziele / Nächste Schritte", muRemarks: "Bemerkungen",
    muChooseFile: "Datei wählen", muNoFile: "Keine Datei ausgewählt", muUploading: "Lädt…",
    // Entwürfe: eine angefangene Beobachtung, die auf diesem Gerät liegt.
    draftSaving: "Entwurf wird gespeichert…",
    draftSaved: "Entwurf gespeichert",
    draftSaveFailed: "Entwurf konnte nicht gespeichert werden. Bitte als Datei sichern.",
    draftSaveAsFile: "Als Datei sichern",
    draftExport: "Entwurf sichern",
    draftImport: "Entwurf laden",
    draftExportOk: "Entwurf als Datei gesichert.",
    draftImportOk: "Entwurf geladen.",
    draftRestored: "Entwurf wiederhergestellt.",
    draftUpdatedElsewhere: "Neuere Fassung von deinem anderen Gerät übernommen.",
    draftHeading: "Nicht abgeschlossene Beobachtung",
    draftHeadingPlural: "Nicht abgeschlossene Beobachtungen",
    draftUnsentHeading: "Nicht gesendete Beobachtung",
    draftUnsentHeadingPlural: "Nicht gesendete Beobachtungen",
    draftResume: "Weiterarbeiten",
    draftDiscard: "Verwerfen",
    draftDiscardTitle: "Entwurf verwerfen?",
    draftDiscardMsg: "Die gespeicherten Eingaben zu diesem Spiel werden gelöscht. Das lässt sich nicht rückgängig machen.",
    draftBadge: "Entwurf",
    draftUnsentBadge: "Nicht gesendet",
    draftQueued: "Wird gesendet, wartet in der Warteschlange.",
    draftFiled: "Bereits eingereicht.",
    draftRoleClosed: "Für diese Rolle wurde bereits ein Bericht eingereicht.",
    draftGameMissing: "Dieses Spiel steht gerade nicht in deiner Spielliste. Der Entwurf bleibt gespeichert. Sobald die Liste wieder geladen ist, kannst du weiterarbeiten.",
    draftNoStore: "Dieses Gerät kann keine Entwürfe speichern (privater Modus?). Bitte den Entwurf als Datei sichern, bevor du die Seite schliesst.",
    draftImportBadFile: "Das ist keine SVRZ-Entwurfsdatei.",
    draftImportTooNew: "Diese Datei stammt aus einer neueren Version der App. Bitte die App aktualisieren (Seite neu laden).",
    draftImportBroken: "Die Datei ist beschädigt und konnte nicht gelesen werden.",
    draftImportTooBig: "Die Datei ist zu gross (max. 4 MB).",
    draftImportEmpty: "Dieser Entwurf enthält nichts, was geladen werden könnte.",
    draftImportReplaceTitle: "Vorhandenen Entwurf ersetzen?",
    draftScoreChanged: "Das Spiel trägt inzwischen ein anderes Resultat.",
    draftUseGameScore: "Resultat des Spiels übernehmen",
    draftOtherTab: "Diese Beobachtung ist in einem anderen Tab geöffnet. Beide Tabs speichern in denselben Entwurf. Arbeite nur in einem weiter, sonst überschreibt der eine den anderen.",
    parkHint: "So geht die Beobachtung nicht verloren, wenn das Gerät kaputt geht oder verloren geht. Die Unterschriften werden mitgespeichert.",
    parkedAt: "Auf dem Server gesichert",
    sigShareLink: "Link senden",
    sigCopyLink: "Link kopieren",
    sigLinkCopied: "Link kopiert.",
    sigLinkHint: "Der Link öffnet sich auf dem Handy des Schiedsrichters. Unterschreibt er später, erscheint die Unterschrift, sobald dieses Formular auf diesem Gerät offen ist.",
    parkFailed: "Die Server-Sicherung hat nicht geklappt. Der Entwurf ist auf diesem Gerät gespeichert.",
    offlineChecking: "Offline-Check…",
    offlineReady: "Offline bereit",
    offlineCheckAgain: "Erneut prüfen",
    offlineReadyHint: "Alles, was diese Beobachtung ohne Netz braucht, ist auf diesem Gerät.",
    offlineMissingHint: "Ohne die markierten Punkte lässt sich die Beobachtung ohne Netz nicht fertigstellen oder senden.",
  },
  EN: {
    title: "Referee Coaching Feedback",
    modeAdmin: "Admin",
    modeFeedback: "Feedback",
    languageToggleTitle: "Switch language",
    switchRole: "Switch to",
    lists: "Lists",
    reset: "Reset",
    pdf: "PDF / Print",
    json: "JSON Export",
    matchNo: "Match No.",
    league: "League",
    date: "Date",
    location: "Location",
    teams: "Teams",
    result: "Result",
    refLevel: "Referee Level",
    rc: "Referee Coach",
    group: "Group",
    criteria: "Criteria",
    matchLevel: "Match Level",
    motivation: "Motivation",
    rating: "Outlook",
    secondVisit: "Further visit",
    remarks: "Remarks",
    refGoal: "Referee Goal",
    easy: "Easy",
    normal: "Normal",
    difficult: "Difficult",
    select: "Select...",
    remarksPlaceholder: "Enter feedback, observations and suggestions for improvement here...",
    highlights: "Highlights & potential",
    improvements: "Areas / potential for improvement",
    goalsNext: "Goals for next games",
    priorGoalsTitle: "From the last observation",
    priorGoalsMeta: (date: string, role: string, rc: string) => [date, role, rc ? `RC ${rc}` : ''].filter(Boolean).join(' · '),
    priorGoalsOlder: (n: number) => `${n} earlier observation${n === 1 ? '' : 's'}`,
    priorGoalsNone: (n: number) => `${n} earlier observation${n === 1 ? '' : 's'}, no goals noted.`,
    priorGoalsHint: "What the referee was given to work on last time: watch for it now.",
    required: "required",
    goalPlaceholder: "Goals are set based on the selected level and remarks.",
    version: "Version",
    versionDate: "12 March 2026",
    close: "Close",
    copy: "Copy",
    copied: "Copied to clipboard!",
    confirmReset: "Do you want to clear all data?",
    gamePool: "Games",
    coacheePool: "Coachees",
    loadCoachees: "Load Coachees",
    active: "Active",
    inactive: "Inactive",
    noObservation: "No Observation",
    plannedObservation: "Observation Planned",
    uploadedObservation: "Observation Uploaded",
    furtherObservation: "Further Observation Needed",
    openGames: "Games",
    openFeedback: "Feedback",
    coacheeGames: "Coachee Games",
    calendar: "Calendar",
    feedbackHistory: "Feedback History",
    sentPdf: "Sent PDF",
    historyGoalsOnly: "A colleague's observation: only the goals for next games are shown.",
    historyColleague: (rc: string) => `Report by ${rc || 'another RC'} (read only)`,
    priorWholeHint: "What was recorded at the last visit and discussed with the referee. The whole form with every criterion opens from the Feedback history.",
    priorWants: "Wants promotion",
    priorGoalsOnlyNote: "Goals only: the whole form is shown after \"Further visit: yes\", or for new referees / promotion from this season or the last.",
    priorCandidate: "Candidate next season",
    historyNoGoals: "No goals noted.",
    sentPdfFailed: "The sent PDF could not be loaded.",
    noFeedbacks: "No feedbacks found.",
    noCoacheeGames: "No games found for this coachee.",
    closeMenu: "Close",
    noCoachees: "No coachees found.",
    loadGames: "Load Games",
    noGames: "No matching games found.",
    selectedGame: "Selected Game",
    downloadPdf: "Download PDF",
    fullscreen: "Fullscreen",
    fullscreenExit: "Exit fullscreen",
    downloadEmptyForm: "Download empty form",
    emptyFormChoose: "Choose form",
    emptyForm1SR: "1st Ref",
    emptyForm2SR: "2nd Ref",
    emptyFormBoth: "Both",
    saveBackend: "Confirm and send",
    saveOk: "Feedback saved successfully.",
    saveOkEmail: "Feedback saved and email sent.",
    saveOkNoEmail: "Feedback saved, but email failed:",
    feedbackLocked: "Feedback submitted",
    reopenObservation: "Reopen observation",
    reopenHint: "Sending replaces the filed report, and the email goes to the referee again.",
    sendAgain: "Send again",
    gameClosed: "This game has already been observed for this role",
    saveError: "Saving failed.",
    loading: "Loading...",
    pbMissing: "VITE_POCKETBASE_URL is missing. Please set it in .env.",
    role1Short: "1SR",
    role2Short: "2SR",
    rolesLabel: "Role",
    rcShort: "RC",
    notes: "Notes",
    notesPlaceholder: "Notes about the coachee...",
    saveNotes: "Save Notes",
    notesSaved: "Notes saved.",
    notesSaveError: "Failed to save notes.",
    level: "Level",
    phone: "Phone",
    emailLabel: "Email",
    noNotes: "No notes yet.",
    rcDone: "Done",
    rcOutstanding: "Outstanding",
    rcPlanned: "Planned",
    rcNoData: "No RC data found.",
    rcBackToOverview: "Back to overview",
    rcDoneFeedbacks: "Done Feedbacks",
    rcOutstandingGames: "Outstanding Games",
    rcPlannedGames: "Planned Games",
    rcNoFeedbacks: "No feedbacks.",
    rcNoOutstanding: "No outstanding games.",
    rcNoPlanned: "No planned games.",
    manualUpload: "Upload manual observation",
    manualUploadTitle: "Manual Observation",
    manualUploadFile: "Form file (PDF/Image)",
    manualUploadSubmit: "Upload and send",
    manualUploadSuccess: "Manual observation saved and email sent.",
    manualUploadError: "Upload failed.",
    manualUploadFileRequired: "Please upload a form file.",
    manualUploadFieldsMissing: "Please fill in all required fields.",
    muRole: "Role", muMatchNo: "Match no.", muLeague: "League", muDate: "Date",
    muVenue: "Venue", muTeams: "Teams",
    muResultSets: "Result (sets)", muResultPoints: "Result (points)",
    muRefName: "Referee name", muRefLevel: "Referee level", muRc: "Referee coach", muGroup: "Group",
    muPlusMinus: "+/- grades", muPlusMinusOn: "A+ to E- available", muPlusMinusOff: "A to E",
    muGameLevel: "Match level", muEasy: "Easy", muNormal: "Normal", muHard: "Difficult",
    muMotivation: "Motivation", muOutlook: "Outlook",
    muSecondVisit: "2nd visit", muYes: "Yes", muNo: "No", muRefGoal: "Referee goal",
    muHighlights: "Strengths", muImprovements: "Room for improvement",
    muGoals: "Goals / next steps", muRemarks: "Remarks",
    muChooseFile: "Choose file", muNoFile: "No file selected", muUploading: "Uploading…",
    // Drafts: an observation started but not yet filed, held on this device.
    draftSaving: "Saving draft…",
    draftSaved: "Draft saved",
    draftSaveFailed: "Draft could not be saved. Please save it as a file.",
    draftSaveAsFile: "Save as file",
    draftExport: "Save draft",
    draftImport: "Load draft",
    draftExportOk: "Draft saved as a file.",
    draftImportOk: "Draft loaded.",
    draftRestored: "Draft restored.",
    draftUpdatedElsewhere: "Updated with the newer version from your other device.",
    draftHeading: "Unfinished observation",
    draftHeadingPlural: "Unfinished observations",
    draftUnsentHeading: "Unsent observation",
    draftUnsentHeadingPlural: "Unsent observations",
    draftResume: "Resume",
    draftDiscard: "Discard",
    draftDiscardTitle: "Discard draft?",
    draftDiscardMsg: "The saved entries for this game will be deleted. This cannot be undone.",
    draftBadge: "Draft",
    draftUnsentBadge: "Not sent",
    draftQueued: "Being sent, waiting in the queue.",
    draftFiled: "Already submitted.",
    draftRoleClosed: "A report has already been filed for this role.",
    draftGameMissing: "This game is not in your games list right now. The draft is kept. You can resume once the list has loaded.",
    draftNoStore: "This device cannot store drafts (private mode?). Please save the draft as a file before you close the page.",
    draftImportBadFile: "That is not an SVRZ draft file.",
    draftImportTooNew: "This file was written by a newer version of the app. Please update the app (reload the page).",
    draftImportBroken: "The file is damaged and could not be read.",
    draftImportTooBig: "The file is too large (max 4 MB).",
    draftImportEmpty: "This draft contains nothing that could be loaded.",
    draftImportReplaceTitle: "Replace the existing draft?",
    draftScoreChanged: "The game now carries a different result.",
    draftUseGameScore: "Use the game's result",
    draftOtherTab: "This observation is open in another tab. Both tabs save into the same draft. Carry on in one of them only, or one will overwrite the other.",
    parkHint: "So the observation survives a lost or broken device. The signatures are stored with it.",
    parkedAt: "Backed up on the server",
    sigShareLink: "Send link",
    sigCopyLink: "Copy link",
    sigLinkCopied: "Link copied.",
    sigLinkHint: "The link opens on the referee's phone. If they sign later, the signature appears once this form is open on this device.",
    parkFailed: "The server backup did not go through. The draft is saved on this device.",
    offlineChecking: "Offline check…",
    offlineReady: "Offline ready",
    offlineCheckAgain: "Check again",
    offlineReadyHint: "Everything this observation needs with no signal is on this device.",
    offlineMissingHint: "Without the marked items the observation cannot be finished or sent with no signal.",
  }
};

// ── URL routing ───────────────────────────────────────────────────────
// The path mirrors what is on screen, so every tab is linkable, bookmarkable
// and reachable with the browser/Android Back button. The route table itself —
// which URL means which state, and back — lives in lib/routes.ts with its
// tests; this file only decides WHEN to write and read it. `/admin` and
// `/guide` belong to other roots and are handled in main.tsx.
type FeedbackSubView = RouteSubView;

/** YYYY-MM for the calendar grid's month, which is what the URL carries. */
const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const thisMonth = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), 1); };
const monthFromKey = (key: string | null): Date => {
  const m = key ? /^(\d{4})-(\d{2})$/.exec(key) : null;
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, 1) : thisMonth();
};

function getRefereeForRole(game: EligibleGame, role: FeedbackFormData['role']) {
  return role === '1. SR' ? game.firstReferee : game.secondReferee;
}

/** Function filter: both referees on the game are coachees — one trip, two
 *  observations, which is the game a coach wants to find first. */
const BOTH_SR = '1SR + 2SR';

/** Coachees are per-season rows. Everything the games list derives — is this
 *  referee a coachee, at what Niveau, in which group — has to read the row for
 *  the season on screen, or last season's people leak back onto this season's
 *  games wearing last season's badge. Rows with no season predate the field and
 *  are treated as season-agnostic. */
function isInSeason(coachee: Coachee, season: number): boolean {
  return typeof coachee.season !== 'number' || coachee.season === season;
}

/** The role the coachee's newest report asked the further visit in, while one
 *  is still wanted ("Weiterer Besuch: Y, als 1SR" → '1SR'). '' when any role
 *  will do: a plain Y, no visit wanted, or a server too old to say. */
function askedVisitRole(coachee: Coachee): TargetRole | '' {
  const status = coachee.observation_status;
  return status?.hasFurtherObservationNeeded ? status.furtherVisitRole || '' : '';
}

/** Games that role does not thin out. A flagged game is somebody asking for
 *  that very game — not the report's to hide. A played one is not a game to
 *  plan any more, and the 2. SR game a report was filed on must not vanish
 *  from the past list because it asked for a 1. SR visit next. */
function anyRoleFor(game: { starred?: boolean; date: string }): boolean {
  return !!game.starred || dayKey(game.date) < todayKey();
}

function asInputDate(value: string): string {
  if (!value) {
    return '';
  }
  const date = new Date(value);
  if (!Number.isNaN(date.getTime())) {
    return date.toISOString().split('T')[0];
  }
  return value;
}

function formatDisplayDate(value: string): string {
  if (!value) return '';
  // dd.mm.yyyy is the Swiss convention, and it is what the filed PDF shows —
  // in ZÜRICH time. This value is written into meta.datum, so a coach filing a
  // report from another timezone used to put a kick-off an hour or two off the
  // real one into the archived document and the mail.
  return dayTimeLabel(value) || value;
}

/** What a one-off calendar file needs of a game. The Games tab and Home hold
 *  their games in different shapes; both hand this over. */
type IcalGame = {
  id: string; date: string; matchNo?: string;
  /** "Home vs Away". */
  teams: string;
  location?: string; league?: string; firstReferee?: string; secondReferee?: string;
};

const icalOfGame = (game: EligibleGame): IcalGame => ({
  id: game.id, date: game.date, matchNo: game.matchNo, teams: `${game.homeTeam} vs ${game.awayTeam}`,
  location: game.location, league: game.league, firstReferee: game.firstReferee, secondReferee: game.secondReferee,
});

function downloadIcal(game: IcalGame) {
  // The same three shapes the subscription feed handles (see icalMoment on the
  // server) — and the same answers, so a downloaded file and a subscribed feed
  // can never disagree about one fixture.
  const p = zonedParts(game.date);
  if (!p.valid) return;
  const two = (n: number) => String(n).padStart(2, '0');
  const fmt = (d: Date) =>
    d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const stamps: string[] = [];
  if (p.timed) {
    const startedAt = instantOf(game.date);
    if (startedAt == null) return;
    const start = new Date(startedAt);
    stamps.push(`DTSTART:${fmt(start)}`, `DTEND:${fmt(new Date(start.getTime() + 2 * 60 * 60 * 1000))}`); // 2h match
  } else {
    // A fixture with no clock is an ALL-DAY event. Exported as a timestamp it
    // became a 02:00–04:00 block in the small hours — and landed on the day
    // before for anyone west of Greenwich.
    const day = `${p.year}${two(p.month)}${two(p.day)}`;
    const next = new Date(Date.UTC(p.year, p.month - 1, p.day + 1));
    stamps.push(
      `DTSTART;VALUE=DATE:${day}`,
      `DTEND;VALUE=DATE:${next.getUTCFullYear()}${two(next.getUTCMonth() + 1)}${two(next.getUTCDate())}`,
    );
  }
  const title = [game.matchNo, game.teams].filter(Boolean).join(' ');
  // Same escaping the subscription feed applies (icsEscape on the server): a
  // hall address is "Halle, Strasse 3, 8005 Zürich" — commas and semicolons are
  // TEXT separators in iCalendar, and an unescaped one is a malformed value.
  const esc = (value: string) => String(value ?? '')
    .replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SVRZ RC//Referee Coaching//EN',
    'BEGIN:VEVENT',
    ...stamps,
    // Required by RFC 5545; strict clients reject an event without it.
    `DTSTAMP:${fmt(new Date())}`,
    `SUMMARY:${esc(title)}`,
    `LOCATION:${esc(game.location || '')}`,
    `DESCRIPTION:${esc(game.league || '')}${game.firstReferee ? `\\n1SR: ${esc(game.firstReferee)}` : ''}${game.secondReferee ? `\\n2SR: ${esc(game.secondReferee)}` : ''}`,
    `UID:${game.id}@svrz-rc`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${game.matchNo || 'game'}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

/** 1 → "1st", 2 → "2nd", 13 → "13th". German just counts: "2." */
function englishOrdinal(n: number): string {
  const teens = n % 100;
  if (teens >= 11 && teens <= 13) return `${n}th`;
  switch (n % 10) {
    case 1: return `${n}st`;
    case 2: return `${n}nd`;
    case 3: return `${n}rd`;
    default: return `${n}th`;
  }
}

/** An observation an RC has already booked for a coachee: their next taken game. */
type PlannedObs = { game: EligibleGame; role: string; rc: string };
/** One of the coach's own appointments on the day of a game they take. */
type SameDayClash = { id: string; kind: 'observation' | 'referee'; label: string; date: string; near: boolean };
/** Kick-offs this close to each other cannot both be attended. */
const CLASH_WINDOW_MS = 2 * 60 * 60 * 1000;

/** Referee name rendered with a clear coachee highlight (amber chip + badge).
 *  The Niveau and the group ride in the badge — the games list is where an RC
 *  decides whom to watch, and both answers ("which level is this one?", "are
 *  they up for promotion?") used to mean a trip to the Coachees tab and back.
 *  Wraps rather than overflowing: a group can be as long as "Beförderung?". */
function CoacheeName({ name, level, group }: { name: string; level?: string; group?: string }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 rounded-md bg-amber-100 border border-amber-300 px-1.5 py-0.5 font-bold text-amber-900">
      {name}
      <span className="rounded bg-amber-300/70 px-1 py-px text-[9px] font-bold uppercase tracking-wide text-amber-900">
        Coachee{level ? ` · ${level}` : ''}{group ? ` · ${group}` : ''}
      </span>
    </span>
  );
}

/** "Doppelturnhalle Feld 1, Gerlisbergstrasse 5, 8302 Kloter" → "Doppelturnhalle Feld 1, Kloter" */
function shortenLocation(loc: string): string {
  const parts = loc.split(',').map(p => p.trim());
  if (parts.length < 2) return loc;
  const hall = parts[0];
  const last = parts[parts.length - 1];
  // Strip leading ZIP (e.g. "8302 Kloter" → "Kloter")
  const city = last.replace(/^\d{4,5}\s+/, '');
  return `${hall}, ${city}`;
}

// — the current cuts are 5:43 and 6:38, and they were different before that — so
// a number here is a fact that goes quietly wrong the next time the pipeline
// runs, exactly like the tab name the narration used to quote. The player shows
// the length the moment the link opens.

function pdfFilename(formData: FeedbackFormData): string {
  const match = formData.meta.spielNr || 'feedback';
  const role = formData.role.replace('.', '').replace(/\s+/g, '');
  return `${match}-${role}.pdf`;
}

/**
 * Work worth keeping on disk. Deliberately NOT the old `formIsDirty` predicate,
 * which counted only signatures, ratings and results: a coach who had typed only
 * the score or only the Tips & Tricks box read as "clean", and both are real
 * work — the score is written onto the game when the report is filed, and the
 * tips are mailed to the referee.
 */
function draftHasWork(fd: FeedbackFormData, tips: string): boolean {
  return !!fd.signature || !!fd.rcSignature
    || fd.sections.some((s) => s.items.some((i) => !!i.rating))
    || Object.values(fd.results).some((v) => typeof v === 'string' && v.trim() !== '')
    || !!(fd.meta.ergebnis || '').trim()
    || !!tips.trim()
    // A document picked to go with the report is a decision about what the
    // referee gets, and it is mailed like the tips are.
    || (fd.attachedDocs?.length ?? 0) > 0;
}

// Ratings leave the form keyed by criterion id, never by position, so a
// catalogue that gains, loses or reorders an item can never shift a stored
// draft's marks onto the wrong criterion.
function ratingsFromSections(sections: AssessmentSection[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const s of sections) for (const i of s.items) if (i.rating) out[i.id] = i.rating;
  return out;
}

// Every criterion id the current build knows, in either language. Handed to
// decodeDraftFile so an imported file written against a catalogue this build no
// longer recognises is rejected loudly instead of restored half-empty.
const KNOWN_RATING_IDS: string[] = [SECTIONS_1SR_DE, SECTIONS_1SR_EN, SECTIONS_2SR_DE, SECTIONS_2SR_EN]
  .flatMap((catalogue) => catalogue.flatMap((s) => s.items.map((i) => i.id)));

// Served from "/" on purpose, never from the path the coach happens to be on:
// the slug is the capability and belongs in the fragment, and the form's own
// URL (/form/<game>/1sr) has no business in a link the referee's phone scans.
// See lib/routes.ts → "Two transports, on purpose".
const signUrlFor = (slug: string) => `${window.location.origin}/#/sign/${slug}`;

// Long-form field: the inline box grows with its content, and the expand button
// opens a full-screen editor. On a phone the fixed 3-row box was unusable — the
// keyboard covers the page and the form scrolls away under you while typing.
// The value is the restricted HTML subset in src/lib/richText.ts — the same
// string the PDF lays out as runs and the e-mail renders.
function ExpandableTextarea({ value, onChange, label, placeholder, lang, minHeight, className }: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  placeholder?: string;
  lang: 'DE' | 'EN';
  minHeight: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const de = lang === 'DE';
  // Plain-text bullets: renders correctly in the PDF and the e-mail as-is.
  // Selected lines become bullets; with nothing selected a new one is added.
  const addBullet = () => { if (!markSelectedLines('bullet')) onChange(appendBullet(value)); };
  return (
    <>
      <div className="relative">
        <RichSurface
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={cn('w-full text-xs leading-relaxed bg-white border border-stone-200 rounded p-2 pr-8', className)}
          style={{ minHeight }}
        />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="no-print absolute right-1 top-1 h-6 w-6 inline-flex items-center justify-center rounded text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
          title={de ? 'Grösser bearbeiten' : 'Edit larger'}
          aria-label={de ? 'Grösser bearbeiten' : 'Edit larger'}
        >
          <Maximize2 size={12} />
        </button>
      </div>
      {open && (
        <div className="no-print fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4">
          {/* A full-screen editor with no dialog role is a page a screen reader
              reads straight through, form behind and all. */}
          <div role="dialog" aria-modal="true" aria-label={label} className="bg-white w-full sm:max-w-2xl h-[92dvh] sm:h-auto sm:max-h-[85vh] rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col">
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-stone-200">
              <h3 className="text-sm font-semibold text-stone-800">{label}</h3>
              <button type="button" onClick={() => setOpen(false)} className="text-stone-400 hover:text-stone-600" aria-label={de ? 'Schliessen' : 'Close'}>
                <X size={18} />
              </button>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 border-b border-stone-100">
              <RichToolbar
                de={de}
                onCommand={(command, commandValue) => {
                  // styleWithCSS off: the browser emits <b>/<i>/<font color>
                  // rather than inline styles, which is closer to the stored
                  // subset — though domToRich normalises either way.
                  document.execCommand('styleWithCSS', false, 'false');
                  document.execCommand(command, false, commandValue);
                }}
                onBullet={addBullet}
                onCheck={() => { if (!markSelectedLines('check')) onChange(appendCheck(value)); }}
              />
              <span className="ml-auto text-[11px] text-stone-400">{richToPlain(value).length}</span>
            </div>
            <RichSurface
              autoFocus
              value={value}
              onChange={onChange}
              placeholder={placeholder}
              // min-height, because a div is not a textarea: flex-1 inside an
              // auto-height dialog collapses to nothing when it is empty, and
              // the writing area then sits behind the backdrop.
              className="flex-1 w-full overflow-auto px-4 py-3 text-sm leading-relaxed min-h-[45vh] sm:min-h-[280px]"
            />
            <div className="px-4 py-3 border-t border-stone-200 text-right">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="h-10 px-5 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors"
              >
                {de ? 'Fertig' : 'Done'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// jsPDF, the embedded font subsets and the PDF layout only matter the moment a
// coach asks for a document, so they load on demand rather than at startup.
// Workbox precaches the chunk with everything else, so this still works offline.
const loadPdfBuilder = () => importFresh(() => import('./lib/feedbackPdf'));

/**
 * The wait shown in place of a list that has not arrived — in one of two ways.
 *
 * The very first load of a session gets the branded spinner: nothing is on
 * screen yet, there is no layout to preserve, and it is the moment worth
 * making the app's own. Every load after that gets skeleton rows instead,
 * because by then the reader knows the shape of the page and wants to see it
 * coming back, not a logo where their list used to be.
 *
 * The spinner is padded to roughly the height the list occupies, so the page
 * does not jolt when the data lands.
 */
function ListLoading({
  label,
  first,
  rows = 6,
  pill = true,
  framed = false,
  className = 'py-20',
}: {
  label: string;
  /** True only while the app is still doing its one-time bootstrap. */
  first: boolean;
  rows?: number;
  pill?: boolean;
  /** Wrap the skeleton in the bordered box its list normally sits in. */
  framed?: boolean;
  className?: string;
}) {
  // Skeleton rows once the app is up; the first load of a session keeps the
  // branded spinner — it stands for the whole app being fetched and cached,
  // not for one list (the coaches asked to keep it, 25.09.2026).
  if (!first) {
    const skeleton = <SkeletonRows rows={rows} pill={pill} />;
    // Some of these stand in for a bordered table; the frame is part of the
    // shape being held open.
    return framed ? <div className="border border-stone-200 rounded">{skeleton}</div> : skeleton;
  }
  return (
    <div className={`flex justify-center ${className}`}>
      <AppSpinner size={132} label={label} />
    </div>
  );
}

function detectInitialLang(): FeedbackFormData['lang'] {
  // A choice made at the login screen outranks the browser's guess — that is
  // the point of putting the toggle there.
  const stored = getStoredLang();
  if (stored) return stored;
  if (typeof window === 'undefined' || !window.navigator?.language) {
    return INITIAL_DATA.lang;
  }
  return window.navigator.language.toLowerCase().startsWith('en') ? 'EN' : 'DE';
}

/** How long a tap on a filed Home row waits before saying the observation is
 *  not on the device (openDoneObservation). Past the 6 s cache timeout and the
 *  10 s "no connection" mark, so a stored copy has long since answered. */
const OPEN_DONE_TIMEOUT_MS = 12000;
const OPEN_DONE_TIMEOUT = 'svrz:open-done-timeout';

function localizeRuntimeError(message: string, lang: FeedbackFormData['lang']): string {
  let normalized = message.trim();
  // An API error body arrives as its text, '{"error":"…"}'. The words inside
  // are what to show, not the braces around them — the president-note box
  // printed {"error":"Internal server error"} at the chair (10.10.2026).
  try {
    const body = JSON.parse(normalized) as { error?: unknown };
    if (body && typeof body.error === 'string' && body.error.trim()) normalized = body.error.trim();
  } catch { /* not JSON: the message as it is */ }
  const map: Record<string, { DE: string; EN: string }> = {
    Unauthorized: { DE: 'Nicht autorisiert.', EN: 'Unauthorized.' },
    'Internal server error': {
      DE: 'Der Server konnte das gerade nicht ausführen. Es liegt nicht an dir, und der Fehler ist gemeldet. Bitte später nochmals versuchen.',
      EN: 'The server could not do that just now. It is not you, and the error has been reported. Please try again later.',
    },
    'email and password are required.': { DE: 'E-Mail und Passwort sind erforderlich.', EN: 'Email and password are required.' },
    'Invalid credentials.': { DE: 'Ungültige Anmeldedaten.', EN: 'Invalid credentials.' },
    'gameId, role and formData are required.': { DE: 'gameId, Rolle und formData sind erforderlich.', EN: 'gameId, role and formData are required.' },
    'Set VM_USERNAME and VM_PASSWORD in environment variables.': {
      DE: 'VM_USERNAME und VM_PASSWORD müssen als Umgebungsvariablen gesetzt sein.',
      EN: 'Set VM_USERNAME and VM_PASSWORD in environment variables.',
    },
  };
  if (map[normalized]) return map[normalized][lang];
  // A request that got no response surfaces as the browser's own words —
  // "Failed to fetch" (Chrome), "Load failed" (Safari), "NetworkError when
  // attempting to fetch resource." (Firefox). Shown raw in red they read as an
  // app bug; they are the network, so say that.
  if (isNoResponseMessage(normalized)) {
    return lang === 'DE'
      ? 'Keine Verbindung zum Server. Das liegt am Netz, nicht an der App. Bitte WLAN oder Mobilnetz prüfen.'
      : 'No connection to the server. This is the network, not the app. Please check Wi-Fi or mobile data.';
  }
  return normalized;
}

function toDateString(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function DateRangeDropdown({ from, to, onChangeFrom, onChangeTo, lang }: {
  from: string;
  to: string;
  onChangeFrom: (v: string) => void;
  onChangeTo: (v: string) => void;
  lang: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const hasFilter = from || to;
  // Zürich days, and whole calendar days: the device's "today" is a different
  // date for a coach abroad, and ±24h skips the day the clocks change.
  const today = todayKey();
  const yesterday = shiftDayKey(today, -1);
  const tomorrow = shiftDayKey(today, 1);
  const isDE = lang === 'DE';

  const setPreset = (f: string, t: string) => { onChangeFrom(f); onChangeTo(t); };

  /** The range as a month, when it happens to be exactly one. Lets the month
   *  box show what is selected instead of going blank whenever the same range
   *  was set from the day fields. */
  const monthValue = (() => {
    if (!from || !to) return '';
    const f = new Date(from + 'T00:00:00');
    const t = new Date(to + 'T00:00:00');
    if (Number.isNaN(f.getTime()) || Number.isNaN(t.getTime())) return '';
    const first = new Date(f.getFullYear(), f.getMonth(), 1);
    const last = new Date(f.getFullYear(), f.getMonth() + 1, 0);
    return toDateString(f) === toDateString(first) && toDateString(t) === toDateString(last)
      ? `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}`
      : '';
  })();
  /** A whole month is the unit a coach plans in — "what is there in November?"
   *  — and expressing it through the two day fields means getting the last day
   *  of the month right by hand. This picks the range; the day fields still
   *  work, and still narrow it afterwards. */
  const setMonth = (value: string) => {
    if (!value) { setPreset('', ''); return; }
    const [year, month] = value.split('-').map(Number);
    if (!year || !month) return;
    setPreset(toDateString(new Date(year, month - 1, 1)), toDateString(new Date(year, month, 0)));
  };

  let label: string;
  if (!hasFilter) {
    label = isDE ? 'Datum' : 'Date';
  } else if (monthValue) {
    // A whole month reads as its name, not as "01.11. – 30.11.".
    label = new Date(from + 'T00:00:00').toLocaleDateString(isDE ? 'de-CH' : 'en-GB', { month: 'long', year: 'numeric' });
  } else if (from && to && from === to) {
    label = new Date(from + 'T00:00:00').toLocaleDateString(isDE ? 'de-CH' : 'en-GB', { day: '2-digit', month: '2-digit' });
  } else if (from && to) {
    const fmt = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString(isDE ? 'de-CH' : 'en-GB', { day: '2-digit', month: '2-digit' });
    label = `${fmt(from)} – ${fmt(to)}`;
  } else if (from) {
    label = `${isDE ? 'Ab' : 'From'} ${new Date(from + 'T00:00:00').toLocaleDateString(isDE ? 'de-CH' : 'en-GB', { day: '2-digit', month: '2-digit' })}`;
  } else {
    label = `${isDE ? 'Bis' : 'To'} ${new Date(to + 'T00:00:00').toLocaleDateString(isDE ? 'de-CH' : 'en-GB', { day: '2-digit', month: '2-digit' })}`;
  }

  return (
    <div ref={ref} className="relative">
      <label className="block text-xs font-medium text-stone-500 mb-0.5">
        {isDE ? 'Datum' : 'Date'}
      </label>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="h-9 w-full min-w-[120px] flex items-center justify-between gap-1 px-2 text-sm border border-stone-300 rounded bg-white outline-none focus-visible:ring-2 focus-visible:ring-red-400 text-left"
      >
        <span className="truncate text-stone-700">{label}</span>
        <ChevronDown className="w-4 h-4 text-stone-400 shrink-0" />
      </button>
      {open && (
        <div className="absolute z-50 mt-1 w-64 bg-white border border-stone-300 rounded shadow-lg p-3">
          <div className="flex gap-1.5 mb-3">
            <button
              type="button"
              onClick={() => setPreset(yesterday, yesterday)}
              className={cn("flex-1 h-8 text-xs rounded border", from === yesterday && to === yesterday ? "bg-red-600 text-white border-red-600" : "border-stone-300 hover:bg-stone-50")}
            >
              {isDE ? 'Gestern' : 'Yesterday'}
            </button>
            <button
              type="button"
              onClick={() => setPreset(today, today)}
              className={cn("flex-1 h-8 text-xs rounded border", from === today && to === today ? "bg-red-600 text-white border-red-600" : "border-stone-300 hover:bg-stone-50")}
            >
              {isDE ? 'Heute' : 'Today'}
            </button>
            <button
              type="button"
              onClick={() => setPreset(tomorrow, tomorrow)}
              className={cn("flex-1 h-8 text-xs rounded border", from === tomorrow && to === tomorrow ? "bg-red-600 text-white border-red-600" : "border-stone-300 hover:bg-stone-50")}
            >
              {isDE ? 'Morgen' : 'Tomorrow'}
            </button>
            {hasFilter && (
              <button
                type="button"
                onClick={() => { onChangeFrom(''); onChangeTo(''); }}
                className="flex-1 h-8 text-xs rounded border border-stone-300 hover:bg-stone-50 text-stone-600"
              >
                {isDE ? 'Zurücksetzen' : 'Clear'}
              </button>
            )}
          </div>
          <div className="space-y-2">
            {/* Added beside the two day fields, not instead of them. */}
            <div>
              <label className="block text-xs text-stone-500 mb-0.5">{isDE ? 'Monat' : 'Month'}</label>
              <input
                type="month"
                value={monthValue}
                onChange={(e) => setMonth(e.target.value)}
                className="h-8 w-full px-2 text-sm border border-stone-300 rounded bg-white outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              />
            </div>
            <div className="border-t border-stone-200 pt-2">
              <label className="block text-xs text-stone-500 mb-0.5">{isDE ? 'Von' : 'From'}</label>
              <input
                type="date"
                value={from}
                onChange={(e) => onChangeFrom(e.target.value)}
                className="h-8 w-full px-2 text-sm border border-stone-300 rounded bg-white outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              />
            </div>
            <div>
              <label className="block text-xs text-stone-500 mb-0.5">{isDE ? 'Bis' : 'To'}</label>
              <input
                type="date"
                value={to}
                onChange={(e) => onChangeTo(e.target.value)}
                className="h-8 w-full px-2 text-sm border border-stone-300 rounded bg-white outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Hits inside the documents' text, under the title matches: each document
 *  that contains the term, with the first few places as tappable lines that
 *  open the reader on that page. Says while it is still reading, and how many
 *  documents it could not look into because they are not on this device. */
function DocTextResults({ lang, search, onOpen, onSaveAll }: {
  lang: 'DE' | 'EN';
  search: DocTextSearch;
  onOpen: (doc: UsefulDoc, page: number) => void;
  onSaveAll?: () => void;
  key?: string;
}) {
  const de = lang === 'DE';
  const { results, searching, progress } = search;
  const unsaved = progress?.unsaved.length ?? 0;
  return (
    <div className="border-t border-stone-100 pt-2 pb-1" data-testid="doc-text-results">
      <p className="flex items-center gap-2 py-1 text-sm font-semibold text-stone-700">
        <Search size={14} className="text-stone-400" />
        <span className="flex-1">{de ? 'Im Text gefunden' : 'Found inside documents'}</span>
        {searching && (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-normal text-stone-400">
            <Loader2 size={12} className="animate-spin" />
            {progress ? `${progress.done}/${progress.total}` : ''}
          </span>
        )}
      </p>
      {results.length === 0 && !searching && (
        <p className="py-1 text-sm text-stone-400">{de ? 'In keinem Dokument gefunden.' : 'Not found in any document.'}</p>
      )}
      <div className="space-y-2">
        {results.map((r: DocTextResult) => (
          <div key={r.doc.id} className="rounded-xl border border-stone-200 p-2">
            <button type="button" onClick={() => onOpen(r.doc, r.hits[0]?.page ?? 1)} className="w-full flex items-center gap-2 px-1 text-left">
              <span className="min-w-0 flex-1 text-[13px] font-medium text-stone-800">{r.doc[lang].title}</span>
              <span className="shrink-0 text-[11px] font-semibold text-stone-400">{r.total} {de ? (r.total === 1 ? 'Treffer' : 'Treffer') : (r.total === 1 ? 'hit' : 'hits')}</span>
            </button>
            {r.hits.map((h, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onOpen(r.doc, h.page)}
                className="mt-1 w-full min-h-9 flex items-start gap-2 rounded-lg px-1 py-1 text-left text-xs text-stone-600 hover:bg-red-50/60"
              >
                <span className="shrink-0 w-10 font-semibold text-stone-400">{de ? 'S.' : 'p.'} {h.page}</span>
                <span className="min-w-0 flex-1">{h.before}<mark className="rounded-sm bg-amber-200/70 px-0.5 text-stone-900">{h.match}</mark>{h.after}</span>
              </button>
            ))}
          </div>
        ))}
      </div>
      {unsaved > 0 && !searching && (
        <p className="mt-2 text-[11px] text-stone-500">
          {de
            ? `${unsaved} ${unsaved === 1 ? 'Dokument ist' : 'Dokumente sind'} nicht auf diesem Gerät und ${unsaved === 1 ? 'wurde' : 'wurden'} nur im Titel durchsucht.`
            : `${unsaved} ${unsaved === 1 ? 'document is' : 'documents are'} not on this device and ${unsaved === 1 ? 'was' : 'were'} searched by title only.`}
          {onSaveAll && (
            <> <button type="button" onClick={onSaveAll} className="font-medium text-red-700 hover:underline">{de ? 'Alle offline speichern' : 'Save all offline'}</button></>
          )}
        </p>
      )}
    </div>
  );
}

// A filter toggle. An active filter changes what the whole list shows, so it
// says so on the button and not only in the little switch inside it — the
// switch alone was a 20px colour cue on a bar of six identical white pills.
function FilterToggle({ on, onToggle, label, title, dotClass }: {
  on: boolean; onToggle: () => void; label: string; title?: string; dotClass: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={on}
      title={title}
      className={cn(
        'min-h-9 px-3 py-1.5 border rounded-md text-sm flex items-center gap-2 text-left leading-tight sm:whitespace-nowrap transition-colors cursor-pointer select-none',
        on
          ? 'border-red-500 ring-1 ring-red-500/25 bg-red-50/60 text-red-700 font-medium'
          : 'border-stone-300 bg-white text-stone-600 hover:bg-stone-50',
      )}
    >
      <span className={cn('relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors', on ? dotClass : 'bg-stone-300')}>
        <span className={cn('inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform mt-0.5', on ? 'translate-x-4.5' : 'translate-x-0.5')} />
      </span>
      <span>{label}</span>
    </button>
  );
}

/** The pill switches that sit right above a list, outside the collapsible
 *  filter panel: one question each, asked on nearly every visit, and worth the
 *  tap it costs to open the panel. `on` is what the pill LOOKS like, which is
 *  not always what the state holds — "Nur im Fokus" lights up while its flag is
 *  off, because the highlighted half is the narrowed list either way. */
function QuickToggle({ on, onToggle, icon, label, title, tone }: {
  on: boolean; onToggle: () => void; icon: React.ReactNode; label: string; title: string; tone: 'amber' | 'emerald' | 'sky';
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={on}
      title={title}
      className={cn(
        // An equal share of the row on a phone, their own width beside it.
        'inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 min-h-9 px-2.5 rounded-lg border text-xs font-medium leading-tight transition-colors',
        on
          ? (tone === 'amber'
            ? 'border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100'
            : tone === 'sky'
              ? 'border-sky-300 bg-sky-50 text-sky-700 hover:bg-sky-100'
              : 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100')
          : 'border-stone-200 text-stone-500 hover:bg-stone-100',
      )}
    >
      <span className="shrink-0">{icon}</span>
      <span>{label}</span>
    </button>
  );
}

function MultiSelectDropdown({ options, selected, onChange, placeholder, lang, labelOf }: {
  options: string[];
  selected: string[];
  onChange: (values: string[]) => void;
  placeholder: string;
  lang: 'DE' | 'EN';
  /** How an option READS, where that differs from the value it filters on —
   *  a coachee is listed by surname but matched on the name the game carries. */
  labelOf?: (value: string) => string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const toggle = (value: string) => {
    onChange(
      selected.includes(value)
        ? selected.filter((v) => v !== value)
        : [...selected, value]
    );
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="h-9 w-full flex items-center justify-between gap-1 px-2 text-sm border border-stone-300 rounded bg-white outline-none focus-visible:ring-2 focus-visible:ring-red-400 text-left"
      >
        <span className="truncate text-stone-700">
          {selected.length === 0
            ? placeholder
            : `${selected.length} ${lang === 'DE' ? 'ausgewählt' : 'selected'}`}
        </span>
        <ChevronDown className="w-4 h-4 text-stone-400 shrink-0" />
      </button>
      {open && (
        <div className="absolute z-50 mt-1 w-full max-h-48 overflow-auto bg-white border border-stone-300 rounded shadow-lg">
          {options.length === 0 ? (
            <div className="px-2 py-2 text-sm text-stone-400 italic">{lang === 'DE' ? 'Keine Optionen' : 'No options'}</div>
          ) : options.map((opt) => (
            // A name is the whole point of the row, so it wraps rather than
            // truncating: "Dario Stefano Quattrini" cut to "Dario Stefano Qua…"
            // is indistinguishable from the next Dario. The box aligns to the
            // first line so a two-line name still reads as one option.
            <label
              key={opt}
              className="flex items-start gap-2 px-2 py-1.5 text-sm hover:bg-stone-50 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={selected.includes(opt)}
                onChange={() => toggle(opt)}
                className="h-3.5 w-3.5 mt-0.5 shrink-0 rounded border-stone-300 accent-red-600"
              />
              <span className="min-w-0 break-words">{labelOf ? labelOf(opt) : opt}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  // Deep link the app was opened with — read once, before the first paint, so
  // a shared/bookmarked tab renders directly instead of flashing Home first.
  const initialRoute = useRef(parsePath(window.location.pathname, window.location.search, false)).current;
  /** A landing URL that names something the state does not have yet — a
   *  coachee, a record, a game — is answered once the roster is here. Until
   *  then the URL is NOT written back: the state is still empty, and writing
   *  "/form" over "/feedbacks/c1/fb1" for the half-second the fetch takes left
   *  a junk Back step underneath the record. Settled means answered — opened,
   *  or "not found" and landed on a list. */
  const [landingSettled, setLandingSettled] = useState(!initialRoute.coacheeId && !initialRoute.gameId);
  const rcAuth = useRcAuth();
  // An admin-console session is nobody in particular: it carries no RC record,
  // so the Home tab has no dashboard to show it — only a "Willkommen." dead
  // end. Every route that would put such a session on Home puts it on the RC
  // list instead, which is the screen it came for.
  // A session with a console cookie and no RC name is not a coach, and this app
  // has nothing for it now that admin work lives entirely on the admin page.
  // Rather than inventing a landing screen, send it where it was going.
  const homelessAdmin = !rcAuth.rcName && rcAuth.isAdminSession;
  useEffect(() => {
    if (homelessAdmin) window.location.assign('/admin');
  }, [homelessAdmin]);
  const landingTab = (tab: AppRoute['listTab']): AppRoute['listTab'] => tab;
  // Legacy in-app database panel: no control switches to it any more, so it
  // stays out of the URL scheme.
  const [feedbackSubView, setFeedbackSubView] = useState<FeedbackSubView>(initialRoute.subView);
  const [listTab, setListTab] = useState<AppRoute['listTab']>(() => landingTab(initialRoute.listTab));
  // Holiday effects (public/festive.js) show on Home only, unless switched off in Options on this device.
  const [festiveOff, setFestiveOff] = useState(() => { try { return localStorage.getItem('svrz-festive-off') === '1'; } catch { return false; } });
  // `doneList` powers the "already observed" list at the bottom of Home; each
  // entry keeps its coachee id so the row can open the filed feedback, and the
  // record's own id and match number when the server sent them (an older one
  // answers without; the row then opens by its day).
  type HomeDone = rcCoachSummaryFeedback & { coacheeName: string; coacheeId: string };
  /** Whether a filed report is still waiting on the RC president's private
   *  note. One rule for Home's two lists and for the row's own line, so a row
   *  cannot be sorted into one list and drawn as the other. */
  const needsNote = (f: HomeDone) => f.hasPresidentNote === false && f.needsPresidentNote !== false;
  // The coach summary is per coachee, so a game with two coachees on the
  // whistle arrives twice. Home lists appointments — one row per game — and
  // carries the other referee(s) along for the subtitle. The per-coachee split
  // stays in the Coachees / RC detail views.
  /** `refs` is every coachee on the game with the slot they stand in. The merge
   *  below folds one row per referee into one row per GAME, and a bare name
   *  list could not say which of them was the 1. SR. */
  type HomeGame = rcCoachSummaryGame & { refs?: Array<{ name: string; role: string }> };
  const [homeData, setHomeData] = useState<{ done: number; planned: number; outstanding: number; nextGames: HomeGame[]; missingGames: HomeGame[]; doneList: HomeDone[] } | null>(null);
  const [homeLoading, setHomeLoading] = useState(false);
  const [listPage, setListPage] = useState(0);
  const LIST_PAGE_SIZE = 50;
  // How many of a coachee's games the row itself lists before deferring to the
  // full per-coachee list. A referee can be down for twenty-five fixtures; the
  // row is a place to take the next one, not to read the whole season.
  const INLINE_GAME_LIMIT = 5;
  const [listSearch, setListSearch] = useState('');
  const [listFilterLevels, setListFilterLevels] = useState<string[]>([]);
  const [listFilterGroups, setListFilterGroups] = useState<string[]>([]);
  const [listFilterNeedsObs, setListFilterNeedsObs] = useState(true);
  const [listFilterShowInactive, setListFilterShowInactive] = useState(false);
  // Coachees whose next visit is already booked drop off the list by default:
  // the list is for deciding whom to see next, and they are taken care of.
  // Remembered on the device: a coach who switches it off once keeps it off.
  const [listFilterHidePlanned, setListFilterHidePlanned] = useState<boolean>(() => {
    try { return localStorage.getItem('svrz_hide_planned') !== '0'; } catch { return true; }
  });
  useEffect(() => { try { localStorage.setItem('svrz_hide_planned', listFilterHidePlanned ? '1' : '0'); } catch { /* ignore */ } }, [listFilterHidePlanned]);
  // Coachees who have an upcoming game flagged for observation. The games tab's
  // star, asked of the person rather than of the fixture.
  const [coacheeFilterStarred, setCoacheeFilterStarred] = useState(false);
  const [coacheeFiltersOpen, setCoacheeFiltersOpen] = useState(false);
  const [listSortBy, setListSortBy] = useState<'name' | 'level' | 'status'>('name');
  const [listSortAsc, setListSortAsc] = useState(true);

  // RC Overview state
  const [rcOverviewData, setRcOverviewData] = useState<RcOverviewEntry[]>([]);
  const [rcOverviewLoading, setRcOverviewLoading] = useState(false);
  const [rcDetailTab, setRcDetailTab] = useState<'planned' | 'outstanding' | 'done'>('planned');
  const [rcCoachSummaryData, setrcCoachSummaryData] = useState<rcCoachSummary[]>([]);
  const [rcCoachSummaryLoading, setrcCoachSummaryLoading] = useState(false);
  // Distinguishes a failed load from a genuinely empty season — the detail view
  // showed the same "keine RC-Daten" for both, with no way to retry.
  const [rcCoachSummaryFailed, setRcCoachSummaryFailed] = useState(false);
  // Which `${rcName}|${season}` the loaded summary belongs to — lets the Home
  // dashboard and the RC detail view share one fetch instead of racing two.
  const [rcSummaryKey, setRcSummaryKey] = useState<string | null>(null);
  const toggleListSort = (col: 'name' | 'level' | 'status') => {
    if (listSortBy === col) setListSortAsc((v) => !v);
    else { setListSortBy(col); setListSortAsc(true); }
    setListPage(0);
  };
  const [gameFilterCoachees, setGameFilterCoachees] = useState<string[]>([]);
  const [gameFilterLevels, setGameFilterLevels] = useState<string[]>([]);
  const [gameFilterLeagues, setGameFilterLeagues] = useState<string[]>([]);
  /** When the games sync last SUCCEEDED, for the line under a list head. Absence
   *  of a warning is a claim, and this is what qualifies it. */
  const [freshness, setFreshness] = useState<{ games: string } | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [gameFilterFunction, setGameFilterFunction] = useState<string[]>([]);
  const [gameFilterDateFrom, setGameFilterDateFrom] = useState('');
  const [gameFilterDateTo, setGameFilterDateTo] = useState('');
  // Season selector (Sep 1 -> Apr 30), persisted across reloads
  const curSeasonYear = currentSeason();
  // Season pref (v3) stores {s: chosen season, d: the default it was chosen under}:
  // a new admin default (season rollover) snaps everyone forward exactly once,
  // while a deliberate past-season choice survives reloads until the next rollover.
  const [seasonStartYear, setSeasonStartYear] = useState<number>(() => {
    try {
      const v3 = JSON.parse(localStorage.getItem('svrz_season_v3') || 'null') as { s?: number } | null;
      if (v3 && Number.isFinite(v3.s)) return v3.s as number;
      const sv = localStorage.getItem('svrz_season_v2'); const n = sv ? parseInt(sv, 10) : NaN; if (Number.isFinite(n)) return n;
    } catch { /* ignore */ }
    return curSeasonYear;
  });
  // Whether the value above is the admin's default or still the local guess.
  // The guess is a calendar rule (September starts the season) that the
  // default routinely disagrees with — every summer between the admin moving
  // it forward and 1 September, and on any device holding a stale stored
  // preference — and it is what a coachee deep link would resolve its token
  // against if it ran the moment the roster arrived: the same SV number in
  // two seasons' rows would open LAST season's row, silently, and a person
  // with this season's row only would be told they belong to another season.
  // The link waits for this instead; the game route needs no flag, its boot
  // already waits for the whole bootstrap (`booting`), the season included.
  const [seasonSettled, setSeasonSettled] = useState(false);
  /** "2026/27" — the season as it is spoken and written on every list. */
  const seasonLabel = seasonLabelOf(seasonStartYear);
  /** Inside the season on screen — or a test game, which is exempt.
   *
   *  A season runs September to April, and a test game is usually made today,
   *  which in May–August belongs to no season at all. It then disappeared from
   *  every list while sitting in the console that had just created it. The row
   *  says "Testspiel", so showing one out of season misleads nobody. */
  const inSeasonOrManual = useCallback(
    // The rule itself lives in lib/season.ts, shared with the admin console.
    (g: { date?: string; isManual?: boolean }) => inSeasonWindow(g, seasonStartYear),
    [seasonStartYear],
  );
  const [emailTestMode, setEmailTestMode] = useState(false);
  // Per-coachee level/role targets (drives "watch at their level" game filtering).
  const [coacheeTargets, setCoacheeTargets] = useState<CoacheeTargetMap>({});
  // The SR-Niveau table in force: the official one, with the admin's edits
  // (Admin → Niveau) laid over it.
  const [niveauTable, setNiveauTable] = useState<NiveauMatrix>(() => resolveNiveauTable(null));
  // Season observation goal: what a full mandate owes, halved for the RCs the
  // admin has marked as being on a half mandate.
  const [rcMandates, setRcMandates] = useState<RcMandateMap>({});
  const [defaultGoal, setDefaultGoal] = useState<number>(OBSERVATION_GOAL);
  // Infoschreiben 6.2's ceiling. Distinct from the Pensum above it: that is what
  // a coach owes, this is where the season stops paying.
  const [paidCap, setPaidCap] = useState<number | null>(PAID_CAP);
  // When true, ignore Niveau targets and show every game (escape hatch).
  const [showAllLevels, setShowAllLevels] = useState(false);
  // Read admin settings: email test-mode banner + default season + coachee targets.
  // A saved season pref older than the admin default is stale (new season started) — snap forward.
  // Part of the mount bootstrap below, not an effect of its own.
  // Resolves to the season everything else should be loaded for. The caller
  // needs that answer rather than the state setter's, because setState is not
  // visible until the next render and the bootstrap has to fire its
  // season-scoped requests now — see the mount effect.
  const loadSettings = async (opts: { claimSeason?: boolean } = {}): Promise<number> => {
    // Answered either way, in the `finally`: a settings call that fails
    // still settles the season — on the guess — and the coachee deep link
    // waiting on it is then answered rather than never.
    try {
      const s = await getSettings();
      setFreshness(s.freshness ?? null);
      setEmailTestMode(Boolean(s.test_mode));
      setCoacheeTargets(s.coachee_targets ?? {});
      setNiveauTable(resolveNiveauTable(s.niveau_table ?? null));
      setRcMandates(s.rc_mandates ?? {});
      if (s.default_goal) setDefaultGoal(s.default_goal);
      // null is a cleared cap — no ceiling, as the Spesenabrechnung reads it.
      if (s.paid_cap !== undefined) setPaidCap(s.paid_cap);
      if (!s.default_season) return seasonStartYear;
      // The season is no longer pickable in the app — it is set once in the
      // admin console and everyone follows it. A stored preference used to win
      // here, which is how people ended up stranded in a finished 25/26.
      setSeasonStartYear(s.default_season);
      // Claim it in the same breath — on the MOUNT path only, where the batch
      // below is about to fetch this exact season and the season-change effect
      // would otherwise fetch it a second time. The live path (an admin moved
      // the default while the app was open) must NOT claim it: it used to,
      // and the effect then stayed quiet, so the label said 2026/27 over
      // numbers fetched for 2025/26 until the next poll.
      if (opts.claimSeason) loadedSeasonRef.current = s.default_season;
      try {
        localStorage.removeItem('svrz_season_v3');
        localStorage.removeItem('svrz_season_v2');
      } catch { /* storage unavailable */ }
      return s.default_season;
    } catch { /* keep the local season pref and defaults */ }
    finally { if (opts.claimSeason) setSeasonSettled(true); }
    return seasonStartYear;
  };
  const [gameViewMode, setGameViewMode] = useState<'list' | 'calendar'>(initialRoute.gamesView);
  const [expandedGameId, setExpandedGameId] = useState<string | null>(null);
  // The coachee row whose games are unfolded underneath it.
  const [expandedCoacheeId, setExpandedCoacheeId] = useState<string | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(() => monthFromKey(initialRoute.month));
  const [gameFilterNeedsObs, setGameFilterNeedsObs] = useState(true);
  const [gameFilterShowInactive, setGameFilterShowInactive] = useState(false);
  const [gameFilterRcGame, setGameFilterRcGame] = useState(false);
  const [gameFilterLd, setGameFilterLd] = useState(false);
  const [gameFilterRcAssigned, setGameFilterRcAssigned] = useState(false);
  // Games of a coachee whose observation is already booked: hidden by default,
  // as in the Coachees tab, and remembered on the device the same way.
  const [gameFilterHidePlanned, setGameFilterHidePlanned] = useState<boolean>(() => {
    try { return localStorage.getItem('svrz_games_hide_planned') !== '0'; } catch { return true; }
  });
  useEffect(() => { try { localStorage.setItem('svrz_games_hide_planned', gameFilterHidePlanned ? '1' : '0'); } catch {} }, [gameFilterHidePlanned]);
  // Show only games an admin flagged as "we'd like this one observed".
  const [gameFilterStarred, setGameFilterStarred] = useState(false);
  // The two pills above a list, tied together: a star is somebody asking for
  // THIS game — the RD, an admin — while the focus rule is a guess about the
  // referee, and the guess was hiding the request. A flagged 3. Liga evening
  // of an N2 candidate is outside their focus, so "Vorgemerkt" lit up over a
  // list that still did not show the game. Switching the flag on therefore
  // switches the focus rule off, and the list is EVERY flagged game; the coach
  // can put the rule back and run both. Switching the flag off restores the
  // rule only when it was the flag that dropped it — a coach who chose "Alle
  // Spiele" by hand keeps that choice. Both tabs' flags share the one focus
  // rule, so they share this too.
  const focusDroppedByFlag = useRef(false);
  const setFlagFilter = (on: boolean, set: (v: boolean) => void) => {
    set(on);
    if (on) {
      if (!showAllLevels) { setShowAllLevels(true); focusDroppedByFlag.current = true; }
    } else if (focusDroppedByFlag.current) {
      focusDroppedByFlag.current = false;
      setShowAllLevels(false);
    }
  };
  const toggleFocusRule = () => { focusDroppedByFlag.current = false; setShowAllLevels((v) => !v); };
  // The Games list is for planning: what is still to be refereed. Played games
  // stay in the season behind one button at the top, not on the list — by
  // mid-season the first screen was September, and the next fixture two pages
  // down.
  const [showPastGames, setShowPastGames] = useState(false);
  const [formData, setFormData] = useState<FeedbackFormData>(() => {
    const lang = detectInitialLang();
    return {
      ...INITIAL_DATA,
      lang,
      sections: lang === 'EN' ? SECTIONS_1SR_EN : SECTIONS_1SR_DE,
    };
  });
  // The language on screen, for what speaks outside it: the API's answers and
  // the toast and confirm chrome (lib/prefs.ts uiLang).
  useScreenLang(formData.lang);
  const [dualFormData, setDualFormData] = useState<{
    '1. SR': { formData: FeedbackFormData; tipsAndTricks: string } | null;
    '2. SR': { formData: FeedbackFormData; tipsAndTricks: string } | null;
  }>({ '1. SR': null, '2. SR': null });
  // Which referee(s) of the selected game this observation covers — free choice, independent of who is a coachee
  const [observationTarget, setObservationTarget] = useState<'1SR' | '2SR' | 'both'>('1SR');
  // A score carried by the game is read-only, but correctable on request — it
  // may have been typed by the coach who filed the other referee.
  const [resultUnlocked, setResultUnlocked] = useState(false);
  const [showJson, setShowJson] = useState(false);
  const [eligibleGames, setEligibleGames] = useState<EligibleGame[]>([]);
  // Switch requests — the Home card answers them, the games list says when
  // one is already out for a game (src/lib/switchRequests.ts).
  const switchLists = useSwitchRequests();
  const switchesToAnswer = switchLists.incoming.filter((r) => isOpenRequest(r)).length;
  // Read by the live-event handler, which needs to know who held a game BEFORE
  // the pushed change without making its effect depend on the whole list — that
  // dependency would tear the stream down and rebuild it on every refresh.
  const eligibleGamesRef = useRef<EligibleGame[]>([]);
  useEffect(() => { eligibleGamesRef.current = eligibleGames; }, [eligibleGames]);
  // A pending RC assignment held back by the "already observed" notice.
  // What "take game" wants a word about before it goes through: coachees on
  // the game who are already covered, and/or a take the daily reminder has
  // already looked past (`late`, see src/lib/reminder.ts) — that one mails the
  // referees the moment the take lands, so it is confirmed, never silent.
  const [takeNotice, setTakeNotice] = useState<{
    gameId: string; rcName: string; rcId: string; previousRc?: string; previousRcId?: string; label: string;
    observed: Array<{ name: string; count: number; plannedBy?: string; plannedOn?: string; askedRole?: TargetRole; onRole?: TargetRole }>;
    late: boolean;
    /** The coach's own appointments that day — see sameDayClashes. */
    clashes: SameDayClash[];
  } | null>(null);
  const [rcPeople, setRcPeople] = useState<RefereeCoachPerson[]>([]);
  // The roster's ids, for isMyGame / samePerson: a game whose holder id is one
  // of these but not mine is somebody else's however the name reads. Empty
  // before the roster arrives, which vetoes nothing — the same as passing no
  // set at all — so the client never refuses an id the server would honour.
  const rcKnownIds = useMemo(() => new Set(rcPeople.map((p) => p.id)), [rcPeople]);
  const [calendarGames, setCalendarGames] = useState<CalendarGameStatus[]>([]);
  const [selectedGameId, setSelectedGameId] = useState('');
  const [selectedCoacheeName, setSelectedCoacheeName] = useState('');
  const [selectedCoacheeLevel, setSelectedCoacheeLevel] = useState('');
  const [selectedCoacheeId, setSelectedCoacheeId] = useState('');
  // The coachee the OPEN form is about — resolved from the game's referee line
  // by the meta-fill effect, which is the one place that rule lives. '' when
  // the referee is nobody's coachee.
  const [observedCoacheeId, setObservedCoacheeId] = useState('');
  // What earlier observations of that person set as goals, for the panel
  // above the criteria. null while unknown or not applicable.
  const [priorGoals, setPriorGoals] = useState<PriorGoals | null>(null);
  const [priorGoalsOlderOpen, setPriorGoalsOlderOpen] = useState(false);
  // The filed feedback record currently on screen, if any. Set when an already
  // submitted observation is reopened (or right after sending one). It is what
  // the private note to the RC president hangs off — the note belongs to a
  // feedback that exists, not to a form still being filled in — and, with the
  // coachee id beside it, what gives that observation its own URL.
  const [openFeedbackId, setOpenFeedbackId] = useState<string | null>(null);
  const [loadingGames, setLoadingGames] = useState(false);
  const [loadingCalendar, setLoadingCalendar] = useState(false);
  const [coachees, setCoachees] = useState<Coachee[]>([]);
  // Who is on a game's slot, read off the ids the server resolved for it
  // (firstCoacheeId / secondCoacheeId) — never re-derived from the printed
  // name, which is what every list in here used to do on its own and what
  // broke on the licence spelling. The name index survives inside the lookup
  // as the one fallback for a row the server did not answer at all (an older
  // API, a cached list); see src/lib/identity.ts.
  const roster = useMemo(() => coacheeLookup(coachees, seasonStartYear), [coachees, seasonStartYear]);
  /** This season's coachee rows by record id — what everything keyed by
   *  coachee (planned observations, upcoming games, Home's done rows) is
   *  keyed on. */
  const coacheesById = roster.byId;
  const [coacheeGames, setCoacheeGames] = useState<CoacheeGame[]>([]);
  const [loadingCoacheeGames, setLoadingCoacheeGames] = useState(false);
  const [loadingCoachees, setLoadingCoachees] = useState(false);
  // True until the one parallel first-run batch below settles. While it is up,
  // lists render skeletons instead of their "nothing found" empty states.
  const [booting, setBooting] = useState(true);
  // Whose details are open is not a second piece of state: it is whichever row
  // is expanded. Read out of `coachees` rather than stashed, so a saved note is
  // on screen the moment the list has it.
  const detailCoachee = useMemo(
    () => coachees.find((c) => c.id === expandedCoacheeId) ?? null,
    [coachees, expandedCoacheeId],
  );
  const [detailNotes, setDetailNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [feedbackPickerCoachee, setFeedbackPickerCoachee] = useState<Coachee | null>(null);
  const [coacheeFeedbacks, setCoacheeFeedbacks] = useState<FeedbackRecord[]>([]);
  const [loadingCoacheeFeedbacks, setLoadingCoacheeFeedbacks] = useState(false);
  const [showAllPastGames, setShowAllPastGames] = useState(false);
  /** The SR-Spiele whose Rückmeldung is written. Folded away by default:
   *  the section exists to ask for the ones that are not. */
  const [showFiledRcGames, setShowFiledRcGames] = useState(false);
  const [savingFeedback, setSavingFeedback] = useState(false);
  const [isOffline, setIsOffline] = useState(typeof navigator !== 'undefined' && !navigator.onLine);
  const [outboxPending, setOutboxPending] = useState(0);
  // Queued by a DIFFERENT coach on this device — see foreignOutboxSummary.
  const [outboxForeign, setOutboxForeign] = useState<{ ownerId: string; count: number }[]>([]);
  const [outboxFailed, setOutboxFailed] = useState<OutboxItem[]>([]);
  const [flushing, setFlushing] = useState(false);
  // Unfinished observations held on this device, for THIS coach only.
  const [drafts, setDrafts] = useState<DraftRecord[]>([]);
  // False where the device refuses to persist at all (private browsing, blocked
  // IndexedDB). Then the exported file is the only durable copy there is, and
  // the UI has to say so instead of quietly saving nothing.
  const [draftStoreOk, setDraftStoreOk] = useState(true);
  const [draftUnsaved, setDraftUnsaved] = useState(false);
  const [draftSaveFailed, setDraftSaveFailed] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState(0);
  // The game's own score, when a resumed draft disagrees with it. Filing writes
  // the form's score onto the game, so a stale draft must not do that silently.
  const [draftScoreConflict, setDraftScoreConflict] = useState('');
  // Another tab of this browser is on the same observation. Advisory only — it
  // never blocks the form, because a lock that strands work is worse than the
  // overwrite it prevents.
  const [draftClaimedElsewhere, setDraftClaimedElsewhere] = useState(false);
  const [parkFailed, setParkFailed] = useState(false);
  const [parkedOk, setParkedOk] = useState(false);

  // ── Offline-Ready ─────────────────────────────────────────────────────
  // Whether THIS device can finish and send the open observation with no
  // signal (src/lib/offlineReady.ts). The app has always opened offline from
  // the precache and answered from the API cache — what nobody checked is that
  // those caches hold what this coach needs tonight, on this phone. The check
  // runs itself once per form open, warming what is missing while there is
  // still a network, and again whenever the coach asks from the pill.
  const [offlineReport, setOfflineReport] = useState<OfflineReport | null>(null);
  const [offlineChecking, setOfflineChecking] = useState(false);
  const [offlineDetailsOpen, setOfflineDetailsOpen] = useState(false);
  // The game — and the language — the automatic check already ran for.
  // Without it the effect below would fire on every render of the form, and
  // each run refetches whatever the API cache is missing.
  const offlineCheckedForRef = useRef('');
  // Each run's ticket: a check that finishes after a newer one started must
  // not overwrite the newer report with a stale one.
  const offlineRunRef = useRef(0);

  const offlineApiUrls = (de: boolean) => [
        // What the form itself reads back offline: the session, the games, the
        // coachees and the settings. Without any one of them a cold offline
        // load shows the login screen or an empty games list.
        { url: apiUrl('/api/auth/me'), must: true, label: de ? 'Anmeldung' : 'Sign-in' },
        { url: apiUrl('/api/eligible-games'), must: true, label: de ? 'Spiele' : 'Games' },
        { url: apiUrl('/api/coachees'), must: true, label: 'Coachees' },
        { url: apiUrl('/api/settings'), must: true, label: de ? 'Einstellungen' : 'Settings' },
        // The Home reads, spelled exactly as loadHome and loadCalendarGames
        // request them — the cache is keyed by the full URL, season included.
        // Nice to have: a dashboard that cannot refresh in the gym does not
        // stop an observation from being filed.
        { url: apiUrl(`/api/rc-overview?season=${seasonStartYear}`), must: false, label: de ? 'Übersicht' : 'Overview' },
        { url: apiUrl(`/api/rc-games?season=${seasonStartYear}`), must: false, label: de ? 'Spielplan' : 'Schedule' },
        { url: apiUrl(`/api/games/calendar-status?season=${seasonStartYear}`), must: false, label: de ? 'Kalender' : 'Calendar' },
  ];

  const runOfflineReadyCheck = async () => {
    const run = ++offlineRunRef.current;
    setOfflineChecking(true);
    const report = await runOfflineCheck({
      lang: formData.lang,
      warm: true,
      loadPdf: loadPdfBuilder,
      apiUrls: offlineApiUrls(formData.lang === 'DE'),
    });
    if (run !== offlineRunRef.current) return;
    setOfflineReport(report);
    setOfflineChecking(false);
    const missing = report.items.filter((i) => !i.ok).map((i) => i.key);
    // warn only when a required item is missing: an optional one (persistent
    // storage on a browser that never grants it) is not a failure worth a row
    // in the error digest.
    clientLog[report.ok ? 'info' : 'warn']('offline.check',
      report.ok ? 'offline ready' : `offline: ${report.missingMust} required item(s) missing`,
      { ok: report.ok, missing });
  };

  // Once per form open — keyed on the game, and forgotten again when the form
  // closes, so reopening the same game after a walk through the list checks
  // afresh. The demo promises zero backend calls and has no caches to probe.
  //
  // Not before the landing has settled: a cold `/feedbacks/<coachee>/<record>`
  // parses to the form view with no game, so the games list auto-selects its
  // first entry while the record is still being fetched — and the check ran
  // for that game, pulling the PDF chunk and writing a log row, on a screen
  // that then showed a filed, locked record.
  //
  // Keyed on the language as well: the report's rows are worded when it is
  // made, so after a toggle the pill and the hint switched with `t` while the
  // panel kept the other language until "Erneut prüfen". A re-run is cheap —
  // what the cache holds is skipped — and it keeps the panel open.
  useEffect(() => {
    const formOpen = landingSettled && feedbackSubView === 'feedbackForm' && !!selectedGameId && !openFeedbackId;
    if (!formOpen) { offlineCheckedForRef.current = ''; return; }
    const checkFor = `${selectedGameId}:${formData.lang}`;
    if (isDemoMode() || offlineCheckedForRef.current === checkFor) return;
    const sameGame = offlineCheckedForRef.current.startsWith(`${selectedGameId}:`);
    offlineCheckedForRef.current = checkFor;
    if (!sameGame) setOfflineDetailsOpen(false);
    void runOfflineReadyCheck();
  }, [landingSettled, feedbackSubView, selectedGameId, openFeedbackId, formData.lang]);

  // A worker that takes the page over AFTER the check ran leaves the panel
  // saying "reload the page once" to a coach who has, and nothing ever asks
  // again — the check runs on form open and on the pill, and neither happens
  // by itself. The one event that says the answer changed is this one.
  const runOfflineCheckRef = useRef(runOfflineReadyCheck);
  runOfflineCheckRef.current = runOfflineReadyCheck;
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const onControllerChange = () => {
      // Only where a report is on screen to correct; a controllerchange on the
      // games list is nobody's business.
      if (offlineCheckedForRef.current) void runOfflineCheckRef.current();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    return () => navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
  }, []);

  // Once per session, as soon as the first load is through: the same check,
  // run for the whole app rather than one form. The branded spinner stands for
  // "the app is being loaded onto this phone", and this is what makes that
  // true — games, coachees, settings, the dashboard and the report builder are
  // all on the device before the coach walks into a gym with no signal. What
  // the cache already holds is skipped, so a warm phone pays next to nothing.
  const offlineWarmedRef = useRef(false);
  useEffect(() => {
    if (offlineWarmedRef.current || booting || !landingSettled || isOffline) return;
    if (!rcAuth.rcName || isDemoMode()) return;
    offlineWarmedRef.current = true;
    void runOfflineCheckRef.current();
  }, [booting, landingSettled, isOffline, rcAuth.rcName]);

  // The installed app keeps the coach's whole slice on the device, not only
  // what a form happened to open: on launch and whenever the network comes
  // back, the reads the offline check lists, the prior goals of every coachee
  // on the coach's own games in the next 30 days, and every document on the
  // shelf. A coach who opens the app at home walks into any gym with all of it.
  const nativePreloadRef = useRef<() => Promise<void>>(async () => {});
  nativePreloadRef.current = async () => {
    const report = await runOfflineCheck({
      lang: formData.lang, warm: true, loadPdf: loadPdfBuilder, apiUrls: offlineApiUrls(formData.lang === 'DE'),
    });
    const today = todayKey();
    const until = shiftDayKey(today, 30);
    const coacheeIds = new Set<string>();
    for (const game of eligibleGamesRef.current) {
      const day = dayKey(game.date);
      if (!day || day < today || day > until || !isMyGame(game, rcAuth, rcKnownIds)) continue;
      if (game.firstCoacheeId) coacheeIds.add(game.firstCoacheeId);
      if (game.secondCoacheeId) coacheeIds.add(game.secondCoacheeId);
    }
    for (const id of coacheeIds) await loadPriorGoals(id).catch(() => {});
    await storeAllDocs();
    clientLog.info('native.preload', 'offline slice refreshed', {
      ok: report.ok, coachees: coacheeIds.size, games: eligibleGamesRef.current.length,
    });
  };
  useEffect(() => {
    if (!IS_NATIVE || isDemoMode() || !landingSettled || !rcAuth.rcId) return;
    let running = false;
    const preload = () => {
      if (running || !navigator.onLine) return;
      running = true;
      void nativePreloadRef.current().catch(() => {}).finally(() => { running = false; });
    };
    // After the games list has had its own chance to load: the prior goals
    // are picked from it.
    const timer = window.setTimeout(preload, 5_000);
    window.addEventListener('online', preload);
    return () => { window.clearTimeout(timer); window.removeEventListener('online', preload); };
  }, [landingSettled, rcAuth.rcId]);

  const [backendNotice, setBackendNotice] = useState('');
  /** The filed observation being opened from a Home row, while its records
   *  load — the row shows a spinner in place of its eye. */
  const [openingDone, setOpeningDone] = useState<string | null>(null);
  const openingDoneRef = useRef<string | null>(null);
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);
  // Admin via the admin-console session or the in-app database login: keeps
  // the unrestricted RC picker and may open any RC's detail. Plain RC sessions
  // act only as themselves (the server enforces this too).
  const isPrivileged = rcAuth.isAdminSession || adminAuthenticated;
  // Identity that owns any outbox item created now — a queued submission is only
  // ever sent back under this same identity, never a different coach's.
  const outboxOwnerId = rcAuth.rcId || (isPrivileged ? 'admin' : 'anon');

  // ── Notizblock ────────────────────────────────────────────────────────
  // The coach's private pages (src/lib/notebook.ts). The engine is a module;
  // React only mirrors what it emits. Owner from a ref, so the flushes that
  // run on pagehide read the LIVE identity, never the one a render captured.
  const [padOpen, setPadOpen] = useState(false);
  useEffect(() => {
    document.body.dataset.festive = feedbackSubView === 'coachees' && listTab === 'home' && !padOpen && !festiveOff ? 'on' : '';
  }, [feedbackSubView, listTab, padOpen, festiveOff]);
  // The Options sheet behind the bottom nav (language, admin, calendar, log out, Load draft).
  const [optionsOpen, setOptionsOpen] = useState(false);
  /** The coach's own signature, kept by the server from their last filed
   *  report (23.10.2026): a new form starts with it in the coach's box. */
  const [savedRcSig, setSavedRcSig] = useState<SavedRcSignature>({ enabled: true, data: '' });
  const [savedRcSigBusy, setSavedRcSigBusy] = useState(false);
  /** Games the coach took the kept signature off, for this visit: the coach
   *  signs the visit, so it is per game, both referees' reports at once. */
  const [rcSigDropped, setRcSigDropped] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    if (!rcAuth.rcId || isDemoMode()) { setSavedRcSig({ enabled: true, data: '' }); return; }
    let live = true;
    // Failing is harmless: the coach signs by hand, as before.
    void getSavedRcSignature().then((kept) => { if (live) setSavedRcSig(kept); }).catch(() => {});
    return () => { live = false; };
  }, [rcAuth.rcId]);
  const toggleSavedRcSig = async () => {
    if (savedRcSigBusy) return;
    const de = formData.lang === 'DE';
    const next = !savedRcSig.enabled;
    if (!next && !(await confirmDialog({
      title: de ? 'Unterschrift nicht mehr merken?' : 'Stop remembering your signature?',
      message: de
        ? 'Die gemerkte Unterschrift wird gelöscht, und neue Formulare beginnen wieder ohne. Bereits gesendete Feedbacks bleiben, wie sie sind.'
        : 'The remembered signature is deleted, and new forms start without it again. Feedback already sent stays as it is.',
      confirmLabel: de ? 'Nicht mehr merken' : 'Stop remembering',
      cancelLabel: de ? 'Abbrechen' : 'Cancel',
      lang: formData.lang,
    }))) return;
    setSavedRcSigBusy(true);
    try {
      setSavedRcSig(await setSavedRcSignatureEnabled(next));
      toast.success(next
        ? (de ? 'Deine Unterschrift wird ab dem nächsten gesendeten Feedback gemerkt.' : 'Your signature is remembered from the next feedback you send.')
        : (de ? 'Unterschrift gelöscht. Sie wird nicht mehr gemerkt.' : 'Signature deleted. It is no longer remembered.'));
    } catch (error) {
      toast.error(de ? `Konnte nicht gespeichert werden: ${error instanceof Error ? error.message : String(error)}` : `Could not be saved: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setSavedRcSigBusy(false);
    }
  };
  const padOpenRef = useRef(false);
  padOpenRef.current = padOpen;
  const [padPages, setPadPages] = useState<NotebookPage[]>([]);
  const [padStatus, setPadStatus] = useState<PadSyncStatus>(notebookSync.currentStatus());
  const [padFull, setPadFull] = useState<boolean>(() => { try { return localStorage.getItem('svrz_pad_full') === '1'; } catch { return false; } });
  const padOwnerRef = useRef(outboxOwnerId);
  padOwnerRef.current = outboxOwnerId;
  // ONE effect for configure and stop: StrictMode mounts, cleans up and mounts
  // again in dev, and two separate effects would leave the engine stopped.
  useEffect(() => {
    notebookSync.configure({ getOwner: () => padOwnerRef.current, onStatus: setPadStatus, onPages: setPadPages });
    return () => notebookSync.stop();
  }, []);
  // Browser-level fullscreen on the DOCUMENT, never on the sheet: a fullscreen
  // element sits alone on the top layer, and the toasts and confirm dialogs
  // mount at the root (UiHost) — a fullscreened panel would hide its own
  // delete confirm. Where the API is missing (iPhone Safari, the installed
  // PWA) the layout-level mode is the whole feature.
  const enterBrowserFullscreen = () => {
    try { if (document.fullscreenEnabled && !document.fullscreenElement) void document.documentElement.requestFullscreen().catch(() => {}); } catch { /* unsupported */ }
  };
  const leaveBrowserFullscreen = () => {
    try { if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); } catch { /* unsupported */ }
  };
  const padFullRef = useRef(padFull);
  padFullRef.current = padFull;
  const closeNotebook = useCallback(() => {
    setPadOpen(false);
    void notebookSync.flushNow();
    // Only when the PAD is what asked for fullscreen. The form has a toggle of
    // its own now, and a coach who opens the notebook mid-form and closes it
    // again must come back to the screen they were working on.
    if (padFullRef.current) leaveBrowserFullscreen();
  }, []);
  const openNotebook = () => {
    setPadOpen(true);
    void notebookSync.refresh();
    if (padFull) enterBrowserFullscreen();
  };
  const togglePadFull = () => {
    const next = !padFull;
    setPadFull(next);
    try { localStorage.setItem('svrz_pad_full', next ? '1' : '0'); } catch { /* private mode — this session only */ }
    if (next) enterBrowserFullscreen(); else leaveBrowserFullscreen();
  };
  // The form is a sheet to fill in, and on a laptop it is filled in better with
  // the window and the whole width given to it. Two separate preferences: the
  // browser's fullscreen (Esc leaves it without telling us, hence the listener
  // — the button must never claim a state the browser is not in), and our own
  // column width, which the device remembers and a phone never needs, where the
  // sheet already fills the screen.
  const canFullscreen = typeof document !== 'undefined' && document.fullscreenEnabled;
  const [docFull, setDocFull] = useState(false);
  useEffect(() => {
    const sync = () => setDocFull(!!document.fullscreenElement);
    sync();
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  const toggleDocFull = () => {
    if (document.fullscreenElement) leaveBrowserFullscreen(); else enterBrowserFullscreen();
  };
  /** The column every block of the form page is measured by — the toolbar, the
   *  sheet, and the signature, Beilagen and send blocks under it; one name
   *  keeps them from drifting apart. The tool uses the whole window
   *  (2026-09-25), but the form itself is a sheet of A4 again from `md` up
   *  (2026-10-22): a criteria row 2000 px long is not read as one line. A
   *  phone is narrower than that and is left exactly as it was. */
  const sheetWidth = feedbackSubView === 'feedbackForm' ? 'md:max-w-[210mm]' : 'max-w-none';
  const [showEmptyFormModal, setShowEmptyFormModal] = useState(false);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  /** The document open in the reader, or null. */
  const [readerDoc, setReaderDoc] = useState<UsefulDoc | null>(null);
  const [docsOffline, setDocsOffline] = useState({ stored: 0, total: 0, missingBytes: 0 });
  // "Nützliche Infos & Dokumente": every section folds, closed by default, and
  // the ones a coach opened stay open on this device. A search looks through
  // titles, notes and badges and opens whatever matches.
  const [docsOpen, setDocsOpen] = useState<string[]>(() => {
    try { const v = JSON.parse(localStorage.getItem('svrz_docs_open') || '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; }
  });
  useEffect(() => { try { localStorage.setItem('svrz_docs_open', JSON.stringify(docsOpen)); } catch {} }, [docsOpen]);
  const [docsQuery, setDocsQuery] = useState('');
  // The same search in the form's "Dokumente beilegen" list.
  const [attachQuery, setAttachQuery] = useState('');
  // Both look inside the PDFs this device holds, not only at the titles.

  // A reader opened from a hit lands on its page with the term searched.
  const [readerJump, setReaderJump] = useState<{ query: string; page: number } | null>(null);
  const [storingDocs, setStoringDocs] = useState(0);
  // Re-run when more PDFs land on the device: they can now be searched inside.
  const docsText = useDocTextSearch(docsQuery, USEFUL_DOCS, docsOffline.stored);
  const attachText = useDocTextSearch(attachQuery, ATTACHABLE_DOCS, docsOffline.stored);

  // The small SVRZ letters are kept once the app is idle, so the coach who
  // opens one in a gym with no signal still gets it. The two rulebooks — 12.5 MB
  // between them — are not something to spend somebody's data plan on without
  // being asked, so those wait for the button below the card.
  useEffect(() => {
    if (isDemoMode()) return;
    prefetchSmallDocs();
    void storedState().then(setDocsOffline);
  }, []);

  const saveDocsOffline = useCallback(async () => {
    setStoringDocs(0.0001);
    // The reader's own code counts as part of "offline": documents in the
    // cache and no renderer to open them with would be a cruel joke in a gym
    // with no signal.
    void import('./components/PdfReader').catch(() => { /* warmed on the next open */ });
    await storeAllDocs((done, total) => setStoringDocs(done / total));
    setStoringDocs(0);
    setDocsOffline(await storedState());
  }, []);
  const [icalInfo, setIcalInfo] = useState<IcalSubscription | null>(null);
  const [icalError, setIcalError] = useState('');
  const [icalCopied, setIcalCopied] = useState(false);
  const [icalSrBusy, setIcalSrBusy] = useState(false);
  // Fetched when the dialog opens rather than on load — nobody pays for a
  // feature they never open. Re-runs on a language switch because the event
  // texts inside the feed follow the language the link was taken in.
  useEffect(() => {
    if (!showCalendarModal) return;
    let cancelled = false;
    setIcalError('');
    getIcalSubscription(formData.lang)
      .then(info => { if (!cancelled) setIcalInfo(info); })
      .catch(err => { if (!cancelled) setIcalError(err instanceof Error ? err.message : String(err)); });
    return () => { cancelled = true; };
  }, [showCalendarModal, formData.lang]);
  /** Turn the coach's own SR-Spiele on or off in the feed. Writes the setting
   *  server-side and takes the fresh counts back, so an already-subscribed
   *  calendar changes on its next refresh — nobody has to re-add the link. */
  const toggleIcalSrGames = async (next: boolean) => {
    setIcalSrBusy(true);
    setIcalError('');
    try {
      setIcalInfo(await getIcalSubscription(formData.lang, false, next));
    } catch (err) {
      setIcalError(err instanceof Error ? err.message : String(err));
    } finally {
      setIcalSrBusy(false);
    }
  };
  // Mints a new token and drops the old one. The confirm dialog is not
  // ceremony: the links already handed out are in other people's calendar apps,
  // and those simply stop updating with no error anyone will notice.
  const [icalRotating, setIcalRotating] = useState(false);
  const regenerateIcalUrl = async () => {
    const de = formData.lang === 'DE';
    const ok = await confirmDialog({
      title: de ? 'Neuen Link erzeugen?' : 'Generate a new link?',
      message: de
        ? 'Der bisherige Link hört auf zu funktionieren. Kalender, die ihn abonniert haben, aktualisieren sich nicht mehr und müssen neu abonniert werden.'
        : 'The current one stops working. Calendars subscribed to it will no longer update and have to subscribe again.',
      confirmLabel: de ? 'Neu erzeugen' : 'Regenerate',
      cancelLabel: de ? 'Abbrechen' : 'Cancel',
      tone: 'danger',
      lang: formData.lang,
    });
    if (!ok) return;
    setIcalRotating(true);
    setIcalError('');
    try {
      setIcalInfo(await getIcalSubscription(formData.lang, true));
      toast.success(de ? 'Neuer Kalender-Link erzeugt.' : 'New calendar link generated.', { lang: formData.lang });
    } catch (err) {
      // The error stays inline under the field — toasting it too would say the
      // same thing twice.
      setIcalError(err instanceof Error ? err.message : String(err));
    } finally {
      setIcalRotating(false);
    }
  };
  const copyIcalUrl = async () => {
    if (!icalInfo) return;
    try {
      await navigator.clipboard.writeText(icalInfo.url);
      setIcalCopied(true);
      window.setTimeout(() => setIcalCopied(false), 2000);
    } catch {
      // Clipboard access denied (or no secure context). The URL sits in a
      // selectable field right there, so there is nothing to recover from.
    }
  };
  const [sigModalOpen, setSigModalOpen] = useState(false);
  const sigModalOpenRef = useRef(false);
  sigModalOpenRef.current = sigModalOpen;
  const [sigSlug, setSigSlug] = useState('');
  /** The phone hand-off could not start (offline, or the server said no):
   *  the dialog says signing on a phone is not available, and the pad works. */
  const [sigRelayFailed, setSigRelayFailed] = useState(false);
  /** The form the open dialog signs, captured when it opened, so a save can
   *  never land on another form than the one it was opened for. The referee
   *  signs to acknowledge the discussion, the coach for what the form says;
   *  both use the same pad and the same QR hand-off to a phone. `draft` is
   *  that form's half-drawn signature as it stood at the open: the dialog
   *  reads its strokes once, at mount, so it is taken here and not read from
   *  sigDraftsRef during a render. */
  const [sigFor, setSigFor] = useState<{ gameId: string; role: string; target: 'referee' | 'rc'; key: string; draft?: SigStroke[] } | null>(null);
  /** Half-drawn signatures per form, so a close nobody chose (a Back swipe, a
   *  navigation, the dialog unmounting) does not cost the ink: reopening the
   *  same form brings it back. Memory only — half a signature on disk helps
   *  nobody. Keyed per visit for the coach, per role for the referee. */
  const sigDraftsRef = useRef(new Map<string, SigStroke[]>());
  /** Bumped on every open and close: a startSignature answer, or a poll's
   *  answer from the phone, that arrives after its dialog closed or another
   *  one opened is ignored. */
  const sigOpenSeqRef = useRef(0);
  /** The phone link handed out per signature slot (sigDraftKey), kept on this
   *  device until it brings a signature back, the coach signs here, or the
   *  report is filed. A referee signs from a link sent by WhatsApp hours after
   *  the dialog closed (24.11.2026): watched only while the dialog was open, and
   *  replaced by a fresh link on every open, that signature reached the server
   *  and never the form. Older than a signed session lives there (7 days) →
   *  dropped on the next write. Storage blocked: this page's memory only. */
  const [sigPending, setSigPendingMap] = useState<Record<string, { slug: string; at: number }>>(() => {
    try {
      const v = JSON.parse(localStorage.getItem('svrz_sig_pending') || '{}');
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    } catch { return {}; }
  });
  const setSigPending = (key: string, slug: string | null) => setSigPendingMap((prev) => {
    const now = Date.now();
    const next: Record<string, { slug: string; at: number }> = {};
    for (const [k, v] of Object.entries(prev) as [string, { slug: string; at: number }][]) if (k !== key && now - Number(v?.at) < 7 * 24 * 60 * 60 * 1000) next[k] = v;
    if (slug) next[key] = { slug, at: now };
    try { localStorage.setItem('svrz_sig_pending', JSON.stringify(next)); } catch { /* see above */ }
    return next;
  });
  /** Bumped by updateSignature; see the comment there for why a token and not a
   *  direct call. Batched with the form update, so the effect that watches it
   *  runs on the commit that contains the signature. */
  const [sigFlushToken, setSigFlushToken] = useState(0);
  const sigSignerName = (target: 'referee' | 'rc') =>
    target === 'rc' ? (formData.meta.rc || '') : formData.meta.srName;
  const updateSignature = (data: string, target: 'referee' | 'rc') => {
    setFormData(prev => (target === 'rc'
      ? { ...prev, rcSignature: data }
      // Ink from the referee answers the refusal: the two never stand together.
      : { ...prev, signature: data, results: data ? { ...prev.results, refereeRefusedSignature: '' } : prev.results }));
    // The coach signs the visit, not one of its forms. On a game where both
    // referees are coachees that is one person signing once, not the same
    // signature collected twice — so it reaches the other role's form too.
    if (target === 'rc') {
      setDualFormData(prev => ({
        '1. SR': prev['1. SR'] ? { ...prev['1. SR'], formData: { ...prev['1. SR'].formData, rcSignature: data } } : null,
        '2. SR': prev['2. SR'] ? { ...prev['2. SR'], formData: { ...prev['2. SR'].formData, rcSignature: data } } : null,
      }));
    }
    // A captured signature cannot be retyped — it must not sit in a debounce
    // window waiting for the next keystroke that may never come, and it is the
    // one thing a lost device makes genuinely unrecoverable.
    //
    // Bumped, not called: the flush refs are assigned during RENDER, so calling
    // them here would commit the form exactly as it was BEFORE the signature —
    // React does not apply a setState synchronously inside an event handler.
    // The effect below runs on the render that actually carries the ink.
    setSigFlushToken((n) => n + 1);
  };

  const canShareLink = typeof navigator !== 'undefined' && !!navigator.share;
  /**
   * Hand the signing link to the referee instead of holding a QR code up at
   * them — the faster route when both are packing up. It goes to the referee's
   * own phone, and often by message after the hall: the link stays this form's
   * (sigPending) until it brings a signature back, so a referee who signs that
   * evening still lands on the right form.
   */
  const shareSignatureLink = async (slug: string) => {
    const url = signUrlFor(slug);
    const lang = formData.lang;
    try {
      if (navigator.share) { await navigator.share({ title: t.sigShareLink, url }); return; }
      await navigator.clipboard.writeText(url);
      toast.success(t.sigLinkCopied, { lang });
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;   // the coach closed the sheet
      // Clipboard access can be refused outright (permissions, an insecure
      // context). The QR beside this button never needs either, so point at it
      // rather than leaving a dead end.
      toast.error(lang === 'DE'
        ? 'Link konnte nicht kopiert werden. Bitte den QR-Code verwenden.'
        : 'Could not copy the link. Please use the QR code.', { lang });
    }
  };

  const sigDraftKey = (gameId: string, role: string, target: 'referee' | 'rc') =>
    (target === 'rc' ? `${gameId}|rc` : `${gameId}|${role}|referee`);
  const closeSignatureDialog = () => {
    sigOpenSeqRef.current += 1;
    setSigModalOpen(false);
  };
  const openSignatureModal = async (target: 'referee' | 'rc') => {
    const seq = ++sigOpenSeqRef.current;
    const key = sigDraftKey(selectedGameId, formData.role, target);
    setSigFor({ gameId: selectedGameId, role: formData.role, target, key, draft: sigDraftsRef.current.get(key) });
    setSigModalOpen(true); setSigSlug(''); setSigRelayFailed(false);
    // Offline there is no phone to relay through; say so at once instead of
    // waiting for a request that cannot answer. The pad works either way.
    if (isOffline && !isDemoMode()) { setSigRelayFailed(true); return; }
    try {
      // The link from an earlier open may already be on the referee's phone:
      // it stays the live one for as long as the server still has it.
      const pending = sigPending[key]?.slug;
      if (pending && await getSignatureSession(pending).then(() => true, () => false)) {
        if (seq === sigOpenSeqRef.current) setSigSlug(pending);
        return;
      }
      const who = target === 'rc'
        ? `${formData.lang === 'DE' ? 'Referee Coach' : 'Referee Coach'} ${sigSignerName('rc')}`.trim()
        : `${formData.role} ${formData.meta.srName}`.trim();
      const context = [formData.meta.mannschaften, formData.meta.liga, who].filter(Boolean).join(' · ');
      const started = await startSignature(context, sigSignerName(target));
      if (seq === sigOpenSeqRef.current) { setSigSlug(started.slug); if (!isDemoMode()) setSigPending(key, started.slug); }
    } catch { if (seq === sigOpenSeqRef.current) setSigRelayFailed(true); }
  };
  const saveSignatureHere = (data: string, stats: SignatureSaveStats) => {
    const target = sigFor;
    if (!target || !data) return;
    const de = formData.lang === 'DE';
    // The form under the dialog is not the one it was opened for (the
    // navigation effect below closes the dialog on a switch, so this is the
    // belt to its braces). The ink stays as that form's draft.
    if (target.gameId !== selectedGameId || (target.target === 'referee' && target.role !== formData.role)) {
      closeSignatureDialog();
      toast.error(de
        ? 'Ein anderes Formular ist offen. Die Unterschrift bleibt aufbewahrt: im richtigen Formular erneut öffnen.'
        : 'The form changed. The signature is kept: open it again on the right form.', { lang: formData.lang });
      return;
    }
    sigDraftsRef.current.delete(target.key);
    updateSignature(data, target.target);
    // Closed at once: the ink is on the form already. The dialog used to wait
    // for the copy below, which in a gym took up to a minute (22.10.2026) — the
    // coach tapped again, and every extra tap sent the same signature into a
    // 409. The copy only tells a phone that scanned the QR it is done; its
    // answer was never read.
    closeSignatureDialog();
    // Counts only, to calibrate the palm rule on real iPads: never a
    // coordinate, never the image.
    clientLog.info('sig.saved', 'signature saved on this device', { target: target.target, ...stats });
    if (sigSlug) void submitSignatureSession(sigSlug, data, sigSignerName(target.target)).catch(() => { /* see above */ });
    // Signed here: a phone signing the old link later must not replace this one.
    setSigPending(target.key, null);
  };
  /** Closing with nothing worth keeping, or after an explicit "Verwerfen". */
  const discardSignature = () => {
    if (sigFor) sigDraftsRef.current.delete(sigFor.key);
    closeSignatureDialog();
  };
  const [downloadingEmptyForm, setDownloadingEmptyForm] = useState(false);
  const [manualUploadCoachee, setManualUploadCoachee] = useState<Coachee | null>(null);
  const [manualUploadSubmitting, setManualUploadSubmitting] = useState(false);
  const [manualUploadNotice, setManualUploadNotice] = useState('');

  const t = UI_STRINGS[formData.lang] || UI_STRINGS.DE;
  const selectedGame = eligibleGames.find((game) => game.id === selectedGameId) ?? null;
  const gameHas2SR = !!(selectedGame?.secondReferee);
  const dualMode = gameHas2SR && observationTarget === 'both';

  const adjustSectionsFor2SR = (sections: typeof SECTIONS_1SR_DE, has2SR: boolean) =>
    sections.map(section => ({
      ...section,
      items: section.items.map(item => {
        if (!has2SR) {
          if (item.id === '1sr-prep-3') {
            return { ...item, label: item.label.includes('Schreiber')
              ? 'Absprache mit Schreiber (Aufgabenteilung)'
              : 'Briefing with scorer (division of tasks)' };
          }
          if (item.id === '1sr-tech-5') {
            return { ...item, label: item.label.includes('Schreiber')
              ? 'Zusammenarbeit mit Schreiber'
              : 'Cooperation with scorer' };
          }
        }
        return item;
      }),
    }));

  useEffect(() => {
    document.documentElement.lang = formData.lang === 'DE' ? 'de' : 'en';
    document.title = formData.lang === 'DE' ? 'SR-Coaching Plattform' : 'Referee Coaching Platform';
  }, [formData.lang]);

  // ── URL ↔ view sync ────────────────────────────────────────────────
  // State → URL. pushState, so each view becomes a Back step — except the two
  // changes that are not views: swapping the referee inside one form, and
  // paging the calendar. Those REPLACE the entry. A Back that stepped
  // 2. SR → 1. SR → previous screen would first re-enter the other half's
  // form, and re-entering is what re-initialises it: with IndexedDB blocked
  // the stash in dualFormData is all there is, and that step wiped it.
  //
  // The token a selection is written as is remembered while its row is on
  // the list, and reused once the row is gone. The list moves under an open
  // screen: a poll answers without the game (the Börse swapped the coachee
  // off it, the nightly sync dropped it, an admin edited it) while the form
  // and the work in it stay on screen; a roster refresh after an outbox
  // flush can drop the coachee whose games are open. Read off the list at
  // that moment the token would flip from the number to the record id — the
  // bar holding one shape, the state emitting the other, and neither
  // resolvable any more — and the sync effect below would PUSH the new shape
  // as a junk Back entry, one that Back then lands on, cannot resolve,
  // answers with "nicht gefunden" and closes the form over. So the emitted
  // token does not change while the selection stands; a selection that was
  // never on the list keeps the record id, as before.
  const rememberedCoacheeTokenRef = useRef<{ id: string; token: string } | null>(null);
  const rememberedGameTokenRef = useRef<{ id: string; token: string } | null>(null);
  /** The token for `id`: `fresh` when its row is on the list (and remembered
   *  for later), the remembered one when the row has left, the id itself
   *  when there is nothing to remember. */
  const stickyToken = (ref: MutableRefObject<{ id: string; token: string } | null>, id: string, fresh: string | null): string => {
    if (fresh !== null) { ref.current = { id, token: fresh }; return fresh; }
    return ref.current?.id === id ? ref.current.token : id;
  };
  /** The record id a URL token stands for when the list cannot say: the
   *  remembered token (or the id) of the selection whose row has left the
   *  list — so `/form/2345678/1sr` in the bar is still the form on screen
   *  after the game is gone. `undefined` for a token nobody remembers. */
  const rememberedIdOf = (ref: MutableRefObject<{ id: string; token: string } | null>, token: string): string | undefined => {
    const t = token.trim();
    const kept = ref.current;
    return kept && t && (t === kept.token || t === kept.id) ? kept.id : undefined;
  };
  const selectedCoacheeRow = selectedCoacheeId ? coachees.find((c) => c.id === selectedCoacheeId) : undefined;
  const currentRoute: AppRoute = {
    subView: feedbackSubView,
    listTab,
    // The coachee is addressed by their SV number once the row is linked to
    // the register, by the record id until then (coacheeUrlToken): a licence
    // number outlives the season's row, so the link a coach mails in April
    // still names the same person in September. A selection whose row is not
    // on the roster keeps the token it was last written as (above).
    coacheeId: selectedCoacheeId
      ? stickyToken(rememberedCoacheeTokenRef, selectedCoacheeId, selectedCoacheeRow ? coacheeUrlToken(selectedCoacheeRow) : null)
      : null,
    feedbackId: openFeedbackId,
    // A form still being written names its game and half. A FILED one is
    // addressed by its record instead — routeToPath prefers the feedback id.
    // The game is addressed by its match number (gameUrlToken): the number
    // on the sheet is what the coach, the referee and the commission call the
    // game by, and it is what a link in a mail should read. The record id
    // stays for a manual game, a blank number and a number two games share;
    // a selection whose game is not on the list keeps the token it was last
    // written as (above).
    gameId: feedbackSubView === 'feedbackForm' && !openFeedbackId && selectedGameId
      ? stickyToken(rememberedGameTokenRef, selectedGameId, selectedGame ? gameUrlToken(selectedGame, eligibleGames) : null)
      : null,
    role: formData.role,
    gamesView: gameViewMode,
    // The month rides along only when it is not the one the grid opens on
    // anyway, so an ordinary tap does not produce a URL full of today.
    month: monthKey(calendarMonth) === monthKey(thisMonth()) ? null : monthKey(calendarMonth),
  };
  const currentPath = routeToPath(currentRoute);
  /** The part of a route that IS a view. Same key, different URL → replace.
   *
   *  A coachee token is resolved to its record id before the compare: the
   *  address bar may hold `/games/c1` (an old link, a bookmark from before
   *  the SV number was written there) while the state emits `/games/90003`
   *  for the very same list. Read as strings those are two views, and the
   *  sync effect below would PUSH the new shape on top of the old — a junk
   *  Back entry that lands on the same screen. Read through the roster they
   *  are one view, so the effect replaces, and the bar simply shows the
   *  current shape (canonicalised, no Back step). The first sync and a
   *  popstate already replace on their own; this is the backstop for a
   *  render that settles after the popstate flag's tick has passed. A token
   *  nobody answers to is the selection when it is the one the selection
   *  was written as before its row left the list (rememberedIdOf); any
   *  other stays as it is, and two such are compared as written.
   *
   *  The game token the same way, through the eligible list: `/form/g1/1sr`
   *  in the bar and `/form/2345678/1sr` from the state are one form. */
  const historyKeyOf = (r: AppRoute) => routeToPath({
    ...r,
    coacheeId: r.coacheeId
      ? (resolveCoacheeToken(r.coacheeId, coachees, seasonStartYear)?.row.id ?? rememberedIdOf(rememberedCoacheeTokenRef, r.coacheeId) ?? r.coacheeId)
      : null,
    gameId: r.gameId
      ? (resolveGameToken(r.gameId, eligibleGames, seasonStartYear)?.id ?? rememberedIdOf(rememberedGameTokenRef, r.gameId) ?? r.gameId)
      : null,
    role: null,
    month: null,
  });
  const didSyncPathRef = useRef(false);
  /** Set by popstate: whatever the state settles on after Back/Forward must
   *  REPLACE the entry just landed on, never push. A push there is how Back
   *  onto a route the app rewrites (a game no longer on the list, say) bounced
   *  straight back to where it came from, and Back could never get past it. */
  const replaceAfterPopRef = useRef(false);
  useEffect(() => {
    if (!landingSettled) return;
    if (isForeignPath(window.location.pathname)) return; // main.tsx is switching roots
    const url = window.location.pathname + window.location.search;
    if (url !== currentPath) {
      const urlKey = historyKeyOf(parsePath(window.location.pathname, window.location.search, true));
      // The very first sync only names the landing view — it must not become a
      // Back step of its own (Back from the landing tab should leave the app).
      const push = didSyncPathRef.current
        && !replaceAfterPopRef.current
        && urlKey !== historyKeyOf(currentRoute);
      if (push) window.history.pushState(null, '', currentPath);
      else window.history.replaceState(null, '', currentPath);
    }
    didSyncPathRef.current = true;
    replaceAfterPopRef.current = false;
    // currentPath is a pure function of currentRoute; it is the dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPath, landingSettled]);

  // URL → state, for Back/Forward. Registered once; the handler only calls
  // setters and refs, so it needs no fresh render values.
  useEffect(() => {
    const onPop = () => {
      if (isForeignPath(window.location.pathname)) return;
      // A Back that parses to the view already on screen changes no state the
      // effect above watches; the sheet still has to go.
      if (padOpenRef.current) closeNotebook();
      const r = parsePath(window.location.pathname, window.location.search, true);
      replaceAfterPopRef.current = true;
      // Consumed by the sync effect above when the state changes; cleared here
      // when it does not (an entry that parses to the view already on screen),
      // so the flag cannot linger and swallow the next real navigation's step.
      setTimeout(() => { replaceAfterPopRef.current = false; }, 0);
      setFeedbackSubView(r.subView);
      setListTab(r.listTab);
      if (r.listTab === 'games' && !r.coacheeId && r.subView === 'coachees') {
        setGameViewMode(r.gamesView);
        setCalendarMonth(monthFromKey(r.month));
      }
      // Back onto a different coachee's list or observation has to fetch it —
      // the state on screen belongs to whoever we are stepping away from. Same
      // for a form: the game and half come off the URL, not off the screen.
      // Both after the plain setters, because a route that cannot be honoured
      // ("not found") lands on a list instead, and that must be the last word.
      if (r.coacheeId) void openDeepLinkRef.current(r);
      else if (r.gameId) openGameRouteRef.current(r.gameId, r.role);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Android app: a notification tap names a page; open it (after the popstate
  // listener above, which does the opening).
  useEffect(() => watchNotificationTaps(), []);

  // A landing URL that names a coachee — `/games/<sv|id>`, `/feedbacks/<sv|id>/…`.
  // Nothing is on screen yet and the roster has not arrived, so the open waits
  // for it, once: the token is only a token until the roster says whose it
  // is — and until the season is the admin's rather than the local guess
  // (seasonSettled), because the token is resolved against the season's
  // rows and nothing orders /api/coachees before /api/settings. If the
  // bootstrap finishes with an empty roster the link is answered anyway,
  // with "not found", rather than waiting for a list that is never coming.
  const deepLinkOpenedRef = useRef(false);
  useEffect(() => {
    if (deepLinkOpenedRef.current || !initialRoute.coacheeId) return;
    if ((coachees.length === 0 || !seasonSettled) && booting) return;
    deepLinkOpenedRef.current = true;
    void openDeepLink(initialRoute).finally(() => setLandingSettled(true));
    // openDeepLink is rebuilt every render; the ref above is what guards it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coachees, booting, seasonSettled]);

  // First-run bootstrap. Every screen's data is requested in ONE parallel batch
  // on mount — not chained, and not deferred until its tab is opened — so no
  // page can be reached before its own request was even started. Runs once:
  // language is a pure client-side concern and must not refetch anything.
  useEffect(() => {
    if (!hasPocketBaseConfig()) {
      setBackendNotice(t.pbMissing);
      setBooting(false);
      return;
    }
    setBackendNotice('');
    // Everything that does not depend on the season starts at once. The three
    // that DO — overview, the Home dashboard and the calendar — wait for
    // settings to say which season, and only for that: settings is one small
    // request, so they still overlap the rest.
    //
    // They used to launch immediately off the locally guessed season, and the
    // guess is usually wrong (the stored preference is deleted after the first
    // successful load, leaving a client-side calculation the admin default
    // routinely disagrees with). Both then ran a second time when the real
    // season arrived — two extra round trips per cold start, and a dashboard
    // that showed the wrong season's numbers until the rerun landed.
    const seasonReady = loadSettings({ claimSeason: true });
    void Promise.allSettled([
      refreshGames(),
      refreshCoachees(),
      refreshRcPeople(),
      refreshAdminAuthStatus(),
      seasonReady.then((season) => {
        // The Home dashboard and the RC Overview tab read the same overview
        // endpoint — fetch it once and share the promise. The calendar is
        // season-scoped on the server too, so it waits for the season as well.
        const overview = refreshRcOverview(season);
        return Promise.all([overview, loadHome(overview, season), refreshCalendarGames(season, { keepNotice: true })]);
      }),
    ]).then(() => setBooting(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedGame) {
      return;
    }
    // A reopened observation is a snapshot of what was filed. Refilling its meta
    // from today's game record would show a since-corrected score and a level
    // the coachee has since been promoted to — and "PDF herunterladen" would
    // then produce a document that disagrees with the one the coachee received.
    const srName = getRefereeForRole(selectedGame, formData.role);
    // The coachee on the observed slot, by the id the server resolved for the
    // game's season (SV number first — so VolleyManager's "Kevin León Peña de
    // los Santos" reaches the "Kevin Peña" row the moment either carries the
    // number). This used to be a private sorted-words fold of the printed
    // name against the roster, which found nobody for exactly that referee
    // and left Niveau and Gruppe empty on the form and in the PDF. The
    // lookup reads this season's rows only: a referee coached last season
    // and not this one leaves Niveau and Gruppe blank to type rather than
    // riding last season's into this season's PDF.
    const onSlot = roster.onSlot(selectedGame, formData.role);
    // Fall back to the navigated-from coachee only if they aren't the *other*
    // referee of this game.
    const otherRole: SlotRole = formData.role === '1. SR' ? '2. SR' : '1. SR';
    const otherId = roster.idOnSlot(selectedGame, otherRole);
    const navigatedFrom = coachees.find((c) => c.id === selectedCoacheeId);
    const coachee = onSlot ?? (navigatedFrom && navigatedFrom.id !== otherId ? navigatedFrom : undefined);
    // Set for a filed record too: the send dialog and a reopened send name
    // this person, and returning before this kept the last fresh form's
    // referee (12.12: one referee's report offered to go to another).
    setObservedCoacheeId(coachee?.id ?? '');
    if (openFeedbackId) {
      return;
    }
    const has2SR = !!selectedGame.secondReferee;
    setFormData((prev) => ({
      ...prev,
      sections: adjustSectionsFor2SR(prev.sections, has2SR),
      meta: {
        ...prev.meta,
        spielNr: selectedGame.matchNo || prev.meta.spielNr,
        liga: (selectedGame.league || prev.meta.liga).replace('♂', 'M').replace('♀', 'D'),
        datum: formatDisplayDate(selectedGame.date) || prev.meta.datum,
        ort: shortenLocation(selectedGame.location) || prev.meta.ort,
        mannschaften: [selectedGame.homeTeam, selectedGame.awayTeam].filter(Boolean).join(' - '),
        // Once the coach has unlocked and corrected the score, the game's copy
        // must not win — a role toggle re-runs this refill, and letting
        // game_result overwrite here silently reverted their correction.
        ergebnis: resultUnlocked ? prev.meta.ergebnis : (selectedGame.game_result || prev.meta.ergebnis),
        srName: srName || prev.meta.srName,
        srNiveau: metaNiveau(coachee) || registerNiveau(selectedGame, formData.role) || prev.meta.srNiveau,
        gruppe: normalizeCoacheeGroup(coachee?.groups) || prev.meta.gruppe,
        rc: rcAuth.rcName || selectedGame.assignedRc || prev.meta.rc,
      },
    }));
  }, [selectedGameId, selectedGame?.assignedRc, formData.role, coachees, roster, selectedCoacheeId, openFeedbackId]);

  // The previous coach's goals for this referee, fetched for a FRESH
  // observation only: a reopened record is its own document, and the goals
  // it carries are its own. Cleared the moment the form is about someone
  // else, so the panel never shows one referee's goals over another's name.
  // Waits for the landing to settle like formOpen does: a deep link to a
  // filed record starts on the form view before the record has arrived, and
  // that gap looks exactly like a fresh observation from here.
  useEffect(() => {
    setPriorGoals(null);
    setPriorGoalsOlderOpen(false);
    if (!landingSettled || feedbackSubView !== 'feedbackForm' || openFeedbackId || !selectedGameId || !observedCoacheeId) return;
    const gen = beginLoad('priorGoals');
    loadPriorGoals(observedCoacheeId)
      .then((r) => { if (isCurrentLoad('priorGoals', gen)) setPriorGoals(r); })
      // Nothing to hand on is the common case and a failed fetch looks the
      // same; the form must not depend on it.
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [landingSettled, feedbackSubView, openFeedbackId, selectedGameId, observedCoacheeId]);

  const updateMeta = (key: keyof typeof formData.meta, value: string) => {
    setFormData(prev => ({
      ...prev,
      meta: { ...prev.meta, [key]: value }
    }));
    // The score belongs to the match, not to a referee. With two referees the
    // coach types it into whichever form happens to be open, so keep the
    // stashed one in step — otherwise switching back restores the stale score.
    if (key === 'ergebnis') mirrorErgebnisToStash(value);
  };

  const mirrorErgebnisToStash = (value: string) => {
    setDualFormData(prev => {
      const withErgebnis = (stored: typeof prev['1. SR']) => stored && ({
        ...stored,
        formData: { ...stored.formData, meta: { ...stored.formData.meta, ergebnis: value } },
      });
      return { '1. SR': withErgebnis(prev['1. SR']), '2. SR': withErgebnis(prev['2. SR']) };
    });
  };

  const updateRating = (sectionIdx: number, itemIdx: number, columnRating: string) => {
    setFormData(prev => {
      const newSections = [...prev.sections];
      const newItems = [...newSections[sectionIdx].items];
      const currentRating = newItems[itemIdx].rating;
      
      let nextRating = '';
      if (currentRating === columnRating) {
        nextRating = columnRating + '+';
      } else if (currentRating === columnRating + '+') {
        nextRating = columnRating + '-';
      } else if (currentRating === columnRating + '-') {
        nextRating = '';
      } else {
        nextRating = columnRating;
      }

      newItems[itemIdx] = { ...newItems[itemIdx], rating: nextRating };
      newSections[sectionIdx] = { ...newSections[sectionIdx], items: newItems };
      return { ...prev, sections: newSections };
    });
  };

  const updateResult = (key: keyof typeof formData.results, value: string) => {
    setFormData(prev => ({
      ...prev,
      results: { ...prev.results, [key]: prev.results[key] === value ? '' : value }
    }));
  };

  // Every load runs under a per-resource generation token. A response from a
  // superseded load (season switch, manual refresh, a second click) is dropped
  // instead of racing the newer one into state.
  const reqGen = useRef<Record<string, number>>({});
  const beginLoad = (key: string) => (reqGen.current[key] = (reqGen.current[key] ?? 0) + 1);
  const isCurrentLoad = (key: string, gen: number) => reqGen.current[key] === gen;
  // `${rcName}|${season}` whose summary fetch has already been started, so the
  // RC-detail effect never re-runs a request that is in flight or has failed.
  const rcSummaryAttemptRef = useRef<string | null>(null);

  // The connectivity listener is registered once and keeps the closures of that
  // first render forever. Reading the selection through a ref means a flush
  // triggered hours later still sees which game is actually open, instead of
  // the empty string it was at mount — which used to make the "nothing selected
  // yet" branch below fire and silently swap the half-filled form's game.
  const selectedGameIdRef = useRef(selectedGameId);
  selectedGameIdRef.current = selectedGameId;
  // Same reason: the flush itself (and the loadHome inside it) must be this
  // render's, not the mount render's, or a flush reloads the season that was
  // current when the tab opened.
  const flushOutboxNowRef = useRef<() => Promise<void>>(async () => {});
  const flushDraftNowRef = useRef<() => Promise<void>>(async () => {});
  /** The identity the work on screen belongs to. Without it the identity flip
   *  ALONE would re-run the autosave effect and re-stamp the outgoing coach's
   *  ratings and signatures under the incoming coach's key — a report filed as B
   *  over A's ink. (`switchRc()` does not reload the page; it does unmount App,
   *  which is why the park timer needs cancelling in the unmount cleanup.) */
  const draftOwnerRef = useRef('');
  /** Set synchronously while a game's drafts are being read, so the debounced
   *  autosave cannot write the blank form over the draft it is about to load. */
  const draftLoadingRef = useRef('');
  /** Read synchronously so the games-list auto-select cannot claim the
   *  selection before a resume lands on top of it. A game named in the URL
   *  wins over the session hint: `/form/<game>/…` is the coach's explicit ask,
   *  the hint only says what this tab happened to be on. The URL's half is a
   *  TOKEN — the match number, or a record id from an older link — and the
   *  drafts are keyed by record id; the boot below resolves it against the
   *  eligible list once that has arrived (urlGameRecordId). Until then only
   *  its truthiness is read. */
  const autoResumeRef = useRef<string>(initialRoute.gameId || resumeHint());
  /** Set once the URL's game has been opened (or answered with "not found"),
   *  so neither of the two paths that can open it does so twice. */
  const urlGameOpenedRef = useRef(false);
  const didBootDraftsRef = useRef(false);
  /** Draft syncs run one after another (see runDraftSync), never side by side. */
  const draftSyncChainRef = useRef<Promise<unknown>>(Promise.resolve());
  /** The game whose form is on screen, or has edits not yet committed — the
   *  one a sync must leave alone: the coach is working on it right now. */
  const openDraftGameRef = useRef('');
  /** The game whose work the form holds in memory, on screen or not. Every
   *  flush path writes that memory back, so a sync that changes this game's
   *  copy also has to clear it (clearFormInMemoryRef). */
  const memoryDraftGameRef = useRef('');
  const clearFormInMemoryRef = useRef<() => void>(() => {});
  /** A switch to the other half that is still reading that half's draft
   *  (loadStoredHalf): `<game>|<role>|<n>`, or '' when none is. */
  const halfLoadRef = useRef('');
  /** What the sync pass reads of the form on screen, as of the last render:
   *  whether a commit is still pending, and which half is showing. */
  const draftUnsavedRef = useRef(false);
  /** The game whose form is showing and could hold a draft — with work in it
   *  or still blank, unlike openDraftGameRef. */
  const formGameRef = useRef('');
  const formRoleRef = useRef<'1. SR' | '2. SR'>('1. SR');
  /** When the open form was last replaced by a copy from another device, per
   *  game — the brake on two devices handing one form back and forth. */
  const formReloadsRef = useRef<Map<string, number[]>>(new Map());
  /** Per record key, the form as it stood once a copy from another device was
   *  put on screen: 'pending' until the first record is built from it. While
   *  the form still holds that, the copy keeps its own stamp (buildDraftRecords). */
  const reloadBaseRef = useRef<Map<string, DraftRecord | 'pending'>>(new Map());
  const syncOwnerRef = useRef('');
  const syncDraftsRef = useRef<() => void>(() => {});
  const parkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const parkImmediatelyRef = useRef<() => void>(() => {});

  const refreshGames = async () => {
    if (!hasPocketBaseConfig()) {
      setBackendNotice(t.pbMissing);
      return;
    }
    const gen = beginLoad('games');
    setLoadingGames(true);
    setBackendNotice('');
    try {
      const seq = gamesPatchSeq.current;
      const games = await loadEligibleGames();
      if (!isCurrentLoad('games', gen)) return;
      // Applied even when a take or hand-back landed meanwhile — at boot or
      // after a filing, dropping it would leave the list empty or stale — and
      // then read once more, so the patch is back on screen from the server.
      setEligibleGames(games);
      if (gamesPatchSeq.current !== seq) void syncGamesQuietly();
      // A pending draft resume gets to choose the game; auto-selecting the first
      // one here would claim the selection before the restore lands on top.
      if (games.length > 0 && !selectedGameIdRef.current && !autoResumeRef.current) {
        setSelectedGameId(games[0].id);
      }
    } catch (error) {
      if (!isCurrentLoad('games', gen)) return;
      const reason = error instanceof Error ? error.message : String(error);
      setBackendNotice(localizeRuntimeError(reason, formData.lang));
    } finally {
      if (isCurrentLoad('games', gen)) setLoadingGames(false);
    }
  };

  // Fills the "assign a coach" picker; a failure just leaves it empty.
  const refreshRcPeople = async () => {
    const gen = beginLoad('rcPeople');
    try {
      const people = await listRefereeCoachPeople();
      if (isCurrentLoad('rcPeople', gen)) setRcPeople(people);
    } catch { /* picker stays empty */ }
  };

  // Not a screen of its own any more — the admin console at #/admin has its own
  // login. What the app still needs from it is the one bit isPrivileged reads:
  // whether this browser carries an admin session.
  const refreshAdminAuthStatus = async () => {
    const gen = beginLoad('adminAuth');
    try {
      const status = await getAdminAuthStatus();
      if (!isCurrentLoad('adminAuth', gen)) return;
      setAdminAuthenticated(status.authenticated);
    } catch {
      if (!isCurrentLoad('adminAuth', gen)) return;
      setAdminAuthenticated(false);
    }
  };

  const refreshCoachees = async () => {
    if (!hasPocketBaseConfig()) {
      setBackendNotice(t.pbMissing);
      return;
    }
    const gen = beginLoad('coachees');
    setLoadingCoachees(true);
    setBackendNotice('');
    try {
      const items = await listCoachees();
      if (!isCurrentLoad('coachees', gen)) return;
      setCoachees(items);
    } catch (error) {
      if (!isCurrentLoad('coachees', gen)) return;
      const reason = error instanceof Error ? error.message : String(error);
      setBackendNotice(localizeRuntimeError(reason, formData.lang));
    } finally {
      if (isCurrentLoad('coachees', gen)) setLoadingCoachees(false);
    }
  };

  // Personal dashboard for the logged-in RC: counters from the overview row,
  // upcoming + missing games from their own coachee summary. Takes the overview
  // promise from the caller when one is already in flight, so the dashboard and
  // the RC Overview tab never issue the same request twice.
  // `seasonOverride` exists for the mount batch: it runs before the settings
  // answer has reached state, so the season it must load for is only available
  // as a value, not from `seasonStartYear`.
  // 4.4.10 SR-Spiel: the coach's own games — the ones they whistled next to a
  // coachee — and the short Rückmeldung the rule asks for instead of a full
  // observation. Loaded with the dashboard because that is the only screen that
  // asks for one; a coach with no such game this season never sees any of it.
  const [myRcGames, setMyRcGames] = useState<MyRcGame[]>([]);
  const [rcNoteGame, setRcNoteGame] = useState<MyRcGame | null>(null);
  const [rcNoteText, setRcNoteText] = useState('');
  // Infoschreiben 7.3: the pair may have agreed to swap 1. and 2. SR.
  const [rcNoteSwapped, setRcNoteSwapped] = useState(false);
  const [rcNoteSaving, setRcNoteSaving] = useState(false);
  const [rcNoteError, setRcNoteError] = useState('');

  // A Rückmeldung still waiting in the device's queue shows as written, so the
  // row stops asking for one — after a reload as much as right after "Senden".
  const withQueuedNotes = (rows: MyRcGame[], queued: Pick<QueuedRcNote, 'gameId' | 'note' | 'rolesSwapped'>[]): MyRcGame[] => rows.map((r) => {
    const q = queued.find((item) => item.gameId === r.gameId);
    if (!q || (r.note && !r.note.pending)) return r;
    return {
      ...r,
      note: {
        id: '', gameId: r.gameId, rcId: rcAuth.rcId ?? '', rcName: rcAuth.rcName ?? '', rcRole: r.rcRole,
        coacheeId: r.coacheeId, coacheeName: r.coacheeName, coacheeRole: r.coacheeRole,
        note: q.note, submittedAt: new Date().toISOString(), rolesSwapped: q.rolesSwapped,
        matchNo: r.matchNo, league: r.league, gameDate: r.gameDate, teams: r.teams, pending: true,
      },
    };
  });

  // Send the queued ones whenever this coach is here and the network is.
  useEffect(() => {
    const ownerId = rcAuth.rcId;
    if (!ownerId || isDemoMode()) return;
    const flush = () => {
      if (!navigator.onLine || queuedRcNotes(ownerId).length === 0) return;
      void flushRcNotes(ownerId, (item) => submitRcGameNote(item), {
        onSent: (_item, filed) => setMyRcGames((rows) => rows.map((r) => (r.gameId === filed.gameId ? { ...r, note: filed } : r))),
        onDropped: (item, error) => {
          clientLog.warn('rcnote.dropped', 'queued SR-Spiel Rückmeldung refused by the server', { gameId: item.gameId, error: String(error) });
          setMyRcGames((rows) => rows.map((r) => (r.gameId === item.gameId && r.note?.pending ? { ...r, note: null } : r)));
          toast.error(formData.lang === 'DE'
            ? 'Eine offline gespeicherte Rückmeldung wurde vom Server abgelehnt. Bitte erneut erfassen.'
            : 'A feedback saved offline was refused by the server. Please write it again.', { lang: formData.lang });
        },
      });
    };
    flush();
    window.addEventListener('online', flush);
    return () => window.removeEventListener('online', flush);
  }, [rcAuth.rcId]);

  const openRcNote = (game: MyRcGame) => {
    setRcNoteGame(game);
    setRcNoteText(game.note?.note ?? '');
    setRcNoteSwapped(game.note?.rolesSwapped === true);
    setRcNoteError('');
  };

  const saveRcNote = async () => {
    if (!rcNoteGame) return;
    const text = rcNoteText.trim();
    if (!text) return;
    setRcNoteSaving(true);
    setRcNoteError('');
    try {
      const filed = await submitRcGameNote({ gameId: rcNoteGame.gameId, note: text, season: seasonStartYear, rolesSwapped: rcNoteSwapped });
      // Patch in place rather than re-fetching: the list is one request behind
      // a dashboard reload anyway, and the row has to stop asking immediately.
      setMyRcGames((rows) => rows.map((r) => (r.gameId === filed.gameId ? { ...r, note: filed } : r)));
      setRcNoteGame(null);
    } catch (error) {
      // No network: keep it on the device and send it when the app is back
      // online (noteQueue.ts), instead of losing the text with the dialog.
      const queued = isNetworkFailure(error) && !!rcAuth.rcId && queueRcNote({
        submissionKey: crypto.randomUUID(), ownerId: rcAuth.rcId, gameId: rcNoteGame.gameId,
        note: text, season: seasonStartYear, rolesSwapped: rcNoteSwapped,
      });
      if (queued) {
        const game = rcNoteGame;
        setMyRcGames((rows) => withQueuedNotes(rows, [{ gameId: game.gameId, note: text, rolesSwapped: rcNoteSwapped }]));
        setRcNoteGame(null);
        toast.info(formData.lang === 'DE'
          ? 'Offline gespeichert. Die Rückmeldung wird gesendet, sobald du wieder online bist.'
          : 'Saved offline. The feedback will be sent as soon as you are back online.', { lang: formData.lang });
      } else {
        setRcNoteError(error instanceof Error ? error.message : String(error));
      }
    } finally {
      setRcNoteSaving(false);
    }
  };

  // Whose dashboard, for which season, is on screen. A failed background
  // refresh (a 5xx or 401 while the backend restarts, which the SW read-cache
  // does not cover) keeps those numbers; only a failed load for another coach
  // or season clears them.
  const homeKeyRef = useRef<string | null>(null);
  const loadHome = async (overviewInFlight?: Promise<RcOverviewEntry[]>, seasonOverride?: number) => {
    const myName = rcAuth.rcName;
    if (!myName) { homeKeyRef.current = null; setHomeData(null); return; }
    const gen = beginLoad('home');
    const season = seasonOverride ?? seasonStartYear;
    void refreshSwitchRequests();
    // This request also covers the RC detail view for the logged-in coach —
    // claim it so the detail effect below doesn't fetch the same thing again.
    rcSummaryAttemptRef.current = `${myName}|${season}`;
    setHomeLoading(true);
    try {
      const [overview, summary, rcGames] = await Promise.all([
        overviewInFlight ?? loadRcOverview(season),
        // By name, as always: the API pins a coach's request to their
        // session whatever the URL says, so the id would decide nothing
        // here — and the name keeps the PWA cache entry Home had before the
        // ids, where a changed URL would blank the first offline open.
        loadrcCoachSummary(myName, season),
        // Never allowed to take the dashboard down with it: a coach whose
        // SR-Spiele cannot be read still needs their counters and their games.
        loadMyRcGames(season).catch(() => [] as MyRcGame[]),
      ]);
      if (!isCurrentLoad('home', gen)) return;
      setMyRcGames(withQueuedNotes(rcGames, rcAuth.rcId ? queuedRcNotes(rcAuth.rcId) : []));
      // My own row, by id — the overview names every coach by their roster id.
      // The name is the fallback for a session that has none.
      const myRow = overview.find((r) => samePerson({ id: r.id, name: r.fullName }, { id: rcAuth.rcId ?? '', name: myName }, rcKnownIds));
      const byDate = (a: rcCoachSummaryGame, b: rcCoachSummaryGame) => a.gameDate.localeCompare(b.gameDate);
      // The summary is per coachee, so a game with two coachees on the whistle
      // arrives twice and Home listed the same appointment twice — while the
      // "planned" counter beside it, which the server counts per game, said one
      // less. Collapse to one row per game and name both referees on it.
      const perGame = (games: rcCoachSummaryGame[]): HomeGame[] => {
        const byId = new Map<string, HomeGame>();
        for (const g of games) {
          // Without an id there is nothing to merge on — keep the row as it is
          // rather than folding unrelated games together under an empty key.
          const key = g.gameId || `${g.gameDate}|${g.teams}|${g.refereeName}`;
          const seen = byId.get(key);
          if (!seen) {
            byId.set(key, { ...g, refs: g.refereeName ? [{ name: g.refereeName, role: g.refereeRole || '' }] : [] });
            continue;
          }
          if (g.refereeName && !(seen.refs ?? []).some((r) => r.name === g.refereeName)) {
            seen.refs = [...(seen.refs ?? []), { name: g.refereeName, role: g.refereeRole || '' }];
          }
          // "No coachee on this game" only holds if it holds for every entry.
          if (!g.noCoachee) seen.noCoachee = false;
          if (!seen.result && g.result) seen.result = g.result;
        }
        return [...byId.values()];
      };
      const nextGames = perGame(summary.flatMap((cs) => cs.plannedGames)).sort(byDate);
      const missingGames = perGame(summary.flatMap((cs) => cs.outstandingGames)).sort(byDate);
      const done = myRow?.done ?? summary.reduce((n, cs) => n + cs.doneFeedbacks.length, 0);
      // Observations already filed, newest first — shown at the bottom of Home.
      // The whole row as the summary sends it — the marks, the hall, the
      // record's ids — plus whose it is.
      const doneList: HomeDone[] = summary
        .flatMap((cs) => cs.doneFeedbacks.map((fb) => ({
          ...fb, coacheeName: cs.coacheeName, coacheeId: cs.coacheeId,
        })))
        .sort((a, b) => (b.submittedAt || b.gameDate).localeCompare(a.submittedAt || a.gameDate));
      setHomeData({
        done,
        planned: myRow?.planned ?? nextGames.length,
        outstanding: myRow?.outstanding ?? missingGames.length,
        nextGames,
        missingGames,
        doneList,
      });
      homeKeyRef.current = `${myName}|${season}`;
      // Same payload the RC detail view needs — hand it over so opening that
      // tab is instant instead of triggering an identical fetch.
      setrcCoachSummaryData(summary);
      setRcSummaryKey(`${myName}|${season}`);
      // Every filed observation in the list, onto the device while there is
      // a network: a tap on one in a gym with no signal opens the stored copy.
      if (!isDemoMode()) void warmFiledObservations(doneList, listCoacheeFeedbacks);
    } catch {
      if (isCurrentLoad('home', gen) && homeKeyRef.current !== `${myName}|${season}`) setHomeData(null);
      // The claim above covers the RC detail view too; holding it after a
      // failure would block that view from ever loading this session.
      if (rcSummaryAttemptRef.current === `${myName}|${season}`) rcSummaryAttemptRef.current = null;
    } finally {
      if (isCurrentLoad('home', gen)) setHomeLoading(false);
    }
  };

  const refreshRcOverview = async (seasonOverride?: number): Promise<RcOverviewEntry[]> => {
    const gen = beginLoad('rcOverview');
    setRcOverviewLoading(true);
    try {
      const data = await loadRcOverview(seasonOverride ?? seasonStartYear);
      if (isCurrentLoad('rcOverview', gen)) setRcOverviewData(data);
      return data;
    } catch {
      if (isCurrentLoad('rcOverview', gen)) setRcOverviewData([]);
      return [];
    } finally {
      if (isCurrentLoad('rcOverview', gen)) setRcOverviewLoading(false);
    }
  };

  // Open on the first section that actually has games.
  const pickRcDetailTab = (data: rcCoachSummary[]) => {
    const has = (pick: (cs: rcCoachSummary) => unknown[]) => data.some((cs) => pick(cs).length > 0);
    setRcDetailTab(has((cs) => cs.plannedGames) ? 'planned' : has((cs) => cs.outstandingGames) ? 'outstanding' : 'done');
  };

  const loadRcSummary = async (rcRef: string) => {
    const gen = beginLoad('rcSummary');
    setrcCoachSummaryLoading(true);
    setRcCoachSummaryFailed(false);
    try {
      const data = await loadrcCoachSummary(rcRef, seasonStartYear);
      if (!isCurrentLoad('rcSummary', gen)) return;
      setrcCoachSummaryData(data);
      setRcSummaryKey(`${rcRef}|${seasonStartYear}`);
    } catch {
      if (!isCurrentLoad('rcSummary', gen)) return;
      setrcCoachSummaryData([]);
      setRcSummaryKey(null);
      setRcCoachSummaryFailed(true);
      // Release the claim, or one flaky fetch makes the RC detail say "no data"
      // for the rest of the session — a network blip presented as an empty
      // season, with no retry control anywhere on the screen.
      rcSummaryAttemptRef.current = null;
    } finally {
      if (isCurrentLoad('rcSummary', gen)) setrcCoachSummaryLoading(false);
    }
  };

  // Overview / summary / dashboard are season-scoped on the server, so a season
  // switch re-fetches exactly that slice — in parallel, and only on a real
  // change (the initial values come from the mount bootstrap). Declared before
  // the RC-detail effect below so loadHome can claim the summary fetch first.
  const loadedSeasonRef = useRef(seasonStartYear);
  useEffect(() => {
    if (loadedSeasonRef.current === seasonStartYear) return;
    loadedSeasonRef.current = seasonStartYear;
    const overview = refreshRcOverview();
    void loadHome(overview);
    void refreshCalendarGames(undefined, { keepNotice: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seasonStartYear]);

  // Selecting an RC — by click, by deep link (#/rc/Name) or via Back — drives
  // the detail view. One place decides whether a fetch is needed, so no path
  // can double-load and none can leave the view without data.

  // Track connectivity; flush the outbox when we come back online.
  useEffect(() => {
    // A logout that never reached the server is retried the moment there is a
    // network, so the session really is revoked rather than merely hidden.
    const goOnline = () => { setIsOffline(false); void settlePendingLogout(); void flushOutboxNowRef.current(); void notebookSync.refresh(); };
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    void refreshOutboxCount();
    if (navigator.onLine) void flushOutboxNowRef.current();
    return () => { window.removeEventListener('online', goOnline); window.removeEventListener('offline', goOffline); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Taking a game (or giving one back) moves it in or out of a coach's planned
  // list, which Home reads from the server. Without this the dashboard kept the
  // figures it loaded with, and the game only showed up after a page reload.
  // Both the old and the new holder count, so handing a game back refreshes too.
  const refreshAfterAssignment = (...affected: Array<{ id?: string; name?: string } | undefined>) => {
    const me = { id: rcAuth.rcId ?? '', name: rcAuth.rcName ?? '' };
    if ((me.id || me.name) && affected.some((ref) => ref && samePerson({ id: ref.id ?? '', name: ref.name ?? '' }, me, rcKnownIds))) {
      // One overview request feeds both the counters and the dashboard.
      const overview = refreshRcOverview();
      void loadHome(overview);
    } else if (rcOverviewData.length > 0) {
      void refreshRcOverview();
    }
  };

  // Refetch the games in the background: no skeleton, no cleared notice, no
  // change to what is selected. Used by the freshness poll below and after a
  // rejected assignment, where the list on screen is provably behind.
  //
  // Latest-wins against the local patches: a take, a hand-back or a pushed
  // assignment bumps `gamesPatchSeq`, and a list that was read before one of
  // those landed is dropped rather than put over it (a desktop click in an
  // unfocused window fires the focus sync right before the PATCH, and the far
  // bigger list answer can arrive after it). A request that arrives while one
  // is in flight is not dropped either — the one in flight may have been
  // served before the import it is about — it runs again once that one is
  // done, so the follow-up reads committed data.
  const gamesSyncInFlight = useRef(false);
  const gamesSyncAgain = useRef(false);
  const gamesPatchSeq = useRef(0);
  const syncGamesQuietly = async () => {
    if (!hasPocketBaseConfig()) return;
    if (gamesSyncInFlight.current) { gamesSyncAgain.current = true; return; }
    gamesSyncInFlight.current = true;
    try {
      const seq = gamesPatchSeq.current;
      const gen = reqGen.current.games ?? 0;
      const games = await loadEligibleGames();
      if (gamesPatchSeq.current === seq && (reqGen.current.games ?? 0) === gen) setEligibleGames(games);
      else gamesSyncAgain.current = true;
    } catch {
      // A failed background refresh is not news — the list simply stays as it is.
    } finally {
      gamesSyncInFlight.current = false;
      if (gamesSyncAgain.current) {
        gamesSyncAgain.current = false;
        void liveHandlersRef.current.syncGamesQuietly();
      }
    }
  };

  // The row as the coach asked for it, before the server has answered. Bumping
  // gamesPatchSeq retires any list read already out: it was read before this.
  // Returns the row as it was, for rollBackAssignment.
  const optimisticAssignment = (gameId: string, rcName: string, rcId: string) => {
    const before = eligibleGames.find((g) => g.id === gameId);
    gamesPatchSeq.current++;
    setEligibleGames((prev) => prev.map((g) => g.id === gameId ? { ...g, assignedRc: rcName, assignedRcId: rcId } : g));
    return before;
  };
  // Only this row, and only if it still shows what we put there: a live push may
  // have named the real holder while the request was out, and that is the truth.
  const rollBackAssignment = (gameId: string, before: EligibleGame | undefined, rcName: string, rcId: string) => {
    gamesPatchSeq.current++;
    setEligibleGames((prev) => prev.map((g) => g.id === gameId && g.assignedRc === rcName && (g.assignedRcId ?? '') === rcId
      ? { ...g, assignedRc: before?.assignedRc ?? '', assignedRcId: before?.assignedRcId ?? '' }
      : g));
  };

  // Answers whether the take landed: a late take mails the referees right
  // after, and a mail about a game the server just refused must not go out.
  const applyRcAssignment = async (gameId: string, rcName: string, previous?: { id?: string; name?: string }): Promise<boolean> => {
    try {
      // Both halves: the id is what decides whose the game is, the name is
      // what an API older than the id reads.
      const rcId = rcAuth.rcId ?? '';
      // The row shows the take at once; a refusal puts it back (below). The
      // late-take mail and the planned-games refresh still wait for the answer.
      const before = optimisticAssignment(gameId, rcName, rcId);
      try {
        await assignRcToGame(gameId, { assignedRc: rcName, assignedRcId: rcId });
      } catch (err) {
        rollBackAssignment(gameId, before, rcName, rcId);
        throw err;
      }
      refreshAfterAssignment(previous, { id: rcId, name: rcName });
      return true;
    } catch (err) {
      // The server refuses to hand over a game somebody else holds (409). That
      // answer only ever reaches a screen that was already out of date, so the
      // row is corrected in the same breath as the message. A toast, not the
      // notice under the list: on a phone the list runs on for screens below
      // the tapped row, and the refusal never came into view (2026-10-14).
      toast.error(localizeRuntimeError(err instanceof Error ? err.message : String(err), formData.lang), { lang: formData.lang });
      void syncGamesQuietly();
      return false;
    }
  };

  // Coachees on this game who have already been observed this season. A second
  // look is a legitimate thing to plan, so this never blocks the assignment —
  // it just makes sure it is a decision and not something discovered afterwards.
  // Not when the last report asked for that second look in this role (or in
  // any): then this game is the visit it asked for, and "already observed"
  // questioned the very thing the coach wrote down (Luca, 2026-11-03). In the
  // other role it still asks, and says which role the report wanted.
  const observedCoacheesOnGame = (game: EligibleGame) => {
    const seen = new Set<string>();
    const out: Array<{ name: string; count: number; plannedBy?: string; plannedOn?: string; askedRole?: TargetRole; onRole?: TargetRole }> = [];
    for (const role of ['1. SR', '2. SR'] as const) {
      const c = roster.onSlot(game, role);
      if (!c) continue;
      const name = c.full_name || getRefereeForRole(game, role);
      if (seen.has(c.id)) continue;
      const onRole: TargetRole = role === '1. SR' ? '1SR' : '2SR';
      const asked = askedVisitRole(c);
      const askedHere = !!c.observation_status?.hasFurtherObservationNeeded && (!asked || asked === onRole);
      const count = askedHere ? 0 : observationCount(c);
      // A booking on ANOTHER game counts as coverage too: two coaches taking
      // the same coachee in the same week is the duplicate nobody notices,
      // because neither observation has been filed yet.
      const booked = plannedObsByCoachee.get(c.id);
      const elsewhere = booked && booked.game.id !== game.id ? booked : undefined;
      if (count === 0 && !elsewhere) continue;
      seen.add(c.id);
      out.push({ name, count, plannedBy: elsewhere?.rc, plannedOn: elsewhere?.game.date, ...(count > 0 && asked ? { askedRole: asked, onRole } : {}) });
    }
    return out;
  };

  // The coach's own held games, as the double-game rule reads them: who, when,
  // and which coachees they watch there (a handed-over one is no longer theirs).
  const myHeldRefs = useMemo(() => eligibleGames
    .filter((g) => g.assignedRc && isMyGame(g, rcAuth, rcKnownIds))
    .map((g) => ({
      rc: { id: g.assignedRcId ?? '', name: g.assignedRc ?? '' },
      date: g.date,
      coacheeIds: (['1. SR', '2. SR'] as const)
        .map((role) => roster.idOnSlot(g, role))
        .filter((id): id is string => !!id && !(g.handedOver ?? []).includes(id)),
    })), [eligibleGames, rcAuth, rcKnownIds, roster]);
  /** The coachees this coach already watches on the game's Zürich day — free
   *  on this game whatever else they are booked for, the same rule the take
   *  guard applies (tripCoachees, src/lib/doubleGame.ts). */
  const myTrip = (game: EligibleGame) => tripCoachees(
    myHeldRefs, { id: rcAuth.rcId ?? '', name: rcAuth.rcName ?? '' }, game.date, rcKnownIds,
  );

  /**
   * One open booking per coachee (asked 2026-09-30): a game is not takeable
   * while EVERY coachee on it already has one on another game — a held game
   * whose report for them has not been sent. A game with a free coachee
   * beside a booked one stays takeable, for the free one. The server refuses
   * the same take (409); the admin console is where a deliberate second look
   * is set up. The coach's OWN game on the same Zürich day is not a booking
   * against this one — that is a double game, one trip (src/lib/doubleGame.ts).
   */
  const bookingBlocking = (game: EligibleGame): { name: string; rc: string; date: string } | null => {
    let first: { name: string; rc: string; date: string } | null = null;
    let any = false;
    const trip = myTrip(game);
    for (const role of ['1. SR', '2. SR'] as const) {
      const id = roster.idOnSlot(game, role);
      if (!id) continue;
      any = true;
      const booked = plannedObsByCoachee.get(id);
      if (!booked || booked.game.id === game.id || trip.has(id)) return null;
      first ??= { name: roster.onSlot(game, role)?.full_name || getRefereeForRole(game, role), rc: booked.rc, date: booked.game.date };
    }
    return any ? first : null;
  };

  /**
   * Whether a coachee's booking rules this game out for good (asked
   * 2026-10-14): the booking is on an earlier or the same kick-off — a switch
   * only ever brings an observation forward, so
   * nothing can make this game takeable for them. An EARLIER game is not ruled
   * out: it is where the coach asks for the earlier observation. The coach's
   * own game on the same Zürich day is a double game, never a block.
   */
  const bookedBefore = (coacheeId: string, game: EligibleGame): boolean => {
    const booked = plannedObsByCoachee.get(coacheeId);
    if (!booked) return false;
    // The booked game itself: the coach's own stays (the row they just took
    // remains open in front of them, with "Abgeben"); another coach's goes,
    // so a refused take does not leave a dead button behind.
    if (booked.game.id === game.id) return !isMyGame(game, rcAuth, rcKnownIds);
    if (myTrip(game).has(coacheeId)) return false;
    const at = instantOf(game.date);
    const bookedAt = instantOf(booked.game.date);
    if (at == null || bookedAt == null) return true;
    return bookedAt <= at;
  };

  const bookedWhy = (b: { name: string; rc: string; date: string }) => (formData.lang === 'DE'
    ? `${b.name} hat schon eine geplante Beobachtung (${shortDate(b.date)}) durch ${b.rc}. Erst wenn dieser Bericht gesendet oder das Spiel abgegeben ist, kann ein weiteres Spiel übernommen werden.`
    : `${b.name} already has an observation booked (${shortDate(b.date)}) by ${b.rc}. Another game can be taken once that report is sent or the game is given back.`);

  /**
   * A switch this coach could ask for on a blocked game (asked 2026-10-10):
   * a coachee on it whose booking is ANOTHER coach's, on a LATER game — the
   * holder can hand the coachee over to this earlier one. Not on an RC-Spiel,
   * and not when too little time is left for an answer (the server closes a
   * request three hours before kick-off and wants half an hour to answer).
   */
  const switchCandidate = (game: EligibleGame): { name: string; rc: string; date: string } | null => {
    if (game.isRcGame) return null;
    const at = instantOf(game.date);
    if (at == null || at - Date.now() < 3.5 * 60 * 60 * 1000) return null;
    for (const role of ['1. SR', '2. SR'] as const) {
      const id = roster.idOnSlot(game, role);
      if (!id) continue;
      const booked = plannedObsByCoachee.get(id);
      if (!booked || booked.game.id === game.id || isMyGame(booked.game, rcAuth, rcKnownIds)) continue;
      const later = instantOf(booked.game.date);
      if (later == null || later <= at) continue;
      return { name: roster.onSlot(game, role)?.full_name || getRefereeForRole(game, role), rc: booked.rc, date: booked.game.date };
    }
    return null;
  };

  /**
   * Why a game EARLIER than a coachee's booking still cannot be taken, when no
   * switch can be asked for it: the booking is the coach's own (give it back
   * first), or kick-off is too close for a request — then the coach asks the
   * holder directly. Null when no coachee on it is booked on a later game.
   */
  const earlierWhy = (game: EligibleGame): string | null => {
    const at = instantOf(game.date);
    if (at == null) return null;
    const de = formData.lang === 'DE';
    for (const role of ['1. SR', '2. SR'] as const) {
      const id = roster.idOnSlot(game, role);
      if (!id) continue;
      const booked = plannedObsByCoachee.get(id);
      if (!booked || booked.game.id === game.id) continue;
      const later = instantOf(booked.game.date);
      if (later == null || later <= at) continue;
      const name = roster.onSlot(game, role)?.full_name || getRefereeForRole(game, role);
      const date = shortDate(booked.game.date);
      if (isMyGame(booked.game, rcAuth, rcKnownIds)) {
        return de
          ? `Du hast ${name} schon am ${date} geplant. Dieses Spiel ist früher: Gib jenes Spiel ab, dann kannst du dieses übernehmen.`
          : `You already have ${name} booked on ${date}. This game is earlier: give that one back, then you can take this one.`;
      }
      return de
        ? `${name} ist am ${date} bei ${booked.rc} geplant. Dieses Spiel ist früher, für eine Tauschanfrage ist es aber zu knapp vor Anpfiff. Frag ${booked.rc} direkt nach der früheren Beobachtung.`
        : `${name} is booked with ${booked.rc} on ${date}. This game is earlier, but too close to kick-off for a switch request. Ask ${booked.rc} directly for the earlier observation.`;
    }
    return null;
  };

  const askSwitch = async (game: EligibleGame, c: { name: string; rc: string; date: string }) => {
    const de = formData.lang === 'DE';
    const ok = await confirmDialog({
      title: de ? 'Tausch anfragen?' : 'Request a switch?',
      message: de
        ? `${c.name} ist schon am ${shortDate(c.date)} bei ${c.rc} geplant. Du fragst ${c.rc}, ${c.name} an dich zu übergeben, damit du dieses frühere Spiel beobachtest. ${c.rc} muss zustimmen. Bis dahin bleibt alles, wie es ist. Zurückziehen kannst du die Anfrage jederzeit.`
        : `${c.name} is already planned with ${c.rc} on ${shortDate(c.date)}. You ask ${c.rc} to hand ${c.name} over to you, so you observe this earlier game. ${c.rc} has to agree. Until then nothing changes. You can withdraw the request at any time.`,
      confirmLabel: de ? 'Anfrage senden' : 'Send request',
      cancelLabel: de ? 'Abbrechen' : 'Cancel',
    });
    if (!ok) return;
    try {
      await requestSwitch(game.id);
      toast.success(de ? `Anfrage an ${c.rc} gesendet.` : `Request sent to ${c.rc}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    }
  };
  // "Tausch angefragt" takes the request back (asked 2026-10-12) — the same
  // withdrawal as "Zurückziehen" on Home, where the coach may not be looking.
  // The holder was asked by mail and hears of the withdrawal the same way.
  const withdrawSwitch = async (pending: SwitchRequestView) => {
    const de = formData.lang === 'DE';
    const ok = await confirmDialog({
      title: de ? 'Anfrage zurückziehen?' : 'Withdraw the request?',
      message: de
        ? `${pending.holder} beobachtet ${pending.coacheeName} dann wie geplant und bekommt eine E-Mail, dass du die Anfrage zurückgezogen hast.`
        : `${pending.holder} then observes ${pending.coacheeName} as planned and is told by e-mail that you withdrew the request.`,
      confirmLabel: de ? 'Zurückziehen' : 'Withdraw',
      cancelLabel: de ? 'Behalten' : 'Keep it',
    });
    if (!ok) return;
    try {
      await answerSwitch(pending.id, 'cancel');
      toast.success(de ? 'Anfrage zurückgezogen.' : 'Request withdrawn.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    }
  };


  /** "Take game", greyed out, for a coachee who is already booked — same
   *  shape as the taken-by button, so a tap explains itself. Where the
   *  booking is another coach's on a later game it becomes "Tausch anfragen",
   *  and once asked, "Tausch angefragt" — which, tapped, takes it back. */
  const bookedButton = (game: EligibleGame, b: { name: string; rc: string; date: string }, className: string) => {
    const de = formData.lang === 'DE';
    const pending = pendingFor(switchLists, game.id);
    if (pending) {
      return (
        <button
          type="button"
          data-testid="take-switch-pending"
          title={de ? `Bei ${pending.holder} angefragt. Antippen zum Zurückziehen` : `Asked of ${pending.holder}. Tap to withdraw`}
          onClick={(e) => { e.stopPropagation(); void withdrawSwitch(pending); }}
          className={cn(className, 'border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100')}
        >
          {de ? 'Tausch angefragt' : 'Switch requested'}
          <X size={13} aria-hidden="true" className="ml-1 opacity-70" />
        </button>
      );
    }
    const candidate = switchCandidate(game);
    if (candidate) {
      return (
        <button
          type="button"
          data-testid="take-switch"
          title={bookedWhy(candidate)}
          onClick={(e) => { e.stopPropagation(); void askSwitch(game, candidate); }}
          className={cn(className, 'border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100')}
        >
          {de ? 'Tausch anfragen' : 'Request switch'}
        </button>
      );
    }
    const why = earlierWhy(game) ?? bookedWhy(b);
    return (
      <button
        type="button"
        aria-disabled="true"
        data-testid="take-booked"
        title={why}
        onClick={(e) => { e.stopPropagation(); toast.info(why); }}
        className={cn(className, 'cursor-not-allowed border border-stone-200 bg-stone-100 text-stone-400 hover:bg-stone-100')}
      >
        {de ? 'Spiel übernehmen' : 'Take game'}
      </button>
    );
  };

  /**
   * "Take game", greyed out, for a game another coach already holds.
   *
   * Greyed and STILL CLICKABLE — `aria-disabled`, not `disabled`, because a
   * truly disabled button fires no click and can therefore never explain
   * itself. The lists used to solve this by swapping the button for the
   * holder's name, which reads as a label rather than as the reason the action
   * is gone.
   */
  const takenByButton = (holder: string, className: string) => (
    <button
      type="button"
      aria-disabled="true"
      title={formData.lang === 'DE'
        ? `${holder} hat dieses Spiel bereits übernommen`
        : `${holder} already took this game`}
      onClick={(e) => {
        e.stopPropagation();
        toast.info(formData.lang === 'DE'
          ? `${holder} hat dieses Spiel bereits übernommen.`
          : `${holder} already took this game.`);
      }}
      className={cn(className, 'cursor-not-allowed border border-stone-200 bg-stone-100 text-stone-400 hover:bg-stone-100')}
    >
      {formData.lang === 'DE' ? 'Spiel übernehmen' : 'Take game'}
    </button>
  );

  /**
   * "Take game", greyed out, for an RC game: a referee coach is on the whistle
   * next to the coachee, and 4.4.10 says that game gets a Rückmeldung from
   * them, not an observation from a second coach. Same shape as the
   * taken-by button — greyed and still clickable, so it explains itself —
   * and the server refuses the take too, for the one who bypasses the row.
   */
  const rcGameButton = (className: string) => {
    const why = formData.lang === 'DE'
      ? 'RC-Spiel: Hier pfeift ein Referee Coach neben dem Coachee. Es gibt keine Beobachtung, sondern eine Rückmeldung des RC (4.4.10).'
      : 'RC game: a referee coach is whistling next to the coachee. There is no observation here: the coach gives a Rückmeldung instead (4.4.10).';
    return (
      <button
        type="button"
        aria-disabled="true"
        title={why}
        onClick={(e) => { e.stopPropagation(); toast.info(why); }}
        className={cn(className, 'cursor-not-allowed border border-stone-200 bg-stone-100 text-stone-400 hover:bg-stone-100')}
      >
        {formData.lang === 'DE' ? 'Spiel übernehmen' : 'Take game'}
      </button>
    );
  };

  /**
   * The coach's own appointments on the day of a game they are about to take
   * (asked 2026-10-14): observations they already hold, and games they whistle
   * themselves (the SR-Spiele on Home). Never a block — a double game on one
   * day is one trip — but said before the take: amber for the same day, red
   * for a kick-off within two hours either side, which cannot be both watched
   * and whistled or watched twice.
   */
  const sameDayClashes = (game: EligibleGame): SameDayClash[] => {
    const day = dayKey(game.date);
    if (!day) return [];
    const at = instantOf(game.date);
    const near = (date: string) => {
      const t = instantOf(date);
      return at != null && t != null && Math.abs(t - at) <= CLASH_WINDOW_MS;
    };
    const out: SameDayClash[] = [];
    for (const g of eligibleGames) {
      if (g.id === game.id || !g.assignedRc || !isMyGame(g, rcAuth, rcKnownIds)) continue;
      if (dayKey(g.date) !== day) continue;
      out.push({ id: g.id, kind: 'observation', label: gameLabel(g), date: g.date, near: near(g.date) });
    }
    for (const g of myRcGames) {
      if (g.gameId === game.id || dayKey(g.gameDate) !== day) continue;
      if (out.some((o) => o.id === g.gameId)) continue;
      out.push({ id: g.gameId, kind: 'referee', label: gameLabel({ matchNo: g.matchNo, teams: g.teams, date: g.gameDate }), date: g.gameDate, near: near(g.gameDate) });
    }
    return out.sort((a, b) => (instantOf(a.date) ?? 0) - (instantOf(b.date) ?? 0));
  };

  const requestRcAssignment = (game: EligibleGame, rcName: string) => {
    const blocking = rcName ? bookingBlocking(game) : null;
    if (blocking) { toast.info(bookedWhy(blocking)); return; }
    // Clearing an assignment needs no warning — nobody is being observed twice,
    // and nobody is mailed about a coach who is no longer coming.
    const observed = rcName ? observedCoacheesOnGame(game) : [];
    // Past 10:00 the day before, the daily reminder has already run without
    // this game on it. Taking it now informs the referees straight away — a
    // mail in somebody's inbox, so the coach confirms it rather than finding
    // out afterwards.
    const late = !!rcName && takenAfterReminder(game.date);
    const clashes = rcName ? sameDayClashes(game) : [];
    if (observed.length > 0 || late || clashes.length > 0) {
      setTakeNotice({
        gameId: game.id, rcName, rcId: rcAuth.rcId ?? '', previousRc: game.assignedRc, previousRcId: game.assignedRcId,
        label: gameLabel(game), observed, late, clashes,
      });
      return;
    }
    void applyRcAssignment(game.id, rcName, { id: game.assignedRcId, name: game.assignedRc });
  };

  // A confirmed take. When it is a late one, the reminder follows on its heels:
  // the same mail the 10:00 job would have sent, to the same people, the coach
  // in Cc — through the same endpoint as Home's "Erinnerung" button, so the
  // two cannot drift apart. The take stands whatever the mail does; a failed
  // mail is reported as exactly that, not as a failed take.
  const confirmTake = async (notice: NonNullable<typeof takeNotice>) => {
    const taken = await applyRcAssignment(notice.gameId, notice.rcName, { id: notice.previousRcId, name: notice.previousRc });
    if (!taken || !notice.late) return;
    const german = formData.lang === 'DE';
    const lang = german ? 'DE' : 'EN';
    const takenText = german ? `„${notice.label}" übernommen.` : `Took "${notice.label}".`;
    try {
      const res = await sendGameReminder(notice.gameId);
      if (res.suppressed) {
        toast.info(german
          ? `${takenText} Test-Modus ist aktiv: Es wurde keine E-Mail versendet.`
          : `${takenText} Test mode is on: no e-mail was sent.`, { lang });
      } else {
        toast.success(german
          ? `${takenText} Die SR wurden per E-Mail informiert (${res.sent} Empfänger).`
          : `${takenText} The referees were informed by e-mail (${res.sent} recipient(s)).`, { lang });
      }
    } catch (e) {
      const why = localizeRuntimeError(e instanceof Error ? e.message : String(e), formData.lang);
      toast.error(german
        ? `${takenText} Die E-Mail an die SR ging aber nicht raus: ${why}`
        : `${takenText} But the e-mail to the referees did not go out: ${why}`, { lang });
    }
  };

  // Give a taken game back: clears the RC assignment, so the game (and its
  // coachees' other games) reappear in the open games list.
  // Reports whether it went through — the failure path is handled here (inline
  // notice + resync), so a caller that wants to confirm the hand-back cannot
  // tell from a rejection and needs this answer instead.
  const handleUnassignGame = async (gameId: string) => {
    const previous = eligibleGames.find((g) => g.id === gameId);
    try {
      const before = optimisticAssignment(gameId, '', '');
      try {
        await assignRcToGame(gameId, { assignedRc: '', assignedRcId: '' });
      } catch (err) {
        rollBackAssignment(gameId, before, '', '');
        throw err;
      }
      setrcCoachSummaryData((prev) => prev.map((cs) => ({
        ...cs,
        plannedGames: cs.plannedGames.filter((g) => g.gameId !== gameId),
        outstandingGames: cs.outstandingGames.filter((g) => g.gameId !== gameId),
      })));
      refreshAfterAssignment({ id: previous?.assignedRcId, name: previous?.assignedRc });
      return true;
    } catch (err) {
      toast.error(localizeRuntimeError(err instanceof Error ? err.message : String(err), formData.lang), { lang: formData.lang });
      void syncGamesQuietly();
      return false;
    }
  };

  // Whoever takes or gives back a game changes what everyone else may take. The
  // API pushes that out over /api/events, and this applies it the moment it
  // lands: an assignment is patched into the row by id — the payload says who
  // holds it now, so there is nothing to go and ask.
  const [liveConnected, setLiveConnected] = useState(false);
  // The stream is subscribed once per sign-in, so its handler would close over
  // the loaders of THAT render — and loadHome reads the season from its own
  // closure. After the admin's default season arrived, a pushed assignment
  // re-fetched Home for the season the first render guessed. Same idiom as
  // flushOutboxNowRef: the refs always hold this render's functions.
  // `isMine` rides along for the same reason: the roster's ids arrive after
  // the subscription and the check must read the current set.
  const isMine = (game: { assignedRc?: string; assignedRcId?: string }) => isMyGame(game, rcAuth, rcKnownIds);
  // The footer's "Spiele vor …" age is counted from a time the
  // settings call hands over, and that call ran only at start-up: an installed
  // app left open for two days said "2 d ago" over a sync that ran that
  // afternoon (2026-10-17). Only the freshness is taken here — the rest of the
  // settings has its own event.
  const freshnessReadAt = useRef(0);
  const refreshFreshness = async (force = false) => {
    if (!force && Date.now() - freshnessReadAt.current < 300_000) return;
    freshnessReadAt.current = Date.now();
    try { setFreshness((await getSettings()).freshness ?? null); } catch { /* the next one */ }
  };
  const liveHandlersRef = useRef({ loadHome, syncGamesQuietly, loadSettings, refreshFreshness, isMine });
  liveHandlersRef.current = { loadHome, syncGamesQuietly, loadSettings, refreshFreshness, isMine };
  // The signed-in coach's switch requests: read on sign-in, forgotten on
  // sign-out, and kept fresh by the live stream and every Home load after.
  useEffect(() => {
    if (!rcAuth.rcName) { clearSwitchRequests(); return; }
    void refreshSwitchRequests();
    // A device with phone notifications on says again whose they are.
    void resyncPush();
  }, [rcAuth.rcName]);

  useEffect(() => {
    if (!rcAuth.rcName) return;
    return subscribeLive((event) => {
      const live = liveHandlersRef.current;
      if (event.type === 'game.assignment') {
        // The id decides whose the game is now; an event from an API older
        // than the field carries none, and the row then reads as the name says.
        const holder = { assignedRc: event.assignedRc, assignedRcId: event.assignedRcId };
        gamesPatchSeq.current++;
        setEligibleGames((prev) => prev.map((g) => (g.id === event.gameId ? { ...g, ...holder } : g)));
        // Counters and "next appointments" are per coach, so they only move when
        // the game changed hands to or from this one.
        const mine = live.isMine(holder);
        const wasMine = eligibleGamesRef.current.some((g) => g.id === event.gameId && live.isMine(g));
        if (mine || wasMine) void live.loadHome();
      } else if (event.type === 'games.synced') {
        void live.syncGamesQuietly();
        void live.refreshFreshness(true);
      } else if (event.type === 'settings.changed') {
        // No season claim here: if the default moved, the season-change effect
        // is what re-fetches Home, the overview and the calendar for it.
        void live.loadSettings();
      } else if (event.type === 'switch.changed') {
        void refreshSwitchRequests();
      } else if (event.type === 'drafts.changed') {
        // One of this coach's devices parked, sent or discarded a draft. Only
        // ever sent to the coach's own streams; the pass reads the rest.
        syncDraftsRef.current();
      }
    }, setLiveConnected);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rcAuth.rcName]);

  // The poll stays, as the answer to a stream that quietly died — a hotel WiFi,
  // a proxy that eats text/event-stream, an iOS tab suspended in the background.
  // While the stream is live it drops to a slow heartbeat; when it is not, it is
  // the only thing keeping the list honest and goes back to 45 seconds.
  useEffect(() => {
    if (!rcAuth.rcName) return;
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      // Throttled inside to one read in five minutes: with the stream dead no
      // "games.synced" arrives, so this is what keeps the age honest.
      void refreshFreshness();
      if (listTab === 'games') void syncGamesQuietly();
      else if (listTab === 'home') void loadHome();
      else if (listTab === 'switches') void refreshSwitchRequests();
    };
    // Coming back to the window is the moment worth reacting to; the interval is
    // the fallback for a screen nobody touches.
    let last = 0;
    const onWake = () => {
      const now = Date.now();
      if (now - last < 15_000) return;
      last = now;
      refresh();
    };
    const timer = window.setInterval(refresh, liveConnected ? 300_000 : 45_000);
    window.addEventListener('focus', onWake);
    document.addEventListener('visibilitychange', onWake);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onWake);
      document.removeEventListener('visibilitychange', onWake);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listTab, rcAuth.rcName, seasonStartYear, liveConnected]);

  // Handing a game back used to mean finding it in the games list and opening
  // its card. From Home it is one tap on the row that already shows it — the
  // same server call, with a confirmation because the game becomes free for
  // everyone the moment it goes through.
  // Shared by the Home row and the games list: both hand a game back, so both
  // ask the same question, in the same words, and both confirm it the same way.
  // The label lives in the MESSAGE, not the title — a full team-vs-team string
  // rendered as the title was four lines of bold on a phone, with the verb and
  // the question mark 55 characters apart.
  const giveBackGame = async (gameId: string, label: string, german: boolean, after?: () => Promise<void>) => {
    const ok = await confirmDialog({
      title: german ? 'Spiel abgeben?' : 'Give game back?',
      message: german
        ? `„${label}" ist danach wieder für alle Referee Coaches frei.`
        : `"${label}" becomes available to every referee coach again.`,
      confirmLabel: german ? 'Abgeben' : 'Give back',
      cancelLabel: german ? 'Abbrechen' : 'Cancel',
      tone: 'danger',
      lang: german ? 'DE' : 'EN',
    });
    if (!ok) return;
    const done = await handleUnassignGame(gameId);
    if (after) await after();
    // Only on the way through — a failure already put its own notice on screen.
    if (done) {
      toast.success(
        german ? `„${label}" abgegeben.` : `Gave back "${label}".`,
        { lang: german ? 'DE' : 'EN' },
      );
    }
  };

  const giveBackFromHome = (gameId: string, label: string, german: boolean) =>
    giveBackGame(gameId, label, german, loadHome);

  // "Send the reminder now" — a confirm first, because it puts a mail in
  // somebody's inbox and there is no unsending it.
  const remindFromHome = async (gameId: string, label: string, german: boolean) => {
    const ok = await confirmDialog({
      title: german ? 'Erinnerung jetzt senden?' : 'Send the reminder now?',
      message: german
        ? `Die SR von „${label}" erhalten die Erinnerungs-Mail sofort statt automatisch am Vortag um 10:00. Du bekommst sie in Kopie.`
        : `The referees of "${label}" get the reminder mail straight away instead of automatically at 10:00 the day before. You are copied in.`,
      confirmLabel: german ? 'Senden' : 'Send',
      lang: german ? 'DE' : 'EN',
    });
    if (!ok) return;
    try {
      const res = await sendGameReminder(gameId);
      if (res.suppressed) {
        toast.info(german
          ? 'Test-Modus ist aktiv: Es wurde keine E-Mail versendet.'
          : 'Test mode is on: no e-mail was sent.', { lang: german ? 'DE' : 'EN' });
      } else {
        toast.success(german
          ? `Erinnerung an ${res.recipients.length} Empfänger gesendet.`
          : `Reminder sent to ${res.recipients.length} recipient(s).`, { lang: german ? 'DE' : 'EN' });
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e), { lang: german ? 'DE' : 'EN' });
    }
  };

  const applyCoacheeToMeta = (coachee: Coachee) => {
    // A filed record is a document about ONE referee, already signed and sent.
    // Tapping another coachee while it is open used to rewrite the name, Niveau
    // and Gruppe on screen — and into "PDF herunterladen" — so the saved file
    // showed one person's name over another's ratings and signature. The
    // meta-fill effect already refuses to run while openFeedbackId is set; this
    // path skipped that guard, and nothing put the record's own values back.
    if (openFeedbackId) return;
    setFormData((prev) => ({
      ...prev,
      meta: {
        ...prev.meta,
        srName: coachee.full_name || prev.meta.srName,
        srNiveau: metaNiveau(coachee) || prev.meta.srNiveau,
        gruppe: normalizeCoacheeGroup(coachee.groups) || prev.meta.gruppe,
      },
    }));
  };

  /** `preferredRef` is the coachee the coach came from — a row on the
   *  Coachees tab, a Home appointment — as a record id, or as a name from a
   *  row an older server sent without one. `preferredRole` is the half named
   *  in the URL — `/form/<game>/2sr`. An explicit ask, so it beats the
   *  coachee-based guess below; ignored only when the game has no second
   *  referee to observe. */
  const handleSelectGame = (game: EligibleGame | CoacheeGame, preferredRef?: { id?: string; name?: string }, preferredRole?: '1. SR' | '2. SR') => {
    // First statement, before any setter: the outgoing game's last keystrokes
    // are still only in the render being left behind.
    void flushDraftNowRef.current();
    parkImmediatelyRef.current();
    // The form binds to a game from the eligible list. A coachee's games list
    // also carries games where they are only a line judge — opening one gave a
    // form bound to nothing: the previous game's header still on screen and a
    // send button greyed out forever with no explanation.
    if (!eligibleGames.some((g) => g.id === game.id)) {
      setBackendNotice(formData.lang === 'DE'
        ? 'Für dieses Spiel ist keine SR-Beobachtung möglich: Der Coachee ist dort nicht als 1./2. SR eingeteilt.'
        : 'No referee observation is possible for this game: the coachee is not assigned as 1st/2nd referee.');
      return;
    }
    const isNewGame = game.id !== selectedGameId;
    setSelectedGameId(game.id);
    setFeedbackLocked(false);
    // A game picked from the list is a form to fill, not a filed record — any
    // note editor belonging to a previously opened observation goes away.
    setOpenFeedbackId(null);
    setReopenedId('');
    setOpenFeedbackMine(false);
    setFeedbackSubView('feedbackForm');

    // Reset dual form storage; a different game must not inherit the previous
    // game's ratings, results, or tips.
    setDualFormData({ '1. SR': null, '2. SR': null });
    if (isNewGame) setResultUnlocked(false);

    // Pre-select the observation target based on which referee(s) are coachees — freely changeable afterwards
    const g = game as EligibleGame;
    const r1 = g.firstReferee || '';
    const r2 = g.secondReferee || '';
    // Whether each slot is a coachee comes off the ids the server resolved
    // for the game, not off the names.
    const r1IsC = !!roster.onSlot(g, '1. SR');
    const r2IsC = !!r2 && !!roster.onSlot(g, '2. SR');
    const has2 = !!r2;

    // One referee, one form, one send. A visit with two coachees starts on the
    // 1. SR; the toggle moves to the other, and each keeps its own draft.
    let role: FeedbackFormData['role'] = '1. SR';
    if (has2 && r2IsC && !r1IsC) role = '2. SR';
    // Coming from the RC view we know whom the coach plans to observe — start
    // there. Compared as record ids: the slot's, as the server resolved it,
    // against the coachee's — a name only ever reaches this as a row the
    // lookup resolves first.
    const preferredId = preferredRef ? (preferredRef.id ?? roster.resolve({ name: preferredRef.name })?.id ?? '') : '';
    if (preferredId && has2 && roster.idOnSlot(g, '2. SR') === preferredId) role = '2. SR';
    else if (preferredId && roster.idOnSlot(g, '1. SR') === preferredId) role = '1. SR';
    if (preferredRole && (preferredRole === '1. SR' || has2)) role = preferredRole;
    setObservationTarget(role === '2. SR' ? '2SR' : '1SR');
    // Tips & Tricks are written for one referee and mailed to them: a new game
    // clears them, and so does moving to the other referee of this one.
    if (isNewGame || formData.role !== role) setTipsAndTricks(demoTips());
    setFormData(prev => {
      if (!isNewGame && prev.role === role) return prev;
      const newSections = role === '1. SR'
        ? adjustSectionsFor2SR(prev.lang === 'DE' ? SECTIONS_1SR_DE : SECTIONS_1SR_EN, has2)
        : (prev.lang === 'DE' ? SECTIONS_2SR_DE : SECTIONS_2SR_EN);
      // The OTHER referee of the SAME game. Everything about a person —
      // their ratings, the strip under them, the text written for them and
      // above all the ink they put on the page — belongs to the form it was
      // filled in, and this path used to carry the whole of it across: one
      // referee's signature ended up on the other's report, and the send gate
      // was satisfied by somebody else's acknowledgement. What stays is the
      // GAME (same fixture) and the coach's own signature, since the coach
      // signs the visit. Nothing is lost: handleSelectGame flushes and parks
      // the outgoing role's draft before any of this runs.
      if (!isNewGame) return {
        ...prev,
        role,
        sections: newSections,
        results: { ...INITIAL_DATA.results },
        signature: '',
        attachedDocs: [],
        // Refilled for the new role by the meta effect, which watches
        // formData.role — the game's own fields are left alone.
        meta: { ...prev.meta, srName: '', srNiveau: '', gruppe: '' },
      };
      return {
        ...prev,
        role,
        sections: newSections,
        results: { ...INITIAL_DATA.results },
        // Signatures are an acknowledgment of THIS observation. Carried over,
        // the mandatory-signature gate is satisfied by the previous referee's
        // ink and their signature ends up on someone else's report.
        signature: '',
        rcSignature: undefined,
        // What went with the last report was chosen for the last referee.
        attachedDocs: [],
        // Every game-derived meta field is cleared too: the fill effect below
        // keeps `prev` whenever the new game leaves a field empty, so a game
        // with no published score used to inherit the previous game's.
        meta: {
          ...prev.meta,
          spielNr: '', liga: '', datum: '', ort: '', mannschaften: '',
          ergebnis: '', srName: '', srNiveau: '', gruppe: '',
        },
      };
    });

    draftOwnerRef.current = outboxOwnerId;
    // Claimed synchronously: the debounced autosave writes to the very key the
    // stored draft occupies, so the blank form must not be allowed to overwrite
    // the draft in the window before it loads.
    draftLoadingRef.current = game.id;
    void resumeDraftForGame(game.id, preferredRole);
  };

  /** `keepNotice` for the calls nobody pressed a button for — the boot batch
   *  and a season change — so a notice another loader has just written is
   *  not wiped by this one starting. A generation guard like the sibling
   *  loaders: now that the list is season-scoped, two overlapping fetches
   *  can answer for different seasons, and only the latest may land. */
  const refreshCalendarGames = async (seasonOverride?: number, opts: { keepNotice?: boolean } = {}) => {
    if (!hasPocketBaseConfig()) {
      setBackendNotice(t.pbMissing);
      return;
    }
    const gen = beginLoad('calendar');
    setLoadingCalendar(true);
    if (!opts.keepNotice) setBackendNotice('');
    try {
      const games = await loadCalendarGames(seasonOverride ?? seasonStartYear);
      if (!isCurrentLoad('calendar', gen)) return;
      setCalendarGames(games);
    } catch (error) {
      if (!isCurrentLoad('calendar', gen)) return;
      const reason = error instanceof Error ? error.message : String(error);
      setBackendNotice(localizeRuntimeError(reason, formData.lang));
    } finally {
      if (isCurrentLoad('calendar', gen)) setLoadingCalendar(false);
    }
  };

  // Everything a filed observation changes: the games list (the role closes),
  // the coachee statuses, the calendar dots, the RC overview counters and the
  // dashboard — one shared overview request feeds the last two. Every path that
  // files one goes through here: the form, the offline flush, and the upload of
  // a paper form. They each used to refresh a different subset, so which views
  // were stale depended on how the observation had been submitted.
  const refreshAfterFeedback = () => {
    const overview = refreshRcOverview();
    return Promise.allSettled([refreshGames(), refreshCoachees(), refreshCalendarGames(), overview, loadHome(overview)]);
  };

  const loadCoacheeGames = async (coachee: Coachee) => {
    // Under the same generation guard the other loaders use: the header name is
    // set synchronously on click, so a slow response for the coachee opened
    // first would otherwise land under the second one's name — and starting an
    // observation from that list would target the wrong person's game.
    const gen = beginLoad('coacheeGames');
    setLoadingCoacheeGames(true);
    // The panel opens on the tap, with its loader, instead of after both
    // requests have answered: the "Spiele" button has no busy state of its
    // own, and a view switch after the awaits pulled a coach who had already
    // moved on back to this panel. A late answer now only fills the data.
    setCoacheeGames([]);
    setCoacheeFeedbacks([]);
    setFeedbackSubView('coacheeGames');
    setShowAllPastGames(false);
    setBackendNotice('');
    try {
      const [games, feedbacks] = await Promise.all([
        listCoacheeGames(coachee.id),
        listCoacheeFeedbacks(coachee.id),
      ]);
      if (!isCurrentLoad('coacheeGames', gen)) return;
      setCoacheeGames(games);
      setCoacheeFeedbacks(feedbacks);
    } catch (error) {
      if (!isCurrentLoad('coacheeGames', gen)) return;
      // Back to the list — but only if the coach is still on this panel.
      setFeedbackSubView((v) => (v === 'coacheeGames' ? 'coachees' : v));
      const reason = error instanceof Error ? error.message : String(error);
      setBackendNotice(localizeRuntimeError(reason, formData.lang));
    } finally {
      if (isCurrentLoad('coacheeGames', gen)) setLoadingCoacheeGames(false);
    }
  };

  /**
   * A filed record, as the form shows it — in the VIEWER's language.
   *
   * `formData.lang` is the language of the whole app, not just of this form,
   * and every report is filed in German whatever the coach worked in
   * (toGermanFormData). Taking the record's own `lang` therefore flipped the
   * entire app to German the moment a coach opened a finished observation,
   * and left it there until the next reload — the "randomly switches to
   * German" of 16.09. The record's ratings ride on item ids, so its wording
   * can be looked up in the catalogue of whichever language is on screen; the
   * structure that was actually filed (its sections and items, in its order)
   * is kept, and an item the catalogue no longer knows keeps its stored label.
   * `has2SR` is the RECORD's game, not the game that happened to be selected.
   */
  const normalizeLoadedFeedback = (raw: FeedbackFormData, lang: FeedbackFormData['lang'], has2SR: boolean): FeedbackFormData => {
    const role = raw.role === '2. SR' ? '2. SR' : '1. SR';
    const catalogue = role === '1. SR'
      ? adjustSectionsFor2SR(lang === 'DE' ? SECTIONS_1SR_DE : SECTIONS_1SR_EN, has2SR)
      : (lang === 'DE' ? SECTIONS_2SR_DE : SECTIONS_2SR_EN);
    const labelById = new Map(catalogue.flatMap((section) => section.items.map((item) => [item.id, item.label] as const)));
    const sections = Array.isArray(raw.sections) && raw.sections.length > 0 ? raw.sections : catalogue;

    return {
      ...INITIAL_DATA,
      ...raw,
      role,
      lang,
      meta: { ...INITIAL_DATA.meta, ...(raw.meta ?? {}) },
      results: { ...INITIAL_DATA.results, ...(raw.results ?? {}) },
      sections: sections.map((section, sIdx) => ({
        ...section,
        // Section order is fixed per role, so the title translates by position.
        title: catalogue[sIdx]?.title ?? section.title,
        items: (section.items ?? catalogue[sIdx]?.items ?? []).map((item) => ({
          ...item,
          label: (item.id && labelById.get(item.id)) || item.label,
          rating: item.rating || '',
        })),
      })),
    };
  };

  const openFeedbackRecord = (record: FeedbackRecord) => {
    // A colleague's report from an older server has no form behind it — it
    // handed over the goals and nothing else, read in the picker. Since
    // 19.11.2026 the server sends the whole form (`colleague`), which opens
    // read-only like any filed report that is not the coach's own.
    if (record.redacted) return;
    // Reopening is for ONE record: left set, every report opened after it
    // came up editable (12.12).
    setReopenedId('');
    setOpenFeedbackId(record.id || null);
    // The server's rcRefMatches, verbatim (isMyRecord): the id when the record
    // has one, a known other id is a no, the folded name for the rest. Name
    // alone was stricter than the rule the server actually enforces: correct
    // an RC's spelling in the roster and their own filed observations stopped
    // offering them the president-note box, even though a write would still
    // have been accepted.
    setOpenFeedbackMine(isMyRecord(record, rcAuth, rcKnownIds));
    const payload = record.feedback_json;
    const expandedGame = record.expand?.game;
    if (payload) {
      // Shown in the language the app is in; the record's game says whether
      // the 1. SR criteria are the two-referee wording.
      setFormData((prev) => normalizeLoadedFeedback(payload, prev.lang, expandedGame ? !!expandedGame.second_referee : gameHas2SR));
      setObservationTarget(payload.role === '2. SR' ? '2SR' : '1SR');
    }
    // This record existing IS the proof that its role was filed, so the game it
    // reopens against carries that role as closed. The rebuilt game used to omit
    // it and so looked untouched — offering "confirm and send" for an
    // observation the server then (correctly) rejected as a duplicate. It also
    // corrects a games list that was loaded before the feedback was sent.
    const closedRole = record.role_assessed || payload?.role;
    const withRoleClosed = (roles?: string[]): string[] =>
      closedRole && !roles?.includes(closedRole) ? [...(roles ?? []), closedRole] : (roles ?? []);
    if (expandedGame?.id) {
      const mappedGame: EligibleGame = {
        id: expandedGame.id,
        matchNo: expandedGame.match_no || '',
        league: expandedGame.league || '',
        date: expandedGame.match_date || '',
        location: expandedGame.location || '',
        homeTeam: expandedGame.home_team || '',
        awayTeam: expandedGame.away_team || '',
        firstReferee: expandedGame.first_referee || '',
        secondReferee: expandedGame.second_referee || '',
        feedbackClosedRoles: withRoleClosed(),
      };
      gamesPatchSeq.current++;
      setEligibleGames((prev) => (prev.some((item) => item.id === mappedGame.id)
        ? prev.map((item) => (item.id === mappedGame.id
          ? { ...item, feedbackClosedRoles: withRoleClosed(item.feedbackClosedRoles) }
          : item))
        : [mappedGame, ...prev]));
      setSelectedGameId(mappedGame.id);
      // Marking the role closed is what makes the form read-only; if the record
      // never said which role it assessed, fall back to locking it outright
      // rather than presenting a filed observation as sendable.
      setFeedbackLocked(!closedRole);
    } else {
      // No game came back with the record, so the previously selected game is
      // still the selected one. Lock the form rather than leave a filed
      // observation pointing send at whatever game happened to be open.
      setFeedbackLocked(true);
    }
    setFeedbackPickerCoachee(null);
    setFeedbackSubView('feedbackForm');
  };

  // Open an already-filed observation from a summary row. The row carries the
  // record's id when the server is recent enough to send one, and that id is
  // the record: two observations of one coachee on one day — a tournament
  // afternoon, the same role twice — are two rows, and each opens its own. A
  // row from an older server names no record, so we fetch that coachee's
  // records and match on the game date (plus role when the row names one) —
  // then reuse the normal record viewer either way.
  // Home's notice line sits under the whole page: on 26.10.2026, with no
  // network, a tap on a filed row waited and then failed with nothing in
  // view — "clicking does nothing". The row now spins while it loads, and a
  // failure is a toast, on screen wherever the coach has scrolled to.
  const doneKey = (row: { coacheeId: string; gameDate: string; role?: string; feedbackId?: string }) =>
    row.feedbackId || `${row.coacheeId}|${row.gameDate}|${row.role || ''}`;
  const openDoneObservation = async (row: { coacheeId: string; gameDate: string; role?: string; feedbackId?: string }) => {
    if (!row.coacheeId) return;
    const key = doneKey(row);
    // A second tap on the same row while it loads is the same request; a tap
    // on another row takes over, and the first one's answer is let go.
    if (openingDoneRef.current === key) return;
    openingDoneRef.current = key;
    setOpeningDone(key);
    setBackendNotice('');
    const current = () => openingDoneRef.current === key;
    const fail = (message: string) => { if (current()) toast.error(message); };
    try {
      // Stored on the device by Home's warm-up, or not there at all: with no
      // network a read with nothing stored waits for good, so it gets 12 s.
      let timer: ReturnType<typeof setTimeout> | undefined;
      const records = await Promise.race([
        listCoacheeFeedbacks(row.coacheeId),
        new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error(OPEN_DONE_TIMEOUT)), OPEN_DONE_TIMEOUT_MS); }),
      ]).finally(() => clearTimeout(timer));
      if (!current()) return;
      const byId = (row.feedbackId || '').trim();
      const day = (s: string) => (s || '').slice(0, 10);
      const sameDay = records.filter((r) => day(r.expand?.game?.match_date || '') === day(row.gameDate));
      // Only ever the record the row stands for: by its id when the row has
      // one — and then never a neighbour of the same day when that record is
      // gone — else a record from the day that was clicked. Falling back to
      // "whatever this coachee has" opened an unrelated observation and
      // presented it as the one on that row.
      const match = byId
        ? records.find((r) => r.id === byId)
        : (row.role && sameDay.find((r) => r.role_assessed === row.role)) || sameDay[0];
      if (match) {
        // The record's coachee becomes the selected one before it opens —
        // as the Coachees tab and a deep link select them — because the
        // record's address is written from the selection
        // (`/feedbacks/<coachee>/<record>`, currentRoute): left alone, the
        // bar named whichever coachee was last looked at, or nobody
        // (`/form`), and a reload or a shared link of that address found no
        // such record under that person. A row whose coachee is not on the
        // roster (a register-only report) keeps its id as the token, which
        // is at least the record's own address.
        const coachee = coachees.find((c) => c.id === row.coacheeId);
        if (coachee) selectCoachee(coachee);
        else { setSelectedCoacheeId(row.coacheeId); setSelectedCoacheeName(''); setSelectedCoacheeLevel(''); }
        openFeedbackRecord(match);
      } else fail(formData.lang === 'DE' ? 'Beobachtung nicht gefunden.' : 'Observation not found.');
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      fail(reason === OPEN_DONE_TIMEOUT
        ? (formData.lang === 'DE'
          ? 'Keine Verbindung: Diese Beobachtung ist auf diesem Gerät noch nicht gespeichert.'
          : 'No connection: this observation is not stored on this device yet.')
        : localizeRuntimeError(reason, formData.lang));
    } finally {
      if (current()) { openingDoneRef.current = null; setOpeningDone(null); }
    }
  };

  /** The game a filed record hangs on, the way the picker names it — "#<Nr.>
   *  · teams", or the teams and the day for a game without a number; '' when
   *  the record came without its game. */
  const recordGameLabel = (record: FeedbackRecord): string => {
    const game = record.expand?.game;
    return gameLabel({ matchNo: game?.match_no, homeTeam: game?.home_team, awayTeam: game?.away_team, date: game?.match_date });
  };

  const openFeedbackPicker = async (coachee: Coachee) => {
    const gen = beginLoad('coacheeFeedbacks');
    setLoadingCoacheeFeedbacks(true);
    setBackendNotice('');
    try {
      const records = await listCoacheeFeedbacks(coachee.id);
      if (!isCurrentLoad('coacheeFeedbacks', gen)) return;
      if (records.length === 1 && !records[0].redacted) {
        openFeedbackRecord(records[0]);
        return;
      }
      setCoacheeFeedbacks(records);
      setFeedbackPickerCoachee(coachee);
    } catch (error) {
      if (!isCurrentLoad('coacheeFeedbacks', gen)) return;
      const reason = error instanceof Error ? error.message : String(error);
      setBackendNotice(localizeRuntimeError(reason, formData.lang));
    } finally {
      if (isCurrentLoad('coacheeFeedbacks', gen)) setLoadingCoacheeFeedbacks(false);
    }
  };

  // Everything downstream of "this is the coachee we are looking at" — the
  // header of their games list, the name the form is filled with. Split out of
  // the row tap because the row's own buttons reach those views without ever
  // opening the sheet, and a games list under the previously selected name is
  // an observation started on the wrong person.
  /** Open a route that names a coachee — `/games/<coachee>` and
   *  `/feedbacks/<coachee>[/<observation>]`.
   *
   *  Everything these need is fetched here rather than assumed, which is the
   *  whole point of putting the id in the URL: the link works pasted into a
   *  fresh tab, sent to another coach, or opened from a mail, with nothing
   *  carried over from the screen you would otherwise have come from. */
  const openDeepLink = async (r: AppRoute) => {
    if (!r.coacheeId) return;
    // The token is the SV number of a linked coachee or a record id, in
    // either the shape the app writes today or one a link from before still
    // carries; resolveCoacheeToken reads both. This season's row only, like
    // the game routes: last season's row of the same person would open with
    // last season's Niveau in the header. A token that only a row of ANOTHER
    // season answers to is the roll-over — a link sent in April, opened in
    // September — and is told apart from a link to nobody, because "nicht
    // gefunden" sends the coach looking for a typo that is not there.
    // (`<Coachee>` spelled out: the roster state is untyped in this file —
    // React's hooks carry no types here — and inference from `any` lands on
    // the helper's constraint, which selectCoachee will not take.)
    const hit = resolveCoacheeToken<Coachee>(r.coacheeId, coachees, seasonStartYear);
    if (!hit || hit.otherSeason) {
      // Say so; landing silently on the coachee list looks like the link
      // simply did nothing.
      const de = formData.lang === 'DE';
      setBackendNotice(hit
        ? (de ? 'Coachee gehört zu einer anderen Saison.' : 'Coachee belongs to another season.')
        : (de ? 'Coachee nicht gefunden, vielleicht aus einer anderen Saison.' : 'Coachee not found, possibly from a different season.'));
      setFeedbackSubView('coachees');
      setListTab('coachees');
      return;
    }
    const coachee = hit.row;
    selectCoachee(coachee);
    if (r.subView === 'coacheeGames') {
      await loadCoacheeGames(coachee);
      return;
    }
    if (!r.feedbackId) {
      await openFeedbackPicker(coachee);
      return;
    }
    const gen = beginLoad('coacheeFeedbacks');
    setLoadingCoacheeFeedbacks(true);
    try {
      const records = await listCoacheeFeedbacks(coachee.id);
      if (!isCurrentLoad('coacheeFeedbacks', gen)) return;
      const record = records.find((x) => x.id === r.feedbackId);
      if (!record) {
        // The picker over the coachee list, where `/feedbacks/<coachee>`
        // without a record lands too — not over the route's own subView,
        // which is the form: with no record open that form is a blank one
        // for whatever game was auto-selected, and the sync effect writes
        // ITS address (`/form/<game>/1sr`) over the dead link.
        setBackendNotice(formData.lang === 'DE' ? 'Beobachtung nicht gefunden.' : 'Observation not found.');
        setFeedbackSubView('coachees');
        setListTab('coachees');
        setCoacheeFeedbacks(records);
        setFeedbackPickerCoachee(coachee);
        return;
      }
      setCoacheeFeedbacks(records);
      // A colleague's: the list is where its goals are read.
      if (record.redacted) { setFeedbackPickerCoachee(coachee); return; }
      openFeedbackRecord(record);
    } catch (error) {
      if (!isCurrentLoad('coacheeFeedbacks', gen)) return;
      const reason = error instanceof Error ? error.message : String(error);
      setBackendNotice(localizeRuntimeError(reason, formData.lang));
    } finally {
      if (isCurrentLoad('coacheeFeedbacks', gen)) setLoadingCoacheeFeedbacks(false);
    }
  };

  // Back/Forward reaches openDeepLink through a ref: its listener is registered
  // once and must not close over a stale coachee list.
  const openDeepLinkRef = useRef(openDeepLink);
  openDeepLinkRef.current = openDeepLink;

  const selectCoachee = (coachee: Coachee) => {
    setSelectedCoacheeId(coachee.id);
    setSelectedCoacheeName(coachee.full_name || '');
    setSelectedCoacheeLevel(coachee.referee_level || '');
    applyCoacheeToMeta(coachee);
  };

  /** Open (or close) a coachee's row. Everything the detail sheet used to hold
   *  is in the panel underneath it now, so the row toggles rather than covering
   *  the list with a dialog you had to dismiss to compare two people. */
  const handleSelectCoachee = (coachee: Coachee) => {
    const opening = expandedCoacheeId !== coachee.id;
    setExpandedCoacheeId(opening ? coachee.id : null);
    if (!opening) return;
    // The draft starts from what is stored; an unsaved edit is dropped when the
    // row closes, which is what closing it means.
    setDetailNotes(coachee.notes || '');
    selectCoachee(coachee);
  };

  const openCoacheeGames = (coachee: Coachee) => {
    selectCoachee(coachee);
    void loadCoacheeGames(coachee);
  };

  const handleSaveNotes = async () => {
    if (!detailCoachee) return;
    setSavingNotes(true);
    try {
      await updateCoachee(detailCoachee.id, { notes: detailNotes });
      setCoachees((prev) =>
        prev.map((c) => (c.id === detailCoachee.id ? { ...c, notes: detailNotes } : c))
      );
      setBackendNotice(t.notesSaved);
    } catch {
      setBackendNotice(t.notesSaveError);
    } finally {
      setSavingNotes(false);
    }
  };

  // "Di 15.09." / "Tue 15/09" — the date shorthand the dashboard rows use.
  const shortDate = (d: string) => shortDayLabel(d, formData.lang) || d;

  // Observations are counted, not just flagged: a coachee can be watched more
  // than once a season, so the second one says so. First one stays unnumbered —
  // "1. Beobachtung geplant" would be noise on the common case.
  const obsLabel = (n: number, kind: 'planned' | 'uploaded') => {
    const base = kind === 'planned' ? t.plannedObservation : t.uploadedObservation;
    if (n <= 1) return base;
    return formData.lang === 'DE' ? `${n}. ${base}` : `${englishOrdinal(n)} ${base}`;
  };

  const observationCount = (coachee: Coachee) =>
    coachee.observation_status?.count ?? coachee.observations_count ?? 0;

  const coacheeBalls = (coachee: Coachee, plannedObs?: PlannedObs) => {
    const isActive = (coachee.stage || 'active') !== 'inactive';
    const status = coachee.observation_status;
    const balls: Array<{ color: string; title: string; key: string }> = [];
    const filed = observationCount(coachee);
    // Filed observations first, then the one still out on a taken game — read
    // together they are the season so far: "hochgeladen, 2. geplant".
    if (filed > 0 || status?.hasCompletedObservation) {
      balls.push({ key: 'done', color: 'bg-emerald-100 text-emerald-800', title: obsLabel(Math.max(filed, 1), 'uploaded') });
    }
    // An RC has taken one of their games, so the honest status is "booked" —
    // and it stays booked until the feedback is uploaded. "Keine Beobachtung"
    // on a coachee whose observation is already scheduled read as untouched and
    // sent coaches looking for a game to take.
    if (isActive && plannedObs) {
      balls.push({ key: 'planned', color: 'bg-sky-100 text-sky-800', title: obsLabel(filed + 1, 'planned') });
    } else if (isActive && filed === 0 && (status?.hasNoObservation ?? false)) {
      balls.push({ key: 'none', color: 'bg-amber-100 text-amber-800', title: t.noObservation });
    }
    if (isActive && (status?.hasFurtherObservationNeeded ?? false)) {
      balls.push({ key: 'further', color: 'bg-orange-100 text-orange-800', title: t.furtherObservation });
    }
    return balls;
  };

  const groupedCalendarGames = calendarGames.reduce<Record<string, CalendarGameStatus[]>>((acc, game) => {
    const key = asInputDate(game.date) || 'unknown';
    acc[key] = acc[key] ? [...acc[key], game] : [game];
    return acc;
  }, {});

  const sortedCalendarDays = Object.keys(groupedCalendarGames).sort();

  const statusDotClass = (status: CalendarGameStatus['status']) => {
    if (status === 'outstanding') {
      return 'bg-yellow-400';
    }
    if (status === 'awaiting') {
      return 'bg-orange-500';
    }
    if (status === 'completed') {
      return 'bg-emerald-500';
    }
    return 'bg-stone-300';
  };

  // Two different oranges would say the same thing twice; 'awaiting' gets a
  // title of its own precisely because it looks like 'outstanding' but means
  // something else — sent, just missing the president's note.
  const statusDotTitle = (status: CalendarGameStatus['status']) => {
    const de = formData.lang === 'DE';
    if (status === 'outstanding') return de ? 'Beobachtung ausstehend' : 'Observation outstanding';
    if (status === 'awaiting') return de ? 'Gesendet, Notiz ans Präsidium fehlt' : 'Sent, note to the president missing';
    if (status === 'completed') return de ? 'Abgeschlossen' : 'Completed';
    return de ? 'Keine Beobachtung nötig' : 'No observation needed';
  };

  // The document as it was FILED — read back from the server, not redrawn
  // from the form. Redrawing would do for a form the app drew itself, but a
  // manual upload is a photo of a paper sheet with next to nothing in its
  // feedback_json, and even for a drawn one the stored copy is the one the
  // referee holds.
  const [sentPdfBusy, setSentPdfBusy] = useState('');
  const [fileMenuOpen, setFileMenuOpen] = useState(false);
  const fileMenuRef = useRef<HTMLDivElement>(null);
  // Closed by a click anywhere else and by Escape, like any menu.
  useEffect(() => {
    if (!fileMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (fileMenuRef.current && !fileMenuRef.current.contains(e.target as Node)) setFileMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setFileMenuOpen(false); };
    document.addEventListener('mousedown', onDown, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [fileMenuOpen]);
  const openSentPdf = async (feedbackId: string) => {
    setSentPdfBusy(feedbackId);
    try {
      // A name even where the header cannot be read (an older API that does
      // not expose it): the match number and the role, which is what tells two
      // reports of one evening apart in a downloads folder.
      await shareFeedbackFile(feedbackId, t.title, pdfFilename(formData));
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      toast.error(t.sentPdfFailed, { lang: formData.lang });
    } finally {
      setSentPdfBusy('');
    }
  };

  const handleDownloadPdf = async () => {
    // This button is the coach's rescue: it snapshots the form EXACTLY as it
    // stands, half-filled and unsigned included, with none of the send-time
    // validation. So it must never fail in silence — the whole call used to be
    // an unguarded `void`, and the two ways it throws are the two moments it is
    // most needed: the lazy chunk is gone after a deploy (the same failure
    // submitSingleFeedback already handles), or the share sheet rejects.
    const de = formData.lang === 'DE';
    try {
      const { buildFeedbackPdf } = await loadPdfBuilder();
      // The PDF is the one the referee is sent: in the language picked for
      // them at the top of the form (German unless English was chosen),
      // whatever the app is set to — so the downloaded copy and the mailed
      // one are the same document.
      const pdfData = toRefereePdfData(formDisabled ? formData : withSavedRcSig(formData));
      const pdf = buildFeedbackPdf(pdfData);

      const file = new File([pdf.output('blob')], pdfFilename(pdfData), { type: 'application/pdf' });
      if (navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: t.title,
          files: [file],
        });
        return;
      }
      pdf.save(pdfFilename(formData));
    } catch (err) {
      // Dismissing the share sheet is a choice, not a failure — telling the
      // coach their download broke because they changed their mind is worse
      // than saying nothing.
      if ((err as Error)?.name === 'AbortError') return;
      // importFresh reloads for a gone chunk when it may; when it may not
      // (mid-form), it says so in the error, in words the coach can act on.
      if ((err as Error)?.name === 'StaleBuildError') { toast.error((err as Error).message, { lang: formData.lang }); return; }
      toast.error(de
        ? 'PDF konnte nicht erstellt werden (App-Update nötig). Bitte die Seite neu laden. Deine Eingaben bleiben erhalten.'
        : 'Could not build the PDF (app update needed). Please reload the page. Your entries are kept.', { lang: formData.lang });
    }
  };

  const handleDownloadEmptyForm = async (choice: '1SR' | '2SR' | 'both') => {
    setDownloadingEmptyForm(true);
    setShowEmptyFormModal(false);
    try {
      const { buildEmptyFeedbackPdf } = await loadPdfBuilder();
      const roles: FeedbackFormData['role'][] = choice === '1SR' ? ['1. SR']
        : choice === '2SR' ? ['2. SR']
        : ['1. SR', '2. SR'];
      buildEmptyFeedbackPdf(roles).save(choice === 'both' ? 'feedback-empty.pdf' : `feedback-${choice}-empty.pdf`);
    } finally {
      setDownloadingEmptyForm(false);
    }
  };

  const handleManualUploadSubmit = async (form: HTMLFormElement) => {
    // Claimed before the first await. Encoding the file takes long enough on a
    // tablet that a second tap used to start a whole second submission, and the
    // button only disables on this flag.
    if (manualUploadSubmitting) return;
    setManualUploadSubmitting(true);
    try {
      await runManualUploadSubmit(form);
    } finally {
      setManualUploadSubmitting(false);
    }
  };

  const runManualUploadSubmit = async (form: HTMLFormElement) => {
    const fd = new FormData(form);
    const role = fd.get('role') as FeedbackFormData['role'];
    const file = fd.get('formFile') as File;
    if (!file || file.size === 0) { setManualUploadNotice(t.manualUploadFileRequired); return; }

    // Build sections from form data
    const sectionsDef = role === '1. SR' ? SECTIONS_1SR_DE : SECTIONS_2SR_DE;
    const sections = sectionsDef.map(section => ({
      ...section,
      items: section.items.map(item => ({
        ...item,
        rating: (fd.get(`rating-${item.id}`) as string) || '',
      })),
    }));

    // Check all ratings filled
    const unrated = sections.flatMap(s => s.items).filter(it => !it.rating);
    if (unrated.length > 0) { setManualUploadNotice(t.manualUploadFieldsMissing); return; }

    const spielniveau = fd.get('spielniveau') as string;
    const motivation = fd.get('motivation') as string;
    const einstufung = fd.get('einstufung') as string;
    const secondBesuch = fd.get('secondBesuch') as string;
    const srZiel = fd.get('srZiel') as string;
    if (!spielniveau || !motivation || !einstufung || !secondBesuch || !srZiel) {
      setManualUploadNotice(t.manualUploadFieldsMissing); return;
    }

    // The referee is picked off the coachee list by record id; the name on
    // the report is the row's own, and the row's SV number goes along as the
    // claim when it is the slot's (svClaimOnSlot — see buildSubmitPayload in
    // submitSingleFeedback).
    const srCoachee = coachees.find((c) => c.id === (fd.get('srCoacheeId') as string));
    // The coach the same way: an admin picks them off the roster by id, and
    // the name the report shows is that row's own. A coach's session has no
    // picker — the server files under the session's id whatever meta.rc says.
    const pickedRc = rcPeople.find((p) => p.id === (fd.get('rcId') as string));
    const feedbackData: FeedbackFormData = {
      role,
      lang: 'DE',
      meta: {
        spielNr: (fd.get('spielNr') as string) || '',
        liga: (fd.get('liga') as string) || '',
        datum: (fd.get('datum') as string) || '',
        ort: (fd.get('ort') as string) || '',
        mannschaften: (fd.get('mannschaften') as string) || '',
        ergebnis: [fd.get('ergebnisSets') as string, fd.get('ergebnisPoints') as string].filter(Boolean).join(' | ') || (fd.get('ergebnis') as string) || '',
        srName: srCoachee?.full_name || '',
        srNiveau: (fd.get('srNiveau') as string) || '',
        rc: pickedRc?.fullName || (fd.get('rc') as string) || '',
        gruppe: (fd.get('gruppe') as string) || '',
      },
      sections,
      results: {
        spielniveau: spielniveau as FeedbackFormData['results']['spielniveau'],
        motivation: motivation as FeedbackFormData['results']['motivation'],
        einstufung: einstufung as FeedbackFormData['results']['einstufung'],
        secondBesuch: secondBesuch as FeedbackFormData['results']['secondBesuch'],
        bemerkungen: (fd.get('bemerkungen') as string) || '',
        highlights: (fd.get('highlights') as string) || '',
        improvements: (fd.get('improvements') as string) || '',
        goals: (fd.get('goals') as string) || '',
        srZiel,
      },
    };

    // Convert file to base64
    const arrayBuf = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuf);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    const fileBase64 = btoa(binary);

    // The server requires a real game; there is no "let the server sort it out"
    // path. Resolving here turns a mistyped or blank match number into a
    // sentence about the match number, instead of a raw 400 after ~20 ratings.
    const matchNo = (feedbackData.meta.spielNr || '').trim();
    const matchingGame = eligibleGames.find(g => (g.matchNo || '').trim() === matchNo);
    if (!matchNo || !matchingGame) {
      setManualUploadNotice(formData.lang === 'DE'
        ? `Spiel-Nr. ${matchNo ? `«${matchNo}» ` : ''}nicht gefunden. Bitte die Nummer eines Spiels aus der Liste eintragen.`
        : `Match no. ${matchNo ? `"${matchNo}" ` : ''}not found. Enter the number of a game from the list.`);
      return;
    }
    const gameId = matchingGame.id;

    setManualUploadNotice('');
    try {
      const result = await saveFeedbackToPocketBase({
        gameId,
        role,
        refereeId: svClaimOnSlot(matchingGame, role, srCoachee),
        rcId: pickedRc?.id || '',
        formData: feedbackData,
        pdfBase64: fileBase64,
        pdfFilename: file.name || 'manual-feedback.pdf',
        tipsAndTricks: '',
      });
      if (result.emailSent) {
        // The warning is set precisely on this path — the referee has the
        // report, the copy to the RC and the commission failed — and a plain
        // success here left that known only to the error alert.
        setManualUploadNotice(result.emailWarning
          ? `${t.manualUploadSuccess} (${result.emailWarning})`
          : t.manualUploadSuccess);
      } else {
        setManualUploadNotice(result.emailWarning
          ? `${t.saveOkNoEmail} ${result.emailWarning}`
          : t.manualUploadSuccess);
      }
      // An uploaded paper form is a filed observation like any other: without
      // this the game stayed on the open list and the coachee kept reading
      // "no observation" until the next page load.
      void refreshAfterFeedback();
      setTimeout(() => setManualUploadCoachee(null), 2000);
    } catch (err: unknown) {
      setManualUploadNotice(`${t.manualUploadError} ${err instanceof Error ? err.message : ''}`);
    }
  };

  /**
   * The filed document and the e-mail are always German, whatever language the
   * coach worked in. The criteria wording therefore has to come from the German
   * catalogue rather than from `fd.sections`, which carries whichever language
   * was on screen; ratings travel with the item id.
   */
  const toFormLang = (fd: FeedbackFormData, lang: 'DE' | 'EN'): FeedbackFormData => {
    const catalogue = adjustSectionsFor2SR(
      fd.role === '1. SR' ? (lang === 'DE' ? SECTIONS_1SR_DE : SECTIONS_1SR_EN) : (lang === 'DE' ? SECTIONS_2SR_DE : SECTIONS_2SR_EN),
      gameHas2SR,
    );
    const ratings = new Map(fd.sections.flatMap(s => s.items.map(i => [i.id, i.rating] as const)));
    return {
      ...fd,
      lang,
      sections: catalogue.map(section => ({
        ...section,
        items: section.items.map(item => ({ ...item, rating: ratings.get(item.id) ?? '' })),
      })),
    };
  };
  const toGermanFormData = (fd: FeedbackFormData) => toFormLang(fd, 'DE');
  /** The document the referee is sent: in the language they read (German
   *  unless the coach picked English), whatever the app is set to. */
  const toRefereePdfData = (fd: FeedbackFormData) => toFormLang(fd, fd.results.refereeLang === 'EN' ? 'EN' : 'DE');

  const submitSingleFeedback = async (fd: FeedbackFormData, tips: string): Promise<string> => {
    if (!selectedGame) throw new Error(t.noGames);
    // Built straight from the data, so the on-screen form no longer has to be
    // switched to German and re-rendered before the attachment can be made.
    const deFormData = toGermanFormData(fd);
    // The PDF chunk is lazy-loaded, and after a deploy the old chunk hash is
    // gone — so the import can reject with the completed observation still only
    // in memory. Build the payload INSIDE the try, and treat an import/build
    // failure like any other pre-server failure: hold it in the outbox rather
    // than throwing it away.
    let payload: Awaited<ReturnType<typeof buildSubmitPayload>> | null = null;
    async function buildSubmitPayload() {
      const { feedbackPdfBase64 } = await loadPdfBuilder();
      // The coachee this half is about: for the role on screen, what the
      // meta-fill resolved (the slot's row, else the navigated-from coachee);
      // for the other half of a dual send, the slot's row. Their SV number
      // travels as the claim when it is the slot's own, so the server's guard
      // can settle "Kevin Peña" against "Kevin León Peña de los Santos" on
      // the number rather than refusing on the spelling. '' when the row is
      // not linked, and '' when the slot carries no number or another one —
      // the guard reads any other number as another person (svClaimOnSlot).
      const about = fd.role === formData.role
        ? coachees.find((c) => c.id === observedCoacheeId)
        : roster.onSlot(selectedGame!, fd.role);
      return {
        gameId: selectedGame!.id,
        role: fd.role,
        refereeId: svClaimOnSlot(selectedGame!, fd.role, about),
        formData: deFormData,
        pdfBase64: feedbackPdfBase64(toRefereePdfData(fd)),
        pdfFilename: pdfFilename(deFormData),
        tipsAndTricks: tips,
        // Only for the half that was actually reopened: the other referee's
        // report, filed in the same visit, is its own document.
        replaceId: reopenedId && fd.role === formData.role ? reopenedId : '',
      };
    }
    try {
      payload = await buildSubmitPayload();
      const result = await saveFeedbackToPocketBase(payload);
      // Per role, the moment the server confirms it — never on the outer save
      // returning, because the dual-mode loop can file '1. SR' and then throw on
      // '2. SR'. The record is blanked to a tombstone: what survives is only the
      // memory that this game+role was sent, which feedbackLocked cannot provide
      // because it dies with the page.
      //
      // AWAITED, and the on-screen list re-read behind it. Fired and forgotten,
      // the render kept the 'editing' record it had loaded before the send, so
      // the Home banner offered "Weiterarbeiten" on a report the referee was
      // already reading — and only a later store read (the next tap on the game)
      // made it go away. Best-effort still: a store that refuses the write must
      // not turn a filed report into an error.
      await setDraftStatus(outboxOwnerId, selectedGame.id, fd.role, 'filed').catch(() => {});
      void refreshDrafts();
      // The local record is blanked to a tombstone, so the parked copy must not
      // outlive it — it is a full signed assessment with nothing left to guard.
      // THIS role only: the other referee of a two-referee visit is still
      // unsent, and a tombstone on it would tell every device to drop it.
      void unparkDrafts(selectedGame.id, fd.role).catch(() => {});
      // Filed: a phone link still out has no form left to sign.
      setSigPending(sigDraftKey(selectedGame.id, fd.role, 'referee'), null);
      setSigPending(sigDraftKey(selectedGame.id, fd.role, 'rc'), null);
      // The new record's id travels back so the sender can add a private note to
      // the RC president straight away, without reopening the game to find it.
      // Not in dual mode: two records are filed in one go and only one form is
      // on screen, so a note box there would attach to whichever finished last.
      if (!dualMode) { setOpenFeedbackId(result.id || null); setOpenFeedbackMine(true); }
      // The report is filed either way, so this is a warning beside the success,
      // not a failure. But the game still looks unobserved: someone can file and
      // mail a SECOND report for the same role, and a typed-in score was
      // dropped. The coach is the only one in a position to notice.
      const closureNote = result.closureFailed
        ? (fd.lang === 'DE'
          ? ' Achtung: Die Rolle konnte im Spiel nicht als erledigt markiert werden, bitte im Admin prüfen.'
          : ' Note: the role could not be marked done on the game, please check in Admin.')
        : '';
      if (result.emailSent) {
        return result.emailWarning
          ? `${fd.role}: ${t.saveOkEmail} (${result.emailWarning})${closureNote}`
          : `${fd.role}: ${t.saveOkEmail}${closureNote}`;
      }
      // The warning rides along here too: the two messages leave together, so
      // the copy can have reached the RC and the commission while the
      // referee's failed — and "nicht gesendet" alone sends the coach off to
      // forward the PDF by hand to people who already have it.
      return `${fd.role}: ${t.saveOkNoEmail} ${result.emailError || 'Unknown error'}${result.emailWarning ? ` (${result.emailWarning})` : ''}${closureNote}`;
    } catch (err) {
      const e = err as Error & { status?: number; reachedServer?: boolean };
      const de = fd.lang === 'DE';
      // What the outbox row reads: the match number, the teams, the role. The
      // key stays the record id (payload.gameId); this is only the wording.
      const label = `${gameLabel(selectedGame)} · ${fd.role}`;
      // The PDF chunk never loaded, so there is nothing to queue and retrying
      // this session would hit the same missing chunk. Ask for a reload, which
      // fetches the current build — the work is still on screen, unlost.
      if (!payload) {
        return `${fd.role}: ${de
          ? 'Konnte nicht senden (App-Update nötig). Bitte die Seite neu laden. Deine Eingaben bleiben erhalten.'
          : 'Could not send (app update needed). Please reload the page. Your entries are kept.'}`;
      }
      // An expired session is not a rejection of the work — the outbox replay
      // path already treats 401 as "retry after re-auth". Rethrowing it here
      // instead threw away a completed observation, because the only way back
      // to a login screen is a reload and nothing persists the form.
      if (e.status === 401) {
        await enqueueFeedback(payload, label, outboxOwnerId);
        // Awaited and re-read like the online send above: the banner row is
        // built from the `drafts` render state, and left at 'editing' it kept
        // offering "Weiterarbeiten" — and, past the match, "Nicht gesendet" —
        // on a report that was sitting in the outbox.
        await setDraftStatus(outboxOwnerId, selectedGame.id, fd.role, 'queued').catch(() => {});
        void refreshDrafts();
        void refreshOutboxCount();
        return `${fd.role}: ${de
          ? 'Sitzung abgelaufen, Beobachtung zwischengespeichert. Bitte neu anmelden, sie wird dann automatisch gesendet.'
          : 'Session expired, observation stored locally. Log in again and it will send automatically.'}`;
      }
      // Reached the server but it rejected → a real error the coach must see.
      if (e.reachedServer) throw err;
      // Network failure / offline → hold it in the local outbox; it will be sent
      // (with real status) when connectivity returns. Never silently lost.
      await enqueueFeedback(payload, label, outboxOwnerId);
      // Marked, NOT deleted. discardFailedOutbox hard-deletes terminal items,
      // and terminal covers 400/403/422 — the FIXABLE errors. With the draft
      // gone, one tap on Discard would destroy the only copy of a finished
      // observation.
      // Awaited and re-read, for the same reason as the 401 path: this is the
      // send a coach makes in a gym with no signal, and Zurück took them to a
      // banner still offering the queued report as unfinished work.
      await setDraftStatus(outboxOwnerId, selectedGame.id, fd.role, 'queued').catch(() => {});
      void refreshDrafts();
      void refreshOutboxCount();
      return `${fd.role}: ${de ? 'Offline gespeichert, wird gesendet, sobald du online bist.' : 'Saved offline. It will send when you are back online.'}`;
    }
  };

  const refreshOutboxCount = async () => {
    try {
      const { pending } = await outboxCounts(outboxOwnerId);
      setOutboxPending(pending);
      setOutboxFailed((await listOutbox(outboxOwnerId)).filter((i) => i.terminal));
      setOutboxForeign(await foreignOutboxSummary(outboxOwnerId));
    } catch { /* ignore */ }
  };

  // Classify a send attempt so the outbox knows to drop (sent/duplicate), retry
  // (transient — network, expired session, server 5xx), or mark terminal
  // (permanent — a validation/authorization error retrying won't fix).
  const sendOutbox = async (p: OutboxPayload): Promise<SendResult> => {
    try {
      await saveFeedbackToPocketBase(p as Parameters<typeof saveFeedbackToPocketBase>[0]);
      return { outcome: 'sent' };
    } catch (err) {
      const e = err as Error & { status?: number; reachedServer?: boolean };
      if (!e.reachedServer) return { outcome: 'retry', error: 'offline' };
      if (e.status === 409) return { outcome: 'duplicate' };          // already recorded
      if (e.status === 401 || (e.status ?? 500) >= 500) return { outcome: 'retry', error: e.message }; // re-auth / transient
      // A corrected report sent again inside the server's re-send window: the
      // correction is fine, it only has to wait a few minutes.
      if (e.status === 429) return { outcome: 'retry', error: e.message };
      return { outcome: 'failed', error: e.message };                 // 400/403/422 — permanent
    }
  };

  const flushOutboxNow = async () => {
    if (!navigator.onLine) return;
    setFlushing(true);
    try {
      // The draft dies exactly when its outbox item does, and not a moment
      // earlier: only the per-item outcome says WHICH submission actually went.
      const { sent } = await flushOutbox(outboxOwnerId, sendOutbox, () => void refreshOutboxCount(),
        (item, outcome) => {
          if (outcome === 'sent' || outcome === 'duplicate') {
            // Re-read once the tombstone is down, for the same reason as the
            // online send: the banner must not keep offering work that went.
            void setDraftStatus(outboxOwnerId, item.payload.gameId, item.payload.role, 'filed')
              .catch(() => {})
              .finally(() => { void refreshDrafts(); });
            void unparkDrafts(item.payload.gameId, item.payload.role === '2. SR' ? '2. SR' : '1. SR').catch(() => {});
          }
        });
      await refreshOutboxCount();
      if (sent > 0) {
        setBackendNotice(formData.lang === 'DE'
          ? `${sent} ausstehende Übermittlung${sent > 1 ? 'en' : ''} gesendet.`
          : `${sent} pending submission${sent > 1 ? 's' : ''} sent.`);
        // Regardless of the visible tab, so switching back to Home (or to the
        // coachee list) never shows the state from before the sync.
        void refreshAfterFeedback();
      }
    } finally {
      setFlushing(false);
    }
  };
  flushOutboxNowRef.current = flushOutboxNow;

  const discardFailedOutbox = async (id: string) => {
    const item = outboxFailed.find((i) => i.id === id);
    try {
      // Hand the work back BEFORE the queue entry goes. Terminal means 400/403/422
      // — a missing coachee e-mail, a wrong role/name pairing — all of which the
      // coach can fix and resend. Discarding the queue entry must return them to
      // an editable observation, not to nothing.
      if (item) await setDraftStatus(outboxOwnerId, item.payload.gameId, item.payload.role, 'editing').catch(() => {});
      await discardOutboxItem(id);
    } finally { void refreshOutboxCount(); void refreshDrafts(); }
  };

  const retryFailedOutbox = async (id: string) => {
    await retryOutboxItem(id);
    await refreshOutboxCount();
    void flushOutboxNow();
  };

  const handleSaveFeedback = async () => {
    if (!selectedGame) {
      setBackendNotice(t.noGames);
      return;
    }
    // Commit what is on screen before the send begins. If anything below throws
    // in a way that reloads the page, the observation is already on disk.
    await flushDraftNowRef.current();
    setSavingFeedback(true);
    setBackendNotice('');
    // submitSingleFeedback either sends (returns a notice), or on a NETWORK
    // failure stores the submission in the outbox and returns a "saved offline"
    // notice; only a real SERVER error throws. Locking the form after a
    // successful send/queue prevents accidental duplicate submissions.
    try {
      // ONE report per send, named by the button that was pressed. A visit to
      // two referees is two observations of two people: a coach who has
      // finished with one files it and goes on writing about the other, and
      // neither report can be sent by the other's send.
      const role = sendRole ?? formData.role;
      const stored = formForRole(role);
      if (!stored) throw new Error(`No form for ${role}`);
      const sent = withSavedRcSig(stored.formData);
      const notice = (await submitSingleFeedback(sent, stored.tipsAndTricks))
        .replace(`${role}: `, '');
      // The server keeps the signature this report went out with; so does
      // this screen, for the next form, without asking it again.
      if (sent.rcSignature) setSavedRcSig((kept) => (kept.enabled ? { ...kept, data: sent.rcSignature as string } : kept));
      // Refreshed in the background so every other tab is already up to date
      // when the coach navigates back to it.
      //
      // Started BEFORE the notice is set, deliberately. Every loader blanks the
      // notice as it begins — a stale error must not outlive the list it was
      // about — and it does so synchronously, so a refresh begun after the
      // notice erased "gespeichert und gesendet" in the same render: the coach
      // saw the locked form and never the line saying the mail went out, nor
      // the warning it can carry. Begun first, the notice wins the batch.
      void refreshAfterFeedback();
      setBackendNotice(notice);
      // Only the half on screen: the other referee's form is still to write,
      // and the server's own `feedbackClosedRoles` keeps a filed role closed
      // once the refresh lands.
      if (role === formData.role) setFeedbackLocked(true);
      // The correction has been filed; the record is a filed record again.
      setReopenedId('');
      // In the demo nothing is emailed — show the message(s) that would have gone out.
      if (isDemoMode()) {
        const mail = getSentMail();
        setDemoMail(mail);
        if (mail.length > 0) setDemoMailOpen(true);
      }
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      setBackendNotice(`${t.saveError} ${localizeRuntimeError(reason, formData.lang)}`);
    } finally {
      setSavingFeedback(false);
      setSendRole(null);
    }
  };

  // Pre-filled in the demo so the section — and the part of the feedback mail
  // that carries it — is visible without typing; empty in the real app.
  const [tipsAndTricks, setTipsAndTricks] = useState(demoTips);
  // Whether the enclosure picker under the form shows the whole catalogue or
  // only what is ticked. Closed by default: twenty-one rows on a phone are a
  // long way to scroll past on the way to Senden, for something most reports
  // do not need.
  const [docPickerOpen, setDocPickerOpen] = useState(false);
  const [feedbackLocked, setFeedbackLocked] = useState(false);
  /** A filed report the coach has reopened to correct. While it is set the
   *  form is a form again — the role is closed on the server and stays closed,
   *  and sending REPLACES that record rather than being refused as a
   *  duplicate. Cleared by anything that leaves the record behind. */
  const [reopenedId, setReopenedId] = useState('');
  // Only the coach who filed an observation (or an admin) may write its note.
  // Anyone else opening the same record would get a box that 403s on save.
  const [openFeedbackMine, setOpenFeedbackMine] = useState(false);
  const [presidentNote, setPresidentNote] = useState('');
  const [presidentNoteLoaded, setPresidentNoteLoaded] = useState(false);
  const [presidentNoteSaving, setPresidentNoteSaving] = useState(false);
  const [presidentNoteSaved, setPresidentNoteSaved] = useState(false);
  const [presidentNoteError, setPresidentNoteError] = useState('');

  // Pull whatever note this observation already carries whenever one is opened,
  // so reopening a game shows what was written last time instead of a blank box.
  useEffect(() => {
    setPresidentNote(''); setPresidentNoteSaved(false); setPresidentNoteError(''); setPresidentNoteLoaded(false);
    if (!openFeedbackId) return;
    let cancelled = false;
    getPresidentNote(openFeedbackId)
      .then(({ note }) => { if (!cancelled) { setPresidentNote(note || ''); setPresidentNoteLoaded(true); } })
      .catch((error) => {
        // Leaving the box enabled and empty here would let a save overwrite a
        // note that exists and simply could not be read — so say so and keep
        // the box shut until a reload gets a real answer.
        if (cancelled) return;
        const reason = error instanceof Error ? error.message : String(error);
        setPresidentNoteError(localizeRuntimeError(reason, formData.lang));
      });
    return () => { cancelled = true; };
  }, [openFeedbackId]);

  const savePresidentNoteNow = async () => {
    if (!openFeedbackId) return;
    setPresidentNoteSaving(true); setPresidentNoteError(''); setPresidentNoteSaved(false);
    try {
      await savePresidentNote(openFeedbackId, presidentNote);
      setPresidentNoteSaved(true);
      // The note is what moves a sent report from "Abschluss ausstehend" to
      // done — on Home and in the coachee statuses — and both only learned of
      // it on a reload. Flip the row now (the server stores a cleared box as
      // no note), then re-read everything a filed report feeds.
      const hasNote = presidentNote.trim() !== '';
      setHomeData((prev) => prev && {
        ...prev,
        doneList: prev.doneList.map((f) => (f.feedbackId === openFeedbackId ? { ...f, hasPresidentNote: hasNote } : f)),
      });
      void refreshAfterFeedback();
      setTimeout(() => setPresidentNoteSaved(false), 2500);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      setPresidentNoteError(localizeRuntimeError(reason, formData.lang));
    } finally {
      setPresidentNoteSaving(false);
    }
  };
  // Demo mode: emails aren't sent, they're shown. This holds the captured
  // preview(s) and controls the preview modal (auto-opened after a demo submit).
  const [demoMail, setDemoMail] = useState<DemoEmail[]>([]);
  const [demoMailOpen, setDemoMailOpen] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState<'reset' | 'save' | null>(null);
  /** On a two-referee visit each report is sent on its own, so every send names
   *  the half it is about. Null means the one on screen. */
  const [sendRole, setSendRole] = useState<'1. SR' | '2. SR' | null>(null);
  const [validationError, setValidationError] = useState('');
  /** A send was refused for the form on screen: what it still lacks wears red
   *  until it is filled. Read live off the form, so a field clears as it fills. */
  const [showGaps, setShowGaps] = useState(false);
  useEffect(() => { setShowGaps(false); }, [formData.role, selectedGameId]);

  const validateSingleForm = (fd: FeedbackFormData): string | null => {
    const unrated = fd.sections.flatMap(s => s.items).filter(it => !it.rating);
    if (unrated.length > 0) {
      return fd.lang === 'DE'
        ? `Bitte alle Bewertungen ausfüllen (${unrated.length} fehlend).`
        : `Please fill in all ratings (${unrated.length} missing).`;
    }
    // Only the ones still empty: all five, every time, sent the coach looking
    // for a gap in fields that were already filled.
    const gaps = bottomGaps(fd);
    const missing = ([
      [gaps.spielniveau, 'Spielniveau', 'Match Level'],
      [gaps.motivation, 'Motivation', 'Motivation'],
      [gaps.einstufung, 'Einstufung', 'Outlook'],
      [gaps.secondBesuch, '2. Besuch', '2nd Visit'],
      [gaps.srZiel, 'SR-Ziel', 'Referee Goal'],
    ] as const).filter(([gap]) => gap).map(([, de, en]) => (fd.lang === 'DE' ? de : en));
    if (missing.length > 0) {
      return fd.lang === 'DE'
        ? `Bitte im unteren Bereich noch ausfüllen: ${missing.join(', ')}.`
        : `Please fill in at the bottom: ${missing.join(', ')}.`;
    }
    // The result is on the form and in the mail the coachee gets, so a missing
    // or impossible one (3:0 with a set the winner lost) has to stop the send.
    const resultError = validateResult(fd.meta.ergebnis, fd.lang);
    if (resultError) return resultError;
    // Both signatures: the referee confirming the feedback was discussed with
    // them, the coach standing behind what it says. Without either, the PDF is
    // an unacknowledged assessment.
    // A referee who refuses to sign does not get to hold the report back: the
    // coach records the refusal instead, and the PDF says so.
    if (!fd.signature && fd.results.refereeRefusedSignature !== 'Y') {
      return fd.lang === 'DE'
        ? 'Bitte die Unterschrift des Schiedsrichters einholen oder «SR verweigert Unterschrift» ankreuzen.'
        : 'Please capture the referee’s signature or tick “Referee refuses to sign”.';
    }
    if (!fd.rcSignature) {
      return fd.lang === 'DE'
        ? 'Bitte die Unterschrift des Referee Coach einholen.'
        : 'Please capture the referee coach’s signature.';
    }
    return null;
  };

  /** The form a role is filled in: the one on screen, or the other half as it
   *  was stashed when the coach switched away from it. */
  const formForRole = (role: '1. SR' | '2. SR') => (
    role === formData.role
      ? { formData, tipsAndTricks }
      : dualFormData[role]
  );

  /** The language that role's referee reads — their PDF is built in it. Set
   *  from the top of the form or from the send dialog, which on a two-referee
   *  visit may be sending the half that is not on screen. */
  const setRefereeLangFor = (role: '1. SR' | '2. SR', lang: 'DE' | 'EN') => {
    const value = lang === 'DE' ? '' : 'EN';
    if (role === formData.role) {
      setFormData(prev => ({ ...prev, results: { ...prev.results, refereeLang: value } }));
      return;
    }
    setDualFormData(prev => {
      const stored = prev[role];
      return stored
        ? { ...prev, [role]: { ...stored, formData: { ...stored.formData, results: { ...stored.formData.results, refereeLang: value } } } }
        : prev;
    });
  };

  const validateForm = (role: '1. SR' | '2. SR' = formData.role): boolean => {
    // One report, one send: the other referee's form is their own business and
    // must not hold this one back — nor be filed by it.
    const stored = formForRole(role);
    if (!stored) {
      setValidationError(formData.lang === 'DE'
        ? `Bitte zuerst das Formular für ${role} ausfüllen.`
        : `Please fill in the form for ${role} first.`);
      return false;
    }
    const error = validateSingleForm(withSavedRcSig(stored.formData));
    if (role === formData.role) setShowGaps(!!error);
    if (error && role === formData.role) {
      // To the first gap, once the red is on it. Both layouts are in the DOM
      // (table on a wide screen, cards on a phone), so the visible one.
      requestAnimationFrame(() => {
        const first = [...document.querySelectorAll<HTMLElement>('[data-missing="true"]')]
          .find((el) => el.offsetParent !== null);
        if (!first) return;
        first.scrollIntoView({ block: 'center', behavior: 'smooth' });
        // A text field takes the caret; a row of buttons is only shown — its
        // first button is the info hint, which is not what is missing.
        first.querySelector<HTMLInputElement>('input[type="text"]')?.focus({ preventScroll: true });
      });
    }
    if (error) {
      // With two referees on the game, every message says whose form it is
      // about — the one on screen included: "the form" is not one form there.
      const name = stored.formData.meta.srName;
      setValidationError(role === formData.role && !gameHas2SR ? error : `${role}${name ? ` (${name})` : ''}: ${error}`);
      return false;
    }

    setValidationError('');
    return true;
  };

  // Escape closes the topmost open overlay. None of the modals handled a key at
  // all, so a keyboard user who opened one had no way out but the mouse. Ordered
  // most-transient first so Escape peels one layer at a time.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // The notebook is the most transient layer of all: it opens over any screen.
      if (padOpen) { closeNotebook(); return; }
      if (optionsOpen) { setOptionsOpen(false); return; }
      if (showConfirmModal !== null) { setShowConfirmModal(null); return; }
      // The signature dialog is not here: it takes Escape itself, in the
      // capture phase, and asks before it drops any ink (SignatureDialog.tsx).
      if (demoMailOpen) { setDemoMailOpen(false); return; }
      if (showCalendarModal) { setShowCalendarModal(false); return; }
      if (showEmptyFormModal) { setShowEmptyFormModal(false); return; }
      if (expandedCoacheeId !== null) { setExpandedCoacheeId(null); return; }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [padOpen, optionsOpen, closeNotebook, showConfirmModal, demoMailOpen, showCalendarModal, showEmptyFormModal, expandedCoacheeId]);

  // The sheet closes on any navigation under it — a Back that pops the URL, a
  // link, a game switch — or it would sit over a screen it was not opened on.
  // So does the signature dialog: its ink stays as that form's draft and comes
  // back when the same form is signed again (Safari's edge swipe is a Back).
  useEffect(() => {
    if (padOpenRef.current) closeNotebook();
    if (sigModalOpenRef.current) closeSignatureDialog();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedGameId, feedbackSubView, listTab, selectedCoacheeId]);

  const isGameRoleClosed = selectedGame?.feedbackClosedRoles?.includes(formData.role) ?? false;
  /**
   * This role's submission has already left the form: it is sitting in the
   * outbox ('queued') or the server has confirmed it ('filed').
   *
   * `feedbackLocked` cannot answer this — it lives in React state and dies with
   * the page — and neither can the server for a report it deliberately left the
   * role open for (a `closureFailed`, or one recommending a second visit). So
   * after an offline send and a reload, tapping that game in the LIST handed the
   * coach a blank, fully editable form for an observation already owed, and
   * filing it again would send the referee a second report and a second PDF.
   * The banner already refused to Resume such a role; this closes the other door.
   */
  const draftRoleSent: '' | 'queued' | 'filed' = (() => {
    const rec = drafts.find((d) => d.gameId === selectedGameId && d.role === formData.role);
    if (!rec) return '';
    return rec.status === 'queued' ? 'queued' : rec.status === 'filed' ? 'filed' : '';
  })();
  const formDisabled = !reopenedId && (feedbackLocked || isGameRoleClosed || !!draftRoleSent);
  /** The kept signature, for a form whose coach box is still empty. Not
   *  written into the form: an untouched form must not read as work to keep,
   *  and a coach who signs anew simply covers it. Validation, the PDF and the
   *  send all read the form through withSavedRcSig. */
  const savedRcSigFor = (fd: FeedbackFormData): string =>
    !fd.rcSignature && savedRcSig.enabled && savedRcSig.data && !rcSigDropped.has(selectedGameId) ? savedRcSig.data : '';
  const withSavedRcSig = (fd: FeedbackFormData): FeedbackFormData => {
    const kept = savedRcSigFor(fd);
    return kept ? { ...fd, rcSignature: kept } : fd;
  };
  /** The Tips & Tricks box lives outside the form card and so outside the
   *  wrapper that goes inert with it; it is locked by the same three facts,
   *  plus a filed record being on screen. */
  const tipsLocked = formDisabled || (!!openFeedbackId && !reopenedId);
  /** The phone links (sigPending) of the form on screen, as `key=slug` lines
   *  (not spaces: a referee key holds the role, "1. SR"), while it
   *  can still take ink. A form left, switched or locked stops the watch below,
   *  and its links wait for the form to be open again. */
  const sigWatch = feedbackSubView === 'feedbackForm' && selectedGameId && !tipsLocked
    ? [sigDraftKey(selectedGameId, formData.role, 'referee'), sigDraftKey(selectedGameId, formData.role, 'rc')]
      .filter((k) => sigPending[k]).map((k) => `${k}=${sigPending[k].slug}`).join('\n')
    : '';
  const sigDialogKey = sigModalOpen && sigFor ? sigFor.key : '';
  useEffect(() => {
    if (!sigWatch) return;
    // Cleared on every leave: an answer still on its way when the coach switched
    // form must not land on whatever form is open by then (24.10.2026).
    let live = true;
    // One round at a time: on slow Wi-Fi a tick could overlap the last one and
    // take the same signature twice, with two toasts.
    let busy = false;
    const check = async () => {
      if (busy) return;
      busy = true;
      try { await checkOnce(); } finally { busy = false; }
    };
    const checkOnce = async () => {
      for (const pair of sigWatch.split('\n')) {
        const [key, slug] = pair.split('=');
        let sess: Awaited<ReturnType<typeof getSignatureSession>>;
        try { sess = await getSignatureSession(slug); }
        catch (err) {
          const status = (err as { status?: number }).status;
          if (live && (status === 404 || status === 410)) setSigPending(key, null);
          continue;
        }
        if (!live) return;
        if (!sess.signed || !sess.data) continue;
        setSigPending(key, null);
        sigDraftsRef.current.delete(key);
        updateSignature(sess.data, key.endsWith('|rc') ? 'rc' : 'referee');
        if (sigDialogKey === key) closeSignatureDialog();
        toast.success(formData.lang === 'DE' ? 'Unterschrift vom Handy übernommen.' : 'Signature taken from the phone.', { lang: formData.lang });
      }
    };
    void check();
    // Quick while its dialog shows the QR in the hall; slower for a link sent
    // by message, which the referee may sign any time that day.
    const id = setInterval(() => void check(), sigDialogKey ? 3000 : 10000);
    return () => { live = false; clearInterval(id); };
  }, [sigWatch, sigDialogKey]);

  // A role whose report is filed opens THAT report. Reached from the game, so
  // it works for a report that belongs to no coachee list — one on a referee
  // who is not a coachee counts nowhere and shows in no coachee view, and the
  // game is the only way back to it (Luca, 22.09.2026). Keyed so it runs once
  // per half, and never over a record already on screen or one being corrected.
  const filedLookupRef = useRef('');
  // Which half's lookup has answered. Until it has, the form shows a spinner
  // instead of the empty locked form with its "abgeschlossen" notice, which
  // the filed record then replaced a moment later. A failed lookup settles
  // too, and leaves the locked form, as before.
  const [filedSettled, setFiledSettled] = useState('');
  const filedPending = landingSettled && feedbackSubView === 'feedbackForm'
    && !!selectedGameId && isGameRoleClosed && !openFeedbackId && !reopenedId && !isDemoMode()
    && filedSettled !== `${selectedGameId}:${formData.role}`;
  // The form is not shown yet: a deep link that has not landed (see the
  // render), or a filed half whose record is still being fetched.
  const formLoadPending = (!landingSettled && (booting || outboxOwnerId !== 'anon')) || filedPending;
  useEffect(() => {
    // Only for a coach who is LOOKING at that form. The app keeps a game
    // selected in the background — the list auto-selects one — and opening a
    // record sets the view: without this, tapping Spiele bounced straight back
    // into the form of whatever game happened to be selected.
    if (!landingSettled || feedbackSubView !== 'feedbackForm') return;
    if (!selectedGameId || !isGameRoleClosed || openFeedbackId || reopenedId || isDemoMode()) return;
    const key = `${selectedGameId}:${formData.role}`;
    if (filedLookupRef.current === key) return;
    filedLookupRef.current = key;
    void getGameFeedback(selectedGameId, formData.role)
      .then((record) => {
        // A record, not merely a 200: an answer that is not one (a stub, a
        // proxy page) must not be opened as an observation.
        const usable = record && typeof record === 'object' && !Array.isArray(record) && !!record.id;
        if (usable && filedLookupRef.current === key) openFeedbackRecord(record);
      })
      // Nothing to say: the banner already tells the coach the role is filed,
      // and a lookup that fails leaves exactly that behind.
      .catch(() => {})
      .finally(() => { if (filedLookupRef.current === key) setFiledSettled(key); });
  }, [landingSettled, feedbackSubView, selectedGameId, formData.role, isGameRoleClosed, openFeedbackId, reopenedId]);


  // ── Drafts: the in-progress observation, held on this device ──────────
  //
  // A half-filled observation used to live only in React state, so a dead
  // battery, an accidental tab close or an evicted PWA destroyed it outright.
  // It is now committed to IndexedDB continuously, and the same work can be
  // exported to a file and re-imported — on another device if need be.

  const otherRole: FeedbackFormData['role'] = formData.role === '1. SR' ? '2. SR' : '1. SR';
  const otherStash = dualFormData[otherRole];

  // Every condition that makes writing a draft correct. `draftOwnerRef` is the
  // load-bearing one: it is the identity the work on SCREEN belongs to, which
  // is not the same thing as the identity currently signed in during the moment
  // after a coach hand-off.
  const draftContext = !!selectedGameId
    && !openFeedbackId                      // a filed record is not a draft
    && !formDisabled                        // locked or server-closed is not a draft
    && !isDemoMode()                        // the demo promises nothing is stored
    && draftStoreOk
    && outboxOwnerId !== 'anon'
    && draftOwnerRef.current === outboxOwnerId
    && draftLoadingRef.current === '';

  const draftWorth = draftHasWork(formData, tipsAndTricks)
    || !!(otherStash && draftHasWork(otherStash.formData, otherStash.tipsAndTricks));

  const buildDraftRecords = (owner: string): DraftRecord[] => {
    const out: DraftRecord[] = [];
    const push = (fd: FeedbackFormData, tips: string, updatedAt: number) => {
      if (!draftHasWork(fd, tips)) return;
      const prev = drafts.find((d) => d.gameId === selectedGameId && d.role === fd.role);
      const record: DraftRecord = {
        id: draftKey(owner, selectedGameId, fd.role),
        schema: DRAFT_SCHEMA, ownerId: owner, gameId: selectedGameId, role: fd.role,
        updatedAt,
        status: 'editing', submissionKey: '',
        label: selectedGame ? `${selectedGame.homeTeam} vs ${selectedGame.awayTeam}` : '',
        matchNo: selectedGame?.matchNo || '',
        // Each record names its OWN half. The tab on screen used to be written
        // into the stashed sibling as well, so a resume could open the 1. SR
        // form under the 2SR tab (2026-10-17).
        observationTarget: observationTarget === 'both' ? 'both' : fd.role === '2. SR' ? '2SR' : '1SR',
        resultUnlocked,
        coacheeId: selectedCoacheeId, coacheeName: selectedCoacheeName, coacheeLevel: selectedCoacheeLevel,
        lang: fd.lang, meta: { ...fd.meta },
        ratings: ratingsFromSections(fd.sections),
        results: { ...fd.results } as Record<string, string>,
        signature: fd.signature || '', rcSignature: fd.rcSignature || '',
        tipsAndTricks: tips,
        attachedDocs: [...(fd.attachedDocs || [])],
        // Carried, not dropped: a field a NEWER build wrote survives a round
        // trip through this one instead of being silently stripped.
        extra: prev?.extra,
      };
      // The stamp moves only when the work does. It decides whose copy wins
      // between the coach's devices, and a form merely re-opened or sent to the
      // background must not out-rank a real edit made elsewhere since.
      if (prev && prev.status === 'editing' && sameDraftContent(prev, record)) record.updatedAt = prev.updatedAt;
      // A copy just taken from another device, rebuilt from the form: the
      // fields the form fills in by itself (the game's, the referee's) may
      // differ from the copy's without anyone having touched a thing. Stamped
      // "now" for that, it would go back to the other device as newer work and
      // round again. So the first build after the swap is the baseline, and
      // the copy's stamp holds until the form differs from it.
      const base = reloadBaseRef.current.get(record.id);
      if (base && prev && prev.status === 'editing') {
        if (base === 'pending') { reloadBaseRef.current.set(record.id, record); record.updatedAt = prev.updatedAt; }
        else if (sameDraftContent(base, record)) record.updatedAt = prev.updatedAt;
        else reloadBaseRef.current.delete(record.id);
      }
      out.push(record);
    };
    // The half on screen is the newest, strictly: both used to carry the same
    // millisecond, and a resume then reopened whichever happened to sort first.
    const now = Date.now();
    push(formData, tipsAndTricks, now);
    // A half whose report is filed is no draft. Its stash is the filed report,
    // kept so the tab back shows it — the form reached it through that record
    // (Home opens a sent 2. SR, the coach taps 1SR) — and committed it would
    // come back as unfinished work on every device.
    if (otherStash && !selectedGame?.feedbackClosedRoles?.includes(otherRole)) {
      push(otherStash.formData, otherStash.tipsAndTricks, now - 1);
    }
    return out;
  };

  const refreshDrafts = async () => {
    // A read failure is a missing banner, not an error worth a red line. A
    // WRITE failure is the one that matters, and it surfaces via draftSaveFailed.
    try { setDrafts(await listDrafts(outboxOwnerId)); } catch { /* leave the list as it is */ }
  };

  // ── Drafts across the coach's devices (src/lib/draftSync.ts) ─────────
  //
  // The park above is the push half. This is the other half: what the server
  // knows that this device does not — a newer copy written elsewhere, a role
  // filed or discarded on another device — brought into this device's store.

  memoryDraftGameRef.current = draftContext && draftWorth ? selectedGameId : '';
  // The list keeps a game selected behind Home, so "in memory" is not "on
  // screen": only the form actually showing, or edits still waiting for their
  // commit, hold a game back from the sync.
  openDraftGameRef.current = memoryDraftGameRef.current && (feedbackSubView === 'feedbackForm' || draftUnsaved)
    ? selectedGameId : '';
  draftUnsavedRef.current = draftUnsaved;
  formGameRef.current = draftContext && feedbackSubView === 'feedbackForm' ? selectedGameId : '';
  formRoleRef.current = formData.role;
  syncOwnerRef.current = outboxOwnerId;

  /**
   * Whether the form on screen may be replaced by a copy edited LATER on
   * another device. "Never touch the open form" left the laptop showing the
   * evening's unsigned 1. SR while the phone had parked the signed one a
   * minute after it opened (Luca, 20.10.2026) — and the next keystroke there
   * would have stamped the old work newest and wiped the signature everywhere.
   *
   * Only while nothing typed here is still waiting for its commit: the store
   * then holds exactly what the form shows, so swapping both loses nothing that
   * is not already older than the incoming copy. A form being read in
   * (draftLoadingRef) is never touched, and the brake stops two devices that
   * disagree about one form from handing it back and forth.
   */
  const formTakesNewer = (gameId: string): boolean => {
    if (!gameId || gameId !== formGameRef.current || gameId === draftLoadingRef.current) return false;
    if (draftUnsavedRef.current) return false;
    const recent = (formReloadsRef.current.get(gameId) || []).filter((at) => Date.now() - at < 5 * 60_000);
    return recent.length < 4;
  };

  /** One pass. Reads only refs and its argument, so a pass that outlives the
   *  render that started it still acts on the present: the game open NOW, the
   *  coach signed in NOW. Never awaited by anything the coach is waiting on —
   *  opening a form reads this device's store, which the passes keep current. */
  const syncDraftsWith = async (owner: string): Promise<DraftSyncPlan | null> => {
    const local = await listDrafts(owner);
    const held = new Set(local.filter((d) => d.status === 'editing').map((d) => d.gameId));
    const server = await listParkedDrafts([...held]);
    // A coach hand-off while the request was out: the answer is someone
    // else's now, and so is this device's store.
    if (syncOwnerRef.current !== owner) return null;
    // Asked again for every record, at the moment it is acted on.
    const skip = (gameId: string) => gameId === openDraftGameRef.current || gameId === draftLoadingRef.current;
    // The open form is planned too when it may take a newer copy — for that
    // and nothing else: a role filed or discarded elsewhere still waits until
    // the coach leaves the form (the send gate answers a filed role there).
    const onScreen = formGameRef.current;
    const plan = planDraftSync(local, server, (gameId) => skip(gameId) && !formTakesNewer(gameId));
    // The game behind Home whose work is still in the form's memory: a copy
    // changed under it has to take that memory with it, or the next flush
    // (a page hide, the next tap on a game) writes the old work back over it.
    const inMemory = memoryDraftGameRef.current;
    if (inMemory && !skip(inMemory)
      && [...plan.adopt, ...plan.file, ...plan.remove].some((d) => d.gameId === inMemory)) {
      clearFormInMemoryRef.current();
    }
    const adopt = plan.adopt.filter((d) => !skip(d.gameId) || formTakesNewer(d.gameId));
    // Of those, the copies that change what the open form shows. One that
    // differs from this device's only by its stamp is stored and nothing more:
    // reloading the form for it would be a flicker and nothing else.
    const mineByKey = new Map(local.map((d) => [`${d.gameId}|${d.role}`, d]));
    const changesForm = adopt.some((d) => d.gameId === onScreen && (() => {
      const here = mineByKey.get(`${d.gameId}|${d.role}`);
      return !here || !sameDraftContent(here, d);
    })());
    // `true`: a record queued or filed in the meantime is not overwritten.
    if (adopt.length > 0) await putDrafts(adopt, true);
    for (const d of plan.file) if (!skip(d.gameId)) await retireDraft(owner, d.gameId, d.role, 'filed');
    for (const d of plan.remove) if (!skip(d.gameId)) await retireDraft(owner, d.gameId, d.role, 'removed', d.updatedAt);
    if (syncOwnerRef.current === owner) {
      try { setDrafts(await listDrafts(owner)); } catch { /* the banner just stays as it was */ }
    }
    // Asked once more after the writes: a coach who started typing meanwhile
    // keeps their form, and their commit — the newest edit — goes up instead.
    if (changesForm && syncOwnerRef.current === owner && formTakesNewer(onScreen)) {
      const records = await getGameDrafts(owner, onScreen).catch(() => [] as DraftRecord[]);
      if (records.some((d) => d.status === 'editing') && formTakesNewer(onScreen)) {
        formReloadsRef.current.set(onScreen, [...(formReloadsRef.current.get(onScreen) || []), Date.now()]);
        reloadBaseRef.current = new Map(records.filter((d) => d.status === 'editing').map((d) => [d.id, 'pending' as const]));
        // The half on screen stays on screen; the other is re-stashed from the
        // store, which holds both.
        resumeDraft(records, formRoleRef.current);
        clientLog.info('draft.sync', 'open form took a newer copy from another device', { gameId: onScreen });
        toast.info(t.draftUpdatedElsewhere, { lang: formData.lang });
      }
    }
    const pushes = new Map<string, DraftRecord[]>();
    for (const d of plan.push) {
      if (skip(d.gameId)) continue;
      pushes.set(d.gameId, [...(pushes.get(d.gameId) || []), d]);
    }
    // Uploads are for the coach's OTHER devices, so nothing on this one waits
    // for them: the boot reopens the form the coach was on right after this
    // pass, and must not sit behind two signatures going up a hall's line
    // first. A backup that cannot be made now is made on the next pass.
    void (async () => {
      for (const [gameId, records] of pushes) await parkDrafts(gameId, records).catch(() => {});
    })();
    return plan;
  };

  /** Passes run one after another: two at once would each plan from a store
   *  the other is about to change. */
  const runDraftSync = (owner: string): Promise<DraftSyncPlan | null> => {
    const next = draftSyncChainRef.current.catch(() => {}).then(() => syncDraftsWith(owner));
    draftSyncChainRef.current = next.catch(() => {});
    return next;
  };

  const canSyncDrafts = () => outboxOwnerId !== 'anon' && outboxOwnerId !== 'admin'
    && !isDemoMode() && draftStoreOk && didBootDraftsRef.current
    && (typeof navigator === 'undefined' || navigator.onLine !== false);

  syncDraftsRef.current = () => {
    if (!canSyncDrafts()) return;
    void runDraftSync(outboxOwnerId).catch(() => { /* offline, or the server said no — the next pass tries again */ });
  };

  /**
   * The server backup, always on. Deliberately a second, much slower clock than
   * the local commit: the device copy is what protects the last keystroke, this
   * one only has to outlive the device itself. A park that fails while offline
   * says nothing — a backup that nags in a hall with no signal is noise, and the
   * next park catches up.
   *
   * It is unconditional rather than opt-in because the failure it guards against
   * — a phone lost, stolen, drowned or simply dead — gives no warning and leaves
   * the coach nothing to fall back on. The endpoint scopes every read to the
   * session's own RC, so a parked draft is only ever visible to its author.
   */
  const parkNow = async (records: DraftRecord[], gameId: string) => {
    if (records.length === 0 || !gameId) return;
    // A parked draft belongs to a PERSON, so the server refuses a bare console
    // session — correctly. Not attempting it there keeps that refusal from
    // showing an admin a backup-failed warning on every observation they file.
    if (outboxOwnerId === 'admin') return;
    try {
      await parkDrafts(gameId, records);
      setParkFailed(false); setParkedOk(true);
    } catch (err) {
      // Only a server that ANSWERED and refused is worth a word: a missing
      // collection, a rejected size, a rate limit. A failed fetch is just the
      // gym's wifi, and the next park catches up.
      if ((err as { reachedServer?: boolean })?.reachedServer) setParkFailed(true);
    }
  };
  const parkSoon = () => {
    const gameId = selectedGameId;
    const owner = draftOwnerRef.current;
    if (parkTimerRef.current) clearTimeout(parkTimerRef.current);
    parkTimerRef.current = setTimeout(() => {
      parkTimerRef.current = null;
      // The STORE at fire time, never the snapshot this timer was armed with.
      // Forty-five seconds is long enough for the work to LEAVE the form: a send
      // blanks the record to a tombstone and deletes the parked copy, Discard and
      // the reset dialog delete both. Re-uploading what the form happened to hold
      // back then would put exactly what those paths destroyed back on the
      // server, where the next device's boot merge would adopt it as live work.
      void (async () => {
        const live = await getGameDrafts(owner, gameId).catch(() => [] as DraftRecord[]);
        // Filtered here rather than relying on parkDrafts' own filter: a list of
        // pure tombstones would otherwise slip past parkNow's empty check and
        // report a backup that no longer exists.
        await parkNow(live.filter((d) => d.status === 'editing'), gameId);
      })();
    }, 45_000);
  };
  const parkImmediately = () => {
    if (!draftContext) return;
    if (parkTimerRef.current) { clearTimeout(parkTimerRef.current); parkTimerRef.current = null; }
    const gameId = selectedGameId;
    void (async () => {
      // Through the same guard the autosave uses, rather than straight from the
      // form: a role already filed or queued must not be re-parked out of the
      // copy still sitting in memory.
      const live = await putDrafts(buildDraftRecords(draftOwnerRef.current), true).catch(() => [] as DraftRecord[]);
      await parkNow(live, gameId);
    })();
  };
  parkImmediatelyRef.current = parkImmediately;

  const commitDraft = async (): Promise<void> => {
    if (!draftContext) { setDraftUnsaved(false); return; }
    const records = buildDraftRecords(draftOwnerRef.current);
    if (records.length === 0) { setDraftUnsaved(false); return; }
    try {
      // ONE transaction for both roles, so the fields the two forms mirror —
      // the coach's signature and the score — commit together or not at all.
      // The store refuses to demote a role that has already been sent, so park
      // what it ACCEPTED rather than what this render offered it.
      const written = await putDrafts(records, true);
      void requestPersistentStorage();
      // Nothing this form owns is still a draft — every record it offered had
      // already been sent. Saying "Entwurf gespeichert" there would be a claim
      // about a write that deliberately did not happen.
      if (written.length === 0) { setDraftUnsaved(false); void refreshDrafts(); return; }
      setResumeHint(selectedGameId);
      setDraftUnsaved(false); setDraftSaveFailed(false); setDraftSavedAt(Date.now());
      void refreshDrafts();
      // The server backup rides on a much coarser clock than the local commit:
      // IndexedDB is what protects the last keystroke, this only has to survive
      // the device itself. Gated on the owner MATCHING, because the coach
      // hand-off flushes this function under the outgoing identity while the
      // session cookie already names the incoming one — parking there would
      // file A's work under B's name on the server.
      if (written.length > 0 && draftOwnerRef.current === outboxOwnerId) parkSoon();
    } catch {
      // Best-effort by construction: a draft write must NEVER throw into the
      // submit path, or a full disk would stop a finished observation reaching
      // the outbox. But it is SURFACED rather than swallowed — silence is right
      // for a counter and wrong for "did my work save?".
      setDraftSaveFailed(true);
    }
  };
  flushDraftNowRef.current = commitDraft;

  useEffect(() => {
    // EVERY exit path clears the pending flag. A flag stuck true parks the
    // service-worker reload for the life of the page.
    if (!draftContext || !draftWorth) { setDraftUnsaved(false); return; }
    // Only when it changes: a same-value setState here still queued an update
    // on every keystroke, and a fast typist on an iPad outran it — 50 in a row
    // and React threw "Maximum update depth exceeded" (#185, 01.12.2026).
    if (!draftUnsavedRef.current) setDraftUnsaved(true);
    const timer = setTimeout(() => { void commitDraft(); }, 1200);
    return () => clearTimeout(timer);
  }, [formData, dualFormData, tipsAndTricks, observationTarget, resultUnlocked,
      selectedCoacheeId, selectedCoacheeName, selectedCoacheeLevel,
      selectedGameId, draftContext, draftWorth]);

  useEffect(() => {
    // `pagehide` and a hidden `visibilitychange` are what actually fire when
    // iOS Safari kills a tab or an installed PWA — `beforeunload` does not fire
    // there at all, which is exactly the case this whole feature exists for.
    const flush = () => { void flushDraftNowRef.current(); parkImmediatelyRef.current(); notebookSync.flushOnHide(); };
    const onHide = () => {
      flush();
      // Leaving, not merely backgrounding: a backgrounded tab still holds the
      // work it must keep warning other tabs about.
      releaseDraft();
    };
    const onVis = () => { if (document.visibilityState === 'hidden') flush(); };
    window.addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', onVis);
    // Local only for the notebook: a page of ink inside the 1.5 s reload race
    // is cancelled by the reload anyway; the unsaved guard holds the reload
    // while a commit is pending.
    window.__svrzFlushDraft = () => Promise.all([flushDraftNowRef.current(), notebookSync.flushLocal()]).then(() => undefined);
    return () => {
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onVis);
      // The park is a 45 s promise this component cannot keep past its own life.
      // A coach hand-off UNMOUNTS App (AuthGate renders its children only while
      // authed) and re-cookies the session under the incoming coach seconds
      // later, so an armed timer would PUT the outgoing coach's ratings and both
      // signatures under the incoming coach's owner_id — precisely what the
      // owner check inside commitDraft exists to prevent. Cancelled rather than
      // flushed: the IndexedDB copy is untouched, so at most the last 45 s of
      // the SERVER backup is deferred to the next edit, and on logout the cookie
      // is being revoked anyway.
      if (parkTimerRef.current) { clearTimeout(parkTimerRef.current); parkTimerRef.current = null; }
      // A commit suspended on its IndexedDB round trip resumes AFTER this
      // cleanup and would arm a park the cleanup can no longer reach. Clearing
      // the owner is what that resume's guard reads, so the late park is dropped.
      draftOwnerRef.current = '';
      releaseDraft();
      delete window.__svrzFlushDraft;
    };
  }, []);

  // Advisory cross-tab claim. `claimDraft` is idempotent for an unchanged
  // triple and releases the previous observation itself, so this can run on
  // every relevant render without bookkeeping of its own.
  useEffect(() => {
    if (!draftContext) { releaseDraft(); return; }
    claimDraft(outboxOwnerId, selectedGameId, formData.role);
  }, [draftContext, outboxOwnerId, selectedGameId, formData.role]);

  useEffect(() => subscribeDraftClaims((n: DraftClaimNotice) => setDraftClaimedElsewhere(n.active)), []);

  // The coach's other devices, heard from: whenever this one comes back — to
  // the foreground, onto the network — and every half minute while it is in
  // use, it asks the server what changed elsewhere. The boot asks first, by
  // itself. Nothing the coach taps waits for it: a game opens from this
  // device's store at once, and these passes are what keep that store current.
  useEffect(() => {
    if (booting || outboxOwnerId === 'anon') return;
    const run = () => { if (document.visibilityState === 'visible') syncDraftsRef.current(); };
    window.addEventListener('online', run);
    document.addEventListener('visibilitychange', run);
    const timer = setInterval(run, 30_000);
    return () => {
      window.removeEventListener('online', run);
      document.removeEventListener('visibilitychange', run);
      clearInterval(timer);
    };
  }, [booting, outboxOwnerId]);

  // A form just put on screen asks at once whether another device holds a
  // newer copy: half a minute is long enough to start typing over it, and the
  // first keystroke makes this device's older work the newest. After the
  // render, not inside the open, so the pass already sees the form as open.
  useEffect(() => {
    if (booting || feedbackSubView !== 'feedbackForm' || !selectedGameId || !draftContext) return;
    syncDraftsRef.current();
  }, [booting, feedbackSubView, selectedGameId, draftContext]);

  // Commit and back up a captured signature at once, on the render that has it.
  // Fires for a cleared signature too — that also wants writing immediately.
  useEffect(() => {
    if (!sigFlushToken) return;
    void flushDraftNowRef.current();
    parkImmediatelyRef.current();
  }, [sigFlushToken]);

  // A resume that turns out to be impossible must hand the selection back to
  // the games list, which deferred its own auto-select while a resume was pending.
  const releaseAutoSelect = () => {
    autoResumeRef.current = '';
    clearResumeHint();
    if (!selectedGameIdRef.current && eligibleGames.length > 0) setSelectedGameId(eligibleGames[0].id);
  };

  const formDataFromDraft = (d: DraftRecord, has2SR: boolean): FeedbackFormData => {
    const role: FeedbackFormData['role'] = d.role === '2. SR' ? '2. SR' : '1. SR';
    // The language on screen, not the draft's: `lang` is the whole app's
    // language, and a draft written in German — on this device before the
    // toggle, or parked from another — used to switch the app to German on
    // resume. Ratings ride on item ids, so the draft reads the same either way.
    const lang: FeedbackFormData['lang'] = formData.lang;
    // Rebuilt from the catalogue in that language and projected by item id —
    // the inverse of toGermanFormData.
    const catalogue = role === '1. SR'
      ? adjustSectionsFor2SR(lang === 'DE' ? SECTIONS_1SR_DE : SECTIONS_1SR_EN, has2SR)
      : (lang === 'DE' ? SECTIONS_2SR_DE : SECTIONS_2SR_EN);
    return {
      ...INITIAL_DATA, role, lang,
      meta: { ...INITIAL_DATA.meta, ...(d.meta || {}) },
      results: { ...INITIAL_DATA.results, ...(d.results || {}) } as Results,
      sections: catalogue.map((s) => ({
        ...s, items: s.items.map((i) => ({ ...i, rating: d.ratings?.[i.id] || '' })),
      })),
      signature: d.signature || '',
      // INITIAL_DATA leaves this undefined rather than '', and the difference is
      // load-bearing for the mandatory-signature gate.
      rcSignature: d.rcSignature || undefined,
      attachedDocs: normalizeAttachedDocs(d.attachedDocs),
    };
  };

  /** `preferRole`: the half the URL names. Otherwise the most recently edited
   *  half is the one put on screen, and the other is stashed. */
  const resumeDraft = (records: DraftRecord[], preferRole?: '1. SR' | '2. SR' | null) => {
    const editing = records.filter((d) => d.status === 'editing' && (d.schema ?? 1) <= DRAFT_SCHEMA);
    if (editing.length === 0) { releaseAutoSelect(); draftLoadingRef.current = ''; return; }
    const game = eligibleGames.find((g) => g.id === editing[0].gameId);
    if (!game) { setBackendNotice(t.draftGameMissing); releaseAutoSelect(); draftLoadingRef.current = ''; return; }
    const has2SR = !!game.secondReferee;   // THIS game, not a stale flag from the last one
    // A record saved before 2026-10-17 carries the tab that was on screen, on
    // both halves alike and with the same timestamp: the one whose own role
    // matches it is the half the coach was looking at.
    const onItsTab = (d: DraftRecord) => d.observationTarget === (d.role === '2. SR' ? '2SR' : '1SR');
    const live = (preferRole && editing.find((d) => d.role === preferRole))
      || editing.slice().sort((a, b) => (b.updatedAt - a.updatedAt) || (Number(onItsTab(b)) - Number(onItsTab(a))))[0];
    const other = editing.find((d) => d.role !== live.role);

    const stash: typeof dualFormData = { '1. SR': null, '2. SR': null };
    if (other) stash[other.role] = { formData: formDataFromDraft(other, has2SR), tipsAndTricks: other.tipsAndTricks };

    // "Both" is gone from the toggle (2026-09-24), so the tab is the half the
    // form shows, always — taken from the role, never from the record's saved
    // tab, which older builds wrote onto the stashed half too.
    const target: '1SR' | '2SR' = live.role === '2. SR' ? '2SR' : '1SR';

    setSelectedGameId(game.id);
    setSelectedCoacheeId(live.coacheeId);
    setSelectedCoacheeName(live.coacheeName);
    setSelectedCoacheeLevel(live.coacheeLevel);
    setOpenFeedbackId(null); setOpenFeedbackMine(false); setFeedbackLocked(false); setReopenedId('');
    setResultUnlocked(live.resultUnlocked);
    setObservationTarget(target);
    setFormData(formDataFromDraft(live, has2SR));
    setTipsAndTricks(live.tipsAndTricks);
    setDualFormData(stash);
    setFeedbackSubView('feedbackForm');
    draftOwnerRef.current = outboxOwnerId;
    draftLoadingRef.current = '';
    autoResumeRef.current = '';

    // Filing writes the form's score onto the game, so a draft that disagrees
    // with a score published since would overwrite it without anyone noticing.
    // Put the disagreement in front of the coach instead.
    setDraftScoreConflict(
      live.resultUnlocked && game.game_result && game.game_result !== (live.meta.ergebnis || '')
        ? game.game_result : ''
    );
  };

  /**
   * The Home banner's "Weiterarbeiten". The row it sits on was built from the
   * `drafts` render state, which can lag the store by one send: the record it
   * shows may already be a tombstone. So the store is asked first, and a row
   * whose work has since been filed is dropped instead of reopened as a form.
   * `shown` is the fallback for a store that cannot be read at all.
   */
  const resumeFromBanner = async (gameId: string, shown: DraftRecord[]) => {
    let found: DraftRecord[] | null = null;
    try { found = await getGameDrafts(outboxOwnerId, gameId); } catch { found = null; }
    if (found) {
      const editing = found.filter((d) => d.status === 'editing' && (d.schema ?? 1) <= DRAFT_SCHEMA);
      if (editing.length === 0) { void refreshDrafts(); return; }
      resumeDraft(found);
      return;
    }
    resumeDraft(shown);
  };

  const resumeDraftForGame = async (gameId: string, preferRole?: '1. SR' | '2. SR') => {
    try {
      const found = await getGameDrafts(outboxOwnerId, gameId);
      // Latest-wins: handleSelectGame claims draftLoadingRef for each game it
      // opens, so a read for a game the coach has since left must neither put
      // its draft over the new one nor release the new game's autosave guard.
      if (draftLoadingRef.current !== gameId) return;
      const editing = found.filter((d) => d.status === 'editing' && (d.schema ?? 1) <= DRAFT_SCHEMA);
      // No draft is the normal case: leave the fresh-game reset handleSelectGame
      // already performed exactly as it is.
      if (editing.length === 0) { draftLoadingRef.current = ''; return; }
      // The unfiltered list: resumeDraft filters internally.
      resumeDraft(found, preferRole);
      toast.success(t.draftRestored, { lang: formData.lang });
    } catch { if (draftLoadingRef.current === gameId) draftLoadingRef.current = ''; }
  };

  const discardDraft = async (gameId: string) => {
    const ok = await confirmDialog({
      title: t.draftDiscardTitle,
      message: t.draftDiscardMsg,
      confirmLabel: t.draftDiscard,
      cancelLabel: formData.lang === 'DE' ? 'Abbrechen' : 'Cancel',
      tone: 'danger',
      lang: formData.lang,
    });
    if (!ok) return;
    try { await deleteDraft(outboxOwnerId, gameId); } catch { /* nothing to undo */ }
    // Discard means gone, including the server copy — leaving it parked would
    // resurrect the work on the next device the coach signs in on — and the
    // tombstone it leaves takes the copies on the coach's other devices too.
    void unparkDrafts(gameId, 'both').catch(() => {});
    if (gameId === selectedGameId) {
      // The form for THIS game is still in memory, and every flush path rebuilds
      // its record from that memory — handleSelectGame flushes before it does
      // anything else, so the next tap on the game wrote the discarded work
      // straight back and handed it over with a "restored" toast. Discard has to
      // take the copy on screen too, or "lässt sich nicht rückgängig machen" is
      // undone by one tap.
      doResetForm();
    }
    clearResumeHint();
    void refreshDrafts();
  };

  /** `/form/<game>/<half>` landed on by Back/Forward, or typed. Opens that
   *  game's form — or, when it is the game already selected and not a filed
   *  record, only swaps the half. The form's memory is left alone on purpose:
   *  re-selecting the game would flush, reset and re-read the draft, and
   *  with IndexedDB blocked the re-read comes back empty.
   *
   *  The token is the match number or a record id (resolveGameToken), and it
   *  is the RESOLVED id that is held against the selection: a Back onto
   *  `/form/g1/1sr` while `/form/2345678/1sr` is on screen is the same form,
   *  and re-selecting it would flush the draft it is showing. A token nobody
   *  answers to is the selection when it is what the selection was written
   *  as before its game left the list (rememberedIdOf) — the entry under a
   *  notebook opened over such a form still names that form — and is
   *  compared as written otherwise. (`<EligibleGame>` spelled out for the
   *  same reason as openDeepLink's `<Coachee>`: the list state is untyped
   *  here, and inference from `any` lands on the helper's constraint, which
   *  handleSelectGame will not take.) */
  const openGameRoute = (token: string, role: AppRoute['role']) => {
    const game = resolveGameToken<EligibleGame>(token, eligibleGames, seasonStartYear);
    if ((game?.id ?? rememberedIdOf(rememberedGameTokenRef, token) ?? token.trim()) === selectedGameId && !openFeedbackId) {
      if (role && role !== formData.role) toggleRole();
      return;
    }
    // Outside the season on screen counts as not found: the list hides such a
    // game, and a link from last March must not open a blank form on it.
    if (!game || !inSeasonOrManual(game)) {
      setBackendNotice(formData.lang === 'DE'
        ? 'Spiel nicht gefunden, vielleicht aus einer anderen Saison.'
        : 'Game not found, possibly from a different season.');
      setFeedbackSubView('coachees');
      setListTab('games');
      return;
    }
    handleSelectGame(game, undefined, role || undefined);
  };
  // Back/Forward reaches it through a ref, like openDeepLink: the listener is
  // registered once and must not close over a stale game list.
  const openGameRouteRef = useRef(openGameRoute);
  openGameRouteRef.current = openGameRoute;

  /** The record id the URL's game token names, once the eligible list is in
   *  hand — '' when the URL names no game. A token nobody answers to is kept
   *  as written: it can still be the record id of a draft whose game has
   *  left the list, and the boot below then says so. */
  const urlGameRecordId = (): string => initialRoute.gameId
    ? (resolveGameToken(initialRoute.gameId, eligibleGames, seasonStartYear)?.id ?? initialRoute.gameId)
    : '';

  /** The game the URL named on arrival, opened once the roster is here — a
   *  blank form, or its draft if this coach has one. Returns false when there
   *  was nothing to open, so the caller falls back to the ordinary auto-select. */
  const openUrlGame = (): boolean => {
    if (!initialRoute.gameId || urlGameOpenedRef.current) return false;
    urlGameOpenedRef.current = true;
    setLandingSettled(true);
    const game = resolveGameToken<EligibleGame>(initialRoute.gameId, eligibleGames, seasonStartYear);
    if (!game || !inSeasonOrManual(game)) {
      // Deleted, on another season, or somebody else's link. Say so; landing
      // silently on the games list looks like the link simply did nothing.
      setBackendNotice(formData.lang === 'DE'
        ? 'Spiel nicht gefunden, vielleicht aus einer anderen Saison.'
        : 'Game not found, possibly from a different season.');
      setFeedbackSubView('coachees');
      setListTab('games');
      return false;
    }
    handleSelectGame(game, undefined, initialRoute.role || undefined);
    return true;
  };

  // Boot: is there a store at all, is there anything old to retire, and was the
  // coach on a form a moment ago (or does the URL say which form to open)?
  useEffect(() => {
    if (booting || didBootDraftsRef.current || outboxOwnerId === 'anon') return;
    didBootDraftsRef.current = true;
    void (async () => {
      const available = await draftStoreAvailable();
      setDraftStoreOk(available);
      if (!available) { if (!openUrlGame()) releaseAutoSelect(); return; }
      try { await pruneDrafts(outboxOwnerId); } catch { /* a prune failure is not worth a word */ }
      // Whatever this coach parked on the server, merged in — and whatever was
      // sent or discarded on another device, taken out. On a brand-new or wiped
      // device this is the ONLY thing that brings the work back. A local
      // 'queued' or 'filed' record ALWAYS wins over a parked copy: restoring
      // over it would re-arm a submission that has already gone.
      if (outboxOwnerId !== 'admin') {
        try { await runDraftSync(outboxOwnerId); } catch { /* offline, or nothing parked */ }
      }
      let mine: DraftRecord[] = [];
      try { mine = await listDrafts(outboxOwnerId); } catch { /* ignore */ }
      setDrafts(mine);
      // The URL's game as a record id: `/form/2345678/2sr` names its draft
      // by the match number, the draft store keys by the record id, and the
      // two meet here — through the eligible list, which the boot waited
      // for. The session hint is a record id already.
      const urlGame = urlGameRecordId();
      const wanted = initialRoute.gameId && autoResumeRef.current === initialRoute.gameId ? urlGame : autoResumeRef.current;
      const forGame = wanted
        ? mine.filter((d) => d.gameId === wanted && d.status === 'editing' && (d.schema ?? 1) <= DRAFT_SCHEMA)
        : [];
      // Silent, no dialog: the tab is the same one the coach was typing in a
      // second ago. A COLD start deliberately gets the banner instead — on a
      // shared tablet, jumping into the previous session's screen would be wrong.
      if (forGame.length > 0 && eligibleGames.some((g) => g.id === wanted)) {
        draftOwnerRef.current = outboxOwnerId;
        // The URL's game, when it is the one: the draft IS the open, and the
        // half it names is the half to show.
        if (urlGame && wanted === urlGame) { urlGameOpenedRef.current = true; setLandingSettled(true); }
        resumeDraft(mine.filter((d) => d.gameId === wanted), urlGame && wanted === urlGame ? initialRoute.role : null);
        toast.success(t.draftRestored, { lang: formData.lang });
      } else if (!openUrlGame()) {
        releaseAutoSelect();
      }
    })();
  }, [booting, outboxOwnerId, eligibleGames.length]);

  // An owner flip that does NOT unmount — a privilege change, or a session that
  // gains an RC id in place. The outgoing coach's form can still be on screen,
  // so flush it under the OUTGOING id, then stop writing until the incoming
  // coach picks a game of their own. (A hand-off through switchRc unmounts App
  // instead; that path is covered by the lifecycle effect's cleanup.)
  const lastDraftOwnerRef = useRef(outboxOwnerId);
  useEffect(() => {
    if (lastDraftOwnerRef.current === outboxOwnerId) return;
    void commitDraft();
    // Same reasoning as the unmount cleanup, for an owner flip that does NOT
    // unmount (a privilege change turning 'anon'/'admin' into an RC id).
    if (parkTimerRef.current) { clearTimeout(parkTimerRef.current); parkTimerRef.current = null; }
    lastDraftOwnerRef.current = outboxOwnerId;
    draftOwnerRef.current = '';
    releaseDraft();
    // The notebook belongs to a person too: its pages go with the owner.
    notebookSync.reset();
    setPadOpen(false);
    setDrafts([]); setDraftScoreConflict(''); setDraftSaveFailed(false);
    setParkFailed(false); setParkedOk(false);
    clearResumeHint();
    void refreshDrafts();
  }, [outboxOwnerId]);

  const hasEditingDraft = (gameId: string) => drafts.some((d) => d.gameId === gameId && d.status === 'editing');
  const draftIsOverdue = (gameId: string) => draftGroups.some((g) => g.gameId === gameId && g.overdue);

  /**
   * One row per game, newest first. `filed` tombstones are deliberately left
   * out: they exist so a reload cannot re-arm a submission that already went,
   * which is bookkeeping the coach has no action to take on. What earns a row is
   * work that is unfinished ('editing') or still in flight ('queued').
   */
  const draftGroups = useMemo(() => {
    const byGame = new Map<string, DraftRecord[]>();
    for (const d of drafts) {
      if (d.status === 'filed') continue;
      const list = byGame.get(d.gameId) || [];
      list.push(d);
      byGame.set(d.gameId, list);
    }
    return Array.from(byGame.entries()).map(([gameId, list]) => {
      const game = eligibleGames.find((g) => g.id === gameId);
      const editing = list.filter((d) => d.status === 'editing');
      // A role the server has since closed cannot be resumed, but the draft is
      // never deleted for it — the coach discards it, or the age prune does.
      // (The coach's OWN report retires the draft on every device once it has
      // heard from the server, see draftSync.ts — so what stays here is a role
      // closed by someone else, or a device that has been offline since.)
      const allClosed = editing.length > 0 && editing.every((d) => !!game?.feedbackClosedRoles?.includes(d.role));
      return {
        gameId,
        list,
        // Named the way a person names a game — "#<Nr.> · teams" — off what
        // the draft itself remembers, so a game that has left the list (the
        // sync dropped it, the season rolled over) still reads as that game
        // and not as a record id nobody can look up. The game row fills in
        // whatever the draft did not store.
        label: gameLabel({
          matchNo: list[0].matchNo || game?.matchNo,
          teams: list[0].label, homeTeam: game?.homeTeam, awayTeam: game?.awayTeam,
          date: game?.date,
        }),
        updatedAt: list.reduce((max, d) => Math.max(max, d.updatedAt || 0), 0),
        roles: list.map((d) => d.role).join(' · '),
        queued: list.some((d) => d.status === 'queued'),
        stale: editing.length > 0 && editing.every((d) => draftIsStale(d)),
        ageDays: editing.length > 0 ? Math.min(...editing.map((d) => draftAgeDays(d))) : 0,
        gameDate: game?.date || '',
        /**
         * The match is over and the report never went. An observation is written,
         * signed and sent at the hall, so a draft that outlives its own game by a
         * day is not a coach taking their time — it is a report the referee and
         * the association are still waiting for. A day of slack, so a late match
         * that runs past midnight is never accused of anything. Never for a
         * role already closed: its report is filed, and a red "not sent" over it
         * is a false alarm (Luca, 19.10.2026).
         */
        overdue: editing.length > 0 && !allClosed && !!game?.date
          && Number.isFinite(Date.parse(game.date))
          && Date.now() > Date.parse(game.date) + 24 * 60 * 60 * 1000,
        allClosed,
        resumable: editing.length > 0 && !!game,
        missing: !game,
        records: editing,
      };
    }).sort((a, b) => b.updatedAt - a.updatedAt);
  }, [drafts, eligibleGames]);

  const handleExportDraft = async () => {
    const lang = formData.lang;
    try {
      // Built from LIVE React state, not from the store, so the rescue button
      // still works while IndexedDB is refusing writes — which is precisely when
      // a coach is told to press it. It needs no lazy chunk either, so unlike
      // the PDF it cannot fail on the deploy the coach is trying to survive.
      const records = buildDraftRecords(outboxOwnerId);
      if (records.length === 0) { toast.error(t.draftImportEmpty, { lang }); return; }
      const text = encodeDraftFile(records, {
        game: selectedGame,
        author: { ownerId: outboxOwnerId, name: rcAuth.rcName || '' },
      });
      const name = draftFileName({
        id: selectedGame?.id || '', matchNo: selectedGame?.matchNo || '',
        date: selectedGame?.date || '', league: selectedGame?.league || '',
        location: selectedGame?.location || '',
        homeTeam: selectedGame?.homeTeam || '', awayTeam: selectedGame?.awayTeam || '',
        firstReferee: selectedGame?.firstReferee || '', secondReferee: selectedGame?.secondReferee || '',
      }, lang);
      const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
      const file = new File([blob], name, { type: 'application/json' });
      // Share sheet first: on iOS and inside an installed PWA it is the only
      // route into Files, AirDrop or WhatsApp — the mirror of handleDownloadPdf.
      if (navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: t.draftExport, files: [file] });
        toast.success(t.draftExportOk, { lang });
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = name; a.click();
      URL.revokeObjectURL(url);
      toast.success(t.draftExportOk, { lang });
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;   // the coach dismissed the share sheet
      toast.error(t.draftSaveFailed, { lang });
    }
  };

  const handleImportDraftFile = async (file: File) => {
    const lang = formData.lang;
    // Size checked BEFORE the read, so a huge file cannot stall a tablet first.
    if (file.size > DRAFT_MAX_BYTES) { toast.error(t.draftImportTooBig, { lang }); return; }
    let res;
    try { res = decodeDraftFile(await file.text(), file.size, KNOWN_RATING_IDS); }
    catch { toast.error(t.draftImportBroken, { lang }); return; }
    if (!res.ok || !res.file) {
      toast.error(res.reason === 'too-new' ? t.draftImportTooNew
        : res.reason === 'kind' ? t.draftImportBadFile
        : res.reason === 'empty' ? t.draftImportEmpty
        : res.reason === 'too-big' ? t.draftImportTooBig
        : t.draftImportBroken, { lang });
      return;
    }
    const f = res.file;
    // Bind to a game on THIS device. Without a bound game the form has no
    // 2-referee flag and no send target, and the coach gets a dead form with
    // no explanation.
    const game = eligibleGames.find((g) => g.id === f.game.id)
      ?? eligibleGames.find((g) => !!f.game.matchNo && g.matchNo === f.game.matchNo);
    if (!game) { toast.error(t.draftGameMissing, { lang }); return; }

    const foreign = !!f.author.ownerId && f.author.ownerId !== outboxOwnerId;
    if (foreign) {
      const ok = await confirmDialog({
        title: lang === 'DE' ? 'Fremden Entwurf laden?' : 'Load someone else’s draft?',
        message: lang === 'DE'
          ? `Dieser Entwurf wurde von ${f.author.name || 'einer anderen Person'} geschrieben. Die Unterschriften werden NICHT übernommen: Du unterschreibst selbst, und der Bericht wird unter deinem Namen eingereicht.`
          : `This draft was written by ${f.author.name || 'another coach'}. The signatures are NOT carried over: you sign it yourself, and the report is filed under your name.`,
        confirmLabel: lang === 'DE' ? 'Laden' : 'Load',
        cancelLabel: lang === 'DE' ? 'Abbrechen' : 'Cancel',
        tone: 'danger', lang,
      });
      if (!ok) return;
    }
    let existing: DraftRecord[] = [];
    try { existing = await getGameDrafts(outboxOwnerId, game.id); } catch { /* treat as none */ }
    if (existing.some((d) => d.status === 'editing')) {
      const ok = await confirmDialog({
        title: t.draftImportReplaceTitle,
        message: `${f.game.homeTeam} vs ${f.game.awayTeam}. ` + (lang === 'DE'
          ? 'Die gespeicherten Eingaben zu diesem Spiel werden ersetzt.'
          : 'Your saved entries for this game will be replaced.'),
        confirmLabel: lang === 'DE' ? 'Ersetzen' : 'Replace',
        cancelLabel: lang === 'DE' ? 'Abbrechen' : 'Cancel',
        tone: 'danger', lang,
      });
      if (!ok) return;
    }
    const records = f.drafts.map((p) => draftRecordFromFilePart(p, game, foreign));
    try { await putDrafts(records); } catch { toast.error(t.draftSaveFailed, { lang }); return; }
    await refreshDrafts();
    draftOwnerRef.current = outboxOwnerId;
    resumeDraft(records);            // imported and autosaved drafts take ONE path into the form
    toast.success(t.draftImportOk, { lang });
  };

  const draftRecordFromFilePart = (p: DraftFilePart, game: EligibleGame, foreign: boolean): DraftRecord => {
    const role: DraftRecord['role'] = p.role === '2. SR' ? '2. SR' : '1. SR';
    // The rich-text fields reach innerHTML further down. That sink is already
    // safe, but a file picked off disk is input from outside the app and is
    // sanitised at the boundary, where the trust actually changes.
    const results: Record<string, string> = { ...(p.results || {}) };
    for (const key of ['bemerkungen', 'highlights', 'improvements', 'goals']) {
      if (typeof results[key] === 'string') results[key] = sanitizeRich(results[key]);
    }
    return {
      id: draftKey(outboxOwnerId, game.id, role),
      schema: DRAFT_SCHEMA, ownerId: outboxOwnerId, gameId: game.id, role,
      updatedAt: Date.now(), status: 'editing', submissionKey: '',
      label: `${game.homeTeam} vs ${game.awayTeam}`, matchNo: game.matchNo || '',
      observationTarget: p.observationTarget, resultUnlocked: !!p.resultUnlocked,
      coacheeId: '', coacheeName: p.coacheeName || '', coacheeLevel: p.coacheeLevel || '',
      lang: p.lang === 'EN' ? 'EN' : 'DE',
      // Carrying coach A's ink into a report filed under coach B's name forges a
      // document that the send-time validation would happily pass — it only ever
      // checks that a signature string is non-empty.
      meta: foreign ? { ...(p.meta || {}), rc: rcAuth.rcName || '' } : { ...(p.meta || {}) },
      ratings: { ...(p.ratings || {}) },
      results,
      signature: foreign ? '' : (p.signature || ''),
      rcSignature: foreign ? '' : (p.rcSignature || ''),
      tipsAndTricks: p.tipsAndTricks || '',
      attachedDocs: normalizeAttachedDocs(p.attachedDocs),
      extra: p.extra,
    };
  };

  // The one bridge from the notebook into the report. Verbatim pages joined by
  // a blank line, through the same writes the ExpandableTextarea makes; the
  // greyed wrapper only blocks pointer events, so the gate is re-checked here.
  // No server call: /api/feedback/submit stays the only door.
  const padCanInsert = feedbackSubView === 'feedbackForm' && !!selectedGame && !formDisabled && !openFeedbackId && !isDemoMode() && draftLoadingRef.current === '';
  const importPagesIntoForm = (field: PadField, pages: NotebookPage[]) => {
    if (!padCanInsert || !selectedGame) return;
    const block = importBlock(pages);
    if (!block) return;
    if (field === 'tips') {
      const plain = richToPlain(block);
      setTipsAndTricks((prev) => (prev ? `${prev.replace(/\s+$/, '')}\n${plain}` : plain));
    } else {
      const key = field as 'bemerkungen' | 'highlights' | 'improvements' | 'goals';
      setFormData((prev) => ({ ...prev, results: { ...prev.results, [key]: appendToRich(prev.results[key] || '', block) } }));
    }
    // `g` stays the record id — it is what the sheet matches "used here" on;
    // the label beside it is what the "übernommen" line reads.
    const label = gameLabel(selectedGame);
    notebookSync.markUsed(pages.map((p) => p.pageId), { f: field, r: formData.role, g: selectedGame.id, label, t: Date.now() });
    const tp = PAD_STRINGS[formData.lang] || PAD_STRINGS.DE;
    const fieldLabel = { bemerkungen: tp.padInsertRemarks, highlights: tp.padInsertHighlights, improvements: tp.padInsertImprovements, goals: tp.padInsertGoals, tips: tp.padInsertTips }[field];
    toast.success(padFill(pages.length === 1 ? tp.padInserted1 : tp.padInsertedN, { n: pages.length, field: fieldLabel }), { lang: formData.lang });
  };
  const padInsert: InsertContext | null = padCanInsert && selectedGame
    ? { role: formData.role, gameId: selectedGame.id, label: gameLabel(selectedGame), name: getRefereeForRole(selectedGame, formData.role) || '', onInsert: importPagesIntoForm }
    : null;
  // Hidden for the console (the server refuses it anyway), for a session with no
  // identity, in the demo ("nothing is stored" must stay literally true) and for
  // an admin who is being sent to /admin.
  // The list screens carry the bottom nav; the form and the other sub-views keep their Back button.
  const bottomNav = feedbackSubView === 'coachees';
  // The tabs on that bar share the window's one scroll: each opens where it
  // was left, or at the top the first time, instead of at the offset of the
  // tab before it (clamped to its bottom when shorter).
  const forgetTabScroll = useTabScroll(listTab, bottomNav);
  // Whatever is scrolled into view (keyboard focus, scrollIntoView, a row
  // opened near the foot of the page) stops above the bar, not under it. From
  // lg up the bar is a rail at the side and there is nothing to stop above.
  useEffect(() => {
    const root = document.documentElement;
    const wide = window.matchMedia?.('(min-width: 64rem)');
    const apply = () => {
      root.style.scrollPaddingBottom = bottomNav && !wide?.matches ? 'calc(6rem + env(safe-area-inset-bottom, 0px))' : '';
    };
    apply();
    wide?.addEventListener?.('change', apply);
    return () => { wide?.removeEventListener?.('change', apply); root.style.scrollPaddingBottom = ''; };
  }, [bottomNav]);
  const padLauncher = outboxOwnerId !== 'admin' && outboxOwnerId !== 'anon' && !isDemoMode() && !homelessAdmin;
  const tpPad = PAD_STRINGS[formData.lang] || PAD_STRINGS.DE;
  // A page not yet in IndexedDB, a write that failed, or a device that cannot
  // store at all with pages the server has not acknowledged: the reload waits.
  const padUnsaved = padStatus.local === 'saving' || padStatus.local === 'failed' || (padStatus.serverOnly && padStatus.dirty > 0);

  const formIsDirty = !formDisabled && draftHasWork(formData, tipsAndTricks);
  /**
   * Work that exists NOWHERE ELSE. This used to stay true until the whole
   * observation was SENT, so a deploy could be postponed for the length of a
   * match; it now covers only the ~1.2 s between a keystroke and the commit —
   * or, when the device cannot store drafts at all (private mode, blocked
   * IndexedDB, demo) or the write is failing, for as long as that lasts, which
   * is exactly when postponing the reload is still the right answer.
   */
  // The notebook's clause sits OUTSIDE the form's: on a filed record formIsDirty
  // is false by construction, and a page typed there must still hold a reload.
  const workUnsaved = (formIsDirty && (!draftContext || draftUnsaved || draftSaveFailed)) || padUnsaved;
  useEffect(() => {
    window.__svrzFormDirty = workUnsaved;
    if (!workUnsaved) window.dispatchEvent(new Event('svrz:form-clean'));
    // The effect had no cleanup, so unmounting while dirty left the flag up and
    // blocked every reload for the life of the page.
    return () => { window.__svrzFormDirty = false; };
  }, [workUnsaved]);

  useEffect(() => {
    // The durable draft IS the close guard; this is only the fallback, and it is
    // registered ONLY while the work really is unsaved — it does not fire on an
    // iOS tab kill, it costs bfcache while attached, and it must never nag about
    // work that is already on disk.
    if (!workUnsaved) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [workUnsaved]);

  // Whom the single-mode confirm dialog says the report goes to: the coachee
  // the OPEN FORM is about (the slot's row, as the meta-fill resolved it), not
  // the coachee whose row the coach navigated from. Those two part company the
  // moment the role is flipped on a game with two coachees on the whistle —
  // and the dialog then named one referee over a report about the other.
  const observedCoacheeInfo = useMemo(() => {
    const c = coachees.find(c => c.id === observedCoacheeId);
    return {
      email: c?.email || '',
      fullName: c?.full_name || [c?.first_name, c?.last_name].filter(Boolean).join(' ') || '',
    };
  }, [coachees, observedCoacheeId]);
  const observedCoacheeEmail = observedCoacheeInfo.email;

  /** The form back to blank, in memory only. Also what a draft sync uses when
   *  it changed the copy of the game this memory belongs to: the store holds
   *  the current work then, and opening the game again reads it from there. */
  const clearFormInMemory = () => {
    setFormData((prev) => ({
      ...prev,
      sections: adjustSectionsFor2SR(
        prev.lang === 'DE'
          ? (prev.role === '1. SR' ? SECTIONS_1SR_DE : SECTIONS_2SR_DE)
          : (prev.role === '1. SR' ? SECTIONS_1SR_EN : SECTIONS_2SR_EN),
        gameHas2SR
      ),
      results: { ...INITIAL_DATA.results },
      // The confirm dialog promises everything is cleared, so the signatures go
      // too — they are the one field a stale value could smuggle past validation.
      signature: '',
      rcSignature: undefined,
      attachedDocs: [],
    }));
    setFeedbackLocked(false);
    setOpenFeedbackId(null);
    setOpenFeedbackMine(false);
    setTipsAndTricks('');
    setDualFormData({ '1. SR': null, '2. SR': null });
  };

  clearFormInMemoryRef.current = clearFormInMemory;

  const doResetForm = () => {
    clearFormInMemory();
    setShowConfirmModal(null);
    // The confirm dialog promises everything is cleared — including the copy on
    // disk, or "clear" would be a lie the next reload exposes.
    void deleteDraft(outboxOwnerId, selectedGameId).catch(() => {});
    void unparkDrafts(selectedGameId, 'both').catch(() => {});
    clearResumeHint();
    setDraftScoreConflict('');
    void refreshDrafts();
  };

  const resetForm = () => {
    setShowConfirmModal('reset');
  };

  /** Moving to the OTHER referee of this visit. Everything that says "this
   *  report is done" belongs to the half that was filed, not to the evening:
   *  the lock, and the filed record the form was showing after its send —
   *  which is what made the other referee's form read as submitted, refuse
   *  every edit and offer no send at all. The server's own
   *  `feedbackClosedRoles` keeps a filed role closed on its own. */
  const leaveFiledRole = () => {
    setFeedbackLocked(false);
    setOpenFeedbackId(null);
    setOpenFeedbackMine(false);
    setReopenedId('');
  };

  /**
   * The half just switched to had nothing in memory. That is the case whenever
   * the form was reached through the OTHER half's filed report: Home opens the
   * sent 2. SR, the 1SR tab is tapped, and no draft of this game was ever read.
   * The 1. SR came up blank although its draft was right there in the store —
   * Jérôme's, typed on the laptop, filled in a second time on the phone (Luca,
   * 20.10.2026). And since a form reached that way never claimed an owner,
   * the second filling was not saved either, not even on the phone.
   *
   * So the store is asked, and its copy put on screen if the coach is still on
   * that half. Until it answers the autosave holds still (draftLoadingRef): the
   * blank form must not be written over the draft it is about to show.
   */
  const loadStoredHalf = (gameId: string, role: FeedbackFormData['role']) => {
    if (!gameId || isDemoMode() || !draftStoreOk || outboxOwnerId === 'anon' || outboxOwnerId === 'admin') return;
    const owner = outboxOwnerId;
    // Work typed into this half is the signed-in coach's from here on.
    draftOwnerRef.current = owner;
    draftLoadingRef.current = gameId;
    const token = `${gameId}|${role}|${Date.now()}`;
    halfLoadRef.current = token;
    void (async () => {
      try {
        const found = await getGameDrafts(owner, gameId);
        if (halfLoadRef.current !== token || draftLoadingRef.current !== gameId) return;
        const d = found.find((r) => r.role === role && r.status === 'editing' && (r.schema ?? 1) <= DRAFT_SCHEMA);
        if (!d) return;
        const game = eligibleGames.find((g) => g.id === gameId);
        // Guarded by role: what lands is this half's, or nothing.
        setFormData((prev) => (prev.role === role ? formDataFromDraft(d, game ? !!game.secondReferee : gameHas2SR) : prev));
        setTipsAndTricks(d.tipsAndTricks);
        if (d.coacheeId) {
          setSelectedCoacheeId(d.coacheeId);
          setSelectedCoacheeName(d.coacheeName);
          setSelectedCoacheeLevel(d.coacheeLevel);
        }
        setResultUnlocked(d.resultUnlocked);
        toast.success(t.draftRestored, { lang: formData.lang });
        // And the newest copy anywhere, now that this form is the open one.
        syncDraftsRef.current();
      } catch { /* the blank half stays, and saves as before */ }
      finally {
        if (halfLoadRef.current === token) {
          halfLoadRef.current = '';
          if (draftLoadingRef.current === gameId) draftLoadingRef.current = '';
        }
      }
    })();
  };

  /** A switch of half abandons a read still out for the previous one. */
  const cancelHalfLoad = () => {
    if (!halfLoadRef.current) return;
    halfLoadRef.current = '';
    if (draftLoadingRef.current === selectedGameId) draftLoadingRef.current = '';
  };

  const changeObservationTarget = (target: '1SR' | '2SR' | 'both') => {
    if (target === observationTarget) return;
    void flushDraftNowRef.current();
    cancelHalfLoad();
    setObservationTarget(target);
    if (target === 'both') {
      // Keep the current role's form on screen; the other role starts blank (or from its stash) when switched to
      return;
    }
    const newRole: FeedbackFormData['role'] = target === '1SR' ? '1. SR' : '2. SR';
    if (formData.role === newRole) return;
    leaveFiledRole();
    // Stash the current role's work so nothing is lost if the user returns to "both"
    setDualFormData(prev => ({
      ...prev,
      [formData.role]: { formData: { ...formData }, tipsAndTricks },
    }));
    const saved = dualFormData[newRole];
    if (saved) {
      setFormData(saved.formData);
      setTipsAndTricks(saved.tipsAndTricks);
    } else {
      const lang = formData.lang;
      const newSections = newRole === '1. SR'
        ? adjustSectionsFor2SR(lang === 'DE' ? SECTIONS_1SR_DE : SECTIONS_1SR_EN, gameHas2SR)
        : (lang === 'DE' ? SECTIONS_2SR_DE : SECTIONS_2SR_EN);
      setFormData(prev => ({
        ...INITIAL_DATA,
        lang,
        role: newRole,
        sections: newSections,
        // Same coach, same visit — they have already signed if they signed
        // the other role's form.
        rcSignature: prev.rcSignature,
        meta: {
          ...prev.meta,
          srName: selectedGame ? getRefereeForRole(selectedGame, newRole) || '' : '',
          srNiveau: '',
          gruppe: '',
        },
      }));
      setTipsAndTricks(demoTips());
      loadStoredHalf(selectedGameId, newRole);
    }
  };

  const toggleRole = () => {
    // Flushed before the swap, so a crash can never leave the stashed role a
    // role-switch of typing behind.
    void flushDraftNowRef.current();
    cancelHalfLoad();
    leaveFiledRole();
    const currentRole = formData.role;
    const newRole = currentRole === '1. SR' ? '2. SR' : '1. SR';

    if (dualMode) {
      // Stash current role's form data
      setDualFormData(prev => ({
        ...prev,
        [currentRole]: { formData: { ...formData }, tipsAndTricks },
      }));

      // Restore other role's data if it exists
      const saved = dualFormData[newRole];
      if (saved) {
        setFormData(saved.formData);
        setTipsAndTricks(saved.tipsAndTricks);
      } else {
        // Initialize blank form for new role
        const lang = formData.lang;
        const newSections = newRole === '1. SR'
          ? adjustSectionsFor2SR(lang === 'DE' ? SECTIONS_1SR_DE : SECTIONS_1SR_EN, gameHas2SR)
          : (lang === 'DE' ? SECTIONS_2SR_DE : SECTIONS_2SR_EN);
        setFormData(prev => ({
          ...INITIAL_DATA,
          lang,
          role: newRole,
          sections: newSections,
          // Same coach, same visit — they have already signed if they signed
          // the other role's form.
          rcSignature: prev.rcSignature,
          meta: {
            ...prev.meta,
            srName: selectedGame ? getRefereeForRole(selectedGame, newRole) || '' : '',
            srNiveau: '',
            gruppe: '',
          },
        }));
        setTipsAndTricks(demoTips());
        loadStoredHalf(selectedGameId, newRole);
      }
    } else {
      // Single-coachee mode: original behavior
      setFormData(prev => {
        let newSections;
        if (newRole === '1. SR') {
          newSections = adjustSectionsFor2SR(prev.lang === 'DE' ? SECTIONS_1SR_DE : SECTIONS_1SR_EN, gameHas2SR);
        } else {
          newSections = prev.lang === 'DE' ? SECTIONS_2SR_DE : SECTIONS_2SR_EN;
        }
        return {
          ...prev,
          role: newRole,
          sections: newSections,
          meta: {
            ...prev.meta,
            srName: selectedGame ? getRefereeForRole(selectedGame, newRole) || prev.meta.srName : prev.meta.srName,
          },
        };
      });
    }
  };

  const toggleLang = () => {
    void flushDraftNowRef.current();
    setFormData(prev => {
      const newLang = prev.lang === 'DE' ? 'EN' : 'DE';
      // Remembered per device, so the gate and the app agree on the next visit.
      setStoredLang(newLang);
      let newSections;
      if (prev.role === '1. SR') {
        newSections = adjustSectionsFor2SR(newLang === 'DE' ? SECTIONS_1SR_DE : SECTIONS_1SR_EN, gameHas2SR);
      } else {
        newSections = newLang === 'DE' ? SECTIONS_2SR_DE : SECTIONS_2SR_EN;
      }

      // Carry the ratings over BY ITEM ID, the way toGermanFormData already
      // does. The old version overlaid them by position, which only held while
      // the DE and EN catalogues stayed structurally identical — the day one of
      // them gained, lost or reordered a criterion, a language switch would have
      // shifted every mark below it onto the wrong criterion, silently.
      const ratings = new Map(prev.sections.flatMap((s) => s.items.map((i) => [i.id, i.rating] as const)));
      const mappedSections = newSections.map((section) => ({
        ...section,
        items: section.items.map((item) => ({
          ...item,
          rating: ratings.get(item.id) ?? ''
        }))
      }));

      return {
        ...prev,
        lang: newLang,
        sections: mappedSections
      };
    });
  };

  // Memoize expensive list computations to avoid recomputing on every render
  const coacheeLevels = useMemo(
    () => [...new Set(coachees.filter((c) => isInSeason(c, seasonStartYear))
      .map((c) => levelDisplay(c.referee_level, c.stage).text))].sort(),
    [coachees, seasonStartYear],
  );
  /** The groups this season's coachees are actually in — the cohort names the
   *  Infoschreiben defines, as they are spelled in the register. Derived rather
   *  than listed, so "Neu-Schiedsrichter 26/27" appears the season it exists
   *  and no year is maintained anywhere.
   *
   *  A coachee can be in more than one, so each is offered separately. */
  const coacheeGroups = useMemo(
    () => [...new Set(coachees.filter((c) => isInSeason(c, seasonStartYear))
      .flatMap((c) => splitCoacheeGroups(c.groups))
      .filter(Boolean))].sort(),
    [coachees, seasonStartYear],
  );
  // This season's leagues only: an option that exists because of last
  // season's U18 final filters the list down to nothing.
  const gameLeagues = useMemo(
    () => Array.from(new Set<string>(eligibleGames.filter(inSeasonOrManual).map((g) => g.league).filter((l): l is string => Boolean(l)))).sort(),
    [eligibleGames, inSeasonOrManual],
  );
  // The games behind the "1SR: n · 2SR: n" line on a coachee row, kept as the
  // games themselves rather than a tally so the row can also LIST them once its
  // chevron is open. Keyed by the coachee's record id, off the slot ids the
  // server resolved — so a game whose convocation spells the licence name
  // still counts under the row the sheet wrote under the everyday one.
  // Season-scoped like the games tab: a fixture outside the season on screen
  // belongs to neither.
  const upcomingGamesByReferee = useMemo(() => {
    const now = new Date();
    const map = new Map<string, Array<{ game: EligibleGame; role: '1. SR' | '2. SR' }>>();
    const add = (game: EligibleGame, role: '1. SR' | '2. SR') => {
      const key = roster.idOnSlot(game, role);
      if (!key) return;
      const list = map.get(key);
      if (list) list.push({ game, role });
      else map.set(key, [{ game, role }]);
    };
    const upcoming = eligibleGames
      .filter((g) => inSeasonOrManual(g) && new Date(g.date) >= now)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    for (const g of upcoming) {
      add(g, '1. SR');
      add(g, '2. SR');
    }
    return map;
  }, [eligibleGames, inSeasonOrManual, roster]);

  /** Is this game inside the coachee's focus (the Niveau they are watched at)?
   *  Shared by the per-coachee games list and the row's inline list, so the same
   *  game cannot be worth watching on one and hidden on the other. A game with
   *  no referee role on it (a line judge) has nothing to compare and stays.
   *
   *  A promotion candidate is held to the table strictly: a game it cannot
   *  place (a cup round, say) is out of their focus, where for anyone else it
   *  is left in. Asked for by the coaches, 2026-09-12 — a "Beförderung" list
   *  full of cup games is not a list of games to judge a promotion on.
   *
   *  Once a report asks for the further visit in one role ("Y, als 1SR"), only
   *  that role's games are in focus — the first observation narrows the next
   *  (Luca, 2026-11-03). `anyRole` lifts that for one game (see anyRoleFor). */
  const inNiveauFocus = useCallback((coachee: Coachee | undefined, league: string, roles: TargetRole[], anyRole = false) => {
    if (!coachee || roles.length === 0) return true;
    const asked = anyRole ? '' : askedVisitRole(coachee);
    const wanted = asked ? roles.filter((role) => role === asked) : roles;
    if (wanted.length === 0) return false;
    const key = levelKey(coachee.referee_level, coachee.stage);
    const target = coacheeTargets[coachee.id];
    if (!isTargetActive(target, key, niveauTable)) return true;
    const strict = isPromotionGroup(coachee.groups);
    return wanted.some((role) => keepGame({ league, role, target, levelKey: key, table: niveauTable, strict }));
  }, [coacheeTargets, niveauTable]);
  /** The rule as the lists apply it, escape hatch included. Split from the rule
   *  itself above because the switch that opens the hatch has to ask whether it
   *  has anything to open — asked through this one it would answer "nothing out
   *  of focus" the moment it was used, and hide itself with the list still
   *  widened. */
  const inCoacheeFocus = useCallback(
    (coachee: Coachee | undefined, league: string, roles: TargetRole[], anyRole = false) => showAllLevels || inNiveauFocus(coachee, league, roles, anyRole),
    [showAllLevels, inNiveauFocus],
  );
  const filteredCoachees = useMemo(() => {
    // Folded, like every other name match in the app: typing "muller" must find
    // "Müller". The coachee dropdown beside this box already did.
    const q = normName(listSearch);
    const filtered = coachees.filter((c) => {
      if (!isInSeason(c, seasonStartYear)) return false;
      // Groups are matched in both languages: the badge in the games list may
      // read "Promotion?" while the record still says "Beförderung?".
      if (q && !normName(c.full_name || '').includes(q) && !normName(surnameFirstLabel(c)).includes(q) && !normName(levelDisplay(c.referee_level, c.stage).text).includes(q) && !normName(c.referee_level || '').includes(q) && !normName(normalizeCoacheeGroup(c.groups) || '').includes(q) && !normName(groupLabel(c.groups, 'EN')).includes(q)) return false;
      if (listFilterLevels.length > 0) {
        const coacheeLevel = levelDisplay(c.referee_level, c.stage).text;
        if (!listFilterLevels.includes(coacheeLevel)) return false;
      }
      // Any of the chosen groups, not all of them: picking two cohorts asks for
      // both cohorts, which is what a coach planning a round of visits means.
      if (listFilterGroups.length > 0) {
        const groups = splitCoacheeGroups(c.groups);
        if (!groups.some((g) => listFilterGroups.includes(g))) return false;
      }
      const isActive = (c.stage || 'active') !== 'inactive';
      if (!listFilterShowInactive && !isActive) return false;
      // Somebody asked for one of their upcoming games to be watched. Matched
      // against the games the row actually lists — the focus rule included, an
      // RC-Spiel left out — so the switch cannot leave a coachee on the list
      // with nothing under them.
      const flagged = (upcomingGamesByReferee.get(c.id) ?? [])
        .some(({ game, role }) => game.starred && !game.isRcGame && inCoacheeFocus(c, game.league || '', [role === '1. SR' ? '1SR' : '2SR'], true));
      // ...and it keeps them on the "Beobachtung nötig" list whatever their
      // status says, the way the Games tab keeps the flagged game itself: a
      // referee already signed off can still have a game somebody wants seen.
      if (listFilterNeedsObs && !c.observation_status?.needsObservation && !flagged) return false;
      if (coacheeFilterStarred && !flagged) return false;
      return true;
    });
    const statusPriority = (c: Coachee) => {
      const s = c.observation_status;
      const active = (c.stage || 'active') !== 'inactive';
      if (active && (s?.hasNoObservation ?? false)) return 0;
      if (active && (s?.hasFurtherObservationNeeded ?? false)) return 1;
      if (s?.hasCompletedObservation) return 2;
      return 3;
    };
    const dir = listSortAsc ? 1 : -1;
    filtered.sort((a, b) => {
      // Shown as "Vorname Nachname", ordered by surname — see bySurname.
      if (listSortBy === 'name') return dir * bySurname(a, b);
      if (listSortBy === 'level') return dir * levelDisplay(a.referee_level, a.stage).text.localeCompare(levelDisplay(b.referee_level, b.stage).text);
      return dir * (statusPriority(a) - statusPriority(b));
    });
    return filtered;
  }, [coachees, listSearch, listFilterLevels, listFilterGroups, listFilterShowInactive, listFilterNeedsObs, coacheeFilterStarred, upcomingGamesByReferee, inCoacheeFocus, listSortBy, listSortAsc, seasonStartYear]);
  /** The same rule asked of one game in the Games tab, where the two referees
   *  are weighed together: true when the focus filter would drop it. Lifted out
   *  of `filteredGames` so the switch that turns the rule off can ask the same
   *  question the list does.
   *
   *  `about` narrows the question to those coachees (record ids): with the
   *  coachee filter set to one person, "their games" must mean games in THEIR
   *  focus. Without it, an N2-2 candidate's 3. Liga evening beside a junior
   *  2. SR — in focus for the junior, nothing for the candidate — came back as
   *  one of the candidate's games, wearing his chip. */
  const outOfNiveauFocus = useCallback((g: EligibleGame, about?: Set<string>) => {
    const coacheeRefs = ([['1. SR', '1SR'], ['2. SR', '2SR']] as Array<[SlotRole, TargetRole]>)
      .map(([slot, role]) => ({ role, c: roster.onSlot(g, slot) }))
      .filter((r): r is { role: TargetRole; c: Coachee } => Boolean(r.c) && (!about || about.has(r.c!.id)));
    if (coacheeRefs.length === 0) return false;
    // Kept when it is in focus for ANY coachee on the whistle — the strict
    // reading of a promotion candidate hides nothing from the colleague beside
    // them who is watched at every level. The per-coachee rule, so a further
    // visit asked in one role thins this list the way it thins theirs.
    return !coacheeRefs.some((r) => inNiveauFocus(r.c, g.league || '', [r.role], anyRoleFor(g)));
  }, [roster, inNiveauFocus]);

  // The coachee filter on the games tab. Its VALUES are coachee record ids —
  // the slot ids the server resolved are what the filter matches on — while
  // its order and its labels follow the coachee lists: surname first. Sorted
  // on the string alone it filed everyone under their first name, the one
  // thing the lists had already been fixed not to do; the record's own
  // surname column keeps "Matthias von Ah" under von Ah, not Ah.
  const gameCoacheeOptions = useMemo(() => {
    const seen = new Map<string, Coachee>();
    for (const g of eligibleGames) {
      for (const role of ['1. SR', '2. SR'] as const) {
        const c = roster.onSlot(g, role);
        if (c) seen.set(c.id, c);
      }
    }
    return [...seen.values()].sort(bySurname).map((c) => c.id);
  }, [eligibleGames, roster]);
  // Listed by surname, with the group after it: picking whom to go and watch
  // starts with the cohort at least as often as with the person.
  const coacheeOptionLabel = useCallback(
    (id: string) => {
      const c = coacheesById.get(id);
      const group = c ? groupLabel(c.groups, formData.lang) : '';
      return `${surnameFirstLabel(c ?? { full_name: id })}${group ? ` · ${group}` : ''}`;
    },
    [coacheesById, formData.lang],
  );

  // Which of the filter toggles have anything to act on. Computed over every
  // loaded game rather than the filtered list: deriving it from what is on
  // screen would make one active filter erase its neighbours' controls.
  const filterAvailability = useMemo(() => {
    const found = { ld: false, rcGame: false, assigned: false, inactive: false, starred: false, focus: false };
    const today = todayKey();
    for (const g of eligibleGames) {
      // Whole-app season scope first: a marking on last season's game must not
      // put a control on this season's list that then empties it.
      if (!inSeasonOrManual(g)) continue;
      if (g.isLdGame) found.ld = true;
      if (g.isRcGame) found.rcGame = true;
      if (g.assignedRc) found.assigned = true;
      if (!found.inactive) {
        for (const role of ['1. SR', '2. SR'] as const) {
          const c = roster.onSlot(g, role);
          if (c && (c.stage || 'active') === 'inactive') { found.inactive = true; break; }
        }
      }
      // The two switches above the list are about work still to come, so they
      // are offered on that alone: a star on a game played in October, or a
      // focus rule that has only ever pruned finished fixtures, is not a filter
      // worth a button in March.
      const key = dayKey(g.date);
      if (key && key < today) continue;
      if (g.starred) found.starred = true;
      if (!found.focus && outOfNiveauFocus(g)) found.focus = true;
    }
    return found;
  }, [eligibleGames, roster, inSeasonOrManual, outOfNiveauFocus]);

  // The same question for the Coachees tab, asked of each coachee's own
  // upcoming games: is anything of theirs flagged, and does their Niveau hold
  // anything back? The flagged half is measured through the focus rule in
  // force, so the switch can never be offered when it would empty the list.
  const coacheeQuickFilters = useMemo(() => {
    const found = { starred: false, focus: false };
    for (const c of coachees) {
      // Last season's row of somebody coached again this season carries last
      // season's Niveau; measured through it, the switch was offered for a
      // list it could not change.
      if (!isInSeason(c, seasonStartYear)) continue;
      for (const { game, role } of upcomingGamesByReferee.get(c.id) ?? []) {
        const roles: TargetRole[] = [role === '1. SR' ? '1SR' : '2SR'];
        if (!found.focus && !inNiveauFocus(c, game.league || '', roles, anyRoleFor(game))) found.focus = true;
        if (!found.starred && game.starred && inCoacheeFocus(c, game.league || '', roles, true)) found.starred = true;
        if (found.starred && found.focus) return found;
      }
    }
    return found;
  }, [coachees, seasonStartYear, upcomingGamesByReferee, inNiveauFocus, inCoacheeFocus]);

  // Niveau and group for the amber Coachee badge in the games list — of the
  // row the slot resolved to, never looked up by name here.
  const coacheeLevelOf = (c: Coachee | undefined) => (c ? levelDisplay(c.referee_level, c.stage).text : undefined);
  const coacheeGroupOf = (c: Coachee | undefined) => (c ? groupLabel(c.groups, formData.lang) || undefined : undefined);

  // Observations already booked: an RC took one of the coachee's games and the
  // feedback for that role is still open. Keyed by the coachee's record id,
  // and it keeps the game itself so the Coachees tab can say which one, when
  // and by whom instead of labelling the referee "no observation".
  const plannedObsByCoachee = useMemo(() => {
    const map = new Map<string, PlannedObs>();
    // The ZÜRICH day: an ISO slice is the UTC day, so between 00:00 and 02:00
    // Swiss time last night's game still counted as upcoming and the row named
    // the game that had already been played.
    const today = todayKey();
    // Upcoming beats past; among upcoming the soonest wins, among past the most
    // recent — so the row always names the game a coach would ask about.
    const beatsPlanned = (a: string, b: string) => {
      const [au, bu] = [dayKey(a) >= today, dayKey(b) >= today];
      if (au !== bu) return au;
      return au ? a < b : a > b;
    };
    for (const g of eligibleGames) {
      if (!g.assignedRc) continue;
      if (!inSeasonOrManual(g)) continue;
      const closed = g.feedbackClosedRoles || [];
      for (const role of ['1. SR', '2. SR'] as const) {
        if (closed.includes(role)) continue;
        // The slot's coachee, by the id the server resolved — a referee who
        // is nobody's coachee books nothing.
        const key = roster.idOnSlot(g, role);
        if (!key) continue;
        // Handed over to an earlier game by a switch: the other coach's now.
        if ((g.handedOver ?? []).includes(key)) continue;
        const prev = map.get(key);
        // With several taken games, name the next one to come. A taken game
        // that is already past is still worth showing (its feedback is open),
        // but only when nothing upcoming can take its place.
        if (!prev || beatsPlanned(g.date, prev.game.date)) map.set(key, { game: g, role, rc: g.assignedRc });
      }
    }
    return map;
  }, [eligibleGames, roster, inSeasonOrManual]);

  // The list as shown: the filters above, then — by default — without the
  // coachees who already have an observation booked. Applied here rather than
  // in filteredCoachees because the bookings are only known from this point.
  const listedCoachees = useMemo(
    () => (listFilterHidePlanned ? filteredCoachees.filter((c) => !plannedObsByCoachee.has(c.id)) : filteredCoachees),
    [filteredCoachees, plannedObsByCoachee, listFilterHidePlanned],
  );

  const filteredGames = useMemo(() => {
    const gameTime = (d: string) => {
      const t = new Date(d).getTime();
      return Number.isNaN(t) ? Number.POSITIVE_INFINITY : t;
    };
    const q = normName(listSearch);
    // Referees already covered this season: an RC took one of their games and the
    // observation is still pending (role not yet in feedbackClosedRoles), so none
    // of their games need to stay on the open list. Once the feedback is filed,
    // coverage lifts and needsObservation (latest "further visit" answer) governs.
    const pickedCoachees = gameFilterCoachees.length > 0 ? new Set(gameFilterCoachees) : undefined;
    /** The coachees on the whistle, as the slot ids say. */
    const slotCoachees = (game: EligibleGame) =>
      (['1. SR', '2. SR'] as const).map((role) => roster.onSlot(game, role)).filter(Boolean) as Coachee[];
    return eligibleGames.filter((g) => {
      if (q && !(
        normName(g.matchNo || '').includes(q) ||
        normName(g.homeTeam || '').includes(q) ||
        normName(g.awayTeam || '').includes(q) ||
        normName(g.league || '').includes(q) ||
        normName(g.firstReferee || '').includes(q) ||
        normName(g.secondReferee || '').includes(q)
      )) return false;
      if (pickedCoachees) {
        const ids = [roster.idOnSlot(g, '1. SR'), roster.idOnSlot(g, '2. SR')];
        if (!ids.some((id) => id && pickedCoachees.has(id))) return false;
      }
      if (gameFilterLevels.length > 0) {
        const hasMatchingLevel = slotCoachees(g).some((c) => gameFilterLevels.includes(levelDisplay(c.referee_level, c.stage).text));
        if (!hasMatchingLevel) return false;
      }
      if (gameFilterFunction.length > 0) {
        const r1IsCoachee = !!roster.onSlot(g, '1. SR');
        const r2IsCoachee = !!roster.onSlot(g, '2. SR');
        // Still a union across what is ticked, so "1SR" + "1SR + 2SR" reads as
        // "a 1SR coachee, or both" rather than cancelling out. BOTH_SR needs a
        // second referee by construction, so single-referee games drop out.
        const match = gameFilterFunction.some((fn) =>
          fn === '1SR' ? r1IsCoachee
            : fn === '2SR' ? r2IsCoachee
              : fn === BOTH_SR ? (r1IsCoachee && r2IsCoachee)
                : false,
        );
        if (!match) return false;
      }
      if (gameFilterLeagues.length > 0 && !gameFilterLeagues.includes(g.league || '')) return false;
      if (gameFilterLd && !g.isLdGame) return false;
      if (gameFilterRcGame && !g.isRcGame) return false;
      if (gameFilterStarred && !g.starred) return false;
      // Games a coach has taken are hidden by default (they live under the RC in
      // the Referee Coaches tab); the toggle flips to showing only taken games.
      // The currently expanded game stays visible so assigning an RC doesn't rip
      // the panel (and its "start observation" button) out from under the user.
      if (gameFilterRcAssigned && !g.assignedRc) return false;
      if (!gameFilterRcAssigned && g.assignedRc && g.id !== expandedGameId) return false;
      // A referee coach is already on the whistle next to the coachee here, so
      // there is nothing for a second coach to take. Out of the list unless the
      // RC-Spiel filter asks for them — and never yanked out from under an open
      // row, same as a game somebody else just took.
      if (!gameFilterRcGame && g.isRcGame && g.id !== expandedGameId) return false;
      // Both bounds are YYYY-MM-DD, so compare the fixture's ZÜRICH day as a
      // string. Parsing them made the two ends of one day disagree: a bare date
      // reads as UTC midnight while `+ 'T23:59:59'` reads in the device's zone,
      // so a late Swiss kick-off could fall out of both "Heute" and "Gestern".
      if (gameFilterDateFrom || gameFilterDateTo) {
        const key = dayKey(g.date);
        if (!key) return false;
        if (gameFilterDateFrom && key < gameFilterDateFrom) return false;
        if (gameFilterDateTo && key > gameFilterDateTo) return false;
      }
      // Season bound (whole-app season scope)
      if (!inSeasonOrManual(g)) return false;
      // Coachee-aware filters: check if at least one referee passes
      if (gameFilterNeedsObs || gameFilterHidePlanned || !gameFilterShowInactive) {
        const refCoachees = slotCoachees(g);
        // If no referees are coachees at all, keep the game visible
        if (refCoachees.length > 0) {
          // The two "does this person still need a visit?" rules below are
          // guesses about the referee. A star is somebody asking for THIS game
          // — VolleyManager's RD/RSV mark, or an admin's hand — so it is not
          // theirs to hide: with the flag switch on and the default
          // "Beobachtung nötig" beside it, every flagged game of a referee an
          // RC had already booked, or had already signed off, vanished, and the
          // list read "keine passenden Spiele" until the default was switched
          // off (Jasmin, 2026-09-15). The "taken games" view is an assignment
          // audit — that one is not thinned out by the state either.
          // "Ohne Geplante" hides flagged games too (asked 2026-10-14): it only
          // hides what cannot be taken anyway — a game on or after the
          // coachee's booking — and a flag does not make that takeable.
          const askNeedsObs = gameFilterNeedsObs && !gameFilterRcAssigned && !g.starred;
          const askHidePlanned = gameFilterHidePlanned && !gameFilterRcAssigned;
          const hasEligibleRef = refCoachees.some((c) => {
            const isActive = (c.stage || 'active') !== 'inactive';
            if (!gameFilterShowInactive && !isActive) return false;
            if (askNeedsObs && !c.observation_status?.needsObservation) return false;
            // Covered by a planned observation → their games from the booked
            // one on leave the open list ("Ohne Geplante", on by default): no
            // take and no switch can reach them. Earlier games stay, where
            // the coach can ask for the earlier observation. Skipped when the
            // user explicitly picked coachees in the filter (explicit intent
            // beats the coverage default).
            if (askHidePlanned && gameFilterCoachees.length === 0 && bookedBefore(c.id, g)) return false;
            return true;
          });
          if (!hasEligibleRef) return false;
        }
      }
      // Niveau-target pruning: keep the game only if it matches the target of at least
      // one of its coachee referees (at their level + role) — of the PICKED ones,
      // when the coachee filter names somebody. Coachees with no active target
      // never prune. The "show all levels" toggle bypasses this entirely.
      if (!showAllLevels && outOfNiveauFocus(g, pickedCoachees)) return false;
      return true;
    })
      // The API hands games back newest-first (`sort: '-match_date'`), which put
      // the LAST game of the season at the top of the list — the one date nobody
      // is looking for. A fixture list reads chronologically. Compared as
      // timestamps rather than strings so a stray offset cannot reorder a day,
      // and anything undated sinks to the bottom instead of leading.
      .sort((a, b) => gameTime(a.date) - gameTime(b.date));
  }, [eligibleGames, plannedObsByCoachee, listSearch, gameFilterCoachees, gameFilterLevels, gameFilterFunction, gameFilterLeagues, gameFilterDateFrom, gameFilterDateTo, gameFilterNeedsObs, gameFilterHidePlanned, gameFilterShowInactive, gameFilterLd, gameFilterRcGame, gameFilterRcAssigned, gameFilterStarred, expandedGameId, roster, inSeasonOrManual, showAllLevels, outOfNiveauFocus, rcAuth.rcId, rcAuth.rcName, rcKnownIds]);

  // Any filter can shrink a list below the page currently shown, and the pager
  // itself disappears under one page of rows — leaving a blank list with no
  // control to get back from it. Clamping here covers every filter control at
  // once, including the ones that forget to reset the page.
  const clampPage = (total: number) => Math.min(listPage, Math.max(0, Math.ceil(total / LIST_PAGE_SIZE) - 1));
  const coacheesPage = clampPage(listedCoachees.length);

  /** The Games LIST, which is `filteredGames` less the played ones unless the
   *  coach asked for them. Kept out of `filteredGames` itself because the
   *  calendar view reads that too, and a month view with its past days blank
   *  would be a broken calendar. By Zürich DAY, like the switches' availability
   *  above: a game earlier tonight is still tonight's game, and the coach
   *  filing after the whistle should find it without unhiding the season. A
   *  date filter is an explicit ask for those days — "Gestern" must show
   *  yesterday — so it lifts the rule on its own. */
  const { listGames, pastHidden } = useMemo(() => {
    if (showPastGames || gameFilterDateFrom || gameFilterDateTo) return { listGames: filteredGames, pastHidden: 0 };
    const today = todayKey();
    const kept = filteredGames.filter((g) => { const key = dayKey(g.date); return !key || key >= today; });
    return { listGames: kept, pastHidden: filteredGames.length - kept.length };
  }, [filteredGames, showPastGames, gameFilterDateFrom, gameFilterDateTo]);
  const gamesPage = clampPage(listGames.length);
  // Whether filteredGames has everything it reads: the roster (who is a
  // coachee, their targets and planned observations) and the admin's season,
  // not just the fixtures. Until the first of each has landed the list would
  // show unfiltered and then shrink and reorder under the coach's finger.
  // Not the whole of `booting`: that also waits for Home, the overview and
  // the calendar, which this list does not read. After boot it is always
  // true, so a refresh keeps the old list on screen.
  const gamesInputsReady = !booting || (!loadingGames && !loadingCoachees && seasonSettled);

  /** One game, drawn the same way wherever a game is listed.
   *
   *  The Games tab grew this row — day and time, league and match number, the
   *  two teams on their own lines with the set points beside them, the hall as
   *  a map link, the crew — while the coachee's own list still showed a single
   *  truncated "12345 - A vs B" line with no address and no time of day. Same
   *  game, same reader, two answers. It is one row now; a list adds only what
   *  is particular to it, through `status` (whatever closes the first line) and
   *  `roles` (the slot this coachee stands in, which the game itself cannot say).
   */
  // What a game IS, whichever list it is on: LD, RC-Spiel, Testspiel,
  // Gewünscht — and, where the list is about one coachee, whether it lies in
  // their focus. The Games tab always drew these; the row under a coachee drew
  // the star alone, so an RC-Spiel there looked like any other fixture
  // (Luca, 2026-09-16: "the 02.02 game is an rc game no? why is it not shown?").
  // One component for every list (GameMarks.tsx); this is the games list's
  // handle on it.
  const flagChips = (game: EligibleGame, opts?: { focus?: boolean }) => (
    <GameFlagChips game={game} lang={formData.lang} focus={opts?.focus} />
  );

  const gameCard = (game: EligibleGame, opts?: {
    status?: React.ReactNode;
    roles?: string[];
    tone?: RowTone;
    onOpen?: () => void;
    action?: React.ReactNode;
    className?: string;
    key?: string;
    /** Say so when the game lies in the coachee's focus — only worth a chip
     *  on a list that also shows the ones outside it. */
    focus?: boolean;
  }) => {
    const r1 = game.firstReferee || '';
    const r2 = game.secondReferee || '';
    // Two formats reach this list — "3:1 | 25:20, ..." from the form and
    // "3:1 (25:20 / ...)" from the VolleyManager sync. Splitting on '|' by hand
    // rendered every synced game's away score as "1 (25"; parseResult reads both.
    const parsed = game.game_result ? parseResult(game.game_result) : null;
    const hasResult = !!parsed && (parsed.home !== '' || parsed.away !== '');
    const sets = (parsed?.sets ?? []).filter(isSetComplete);
    // Every set score is drawn in a cell of the SAME width, so the separators
    // line up between the home row and the away row. tabular-nums alone is not
    // enough: it makes each DIGIT the same width, but "8" is still one digit
    // where "25" is two, so a single-digit set shifted the rest of that line and
    // the two rows' pipes no longer met. The width is the widest score in THIS
    // match, measured across both teams — so it holds for a three-digit deuce as
    // readily as for the usual two, and never reserves room a match never uses.
    const setCh = Math.max(2, ...sets.flatMap((set) => [String(set.h).length, String(set.a).length]));
    // Each team's own points, on that team's own row — so reading across a row
    // gives you their whole match, the way the set count already did. As one
    // "25:15 | 25:21" line under both teams, the sets sat away from the score
    // they belong to and had to be decoded before they said anything about
    // either side.
    const side = (which: 'h' | 'a') => {
      // Nothing to draw for a game not yet played. Returning null rather than an
      // empty span keeps TeamPair from opening its phone-only result row for a
      // fixture that has no result.
      if (!hasResult && sets.length === 0) return null;
      return (
        <span className="flex shrink-0 items-baseline gap-1.5">
          {sets.length > 0 && (
            <span className="flex items-baseline gap-1 text-[11px] tabular-nums text-stone-400">
              {sets.map((set, i) => (
                <React.Fragment key={i}>
                  {i > 0 && <span aria-hidden className="text-stone-300">|</span>}
                  <span className="text-right" style={{ width: `${setCh}ch` }}>{set[which]}</span>
                </React.Fragment>
              ))}
            </span>
          )}
          {hasResult && (
            <span className="w-3 text-right text-sm font-bold tabular-nums text-stone-600">
              {which === 'h' ? parsed.home : parsed.away}
            </span>
          )}
        </span>
      );
    };
    /** One referee. The coachee mark carries the Niveau and the group, because
     *  this is the list an RC decides whom to watch from and both answers
     *  ("which level is this one?", "are they up for promotion?") used to mean
     *  a trip to the Coachees tab and back. */
    const refChip = (name: string, role: string, boerse?: EligibleGame['boerse']) => {
      // The slot's coachee, by the id the server resolved for this game —
      // the name on the chip is what VolleyManager printed, the badge is
      // whose row that is.
      const slotCoachee = roster.onSlot(game, role === t.role2Short ? '2. SR' : '1. SR');
      const isCoachee = !!slotCoachee;
      const level = coacheeLevelOf(slotCoachee);
      const group = coacheeGroupOf(slotCoachee);
      // A game can be on the list for the OTHER coachee on the whistle, or
      // because the focus is switched off. Either way this chip must not read
      // as "come and watch this one here": an N2-2 up for promotion on a
      // 3. Liga evening is a referee helping out, not a visit.
      const slotRole: TargetRole = role === t.role2Short ? '2SR' : '1SR';
      const outOfFocus = isCoachee && !inNiveauFocus(slotCoachee, game.league || '', [slotRole], anyRoleFor(game));
      // Out of focus because the last report wants the further visit in the
      // other role — said so, or the chip reads as a Niveau question.
      const askedElsewhere = outOfFocus && !anyRoleFor(game) && slotCoachee && askedVisitRole(slotCoachee) !== slotRole
        ? askedVisitRole(slotCoachee) : '';
      // The Games tab is where an UNASSIGNED game lives, and an unassigned game
      // is where most börse offers sit — nobody has taken it yet. So this is the
      // list where the mark matters most, and it was the last one without it.
      const offered = inBoerse(boerse, role === t.role2Short ? '2. SR' : '1. SR');
      // A role already filed on: the field gated the form and was drawn
      // nowhere, so a game observed for the 1. SR looked as open as any.
      const observed = roleObserved(game, role === t.role2Short ? '2. SR' : '1. SR');
      return (
        <ChipLine key={role}>
          <MetaChip
            wrap
            stack={isCoachee || offered || observed}
            tone={offered ? 'boerse' : (isCoachee ? 'amber' : 'stone')}
            title={offered ? (formData.lang === 'DE' ? 'Dieser Einsatz steht in der SR-Börse' : 'This slot is in the SR-Börse') : undefined}
          >
            <span>
              <span className="font-bold opacity-70">{role}&nbsp;</span>
              {offered && <span aria-hidden>⚠&nbsp;</span>}
              {name}
            </span>
            {(isCoachee || offered || observed) && (
              <MarkRow>
                {offered && <BoerseChip lang={formData.lang} />}
                {isCoachee && (
                  <span
                    className={cn('rounded bg-amber-200/70 px-1 py-px text-[9px] font-bold uppercase tracking-wide', outOfFocus && 'opacity-60')}
                    title={outOfFocus
                      ? (formData.lang === 'DE'
                        ? `Ausserhalb des Fokus von ${name}${level ? ` (${level})` : ''}${askedElsewhere ? `, weiterer Besuch als ${askedElsewhere} gewünscht` : ''}. Das Spiel steht hier wegen des anderen Coachees oder weil „Alle Spiele" gewählt ist.`
                        : `Outside ${name}'s focus${level ? ` (${level})` : ''}${askedElsewhere ? `, further visit wanted as ${askedElsewhere}` : ''}. The game is listed for the other coachee, or because "All games" is on.`)
                      : undefined}
                  >
                    Coachee{level ? ` · ${level}` : ''}{group ? ` · ${group}` : ''}
                    {outOfFocus && (formData.lang === 'DE' ? ' · nicht im Fokus' : ' · out of focus')}
                  </span>
                )}
                {observed && <ObservedChip lang={formData.lang} />}
              </MarkRow>
            )}
          </MetaChip>
        </ChipLine>
      );
    };
    const badge = (key: string, tone: 'dark' | 'sky' | 'violet' | 'amber' | 'stone' | 'me', title: string, children: React.ReactNode) => (
      <MetaChip key={key} tone={tone} title={title}>{children}</MetaChip>
    );
    return (
      <GameRow
        key={opts?.key}
        lang={formData.lang}
        tone={opts?.tone ?? 'red'}
        date={game.date}
        league={game.league}
        matchNo={game.matchNo || undefined}
        home={game.homeTeam}
        away={game.awayTeam}
        homeAside={side('h')}
        awayAside={side('a')}
        location={game.location ? shortenLocation(game.location) : undefined}
        mapsUrl={game.maps_url}
        onOpen={opts?.onOpen}
        action={opts?.action}
        // The caller's class wins where it sets one — a list that is already
        // tinting a row has a reason — otherwise the börse wash applies.
        className={opts?.className || boerseRowClass(game.boerse) || undefined}
        status={<>
          {/* Whether anybody is on it, at a glance. */}
          <span
            className={cn('h-2.5 w-2.5 rounded-full', game.assignedRc ? 'bg-green-500' : 'bg-stone-300')}
            title={game.assignedRc || 'No RC'}
          />
          {opts?.status}
        </>}
        chips={<>
          {flagChips(game, { focus: opts?.focus })}
          {hasEditingDraft(game.id) && badge('draft', draftIsOverdue(game.id) ? 'me' : 'stone',
            draftIsOverdue(game.id) ? t.draftUnsentHeading : t.draftHeading,
            draftIsOverdue(game.id) ? t.draftUnsentBadge : t.draftBadge)}
          {r1 ? refChip(r1, t.role1Short, game.boerse) : <MetaChip tone="ghost">{t.role1Short} –</MetaChip>}
          {r2 && refChip(r2, t.role2Short, game.boerse)}
        </>}
      >
        <BoerseNote boerse={game.boerse} lang={formData.lang} />
        {/* Which slot the coachee stands in, for a list that is about them
            rather than about the game. Line-judge duty shows here and nowhere
            else: the two referee chips above cannot name it. */}
        {opts?.roles && (
          <p className="mt-1 flex items-center gap-1.5 text-xs text-stone-500">
            <ClipboardCheck size={12} className="shrink-0 text-stone-400" />
            <span className="font-medium text-stone-400">{t.rolesLabel}</span>
            <span className="font-semibold text-stone-700">{opts.roles.join(', ') || '–'}</span>
          </p>
        )}
        {game.assignedRc && (
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-stone-500">
            <Eye size={12} className="shrink-0 text-stone-400" />
            <span className="font-medium text-stone-400">RC</span>
            <span className="font-bold text-stone-700">{game.assignedRc}</span>
          </p>
        )}
      </GameRow>
    );
  };

  return (
    <div className={cn("min-h-dvh bg-gradient-to-b from-stone-50 to-stone-100 py-6 sm:py-8 px-4 print:bg-white print:p-0", padLauncher && "pb-24", bottomNav && (padLauncher ? "pb-44 lg:pb-24" : "pb-28 lg:pb-8"), bottomNav && "pt-3 sm:pt-6 lg:pl-[15rem]")}>
      {/* Bottom navigation for the list screens. Everything that used to sit
          between the title card and the greeting now lives here: the three
          tabs as a thumb-reach bar, and the language / admin / calendar /
          switch / log-out buttons plus Load draft behind Options. The root div
          pads the page while it shows, and the Notizblock launcher rides above
          it. z-40 like the launcher; the Options sheet is an overlay (z-50).
          From lg up the same buttons stand in a rail down the left edge, as
          in the admin console, and the page makes room for it instead. */}
      {bottomNav && (
        <nav
          aria-label={formData.lang === 'DE' ? 'Hauptnavigation' : 'Main navigation'}
          className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 backdrop-blur lg:inset-x-auto lg:left-0 lg:top-0 lg:w-56 lg:border-t-0 lg:border-r"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        >
          <div className={cn("mx-auto max-w-5xl grid gap-1 px-1.5 py-2 sm:gap-1.5 sm:px-2 lg:flex lg:flex-col lg:gap-1 lg:px-3 lg:pt-8", homelessAdmin ? "grid-cols-5" : "grid-cols-6")}>
            {/* Hidden rather than left to bounce off the redirect: a tab that
                answers a click by highlighting a different one is worse than
                no tab. See homelessAdmin. */}
            {!homelessAdmin && (
              <button
                onClick={() => setListTab('home')}
                className={cn(
                  "h-14 w-full px-1 text-xs font-medium rounded-xl transition-colors flex flex-col items-center justify-center text-center gap-1 lg:h-10 lg:flex-row lg:justify-start lg:gap-2.5 lg:px-3 lg:text-sm lg:text-left",
                  listTab === 'home'
                    ? "bg-slate-900 text-white"
                    : "text-stone-600 hover:bg-stone-100"
                )}
              >
                <Home size={20} />
                {formData.lang === 'DE' ? 'Start' : 'Home'}
              </button>
            )}
            <button
              onClick={() => { setListTab('coachees'); setListSearch(''); setListPage(0); }}
              className={cn(
                "h-14 w-full px-1 text-xs font-medium rounded-xl transition-colors flex flex-col items-center justify-center text-center gap-1 lg:h-10 lg:flex-row lg:justify-start lg:gap-2.5 lg:px-3 lg:text-sm lg:text-left",
                listTab === 'coachees'
                  ? "bg-slate-900 text-white"
                  : "text-stone-600 hover:bg-stone-100"
              )}
            >
              <Users size={20} />
              {t.coacheePool}
            </button>
            <button
              onClick={() => { setListTab('games'); setListSearch(''); setListPage(0); }}
              className={cn(
                "h-14 w-full px-1 text-xs font-medium rounded-xl transition-colors flex flex-col items-center justify-center text-center gap-1 lg:h-10 lg:flex-row lg:justify-start lg:gap-2.5 lg:px-3 lg:text-sm lg:text-left",
                listTab === 'games'
                  ? "bg-slate-900 text-white"
                  : "text-stone-600 hover:bg-stone-100"
              )}
            >
              <CalendarDays size={20} />
              {t.gamePool}
            </button>
            <button
              onClick={() => setListTab('season')}
              className={cn(
                "h-14 w-full px-1 text-xs font-medium rounded-xl transition-colors flex flex-col items-center justify-center text-center gap-1 lg:h-10 lg:flex-row lg:justify-start lg:gap-2.5 lg:px-3 lg:text-sm lg:text-left",
                listTab === 'season'
                  ? "bg-slate-900 text-white"
                  : "text-stone-600 hover:bg-stone-100"
              )}
            >
              <BarChart3 size={20} />
              {formData.lang === 'DE' ? 'Saison' : 'Season'}
            </button>
            {/* Switch requests, every one (asked 2026-10-12: its own tab; Home
                keeps the open ones). The count is what waits for THIS coach's
                answer — the one thing here with a deadline. */}
            <button
              onClick={() => setListTab('switches')}
              data-testid="nav-switches"
              className={cn(
                "relative h-14 w-full px-1 text-xs font-medium rounded-xl transition-colors flex flex-col items-center justify-center text-center gap-1 lg:h-10 lg:flex-row lg:justify-start lg:gap-2.5 lg:px-3 lg:text-sm lg:text-left",
                listTab === 'switches'
                  ? "bg-slate-900 text-white"
                  : "text-stone-600 hover:bg-stone-100"
              )}
            >
              <ArrowLeftRight size={20} />
              {formData.lang === 'DE' ? 'Tausch' : 'Switches'}
              {switchesToAnswer > 0 && (
                <span
                  data-testid="nav-switches-badge"
                  aria-label={formData.lang === 'DE' ? `${switchesToAnswer} wartet auf deine Antwort` : `${switchesToAnswer} waiting for your answer`}
                  className="absolute right-1.5 top-1 min-w-[1.1rem] rounded-full bg-red-600 px-1 text-[10px] font-semibold leading-[1.1rem] text-white lg:static lg:ml-auto"
                >{switchesToAnswer}</span>
              )}
            </button>
            <button
              onClick={() => setOptionsOpen((o) => !o)}
              aria-haspopup="dialog"
              aria-expanded={optionsOpen}
              className={cn(
                "h-14 w-full px-1 text-xs font-medium rounded-xl transition-colors flex flex-col items-center justify-center text-center gap-1 lg:h-10 lg:flex-row lg:justify-start lg:gap-2.5 lg:px-3 lg:text-sm lg:text-left",
                optionsOpen ? "bg-stone-200 text-stone-900" : "text-stone-600 hover:bg-stone-100"
              )}
            >
              <Menu size={20} />
              {formData.lang === 'DE' ? 'Optionen' : 'Options'}
            </button>
          </div>
        </nav>
      )}
      {bottomNav && optionsOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-end justify-center lg:items-start lg:justify-start lg:pl-[14.5rem] lg:pt-8" role="dialog" aria-modal="true" aria-label={formData.lang === 'DE' ? 'Optionen' : 'Options'}>
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            data-no-press
            className="absolute inset-0 bg-slate-900/40"
            onClick={() => setOptionsOpen(false)}
          />
          <div
            className="relative w-full max-w-md rounded-t-2xl lg:rounded-2xl border border-stone-200 bg-white p-2 shadow-xl max-h-[80vh] overflow-y-auto"
            style={{ paddingBottom: 'calc(0.5rem + env(safe-area-inset-bottom, 0px))' }}
          >
            <div className="flex items-center justify-between pl-4 pt-1">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-stone-400">{formData.lang === 'DE' ? 'Optionen' : 'Options'}</p>
              <button
                type="button"
                onClick={() => setOptionsOpen(false)}
                aria-label={formData.lang === 'DE' ? 'Schliessen' : 'Close'}
                className="h-11 w-11 inline-flex items-center justify-center rounded-full text-stone-500 hover:bg-stone-100"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex flex-col">
              <button
                onClick={toggleLang}
                className="w-full min-h-12 inline-flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
                title={t.languageToggleTitle}
              >
                <Languages size={18} />
                <span className="flex-1 text-left">{formData.lang === 'DE' ? 'Sprache' : 'Language'}</span>
                <span className="text-xs font-semibold text-stone-500">{formData.lang}</span>
              </button>
              {(isPrivileged || rcAuth.adminShortcut) && (
              <button
                onClick={() => { setOptionsOpen(false); window.location.assign('/admin'); }}
                className="w-full min-h-12 inline-flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
                // The label is hidden below sm, which left an icon with no
                // accessible name on every phone — the same trap the console's
                // tab bar already names itself out of. `title` is not a
                // substitute: it is a sentence, and it changes with language.
                aria-label="Admin"
                title={isPrivileged
                  ? 'Admin'
                  : (formData.lang === 'DE' ? 'Admin-Bereich: Anmeldung erforderlich' : 'Admin area: sign-in required')}
              >
                {isPrivileged ? <ShieldAlert size={18} /> : <Lock size={18} />}
                <span>Admin</span>
              </button>
              )}
              {rcAuth.rcName && !isDemoMode() && (
                <button
                  onClick={() => { setOptionsOpen(false); setShowCalendarModal(true); }}
                  className="w-full min-h-12 inline-flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
                  title={formData.lang === 'DE' ? 'Kalender-Abo' : 'Calendar subscription'}
                >
                  <CalendarPlus size={18} />
                  <span>{formData.lang === 'DE' ? 'Kalender-Abo' : 'Calendar subscription'}</span>
                </button>
              )}
              {rcAuth.rcName && !isDemoMode() && <PushOption lang={formData.lang} />}
              {rcAuth.rcName && !isDemoMode() && cameraSupported() && <CameraOption lang={formData.lang} />}
              {rcAuth.rcName && !isDemoMode() && (
                <button
                  type="button"
                  onClick={() => void toggleSavedRcSig()}
                  disabled={savedRcSigBusy}
                  aria-pressed={savedRcSig.enabled}
                  data-testid="option-keep-signature"
                  className="w-full min-h-12 inline-flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer disabled:opacity-60"
                  title={formData.lang === 'DE'
                    ? 'Deine Unterschrift vom letzten gesendeten Feedback steht im nächsten Formular schon drin.'
                    : 'Your signature from the last feedback you sent is already on the next form.'}
                >
                  <Signature size={18} />
                  <span className="flex-1 text-left">{formData.lang === 'DE' ? 'Unterschrift merken' : 'Remember my signature'}</span>
                  <span className="text-xs font-semibold text-stone-500">{savedRcSig.enabled ? (formData.lang === 'DE' ? 'An' : 'On') : (formData.lang === 'DE' ? 'Aus' : 'Off')}</span>
                </button>
              )}
              {(window as { svrzFestive?: string }).svrzFestive && (
                <button
                  type="button"
                  onClick={() => {
                    const off = !festiveOff;
                    try { if (off) localStorage.setItem('svrz-festive-off', '1'); else localStorage.removeItem('svrz-festive-off'); } catch { /* this visit only */ }
                    setFestiveOff(off);
                  }}
                  aria-pressed={!festiveOff}
                  data-testid="option-festive"
                  className="w-full min-h-12 inline-flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
                >
                  <Sparkles size={18} />
                  <span className="flex-1 text-left">{formData.lang === 'DE' ? 'Festtags-Animationen' : 'Holiday animations'}</span>
                  <span className="text-xs font-semibold text-stone-500">{festiveOff ? (formData.lang === 'DE' ? 'Aus' : 'Off') : (formData.lang === 'DE' ? 'An' : 'On')}</span>
                </button>
              )}
              {/* Whether this phone holds what the app needs with no signal.
                  Prepared by itself after the first load; tapping prepares it
                  again (e.g. after a new season's games came in). */}
              {rcAuth.rcName && !isDemoMode() && (
                <button
                  onClick={() => {
                    if (isOffline || offlineChecking) return;
                    // No worker in control of this page (e.g. after a hard reload): only a normal reload fixes that, a re-check cannot.
                    if (offlineReport?.items.some((i) => i.key === 'sw' && !i.ok) && 'serviceWorker' in navigator) { window.location.reload(); return; }
                    void runOfflineReadyCheck();
                  }}
                  disabled={isOffline && !offlineReport}
                  className="w-full min-h-12 inline-flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer disabled:cursor-default"
                  title={formData.lang === 'DE'
                    ? 'Spiele, Coachees, Formular und PDF auf diesem Gerät speichern, damit alles ohne Netz funktioniert. Feedbacks ohne Netz werden gesendet, sobald das Netz zurück ist.'
                    : 'Keep games, coachees, the form and the PDF on this device so everything works with no signal. Feedback filed offline is sent once the signal is back.'}
                >
                  {offlineChecking ? <Loader2 size={18} className="animate-spin" /> : <CloudOff size={18} />}
                  <span className="flex-1 text-left">{formData.lang === 'DE' ? 'Offline verfügbar' : 'Available offline'}</span>
                  <span className={cn('text-xs font-semibold',
                    offlineChecking ? 'text-stone-400' : offlineReport?.ok ? 'text-emerald-600' : offlineReport ? 'text-amber-600' : 'text-stone-400')}>
                    {offlineChecking
                      ? (formData.lang === 'DE' ? 'Wird geladen…' : 'Loading…')
                      : offlineReport?.ok
                        ? (formData.lang === 'DE' ? 'Bereit' : 'Ready')
                        : offlineReport?.items.some((i) => i.key === 'sw' && !i.ok)
                          ? (formData.lang === 'DE' ? 'Neu laden, antippen' : 'Reload, tap')
                          : offlineReport
                          ? (formData.lang === 'DE' ? 'Unvollständig, antippen' : 'Incomplete, tap')
                          : (formData.lang === 'DE' ? 'Jetzt laden' : 'Load now')}
                  </span>
                </button>
              )}
              {rcAuth.rcName && rcAuth.rcId && !isDemoMode() && <PasskeyOption lang={formData.lang} rcId={rcAuth.rcId} />}
              {rcAuth.rcName && rcAuth.sharedSession && (
                <button
                  onClick={() => { void (async () => {
                    // Ask BEFORE the hand-off, not after: an item queued under
                    // the outgoing coach can only ever be sent as that coach,
                    // so switching now is what strands it.
                    if (outboxPending > 0) {
                      const de = formData.lang === 'DE';
                      const ok = await confirmDialog({
                        title: de ? 'Trotzdem wechseln?' : 'Switch anyway?',
                        // An unfinished draft is NOT a reason to block a
                        // hand-off — nothing is stranded, it simply waits for
                        // its author. Saying so stops the queued-item warning
                        // from reading as "you are about to lose everything".
                        message: (de
                          ? `${outboxPending} Feedback wartet noch auf Übermittlung und kann nur von ${rcAuth.rcName} gesendet werden.`
                          : `${outboxPending} feedback submission is still waiting to send and can only be sent by ${rcAuth.rcName}.`)
                          + (drafts.some((d) => d.status === 'editing')
                            ? (de
                              ? ` Deine unfertige Beobachtung bleibt gespeichert und ist wieder da, wenn du dich als ${rcAuth.rcName} anmeldest.`
                              : ` Your unfinished observation stays saved and comes back when you sign in as ${rcAuth.rcName}.`)
                            : ''),
                        confirmLabel: de ? 'Wechseln' : 'Switch',
                        cancelLabel: de ? 'Abbrechen' : 'Cancel',
                        tone: 'danger',
                        lang: formData.lang,
                      });
                      if (!ok) return;
                    }
                    setOptionsOpen(false);
                    rcAuth.switchRc();
                  })(); }}
                  className="w-full min-h-12 inline-flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
                  title={formData.lang === 'DE' ? `Angemeldet als ${rcAuth.rcName} (wechseln)` : `Signed in as ${rcAuth.rcName} (switch)`}
                  aria-label={formData.lang === 'DE' ? `Angemeldet als ${rcAuth.rcName}, Referee Coach wechseln` : `Signed in as ${rcAuth.rcName}, switch referee coach`}
                >
                  <Users size={18} />
                  <span className="min-w-0 flex-1 truncate text-left">{rcAuth.rcName}</span>
                  {/* The action as an icon: the name is who, the arrows are "someone else". */}
                  <ArrowLeftRight size={18} className="shrink-0 text-stone-400" aria-hidden="true" />
                </button>
              )}
              {/* Near the bottom: loading a draft finishes an observation started
                  on a dead phone — rare, so only Log out comes after it. The input hides
                  behind the label because the native control renders in the
                  BROWSER's language. */}
              <label className="w-full min-h-12 inline-flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer">
                <Upload size={18} />
                <span>{t.draftImport}</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    // Cleared before the read, so picking the SAME file twice
                    // still fires change — otherwise a failed import cannot be
                    // retried without choosing something else first.
                    e.target.value = '';
                    setOptionsOpen(false);
                    if (f) void handleImportDraftFile(f);
                  }}
                />
              </label>
              {(rcAuth.rcName || isPrivileged) && (
                <button
                  onClick={rcAuth.logout}
                  className="w-full min-h-12 inline-flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
                  title={rcAuth.rcName
                    ? (formData.lang === 'DE' ? `Abmelden (${rcAuth.rcName})` : `Log out (${rcAuth.rcName})`)
                    : (formData.lang === 'DE' ? 'Abmelden' : 'Log out')}
                >
                  <LogOut size={18} />
                  <span className="min-w-0 truncate">{formData.lang === 'DE' ? 'Abmelden' : 'Log out'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {/* The Notizblock launcher: floating, on every screen the coach can be on.
          z-40 sits under every overlay (z-50) and the toasts (z-60); the extra
          bottom padding on the page above keeps the red Senden block able to
          scroll clear of it. On a phone the toast stack is pointer-events-none,
          so a courtside tap still reaches this button under a toast.
          The one overlay it stays on top of is the document reader (Mike,
          27.10.2026): a passage of a regulation is copied in
          the reader and pasted into a page. The sheet then opens over the
          reader, which sinks under it and is still where it was when the
          sheet closes. */}
      {padLauncher && !padOpen && (
        <button
          type="button"
          onClick={openNotebook}
          aria-label={tpPad.padLaunch}
          title={tpPad.padLaunch}
          data-testid="pad-launcher"
          className={cn("no-print fixed right-4 sm:right-6 h-14 w-14 sm:h-12 sm:w-auto sm:px-4 rounded-full bg-slate-900 text-white shadow-lg hover:bg-slate-800 active:scale-95 transition flex items-center justify-center gap-2",
            readerDoc ? "z-[61]" : "z-40",
            // Above the bottom bar on a phone; from lg the bar is a side rail.
            // The reader covers the bar.
            bottomNav && !readerDoc
              ? "bottom-[calc(5.5rem_+_env(safe-area-inset-bottom,0px))] lg:bottom-[calc(1rem_+_env(safe-area-inset-bottom,0px))]"
              : "bottom-[calc(1rem_+_env(safe-area-inset-bottom,0px))]")}
        >
          <NotebookPen size={22} />
          <span className="hidden sm:inline text-sm font-semibold">{tpPad.padTitle}</span>
          {padPages.length > 0 && (
            <span data-testid="pad-total" aria-hidden="true" className="absolute -top-1 -right-1 min-w-[1.25rem] h-5 px-1 rounded-full bg-red-600 text-white text-[11px] font-bold flex items-center justify-center">{padPages.length}</span>
          )}
        </button>
      )}
      {/* The installed app on a computer takes the clips' videos off a
          plugged-in camera or card by itself, notebook open or not. */}
      {padLauncher && outboxOwnerId && <ClipAutoImport ownerId={outboxOwnerId} lang={formData.lang} />}
      {padOpen && padLauncher && (
        <NotebookSheet
          lang={formData.lang}
          ownerId={outboxOwnerId}
          pages={padPages}
          status={padStatus}
          insert={padInsert}
          reviewOnly={feedbackSubView === 'feedbackForm' && !reopenedId && (!!openFeedbackId || formDisabled)}
          full={padFull}
          onToggleFull={togglePadFull}
          onClose={closeNotebook}
        />
      )}
      {isDemoMode() && (
        <div className="mx-auto mb-3 no-print">
          <div className="flex items-center justify-between gap-3 rounded-xl bg-red-600 text-white text-xs font-semibold px-3 py-2 shadow-sm">
            <span className="flex items-center gap-2">
              <Info size={14} />
              {formData.lang === 'DE'
                ? 'DEMO: Testdaten. Nichts wird gespeichert oder versendet.'
                : 'DEMO: sample data. Nothing is saved or emailed.'}
            </span>
            <span className="shrink-0 flex items-center gap-1.5">
              <button
                onClick={() => { setDemoMail(getSentMail()); setDemoMailOpen(true); }}
                className="inline-flex items-center gap-1 rounded-lg bg-white/15 hover:bg-white/25 px-2.5 py-1 transition-colors"
                title={formData.lang === 'DE' ? 'E-Mails, die gesendet würden' : 'Emails that would be sent'}
              >
                <Send size={12} />
                {formData.lang === 'DE' ? 'Demo-Mails' : 'Demo mail'}
                {demoMail.length > 0 && (
                  <span className="ml-0.5 inline-flex items-center justify-center min-w-[1.1rem] h-[1.1rem] px-1 rounded-full bg-white text-red-600 text-[10px] font-bold leading-none">{demoMail.length}</span>
                )}
              </button>
              <button
                onClick={rcAuth.logout}
                className="inline-flex items-center gap-1 rounded-lg bg-white/15 hover:bg-white/25 px-2.5 py-1 transition-colors"
              >
                <LogOut size={12} />
                {formData.lang === 'DE' ? 'Demo verlassen' : 'Exit demo'}
              </button>
            </span>
          </div>
        </div>
      )}
      {demoMailOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 no-print" onClick={() => setDemoMailOpen(false)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[85vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-stone-200">
              <div className="flex items-center gap-2">
                <Send size={16} className="text-red-600" />
                <h2 className="text-sm font-bold text-stone-800">{formData.lang === 'DE' ? 'E-Mail-Vorschau (Demo)' : 'Email preview (demo)'}</h2>
              </div>
              <button onClick={() => setDemoMailOpen(false)} className="text-stone-400 hover:text-stone-600" aria-label="Close"><X size={18} /></button>
            </div>
            <div className="px-5 py-2.5 bg-amber-50 border-b border-amber-200 text-[12px] text-amber-800 font-medium flex items-center gap-2">
              <Info size={14} className="shrink-0" />
              {formData.lang === 'DE'
                ? 'Diese E-Mail(s) wurden NICHT gesendet, nur zur Ansicht.'
                : 'These emails were NOT sent, preview only.'}
            </div>
            <div className="overflow-y-auto px-5 py-4 space-y-4">
              {demoMail.length === 0 ? (
                <p className="text-sm text-stone-400 text-center py-8">
                  {formData.lang === 'DE'
                    ? 'Noch keine E-Mails. Reiche ein Feedback ein, um zu sehen, was gesendet würde.'
                    : 'No emails yet. Submit a feedback to see what would be sent.'}
                </p>
              ) : demoMail.map((m, i) => (
                <div key={i} className="rounded-xl border border-stone-200 overflow-hidden">
                  {m.label && (
                    <div className="px-3 py-1.5 bg-red-50 border-b border-red-100 text-[11px] font-semibold text-red-700">{m.label}</div>
                  )}
                  <div className="bg-stone-50 px-3 py-2 text-[12px] text-stone-600 space-y-0.5 border-b border-stone-200">
                    <div><span className="font-semibold text-stone-500">{formData.lang === 'DE' ? 'Von' : 'From'}:</span> {m.from}</div>
                    <div><span className="font-semibold text-stone-500">{formData.lang === 'DE' ? 'An' : 'To'}:</span> {m.to}</div>
                    {m.cc.length > 0 && <div><span className="font-semibold text-stone-500">Cc:</span> {m.cc.join(', ')}</div>}
                    {m.bcc.length > 0 && <div><span className="font-semibold text-stone-500">Bcc:</span> {m.bcc.join(', ')}</div>}
                    <div><span className="font-semibold text-stone-500">{formData.lang === 'DE' ? 'Betreff' : 'Subject'}:</span> {m.subject}</div>
                  </div>
                  <pre className="px-3 py-2.5 text-[12px] text-stone-700 whitespace-pre-wrap break-words font-sans leading-relaxed">{m.body}</pre>
                  {/* The real mail carries this as a button in its HTML part, so the
                      preview shows a button too — a raw token URL is unreadable and
                      overflows the box. Inert on purpose: nothing here was sent. */}
                  {m.surveyUrl && (
                    <div className="px-3 pb-3 -mt-1">
                      <span className="inline-block px-5 py-2 rounded-lg bg-red-600 text-white text-[12px] font-semibold">Feedback geben</span>
                    </div>
                  )}
                  {m.attachment && (
                    <div className="px-3 py-2 border-t border-stone-200 flex flex-col gap-1 text-[12px] text-stone-500">
                      <span className="flex items-center gap-2"><Download size={13} className="shrink-0" /> {m.attachment}</span>
                      {(m.enclosures || []).map((name) => (
                        <span key={name} className="flex items-center gap-2"><Paperclip size={13} className="shrink-0" /> {name}</span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="px-5 py-3 border-t border-stone-200 text-right">
              <button onClick={() => setDemoMailOpen(false)} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800">
                {formData.lang === 'DE' ? 'Schliessen' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
      {emailTestMode && (
        <div className="mx-auto mb-3 no-print">
          <div className="flex items-center gap-2 rounded-xl bg-amber-100 border border-amber-300 text-amber-800 text-xs font-semibold px-3 py-2">
            <Info size={14} /> {formData.lang === 'DE' ? 'Testmodus aktiv: Es werden keine E-Mails versendet.' : 'Test mode on: no emails are sent.'}
          </div>
        </div>
      )}
      {/* UI Controls */}
      {/* Empty on the list screens (everything in it is for the form), and
          an empty row still cost its 24px margin at the top of the page. */}
      <div className={cn(sheetWidth, 'mx-auto mb-6 flex flex-wrap items-center gap-2 sm:gap-3 no-print', feedbackSubView === 'coachees' && 'hidden')}>
        {feedbackSubView !== 'coachees' && (
          <>
        <button
          onClick={() => setFeedbackSubView('coachees')}
          className="flex h-11 items-center gap-2 bg-white px-4 rounded-lg shadow-sm border border-stone-200 hover:bg-stone-50 transition-colors"
        >
          <ArrowLeft size={18} />
          <span>{formData.lang === 'DE' ? 'Zurück' : 'Back'}</span>
        </button>
        {feedbackSubView === 'feedbackForm' && !formLoadPending && (
          <>
        {/* The documents in one menu, so the toolbar is one row: the PDF as
            it looks now, the PDF the referee was sent, and the draft file.
            Each says in a line what it is — two PDF buttons side by side read
            as the same thing twice. */}
        <div ref={fileMenuRef} className="relative">
          <button
            type="button"
            onClick={() => setFileMenuOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={fileMenuOpen}
            aria-label={formData.lang === 'DE' ? 'PDF & Entwurf' : 'PDF & draft'}
            className="flex h-11 items-center gap-2 bg-white px-4 rounded-lg shadow-sm border border-stone-200 hover:bg-stone-50 transition-colors"
          >
            {sentPdfBusy ? <Loader2 size={18} className="animate-spin" /> : <Menu size={18} />}
            <span className="hidden sm:inline">PDF</span>
            <ChevronDown size={14} className="text-stone-400" />
          </button>
          {fileMenuOpen && (
            <div role="menu" className="anim-menu absolute left-0 top-full z-40 mt-1 w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-stone-200 bg-white p-1 shadow-xl">
              {([
                {
                  key: 'download', icon: <Download size={18} />, label: t.downloadPdf,
                  hint: formData.lang === 'DE' ? 'Neue Kopie im aktuellen Layout der App' : "A fresh copy in the app's current layout",
                  onClick: () => void handleDownloadPdf(), show: true, disabled: false, testId: 'download-pdf',
                },
                {
                  key: 'sent', icon: <ExternalLink size={18} />, label: t.sentPdf,
                  hint: formData.lang === 'DE' ? 'Genau die Datei, die der SR per Mail bekam' : 'Exactly the file the referee was mailed',
                  onClick: () => { if (openFeedbackId) void openSentPdf(openFeedbackId); },
                  // The server hands the filed file to its author (and the chair's console)
                  // only; a colleague's report, readable since 19.11.2026, offers none.
                  show: !!openFeedbackId && openFeedbackMine && !isDemoMode(), disabled: sentPdfBusy === openFeedbackId, testId: 'sent-pdf',
                },
                {
                  key: 'draft', icon: <FileJson size={18} />, label: t.draftExport,
                  hint: formData.lang === 'DE' ? 'Als Datei, um auf einem anderen Gerät weiterzuarbeiten' : 'As a file, to carry on on another device',
                  onClick: () => void handleExportDraft(), show: true, disabled: !draftWorth, testId: 'save-draft',
                },
              ]).filter((item) => item.show).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  role="menuitem"
                  data-testid={item.testId}
                  disabled={item.disabled}
                  onClick={() => { setFileMenuOpen(false); item.onClick(); }}
                  className="flex w-full items-start gap-3 rounded-md px-3 py-2 text-left hover:bg-stone-50 disabled:opacity-50 disabled:hover:bg-transparent"
                >
                  <span className="mt-0.5 text-stone-600">{item.icon}</span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-stone-800">{item.label}</span>
                    <span className="block text-xs text-stone-500">{item.hint}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
        {gameHas2SR && (
          <>
            {/* On a phone the toggle takes what is left of the first row. */}
            <div className="flex flex-1 sm:flex-none flex-wrap items-center gap-2">
            <div
              className="flex h-11 flex-1 sm:flex-none shrink-0 rounded-lg border border-stone-300 bg-white shadow-sm overflow-hidden"
              role="group"
              aria-label={formData.lang === 'DE' ? 'Beobachtung f\u00FCr' : 'Observation for'}
            >
              {(['1SR', '2SR'] as const).map((tg) => {
                const refName = !selectedGame ? '' : getRefereeForRole(selectedGame, tg === '1SR' ? '1. SR' : '2. SR');
                const isCoachee = !!refName && !!selectedGame && !!roster.onSlot(selectedGame, tg === '1SR' ? '1. SR' : '2. SR');
                const active = observationTarget === tg;
                return (
                  <button
                    key={tg}
                    aria-pressed={active}
                    onClick={() => changeObservationTarget(tg)}
                    title={`${refName}${isCoachee ? ' (Coachee)' : ''}`}
                    className={cn(
                      "flex flex-1 items-center justify-center gap-1.5 px-3 text-sm font-medium transition-colors",
                      active ? "bg-slate-900 text-white" : "text-stone-600 hover:bg-stone-50"
                    )}
                  >
                    {tg}
                    {isCoachee && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" title="Coachee" />}
                  </button>
                );
              })}
            </div>
            {dualMode && (
              <>
                <button
                  onClick={toggleRole}
                  aria-label={`${t.switchRole} ${formData.role === '1. SR' ? '2. SR' : '1. SR'}`}
                  title={`${t.switchRole} ${formData.role === '1. SR' ? '2. SR' : '1. SR'}`}
                  className="flex items-center gap-1.5 bg-red-600 text-white px-3 py-2 rounded-lg shadow-sm hover:bg-red-700 transition-colors"
                >
                  {/* Two arrows over one another: this swaps between the two
                      referees' forms. It used to be a circular refresh, which
                      on a form full of unsaved work reads as "reload". The
                      label stays on the phone too — the full sentence never
                      fitted there, so the button was a bare icon. */}
                  <ArrowLeftRight size={18} />
                  <span className="text-sm font-medium">SR</span>
                </button>
                <div className="flex gap-1.5 text-xs font-medium">
                  <span className={dualFormData['1. SR'] || formData.role === '1. SR' ? 'text-green-600' : 'text-stone-400'}>
                    1SR {dualFormData['1. SR'] ? '\u2713' : '\u25CB'}
                  </span>
                  <span className={dualFormData['2. SR'] || formData.role === '2. SR' ? 'text-green-600' : 'text-stone-400'}>
                    2SR {dualFormData['2. SR'] ? '\u2713' : '\u25CB'}
                  </span>
                </div>
              </>
            )}
            </div>
            {/* "Both" is one word for a mode that changes what the send button
                does. The title said so on hover, which a phone does not have,
                so it said so to nobody who needed it. Full width and OUTSIDE
                the row above: as a flex item beside the toggle it took width
                the group could not spare, and the group — which clips — lost
                "2SR" and "Both" off its right edge. */}
            {dualMode && (
              <p className="w-full text-xs text-stone-500">
                {formData.lang === 'DE'
                  ? 'Beide Schiedsrichter in einem Besuch: je ein Formular, Wechsel mit dem roten Knopf.'
                  : 'Both referees on one visit: one form each, switch with the red button.'}
                {' '}
                {/* Each half is sent on its own button, when it is finished:
                    a coach at the hall is done with one referee before the
                    other, and used to have to hold the first report back. */}
                <span className="text-stone-400">
                  {formData.lang === 'DE'
                    ? 'Je ein Senden pro Schiedsrichter. Was fertig ist, geht raus.'
                    : 'One send per referee. What is finished goes out.'}
                </span>
              </p>
            )}
          </>
        )}
        {/* How the sheet is shown, next to the language it is written
            in: both are the coach's preference, neither is part of the
            report. Fullscreen is the browser's own and is simply not
            offered where the API is missing (iPhone Safari, the installed
            PWA). The width is not a toggle any more: the sheet always
            uses the whole window. */}
        {/* One cluster, same height, even widths on a phone (its own row
            there), natural widths at the right end on a wider screen. */}
        <div className="flex flex-1 sm:flex-none sm:ml-auto items-center gap-2 sm:gap-3">
          {canFullscreen && (
            <button
              type="button"
              onClick={toggleDocFull}
              aria-pressed={docFull}
              aria-label={docFull ? t.fullscreenExit : t.fullscreen}
              title={docFull ? t.fullscreenExit : t.fullscreen}
              data-testid="form-fullscreen"
              className="flex h-11 flex-1 sm:flex-none items-center justify-center bg-white px-4 rounded-lg shadow-sm border border-stone-200 hover:bg-stone-50 transition-colors"
            >
              {docFull ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
            </button>
          )}
          <button
            onClick={toggleLang}
            // No ml-auto of its own: the view-mode group before it carries the
            // gap, and two auto margins in one flex row split the space between
            // them instead of pushing this to the end.
            className="flex h-11 flex-1 sm:flex-none items-center justify-center gap-2 bg-white px-4 rounded-lg shadow-sm border border-stone-200 hover:bg-stone-50 transition-colors"
            title={t.languageToggleTitle}
          >
            <Languages size={18} />
            <span className="hidden sm:inline">{formData.lang}</span>
          </button>
          <button
            onClick={resetForm}
            aria-label={t.reset}
            title={t.reset}
            className="flex h-11 flex-1 sm:flex-none items-center justify-center gap-2 bg-red-50 text-red-600 px-4 rounded-lg shadow-sm border border-red-100 hover:bg-red-100 transition-colors"
          >
            <RotateCcw size={18} />
            <span className="hidden sm:inline">{t.reset}</span>
          </button>
        </div>
        {selectedGame && (
          <div className="w-full flex flex-wrap items-center gap-2">
            {/* What the game IS, the same chips as on the list it was opened
                from: a form on a Testspiel was indistinguishable from a real
                one up here. */}
            <GameFlagChips game={selectedGame} lang={formData.lang} />
            {(['1. SR', '2. SR'] as const).map((role) => {
              const name = getRefereeForRole(selectedGame, role);
              if (!name) return null;
              const slotCoachee = roster.onSlot(selectedGame, role);
              const isCoachee = !!slotCoachee;
              const isObserved = dualMode || formData.role === role;
              // A slot in the Börse, said here too: a coach opening the form
              // the evening before learns the referee may not come.
              const offered = inBoerse(selectedGame.boerse, role);
              return (
                <div
                  key={role}
                  className={cn(
                    "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-sm",
                    isObserved ? "border-slate-400 bg-white shadow-sm" : "border-stone-200 bg-stone-50 opacity-60",
                    offered && "border-red-300 bg-red-50",
                  )}
                  title={offered ? (formData.lang === 'DE' ? 'Dieser Einsatz steht in der SR-Börse' : 'This slot is in the SR-Börse') : undefined}
                >
                  {isObserved && <Eye size={14} className="text-slate-700 shrink-0" />}
                  <span className="font-medium text-stone-400">{role === '1. SR' ? '1SR' : '2SR'}</span>
                  {offered && <span aria-hidden>⚠</span>}
                  <span className={cn("font-semibold", isCoachee ? "text-amber-900" : "text-stone-800")}>{name}</span>
                  {offered && <BoerseChip lang={formData.lang} />}
                  {isCoachee && (
                    <span className="inline-flex items-center rounded bg-amber-100 border border-amber-300 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">
                      Coachee{coacheeLevelOf(slotCoachee) ? ` · ${coacheeLevelOf(slotCoachee)}` : ''}
                    </span>
                  )}
                  <GroupChip group={coacheeGroupOf(slotCoachee)} />
                </div>
              );
            })}
          </div>
        )}
          </>
        )}
          </>
        )}
      </div>

      {feedbackSubView === 'coachees' && (
        <div className="mx-auto no-print">
          <div className="bg-white p-4 sm:p-5 rounded-2xl shadow-card border border-stone-200/70 mb-4 flex items-center sm:items-start gap-4">
            <div className="flex-1">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">{t.title}</h1>
              <p className="hidden sm:block text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-400 mt-0.5">Swiss Volley Region Zürich</p>
            </div>
            <div className="flex flex-col items-center justify-center gap-2 self-center sm:self-start">
              <SvrzLogo className="h-10 w-auto" />
            </div>
          </div>

          <div className="bg-white p-3 sm:p-6 rounded-2xl shadow-card border border-stone-200/70">
            {/* Unfinished work first: it is the only thing on this screen that
                exists nowhere but this device, and the coach is the only one who
                can decide what happens to it. */}
            {draftGroups.length > 0 && (() => {
              // A draft whose match is over is a different thing from one the
              // coach is in the middle of, and it must not be able to hide among
              // them: the whole banner changes colour and name so an unsent
              // report is the loudest thing on the screen.
              const overdueCount = draftGroups.filter((g) => g.overdue).length;
              return (
              <div className={cn('mb-3 rounded-lg border px-3 py-2 text-xs',
                overdueCount > 0 ? 'border-red-300 bg-red-50' : 'border-stone-300 bg-stone-50')}>
                <p className={cn('font-semibold mb-1 flex items-center gap-1.5',
                  overdueCount > 0 ? 'text-red-800' : 'text-stone-700')}>
                  {overdueCount > 0 ? <ShieldAlert size={13} /> : <RotateCcw size={13} />}
                  {overdueCount > 0
                    ? (overdueCount > 1 ? t.draftUnsentHeadingPlural : t.draftUnsentHeading)
                    : (draftGroups.length > 1 ? t.draftHeadingPlural : t.draftHeading)}
                </p>
                <div className="space-y-1.5">
                  {draftGroups.map((g) => (
                    <div key={g.gameId} className="flex items-center gap-2">
                      <div className="min-w-0 flex-1">
                        {/* A draft that remembers nothing of its game — no
                            number, no teams, and the game gone from the list —
                            is still a game, never its record id. */}
                        <p className="truncate text-stone-800">{g.label || (formData.lang === 'DE' ? 'Spiel' : 'Game')}</p>
                        <p className="truncate text-stone-500">
                          {g.queued ? t.draftQueued
                            : g.missing ? t.draftGameMissing
                            : g.allClosed ? t.draftRoleClosed
                            : `${g.roles} · ${dayLabel(g.updatedAt, { year: true })}`}
                        </p>
                        {/* The report the referee is still waiting for. */}
                        {g.overdue && !g.queued && (
                          <p className="truncate font-semibold text-red-700">
                            {formData.lang === 'DE'
                              ? `Nicht gesendet: Spiel vom ${dayLabel(g.gameDate, { year: true })}.`
                              : `Not sent: match of ${dayLabel(g.gameDate, { year: true })}.`}
                          </p>
                        )}
                        {/* An old draft is warned about, never deleted: a coach
                            who parked an observation over a holiday must not come
                            back to nothing. */}
                        {g.stale && !g.overdue && (
                          <p className="truncate text-amber-700">
                            {formData.lang === 'DE'
                              ? `Seit ${g.ageDays} Tagen nicht mehr bearbeitet. Der Entwurf bleibt gespeichert.`
                              : `Not touched for ${g.ageDays} days. The draft is kept.`}
                          </p>
                        )}
                      </div>
                      {g.resumable && !g.queued && !g.allClosed && (
                        <button
                          onClick={() => { draftOwnerRef.current = outboxOwnerId; void resumeFromBanner(g.gameId, g.list); }}
                          className="shrink-0 rounded border border-stone-300 bg-white px-2 py-0.5 font-semibold text-stone-700 hover:bg-stone-100"
                        >
                          {t.draftResume}
                        </button>
                      )}
                      <button
                        onClick={() => void discardDraft(g.gameId)}
                        className="shrink-0 rounded border border-stone-300 bg-white px-2 py-0.5 font-medium text-stone-600 hover:bg-stone-100"
                      >
                        {t.draftDiscard}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              );
            })()}
            {isOffline && (
              <div className="mb-3 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                <CloudOff size={14} className="shrink-0" />
                {formData.lang === 'DE'
                  ? 'Offline: Du siehst die zuletzt geladenen Daten. Neue Feedbacks werden lokal gespeichert und gesendet, sobald du wieder online bist.'
                  : 'Offline: showing last-loaded data. New feedback is saved locally and sent once you are back online.'}
              </div>
            )}
            {/* Somebody else's unsent observation is sitting on this device. It
                can only be sent as its own author, so the one useful thing this
                screen can do is say whose it is — otherwise the work is simply
                invisible until someone notices the game never got filed. */}
            {outboxForeign.length > 0 && (
              <div className="mb-3 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
                <CloudOff size={14} className="shrink-0 mt-0.5" />
                <span className="flex-1">
                  {outboxForeign.map(({ ownerId, count }) => {
                    const owner = rcPeople.find((p) => p.id === ownerId)?.fullName;
                    return formData.lang === 'DE'
                      ? `${count} nicht gesendete${count > 1 ? '' : 's'} Feedback${count > 1 ? 's' : ''} von ${owner || 'einer anderen Person'}. Bitte als ${owner || 'diese Person'} anmelden, um es zu senden.`
                      : `${count} unsent feedback${count > 1 ? 's' : ''} from ${owner || 'another coach'}. Sign in as ${owner || 'that coach'} to send ${count > 1 ? 'them' : 'it'}.`;
                  }).join(' ')}
                </span>
              </div>
            )}
            {outboxPending > 0 && (
              <div className="mb-3 flex items-center gap-2 rounded-lg border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-medium text-sky-800">
                <Send size={14} className="shrink-0" />
                <span className="flex-1">
                  {formData.lang === 'DE'
                    ? `${outboxPending} Feedback${outboxPending > 1 ? 's' : ''} wartet auf Übermittlung.`
                    : `${outboxPending} feedback submission${outboxPending > 1 ? 's' : ''} waiting to send.`}
                </span>
                {!isOffline && (
                  <button
                    onClick={() => void flushOutboxNow()}
                    disabled={flushing}
                    className="inline-flex items-center gap-1 rounded-md border border-sky-300 bg-white px-2 py-1 font-semibold text-sky-700 hover:bg-sky-100 disabled:opacity-50"
                  >
                    {flushing ? <Loader2 size={12} className="animate-spin" /> : null}
                    {formData.lang === 'DE' ? 'Jetzt senden' : 'Send now'}
                  </button>
                )}
              </div>
            )}
            {outboxFailed.length > 0 && (
              <div className="mb-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs">
                <p className="font-semibold text-red-800 mb-1">
                  {formData.lang === 'DE'
                    ? `${outboxFailed.length} Übermittlung${outboxFailed.length > 1 ? 'en' : ''} fehlgeschlagen`
                    : `${outboxFailed.length} submission${outboxFailed.length > 1 ? 's' : ''} failed`}
                </p>
                <div className="space-y-1.5">
                  {outboxFailed.map((item) => (
                    <div key={item.id} className="flex items-center gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-red-800">{item.label}</p>
                        <p className="truncate text-red-600">{item.lastError}</p>
                      </div>
                      <button onClick={() => void retryFailedOutbox(item.id)} disabled={isOffline || flushing} className="rounded border border-red-300 bg-white px-2 py-0.5 font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50">
                        {formData.lang === 'DE' ? 'Erneut' : 'Retry'}
                      </button>
                      <button onClick={() => void discardFailedOutbox(item.id)} className="rounded border border-stone-300 bg-white px-2 py-0.5 font-medium text-stone-600 hover:bg-stone-100">
                        {formData.lang === 'DE' ? 'Verwerfen' : 'Discard'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {listTab === 'switches' && (
              <SwitchRequestsTab lang={formData.lang} onChanged={() => { void loadHome(); void syncGamesQuietly(); }} />
            )}
            {/* The season in numbers — a tab of its own, not more on Home. */}
            {listTab === 'season' && (
              <Suspense fallback={<div className="py-10 flex justify-center"><Loader2 size={20} className="animate-spin text-stone-400" /></div>}>
                <SeasonTab lang={formData.lang} season={seasonStartYear} seasonSettled={seasonSettled || !booting} />
              </Suspense>
            )}
            {/* Home dashboard */}
            {listTab === 'home' && (() => {
              const de = formData.lang === 'DE';
              // The record's own first_name, not everything before the first
              // space in the full one: "Thanh Ut Nguyen" was greeted as
              // "Thanh" and "Carlos Enrique Castro" as "Carlos". The split is
              // kept as a fallback for a session that predates the field.
              const firstName = rcAuth.rcFirstName || (rcAuth.rcName || '').split(' ')[0];
              /** The date as a sentence, for a confirm dialog or a toast —
               *  the lists themselves get it from [[DateRail]]. */
              const fmtDate = (d: string) => shortDayLabel(d, de ? 'DE' : 'EN') || d;
              const startFromSummary = (g: rcCoachSummaryGame) => {
                const eg = eligibleGames.find((e) => e.id === g.gameId);
                if (eg) handleSelectGame(eg, { id: g.coacheeId, name: g.refereeName });
                else { forgetTabScroll('games'); setListTab('games'); setListSearch(g.teams); }
              };
              /** Everyone refereeing the game, each marked for whether they are
               *  one of THIS coach's coachees, as one chip apiece.
               *
               *  A row listing only coachees could not say whether the other
               *  slot was empty or held by somebody the coach does not follow,
               *  and those are different situations at the hall. Every coachee
               *  is marked, also when both referees are — it used to be only
               *  the mixed pair, on the theory that highlighting everything
               *  highlights nothing, but a grey chip reads as "not a coachee",
               *  and a coach should not have to know the rule to read the row
               *  (17.09.2026). The group — "Varia", "Beförderung?" — is what
               *  says why the evening is worth driving to, so it rides along on
               *  every coachee's chip. */
              const crewChips = (g: HomeGame) => {
                type Chip = { name: string; role: string; coachee: boolean; coacheeId?: string; groups?: string; refereeLevel?: string; stage?: string };
                const crew: Chip[] = g.crew?.length
                  ? g.crew
                  : (g.refs?.length ? g.refs : [{ name: g.refereeName, role: g.refereeRole || '' }])
                      .filter((r) => r.name)
                      .map((r) => ({ ...r, coachee: !g.noCoachee }));
                return crew.filter((r) => r.name).map((r) => {
                  // The row the server matched the slot to; the name only for
                  // a crew from a server older than the id. The roster row
                  // first — it is what the coach's app has — and the group and
                  // Niveau the summary carries beside the slot after it.
                  const row = r.coachee ? roster.resolve({ id: r.coacheeId, name: r.name }) : undefined;
                  const group = r.coachee ? (coacheeGroupOf(row) || groupLabel(r.groups, formData.lang) || undefined) : undefined;
                  const level = r.coachee ? (coacheeLevelOf(row) || (r.refereeLevel !== undefined ? levelDisplay(r.refereeLevel, r.stage).text : undefined)) : undefined;
                  return (
                    <CrewChip
                      key={`${r.name}-${r.role}`}
                      role={r.role}
                      name={r.name}
                      lang={formData.lang}
                      coachee={r.coachee}
                      level={level}
                      group={group}
                      offered={inBoerse(g.boerse, r.role)}
                      observed={roleObserved(g, r.role)}
                    />
                  );
                });
              };
              /**
               * Whether a taken game is still worth the coach's evening, read
               * from the game as it is NOW rather than as it was when taken.
               * Infoschreiben 4.1 asks the coach to check before setting off
               * whether the Börse has swapped the referee; the tool holds every
               * fact that check needs and used to state only one of them
               * (no coachee). Two facts end an observation's point (HARD — the
               * row warns and "Abgeben" leads):
               *   no-coachee   nobody on the game is one of yours — a swap, or
               *                VolleyManager moved the referee; no feedback can
               *                be filed for it at all;
               *   rc-game      a referee coach is now whistling next to the
               *                coachee (4.4.10): the coaching happens on the
               *                court, a third coach is not needed.
               * One is only an indication (SOFT — a grey line, the buttons stay
               * as they are): every coachee on the game sits outside the focus
               * rule for this league. The coach took the game knowing that, or
               * wants it anyway.
               * Never acted on by the tool: a swap often puts ANOTHER coachee
               * on the game, and VolleyManager sometimes publishes a fixture
               * without its referees for a day. The row says it and hands the
               * coach the one button that follows (Luca, 17.09.2026, on his
               * own 401912 that had become an RC-Spiel).
               */
              const gameScope = (g: HomeGame): { hard: string[]; soft: string[] } => {
                const hard: string[] = [];
                const soft: string[] = [];
                const crew = g.crew?.length ? g.crew : [];
                const coacheesOnGame = crew.filter((r) => r.coachee);
                if (g.noCoachee || (crew.length > 0 && coacheesOnGame.length === 0)) {
                  hard.push(de ? 'Kein Coachee mehr auf dem Spiel, vermutlich getauscht.' : 'No coachee on the game any more, probably swapped.');
                } else if (g.isRcGame) {
                  hard.push(de ? 'Jetzt ein RC-Spiel: Ein Referee Coach pfeift neben dem Coachee.' : 'Now an RC game: a referee coach whistles next to the coachee.');
                }
                // Focus is an indication, never a hard stop (Luca, 17.09.2026):
                // it is judged per coachee on the game and one in focus keeps
                // the game in scope. A crew from an older server carries no
                // ids, and a game whose league the rule cannot read is left
                // alone — the rule answers "in focus" for those anyway.
                if (!hard.length && coacheesOnGame.length > 0 && g.league) {
                  const anyInFocus = coacheesOnGame.some((r) => {
                    const row = roster.resolve({ id: r.coacheeId, name: r.name });
                    return !row || inCoacheeFocus(row, g.league, [r.role === '2. SR' ? '2SR' : '1SR']);
                  });
                  if (!anyInFocus) soft.push(de ? 'Ausserhalb des Fokus des Coachees.' : 'Outside the coachee\'s focus.');
                }
                return { hard, soft };
              };
              /** One row of the coach's own lists. `upcoming` for games still
               *  to come: they get the reminder and the calendar file.
               *  Reminding somebody about a match they have already refereed
               *  is noise, and so is a calendar entry for an evening gone. */
              /** One of the row's three labelled buttons: an equal third of
               *  the line on a phone, a compact fixed-width button from `sm`,
               *  where three thirds of a laptop row would be three slabs. Tight
               *  padding on a phone: with the calendar icon beside them, the
               *  German labels overran a 360 px line by 4 px. */
              const HOME_TOOL_BTN = 'inline-flex h-8 flex-1 basis-0 items-center justify-center gap-1 whitespace-nowrap rounded-md px-1 text-[11px] font-medium transition-colors sm:flex-none sm:basis-auto sm:gap-1.5 sm:px-3 sm:text-xs';
              /** `pendingPill` off for the upcoming list: a game still to come
               *  is pending by definition, so the pill said nothing there. The
               *  "In Bearbeitung" pill for an open draft stays everywhere. */
              const gameRow = (g: HomeGame, key: string, upcoming = false, tone: RowTone = 'red', pendingPill = true) => {
                const scope = gameScope(g);
                const inScope = scope.hard.length === 0;
                // Nothing filed yet: the only question this list can answer is
                // whether a draft is sitting open on THIS device — drafts are
                // per-device by design (formDraft.ts), so this is knowable
                // for a coach's own list and nowhere else the app shows this
                // badge.
                const inProgress = hasEditingDraft(g.gameId);
                return (
                <GameRow
                  key={key}
                  lang={formData.lang}
                  tone={tone}
                  date={g.gameDate}
                  league={g.league}
                  matchNo={g.matchNo || undefined}
                  teams={g.teams}
                  location={g.location}
                  mapsUrl={g.mapsUrl}
                  status={(inProgress || pendingPill) ? (
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-medium',
                        inProgress
                          ? 'border-blue-200 bg-blue-50 text-blue-700'
                          : 'border-amber-200 bg-amber-50 text-amber-800',
                      )}
                    >
                      <span className={cn('h-1.5 w-1.5 rounded-full', inProgress ? 'bg-blue-500' : 'bg-amber-500')} />
                      {inProgress ? (de ? 'In Bearbeitung' : 'In Progress') : (de ? 'Ausstehend' : 'Pending')}
                    </span>
                  ) : undefined}
                  // No click on the card itself: the row carries its three
                  // buttons, and a thumb scrolling a phone through the list
                  // opened forms it never meant to (Luca, 17.09.2026).
                  // The star first, on a line of its own above the crew: the
                  // games list said "Gewünscht" on this fixture, and taking it
                  // must not make the request disappear from the coach's own
                  // list. Same chip, same words, same tooltip as over there.
                  chips={<>
                    {/* What the game IS, before whom it is for: the same
                        RC-Spiel / LD / Testspiel / Gewünscht chips the Games
                        tab draws, so a taken RC-Spiel does not pass for an
                        ordinary fixture. */}
                    <GameFlagChips game={g} lang={formData.lang} />
                    {/* A draft on THIS game — these are the coach's own taken
                        games, the ones a draft most likely belongs to, and
                        they are hidden from the Games tab by default, so this
                        was the one list an overdue draft could not be seen
                        from. Same badge as over there. */}
                    {hasEditingDraft(g.gameId) && (
                      <MetaChip
                        tone={draftIsOverdue(g.gameId) ? 'me' : 'stone'}
                        title={draftIsOverdue(g.gameId) ? t.draftUnsentHeading : t.draftHeading}
                      >
                        {draftIsOverdue(g.gameId) ? t.draftUnsentBadge : t.draftBadge}
                      </MetaChip>
                    )}
                    {crewChips(g)}
                  </>}
                  // The wash + ring. Not the row TONE, which already says which
                  // list this row belongs to — a second meaning on that channel
                  // would be unreadable.
                  className={boerseRowClass(g.boerse)}
                  // Three labelled buttons on their own line under the game
                  // — see GameRow's `tools`. The pen, not an eye: the button
                  // starts writing an observation, it does not look at one.
                  // The labels are the short German/English words that fit
                  // three abreast on a phone; the accessible names stay the
                  // full ones the tests and screen readers know.
                  tools={<>
                    {/* Out of scope, "Abgeben" leads and "Beobachten" steps
                        back: the row has just said the observation lost its
                        point, so the dark button must be the one that follows
                        from that — and it must not be a trap for a thumb that
                        always presses the first button. */}
                    <button
                      onClick={() => startFromSummary(g)}
                      aria-label={de ? 'Spiel öffnen' : 'Open game'}
                      title={de ? 'Spiel öffnen' : 'Open game'}
                      className={cn(HOME_TOOL_BTN, inScope
                        ? 'bg-slate-900 text-white hover:bg-slate-800'
                        : 'border border-stone-300 bg-white text-stone-600 hover:bg-stone-50')}
                    >
                      <PenLine size={13} className="shrink-0" />
                      {de ? 'Beobachten' : 'Observe'}
                    </button>
                    {upcoming && (
                      <button
                        onClick={() => void remindFromHome(g.gameId, `${g.teams} (${fmtDate(g.gameDate)})`, de)}
                        aria-label={de ? 'Erinnerung senden' : 'Send reminder'}
                        title={de
                          ? 'Erinnerungs-Mail jetzt senden (sonst automatisch am Vortag um 10:00)'
                          : 'Send the reminder mail now (otherwise automatically at 10:00 the day before)'}
                        className={cn(HOME_TOOL_BTN, 'border border-stone-300 bg-white text-stone-600 hover:bg-stone-50')}
                      >
                        <Mail size={13} className="shrink-0" />
                        {de ? 'Erinnerung' : 'Reminder'}
                      </button>
                    )}
                    <button
                      onClick={() => void giveBackFromHome(g.gameId, `${g.teams} (${fmtDate(g.gameDate)})`, de)}
                      aria-label={de ? 'Spiel abgeben' : 'Give game back'}
                      title={de ? 'Spiel abgeben: Es wird wieder für alle frei' : 'Give the game back: it becomes free for everyone'}
                      className={cn(HOME_TOOL_BTN, inScope
                        ? 'border border-stone-300 bg-white text-stone-600 hover:bg-stone-50'
                        : 'bg-slate-900 text-white hover:bg-slate-800')}
                    >
                      <RotateCcw size={13} className="shrink-0" />
                      {de ? 'Abgeben' : 'Give back'}
                    </button>
                    {/* The coach's own planned games used to have no calendar
                        button at all: the Games tab had one, but it lists free
                        games, and a taken one leaves it. An icon, not a fourth
                        label: three labelled thirds already fill a phone's
                        line. */}
                    {upcoming && (
                      <button
                        onClick={() => downloadIcal({
                          id: g.gameId, date: g.gameDate, matchNo: g.matchNo, teams: g.teams,
                          location: g.location, league: g.league,
                          firstReferee: g.crew?.find((r) => r.role === '1. SR')?.name,
                          secondReferee: g.crew?.find((r) => r.role === '2. SR')?.name,
                        })}
                        aria-label={de ? 'Kalender-Export' : 'Export to calendar'}
                        title={de ? 'Kalender-Export: das Spiel als Termin für deinen Kalender' : 'Export to calendar: the game as an event for your calendar'}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-stone-300 bg-white text-stone-500 transition-colors hover:bg-stone-50"
                      >
                        <CalendarDays size={14} />
                      </button>
                    )}
                  </>}
                >
                  {/* The answer to the check Infoschreiben 4.1 asks for, before
                      the swap rather than after it. Says in words what the wash
                      on this row means, so the colour is emphasis and never the
                      message; nothing at all at level 'none'. */}
                  <BoerseNote boerse={g.boerse} lang={formData.lang} />
                  {/* Infoschreiben 4.1: "mit der Börse sind Spiele schnell
                      getauscht", so the RC is asked to check before setting off
                      whether the game still has their referee on it. The tool
                      knew the answer all along — noCoachee has been on this row
                      since the summary was written — and said nothing, which is
                      why the regulation has to ask a human to do the checking.

                      Not a red alarm: a swap is nobody's mistake, and the coach
                      may still want the evening. It names the state and points
                      at the one action that follows. */}
                  {scope.hard.length > 0 && (
                    <p data-testid="scope-note" className="mt-1.5 flex items-start gap-1.5 rounded border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] leading-snug text-amber-800">
                      <AlertTriangle size={12} className="mt-0.5 shrink-0" />
                      <span>
                        <span className="font-semibold">{de ? 'Beobachtung nicht mehr nötig.' : 'Observation no longer needed.'}</span>
                        {' '}{scope.hard.join(' ')}{' '}
                        {de ? 'Du kannst das Spiel abgeben.' : 'You can give the game back.'}
                      </span>
                    </p>
                  )}
                  {scope.soft.length > 0 && (
                    <p data-testid="scope-hint" className="mt-1.5 text-[11px] leading-snug text-stone-500">
                      {de ? 'Hinweis: ' : 'Note: '}{scope.soft.join(' ')}
                    </p>
                  )}
                  <MatchResult result={g.result} className="mt-1" />
                </GameRow>
                );
              };

              /** One filed observation, in either of the two lists it can
               *  sit in. A report is SENT the moment it exists and only
               *  COMPLETE once the president's note is on it too; the row
               *  itself is the same either way — the section it sits in and
               *  its tone carry the difference. */
              const doneRow = (f: HomeDone, i: number) => {
                // Whose row the observation is on, by the id the
                // summary carries beside the name — the roster
                // row first, the group and Niveau the summary
                // stamps on the row after it, as on the games
                // still to do.
                const row = roster.resolve({ id: f.coacheeId, name: f.coacheeName });
                const group = coacheeGroupOf(row) || groupLabel(f.groups, formData.lang) || undefined;
                const level = coacheeLevelOf(row) || (f.refereeLevel !== undefined ? levelDisplay(f.refereeLevel, f.stage).text : undefined);
                // Sent is not yet complete: a report without the
                // RC president's private note still needs work,
                // so it keeps the amber tone the not-yet-filed
                // rows use instead of the settled emerald.
                // Absent (older server) reads as complete — the
                // pre-4-state behaviour. And a report on a referee who is
                // NOT a coachee never needed the note at all: the note is
                // about a coachee's progress, and a game is taken for the
                // coachee on it — the other referee is written to as well,
                // and that report is finished when it is sent.
                const awaitingNote = needsNote(f);
                return (
                <GameRow
                  key={`done-${f.coacheeId}-${f.gameDate}-${i}`}
                  lang={formData.lang}
                  tone={awaitingNote ? 'amber' : 'emerald'}
                  date={f.gameDate}
                  league={f.league}
                  matchNo={f.matchNo}
                  teams={f.teams}
                  location={f.location}
                  mapsUrl={f.mapsUrl}
                  onOpen={() => void openDoneObservation(f)}
                  title={de ? 'Feedback öffnen' : 'Open feedback'}
                  status={openingDone === doneKey(f)
                    ? <Loader2 size={15} className="animate-spin text-stone-500" aria-label={de ? 'Wird geöffnet' : 'Opening'} />
                    : <Eye size={15} className="text-stone-400" />}
                  chips={<>
                    {/* The same marks as on the games still to
                        do: a filed observation on a Testspiel or
                        an LD game read like any other here — and
                        the observed coachee as the same chip,
                        Coachee mark, Niveau and group, so the
                        done list reads like the planned one and
                        like the chair's Übersicht detail. */}
                    <GameFlagChips game={f} lang={formData.lang} />
                    <CrewChip
                      role={f.role}
                      name={f.coacheeName}
                      lang={formData.lang}
                      coachee
                      level={level}
                      group={group}
                    />
                  </>}
                >
                  {awaitingNote && (
                    <p className="mt-1.5 text-[11px] leading-snug text-amber-700">
                      {de ? 'Fehlt: private Notiz ans RC-Präsidium.' : 'Missing: private note to the RC president.'}
                    </p>
                  )}
                  <MatchResult result={f.result} className="mt-1" />
                </GameRow>
                );
              };

              if (!rcAuth.rcName) {
                return <p className="text-sm text-stone-500 py-6 text-center">{de ? 'Willkommen.' : 'Welcome.'}</p>;
              }
              const myMandate = rcAuth.rcId ? rcMandates[rcAuth.rcId] : undefined;
              const myGoal = goalForMandate(defaultGoal, myMandate);
              const toGoal = homeData ? Math.max(0, myGoal - homeData.done) : 0;
              // Two lists, not one. `hasPresidentNote === false` is the
              // server saying the note is genuinely missing, while absent (an
              // older API) still reads as complete — the pre-4-state
              // behaviour, and the reason neither of these is a truthiness
              // test. `needsPresidentNote === false` is a report on somebody
              // who is not a coachee, which needs no note in the first place.
              const awaitingDone = homeData ? homeData.doneList.filter(needsNote) : [];
              const completedDone = homeData ? homeData.doneList.filter((f) => !needsNote(f)) : [];
              return (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-xl font-bold text-stone-900">{de ? `Hallo ${firstName} 👋` : `Hello ${firstName} 👋`}</h2>
                    {/* The half mandate is named here rather than squeezed into
                        the goal tile, where "(5 ½)" would read as five and a half. */}
                    {/* The season and the Pensum are the settings' to say; until
                        those have answered, the label is only the local guess
                        and would change beside the boot spinner. (`!booting`
                        for a build without an API, where they never do.) */}
                    {(seasonSettled || !booting) ? (
                    <p className="text-sm text-stone-500">
                      {de ? `Deine Coaching-Übersicht ${seasonLabel}` : `Your ${seasonLabel} coaching overview`}
                      {' '}<InfoHint id="goal" lang={formData.lang} />
                      {/* Only worth saying when it differs from the default —
                          and 'half mandate' no longer exists as a category. */}
                      {myMandate !== undefined && myGoal !== defaultGoal
                        && (de ? ` · Pensum ${myGoal}` : ` · target ${myGoal}`)}
                    </p>
                    ) : <Skeleton className="mt-1 h-4 w-48" />}
                  </div>

                  {/* Switch requests to answer, and this coach's own — above
                      everything else, since one is waiting on an answer. */}
                  <SwitchRequestsHome lang={formData.lang} onChanged={() => { void loadHome(); void syncGamesQuietly(); }} onShowAll={() => setListTab('switches')} />

                  {/* The next RC-Sitzung, for every coach, above the games —
                      its own fetch, so a slow dashboard does not hold it. */}
                  <RcMeetingsHome lang={formData.lang} />

                  {(homeLoading || booting) && !homeData ? (
                    booting ? (
                      // The first load of a session: the whole app, not one
                      // list, so the branded spinner rather than a skeleton.
                      <div className="flex justify-center py-24">
                        <AppSpinner size={132} label={t.loading} />
                      </div>
                    ) : (
                      // Same shape as the loaded dashboard — one summary strip,
                      // a heading, then rows.
                      <div className="space-y-4" role="status" aria-busy="true">
                        <Skeleton className="h-[74px] rounded-lg" />
                        <Skeleton className="h-4 w-40" />
                        <div className="space-y-2">
                          <Skeleton className="h-[70px] rounded-md" />
                          <Skeleton className="h-[70px] rounded-md" />
                          <Skeleton className="h-[70px] rounded-md" />
                          <Skeleton className="h-[70px] rounded-md" />
                        </div>
                      </div>
                    )
                  ) : homeData ? (
                    <>
                      {/* One line where three tiles were.
                          At Pensum 0 the tiles said the same nothing three
                          times, and "bis Ziel ✓" showed a tick for a target
                          that had never been set — the very reason the tick was
                          meaningless. All three figures are still here, with
                          the bar carrying the comparison the tiles were only
                          implying, and the unset target says so and offers the
                          one thing that fixes it. */}
                      <div className="rounded-lg border border-stone-200 bg-white px-3 py-2.5">
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="text-sm font-semibold text-stone-800">
                            <span className="text-base font-bold text-red-600 tabular-nums">{homeData.done}</span>
                            {de ? ` von ${myGoal} erledigt` : ` of ${myGoal} done`}
                          </p>
                          <p className="text-xs tabular-nums text-stone-500">
                            {de ? `${homeData.planned} geplant` : `${homeData.planned} planned`}
                            {homeData.outstanding > 0 && (
                              <span className="text-amber-700">
                                {de ? ` · ${homeData.outstanding} offen` : ` · ${homeData.outstanding} outstanding`}
                              </span>
                            )}
                          </p>
                        </div>
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-200">
                          <div
                            className={cn('h-full rounded-full transition-all', toGoal === 0 ? 'bg-green-600' : 'bg-red-600')}
                            style={{ width: `${myGoal > 0 ? Math.min(100, Math.round((homeData.done / myGoal) * 100)) : (homeData.done > 0 ? 100 : 3)}%` }}
                          />
                        </div>
                        <div className="mt-1.5 flex items-baseline justify-between gap-3 text-xs">
                          {myGoal === 0 ? (
                            <span className="text-stone-500">{de ? 'Kein festes Pensum gesetzt' : 'No fixed target set'}</span>
                          ) : toGoal === 0 ? (
                            <span className="font-medium text-green-700">{de ? 'Saisonziel erreicht' : 'Season target reached'}</span>
                          ) : (
                            <span className="text-stone-500">
                              {de ? `Noch ${toGoal} bis zum Ziel` : `${toGoal} to go`}
                            </span>
                          )}
                          {/* Infoschreiben 6.2. Said only when it starts to
                              matter: a ceiling printed under every coach's
                              counters all season reads as a limit on taking
                              games, which it is not — the RC may coach more,
                              the SVRZ just stops paying. */}
                          {paidCap != null && paidCap > 0 && homeData.done >= paidCap && (
                            <span className="text-right text-stone-500">
                              {de
                                ? `Vergütet werden max. ${paidCap} Spiele. Weitere sind willkommen.`
                                : `At most ${paidCap} games are reimbursed. More are welcome.`}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Sent is not finished, so it does not sit under a
                          green heading a coach reads as "nothing to do here".
                          Its own section, above the rest: it is the cheapest
                          thing on the page to clear — one note, on a report
                          whose game is long played. */}
                      {awaitingDone.length > 0 && (
                        <div>
                          <SectionHead
                            tone="amber"
                            icon={<PenLine size={14} />}
                            title={de ? 'Abschluss ausstehend' : 'Awaiting completion'}
                            count={awaitingDone.length}
                          />
                          <p className="mt-1.5 text-xs text-stone-500">
                            {de
                              ? 'Gesendet. Es fehlt die private Notiz ans RC-Präsidium.'
                              : 'Sent. The private note to the RC president is still missing.'}
                          </p>
                          <GameList className="mt-1">
                            {awaitingDone.map(doneRow)}
                          </GameList>
                        </div>
                      )}

                      {/* Outstanding observations. A heading on a rule rather
                          than a filled amber card: the rows below it carry the
                          amber on their own rail, which is what tells them from
                          the settled ones without framing the whole block. */}
                      {homeData.missingGames.length > 0 && (
                        <div>
                          <SectionHead
                            tone="amber"
                            icon={<Clock size={14} />}
                            title={de ? 'Ausstehende Beobachtungen' : 'Outstanding observations'}
                            count={homeData.missingGames.length}
                          />
                          <p className="mt-1.5 text-xs text-stone-500">{de ? 'Vergangene Spiele ohne Feedback.' : 'Past games without feedback.'}</p>
                          <GameList className="mt-1">
                            {homeData.missingGames.map((g, i) => gameRow(g, `miss-${g.gameId}-${i}`, false, 'amber'))}
                          </GameList>
                        </div>
                      )}

                      {/* 4.4.10 SR-Spiel. A coach on the whistle beside a
                          coachee has nobody in the stand, so the regulation
                          asks for no Feedbackformular on that referee at all —
                          just a short Rückmeldung. This block is the "wird der
                          RC gebeten" part: without it nothing in the app ever
                          asks, and the coach has to remember a rule.
                          Deliberately NOT folded into the "ausstehend" list
                          above, and deliberately not counted anywhere: a
                          Rückmeldung is not an observation and must not move
                          the season target.

                          The paragraph that used to sit here said what the (i)
                          beside the heading already says, word for word, on
                          every visit to the home screen. It is a rule you read
                          once and then know. */}
                      {myRcGames.length > 0 && (() => {
                        // Three states, and only one of them is a request.
                        //   · played, no note   → owed. This is what glows.
                        //   · still to come     → nothing to do yet; a game
                        //     that has not been refereed cannot be written up,
                        //     so lighting it up asks for something impossible.
                        //   · written           → finished, folded away below.
                        // The season is already applied: loadMyRcGames(season).
                        const nowMs = Date.now();
                        const played = (g: MyRcGame) => {
                          const t = new Date(g.gameDate).getTime();
                          return Number.isNaN(t) ? false : t < nowMs;
                        };
                        const newestFirst = (a: MyRcGame, b: MyRcGame) => b.gameDate.localeCompare(a.gameDate);
                        const owed = myRcGames.filter((g) => !g.note && played(g)).sort(newestFirst);
                        // Soonest first: these are appointments, and the next one matters most.
                        const upcoming = myRcGames.filter((g) => !g.note && !played(g))
                          .sort((a, b) => a.gameDate.localeCompare(b.gameDate));
                        const filed = myRcGames.filter((g) => g.note).sort(newestFirst);
                        const srRow = (g: MyRcGame) => {
                          const owes = !g.note && played(g);
                          return (
                          <GameRow
                            key={`rcgame-${g.gameId}`}
                            lang={formData.lang}
                            tone={owes ? 'amber' : 'stone'}
                            date={g.gameDate}
                            league={g.league}
                            matchNo={g.matchNo || undefined}
                            teams={g.teams}
                            location={g.location}
                            mapsUrl={g.mapsUrl}
                            onOpen={() => openRcNote(g)}
                            // Gold, and lit: a game that has been refereed and
                            // still owes its Rückmeldung. Nothing else on the
                            // home screen glows, which is the whole reason this
                            // can — and why a game still to come must not.
                            // The owed-note glow wins when both apply: that is
                            // about something already overdue, the börse about
                            // something that might yet happen.
                            className={owes
                              ? 'rounded-md bg-amber-50/70 shadow-[0_0_0_1px_rgb(252_211_77),0_0_12px_-2px_rgba(245,158,11,0.55)]'
                              : (boerseRowClass(g.boerse) || undefined)}
                            // The row prints the first lines of a note promised
                            // to the chair alone, and the click logger copies a
                            // control's text into the Protokoll every admin reads.
                            logRedact
                            title={g.note
                              ? (de ? 'Rückmeldung öffnen' : 'Open the note')
                              : owes
                                ? (de ? 'Rückmeldung erfassen' : 'Write the note')
                                : (de ? 'Noch nicht gespielt' : 'Not played yet')}
                            chips={(() => {
                              // R4 lives on THIS list and nowhere else: a game
                              // the coach whistles is generally not one they are
                              // assigned to observe, so these rows never pass
                              // through the Home lists above. The server has
                              // sent a verdict for them all along; until now
                              // nothing rendered it.
                              const mineOffered = inBoerse(g.boerse, g.rcRole);
                              const coacheeOffered = inBoerse(g.boerse, g.coacheeRole);
                              const group = coacheeGroupOf(roster.resolve({ id: g.coacheeId, name: g.coacheeName }));
                              return (<>
                                {/* LD, Testspiel, Gewünscht — the same chips as
                                    everywhere else. Not the RC-Spiel one: every
                                    row of this list is one, and the "Du" chip
                                    beside it already says so. */}
                                <GameFlagChips game={{ ...g, isRcGame: false }} lang={formData.lang} />
                                <MetaChip
                                  wrap
                                  stack={mineOffered}
                                  tone={mineOffered ? 'boerse' : 'rc'}
                                  title={mineOffered ? (de ? 'Dein Einsatz steht in der SR-Börse' : 'Your slot is in the SR-Börse') : undefined}
                                >
                                  <span>{mineOffered && <span aria-hidden>⚠&nbsp;</span>}{de ? 'Du' : 'You'} · {g.rcRole}</span>
                                  {mineOffered && <MarkRow><BoerseChip lang={formData.lang} /></MarkRow>}
                                </MetaChip>
                                <MetaChip
                                  wrap
                                  stack={!!group || coacheeOffered}
                                  tone={coacheeOffered ? 'boerse' : 'amber'}
                                  title={coacheeOffered ? (de ? 'Dieser Einsatz steht in der SR-Börse' : 'This slot is in the SR-Börse') : undefined}
                                >
                                  <span>{coacheeOffered && <span aria-hidden>⚠&nbsp;</span>}{g.coacheeName} <span className="opacity-70">· {g.coacheeRole}</span></span>
                                  {(!!group || coacheeOffered) && (
                                    <MarkRow>
                                      {coacheeOffered && <BoerseChip lang={formData.lang} />}
                                      <GroupChip group={group} />
                                    </MarkRow>
                                  )}
                                </MetaChip>
                              </>);
                            })()}
                            // The button stays a button. It is the one thing
                            // this list exists to get done, and a bare dot at
                            // the end of a row asks the reader to know that the
                            // row is tappable and what tapping it would do.
                            action={(
                              <button
                                onClick={() => openRcNote(g)}
                                data-log-redact
                                className={cn(
                                  'h-8 w-full rounded-md px-3 text-xs font-semibold transition-colors sm:w-auto',
                                  owes
                                    ? 'bg-amber-500 text-white hover:bg-amber-600'
                                    : 'border border-stone-300 bg-white text-stone-600 hover:bg-stone-50',
                                )}
                              >
                                {g.note ? (de ? 'Erfasst' : 'Filed') : (de ? 'Rückmeldung' : 'Note')}
                              </button>
                            )}
                          >
                            {/* The R4 reasons — the coachee's slot offered on a
                                game the coach whistles, or the coach's own —
                                reach only this list, and the line under the
                                row that says them in words was never drawn
                                here: on a phone the wash was colour without
                                words, which is what the note exists to avoid. */}
                            <BoerseNote boerse={g.boerse} lang={formData.lang} />
                            {g.note && (
                              <p className="mt-1 line-clamp-2 text-xs text-stone-500">{g.note.note}</p>
                            )}
                            <MatchResult result={g.result} className="mt-1" />
                          </GameRow>
                          );
                        };
                        return (
                          <div>
                            <SectionHead
                              tone="amber"
                              icon={<MessageSquare size={14} />}
                              // Not "games you refereed yourself": the list is
                              // mostly games still to come, and the past tense
                              // said the opposite of the dates underneath it.
                              title={de ? 'SR-Spiele' : 'RC games'}
                              hint={<InfoHint id="srGame" lang={formData.lang} />}
                              // The count is what is OWED. Counting games not
                              // yet played as "open" reports work nobody can do.
                              count={owed.length > 0
                                ? (de ? `${owed.length} offen` : `${owed.length} open`)
                                : (de ? 'Nichts offen' : 'Nothing outstanding')}
                            />
                            {owed.length === 0 && upcoming.length === 0 ? (
                              <p className="py-3 text-sm text-stone-400">
                                {de ? 'Keine offene Rückmeldung.' : 'No note outstanding.'}
                              </p>
                            ) : (
                              <GameList className="mt-1">{[...owed, ...upcoming].map(srRow)}</GameList>
                            )}
                            {filed.length > 0 && (
                              <>
                                <button
                                  onClick={() => setShowFiledRcGames((v) => !v)}
                                  className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 transition-colors hover:text-stone-800"
                                >
                                  <ChevronDown size={13} className={cn('transition-transform', showFiledRcGames && 'rotate-180')} />
                                  {showFiledRcGames
                                    ? (de ? 'Erledigte ausblenden' : 'Hide past games')
                                    : (de ? `Erledigte anzeigen (${filed.length})` : `Show past games (${filed.length})`)}
                                </button>
                                {showFiledRcGames && <GameList className="mt-1">{filed.map(srRow)}</GameList>}
                              </>
                            )}
                          </div>
                        );
                      })()}

                      {/* Next appointments */}
                      <div>
                        <SectionHead
                          tone="red"
                          icon={<CalendarDays size={14} />}
                          title={de ? 'Nächste Beobachtungen' : 'Next observations'}
                          count={homeData.nextGames.length || undefined}
                          // One subscription carries every game the coach
                          // takes, and drops the ones given back — better
                          // than a file per game, and it lived only in the
                          // Options sheet. No demo branch, as there: the demo
                          // has no feed to subscribe to.
                          action={!isDemoMode() && (
                            <button
                              type="button"
                              onClick={() => setShowCalendarModal(true)}
                              title={de ? 'Alle übernommenen Spiele automatisch in deinem Kalender' : 'Every game you take, in your calendar by itself'}
                              className="inline-flex h-6 items-center gap-1 rounded px-1.5 text-[11px] font-medium text-stone-600 transition-colors hover:bg-stone-100"
                            >
                              <CalendarPlus size={12} className="shrink-0" />
                              {de ? 'Kalender-Abo' : 'Calendar subscription'}
                            </button>
                          )}
                          // Absence of a warning is itself a claim, and this is
                        />
                        {/* Every one of them: this list is the answer to the
                            counter beside it, and a cut-off row is a game the
                            coach has no other way to reach from here. */}
                        {homeData.nextGames.length === 0 ? (
                          <p className="py-3 text-sm text-stone-400">{de ? 'Keine geplanten Spiele.' : 'No planned games.'}</p>
                        ) : (
                          <GameList className="mt-1">
                            {homeData.nextGames.map((g, i) => gameRow(g, `next-${g.gameId}-${i}`, true, 'red', false))}
                          </GameList>
                        )}
                      </div>

                      {/* Observations already filed — tap one to reopen its feedback. */}
                      <div>
                        <SectionHead
                          tone="emerald"
                          icon={<ClipboardCheck size={14} />}
                          title={de ? 'Erledigte Beobachtungen' : 'Completed observations'}
                          count={completedDone.length || undefined}
                        />
                        {completedDone.length === 0 ? (
                          // "Nothing filed yet" would be a lie while a report
                          // sits in the section above it — filed, sent, and one
                          // note short of finished.
                          <p className="py-3 text-sm text-stone-400">
                            {awaitingDone.length > 0
                              ? (de ? 'Noch nichts abgeschlossen.' : 'Nothing completed yet.')
                              : (de ? 'Noch keine Beobachtung erfasst.' : 'No observations filed yet.')}
                          </p>
                        ) : (
                          <GameList className="mt-1">
                            {completedDone.map(doneRow)}
                          </GameList>
                        )}
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-stone-500 py-6 text-center">{de ? 'Übersicht konnte nicht geladen werden.' : 'Could not load overview.'}</p>
                  )}
                </div>
              );
            })()}

            {/* Coachees: Search & filters */}
            {listTab === 'coachees' && (
              <>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <input
                    type="text"
                    value={listSearch}
                    onChange={(e) => { setListSearch(e.target.value); setListPage(0); }}
                    placeholder={formData.lang === 'DE' ? 'Suche...' : 'Search...'}
                    className="h-9 flex-1 min-w-0 px-3 text-sm border border-stone-300 rounded bg-white outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                  />
                  {(() => {
                    const activeFilterCount = [
                      listFilterLevels.length > 0,
                      listFilterGroups.length > 0,
                      !listFilterNeedsObs,
                      listFilterShowInactive,
                    ].filter(Boolean).length;
                    return (
                      <button
                        onClick={() => setCoacheeFiltersOpen(!coacheeFiltersOpen)}
                        // The word is hidden on a phone; the button keeps its name.
                        aria-label={formData.lang === 'DE' ? 'Filter' : 'Filters'}
                        className={cn(
                          "h-9 flex items-center gap-1.5 px-2.5 text-sm border rounded-md transition-colors cursor-pointer",
                          coacheeFiltersOpen ? "bg-red-50 border-red-300 text-red-700" : "border-stone-300 text-stone-600 hover:bg-stone-50"
                        )}
                      >
                        <SlidersHorizontal size={14} />
                        <span className="hidden sm:inline">{formData.lang === 'DE' ? 'Filter' : 'Filters'}</span>
                        {activeFilterCount > 0 && (
                          <span className="ml-0.5 w-5 h-5 flex items-center justify-center rounded-full bg-red-600 text-white text-[10px] font-bold">{activeFilterCount}</span>
                        )}
                      </button>
                    );
                  })()}
                </div>
                {coacheeFiltersOpen && (
                  // The games tab's filter bar, in the same vocabulary: the
                  // toggles are FilterToggle pills that say what they do rather
                  // than a switch and a word, and the dropdowns carry the same
                  // labels above them. Two lists filtered by the same things
                  // should not need learning twice.
                  <div className="flex flex-wrap items-end gap-2 mb-3 p-3 bg-stone-50 border border-stone-200 rounded-md">
                    {/* Switches first, as one row of equal halves on a phone;
                        the dropdowns below them share the full width. */}
                    <div className="w-full grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                    <FilterToggle
                      on={listFilterNeedsObs}
                      onToggle={() => { setListFilterNeedsObs(!listFilterNeedsObs); setListPage(0); }}
                      dotClass="bg-red-600"
                      label={formData.lang === 'DE' ? 'Beobachtung nötig' : 'Needs observation'}
                    />
                    <FilterToggle
                      on={listFilterShowInactive}
                      onToggle={() => { setListFilterShowInactive(!listFilterShowInactive); setListPage(0); }}
                      dotClass="bg-red-600"
                      label={formData.lang === 'DE' ? 'Inaktive zeigen' : 'Show inactive'}
                    />
                    </div>
                    <div className="flex-1 min-w-[130px] sm:max-w-[220px]">
                      <label className="block text-xs font-medium text-stone-500 mb-0.5">
                        {formData.lang === 'DE' ? 'Niveau' : 'Level'}
                      </label>
                      <MultiSelectDropdown
                        lang={formData.lang}
                        options={coacheeLevels}
                        selected={listFilterLevels}
                        onChange={(values) => { setListFilterLevels(values); setListPage(0); }}
                        placeholder={formData.lang === 'DE' ? 'Alle Level' : 'All levels'}
                      />
                    </div>
                    {/* The cohort — "Neu-Schiedsrichter 26/27", "Beförderung?"
                        — as a filter rather than something to type into the
                        search box. It is the question this list is read with
                        ("who is up for promotion this season?"), and the search
                        box answered it only by accident: "neu" also matches a
                        surname, and nothing said the list had been narrowed. */}
                    {coacheeGroups.length > 0 && (
                      <div className="flex-1 min-w-[150px] sm:max-w-[240px]">
                        <label className="block text-xs font-medium text-stone-500 mb-0.5">
                          {formData.lang === 'DE' ? 'Gruppe' : 'Group'}
                        </label>
                        <MultiSelectDropdown
                          lang={formData.lang}
                          options={coacheeGroups}
                          selected={listFilterGroups}
                          onChange={(values) => { setListFilterGroups(values); setListPage(0); }}
                          placeholder={formData.lang === 'DE' ? 'Alle Gruppen' : 'All groups'}
                        />
                      </div>
                    )}
                    {(listFilterLevels.length > 0 || listFilterGroups.length > 0 || !listFilterNeedsObs || listFilterShowInactive) && (
                      <button
                        onClick={() => {
                          setListFilterLevels([]);
                          setListFilterGroups([]);
                          setListFilterNeedsObs(true);
                          setListFilterShowInactive(false);
                          setListPage(0);
                        }}
                        className="h-9 px-3 text-sm border border-stone-300 rounded hover:bg-stone-50 text-stone-600"
                      >
                        {formData.lang === 'DE' ? 'Zurücksetzen' : 'Clear'}
                      </button>
                    )}
                  </div>
                )}
                {/* The Games tab's two pills, in the tab that asks the same
                    questions of the same fixtures: who has a game somebody
                    wants watched, and whether their list is held to their
                    Niveau. Above the list, not inside every unfolded row — one
                    control for the page reads as a filter; the same bar
                    repeated under twenty names reads as noise, and on a phone
                    it would push the games it filters off the screen. Each
                    appears only when it has something to act on, so most
                    visits see one pill or none. */}
                {/* "Ohne Geplante" joins them: whether somebody already has
                    an observation booked is asked on nearly every visit too. */}
                {/* Not above the boot loader: which pills there are depends on
                    the games and settings still in flight. */}
                {!booting && (plannedObsByCoachee.size > 0 || !listFilterHidePlanned || coacheeQuickFilters.starred || coacheeFilterStarred || coacheeQuickFilters.focus || showAllLevels) && (
                  <div className="mb-3 flex items-stretch gap-1.5 sm:justify-end">
                    {(plannedObsByCoachee.size > 0 || !listFilterHidePlanned) && (
                      <QuickToggle
                        on={listFilterHidePlanned}
                        onToggle={() => { setListFilterHidePlanned(!listFilterHidePlanned); setListPage(0); }}
                        tone="sky"
                        icon={<CalendarCheck size={14} />}
                        label={formData.lang === 'DE' ? 'Ohne Geplante' : 'Hide planned'}
                        title={formData.lang === 'DE'
                          ? 'Coachees ausblenden, für die schon eine Beobachtung geplant ist (Standard). Antippen, um sie zu zeigen.'
                          : 'Hide coachees who already have an observation booked (default). Tap to show them.'}
                      />
                    )}
                    {(coacheeQuickFilters.starred || coacheeFilterStarred) && (
                      <QuickToggle
                        on={coacheeFilterStarred}
                        onToggle={() => { setFlagFilter(!coacheeFilterStarred, setCoacheeFilterStarred); setListPage(0); }}
                        tone="amber"
                        icon={<Star size={14} className={cn(coacheeFilterStarred && 'fill-amber-500 text-amber-500')} />}
                        label={formData.lang === 'DE' ? 'Vorgemerkt' : 'Flagged'}
                        title={formData.lang === 'DE'
                          ? 'Nur Coachees zeigen, die ein für eine Beobachtung vorgemerktes Spiel haben.'
                          : 'Show only coachees with a game flagged for observation.'}
                      />
                    )}
                    {(coacheeQuickFilters.focus || showAllLevels) && (
                      <QuickToggle
                        on={!showAllLevels}
                        onToggle={() => { toggleFocusRule(); setListPage(0); }}
                        tone="emerald"
                        icon={<Target size={14} />}
                        label={showAllLevels
                          ? (formData.lang === 'DE' ? 'Alle Spiele' : 'All games')
                          : (formData.lang === 'DE' ? 'Nur im Fokus' : 'In focus only')}
                        title={formData.lang === 'DE'
                          ? 'Unter jedem Coachee nur Spiele aus seinem Niveau (Standard). Antippen, um alle Spiele zu zeigen.'
                          : "Under each coachee, only games from their level (default). Tap to show all games."}
                      />
                    )}
                  </div>
                )}
              </>
            )}

            {/* Games: Search & filters */}
            {listTab === 'games' && (
              <>
                {/* Row 1: search + toggles + filter button */}
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <input
                    type="text"
                    value={listSearch}
                    onChange={(e) => { setListSearch(e.target.value); setListPage(0); }}
                    placeholder={formData.lang === 'DE' ? 'Suche...' : 'Search...'}
                    className="h-9 flex-1 min-w-0 px-3 text-sm border border-stone-300 rounded bg-white outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                  />
                  {(() => {
                    const activeFilterCount = [gameFilterCoachees.length > 0, gameFilterLevels.length > 0, gameFilterFunction.length > 0, gameFilterLeagues.length > 0, !!gameFilterDateFrom || !!gameFilterDateTo, gameFilterLd, gameFilterRcGame, gameFilterRcAssigned].filter(Boolean).length;
                    return (
                      <button
                        onClick={() => setFiltersOpen(!filtersOpen)}
                        // The label is hidden on a phone, so name the button for
                        // anyone (or anything) that cannot see the icon.
                        aria-label={formData.lang === 'DE' ? 'Filter' : 'Filters'}
                        aria-expanded={filtersOpen}
                        className={cn(
                          "h-9 flex items-center gap-1.5 px-2.5 text-sm border rounded-md transition-colors cursor-pointer",
                          filtersOpen ? "bg-red-50 border-red-300 text-red-700" : "border-stone-300 text-stone-600 hover:bg-stone-50"
                        )}
                      >
                        <SlidersHorizontal size={14} />
                        <span className="hidden sm:inline">{formData.lang === 'DE' ? 'Filter' : 'Filters'}</span>
                        {activeFilterCount > 0 && (
                          <span className="ml-0.5 w-5 h-5 flex items-center justify-center rounded-full bg-red-600 text-white text-[10px] font-bold">{activeFilterCount}</span>
                        )}
                      </button>
                    );
                  })()}
                </div>
                {/* Quick date navigation */}
                {(() => {
                  const todayStr = todayKey();
                  const tomorrowStr = shiftDayKey(todayStr, 1);
                  const isDE = formData.lang === 'DE';
                  const shiftDay = (delta: number) => {
                    const ds = shiftDayKey(gameFilterDateFrom || todayStr, delta);
                    setGameFilterDateFrom(ds);
                    setGameFilterDateTo(ds);
                    setListPage(0);
                  };
                  const isActive = (ds: string) => gameFilterDateFrom === ds && gameFilterDateTo === ds;
                  const toggleDay = (ds: string) => { if (isActive(ds)) { setGameFilterDateFrom(''); setGameFilterDateTo(''); } else { setGameFilterDateFrom(ds); setGameFilterDateTo(ds); } setListPage(0); };
                  const presets = [todayStr, tomorrowStr];
                  const selectedSingle = gameFilterDateFrom && gameFilterDateFrom === gameFilterDateTo ? gameFilterDateFrom : '';
                  const customSelected = Boolean(selectedSingle) && !presets.includes(selectedSingle);
                  const fmtSel = (ds: string) => new Date(ds + 'T00:00:00').toLocaleDateString(isDE ? 'de-CH' : 'en-GB', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
                  const chipCls = (active: boolean) => cn(
                    "h-8 flex-1 sm:flex-none sm:px-3 px-1 text-xs rounded border transition-colors whitespace-nowrap",
                    active ? "bg-red-600 text-white border-red-600" : "border-stone-300 text-stone-600 hover:bg-stone-50"
                  );
                  return (
                    <div className="mb-2 flex flex-col items-stretch gap-1.5">
                      <div className="flex items-center justify-center gap-1.5">
                        <button onClick={() => shiftDay(-1)} className="h-8 w-8 shrink-0 flex items-center justify-center border border-stone-300 rounded hover:bg-stone-50 text-stone-500" title={isDE ? 'Vorheriger Tag' : 'Previous day'}>
                          <ChevronLeft size={16} />
                        </button>
                        {/* List or calendar, where "Gestern" used to be — the
                            ‹ button still reaches yesterday in one tap. */}
                        <div className="h-8 shrink-0 flex items-center rounded border border-stone-300 p-0.5">
                          <button
                            onClick={() => setGameViewMode('list')}
                            aria-pressed={gameViewMode === 'list'}
                            className={cn('h-full px-2 flex items-center rounded-sm transition-colors', gameViewMode === 'list' ? 'bg-slate-900 text-white' : 'text-stone-400 hover:text-stone-600')}
                            title={isDE ? 'Liste' : 'List'}
                          >
                            <List size={16} />
                          </button>
                          <button
                            onClick={() => setGameViewMode('calendar')}
                            aria-pressed={gameViewMode === 'calendar'}
                            className={cn('h-full px-2 flex items-center rounded-sm transition-colors', gameViewMode === 'calendar' ? 'bg-slate-900 text-white' : 'text-stone-400 hover:text-stone-600')}
                            title={isDE ? 'Kalender' : 'Calendar'}
                          >
                            <CalendarDays size={16} />
                          </button>
                        </div>
                        <button onClick={() => toggleDay(todayStr)} className={chipCls(isActive(todayStr))}>{isDE ? 'Heute' : 'Today'}</button>
                        <button onClick={() => toggleDay(tomorrowStr)} className={chipCls(isActive(tomorrowStr))}>{isDE ? 'Morgen' : 'Tomorrow'}</button>
                        <button onClick={() => shiftDay(1)} className="h-8 w-8 shrink-0 flex items-center justify-center border border-stone-300 rounded hover:bg-stone-50 text-stone-500" title={isDE ? 'Nächster Tag' : 'Next day'}>
                          <ChevronRight size={16} />
                        </button>
                      </div>
                      {customSelected && (
                        <div className="flex items-center justify-center">
                          <button
                            onClick={() => { setGameFilterDateFrom(''); setGameFilterDateTo(''); setListPage(0); }}
                            className="h-7 inline-flex items-center gap-1.5 pl-3 pr-2.5 text-xs font-semibold rounded-full bg-red-600 text-white shadow-sm hover:bg-red-700 transition-colors"
                            title={isDE ? 'Auswahl zurücksetzen' : 'Clear selection'}
                          >
                            <CalendarDays size={13} />
                            <span>{fmtSel(selectedSingle)}</span>
                            <span className="text-white/70">✕</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()}
                {/* Collapsible filter panel */}
                {filtersOpen && (
                  <div className="flex flex-wrap items-end gap-2 mb-3 p-3 bg-stone-50 border border-stone-200 rounded-md">
                    {/* A toggle for a marking no game in the list carries is a
                        control that can only ever empty the list, so it is not
                        offered — unless it is the one currently switched on,
                        which must stay reachable to be switched off again.
                        Switches as one block of equal halves on a phone. */}
                    <div className="w-full grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                    <FilterToggle
                      on={gameFilterNeedsObs}
                      onToggle={() => setGameFilterNeedsObs(!gameFilterNeedsObs)}
                      dotClass="bg-red-600"
                      label={formData.lang === 'DE' ? 'Beobachtung nötig' : 'Needs observation'}
                    />
                    {(filterAvailability.inactive || gameFilterShowInactive) && (
                      <FilterToggle
                        on={gameFilterShowInactive}
                        onToggle={() => setGameFilterShowInactive(!gameFilterShowInactive)}
                        dotClass="bg-red-600"
                        label={formData.lang === 'DE' ? 'Inaktive zeigen' : 'Show inactive'}
                      />
                    )}
                    {(filterAvailability.rcGame || gameFilterRcGame) && (
                      <FilterToggle
                        on={gameFilterRcGame}
                        onToggle={() => setGameFilterRcGame(!gameFilterRcGame)}
                        dotClass="bg-sky-500"
                        title={formData.lang === 'DE'
                          ? 'Ein Referee Coach pfeift hier neben einem Coachee. Sonst ausgeblendet, weil solche Spiele nicht zu übernehmen sind.'
                          : 'A referee coach whistles next to a coachee here. Hidden otherwise, since these are not games to take.'}
                        label={formData.lang === 'DE' ? 'RC-Spiel' : 'RC Game'}
                      />
                    )}
                    {(filterAvailability.ld || gameFilterLd) && (
                      <FilterToggle
                        on={gameFilterLd}
                        onToggle={() => setGameFilterLd(!gameFilterLd)}
                        dotClass="bg-violet-500"
                        title={formData.lang === 'DE'
                          ? 'Bei Swiss Volley ist eine Linienrichter-Beobachtung markiert.'
                          : 'Swiss Volley has a line-judge supervision marked on this game.'}
                        label={formData.lang === 'DE' ? 'LD Spiel' : 'LD Game'}
                      />
                    )}
                    {(filterAvailability.assigned || gameFilterRcAssigned) && (
                      <FilterToggle
                        on={gameFilterRcAssigned}
                        onToggle={() => setGameFilterRcAssigned(!gameFilterRcAssigned)}
                        dotClass="bg-green-500"
                        label={formData.lang === 'DE' ? 'RC zugewiesen' : 'RC assigned'}
                      />
                    )}
                    </div>
                    {/* Twice the growth of its neighbours: these options are
                        full names, while Level, Funktion and Liga hold codes a
                        few characters long. */}
                    <div className="flex-[2] min-w-[200px]">
                      <label className="block text-xs font-medium text-stone-500 mb-0.5">
                        {formData.lang === 'DE' ? 'Coachee' : 'Coachee'}
                      </label>
                      <MultiSelectDropdown
                        lang={formData.lang}
                        options={gameCoacheeOptions}
                        labelOf={coacheeOptionLabel}
                        selected={gameFilterCoachees}
                        onChange={setGameFilterCoachees}
                        placeholder={formData.lang === 'DE' ? 'Alle Coachees' : 'All coachees'}
                      />
                    </div>
                    <div className="flex-1 min-w-[130px] sm:max-w-[220px]">
                      <label className="block text-xs font-medium text-stone-500 mb-0.5">
                        {formData.lang === 'DE' ? 'Level' : 'Level'}
                      </label>
                      <MultiSelectDropdown
                        lang={formData.lang}
                        options={coacheeLevels}
                        selected={gameFilterLevels}
                        onChange={setGameFilterLevels}
                        placeholder={formData.lang === 'DE' ? 'Alle Level' : 'All levels'}
                      />
                    </div>
                    <div className="flex-1 min-w-[100px] sm:max-w-[160px]">
                      <label className="block text-xs font-medium text-stone-500 mb-0.5">
                        {formData.lang === 'DE' ? 'Funktion' : 'Function'}
                      </label>
                      <MultiSelectDropdown
                        lang={formData.lang}
                        options={['1SR', '2SR', BOTH_SR]}
                        selected={gameFilterFunction}
                        onChange={setGameFilterFunction}
                        placeholder={formData.lang === 'DE' ? 'Alle' : 'All'}
                      />
                    </div>
                    {/* Capped: "1L ♀ C" needs nothing like the width it was
                        taking from the Coachee box beside it. */}
                    <div className="flex-1 min-w-[120px] sm:max-w-[170px]">
                      <label className="block text-xs font-medium text-stone-500 mb-0.5">
                        {formData.lang === 'DE' ? 'Liga' : 'League'}
                      </label>
                      <MultiSelectDropdown
                        lang={formData.lang}
                        options={gameLeagues}
                        selected={gameFilterLeagues}
                        onChange={setGameFilterLeagues}
                        placeholder={formData.lang === 'DE' ? 'Alle Ligen' : 'All leagues'}
                      />
                    </div>
                    <DateRangeDropdown
                      from={gameFilterDateFrom}
                      to={gameFilterDateTo}
                      onChangeFrom={setGameFilterDateFrom}
                      onChangeTo={setGameFilterDateTo}
                      lang={formData.lang}
                    />
                    {(gameFilterCoachees.length > 0 || gameFilterLevels.length > 0 || gameFilterFunction.length > 0 || gameFilterLeagues.length > 0 || gameFilterDateFrom || gameFilterDateTo || gameFilterRcAssigned) && (
                      <button
                        onClick={() => { setGameFilterCoachees([]); setGameFilterLevels([]); setGameFilterFunction([]); setGameFilterLeagues([]); setGameFilterDateFrom(''); setGameFilterDateTo(''); setGameFilterRcAssigned(false); }}
                        className="h-9 px-3 text-sm border border-stone-300 rounded hover:bg-stone-50 text-stone-600"
                      >
                        {formData.lang === 'DE' ? 'Zurücksetzen' : 'Clear'}
                      </button>
                    )}
                  </div>
                )}
              </>
            )}

            {/* Coachees table */}
            {listTab === 'coachees' && (
              <div className="border border-stone-200 rounded">
                {booting || (coachees.length === 0 && loadingCoachees) ? (
                  // Still loading — a skeleton, never the "nothing found" state.
                  // The whole first batch, not just /api/coachees: which rows
                  // are listed and what they say reads the games and the
                  // settings too, and those used to land after the roster
                  // and drop or grow rows under the coach's finger. After
                  // boot a refresh keeps the old list on screen.
                  <ListLoading label={t.loading} first={booting} rows={8} />
                ) : listedCoachees.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-3 py-14 px-4 text-center"><div className="flex h-14 w-14 items-center justify-center rounded-full bg-stone-100 text-stone-400"><Users size={26} strokeWidth={1.75} /></div><p className="text-sm font-medium text-stone-500">{t.noCoachees}</p></div>
                ) : (
                  <>
                    <div className="sticky top-0 z-10 flex items-center gap-4 bg-stone-50 px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-stone-500 border-b border-stone-200">
                      <span className="flex-1 cursor-pointer select-none" onClick={() => toggleListSort('name')}>{formData.lang === 'DE' ? 'Name' : 'Name'}{listSortBy === 'name' ? (listSortAsc ? ' ▲' : ' ▼') : ''}</span>
                      <span className="cursor-pointer select-none" onClick={() => toggleListSort('status')}>Status{listSortBy === 'status' ? (listSortAsc ? ' ▲' : ' ▼') : ''}</span>
                    </div>
                    <div className="divide-y divide-stone-200">
                      {listedCoachees.slice(coacheesPage * LIST_PAGE_SIZE, (coacheesPage + 1) * LIST_PAGE_SIZE).map((coachee) => {
                        const plannedObs = plannedObsByCoachee.get(coachee.id);
                        const balls = coacheeBalls(coachee, plannedObs);
                        const groupStr = groupLabel(coachee.groups, formData.lang);
                        const ownGames = upcomingGamesByReferee.get(coachee.id) ?? [];
                        const sr1 = ownGames.filter((e) => e.role === '1. SR').length;
                        const sr2 = ownGames.filter((e) => e.role === '2. SR').length;
                        // The row offers the games worth watching, by the same
                        // focus rule the per-coachee list uses; the rest are
                        // counted into the "+ n more" that opens that list.
                        // An RC-Spiel is not on offer at all — a coach already
                        // whistles it next to the coachee (4.4.10) — so it is
                        // left out here rather than shown with a greyed button
                        // (Luca, 2026-09-16: "just filter it out, not
                        // available"). The full list behind "+ n more" still
                        // carries it, greyed, as that list is every game the
                        // coachee stands on.
                        const focusGames = ownGames.filter(({ game, role }) =>
                          !game.isRcGame && inCoacheeFocus(coachee, game.league || '', [role === '1. SR' ? '1SR' : '2SR'], anyRoleFor(game)));
                        // With the flagged switch on, the row shows the games
                        // that put it on the list and nothing else.
                        const shownGames = coacheeFilterStarred ? focusGames.filter(({ game }) => game.starred) : focusGames;
                        const inlineGames = shownGames.slice(0, INLINE_GAME_LIMIT);
                        const moreGames = ownGames.length - inlineGames.length;
                        const isExpanded = expandedCoacheeId === coachee.id;
                        return (
                          <div
                            key={coachee.id}
                            onClick={() => handleSelectCoachee(coachee)}
                            className={cn(
                              "px-3 py-2.5 cursor-pointer transition-colors",
                              selectedCoacheeId === coachee.id ? "bg-red-50" : "hover:bg-stone-50"
                            )}
                          >
                            {/* Two long status pills used to squeeze the name column
                                to nothing and overlap it. Stack them under the name
                                on phones; cap their width beside it on desktop. */}
                            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-2">
                              <div className="flex-1 min-w-0">
                                <div className="font-semibold text-sm text-stone-900">{surnameFirstLabel(coachee)}</div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-stone-500">
                                  <span><LevelText level={coachee.referee_level} stage={coachee.stage} /></span>
                                  {groupStr && <span>{groupStr}</span>}
                                  {(sr1 > 0 || sr2 > 0) && (
                                    <span className="text-stone-400">
                                      {sr1 > 0 && <span>1SR: {sr1}</span>}
                                      {sr1 > 0 && sr2 > 0 && <span className="mx-1">·</span>}
                                      {sr2 > 0 && <span>2SR: {sr2}</span>}
                                    </span>
                                  )}
                                </div>
                                {/* The booked observation, spelled out: which
                                    game, when, in which role, and whose it is —
                                    otherwise the pill above raises the question
                                    it doesn't answer. */}
                                {plannedObs && (
                                  <div className="mt-1 flex items-start gap-1.5 text-xs text-sky-700">
                                    <CalendarDays size={13} className="mt-px shrink-0 text-sky-500" />
                                    <span className="min-w-0">
                                      {/* No teams: they wrapped the line into three
                                          and the list read as a wall. Date, league,
                                          role and coach say which visit it is. */}
                                      {shortDate(plannedObs.game.date)}
                                      {plannedObs.game.league ? ` · ${plannedObs.game.league}` : ''} · {plannedObs.role}
                                      {plannedObs.rc ? ` · RC ${plannedObs.rc}` : ''}
                                    </span>
                                  </div>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-1 sm:pt-0.5 sm:shrink-0 sm:justify-end sm:max-w-[45%]">
                                {balls.length > 0 ? balls.map((ball) => (
                                  <span
                                    key={ball.key}
                                    className={cn('inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-full', ball.color)}
                                  >
                                    {ball.title}
                                  </span>
                                )) : (
                                  <span className="text-xs text-stone-300">–</span>
                                )}
                                {/* Unfolds this coachee's games under the row.
                                    ml-auto pins it to the right edge on phones,
                                    where the pills sit under the name; beside
                                    them the row is content-wide and it does
                                    nothing. Tapping it must not also open the
                                    sheet the rest of the row opens. */}
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); handleSelectCoachee(coachee); }}
                                  aria-expanded={isExpanded}
                                  aria-label={formData.lang === 'DE' ? 'Details anzeigen' : 'Show details'}
                                  title={formData.lang === 'DE' ? 'Details anzeigen' : 'Show details'}
                                  className="ml-auto sm:ml-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-stone-400 hover:bg-stone-200 hover:text-stone-600 transition-colors"
                                >
                                  <ChevronDown size={16} className={cn('transition-transform', isExpanded && 'rotate-180')} />
                                </button>
                              </div>
                            </div>
                            {/* The chevron's panel. It sits inside the row, so
                                the negative margins undo the row's padding and
                                every click in here is stopped from reaching the
                                row underneath — opening a game must not also
                                open the detail sheet. */}
                            {isExpanded && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="-mx-3 -mb-2.5 mt-2.5 cursor-default border-t border-stone-200 bg-stone-50 px-3 py-2.5"
                              >
                                {/* What the row above does not already say. Name,
                                    level and group are on it an inch higher; the
                                    sheet repeated them because it covered them. */}
                                {(coachee.stage === 'inactive' || coachee.phone || coachee.email) && (
                                  <dl className="mb-2.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-xs">
                                    {coachee.stage === 'inactive' && (
                                      <>
                                        <dt className="text-stone-500">Status</dt>
                                        <dd className="m-0 text-right font-medium text-red-600">{t.inactive}</dd>
                                      </>
                                    )}
                                    {coachee.phone && (
                                      <>
                                        <dt className="text-stone-500">{t.phone}</dt>
                                        <dd className="m-0 text-right">
                                          <a href={`tel:${coachee.phone}`} className="font-medium text-red-600 hover:underline">{coachee.phone}</a>
                                        </dd>
                                      </>
                                    )}
                                    {coachee.email && (
                                      <>
                                        <dt className="text-stone-500">{t.emailLabel}</dt>
                                        <dd className="m-0 break-words text-right">
                                          <a href={`mailto:${coachee.email}`} className="font-medium text-red-600 hover:underline">{coachee.email}</a>
                                        </dd>
                                      </>
                                    )}
                                  </dl>
                                )}
                                {inlineGames.length === 0 ? (
                                  <p className="text-xs text-stone-500">
                                    {ownGames.length === 0
                                      ? (formData.lang === 'DE' ? 'Keine bevorstehenden Spiele.' : 'No upcoming games.')
                                      : (formData.lang === 'DE'
                                        ? `Keines der ${ownGames.length} bevorstehenden Spiele liegt im Fokus.`
                                        : `None of the ${ownGames.length} upcoming games is in focus.`)}
                                  </p>
                                ) : (
                                  <GameList className="rounded border border-stone-200 bg-white px-1.5">
                                    {inlineGames.map(({ game, role }) => {
                                      const de = formData.lang === 'DE';
                                      const holder = game.assignedRc || '';
                                      const mine = !!holder && isMyGame(game, rcAuth, rcKnownIds);
                                      // The games list's own row, not a copy of
                                      // it: the same flag chips, both referees
                                      // with their marks, the Börse wash and
                                      // its line, the draft badge, the number
                                      // in the rail and the hall — a row that
                                      // drew the role and the flags alone hid a
                                      // coachee slot in the Börse, the one
                                      // thing Infoschreiben 4.1 asks to check
                                      // before taking a game. Every game here
                                      // is in focus by construction (see
                                      // focusGames), and the chip says so
                                      // rather than leaving the coach to know
                                      // the rule.
                                      return gameCard(game, {
                                        key: game.id,
                                        roles: [role],
                                        focus: true,
                                        onOpen: () => handleSelectGame(game, { id: coachee.id }),
                                        action: !holder ? (bookingBlocking(game) ? bookedButton(game, bookingBlocking(game)!, 'h-8 w-full rounded-md px-2.5 text-[11px] font-medium transition-colors sm:w-auto') : (
                                            <button
                                              onClick={() => { if (rcAuth.rcName) requestRcAssignment(game, rcAuth.rcName); }}
                                              className="h-8 w-full rounded-md bg-slate-900 px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-slate-800 sm:w-auto"
                                            >
                                              {de ? 'Spiel übernehmen' : 'Take game'}
                                            </button>
                                          )) : mine ? (
                                            <div className="flex items-center gap-1">
                                              <button
                                                onClick={() => handleSelectGame(game, { id: coachee.id })}
                                                className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-md bg-slate-900 px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-slate-800 sm:flex-none"
                                              >
                                                <PenLine size={12} />{de ? 'Beobachten' : 'Observe'}
                                              </button>
                                              <button
                                                onClick={() => void giveBackGame(game.id, `${game.homeTeam} vs ${game.awayTeam}`, de)}
                                                title={de ? 'Abgeben' : 'Give back'}
                                                aria-label={de ? 'Abgeben' : 'Give back'}
                                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-stone-300 bg-white text-stone-500 transition-colors hover:bg-stone-50"
                                              >
                                                <X size={12} />
                                              </button>
                                            </div>
                                          ) : (
                                            takenByButton(holder, 'h-8 w-full rounded-md px-2.5 text-[11px] font-medium transition-colors sm:w-auto')
                                          ),
                                      });
                                    })}
                                  </GameList>
                                )}
                                {/* Both lists the detail sheet leads to, one tap
                                    from the row that raised the question. */}
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                  <button
                                    onClick={() => openCoacheeGames(coachee)}
                                    className="inline-flex h-7 items-center gap-1.5 rounded-md border border-stone-300 bg-white px-2.5 text-[11px] font-medium text-stone-700 hover:bg-stone-100 transition-colors"
                                  >
                                    <CalendarDays size={13} className="text-stone-400" />{t.openGames}
                                  </button>
                                  <button
                                    onClick={() => { selectCoachee(coachee); void openFeedbackPicker(coachee); }}
                                    className="inline-flex h-7 items-center gap-1.5 rounded-md border border-stone-300 bg-white px-2.5 text-[11px] font-medium text-stone-700 hover:bg-stone-100 transition-colors"
                                  >
                                    <ClipboardCheck size={13} className="text-stone-400" />{t.openFeedback}
                                  </button>
                                  <button
                                    onClick={() => setManualUploadCoachee(coachee)}
                                    className="inline-flex h-7 items-center gap-1.5 rounded-md border border-stone-300 bg-white px-2.5 text-[11px] font-medium text-stone-700 hover:bg-stone-100 transition-colors"
                                  >
                                    <Upload size={13} className="text-stone-400" />{t.manualUpload}
                                  </button>
                                  {moreGames > 0 && (
                                    <button
                                      onClick={() => openCoacheeGames(coachee)}
                                      className="text-[11px] text-stone-500 underline decoration-stone-300 hover:text-stone-700"
                                    >
                                      {formData.lang === 'DE' ? `+ ${moreGames} weitere Spiele` : `+ ${moreGames} more games`}
                                    </button>
                                  )}
                                </div>
                                {/* Last, because it is the one thing here you
                                    write rather than read. The draft belongs to
                                    the open row and goes when it closes. */}
                                <div className="mt-2.5 border-t border-stone-200 pt-2.5">
                                  <label htmlFor={`notes-${coachee.id}`} className="mb-1 block text-[11px] font-semibold text-stone-600">{t.notes}</label>
                                  <textarea
                                    id={`notes-${coachee.id}`}
                                    value={detailNotes}
                                    onChange={(e) => setDetailNotes(e.target.value)}
                                    placeholder={t.notesPlaceholder}
                                    rows={3}
                                    className="w-full resize-y rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-red-500"
                                  />
                                  <button
                                    onClick={() => void handleSaveNotes()}
                                    disabled={savingNotes || detailNotes === (coachee.notes || '')}
                                    className="mt-1.5 h-7 rounded-md bg-red-600 px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-40"
                                  >
                                    {savingNotes ? t.loading : t.saveNotes}
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
                {!booting && listedCoachees.length > LIST_PAGE_SIZE && (
                  <div className="flex items-center justify-between px-3 py-2 text-xs text-stone-500 border-t border-stone-200">
                    <span>{listedCoachees.length} {formData.lang === 'DE' ? 'Einträge' : 'entries'}</span>
                    <div className="flex items-center gap-2">
                      <button disabled={coacheesPage === 0} onClick={() => setListPage(coacheesPage - 1)} className="px-2 py-1 border rounded disabled:opacity-30 hover:bg-stone-50">&laquo;</button>
                      <span>{coacheesPage + 1} / {Math.ceil(listedCoachees.length / LIST_PAGE_SIZE)}</span>
                      <button disabled={(coacheesPage + 1) * LIST_PAGE_SIZE >= listedCoachees.length} onClick={() => setListPage(coacheesPage + 1)} className="px-2 py-1 border rounded disabled:opacity-30 hover:bg-stone-50">&raquo;</button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Games: view toggle */}
            {listTab === 'games' && (
              <>
                  {gamesInputsReady && (plannedObsByCoachee.size > 0 || !gameFilterHidePlanned || filterAvailability.starred || gameFilterStarred || filterAvailability.focus || showAllLevels) && (
                  <div className="mb-3 flex items-stretch gap-1.5 sm:justify-end">
                    {(plannedObsByCoachee.size > 0 || !gameFilterHidePlanned) && (
                      <QuickToggle
                        on={gameFilterHidePlanned}
                        onToggle={() => { setGameFilterHidePlanned(!gameFilterHidePlanned); setListPage(0); }}
                        tone="sky"
                        icon={<CalendarCheck size={14} />}
                        label={formData.lang === 'DE' ? 'Ohne Geplante' : 'Hide planned'}
                        title={formData.lang === 'DE'
                          ? 'Spiele ausblenden, die nicht übernommen werden können, weil der Coachee schon früher eine Beobachtung geplant hat (Standard). Frühere Spiele bleiben, dort kannst du einen Tausch anfragen. Antippen, um alle zu zeigen.'
                          : 'Hide games that cannot be taken because the coachee already has an earlier observation booked (default). Earlier games stay, where you can request a switch. Tap to show them all.'}
                      />
                    )}
                    {(filterAvailability.starred || gameFilterStarred) && (
                      <QuickToggle
                        on={gameFilterStarred}
                        onToggle={() => setFlagFilter(!gameFilterStarred, setGameFilterStarred)}
                        tone="amber"
                        icon={<Star size={14} className={cn(gameFilterStarred && 'fill-amber-500 text-amber-500')} />}
                        label={formData.lang === 'DE' ? 'Vorgemerkt' : 'Flagged'}
                        title={formData.lang === 'DE'
                          ? 'Nur Spiele zeigen, die für eine Beobachtung vorgemerkt sind: bei Swiss Volley als RD-Spiel oder mit RSV-Markierung, oder von Hand.'
                          : 'Show only games flagged for observation: marked by Swiss Volley as an RD game or with an RSV mark, or by hand.'}
                      />
                    )}
                    {(filterAvailability.focus || showAllLevels) && (
                      <QuickToggle
                        on={!showAllLevels}
                        onToggle={toggleFocusRule}
                        tone="emerald"
                        icon={<Target size={14} />}
                        label={showAllLevels
                          ? (formData.lang === 'DE' ? 'Alle Spiele' : 'All games')
                          : (formData.lang === 'DE' ? 'Nur im Fokus' : 'In focus only')}
                        title={formData.lang === 'DE'
                          ? 'Nur Spiele im Fokus der Coachees, aus ihrem Niveau (Standard). Bei „Beförderung?"/„Beförderung" nur Spiele, die sich dem Niveau eindeutig zuordnen lassen, also kein Cup. Antippen, um alle Spiele zu zeigen.'
                          : "Only games in the coachees' focus, from their level (default). For \"Promotion?\"/\"Promoted\" only games the level can be read off, so no cup. Tap to show all games."}
                      />
                    )}
                  </div>
                  )}

                {/* Games list view */}
                {gameViewMode === 'list' && (<>
                  {/* Played games, behind one button at the top. Shown while
                      there is something to reveal, and while it is revealed —
                      it has to be reachable to be closed again. */}
                  {gamesInputsReady && (pastHidden > 0 || showPastGames) && (
                    <button
                      onClick={() => { setShowPastGames((v) => !v); setListPage(0); }}
                      className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 transition-colors hover:text-stone-800"
                    >
                      <ChevronDown size={13} className={cn('transition-transform', showPastGames && 'rotate-180')} />
                      {showPastGames
                        ? (formData.lang === 'DE' ? 'Vergangene Spiele ausblenden' : 'Hide past games')
                        : (formData.lang === 'DE' ? `Vergangene Spiele anzeigen (${pastHidden})` : `Show past games (${pastHidden})`)}
                    </button>
                  )}
                  {gamesInputsReady && !gameFilterRcAssigned && (() => {
                    const takenCount = eligibleGames.filter((g) => {
                      if (!g.assignedRc) return false;
                      return inSeasonOrManual(g);
                    }).length;
                    return takenCount > 0 ? (
                      <p className="mb-2 text-[11px] text-stone-400">
                        {formData.lang === 'DE'
                          ? `${takenCount} übernommene Spiele ausgeblendet. Der Filter «RC zugewiesen» zeigt sie.`
                          : `${takenCount} taken game(s) hidden. The "RC assigned" filter shows them.`}
                      </p>
                    ) : null;
                  })()}
                  <div className="border border-stone-200 rounded">
                    {(!gamesInputsReady || (eligibleGames.length === 0 && loadingGames)) ? (
                      <ListLoading label={t.loading} first={booting} rows={8} />
                    ) : listGames.length === 0 ? (
                      <div className="flex flex-col items-center justify-center gap-3 py-14 px-4 text-center"><div className="flex h-14 w-14 items-center justify-center rounded-full bg-stone-100 text-stone-400"><CalendarDays size={26} strokeWidth={1.75} /></div><p className="text-sm font-medium text-stone-500">{t.noGames}</p></div>
                    ) : (
                      <>
                        <div className="sticky top-0 z-10 grid grid-cols-[1fr_auto] items-center gap-2 bg-stone-50 px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-stone-500 border-b border-stone-200">
                          <span>{formData.lang === 'DE' ? 'Spiel' : 'Game'}</span>
                          <span>{formData.lang === 'DE' ? 'Status' : 'Status'}</span>
                        </div>
                        <div className="divide-y divide-stone-200 px-1.5">
                        {listGames.slice(gamesPage * LIST_PAGE_SIZE, (gamesPage + 1) * LIST_PAGE_SIZE).map((game) => {
                          const isExpanded = expandedGameId === game.id;
                          return (
                            <div key={game.id}>
                              {gameCard(game, {
                                onOpen: () => setExpandedGameId(isExpanded ? null : game.id),
                                className: cn('px-1.5', isExpanded && 'bg-red-50'),
                                status: <ChevronDown size={14} className={cn("text-stone-400 transition-transform", isExpanded && "rotate-180")} />,
                              })}
                              {/* Expanded row */}
                              {isExpanded && (
                                <div className="px-3 pb-3 pt-1 bg-red-50 border-t border-red-100 space-y-2">
                                  {/* RC selector + actions */}
                                  <div className="flex flex-wrap items-center gap-3">
                                    <label className="text-xs font-medium text-stone-500">RC:</label>
                                    {/* Assigning a game to someone else is an admin act and lives in
                                        the admin console now. Here a coach takes or releases their own
                                        game and nothing else — which is all the server ever allowed
                                        without an admin session anyway. */}
                                    {game.assignedRc && isMyGame(game, rcAuth, rcKnownIds) ? (
                                      <button
                                        onClick={(e) => { e.stopPropagation(); void giveBackGame(game.id, `${game.homeTeam} vs ${game.awayTeam}`, formData.lang === 'DE'); }}
                                        className="h-9 px-3 text-sm font-medium rounded-md border border-stone-300 bg-white text-stone-600 hover:bg-stone-50 transition-colors"
                                      >
                                        <X size={14} className="inline mr-1 -mt-0.5" />
                                        {formData.lang === 'DE' ? 'Abgeben' : 'Give back'}
                                      </button>
                                    ) : game.assignedRc ? (
                                      takenByButton(game.assignedRc, 'h-9 px-3 text-sm font-medium rounded-md transition-colors')
                                    ) : game.isRcGame ? (
                                      rcGameButton('h-9 px-3 text-sm font-medium rounded-md transition-colors')
                                    ) : bookingBlocking(game) ? (
                                      bookedButton(game, bookingBlocking(game)!, 'h-9 px-3 text-sm font-medium rounded-md transition-colors')
                                    ) : (
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          if (!rcAuth.rcName) return;
                                          requestRcAssignment(game, rcAuth.rcName);
                                        }}
                                        className="h-9 px-3 text-sm font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 transition-colors"
                                      >
                                        {formData.lang === 'DE' ? 'Spiel übernehmen' : 'Take game'}
                                      </button>
                                    )}
                                    {/* Flagging a game "we want this observed" is an admin act;
                                        it moved to the console's Games tab. The endpoint behind it
                                        was always /api/admin/games/:id/star. */}
                                    {(() => {
                                      // You observe the games you hold. There used to be an admin
                                      // exception here; admin work moved to the console, and this app
                                      // is now the same app whoever is looking at it.
                                      const canObserve = !!game.assignedRc && isMyGame(game, rcAuth, rcKnownIds);
                                      return (
                                    <button
                                      onClick={() => handleSelectGame(game)}
                                      disabled={!canObserve}
                                      className={cn("h-9 px-3 text-sm font-medium rounded-md transition-colors", canObserve ? "bg-slate-900 text-white hover:bg-slate-800 cursor-pointer" : "bg-stone-200 text-stone-400 cursor-not-allowed")}
                                    >
                                      <PenLine size={14} className="inline mr-1.5 -mt-0.5" />
                                      {formData.lang === 'DE' ? 'Beobachtung starten' : 'Start observation'}
                                    </button>
                                      );
                                    })()}
                                    <button
                                      onClick={(e) => { e.stopPropagation(); downloadIcal(icalOfGame(game)); }}
                                      className="h-9 w-9 flex items-center justify-center border border-stone-300 rounded-md bg-white shadow-sm hover:border-stone-400 hover:bg-stone-50 transition-colors cursor-pointer"
                                      title={formData.lang === 'DE' ? 'Kalender-Export' : 'Export to calendar'}
                                    >
                                      <CalendarDays size={16} className="text-stone-500" />
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                        </div>
                      </>
                    )}
                    {gamesInputsReady && listGames.length > LIST_PAGE_SIZE && (
                      <div className="flex items-center justify-between px-3 py-2 text-xs text-stone-500 border-t border-stone-200">
                        <span>{listGames.length} {formData.lang === 'DE' ? 'Spiele' : 'games'}</span>
                        <div className="flex items-center gap-2">
                          <button disabled={gamesPage === 0} onClick={() => setListPage(gamesPage - 1)} className="px-2 py-1 border rounded disabled:opacity-30 hover:bg-stone-50">&laquo;</button>
                          <span>{gamesPage + 1} / {Math.ceil(listGames.length / LIST_PAGE_SIZE)}</span>
                          <button disabled={(gamesPage + 1) * LIST_PAGE_SIZE >= listGames.length} onClick={() => setListPage(gamesPage + 1)} className="px-2 py-1 border rounded disabled:opacity-30 hover:bg-stone-50">&raquo;</button>
                        </div>
                      </div>
                    )}
                  </div>
                </>)}

                {/* Games calendar view */}
                {gameViewMode === 'calendar' && (() => {
                  // The same first-load gate as the list: an empty month grid
                  // whose dots fill in and then move again reads as data.
                  if (!gamesInputsReady || (eligibleGames.length === 0 && loadingGames)) {
                    return <ListLoading label={t.loading} first={booting} rows={6} framed />;
                  }
                  const year = calendarMonth.getFullYear();
                  const month = calendarMonth.getMonth();
                  const firstDay = new Date(year, month, 1);
                  const startWeekday = (firstDay.getDay() + 6) % 7; // Monday = 0
                  const daysInMonth = new Date(year, month + 1, 0).getDate();
                  // "Today" and every cell are Zürich days: a 20:45 fixture is on
                  // its Swiss date even for a reader whose own midnight has passed.
                  const todayStr = todayKey();

                  // Build map of date string -> games
                  const gamesByDate = new Map<string, EligibleGame[]>();
                  for (const game of filteredGames) {
                    const gp = zonedParts(game.date);
                    if (!gp.valid) continue;
                    if (gp.year !== year || gp.month - 1 !== month) continue;
                    const key = dayKey(game.date);
                    const arr = gamesByDate.get(key) || [];
                    arr.push(game);
                    gamesByDate.set(key, arr);
                  }

                  const weekdays = formData.lang === 'DE'
                    ? ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
                    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
                  const monthNames = formData.lang === 'DE'
                    ? ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']
                    : ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

                  const cells: React.ReactNode[] = [];
                  // Empty cells before first day
                  for (let i = 0; i < startWeekday; i++) {
                    cells.push(<div key={`empty-${i}`} className="min-h-[3.5rem] sm:h-20" />);
                  }
                  for (let day = 1; day <= daysInMonth; day++) {
                    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    const dayGames = gamesByDate.get(dateStr) || [];
                    const isToday = dateStr === todayStr;
                    const hasGames = dayGames.length > 0;


                    cells.push(
                      <div
                        key={day}
                        onClick={() => {
                          if (hasGames) {
                            const ds = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                            setGameFilterDateFrom(ds);
                            setGameFilterDateTo(ds);
                            setGameViewMode('list');
                            setListPage(0);
                          }
                        }}
                        className={cn(
                          "min-h-[3.5rem] sm:h-20 p-0.5 sm:p-1 border border-stone-100 rounded text-xs transition-colors overflow-hidden",
                          hasGames ? "cursor-pointer hover:bg-red-50" : "",
                          isToday && "ring-2 ring-red-400"
                        )}
                      >
                        <div className={cn("font-medium text-[11px] sm:text-xs", isToday ? "text-red-600" : "text-stone-700")}>{day}</div>
                        {hasGames && (
                          <div className="mt-0.5 sm:mt-1 flex flex-wrap gap-0.5">
                            {dayGames.slice(0, 3).map((g, i) => {
                              // A dot is all the grid has room for, so the
                              // marks go into its title in words and the
                              // Börse level into a ring — the one mark that
                              // can cost an evening. Clicking the day opens
                              // the list, where the chips are.
                              const de = formData.lang === 'DE';
                              const marks = [
                                g.isRcGame ? (de ? 'RC-Spiel' : 'RC game') : '',
                                g.isLdGame ? (de ? 'LD Spiel' : 'LD game') : '',
                                g.isManual ? (de ? 'Testspiel' : 'Test game') : '',
                                g.starred ? (de ? 'Gewünscht' : 'Priority') : '',
                                g.boerse?.level && g.boerse.level !== 'none' ? (de ? 'In Börse' : 'In Börse') : '',
                              ].filter(Boolean);
                              return (
                                <span
                                  key={i}
                                  className={cn(
                                    "w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full",
                                    g.assignedRc ? "bg-green-500" : "bg-stone-300",
                                    g.boerse?.level === 'red' && 'ring-2 ring-red-400',
                                    g.boerse?.level === 'amber' && 'ring-2 ring-amber-400',
                                    g.boerse?.level === 'blue' && 'ring-2 ring-sky-400',
                                  )}
                                  title={`${g.homeTeam} vs ${g.awayTeam}${g.assignedRc ? ` (RC: ${g.assignedRc})` : ''}${marks.length ? ` · ${marks.join(' · ')}` : ''}`}
                                />
                              );
                            })}
                            {dayGames.length > 3 && (
                              <span className="text-[9px] sm:text-[10px] text-stone-400 leading-none">+{dayGames.length - 3}</span>
                            )}
                          </div>
                        )}
                        {hasGames && (
                          <div className="mt-0.5 text-[9px] sm:text-[10px] text-stone-400 leading-tight truncate">{dayGames.length} {dayGames.length === 1 ? (formData.lang === 'DE' ? 'Spiel' : 'game') : (formData.lang === 'DE' ? 'Spiele' : 'games')}</div>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div className="border border-stone-200 rounded">
                      {/* Month navigation */}
                      <div className="flex items-center justify-between px-3 py-2 border-b border-stone-200 bg-stone-50">
                        <button
                          onClick={() => setCalendarMonth(new Date(year, month - 1, 1))}
                          className="p-1 rounded hover:bg-stone-200 transition-colors"
                          aria-label={formData.lang === 'DE' ? 'Vorheriger Monat' : 'Previous month'}
                        >
                          <ChevronLeft size={18} className="text-stone-600" />
                        </button>
                        <span className="text-sm font-semibold text-stone-800">
                          {monthNames[month]} {year}
                        </span>
                        <button
                          onClick={() => setCalendarMonth(new Date(year, month + 1, 1))}
                          className="p-1 rounded hover:bg-stone-200 transition-colors"
                          aria-label={formData.lang === 'DE' ? 'Nächster Monat' : 'Next month'}
                        >
                          <ChevronRight size={18} className="text-stone-600" />
                        </button>
                      </div>
                      {/* Weekday headers */}
                      <div className="grid grid-cols-7 text-center text-xs font-medium text-stone-500 border-b border-stone-100 py-1.5">
                        {weekdays.map((wd) => <div key={wd}>{wd}</div>)}
                      </div>
                      {/* Day grid */}
                      <div className="grid grid-cols-7 gap-0 p-1">
                        {cells}
                      </div>
                    </div>
                  );
                })()}
              </>
            )}

            {backendNotice && (
              <p className="text-sm mt-3 text-red-700">{backendNotice}</p>
            )}
          </div>

          {/* Everything a coach might have to look up, on the page they land on.
              The entries live in lib/usefulDocs.ts; here they are only laid out.
              Cards rather than the old column of links: past a dozen entries the
              title alone stopped saying which one answers the question someone
              actually has in the gym, so each carries a line about what is
              inside. On a laptop that is three columns of cards; on a phone
              the same entries are one compact row each, notes and all left to
              the wider screen. */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl shadow-card border border-stone-200/70 mt-4 no-print">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-stone-400">{formData.lang === 'DE' ? 'Nützliche Infos & Dokumente' : 'Useful info & documents'}</h3>
              {/* Offline is the point of the reader in a gym with no signal, so
                  the card says whether it is ready — and asks before spending
                  12 MB of somebody's data plan on the two rulebooks. */}
              {docsOffline.total > 0 && (
                storingDocs > 0 ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-stone-500 whitespace-nowrap"><Loader2 size={12} className="animate-spin" /> {Math.round(storingDocs * 100)}%</span>
                ) : docsOffline.stored === docsOffline.total ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-stone-400 whitespace-nowrap"><CloudOff size={12} /> {formData.lang === 'DE' ? 'Offline verfügbar' : 'Available offline'}</span>
                ) : (
                  <button type="button" onClick={() => void saveDocsOffline()} className="inline-flex items-center gap-1.5 text-[11px] text-red-700 hover:text-red-800 hover:underline whitespace-nowrap">
                    <Download size={12} />
                    {formData.lang === 'DE' ? 'Alle offline speichern' : 'Save all offline'}
                    {docsOffline.missingBytes > 0 && ` (${Math.round(docsOffline.missingBytes / 1e6)} MB)`}
                  </button>
                )
              )}
            </div>
            {/* Search: through the title, the note (hidden on a phone, still
                searched) and the badge, in the language on screen and the
                other one — a coach may remember the rulebook's German name
                while the app is in English. */}
            <div className="relative mb-2">
              <input
                type="search"
                value={docsQuery}
                onChange={(e) => setDocsQuery(e.target.value)}
                placeholder={formData.lang === 'DE' ? 'Dokumente durchsuchen…' : 'Search documents…'}
                aria-label={formData.lang === 'DE' ? 'Dokumente durchsuchen' : 'Search documents'}
                className="h-10 w-full px-3 text-sm border border-stone-300 rounded-lg bg-white outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              />
            </div>
            {(() => {
              const q = docsQuery.trim().toLocaleLowerCase('de');
              const matches = (doc: UsefulDoc) => !q || [doc.DE.title, doc.DE.note, doc.EN.title, doc.EN.note, doc.badge]
                .some((f) => (f || '').toLocaleLowerCase('de').includes(q));
              const groups = (Object.keys(USEFUL_DOC_GROUPS) as (keyof typeof USEFUL_DOC_GROUPS)[])
                .map((group) => ({ group, docs: USEFUL_DOCS.filter((doc) => doc.group === group && matches(doc)) }))
                .filter((g) => g.docs.length > 0);
              const inText = q.length >= DOC_TEXT_MIN_QUERY ? (
                <DocTextResults
                  key="in-text"
                  lang={formData.lang}
                  search={docsText}
                  onOpen={(doc, page) => { setReaderJump({ query: docsQuery.trim(), page }); setReaderDoc(doc); }}
                  onSaveAll={docsOffline.stored < docsOffline.total && storingDocs === 0 ? () => void saveDocsOffline() : undefined}
                />
              ) : null;
              if (groups.length === 0 && !inText) {
                return <p className="py-3 text-sm text-stone-400">{formData.lang === 'DE' ? 'Nichts gefunden.' : 'Nothing found.'}</p>;
              }
              return [...groups.map(({ group, docs }) => {
                // A search opens every section with a hit; the sections' own
                // open state comes back when the box is cleared.
                const open = !!q || docsOpen.includes(group);
                return (
              <div key={group} className="border-t border-stone-100 first:border-t-0">
                <button
                  type="button"
                  onClick={() => { if (!q) setDocsOpen((o) => (o.includes(group) ? o.filter((g) => g !== group) : [...o, group])); }}
                  aria-expanded={open}
                  className="w-full min-h-11 flex items-center gap-2 py-2 text-left"
                >
                  <ChevronRight size={15} className={cn('shrink-0 text-stone-400 transition-transform', open && 'rotate-90')} />
                  <span className="flex-1 text-sm font-semibold text-stone-700">{USEFUL_DOC_GROUPS[group][formData.lang]}</span>
                  <span className="text-[11px] font-semibold text-stone-400">{docs.length}</span>
                </button>
                {open && (
                <div className="grid gap-2 pb-3 sm:grid-cols-2 lg:grid-cols-3">
                  {docs.map((doc) => {
                    const text = doc[formData.lang];
                    const busy = doc.kind === 'form' && downloadingEmptyForm;
                    const Icon = doc.kind === 'video' ? Video : doc.kind === 'web' ? ExternalLink : doc.kind === 'mail' ? Mail : Download;
                    const cls = 'group flex items-center sm:items-start gap-2.5 sm:gap-3 text-left p-2.5 sm:p-3 rounded-xl border border-stone-200 hover:border-red-300 hover:bg-red-50/40 transition-colors';
                    // A contact's badge is its address, which small caps would
                    // turn into RSK@SVRZ.CH — kept as written, so it can be
                    // read out to a coachee.
                    const badgeCls = `text-[10px] font-semibold text-stone-400 ${doc.kind === 'mail' ? 'normal-case tracking-normal' : 'uppercase tracking-wide'}`;
                    const body = (
                      <>
                        <span className="shrink-0 grid place-items-center h-7 w-7 sm:h-8 sm:w-8 rounded-lg bg-red-50 text-red-700 group-hover:bg-red-100 transition-colors">
                          {busy ? <Loader2 size={15} className="animate-spin" /> : <Icon size={15} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13px] sm:text-sm font-medium text-stone-800 group-hover:text-red-800">{busy ? t.loading : text.title}</span>
                          {/* On a phone an entry is one tappable line: twelve
                              cards with a note each turned the bottom of Home
                              into a wall of text. The note earns its place from
                              sm up, where the grid has room for it beside the
                              next card rather than below it. */}
                          <span className="hidden sm:block text-xs text-stone-500 mt-0.5">{text.note}</span>
                          <span className={`${doc.kind === 'mail' ? 'block mt-0.5 sm:mt-1' : 'hidden sm:block mt-1'} ${badgeCls}`}>{doc.badge}</span>
                        </span>
                        {/* The badge follows the title to the end of the row
                            instead — it is what says that the rulebook is a
                            7 MB download, which matters most on gym wifi. An
                            address is too long for that and goes under the
                            title, above. */}
                        {doc.kind !== 'mail' && <span className={`sm:hidden shrink-0 ${badgeCls}`}>{doc.badge}</span>}
                      </>
                    );
                    // Anything we can fetch ourselves is read in the app —
                    // searchable, and kept for the next time. A document with
                    // no readable source (the demo has no API to proxy the
                    // rulebooks) falls back to the link it always was.
                    if (doc.kind === 'pdf' && docSourceUrl(doc)) {
                      return (
                        <button key={doc.id} type="button" onClick={() => { setReaderJump(null); setReaderDoc(doc); }} className={cls}>
                          {body}
                        </button>
                      );
                    }
                    // The blank form is built in the browser from the sections
                    // the coach picks, so it is the one entry here that is a
                    // button rather than a URL.
                    if (doc.kind === 'form') {
                      return (
                        <button key={doc.id} type="button" onClick={() => setShowEmptyFormModal(true)} disabled={downloadingEmptyForm} className={`${cls} disabled:opacity-60`}>
                          {body}
                        </button>
                      );
                    }
                    const href = /^(https?|mailto):/i.test(doc.href)
                      ? doc.href
                      : `${import.meta.env.BASE_URL}${doc.href.replace('{lang}', formData.lang === 'DE' ? 'de' : 'en')}`;
                    // A mailto: opens the mail app; given a new tab as well it
                    // leaves a blank one behind in some browsers.
                    const newTab = doc.kind === 'mail' ? {} : { target: '_blank', rel: 'noopener noreferrer' };
                    return (
                      <a key={doc.id} href={href} {...newTab} className={cls}>
                        {body}
                      </a>
                    );
                  })}
                </div>
                )}
              </div>
                );
              }), inText];
            })()}
          </div>
        </div>
      )}

      {feedbackSubView === 'coacheeGames' && (
        <div className="bg-white p-3 sm:p-6 shadow-xl border border-stone-200 no-print">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-stone-800">
              {/* A /games/<SV-Nr.> link lands here before openDeepLink has
                  found the coachee: a placeholder, not a "-" heading over
                  "no games". */}
              {landingSettled ? (selectedCoacheeName || '-') : <Skeleton className="inline-block h-5 w-40 align-middle" />}
              {landingSettled && (() => {
                const vc = coachees.find((c) => c.id === selectedCoacheeId);
                if (!vc && !selectedCoacheeLevel) return null;
                // The group beside the Niveau, the way the games list and Home
                // carry it: this heading is the one thing on screen that says
                // whose games these are.
                const vcGroup = vc ? groupLabel(vc.groups, formData.lang) : '';
                return (
                  <span className="ml-2 text-xs font-normal text-stone-500">
                    (Level: {vc ? <LevelText level={vc.referee_level} stage={vc.stage} /> : selectedCoacheeLevel}
                    {vcGroup ? <> · {vcGroup}</> : null})
                  </span>
                );
              })()}
            </h2>
            <button
              onClick={() => setFeedbackSubView('coachees')}
              className="text-xs px-2 py-1 border rounded border-stone-300 hover:bg-stone-50"
            >
              {t.lists}
            </button>
          </div>
          <div className="border border-stone-200 rounded">
            {(!landingSettled || loadingCoacheeGames) ? (
              <ListLoading label={t.loading} first={booting} rows={5} />
            ) : coacheeGames.length === 0 ? (
              <p className="text-sm text-stone-500 p-4">{t.noCoacheeGames}</p>
            ) : (() => {
              const now = new Date();
              const viewCoachee = coachees.find((c) => c.id === selectedCoacheeId);
              const lvlKey = levelKey(viewCoachee?.referee_level, viewCoachee?.stage);
              const target = viewCoachee ? coacheeTargets[viewCoachee.id] : undefined;
              // The endpoint answers with every game this person was ever put
              // on. Unscoped, last season's fixtures came back as "past games"
              // and — being outside the focus — were counted into "n games
              // outside the focus hidden", which read 14 for a referee with 12
              // games this season.
              const seasonGames = coacheeGames.filter((g) => inSeasonOrManual(g));
              const srRoles = (g: CoacheeGame): TargetRole[] => {
                const roles: TargetRole[] = [];
                if (g.assignedRoles.includes('1. SR')) roles.push('1SR');
                if (g.assignedRoles.includes('2. SR')) roles.push('2SR');
                return roles;
              };
              const visibleGames = seasonGames.filter((g) => inCoacheeFocus(viewCoachee, g.league || '', srRoles(g), anyRoleFor(g)));
              const hiddenByTarget = seasonGames.length - visibleGames.length;
              const askedRole = viewCoachee ? askedVisitRole(viewCoachee) : '';
              // The endpoint sorts newest-first, which is what the past list
              // wants and the exact opposite of what this one does: it put the
              // game furthest away at the top and the next one to referee at
              // the bottom. Soonest first here, most recent first below.
              const upcomingGames = visibleGames
                .filter((game) => new Date(game.date) >= now)
                .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
              const allPastGames = visibleGames.filter((game) => new Date(game.date) < now);
              const feedbackByGameId = new Set(coacheeFeedbacks.map((f) => f.game).filter(Boolean));
              const pastGames = showAllPastGames ? allPastGames : allPastGames.filter((game) => feedbackByGameId.has(game.id));
              // Infoschreiben 4.1: "Neu-SR sind in einem der ersten drei Spielen
              // zu besuchen." The only deadline in the whole document, and the
              // app had no idea it existed — a coach had to count the referee's
              // fixtures by hand to find out whether they were still in time.
              //
              // Counted over the season's games unfiltered, not `visibleGames`:
              // the referee's third game is their third game whether or not it
              // falls inside the coach's focus, and counting only the focused
              // ones would report a window that is still open after it shut.
              const newSrWindow = (() => {
                if (!isNewSrGroup(viewCoachee?.groups, seasonStartYear)) return null;
                const firstThree = [...seasonGames]
                  .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                  .slice(0, 3);
                if (firstThree.length === 0) return null;
                const played = firstThree.filter((g) => new Date(g.date) < now).length;
                // Any observation on any of the three closes it — which one it
                // was does not matter to the rule.
                const visited = firstThree.some((g) => feedbackByGameId.has(g.id));
                return { firstThree, played, visited, done: visited || played >= firstThree.length };
              })();
              return (
                <div>
                  {newSrWindow && (
                    <div className={cn(
                      'flex items-start gap-2 px-4 py-2 border-b text-xs',
                      newSrWindow.visited ? 'bg-green-50 border-green-200 text-green-800'
                        : newSrWindow.done ? 'bg-amber-50 border-amber-200 text-amber-900'
                        : 'bg-sky-50 border-sky-200 text-sky-900',
                    )}>
                      <Clock size={13} className="mt-0.5 shrink-0" />
                      <span>
                        {newSrWindow.visited
                          ? (formData.lang === 'DE'
                            ? 'Neu-SR: Der Besuch in einem der ersten drei Spiele ist erfolgt.'
                            : 'New referee: the visit within the first three games has happened.')
                          : newSrWindow.done
                            ? (formData.lang === 'DE'
                              ? 'Neu-SR: Die ersten drei Spiele sind gespielt, ohne Besuch. Ein Besuch ist weiterhin sinnvoll.'
                              : 'New referee: the first three games have been played without a visit. A visit is still worthwhile.')
                            : (formData.lang === 'DE'
                              ? `Neu-SR: Besuch in einem der ersten drei Spiele (4.1), ${newSrWindow.played} von ${newSrWindow.firstThree.length} gespielt.`
                              : `New referee: visit within the first three games (4.1), ${newSrWindow.played} of ${newSrWindow.firstThree.length} played.`)}
                      </span>
                    </div>
                  )}
                  {(hiddenByTarget > 0 || (showAllLevels && (isTargetActive(target, lvlKey, niveauTable) || !!askedRole))) && (
                    <div className="flex items-center justify-between gap-2 px-4 py-2 bg-emerald-50 border-b border-emerald-200 text-xs text-emerald-800">
                      <span>
                        {showAllLevels
                          ? (formData.lang === 'DE' ? 'Alle Spiele werden angezeigt (Fokus-Filter aus).' : 'Showing all games (focus filter off).')
                          : (formData.lang === 'DE'
                            ? `${hiddenByTarget} Spiel(e) ausserhalb des Fokus ausgeblendet.${askedRole ? ` Weiterer Besuch als ${askedRole} gewünscht.` : ''}`
                            : `${hiddenByTarget} game(s) outside the focus hidden.${askedRole ? ` Further visit wanted as ${askedRole}.` : ''}`)}
                      </span>
                      <button
                        onClick={toggleFocusRule}
                        className="shrink-0 normal-case font-medium px-2 py-0.5 border rounded border-emerald-300 hover:bg-emerald-100"
                      >
                        {showAllLevels
                          ? (formData.lang === 'DE' ? 'Nur Fokus zeigen' : 'Show focus only')
                          : (formData.lang === 'DE' ? 'Alle anzeigen' : 'Show all')}
                      </button>
                    </div>
                  )}
                  {/* Upcoming games */}
                  <div className="px-4 py-2 bg-stone-100 text-xs font-bold uppercase text-stone-500 border-b border-stone-200">
                    {formData.lang === 'DE' ? 'Bevorstehende Spiele' : 'Upcoming Games'} ({upcomingGames.length})
                  </div>
                  {upcomingGames.length === 0 ? (
                    <p className="text-sm text-stone-500 p-4">{formData.lang === 'DE' ? 'Keine bevorstehenden Spiele.' : 'No upcoming games.'}</p>
                  ) : (
                    <GameList className="px-1.5">
                      {upcomingGames.map((game) => {
                        // Taking a game acts on the open list's copy of it: this
                        // list also carries games where the coachee is only a
                        // line judge, and those can never be observed. Reading
                        // the holder from there too keeps the buttons right the
                        // moment the game changes hands, without a reload.
                        const eg = eligibleGames.find((e) => e.id === game.id);
                        const holderGame = eg ?? game;
                        const holder = holderGame.assignedRc || '';
                        const mine = !!holder && isMyGame(holderGame, rcAuth, rcKnownIds);
                        const de = formData.lang === 'DE';
                        return (
                          <React.Fragment key={game.id}>
                            {/* The holder is read off the open games list, not
                                off this row's own copy, so the dot turns green
                                the moment the game changes hands.

                                The buttons ride in `action`, which draws them
                                beside the row on a laptop and under it on a
                                phone — and always as a SIBLING of the clickable
                                region, never inside it: a button within a
                                button is invalid markup. This list was
                                read-only until they were added; the game had to
                                be found again in the open games list before it
                                could be taken. */}
                            {/* The open list's copy fills in whatever this
                                row lacks: an API a version behind the client
                                answers this route without the marks or the
                                Börse verdict, and the open list carries both
                                for the same game. */}
                            {gameCard({ ...game, ...(eg ?? {}), assignedRc: holder, assignedRcId: holderGame.assignedRcId }, {
                              roles: game.assignedRoles,
                              onOpen: () => handleSelectGame(game),
                              className: 'px-2.5',
                              // With the rule switched off the list mixes both
                              // kinds; the chip tells them apart. With it on,
                              // everything shown is in focus and a chip on
                              // every row would say nothing.
                              focus: showAllLevels && inNiveauFocus(viewCoachee, game.league || '', srRoles(game), anyRoleFor(game)),
                              action: eg ? (
                                <div className="flex flex-wrap items-center gap-2">
                                  {!holder ? (
                                    eg.isRcGame ? rcGameButton('h-8 px-3 text-xs font-medium rounded-md transition-colors') : bookingBlocking(eg) ? bookedButton(eg, bookingBlocking(eg)!, 'h-8 px-3 text-xs font-medium rounded-md transition-colors') : (
                                    <button
                                      onClick={() => { if (rcAuth.rcName) requestRcAssignment(eg, rcAuth.rcName); }}
                                      className="h-8 px-3 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 transition-colors"
                                    >
                                      {de ? 'Spiel übernehmen' : 'Take game'}
                                    </button>
                                    )
                                  ) : mine ? (
                                    <>
                                      <button
                                        onClick={() => handleSelectGame(eg, { id: selectedCoacheeId })}
                                        className="inline-flex h-8 items-center gap-1.5 px-3 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 transition-colors"
                                      >
                                        <PenLine size={13} />
                                        {de ? 'Beobachtung starten' : 'Start observation'}
                                      </button>
                                      <button
                                        onClick={() => void giveBackGame(eg.id, `${game.homeTeam} vs ${game.awayTeam}`, de)}
                                        className="inline-flex h-8 items-center gap-1.5 px-3 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-600 hover:bg-stone-50 transition-colors"
                                      >
                                        <X size={13} />
                                        {de ? 'Abgeben' : 'Give back'}
                                      </button>
                                    </>
                                  ) : (
                                    // Was `null`: a game another coach holds got
                                    // no control and no explanation at all, so the
                                    // row simply looked like it had nothing to do.
                                    takenByButton(holder, 'h-8 px-3 text-xs font-medium rounded-md transition-colors')
                                  )}
                                </div>
                              ) : undefined,
                            })}
                          </React.Fragment>
                        );
                      })}
                    </GameList>
                  )}
                  {/* Past games — always available (behind a toggle), regardless of feedback */}
                  {allPastGames.length > 0 && (
                    <>
                      <div className="px-4 py-2 bg-stone-100 text-xs font-bold uppercase text-stone-500 border-b border-t border-stone-200 flex items-center justify-between">
                        <span>{formData.lang === 'DE' ? 'Vergangene Spiele' : 'Past Games'} ({allPastGames.length})</span>
                        <button
                          onClick={() => setShowAllPastGames((v) => !v)}
                          className="text-[10px] normal-case font-normal px-2 py-0.5 border rounded border-stone-300 hover:bg-stone-200"
                        >
                          {coacheeFeedbacks.length > 0
                            ? (showAllPastGames ? (formData.lang === 'DE' ? 'Nur beobachtete' : 'Observed only') : (formData.lang === 'DE' ? 'Alle Spiele' : 'Show all games'))
                            : (showAllPastGames ? (formData.lang === 'DE' ? 'Ausblenden' : 'Hide') : (formData.lang === 'DE' ? 'Anzeigen' : 'Show'))}
                        </button>
                      </div>
                      {pastGames.length === 0 ? (
                        <p className="text-sm text-stone-500 p-4">
                          {formData.lang === 'DE'
                            ? `${allPastGames.length} vergangene Spiele. «${coacheeFeedbacks.length > 0 ? 'Alle Spiele' : 'Anzeigen'}» antippen, um sie zu sehen.`
                            : `${allPastGames.length} past game(s). Tap "${coacheeFeedbacks.length > 0 ? 'Show all games' : 'Show'}" to view them.`}
                        </p>
                      ) : (
                        <GameList className="px-1.5">
                          {pastGames.map((game) => {
                            const hasFeedback = feedbackByGameId.has(game.id);
                            // The open list's copy fills in the marks here
                            // too — same reason as on the upcoming rows.
                            const eg = eligibleGames.find((e) => e.id === game.id);
                            return gameCard({ ...game, ...(eg ?? {}) }, {
                              key: game.id,
                              roles: game.assignedRoles,
                              tone: hasFeedback ? 'emerald' : 'stone',
                              onOpen: () => handleSelectGame(game),
                              className: 'px-2.5',
                              status: (
                                <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", hasFeedback ? "bg-emerald-100 text-emerald-700" : "bg-stone-100 text-stone-500")}>
                                  {hasFeedback ? (formData.lang === 'DE' ? 'Feedback' : 'Feedback') : (formData.lang === 'DE' ? 'Kein Feedback' : 'No feedback')}
                                </span>
                              ),
                            });
                          })}
                        </GameList>
                      )}
                    </>
                  )}
                </div>
              );
            })()}
          </div>
          {backendNotice && (
            <p className="text-sm mt-3 text-red-700">{backendNotice}</p>
          )}
        </div>
      )}

      {feedbackSubView === 'calendar' && (
        <div className="bg-white p-3 sm:p-6 shadow-xl border border-stone-200 no-print">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-stone-800">{t.calendar}</h2>
            <div className="flex gap-2">
              <button
                onClick={() => setFeedbackSubView('coachees')}
                className="text-xs px-2 py-1 border rounded border-stone-300 hover:bg-stone-50"
              >
                {t.lists}
              </button>
              <button
                onClick={() => void refreshCalendarGames()}
                className="text-xs px-2 py-1 border rounded border-stone-300 hover:bg-stone-50"
              >
                {loadingCalendar ? t.loading : t.loadGames}
              </button>
            </div>
          </div>
          <div className="space-y-4 max-h-[70vh] overflow-auto">
            {sortedCalendarDays.length === 0 && (booting || loadingCalendar) ? (
              <ListLoading label={t.loading} first={booting} rows={5} framed />
            ) : sortedCalendarDays.length === 0 ? (
              <p className="text-sm text-stone-500">{t.noGames}</p>
            ) : (
              sortedCalendarDays.map((day) => (
                <div key={day} className="border border-stone-200 rounded">
                  <div className="px-3 py-2 border-b bg-stone-50 text-sm font-semibold text-stone-700">{day}</div>
                  {/* The same row as every other list, marks and all: this was
                      the one list where a coach could not see who holds a
                      game, that it is an RC-Spiel or a Testspiel, or that a
                      slot is in the Börse. The status dot — outstanding /
                      completed — is what this list adds, so it keeps its
                      place beside the holder's. */}
                  <GameList className="px-1.5">
                    {groupedCalendarGames[day].map((game) => {
                      const crew = ([['1. SR', game.firstReferee], ['2. SR', game.secondReferee]] as const)
                        .filter(([, name]) => name);
                      return (
                        <GameRow
                          key={game.id}
                          lang={formData.lang}
                          tone={game.status === 'outstanding' ? 'amber' : game.status === 'completed' ? 'emerald' : 'stone'}
                          date={game.date}
                          league={game.league}
                          matchNo={game.matchNo || undefined}
                          home={game.homeTeam}
                          away={game.awayTeam}
                          location={game.location ? shortenLocation(game.location) : undefined}
                          mapsUrl={game.maps_url}
                          className={boerseRowClass(game.boerse) || undefined}
                          status={<>
                            <span
                              className={cn('h-2.5 w-2.5 rounded-full', game.assignedRc ? 'bg-green-500' : 'bg-stone-300')}
                              title={game.assignedRc || 'No RC'}
                            />
                            <span className={cn('h-3 w-3 rounded-full', statusDotClass(game.status))} title={statusDotTitle(game.status)} />
                          </>}
                          chips={<>
                            <GameFlagChips game={game} lang={formData.lang} />
                            {crew.map(([role, name]) => {
                              const slotCoachee = roster.onSlot(game, role);
                              return (
                                <CrewChip
                                  key={role}
                                  role={role}
                                  name={name ?? ''}
                                  lang={formData.lang}
                                  coachee={!!slotCoachee}
                                  level={coacheeLevelOf(slotCoachee)}
                                  group={coacheeGroupOf(slotCoachee)}
                                  offered={inBoerse(game.boerse, role)}
                                  observed={roleObserved(game, role)}
                                />
                              );
                            })}
                          </>}
                        >
                          <BoerseNote boerse={game.boerse} lang={formData.lang} />
                          {game.assignedRc && (
                            <p className="mt-0.5 text-xs text-stone-500">
                              <span className="font-medium text-stone-400">RC</span>{' '}
                              <span className="font-semibold text-stone-700">{game.assignedRc}</span>
                            </p>
                          )}
                          <MatchResult result={game.game_result} className="mt-1" />
                        </GameRow>
                      );
                    })}
                  </GameList>
                </div>
              ))
            )}
          </div>
          {backendNotice && (
            <p className="text-sm mt-3 text-red-700">{backendNotice}</p>
          )}
        </div>
      )}

      {/* A /form or /feedbacks link paints this branch before the draft boot
          or openDeepLink has said which game and record it is: a spinner,
          not a blank header over editable controls. The draft boot never runs
          for an anonymous owner, and would leave it spinning for good. */}
      {feedbackSubView === 'feedbackForm' && (formLoadPending ? (
        <div className="py-20 flex justify-center no-print"><AppSpinner size={132} label={t.loading} /></div>
      ) : (
      <>
      {/* Where the coach finds out whether their work is safe. Silence here is
          the one thing this feature cannot afford: the whole point is that
          nobody has to wonder. */}
      {!formDisabled && (
        <div className={cn(sheetWidth, 'mx-auto mb-3 no-print space-y-2')}>
          {!draftStoreOk && (
            <div className="flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
              <CloudOff size={14} className="shrink-0 mt-0.5" />
              <span className="flex-1">{t.draftNoStore}</span>
              <button onClick={() => void handleExportDraft()} className="shrink-0 rounded border border-red-300 bg-white px-2 py-0.5 font-semibold text-red-700 hover:bg-red-100">
                {t.draftSaveAsFile}
              </button>
            </div>
          )}
          {draftSaveFailed && draftStoreOk && (
            <div className="flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
              <ShieldAlert size={14} className="shrink-0 mt-0.5" />
              <span className="flex-1">{t.draftSaveFailed}</span>
              <button onClick={() => void handleExportDraft()} className="shrink-0 rounded border border-red-300 bg-white px-2 py-0.5 font-semibold text-red-700 hover:bg-red-100">
                {t.draftSaveAsFile}
              </button>
            </div>
          )}
          {draftClaimedElsewhere && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
              <Copy size={14} className="shrink-0 mt-0.5" />
              <span className="flex-1">{t.draftOtherTab}</span>
            </div>
          )}
          {parkFailed && (
            <p className="text-xs text-amber-700 flex items-start gap-1.5">
              <CloudOff size={12} className="shrink-0 mt-0.5" />{t.parkFailed}
            </p>
          )}
          {draftContext && draftWorth && !draftSaveFailed && (
            <p className="text-xs text-stone-500 flex items-center gap-1.5">
              {draftUnsaved
                ? <><Loader2 size={12} className="animate-spin" />{t.draftSaving}</>
                : <><ClipboardCheck size={12} className="text-green-600" />{t.draftSaved}{draftSavedAt ? ` · ${clockLabel(draftSavedAt)}` : ''}</>}
              {/* Said plainly rather than buried: the observation, signatures
                  included, is on the server as well as this device. */}
              {parkedOk && !parkFailed && (
                <span className="text-stone-400" title={t.parkHint}>· {t.parkedAt}</span>
              )}
            </p>
          )}
          {/* Offline-Ready. A coach walks into a gym trusting that the form
              works there; this is where the app says whether it actually
              will — and, opened up, which piece is missing and what to do. */}
          {!isDemoMode() && (offlineChecking || offlineReport) && (
            <div className="text-xs">
              <button
                type="button"
                data-testid="offline-ready-pill"
                data-state={offlineChecking ? 'checking' : offlineReport?.ok ? 'ok' : 'missing'}
                aria-expanded={offlineDetailsOpen}
                onClick={() => setOfflineDetailsOpen((v) => !v)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-medium',
                  offlineChecking
                    ? 'border-stone-200 bg-stone-50 text-stone-500'
                    : offlineReport?.ok
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-amber-300 bg-amber-50 text-amber-800',
                )}
              >
                {offlineChecking
                  ? <><Loader2 size={12} className="animate-spin" />{t.offlineChecking}</>
                  : offlineReport?.ok
                    ? <><CheckCircle2 size={12} />{t.offlineReady}</>
                    : <><AlertTriangle size={12} />{formData.lang === 'DE'
                        ? `Offline: ${offlineReport?.missingMust} Punkt${offlineReport?.missingMust === 1 ? ' fehlt' : 'e fehlen'}`
                        : `Offline: ${offlineReport?.missingMust} item${offlineReport?.missingMust === 1 ? '' : 's'} missing`}</>}
                <ChevronDown size={12} className={cn('transition-transform', offlineDetailsOpen && 'rotate-180')} />
              </button>
              {offlineDetailsOpen && offlineReport && (
                <div data-testid="offline-ready-panel" className="mt-2 space-y-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2">
                  <ul className="space-y-1">
                    {offlineReport.items.map((item) => (
                      <li key={item.key} data-testid="offline-check-item" data-key={item.key} data-ok={item.ok ? '1' : '0'} className="flex items-start gap-1.5">
                        {item.ok
                          ? <Check size={12} className="shrink-0 mt-0.5 text-emerald-600" />
                          : <X size={12} className={cn('shrink-0 mt-0.5', item.must ? 'text-red-600' : 'text-amber-600')} />}
                        <span className={cn('font-medium', !item.ok && item.must ? 'text-red-800' : 'text-stone-700')}>{item.label}</span>
                        {item.detail && <span className="text-stone-500">· {item.detail}</span>}
                      </li>
                    ))}
                  </ul>
                  <p className="text-stone-500">{offlineReport.ok ? t.offlineReadyHint : t.offlineMissingHint}</p>
                  <button
                    type="button"
                    onClick={() => void runOfflineReadyCheck()}
                    disabled={offlineChecking}
                    className="inline-flex items-center gap-1 rounded border border-stone-300 bg-white px-2 py-0.5 font-semibold text-stone-700 hover:bg-stone-100 disabled:opacity-50"
                  >
                    <RotateCcw size={12} />{t.offlineCheckAgain}
                  </button>
                </div>
              )}
            </div>
          )}
          {draftScoreConflict && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
              <span className="flex-1">
                {t.draftScoreChanged} {formData.lang === 'DE' ? 'Entwurf' : 'Draft'}: <b>{formData.meta.ergebnis || '—'}</b> · {formData.lang === 'DE' ? 'Spiel' : 'Game'}: <b>{draftScoreConflict}</b>
              </span>
              <button
                onClick={() => { updateMeta('ergebnis', draftScoreConflict); setDraftScoreConflict(''); }}
                className="rounded border border-amber-400 bg-white px-2 py-0.5 font-semibold text-amber-800 hover:bg-amber-100"
              >
                {t.draftUseGameScore}
              </button>
            </div>
          )}
        </div>
      )}
      {/* Main Form Container */}
      <div className={cn(sheetWidth, 'mx-auto bg-white p-4 md:p-8 shadow-xl border border-stone-200 print:shadow-none print:border-none print:p-0 print:max-w-none print:mx-0')}>
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-6 print:flex-row">
          <div className="flex flex-col sm:flex-row print:flex-row gap-2 sm:gap-4 items-start">
            <SvrzLogo className="h-12 sm:h-16 shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] text-stone-500 uppercase tracking-wider font-semibold break-words">SVRZ | SR-Wesen | Referee Coaching | schiricoaching@svrz.ch</p>
              <h1 className="text-xl sm:text-2xl font-bold mt-1 text-stone-900 flex items-center gap-3">
                {t.title} 
                <span className="bg-stone-900 text-white px-3 py-0.5 rounded text-lg whitespace-nowrap shrink-0">{formData.role}</span>
              </h1>
            </div>
          </div>
          {/* Which language the referee reads. Their PDF is built in it,
              whatever language the coach works in; German unless changed. */}
          <div
            role="group"
            aria-label={formData.lang === 'DE' ? 'Sprache des PDF für den SR' : 'Language of the referee\'s PDF'}
            className={cn('flex shrink-0 items-center gap-2 print:hidden', formDisabled && 'pointer-events-none opacity-60')}
          >
            <span className="text-[10px] font-bold uppercase text-stone-500">
              {formData.lang === 'DE' ? 'SR spricht' : 'Referee speaks'}
            </span>
            <div className="flex overflow-hidden rounded border border-stone-300">
              {(['DE', 'EN'] as const).map((l) => {
                const on = (formData.results.refereeLang === 'EN' ? 'EN' : 'DE') === l;
                return (
                  <button
                    key={l}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setRefereeLangFor(formData.role, l)}
                    className={cn('h-8 px-3 text-xs font-bold transition-colors', on ? SELECTED_RESULT : 'bg-white text-stone-600 hover:bg-stone-100')}
                  >
                    {l}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Meta Data Grid — inside the disabled wrapper's reach: a filed or
            already-closed observation must not accept edits to its header
            either, or the screen shows numbers the filed PDF never had. */}
        <div className={cn(
          // Four even-ish columns rather than 1/1/1/2: the referee row carries
          // four fields now, and the result underneath gets the whole width it
          // needs for a set-by-set score.
          "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr_1.6fr] print:grid-cols-[1.4fr_1fr_1fr_1.6fr] border-t border-l border-stone-900 mb-4",
          formDisabled && 'pointer-events-none opacity-60',
        )}>
          <MetaField label={t.matchNo} value={formData.meta.spielNr} onChange={v => updateMeta('spielNr', v)} />
          <MetaField label={t.league} value={formData.meta.liga} onChange={v => updateMeta('liga', v)} />
          <MetaField label={t.date} value={formData.meta.datum} onChange={v => updateMeta('datum', v)} />
          <MetaField label={t.location} value={formData.meta.ort} onChange={v => updateMeta('ort', v)} />
          
          <MetaField label={t.teams} value={formData.meta.mannschaften} onChange={v => updateMeta('mannschaften', v)} className="col-span-2 md:col-span-4 print:col-span-4" />

          {/* Who was observed, at what level, in which group, by whom — one
              line, because they are read together. */}
          <MetaField label={formData.role} value={formData.meta.srName} onChange={v => updateMeta('srName', v)} className="col-span-2 md:col-span-1 print:col-span-1" />
          <MetaField label={t.refLevel} value={formData.meta.srNiveau} onChange={v => updateMeta('srNiveau', v)} />
          <MetaField label={t.group} value={formData.meta.gruppe} onChange={v => updateMeta('gruppe', v)} />
          <MetaField label={t.rc} value={formData.meta.rc} onChange={v => updateMeta('rc', v)} className="col-span-2 md:col-span-1 print:col-span-1" readOnly />

          <ResultField label={t.result} value={formData.meta.ergebnis} onChange={v => updateMeta('ergebnis', v)} teams={formData.meta.mannschaften} className="col-span-2 md:col-span-4 print:col-span-4" readOnly={!!selectedGame?.game_result && !resultUnlocked} onUnlock={() => setResultUnlocked(true)} lang={formData.lang} missing={showGaps && !!validateResult(formData.meta.ergebnis, formData.lang)} />
        </div>

        {/* Legend */}
        <div className="mb-6 p-2 bg-stone-50 border border-stone-200 rounded flex items-start gap-2 text-[10px] text-stone-600 italic">
          <Info size={14} className="text-red-500 shrink-0 mt-px" />
          <div className="min-w-0">
            <div>{LEGEND[formData.lang]} <InfoHint id="scale" lang={formData.lang} /></div>
            {/* Clicking a cell again has always cycled A → A+ → A- → empty, but
                nothing said so and coaches never found it. Deliberately NOT
                folded into LEGEND: feedbackPdf draws that same string and its
                legend line already runs close to the page width. Hidden in
                print so the paper sheet keeps the plain A–E scale. */}
            <div className="mt-1 not-italic text-stone-500 print:hidden">
              {formData.lang === 'DE'
                ? 'Feiner abstufen: dieselbe Zelle nochmals anklicken (A → A+ → A- → leer).'
                : 'Finer grading: click the same cell again (A → A+ → A- → empty).'}
            </div>
          </div>
        </div>

        {/* What the last coach recorded about this referee. Only on a fresh
            observation of somebody observed before. Until 19.11.2026 only the
            goals; the chair then asked for the whole last form, this season or
            the one before, so the ticks and the four written blocks show here
            and the criteria open from the Feedback history. An older server
            sends no `reports`: the goals alone, as before. Sits above the
            criteria because it is read BEFORE the game, not after. */}
        {!openFeedbackId && priorGoals && priorGoals.observed > 0 && (
          <div className="mb-6 rounded-lg border border-sky-200 bg-sky-50/60 p-3 no-print" data-testid="prior-goals">
            <div className="flex items-start gap-2">
              <Target size={16} className="text-sky-700 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-stone-800">{t.priorGoalsTitle}</div>
                {priorGoals.reports && priorGoals.reports.length > 0 ? (
                  <>
                    <p className="text-[11px] text-stone-500 mt-0.5">{t.priorWholeHint}</p>
                    {(priorGoalsOlderOpen ? priorGoals.reports : priorGoals.reports.slice(0, 1)).map((g) => (
                      <div key={g.id} className="mt-2 pt-2 first:pt-0 border-t first:border-t-0 border-sky-200/70" data-testid="prior-report">
                        <div className="text-[11px] font-medium text-stone-500 tabular-nums">
                          {t.priorGoalsMeta(g.date ? dayLabel(g.date, { year: true }) : '', g.role, g.rc)}
                        </div>
                        {g.full === false && <div className="text-[11px] text-sky-800 mt-1" data-testid="prior-goals-only">{t.priorGoalsOnlyNote}</div>}
                        <div className="flex flex-wrap gap-1.5 mt-1.5 empty:hidden">
                          {g.spielniveau && <span className="inline-flex h-6 items-center px-2 rounded-full border border-stone-200 bg-white text-[11px] font-medium text-stone-700">{t.matchLevel}: {outcomeLabel('spielniveau', g.spielniveau, formData.lang)}</span>}
                          {g.motivation && <span className="inline-flex h-6 items-center px-2 rounded-full border border-stone-200 bg-white text-[11px] font-medium text-stone-700">{t.motivation}: {outcomeLabel('motivation', g.motivation, formData.lang)}</span>}
                          {g.einstufung && <span className="inline-flex h-6 items-center px-2 rounded-full border border-stone-200 bg-white text-[11px] font-medium text-stone-700">{t.rating}: {outcomeLabel('einstufung', g.einstufung, formData.lang)}</span>}
                          {g.srZiel && <span className="inline-flex h-6 items-center px-2 rounded-full border border-stone-200 bg-white text-[11px] font-medium text-stone-700">{t.refGoal}: {srGoalLabel(g.srZiel, formData.lang)}</span>}
                          {g.secondBesuch && <span className="inline-flex h-6 items-center px-2 rounded-full border border-stone-200 bg-white text-[11px] font-medium text-stone-700">{t.secondVisit}: {outcomeLabel('secondBesuch', g.secondBesuch, formData.lang)}{g.secondBesuchRole ? ` (${g.secondBesuchRole})` : ''}</span>}
                          {g.wantsPromotion && <span className="inline-flex h-6 items-center px-2 rounded-full border border-stone-200 bg-white text-[11px] font-medium text-stone-700">{t.priorWants}</span>}
                          {g.wantsCandidate && <span className="inline-flex h-6 items-center px-2 rounded-full border border-stone-200 bg-white text-[11px] font-medium text-stone-700">{t.priorCandidate}</span>}
                        </div>
                        {([['highlights', t.highlights], ['improvements', t.improvements], ['goals', t.goalsNext], ['bemerkungen', t.remarks]] as const).map(([k, label]) => (
                          richToPlain(g[k] || '').trim() ? (
                            <div key={k} className="mt-2">
                              <div className="text-[11px] uppercase tracking-wider text-sky-800 font-semibold">{label}</div>
                              <RichView value={g[k]} className="text-sm text-stone-800 mt-0.5" />
                            </div>
                          ) : null
                        ))}
                      </div>
                    ))}
                    {priorGoals.reports.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setPriorGoalsOlderOpen((v) => !v)}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-sky-800 hover:underline"
                        data-testid="prior-goals-older"
                      >
                        <ChevronDown size={14} className={cn('transition-transform', priorGoalsOlderOpen && 'rotate-180')} />
                        {t.priorGoalsOlder(priorGoals.reports.length - 1)}
                      </button>
                    )}
                  </>
                ) : priorGoals.prior.length === 0 ? (
                  <p className="text-xs text-stone-600 mt-0.5">{t.priorGoalsNone(priorGoals.observed)}</p>
                ) : (
                  <>
                    <p className="text-[11px] text-stone-500 mt-0.5">{t.priorGoalsHint}</p>
                    {(priorGoalsOlderOpen ? priorGoals.prior : priorGoals.prior.slice(0, 1)).map((g) => (
                      <div key={g.id} className="mt-2" data-testid="prior-goal">
                        <div className="text-[11px] font-medium text-stone-500 tabular-nums">
                          {t.priorGoalsMeta(g.date ? dayLabel(g.date, { year: true }) : '', g.role, g.rc)}
                        </div>
                        <div className="text-[11px] uppercase tracking-wider text-sky-800 font-semibold mt-1">{t.goalsNext}</div>
                        <RichView value={g.goals} className="text-sm text-stone-800 mt-0.5" />
                      </div>
                    ))}
                    {priorGoals.prior.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setPriorGoalsOlderOpen((v) => !v)}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-sky-800 hover:underline"
                        data-testid="prior-goals-older"
                      >
                        <ChevronDown size={14} className={cn('transition-transform', priorGoalsOlderOpen && 'rotate-180')} />
                        {t.priorGoalsOlder(priorGoals.prior.length - 1)}
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        <div className={cn(formDisabled && 'pointer-events-none opacity-60')}>

        {/* Assessment Sections */}
        <div className="space-y-6">
          {formData.sections.map((section, sIdx) => (
            <div key={section.title} className="overflow-hidden">
              <div className="bg-stone-100 border-x border-t border-stone-900 px-3 py-1.5 font-bold text-xs uppercase tracking-wider text-stone-700 flex items-center gap-2">
                <ClipboardCheck size={14} />
                {section.title}
              </div>
              {(() => {
                const sectionHasNA = section.items.some(it => NA_ELIGIBLE_IDS.has(it.id));
                return (
              <>
              <table className="w-full border-collapse border border-stone-900 hidden sm:table">
                <thead>
                  <tr className="bg-stone-50 text-[10px] uppercase font-bold text-stone-500">
                    <th className="p-2 text-left border-b border-stone-900">{t.criteria}</th>
                    {sectionHasNA && <th className="w-10 border-b border-stone-900 print:hidden" />}
                    {RATINGS.map(r => (
                      <th key={r} className={cn("w-10 border-l border-b border-stone-900 text-center", r === 'C' && "bg-stone-200")}>{r}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {section.items.map((item, iIdx) => {
                    const hasNA = NA_ELIGIBLE_IDS.has(item.id);
                    const isNA = item.rating === 'N/A';
                    return (
                    <tr key={item.id} className="group hover:bg-stone-50 transition-colors" data-missing={showGaps && !item.rating ? 'true' : undefined}>
                      <td className={cn("p-2 text-xs border-b border-stone-900 leading-tight", showGaps && !item.rating && GAP_RING)}>{item.label}</td>
                      {sectionHasNA && (
                        hasNA ? (
                          <td
                            onClick={() => {
                              setFormData(prev => {
                                const newSections = [...prev.sections];
                                const newItems = [...newSections[sIdx].items];
                                newItems[iIdx] = { ...newItems[iIdx], rating: isNA ? '' : 'N/A' };
                                newSections[sIdx] = { ...newSections[sIdx], items: newItems };
                                return { ...prev, sections: newSections };
                              });
                            }}
                            className={cn(
                              "w-10 border-l border-r border-b border-stone-900 text-center cursor-pointer transition-all text-[10px] font-bold print:hidden",
                              isNA
                                ? "bg-stone-500 text-white"
                                : "text-stone-400 hover:bg-stone-100"
                            )}
                          >
                            N/A
                          </td>
                        ) : (
                          <td className="w-10 border-b border-stone-900 print:hidden" />
                        )
                      )}
                      {isNA ? (
                        <td colSpan={5} className="border-l border-b border-stone-900 relative">
                          <div className="absolute inset-0 flex items-center px-2">
                            <div className="w-full border-t-2 border-stone-900" />
                          </div>
                        </td>
                      ) : (
                        RATINGS.map(r => {
                          const isSelected = item.rating.startsWith(r);
                          return (
                            <td
                              key={r}
                              onClick={() => updateRating(sIdx, iIdx, r)}
                              className={cn(
                                "rating-cell w-10 border-l border-b border-stone-900 text-center cursor-pointer transition-all text-sm font-bold",
                                r === 'C' && !item.rating && "bg-stone-200/50",
                                isSelected && RATING_COLORS[r]
                              )}
                            >
                              {isSelected ? item.rating : ''}
                            </td>
                          );
                        })
                      )}
                    </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="sm:hidden border-x border-b border-stone-900 divide-y divide-stone-200">
                {section.items.map((item, iIdx) => {
                  const hasNA = NA_ELIGIBLE_IDS.has(item.id);
                  const isNA = item.rating === 'N/A';
                  return (
                    <div key={item.id} className={cn("p-2.5", showGaps && !item.rating && GAP_RING)} data-missing={showGaps && !item.rating ? 'true' : undefined}>
                      <div className="text-xs text-stone-700 mb-2 leading-snug">{item.label}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {RATINGS.map(r => {
                          const isSelected = item.rating.startsWith(r);
                          return (
                            <button key={r} type="button" onClick={() => updateRating(sIdx, iIdx, r)}
                              className={cn("w-9 h-9 rounded border text-sm font-bold transition-all", isSelected ? cn(RATING_COLORS[r], "border-transparent") : "bg-white border-stone-300 text-stone-600 hover:bg-stone-100")}>
                              {isSelected ? item.rating : r}
                            </button>
                          );
                        })}
                        {hasNA && (
                          <button type="button" onClick={() => setFormData(prev => { const ns = [...prev.sections]; const ni = [...ns[sIdx].items]; ni[iIdx] = { ...ni[iIdx], rating: isNA ? '' : 'N/A' }; ns[sIdx] = { ...ns[sIdx], items: ni }; return { ...prev, sections: ns }; })}
                            className={cn("h-9 px-3 rounded border text-xs font-bold transition-all", isNA ? "bg-stone-500 text-white border-stone-500" : "bg-white border-stone-300 text-stone-400 hover:bg-stone-100")}>
                            N/A
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              </>
                );
              })()}
            </div>
          ))}
        </div>

        {/* Results Header Row */}
        {(() => {
        const gaps = showGaps ? bottomGaps(formData) : null;
        const gapCell = (key: keyof ReturnType<typeof bottomGaps>) => ({
          className: cn('p-3', gaps?.[key] && GAP_RING),
          'data-missing': gaps?.[key] ? 'true' : undefined,
        });
        return (
        <div className="mt-8 border border-stone-900 bg-stone-50 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 print:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-stone-900">
          <div {...gapCell('spielniveau')}>
            <h4 className="text-[10px] font-bold uppercase text-stone-500 mb-1 inline-block">{t.matchLevel}</h4><InfoHint id="matchLevel" lang={formData.lang} className="ml-1 mb-1" />
            <div className="flex flex-wrap gap-1">
              {([['leicht', t.easy], ['normal', t.normal], ['schwierig', t.difficult]] as [string, string][]).map(([v, lbl]) => (
                <button key={v} type="button" onClick={() => updateResult('spielniveau', v)}
                  className={cn("h-8 px-2.5 border rounded text-xs font-bold transition-all", formData.results.spielniveau === v ? SELECTED_RESULT : "bg-white border-stone-300 hover:bg-stone-100")}>
                  {lbl}
                </button>
              ))}
            </div>
          </div>
          <div {...gapCell('motivation')}>
            <h4 className="text-[10px] font-bold uppercase text-stone-500 mb-1 inline-block">{t.motivation}</h4><InfoHint id="motivation" lang={formData.lang} className="ml-1 mb-1" />
            <div className="flex gap-1">
              {['up', 'check', 'down'].map(v => (
                <button 
                  key={v}
                  onClick={() => updateResult('motivation', v)}
                  className={cn(
                    "w-8 h-8 border border-stone-300 rounded flex items-center justify-center text-lg font-bold transition-all",
                    formData.results.motivation === v ? SELECTED_RESULT : "bg-white hover:bg-stone-100"
                  )}
                >
                  {v === 'up' ? '↑' : v === 'check' ? '✓' : '↓'}
                </button>
              ))}
            </div>
          </div>
          <div {...gapCell('einstufung')}>
            <h4 className="text-[10px] font-bold uppercase text-stone-500 mb-1 inline-block">{t.rating}</h4><InfoHint id="rating" lang={formData.lang} className="ml-1 mb-1" />
            <div className="flex gap-1">
              {['up', 'check', 'down'].map(v => (
                <button 
                  key={v}
                  onClick={() => updateResult('einstufung', v)}
                  className={cn(
                    "w-8 h-8 border border-stone-300 rounded flex items-center justify-center text-lg font-bold transition-all",
                    formData.results.einstufung === v ? SELECTED_RESULT : "bg-white hover:bg-stone-100"
                  )}
                >
                  {v === 'up' ? '↑' : v === 'check' ? '✓' : '↓'}
                </button>
              ))}
            </div>
          </div>
          <div {...gapCell('secondBesuch')}>
            <h4 className="text-[10px] font-bold uppercase text-stone-500 mb-1 inline-block">{t.secondVisit}</h4><InfoHint id="secondVisit" lang={formData.lang} className="ml-1 mb-1" />
            {/* A plain Y always stands first: "needs another visit", no role
                named. When the Niveau table allows this referee both roles,
                "Y, als 1SR" and "Y, als 2SR" follow. When it allows only one
                (an N4 is "ohne Ausbildung zum 2. SR"), a role button would say
                nothing the plain Y does not, so the Y alone is offered and
                records that one role. */}
            {(() => {
              const roles = visitRolesFor(formData.meta.srNiveau, niveauTable);
              const r = formData.results;
              const onlyRole: '1SR' | '2SR' | '' = roles.length === 1 ? roles[0] : '';
              const yesRoles: Array<'1SR' | '2SR' | ''> = roles.length > 1 ? ['', ...roles] : [''];
              const pick = (value: 'Y' | 'N', role: '1SR' | '2SR' | '') => setFormData(prev => {
                const same = prev.results.secondBesuch === value && (prev.results.secondBesuchRole || '') === role;
                return { ...prev, results: { ...prev.results, secondBesuch: same ? '' : value, secondBesuchRole: same ? '' : role } };
              });
              const btn = (key: string, label: string, chosen: boolean, onClick: () => void) => (
                <button
                  key={key}
                  type="button"
                  onClick={onClick}
                  className={cn(
                    "h-8 min-w-8 px-2 border border-stone-300 rounded flex items-center justify-center text-xs font-bold whitespace-nowrap transition-all",
                    chosen ? SELECTED_RESULT : "bg-white hover:bg-stone-100"
                  )}
                >
                  {label}
                </button>
              );
              return (
                <div className="flex flex-wrap gap-1">
                  {yesRoles.map((role) => btn(`Y${role}`, role ? `Y, ${formData.lang === 'DE' ? 'als' : 'as'} ${role}` : 'Y',
                    // With one role on offer, any earlier Y (with or without it) is this one.
                    r.secondBesuch === 'Y' && (onlyRole ? true : (r.secondBesuchRole || '') === role),
                    () => pick('Y', role || onlyRole)))}
                  {btn('N', 'N', r.secondBesuch === 'N', () => pick('N', ''))}
                </div>
              );
            })()}
          </div>
          <div {...gapCell('srZiel')}>
            <h4 className="text-[10px] font-bold uppercase text-stone-500 mb-1 inline-block">{t.refGoal}</h4><InfoHint id="refGoal" lang={formData.lang} className="ml-1 mb-1" />
            <input
              type="text"
              className="w-full bg-white border border-stone-200 rounded text-xs p-1.5 outline-none focus:ring-2 focus:ring-red-500"
              value={formData.results.srZiel}
              onChange={e => setFormData(prev => ({ ...prev, results: { ...prev.results, srZiel: e.target.value } }))}
            />
            {/* What the referee wants, beside the goal: two independent
                ticks, drawn as the result buttons are. Both, either or
                neither; tapping again clears. */}
            <div className="mt-1.5 flex flex-wrap gap-1">
              {([
                ['wantsPromotion', formData.lang === 'DE' ? 'Will befördert werden' : 'Wants to be promoted'],
                ['wantsCandidate', formData.lang === 'DE' ? 'Kandidat:in nächste Saison' : "Next year's candidates"],
              ] as const).map(([key, label]) => {
                const on = formData.results[key] === 'Y';
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setFormData(prev => ({ ...prev, results: { ...prev.results, [key]: prev.results[key] === 'Y' ? '' : 'Y' } }))}
                    className={cn(
                      "min-h-8 px-2 py-1 border border-stone-300 rounded text-[11px] font-bold leading-tight text-left transition-all",
                      on ? SELECTED_RESULT : "bg-white hover:bg-stone-100"
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        );
        })()}

        {/* Full-width Remarks */}
        <div className="border-x border-b border-stone-900 p-4 flex flex-col gap-3">
          <h3 className="font-bold border-b border-stone-900 pb-1 flex items-center gap-2 text-stone-800">
            <MessageSquare size={16} />
            {t.remarks}
          </h3>
          <ExpandableTextarea
            label={t.remarks}
            lang={formData.lang}
            minHeight="3.5rem"
            placeholder={t.remarksPlaceholder}
            value={formData.results.bemerkungen}
            onChange={(v) => setFormData(prev => ({ ...prev, results: { ...prev.results, bemerkungen: v } }))}
          />
          {(([['highlights', t.highlights], ['improvements', t.improvements], ['goals', t.goalsNext]]) as ['highlights' | 'improvements' | 'goals', string][]).map(([key, label]) => (
            <div key={key}>
              <h4 className="text-[10px] font-bold uppercase text-stone-500 mb-1">{label}</h4>
              <ExpandableTextarea
                label={label}
                lang={formData.lang}
                minHeight="2.75rem"
                value={formData.results[key] || ''}
                onChange={(v) => setFormData(prev => ({ ...prev, results: { ...prev.results, [key]: v } }))}
              />
            </div>
          ))}
        </div>

        {/* Signatures — referee and coach, side by side as they print. */}
        <div className="border-x border-b border-stone-900 grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-stone-300">
          {([
            { target: 'referee' as const, image: formData.signature || '', label: formData.lang === 'DE' ? 'Unterschrift Schiedsrichter' : 'Referee signature' },
            { target: 'rc' as const, image: formData.rcSignature || (formDisabled ? '' : savedRcSigFor(formData)), label: formData.lang === 'DE' ? 'Unterschrift Referee Coach' : 'Referee Coach signature' },
          ]).map((sig) => {
            // The coach's remembered signature, standing in until they sign anew.
            const kept = sig.target === 'rc' && !formData.rcSignature && !!sig.image;
            // Ink, or for the referee a recorded refusal: either lets the report go.
            const missing = showGaps && !sig.image && !(sig.target === 'referee' && formData.results.refereeRefusedSignature === 'Y');
            return (
            <div key={sig.target} className={cn("p-4 min-w-0", missing && GAP_RING)} data-missing={missing ? 'true' : undefined}>
              {/* The same two rows in both boxes — the label (and, for the
                  referee, the refusal) on top, the line and its buttons below —
                  so the two signature lines sit at one height (2026-10-23). */}
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 min-h-8 mb-2">
                <h4 className="text-[10px] font-bold uppercase text-stone-500">{sig.label}</h4>
                {/* The way out when the referee will not sign: without it the
                    report cannot be filed, so the visit never reaches the
                    Spesen list. Only offered while there is no ink. */}
                {sig.target === 'referee' && !sig.image && (() => {
                  const on = formData.results.refereeRefusedSignature === 'Y';
                  return (
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => setFormData(prev => ({ ...prev, results: { ...prev.results, refereeRefusedSignature: prev.results.refereeRefusedSignature === 'Y' ? '' : 'Y' } }))}
                      className={cn(
                        "no-print min-h-8 px-2 py-1 border border-stone-300 rounded text-[11px] font-bold leading-tight transition-all",
                        on ? SELECTED_RESULT : "bg-white hover:bg-stone-100"
                      )}
                    >
                      {formData.lang === 'DE' ? 'SR verweigert Unterschrift' : 'Referee refuses to sign'}
                    </button>
                  );
                })()}
              </div>
              <div className="flex items-end gap-3">
                <div className="flex-1 min-w-0">
                  {sig.image ? (
                    <>
                      <img src={sig.image} alt={sig.label} className="h-20 max-w-full object-contain" />
                      {kept && <p className="no-print text-[10px] text-stone-400">{formData.lang === 'DE' ? 'Gemerkte Unterschrift' : 'Remembered signature'}</p>}
                    </>
                  ) : sig.target === 'referee' && formData.results.refereeRefusedSignature === 'Y' ? (
                    <div className="h-14 border-b border-stone-400 flex items-end pb-1 text-sm italic text-stone-600">{formData.lang === 'DE' ? 'Unterschrift verweigert' : 'Signature refused'}</div>
                  ) : (
                    <div className="h-14 border-b border-stone-400" />
                  )}
                </div>
                <div className="no-print flex flex-col gap-1.5 shrink-0">
                  {/* Over the kept signature it says what it does: the kept
                      one already counts, signing replaces it. */}
                  <button type="button" onClick={() => void openSignatureModal(sig.target)} className="h-9 px-3 rounded-lg bg-red-600 text-white text-xs font-medium hover:bg-red-700">
                    {kept ? (formData.lang === 'DE' ? 'Neu unterschreiben' : 'Sign again') : (formData.lang === 'DE' ? 'Unterschreiben' : 'Sign')}
                  </button>
                  {sig.image && <button type="button" onClick={() => (kept ? setRcSigDropped((s) => new Set(s).add(selectedGameId)) : updateSignature('', sig.target))} className="h-8 px-3 rounded-lg border border-stone-200 text-xs text-stone-500 hover:bg-stone-100">{formData.lang === 'DE' ? 'Entfernen' : 'Remove'}</button>}
                </div>
              </div>
            </div>
            );
          })}
        </div>

        {/* Left on a phone, right where there is room for it. Each segment
            breaks as a unit, so a narrow screen splits the line at a separator
            instead of stranding the last word of the tool's name alone against
            the right edge. */}
        <div className="mt-6 pt-4 border-t border-stone-100 text-[9px] text-left sm:text-right print:text-right text-stone-400 italic">
          <span className="whitespace-nowrap">{t.version}: {t.versionDate}</span>
          {' | '}
          <span className="whitespace-nowrap">{VERSION_STAMP}</span>
          {' | '}
          <span className="whitespace-nowrap">SVRZ Referee Coaching Tool</span>
        </div>
      </div>

      {/* Tips & Tricks (not saved to feedback, included in email only) */}
      <div className={cn(sheetWidth, 'mx-auto mt-6 bg-white p-6 shadow-xl border border-stone-200 no-print')}>
        <h3 className="font-bold text-stone-800 mb-3 flex items-center gap-2">
          <Info size={16} />
          {formData.lang === 'DE' ? 'Tipps & Tricks' : 'Tips & Tricks'}
        </h3>
        <p className="text-xs text-stone-500 mb-3">
          {formData.lang === 'DE'
            ? 'Diese Tipps werden nicht im offiziellen Feedback gespeichert, sondern nur per E-Mail an den Schiedsrichter gesendet.'
            : 'These tips will not be saved in the official feedback, but will be sent to the referee via email only.'}
        </p>
        {/* Outside the form card, so the wrapper that goes inert on a filed
            record never covered it: the tips of a report already mailed could
            be rewritten, on a box whose own line says they are only ever sent
            by mail — the edit reached nobody and the screen said otherwise. */}
        <textarea
          className={cn(
            'w-full min-h-[8rem] text-sm leading-relaxed resize-none outline-none bg-stone-50 border border-stone-200 rounded p-3 placeholder:text-stone-300',
            tipsLocked && 'cursor-not-allowed opacity-60',
          )}
          placeholder={formData.lang === 'DE' ? 'Tipps und Tricks für den Schiedsrichter eingeben...' : 'Enter tips and tricks for the referee...'}
          value={tipsAndTricks}
          disabled={tipsLocked}
          readOnly={tipsLocked}
          onChange={e => setTipsAndTricks(e.target.value)}
        />
      </div>

      {/* Enclosures. "You should read the official protocol" is a sentence
          from the debrief that lands better with the protocol in the same
          mail, so the coach ticks it here and the server attaches the PDF
          beside the report. The list is the PDF half of "Nützliche Infos &
          Dokumente" on Home, same groups, same titles; the sizes matter
          because a mailbox that refuses 10 MB refuses the report with it,
          which is what the running total at the foot is guarding.
          Folded by default to what is ticked — the whole catalogue only on
          request, and never on a filed record, which shows what WAS sent and
          nothing at all when nothing was. */}
      {(() => {
        const chosen = formData.attachedDocs || [];
        const expanded = docPickerOpen && !formDisabled;
        if (formDisabled && chosen.length === 0) return null;
        const used = attachedBytes(chosen);
        const mb = (bytes: number) => `${(bytes / 1e6).toFixed(1).replace(/\.0$/, '')} MB`;
        const size = (bytes: number) => (bytes >= 1e6 ? mb(bytes) : `${Math.max(1, Math.round(bytes / 1e3))} KB`);
        const toggle = (id: string, on: boolean) => setFormData((prev) => {
          const current = prev.attachedDocs || [];
          const next = on ? [...current, id] : current.filter((x) => x !== id);
          return { ...prev, attachedDocs: normalizeAttachedDocs(next) };
        });
        // The search, while the list is open: titles and notes in both
        // languages, and the text inside every PDF this device holds.
        const aq = expanded ? attachQuery.trim().toLocaleLowerCase('de') : '';
        const textHit = new Map(attachText.results.map((r) => [r.doc.id, r]));
        const titleMatch = (doc: UsefulDoc) => [doc.DE.title, doc.DE.note, doc.EN.title, doc.EN.note]
          .some((f) => (f || '').toLocaleLowerCase('de').includes(aq));
        const shown = (doc: UsefulDoc) => (aq ? titleMatch(doc) || textHit.has(doc.id) : (expanded || chosen.includes(doc.id)));
        const groups = (Object.keys(USEFUL_DOC_GROUPS) as (keyof typeof USEFUL_DOC_GROUPS)[])
          .map((group) => ({
            group,
            docs: ATTACHABLE_DOCS.filter((doc) => doc.group === group && shown(doc)),
          }))
          .filter((g) => g.docs.length > 0);
        const unsavedCount = attachText.progress?.unsaved.length ?? 0;
        return (
          <div className={cn(sheetWidth, 'mx-auto mt-6 bg-white p-6 shadow-xl border border-stone-200 no-print')} data-testid="attach-docs">
            <h3 className="font-bold text-stone-800 mb-3 flex items-center gap-2">
              <Paperclip size={16} />
              {formData.lang === 'DE' ? 'Dokumente beilegen' : 'Attach documents'}
            </h3>
            {!formDisabled && (
              <p className="text-xs text-stone-500 mb-3">
                {formData.lang === 'DE'
                  ? 'Die angekreuzten PDFs aus «Nützliche Infos & Dokumente» gehen als Anhang zusammen mit dem Bericht an den Schiedsrichter, etwa das Spielprotokoll, wenn es im Gespräch darum ging.'
                  : 'The ticked PDFs from “Useful info & documents” go to the referee as attachments alongside the report, for example the match protocol if the debrief was about it.'}
              </p>
            )}
            {expanded && (
              <div className="mb-3">
                <input
                  type="search"
                  value={attachQuery}
                  onChange={(e) => setAttachQuery(e.target.value)}
                  placeholder={formData.lang === 'DE' ? 'Dokumente durchsuchen, auch im Text…' : 'Search documents, inside too…'}
                  aria-label={formData.lang === 'DE' ? 'Beilagen durchsuchen' : 'Search enclosures'}
                  className="h-10 w-full px-3 text-sm border border-stone-300 rounded-lg bg-white outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                />
                {aq && (attachText.searching || unsavedCount > 0) && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-stone-500">
                    {attachText.searching ? (
                      <><Loader2 size={12} className="animate-spin" /> {formData.lang === 'DE' ? 'Suche in den Dokumenten…' : 'Searching inside documents…'} {attachText.progress ? `${attachText.progress.done}/${attachText.progress.total}` : ''}</>
                    ) : (formData.lang === 'DE'
                      ? `${unsavedCount} ${unsavedCount === 1 ? 'Dokument ist' : 'Dokumente sind'} nicht auf diesem Gerät gespeichert und ${unsavedCount === 1 ? 'wurde' : 'wurden'} nur im Titel durchsucht.`
                      : `${unsavedCount} ${unsavedCount === 1 ? 'document is' : 'documents are'} not saved on this device and ${unsavedCount === 1 ? 'was' : 'were'} searched by title only.`)}
                  </p>
                )}
                {aq && groups.length === 0 && !attachText.searching && (
                  <p className="mt-2 text-sm text-stone-400">{formData.lang === 'DE' ? 'Nichts gefunden.' : 'Nothing found.'}</p>
                )}
              </div>
            )}
            {groups.map(({ group, docs }) => (
              <div key={group} className="mt-3 first:mt-0">
                <h4 className="text-[10px] font-bold uppercase text-stone-500 mb-1.5">{USEFUL_DOC_GROUPS[group][formData.lang]}</h4>
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {docs.map((doc) => {
                    const on = chosen.includes(doc.id);
                    // Ticking this one would push the mail past what a strict
                    // mailbox accepts: greyed, with the reason on hover, rather
                    // than accepted here and refused by the server.
                    const tooBig = !on && used + (doc.bytes ?? 0) > ATTACH_BUDGET_BYTES;
                    const text = doc[formData.lang];
                    // min-w-0 on the grid item: without it a long title's nowrap
                    // widened the column past the phone and pushed the eye off
                    // the edge.
                    return (
                      <div key={doc.id} className={cn('min-w-0 rounded-lg border px-2.5 py-2 transition-colors', on ? 'border-red-300 bg-red-50/40' : 'border-stone-200', tooBig && 'opacity-50')}>
                        <div className="flex items-center gap-2">
                        <label className="flex-1 min-w-0 flex items-center gap-2.5 cursor-pointer" title={tooBig ? (formData.lang === 'DE' ? `Zu gross: höchstens ${mb(ATTACH_BUDGET_BYTES)} pro E-Mail` : `Too large: at most ${mb(ATTACH_BUDGET_BYTES)} per e-mail`) : text.note}>
                          <input
                            type="checkbox"
                            className="h-4 w-4 shrink-0 accent-red-600"
                            checked={on}
                            disabled={formDisabled || tooBig}
                            onChange={(e) => toggle(doc.id, e.target.checked)}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block text-[13px] font-medium text-stone-800 leading-snug">{text.title}</span>
                            <span className="block text-[10px] font-semibold uppercase tracking-wide text-stone-400">PDF · {size(doc.bytes ?? 0)}</span>
                          </span>
                        </label>
                        {/* The same reader Home opens, so a coach unsure which
                            of the two protocols they mean can look before
                            sending. Not in the demo, whose proxied documents
                            have no API to come from. */}
                        {docSourceUrl(doc) && (
                          <button
                            type="button"
                            onClick={() => { setReaderJump(null); setReaderDoc(doc); }}
                            className="shrink-0 grid place-items-center h-7 w-7 rounded-md text-stone-400 hover:text-red-700 hover:bg-red-50"
                            aria-label={formData.lang === 'DE' ? `${text.title} ansehen` : `View ${text.title}`}
                          >
                            <Eye size={14} />
                          </button>
                        )}
                        </div>
                        {/* Where the term is inside, when that is why the
                            document is listed: one line, tap to read there. */}
                        {aq && textHit.get(doc.id)?.hits[0] && (() => {
                          const r = textHit.get(doc.id)!;
                          const h = r.hits[0];
                          return (
                            <button
                              type="button"
                              onClick={() => { setReaderJump({ query: attachQuery.trim(), page: h.page }); setReaderDoc(doc); }}
                              className="mt-1 w-full flex items-start gap-2 rounded-md px-1 py-0.5 text-left text-[11px] text-stone-500 hover:bg-red-50/60"
                            >
                              <span className="shrink-0 font-semibold text-stone-400">{formData.lang === 'DE' ? 'S.' : 'p.'} {h.page}</span>
                              <span className="min-w-0 flex-1">{h.before}<mark className="rounded-sm bg-amber-200/70 px-0.5 text-stone-900">{h.match}</mark>{h.after}{r.total > 1 && <span className="text-stone-400"> (+{r.total - 1})</span>}</span>
                            </button>
                          );
                        })()}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
            <div className={cn('flex flex-wrap items-center justify-between gap-2', groups.length > 0 && 'mt-3')}>
              <p className="text-[11px] text-stone-500" data-testid="attach-docs-total">
                {chosen.length === 0
                  ? (formData.lang === 'DE' ? 'Keine Beilagen: Der Bericht geht allein.' : 'No enclosures: the report goes on its own.')
                  : (formData.lang === 'DE'
                    ? `${chosen.length} ${chosen.length === 1 ? 'Beilage' : 'Beilagen'} · ${size(used)} von ${mb(ATTACH_BUDGET_BYTES)}`
                    : `${chosen.length} ${chosen.length === 1 ? 'enclosure' : 'enclosures'} · ${size(used)} of ${mb(ATTACH_BUDGET_BYTES)}`)}
              </p>
              {!formDisabled && (
                <button
                  type="button"
                  onClick={() => setDocPickerOpen((open) => !open)}
                  aria-expanded={expanded}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-50"
                >
                  {expanded
                    ? <><ChevronDown size={14} className="rotate-180" /> {formData.lang === 'DE' ? 'Liste einklappen' : 'Fold the list'}</>
                    : <><Paperclip size={14} /> {formData.lang === 'DE' ? (chosen.length ? 'Weitere Dokumente…' : 'Dokumente auswählen…') : (chosen.length ? 'More documents…' : 'Choose documents…')}</>}
                </button>
              )}
            </div>
          </div>
        );
      })()}
      </div>{/* end formDisabled wrapper */}

      {/* Private note to the RC president. Deliberately outside the disabled
          wrapper: the feedback it belongs to is already filed and read-only,
          and this note is the one thing still writable on that screen. */}
      {openFeedbackId && openFeedbackMine && (
        <div className={cn(sheetWidth, 'mx-auto mt-6 bg-white p-6 shadow-xl border border-amber-200 no-print')}>
          <h3 className="font-bold text-stone-800 mb-3 flex items-center gap-2">
            <Lock size={16} className="text-amber-600" />
            {formData.lang === 'DE' ? 'Vertrauliche Notiz an die RC-Vorsitzende' : 'Private note to the RC president'}
          </h3>
          <p className="text-xs text-stone-500 mb-3">
            {formData.lang === 'DE'
              ? 'Nur die RC-Vorsitzende sieht diese Notiz. Sie wird weder im Feedback gespeichert noch dem Schiedsrichter gesendet.'
              : 'Only the RC president sees this note. It is not part of the feedback and is never sent to the referee.'}
          </p>
          {/* The form's own long-form editor: bold, colour, bullets and the
              full-screen view, in the same restricted subset the server
              sanitises. Not drawn until the saved note has arrived — an
              editor typed into early would be overwritten by it. */}
          {presidentNoteLoaded ? (
            <ExpandableTextarea
              value={presidentNote}
              onChange={setPresidentNote}
              label={formData.lang === 'DE' ? 'Vertrauliche Notiz an die RC-Vorsitzende' : 'Private note to the RC president'}
              placeholder={formData.lang === 'DE' ? 'Was die RC-Vorsitzende wissen sollte…' : 'What the RC president should know…'}
              lang={formData.lang}
              minHeight="7rem"
              className="text-sm bg-amber-50/40 border-amber-200 p-3"
            />
          ) : (
            <div aria-hidden="true" className="w-full min-h-[7rem] text-sm bg-amber-50/40 border border-amber-200 rounded p-3 text-stone-300">
              {formData.lang === 'DE' ? 'Was die RC-Vorsitzende wissen sollte…' : 'What the RC president should know…'}
            </div>
          )}
          <div className="mt-3 flex items-center gap-3">
            <button
              type="button"
              onClick={() => void savePresidentNoteNow()}
              disabled={presidentNoteSaving || !presidentNoteLoaded}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-amber-600 text-white text-sm font-medium hover:bg-amber-700 disabled:opacity-50 transition-colors"
            >
              {presidentNoteSaving && <Loader2 size={14} className="animate-spin" />}
              {formData.lang === 'DE' ? 'Notiz speichern' : 'Save note'}
            </button>
            {presidentNoteSaved && <span className="text-xs font-medium text-green-600">{formData.lang === 'DE' ? 'Gespeichert ✓' : 'Saved ✓'}</span>}
            {presidentNoteError && <span className="text-xs font-medium text-red-600">{presidentNoteError}</span>}
          </div>
        </div>
      )}

      {formDisabled && (
        <div className={cn(sheetWidth, 'mx-auto mt-4 no-print')}>
          <div className="flex flex-wrap items-center justify-between gap-3 bg-stone-100 border border-stone-300 rounded-lg px-4 py-3 text-sm text-stone-600 font-medium">
            <span>
              {isGameRoleClosed ? t.gameClosed
                : draftRoleSent === 'queued' ? t.draftQueued
                : draftRoleSent === 'filed' ? t.draftFiled
                : t.feedbackLocked}
            </span>
            {/* A filed report is not a mistake that has to stand. Only the
                coach who wrote it may reopen it, and only while the record is
                on screen — the correction replaces THAT document. */}
            {openFeedbackId && openFeedbackMine && (
              <button
                type="button"
                data-testid="reopen-observation"
                onClick={() => setReopenedId(openFeedbackId)}
                className="inline-flex items-center gap-2 h-9 px-4 rounded-lg border border-stone-300 bg-white text-sm font-medium text-stone-700 hover:bg-stone-50 transition-colors"
              >
                <RotateCcw size={14} />{t.reopenObservation}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Reopened: a form again, and honest about what pressing Senden does. */}
      {reopenedId && (
        <div className={cn(sheetWidth, 'mx-auto mt-4 no-print')}>
          <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            {t.reopenHint}
          </p>
        </div>
      )}

      {/* Save to database */}
      {/* Gated on the same three things as formDisabled. The greyed-out wrapper
          below does not contain this button, so omitting draftRoleSent left the
          Senden button live on a role whose report has already gone — with only
          the blank form's own validation between it and a second submission. */}
      {!formDisabled && (
        <div className={cn(sheetWidth, 'mx-auto mt-4 flex justify-end no-print')}>
          <div className="flex flex-col items-end gap-2">
            {validationError && (
              <p className="text-sm text-red-600 font-medium">{validationError}</p>
            )}
            {/* One button per REFEREE on a two-referee visit. One send for
                both was one report too many: a coach who has finished with the
                referee in front of them files it and goes on writing about the
                other, and neither report waits for — or is filed by — the
                other's send. A half already filed says so instead of
                disappearing, so the visit still reads as two. */}
            {dualMode ? (
              <div className="flex flex-wrap items-center justify-end gap-2">
                {(['1. SR', '2. SR'] as const).map((role) => {
                  const short = role === '1. SR' ? '1SR' : '2SR';
                  const sent = !!selectedGame?.feedbackClosedRoles?.includes(role);
                  const started = !!formForRole(role);
                  const name = selectedGame ? getRefereeForRole(selectedGame, role) : '';
                  const busy = savingFeedback && (sendRole ?? formData.role) === role;
                  return (
                    <button
                      key={role}
                      type="button"
                      data-testid={`send-${short.toLowerCase()}`}
                      onClick={() => { setSendRole(role); if (validateForm(role)) setShowConfirmModal('save'); }}
                      disabled={sent || !started || savingFeedback || !selectedGame}
                      title={sent
                        ? (formData.lang === 'DE' ? `${role}: bereits gesendet` : `${role}: already sent`)
                        : !started
                          ? (formData.lang === 'DE' ? `Das Formular für ${role} ist noch nicht begonnen.` : `The form for ${role} has not been started yet.`)
                          : undefined}
                      className={cn(
                        'flex items-center gap-2 px-5 py-3 rounded-lg shadow-sm transition-colors font-medium disabled:cursor-default',
                        sent
                          ? 'bg-stone-100 text-stone-500 border border-stone-200'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50',
                      )}
                    >
                      {sent ? <CheckCircle2 size={18} /> : <Send size={18} />}
                      <span className="truncate max-w-[11rem]">
                        {busy ? t.loading : `${short}${name ? ` · ${name}` : ''}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <button
                onClick={() => { setSendRole(null); if (validateForm()) setShowConfirmModal('save'); }}
                disabled={savingFeedback || !selectedGame}
                className="flex items-center gap-2 bg-emerald-600 text-white px-6 py-3 rounded-lg shadow-sm hover:bg-emerald-700 transition-colors disabled:opacity-50 font-medium"
              >
                <Send size={18} />
                <span>{savingFeedback ? t.loading : reopenedId ? t.sendAgain : t.saveBackend}</span>
              </button>
            )}
          </div>
        </div>
      )}
      {backendNotice && (
        <p className={cn(sheetWidth, 'mx-auto mt-2 text-sm text-red-700 no-print')}>{backendNotice}</p>
      )}
      </>
      ))}

      {/* Confirm Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 no-print">
          <div role="dialog" aria-modal="true" className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6">
            <h3 className="text-lg font-bold text-stone-900 mb-3">
              {showConfirmModal === 'save'
                ? (formData.lang === 'DE' ? 'Feedback speichern?' : 'Save feedback?')
                : (formData.lang === 'DE' ? 'Eingaben zurücksetzen?' : 'Reset inputs?')}
            </h3>
            {showConfirmModal === 'save' ? (
              <div className="text-sm text-stone-600 mb-6 space-y-2">
                <p>{formData.lang === 'DE'
                  ? 'Das Feedback wird gespeichert und eine E-Mail mit dem PDF wird gesendet:'
                  : 'The feedback will be saved and an email with the PDF will be sent:'}</p>
                {dualMode ? (
                  <div className="bg-stone-50 rounded-lg p-3 text-xs space-y-2">
                    {/* The half this send is about, and no other — the other
                        referee's report goes out on its own button. */}
                    {(['1. SR', '2. SR'] as const).filter((role) => role === (sendRole ?? formData.role)).map(role => {
                      const refName = selectedGame ? getRefereeForRole(selectedGame, role) : '';
                      const coachee = selectedGame ? roster.onSlot(selectedGame, role) : undefined;
                      const email = coachee?.email || '';
                      const alreadyClosed = selectedGame?.feedbackClosedRoles?.includes(role);
                      return (
                        <p key={role} className={alreadyClosed ? 'line-through opacity-50' : ''}>
                          <span className="font-semibold text-stone-700">{role}:</span>{' '}
                          {coachee?.full_name || refName}{' '}
                          <span className="text-stone-500">{email ? `<${email}>` : (formData.lang === 'DE' ? '(keine E-Mail)' : '(no email)')}</span>
                          {alreadyClosed && <span className="ml-1 text-stone-400">{formData.lang === 'DE' ? '(bereits gesendet)' : '(already sent)'}</span>}
                        </p>
                      );
                    })}
                    {formData.meta.rc && (
                      <p><span className="font-semibold text-stone-700">CC:</span> {formData.meta.rc}</p>
                    )}
                  </div>
                ) : (
                  <div className="bg-stone-50 rounded-lg p-3 text-xs space-y-1">
                    <p><span className="font-semibold text-stone-700">{formData.lang === 'DE' ? 'An' : 'To'}:</span>{' '}
                      {observedCoacheeInfo.fullName || formData.meta.srName}{' '}
                      <span className="text-stone-500">{observedCoacheeEmail ? `<${observedCoacheeEmail}>` : (formData.lang === 'DE' ? '(keine E-Mail)' : '(no email)')}</span>
                    </p>
                    {formData.meta.rc && (
                      <p><span className="font-semibold text-stone-700">CC:</span> {formData.meta.rc}</p>
                    )}
                  </div>
                )}
                {/* Asked again here, where it is about to matter: the switch at
                    the top right of the form is easy to leave on DE, and the
                    referee then gets a PDF they do not read (2026-10-22). */}
                {(() => {
                  const role = sendRole ?? formData.role;
                  const stored = formForRole(role);
                  if (!stored) return null;
                  const chosen = stored.formData.results.refereeLang === 'EN' ? 'EN' : 'DE';
                  return (
                    <div
                      role="group"
                      aria-label={formData.lang === 'DE' ? 'SR spricht' : 'Referee speaks'}
                      data-testid="confirm-referee-lang"
                      className="bg-stone-50 rounded-lg p-3 text-xs flex items-center justify-between gap-3"
                    >
                      <span className="min-w-0">
                        <span className="block font-semibold text-stone-700">
                          {formData.lang === 'DE' ? 'SR spricht' : 'Referee speaks'}
                          {dualMode && <span className="font-normal text-stone-400"> ({role})</span>}
                        </span>
                        <span className="block text-stone-500">{formData.lang === 'DE' ? 'Sprache des PDF' : 'Language of the PDF'}</span>
                      </span>
                      <div className="flex shrink-0 overflow-hidden rounded border border-stone-300">
                        {(['DE', 'EN'] as const).map((l) => (
                          <button
                            key={l}
                            type="button"
                            aria-pressed={chosen === l}
                            onClick={() => setRefereeLangFor(role, l)}
                            className={cn('h-9 px-4 text-xs font-bold transition-colors', chosen === l ? SELECTED_RESULT : 'bg-white text-stone-600 hover:bg-stone-100')}
                          >
                            {l}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })()}
                {/* What rides along, named — the one moment to notice that the
                    7 MB rulebook is still ticked from a debrief about a
                    double contact. In dual mode each role has its own list;
                    the one on screen is what this dialog can see, and the
                    stashed role's travels with its stashed form. */}
                {(() => {
                  const enclosed = (formData.attachedDocs || [])
                    .map((id) => ATTACHABLE_DOCS.find((doc) => doc.id === id))
                    .filter((doc): doc is UsefulDoc => !!doc);
                  if (enclosed.length === 0) return null;
                  return (
                    <div className="bg-stone-50 rounded-lg p-3 text-xs" data-testid="confirm-enclosures">
                      <p className="font-semibold text-stone-700 mb-1 flex items-center gap-1.5">
                        <Paperclip size={12} />
                        {formData.lang === 'DE' ? 'Beilagen' : 'Enclosures'}
                        {dualMode && <span className="font-normal text-stone-400">({formData.role})</span>}
                      </p>
                      <ul className="space-y-0.5 text-stone-600">
                        {enclosed.map((doc) => <li key={doc.id}>· {doc[formData.lang].title}</li>)}
                      </ul>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <p className="text-sm text-stone-600 mb-6">
                {formData.lang === 'DE'
                  ? (gameHas2SR
                    ? 'Bewertungen, Bemerkungen, beide Unterschriften und das Formular für die andere Rolle werden gelöscht. Spieldaten (Spiel-Nr., Teams, Datum) bleiben erhalten.'
                    : 'Bewertungen, Bemerkungen und die Unterschriften werden gelöscht. Spieldaten (Spiel-Nr., Teams, Datum) bleiben erhalten.')
                  : (gameHas2SR
                    ? 'Ratings, remarks, both signatures and the other referee’s form will be cleared. Game data (match no., teams, date) is kept.'
                    : 'Ratings, remarks and the signatures will be cleared. Game data (match no., teams, date) is kept.')}
              </p>
            )}
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowConfirmModal(null)}
                className="px-4 py-2 text-sm rounded-lg border border-stone-300 hover:bg-stone-50 transition-colors"
              >
                {formData.lang === 'DE' ? 'Abbrechen' : 'Cancel'}
              </button>
              <button
                onClick={() => {
                  if (showConfirmModal === 'save') {
                    setShowConfirmModal(null);
                    void handleSaveFeedback();
                  } else {
                    doResetForm();
                  }
                }}
                className={cn(
                  "px-4 py-2 text-sm rounded-lg font-medium transition-colors",
                  showConfirmModal === 'save'
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : "bg-red-600 text-white hover:bg-red-700"
                )}
              >
                {showConfirmModal === 'save'
                  ? (formData.lang === 'DE' ? 'Speichern' : 'Save')
                  : (formData.lang === 'DE' ? 'Zurücksetzen' : 'Reset')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Signature dialog — the markup and the close policy are in
          SignatureDialog.tsx; which form it signs and its draft are here. */}
      {sigModalOpen && sigFor && (() => {
        const de = formData.lang === 'DE';
        const relay: SignatureRelay = isDemoMode() ? { kind: 'demo' }
          : sigRelayFailed ? { kind: 'offline' }
          : !sigSlug ? { kind: 'loading' }
          : { kind: 'ready', url: signUrlFor(sigSlug), canShare: canShareLink, shareLabel: canShareLink ? t.sigShareLink : t.sigCopyLink, hint: t.sigLinkHint, onShare: () => void shareSignatureLink(sigSlug) };
        // Taken off this form with Entfernen, the coach's kept signature is one
        // tap away again instead of only by signing anew.
        const rememberedOffer = sigFor.target === 'rc' && !formData.rcSignature && savedRcSig.enabled && !!savedRcSig.data && rcSigDropped.has(sigFor.gameId)
          ? {
            image: savedRcSig.data,
            onUse: () => {
              const gameId = sigFor.gameId;
              setRcSigDropped((prev) => { const next = new Set(prev); next.delete(gameId); return next; });
              discardSignature();
            },
          }
          : null;
        return (
          <SignatureDialog
            // A new mount per form, so "read once, at mount" holds by construction.
            key={sigFor.key}
            lang={formData.lang}
            title={sigFor.target === 'rc'
              ? (de ? 'Unterschrift Referee Coach' : 'Referee Coach signature')
              : (de ? 'Unterschrift Schiedsrichter' : 'Referee signature')}
            initialStrokes={sigFor.draft}
            onDraftChange={(strokes) => {
              if (strokes.length) sigDraftsRef.current.set(sigFor.key, strokes);
              else sigDraftsRef.current.delete(sigFor.key);
            }}
            onSave={saveSignatureHere}
            onDiscard={discardSignature}
            remembered={rememberedOffer}
            // The server keeps the coach's signature when a report is filed,
            // unless remembering is off (keepRcSignature in server/index.ts).
            // Not in the demo, which files nothing.
            keptOnceSent={sigFor.target === 'rc' && !!rcAuth.rcId && !isDemoMode() && savedRcSig.enabled}
            relay={relay}
          />
        );
      })()}

      {readerDoc && (
        <Suspense fallback={(
          <div className="fixed inset-0 z-[60] grid place-items-center bg-stone-900/90 text-stone-100 no-print">
            <Loader2 size={22} className="animate-spin" />
          </div>
        )}>
          <PdfReader
            url={docSourceUrl(readerDoc)}
            title={readerDoc[formData.lang].title}
            originalHref={docLinkUrl(readerDoc)}
            lang={formData.lang}
            onClose={() => { setReaderDoc(null); setReaderJump(null); }}
            initialQuery={readerJump?.query}
            initialPage={readerJump?.page}
            rememberAs={readerDoc.id}
            covered={padOpen}
          />
        </Suspense>
      )}

      {showCalendarModal && (
        <div onClick={() => setShowCalendarModal(false)} className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 no-print">
          <div onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-5 max-h-[85vh] overflow-auto">
            <div className="flex items-start justify-between mb-3">
              <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <CalendarDays size={17} className="text-red-600" />
                {formData.lang === 'DE' ? 'Kalender-Abo' : 'Calendar subscription'}
              </h3>
              <button onClick={() => setShowCalendarModal(false)} aria-label="Close" className="text-stone-400 hover:text-stone-600 text-2xl leading-none -mt-1 -mr-1 px-1">&times;</button>
            </div>

            <p className="text-sm text-stone-600 mb-4">
              {formData.lang === 'DE'
                ? 'Deine übernommenen Spiele – vergangene und künftige – in deinem eigenen Kalender. Der Link bleibt gültig; neu übernommene Spiele erscheinen von selbst.'
                : 'The games you have taken, past and future, in the calendar you already use. The link stays valid; games you take later show up on their own.'}
            </p>

            {icalError && (
              <p className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">{icalError}</p>
            )}

            {!icalInfo && !icalError && (
              // The link box and its buttons, held open until the link arrives.
              <div className="space-y-2" role="status" aria-busy="true">
                <Skeleton className="h-10 rounded-lg" />
                <div className="flex gap-2"><Skeleton className="h-9 w-28 rounded-lg" /><Skeleton className="h-9 w-28 rounded-lg" /></div>
              </div>
            )}

            {icalInfo && (
              <div className="flex flex-col gap-3">
                {/* Off by default, and red rather than quiet, because turning it
                    on is the one choice here with a consequence: the coach's
                    ordinary referee calendar already carries these games, so
                    two subscriptions would show the same evening twice. Said
                    plainly under the switch rather than left to be discovered. */}
                <div className={cn(
                  'rounded-xl border p-3 transition-colors',
                  icalInfo.srGames ? 'border-red-300 bg-red-50/70' : 'border-stone-200 bg-stone-50',
                )}>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={icalInfo.srGames}
                    disabled={icalSrBusy}
                    onClick={() => void toggleIcalSrGames(!icalInfo.srGames)}
                    className="flex w-full items-center gap-3 text-left disabled:opacity-60"
                  >
                    <span className={cn(
                      'relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors',
                      icalInfo.srGames ? 'bg-red-600' : 'bg-stone-300',
                    )}>
                      <span className={cn(
                        'mt-0.5 inline-block h-4 w-4 rounded-full bg-white shadow transition-transform',
                        icalInfo.srGames ? 'translate-x-4.5' : 'translate-x-0.5',
                      )} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn(
                        'block text-sm font-semibold',
                        icalInfo.srGames ? 'text-red-800' : 'text-stone-700',
                      )}>
                        {formData.lang === 'DE' ? 'Eigene SR-Spiele mitnehmen' : 'Include my own SR games'}
                        {icalInfo.srCount > 0 && (
                          <span className="ml-1.5 font-normal tabular-nums opacity-70">
                            {icalInfo.srGames ? `(${icalInfo.srCount})` : `(+${icalInfo.srCount})`}
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block text-[11px] leading-snug text-stone-500">
                        {formData.lang === 'DE'
                          ? 'Standardmässig aus: diese Spiele stehen bereits in deinem normalen Schiedsrichter-Kalender, und zweimal dasselbe im Kalender hilft niemandem.'
                          : 'Off by default: these games are already in your ordinary referee calendar, and the same evening twice helps nobody.'}
                      </span>
                    </span>
                    {icalSrBusy && <Loader2 size={14} className="shrink-0 animate-spin text-stone-400" />}
                  </button>
                </div>

                <a
                  href={icalInfo.webcalUrl}
                  className="h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
                >
                  <CalendarPlus size={16} />
                  {formData.lang === 'DE' ? 'Zum Kalender hinzufügen' : 'Add to calendar'}
                </a>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wide text-stone-500 mb-1">
                    {formData.lang === 'DE' ? 'Oder Link kopieren' : 'Or copy the link'}
                  </label>
                  <div className="flex gap-2">
                    <input
                      readOnly
                      value={icalInfo.url}
                      onFocus={(e) => e.currentTarget.select()}
                      className="min-w-0 flex-1 h-9 rounded-lg border border-stone-200 bg-stone-50 px-2.5 font-mono text-[11px] text-stone-600"
                    />
                    <button
                      onClick={() => void copyIcalUrl()}
                      className="h-9 shrink-0 inline-flex items-center gap-1.5 px-3 rounded-lg border border-stone-200 bg-stone-50 text-xs font-medium text-stone-600 hover:bg-stone-100 transition-colors"
                    >
                      {icalCopied ? <ClipboardCheck size={14} className="text-green-600" /> : <Copy size={14} />}
                      {/* Not t.copied — that one is a full sentence, and this
                          is a button that has to stay next to the field. */}
                      {icalCopied ? (formData.lang === 'DE' ? 'Kopiert' : 'Copied') : t.copy}
                    </button>
                  </div>
                </div>

                {/* New tab, not this one: the response is a download that the
                    browser hands off without navigating, but if the feed ever
                    answers with an error instead, a half-filled feedback form
                    must not be the thing that gets unloaded. A cross-origin
                    `download` attribute is ignored, so the attachment header on
                    the response is what actually makes this a file. */}
                <a
                  href={icalInfo.downloadUrl}
                  target="_blank"
                  rel="noopener"
                  className="h-10 inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 text-sm font-medium text-stone-700 hover:bg-stone-50 transition-colors"
                >
                  <Download size={15} />
                  {formData.lang === 'DE'
                    ? `Alle ${icalInfo.count} Spiele als .ics herunterladen`
                    : `Download all ${icalInfo.count} games as .ics`}
                </a>

                {/* The link is the whole credential — anyone holding it reads
                    this calendar, with no login. This is how you take it back
                    if it ends up somewhere it should not be. */}
                <button
                  onClick={() => void regenerateIcalUrl()}
                  disabled={icalRotating}
                  className="h-9 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-stone-500 hover:text-stone-700 disabled:text-stone-300 transition-colors"
                >
                  {icalRotating ? <Loader2 size={13} className="animate-spin" /> : <RotateCcw size={13} />}
                  {formData.lang === 'DE' ? 'Neuen Link erzeugen' : 'Generate a new link'}
                </button>

                <div className="rounded-lg bg-stone-50 border border-stone-200 px-3 py-2.5 text-[11px] leading-relaxed text-stone-500 space-y-1.5">
                  <p>
                    {formData.lang === 'DE'
                      ? 'Wie oft dein Kalender nachschaut, bestimmt dein Kalender-Programm selbst – meist zwischen ein paar Stunden und einmal täglich. Der Link liefert immer den aktuellen Stand.'
                      : 'Your calendar app decides how often it checks back, usually somewhere between a few hours and once a day. The link always serves the current state.'}
                  </p>
                  <p>
                    {formData.lang === 'DE'
                      ? 'Die heruntergeladene .ics-Datei ist eine Momentaufnahme und aktualisiert sich nicht mehr.'
                      : 'The downloaded .ics file is a snapshot and never updates itself.'}
                  </p>
                  <p>
                    {formData.lang === 'DE'
                      ? 'Behalte den Link für dich: Wer ihn hat, sieht deine Spiele.'
                      : 'Keep the link to yourself: anyone who has it can see your games.'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* The Rückmeldung itself: one free-text field, and every other line of
          it already filled in. That is the whole difference from the Google
          form this replaces, where the coach retyped the match number, the
          league, the teams and who whistled which slot before writing a word.
          The header is read-only on purpose — it is the game record, not an
          entry field, and the server re-derives all of it anyway. */}
      {rcNoteGame && (
        <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 no-print">
          <div role="dialog" aria-modal="true" className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-stone-200">
              <h3 className="text-lg font-bold text-stone-900">{formData.lang === 'DE' ? 'Rückmeldung SR-Spiel' : 'SR-Spiel note'}</h3>
              <p className="text-xs text-stone-500 mt-1">
                {formData.lang === 'DE'
                  ? 'Für dieses Spiel wird kein Feedbackformular ausgefüllt. Die Rückmeldung geht nur an das RC-Präsidium. Weder der Schiedsrichter noch die anderen Referee Coaches lesen sie.'
                  : 'No feedback form is filled in for this game. The note goes to the RC chair alone. Neither the referee nor the other referee coaches read it.'}
              </p>
            </div>
            <dl className="px-5 py-4 grid grid-cols-3 gap-x-3 gap-y-2 text-sm border-b border-stone-200 bg-stone-50/60">
              {([
                [formData.lang === 'DE' ? 'Datum' : 'Date', shortDate(rcNoteGame.gameDate)],
                [formData.lang === 'DE' ? 'Spiel' : 'Match', `${rcNoteGame.league}${rcNoteGame.matchNo ? ` · #${rcNoteGame.matchNo}` : ''}`],
                [formData.lang === 'DE' ? 'Teams' : 'Teams', rcNoteGame.teams],
                [formData.lang === 'DE' ? 'Halle' : 'Venue', rcNoteGame.location || '—'],
                [formData.lang === 'DE' ? 'Du' : 'You', `${rcAuth.rcName ?? ''} (${rcNoteSwapped ? rcNoteGame.coacheeRole : rcNoteGame.rcRole})`],
                [formData.lang === 'DE' ? 'Coachee' : 'Coachee', `${rcNoteGame.coacheeName} (${rcNoteSwapped ? rcNoteGame.rcRole : rcNoteGame.coacheeRole})`],
                [formData.lang === 'DE' ? 'Resultat' : 'Result', rcNoteGame.result || '—'],
              ] as const).map(([label, value]) => (
                <React.Fragment key={label}>
                  <dt className="col-span-1 text-stone-500">{label}</dt>
                  <dd className="col-span-2 text-stone-800 break-words">{value}</dd>
                </React.Fragment>
              ))}
            </dl>
            <div className="p-5">
              {/* Infoschreiben 7.3. The roles above come from the fixture, which
                  is what VolleyManager still says — so this box does two jobs at
                  once: it corrects them on this note, and it is the report 7.3
                  asks the RC to send so the VM can be put right. The mail to the
                  RC-Präsidium says so explicitly. */}
              <label className="flex items-start gap-2 mb-3 text-sm text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rcNoteSwapped}
                  onChange={(e) => setRcNoteSwapped(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-stone-300 text-sky-700 focus:ring-sky-500/40"
                />
                <span>
                  {formData.lang === 'DE'
                    ? '1. und 2. SR wurden getauscht (Ziff. 7.3).'
                    : '1st and 2nd referee were swapped (section 7.3).'}
                  <span className="block text-xs text-stone-500">
                    {formData.lang === 'DE'
                      ? 'Die Rollen oben werden entsprechend korrigiert und der Tausch dem RC-Präsidium gemeldet, damit er bei Swiss Volley angepasst werden kann.'
                      : 'The roles above are corrected accordingly and the swap is reported to the RC chair, so it can be fixed at Swiss Volley.'}
                  </span>
                </span>
              </label>
              <label htmlFor="rc-note" className="block text-sm font-medium text-stone-700 mb-1.5">
                {formData.lang === 'DE' ? 'Deine Rückmeldung' : 'Your note'}
              </label>
              <textarea
                id="rc-note"
                value={rcNoteText}
                onChange={(e) => setRcNoteText(e.target.value)}
                // The server's own cap (RC_GAME_NOTE_MAX), so the box stops
                // where the route would refuse.
                maxLength={5000}
                rows={7}
                autoFocus
                placeholder={formData.lang === 'DE'
                  ? 'Was ist dir am Schiedsrichter aufgefallen? Was lief gut, woran soll er oder sie arbeiten?'
                  : 'What did you notice about the referee? What went well, what should they work on?'}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-400"
              />
              {rcNoteError && <p className="text-sm text-red-700 mt-2">{rcNoteError}</p>}
              <div className="flex items-center justify-end gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => setRcNoteGame(null)}
                  className="h-10 px-4 rounded-lg border border-stone-200 text-sm font-medium text-stone-600 hover:bg-stone-50 transition-colors"
                >
                  {formData.lang === 'DE' ? 'Abbrechen' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => void saveRcNote()}
                  disabled={rcNoteSaving || rcNoteText.trim() === ''}
                  className="h-10 px-4 rounded-lg bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 transition-colors disabled:opacity-50 inline-flex items-center gap-2"
                >
                  {rcNoteSaving && <Loader2 size={15} className="animate-spin" />}
                  {formData.lang === 'DE' ? 'Senden' : 'Send'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showEmptyFormModal && (
        <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 no-print">
          <div role="dialog" aria-modal="true" className="bg-white rounded-xl shadow-2xl w-full max-w-xs p-6">
            <h3 className="text-lg font-bold text-stone-900 mb-4">{t.emptyFormChoose}</h3>
            <div className="flex flex-col gap-2">
              {(['1SR', '2SR', 'both'] as const).map(choice => (
                <button
                  key={choice}
                  onClick={() => void handleDownloadEmptyForm(choice)}
                  className="h-10 rounded-lg bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 transition-colors"
                >
                  {choice === '1SR' ? t.emptyForm1SR : choice === '2SR' ? t.emptyForm2SR : t.emptyFormBoth}
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowEmptyFormModal(false)}
              className="mt-3 w-full h-9 rounded-lg border border-stone-300 text-sm hover:bg-stone-50 transition-colors"
            >
              {formData.lang === 'DE' ? 'Abbrechen' : 'Cancel'}
            </button>
          </div>
        </div>
      )}

      {/* The word before a take goes through — never after. "Already observed":
          the RC decides whether a second look is what they want. "Late": the
          daily reminder has passed this game by, so taking it mails the SR now,
          and that is said before it happens. Both can be true of one game. */}
      {takeNotice && (() => {
        const de = formData.lang === 'DE';
        const self = samePerson({ id: takeNotice.rcId, name: takeNotice.rcName }, { id: rcAuth.rcId ?? '', name: rcAuth.rcName ?? '' }, rcKnownIds);
        const onlyLate = takeNotice.late && takeNotice.observed.length === 0 && takeNotice.clashes.length === 0;
        const clashNear = takeNotice.clashes.some((c) => c.near);
        // Written as whole sentences per case: a coachee can be here for a
        // filed observation, for one somebody else has booked, or for both.
        const sentence = (o: { count: number; plannedBy?: string; plannedOn?: string; askedRole?: TargetRole; onRole?: TargetRole }) => {
          // A further visit wanted in the OTHER role: said beside the count,
          // since that is what makes this game the wrong one for it.
          const asked = o.askedRole && o.onRole
            ? (de
              ? ` Der letzte Bericht wünscht den weiteren Besuch als ${o.askedRole}, hier als ${o.onRole}.`
              : ` The last report asks for the further visit as ${o.askedRole}; here as ${o.onRole}.`)
            : '';
          const filed = o.count > 0
            ? (de
              ? `wurde diese Saison bereits ${o.count > 1 ? `${o.count}× ` : ''}beobachtet.${asked}`
              : `has already been observed ${o.count > 1 ? `${o.count}× ` : ''}this season.${asked}`)
            : '';
          if (!o.plannedBy) return filed;
          const when = shortDate(o.plannedOn || '');
          // "an einem ANDEREN Spiel" is the load-bearing part. The date named
          // here belongs to a different fixture, and printed beside a row dated
          // 22.09 a bare "booked for 20.10." reads as a contradiction — it was
          // misread as "somebody already took THIS game" the first time it was
          // seen in the wild.
          const booked = o.count > 0
            ? (de
              ? ` Zudem ist an einem anderen Spiel (${when}) eine Beobachtung durch ${o.plannedBy} geplant.`
              : ` Another observation is booked on a different game (${when}) by ${o.plannedBy}.`)
            : (de
              ? `hat schon eine Beobachtung an einem anderen Spiel (${when}) durch ${o.plannedBy}.`
              : `already has an observation booked on a different game (${when}) by ${o.plannedBy}.`);
          return `${filed}${booked}`;
        };
        return (
          <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 no-print">
            <div role="dialog" aria-modal="true" data-testid="take-notice" className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6">
              <h3 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                {onlyLate ? <Mail size={18} className="text-amber-500" /> : <Info size={18} className="text-amber-500" />}
                {onlyLate
                  ? (de ? `Spiel ${self ? 'übernehmen' : 'zuweisen'} und SR informieren?` : `${self ? 'Take' : 'Assign'} the game and inform the SR?`)
                  : (de ? 'Hinweis' : 'Notice')}
              </h3>
              {takeNotice.clashes.length > 0 && (
                // Amber for the same day, red when a kick-off is within two
                // hours of this one — the box takes the worst of its rows.
                <div
                  data-testid="take-notice-clash"
                  data-level={clashNear ? 'red' : 'amber'}
                  className={cn('mt-3 rounded-lg border p-3 text-sm', clashNear
                    ? 'border-red-300 bg-red-50 text-red-800'
                    : 'border-amber-300 bg-amber-50 text-amber-900')}
                >
                  <p className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle size={15} aria-hidden="true" />
                    {clashNear
                      ? (de ? 'Weniger als 2 Stunden Abstand zu deinem Termin' : 'Within 2 hours of your other appointment')
                      : (de ? 'Am selben Tag hast du schon' : 'You already have on this day')}
                  </p>
                  <ul className="mt-1.5 space-y-1">
                    {takeNotice.clashes.map((c) => (
                      <li key={`${c.kind}-${c.id}`} className={cn(c.near && clashNear && 'font-semibold')}>
                        {clockLabel(c.date)} · {c.kind === 'observation'
                          ? (de ? 'Beobachtung' : 'Observation')
                          : (de ? 'Eigenes Spiel als SR' : 'Your own game as referee')}: {c.label}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {takeNotice.observed.length > 0 && (
                <ul className="mt-3 space-y-1.5 text-sm text-stone-700">
                  {takeNotice.observed.map((o) => (
                    <li key={o.name}>
                      <span className="font-semibold">{o.name}</span> {sentence(o)}
                    </li>
                  ))}
                </ul>
              )}
              {takeNotice.late && (
                // Which game, then what happens: the automatic mail for it is
                // behind us, so this take carries its own, right now.
                <p className="mt-3 text-sm text-stone-700" data-testid="take-notice-late">
                  {de
                    ? <>Die automatische Erinnerung für <span className="font-semibold">{takeNotice.label}</span> (Vortag, 10:00) ist bereits vorbei. Beim Übernehmen werden die SR <span className="font-semibold">sofort per E-Mail</span> über das Coaching informiert{self ? ' (du erhältst eine Kopie)' : ''}.</>
                    : <>The automatic reminder for <span className="font-semibold">{takeNotice.label}</span> (10:00 the day before) has already passed. On taking it, the referees are informed about the coaching <span className="font-semibold">by e-mail straight away</span>{self ? ' (you are copied in)' : ''}.</>}
                </p>
              )}
              <p className="mt-3 text-sm text-stone-500">
                {onlyLate
                  ? (de ? 'Bist du sicher?' : 'Are you sure?')
                  : (de
                    ? `Spiel trotzdem ${self ? 'übernehmen' : 'zuweisen'}?`
                    : `${self ? 'Take' : 'Assign'} the game anyway?`)}
              </p>
              <div className="mt-5 flex gap-2">
                <button
                  onClick={() => setTakeNotice(null)}
                  className="flex-1 h-10 rounded-lg border border-stone-300 text-sm hover:bg-stone-50 transition-colors"
                >
                  {de ? 'Abbrechen' : 'Cancel'}
                </button>
                <button
                  onClick={() => {
                    void confirmTake(takeNotice);
                    setTakeNotice(null);
                  }}
                  className="flex-1 h-10 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors"
                >
                  {takeNotice.late
                    ? (de ? (self ? 'Übernehmen & informieren' : 'Zuweisen & informieren') : (self ? 'Take & inform' : 'Assign & inform'))
                    : (de ? (self ? 'Trotzdem übernehmen' : 'Trotzdem zuweisen') : (self ? 'Take anyway' : 'Assign anyway'))}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* JSON Modal */}
      {showJson && (
        <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 no-print">
          <div role="dialog" aria-modal="true" className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden">
            <div className="p-6 border-b border-stone-100 flex justify-between items-center">
              <h2 className="text-xl font-bold text-stone-900 flex items-center gap-2">
                <FileJson className="text-red-600" />
                {t.json}
              </h2>
              <button 
                onClick={() => setShowJson(false)}
                className="text-stone-400 hover:text-stone-600 transition-colors"
              >
                {t.close}
              </button>
            </div>
            <div className="p-6 overflow-auto bg-stone-50 font-mono text-xs">
              <pre className="whitespace-pre-wrap">{JSON.stringify(formData, null, 2)}</pre>
            </div>
            <div className="p-6 border-t border-stone-100 flex justify-end gap-3">
              <button 
                onClick={() => { void (async () => {
                  try {
                    await navigator.clipboard.writeText(JSON.stringify(formData, null, 2));
                    toast.success(t.copied, { lang: formData.lang });
                  } catch {
                    // Clipboard access denied (or no secure context) — say so
                    // instead of letting the rejected promise vanish.
                    toast.error(formData.lang === 'DE' ? 'Kopieren fehlgeschlagen.' : 'Copying failed.', { lang: formData.lang });
                  }
                })(); }}
                className="bg-red-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-200"
              >
                {t.copy}
              </button>
            </div>
          </div>
        </div>
      )}

      {feedbackPickerCoachee && (
        <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 no-print">
          <div role="dialog" aria-modal="true" className="bg-white rounded-xl shadow-2xl w-full max-w-2xl p-4 max-h-[80vh] flex flex-col">
            <h3 className="text-sm font-semibold text-stone-900 mb-3">
              {t.feedbackHistory}: {feedbackPickerCoachee.full_name}
            </h3>
            <div className="overflow-auto border border-stone-200 rounded">
              {coacheeFeedbacks.length === 0 ? (
                <p className="text-sm text-stone-500 p-4">{t.noFeedbacks}</p>
              ) : (
                <div className="divide-y divide-stone-100">
                  {coacheeFeedbacks.map((record) => record.redacted ? (
                    // A colleague's observation: that it happened, and the goals
                    // it set. Not a button — there is nothing to open.
                    <div key={record.id} className="px-4 py-3 bg-sky-50/40" data-testid="history-redacted">
                      <div className="text-sm font-semibold text-stone-900">
                        {recordGameLabel(record) || '-'}
                      </div>
                      <div className="text-xs text-stone-500 mt-1">
                        {record.submitted_at || '-'} | {t.rcShort}: {record.rc_name || '-'} | {record.role_assessed || '-'}
                      </div>
                      <div className="text-[11px] text-sky-800 mt-2">{t.historyGoalsOnly}</div>
                      <div className="text-[11px] uppercase tracking-wider text-sky-800 font-semibold mt-1.5">{t.goalsNext}</div>
                      {richToPlain(record.goals || '').trim()
                        ? <RichView value={record.goals || ''} className="text-sm text-stone-800 mt-0.5" />
                        : <div className="text-sm text-stone-500 mt-0.5">{t.historyNoGoals}</div>}
                    </div>
                  ) : (
                    <div key={record.id} className={cn('flex items-stretch hover:bg-stone-50 transition-colors', record.colleague && 'bg-sky-50/40')}>
                      <button
                        onClick={() => openFeedbackRecord(record)}
                        className="flex-1 min-w-0 text-left px-4 py-3"
                        data-testid={record.colleague ? 'history-colleague' : undefined}
                      >
                        <div className="text-sm font-semibold text-stone-900">
                          {recordGameLabel(record) || '-'}
                        </div>
                        <div className="text-xs text-stone-500 mt-1">
                          {record.submitted_at || '-'} | {t.rcShort}: {record.rc_name || '-'} | {record.role_assessed || '-'}
                        </div>
                        {/* A colleague's report, whole since 19.11.2026 (the chair:
                            "the full form"): it opens read-only, with no reopen,
                            no PDF and no note to the chair. */}
                        {record.colleague && <div className="text-[11px] text-sky-800 mt-1.5">{t.historyColleague(record.rc_name || '')}</div>}
                      </button>
                      {/* The filed document itself, without opening the record —
                          the coach's own only: the server refuses a colleague's. */}
                      {!isDemoMode() && !record.colleague && (
                        <button
                          onClick={() => void openSentPdf(record.id)}
                          disabled={sentPdfBusy === record.id}
                          aria-label={t.sentPdf}
                          title={t.sentPdf}
                          data-testid="history-sent-pdf"
                          className="shrink-0 px-3 my-2 mr-2 rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-100 disabled:opacity-60 transition-colors inline-flex items-center gap-1.5 text-xs font-medium"
                        >
                          {sentPdfBusy === record.id ? <Loader2 size={14} className="animate-spin" /> : <ExternalLink size={14} />}
                          <span className="hidden sm:inline">PDF</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button
              onClick={() => setFeedbackPickerCoachee(null)}
              className="mt-3 h-9 rounded border border-stone-300 hover:bg-stone-50 text-xs"
            >
              {t.closeMenu}
            </button>
          </div>
        </div>
      )}

      {/* Manual observation upload modal */}
      {manualUploadCoachee && (
        <ManualUploadModal
          coachee={manualUploadCoachee}
          // This season's rows, like every other picker: the raw list holds a
          // row per season per person, so anyone imported twice was offered
          // twice, next to people who are no longer coachees at all.
          coachees={coachees.filter((c) => isInSeason(c, seasonStartYear))}
          rcPeople={rcPeople}
          fixedRcName={rcAuth.rcName}
          lang={formData.lang}
          notice={manualUploadNotice}
          // A success with a warning in brackets is still a success.
          noticeIsError={Boolean(manualUploadNotice) && !manualUploadNotice.startsWith(t.manualUploadSuccess) && !manualUploadNotice.startsWith(t.saveOkNoEmail)}
          submitting={manualUploadSubmitting}
          onSubmit={handleManualUploadSubmit}
          onClose={() => { setManualUploadCoachee(null); setManualUploadNotice(''); }}
        />
      )}
      {/* How old the two VolleyManager reads are. This sat on the Home section
          header and again above the games list, where it read as a property of
          the list under it. It is not: it describes the whole app's data, it
          never changes while you work, and it is the kind of thing you go
          LOOKING for — which is the footer's job, next to the build stamp.
          Still exact, and still a warning: each clock turns amber on its own
          schedule (a day is normal for the nightly games sync, three hours is
          already several missed runs for the hourly börse poll), because three
          VolleyManager roles answer the börse 200 with the WRONG row count —
          one of them zero — so a drifted role reads as "no games at risk". */}
      <p className="mx-auto mt-6 text-center no-print">
        <SyncFreshness games={freshness?.games} lang={formData.lang} />
      </p>
      <p className="mx-auto mt-1 pb-2 text-center text-[10px] text-stone-400 no-print">
        v{APP_VERSION} · Build {BUILD_INFO}
        {/* The loading spinner's ball and whistle are Game Icons artwork, which
            is CC BY 3.0 — the licence requires the credit to be visible, so it
            rides with the build stamp rather than hiding behind a menu. It goes
            when those icons go, and not before. See components/AppSpinner.tsx. */}
        <span className="mx-1.5">·</span>
        {formData.lang === 'DE' ? 'Symbole' : 'Icons'}{' '}
        <a
          href="https://game-icons.net/"
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-stone-300 hover:text-stone-600"
        >Game Icons</a>{' '}
        <a
          href="https://creativecommons.org/licenses/by/3.0/"
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-stone-300 hover:text-stone-600"
        >CC BY 3.0</a>
      </p>
    </div>
  );
}

/* ── Manual Upload Modal ── */
// Grade picker for the manual-upload form. Buttons instead of a <select>, so a
// grade is one tap instead of a 16-entry list covering the screen; the value
// still reaches the form via a hidden input, so FormData is unchanged.
function RatingPicker({ name, options, allowNA }: { name: string; options: readonly string[]; allowNA: boolean }) {
  const [value, setValue] = useState('');
  const pick = (v: string) => setValue((cur) => (cur === v ? '' : v)); // tap again to clear
  // Turning the +/- toggle off drops A+/A-/… from `options`, but the hidden
  // input kept the old grade — the form then submitted a rating the UI showed
  // as unselected. Clear anything no longer offered (N/A stays valid when
  // allowed even though it is not in `options`).
  useEffect(() => {
    if (value && value !== 'N/A' && !options.includes(value)) setValue('');
    if (value === 'N/A' && !allowNA) setValue('');
  }, [options, allowNA, value]);
  const btn = (v: string, selectedClass: string) => (
    <button
      key={v}
      type="button"
      onClick={() => pick(v)}
      aria-pressed={value === v}
      className={cn(
        'h-8 min-w-[2.1rem] px-1.5 rounded border text-xs font-bold transition-colors',
        value === v ? cn(selectedClass, 'border-transparent') : 'bg-white border-stone-300 text-stone-600 hover:bg-stone-100',
      )}
    >
      {v}
    </button>
  );
  return (
    <>
      <input type="hidden" name={name} value={value} />
      <div className="flex flex-wrap gap-1">
        {options.map((r) => btn(r, RATING_COLORS[r[0]] ?? 'bg-stone-800 text-white'))}
        {allowNA && btn('N/A', RATING_COLORS['N/A'])}
      </div>
    </>
  );
}

function ManualUploadModal({ coachee, coachees, rcPeople, fixedRcName, lang, notice, noticeIsError, submitting, onSubmit, onClose }: {
  coachee: Coachee;
  coachees: Coachee[];
  rcPeople: RefereeCoachPerson[];
  fixedRcName: string | null;
  lang: 'DE' | 'EN';
  notice: string;
  noticeIsError: boolean;
  submitting: boolean;
  onSubmit: (form: HTMLFormElement) => void;
  onClose: () => void;
}) {
  const t = UI_STRINGS[lang] || UI_STRINGS.DE;
  const [role, setRole] = useState<'1. SR' | '2. SR'>('1. SR');
  // Coachee groups are stored joined with "/" ("Befördert/2. SR"), so splitting
  // on "," left whole combinations in the picker — you got one button per
  // observed COMBINATION instead of one per group. Split on "/" instead, but
  // keep season suffixes ("Neu-SR 2025/26") intact.
  // The same split as the chips below, or nothing is preselected and the raw
  // combined token is what gets filed.
  const [selectedGroups, setSelectedGroups] = useState<string[]>(
    () => splitCoacheeGroups(coachee.groups)
  );
  const [usePlusMinus, setUsePlusMinus] = useState(false);

  // Always offer the canonical list too, so a group is pickable even if nobody
  // has it yet.
  const allGroups = useMemo(() => {
    // Both Neu-SR cohorts, generated from the season: 4.4.3's second-year group
    // is on nobody right now, so the union below would never offer it and the
    // one cohort the Infoschreiben defines separately was unreachable.
    // The season this coachee's row belongs to — the modal has no app-level
    // season, and the row it is editing is the right answer anyway.
    const set = new Set<string>([...COACHEE_GROUP_OPTIONS, ...newSrGroupOptions(coachee.season ?? currentSeason())]);
    coachees.forEach(c => splitCoacheeGroups(c.groups).forEach(g => set.add(g)));
    return Array.from(set).sort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coachees, coachee.season]);

  // Derive unique levels from all coachees (level - stage format, raw values)
  const allLevels = useMemo(() => {
    const set = new Set<string>();
    coachees.forEach(c => { const v = metaNiveau(c); if (v) set.add(v); });
    return Array.from(set).sort();
  }, [coachees]);

  const defaultLevel = metaNiveau(coachee);

  const sections = role === '1. SR' ? SECTIONS_1SR_DE : SECTIONS_2SR_DE;

  const ratingOptions = usePlusMinus
    ? ['A+','A','A-','B+','B','B-','C+','C','C-','D+','D','D-','E+','E','E-']
    : RATINGS;

  const toggleGroup = (g: string) => {
    setSelectedGroups(prev => prev.includes(g) ? prev.filter(x => x !== g) : [...prev, g]);
  };
  // Shown next to our own "Datei wählen" button (the native control is hidden).
  const [fileName, setFileName] = useState('');

  return (
    <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 no-print">
      <div role="dialog" aria-modal="true" className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="p-4 border-b border-stone-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-stone-900">
            {t.manualUploadTitle}: {coachee.full_name}
          </h3>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 text-lg leading-none">&times;</button>
        </div>
        <form
          className="overflow-auto p-4 space-y-4 text-sm"
          onSubmit={(e) => { e.preventDefault(); void onSubmit(e.currentTarget); }}
        >
          {/* Hidden field for gruppe (populated from checkboxes) */}
          {/* "/" is the storage convention everywhere else; ", " here produced a
              third spelling of the same combination in the filed record. */}
          <input type="hidden" name="gruppe" value={selectedGroups.join('/')} />

          {/* Rolle + Spiel-Nr. */}
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-stone-500 uppercase">{t.muRole}</span>
              <select name="role" value={role} onChange={e => setRole(e.target.value as '1. SR' | '2. SR')} className="h-9 rounded border border-stone-300 px-2 text-sm">
                <option value="1. SR">1. SR</option>
                <option value="2. SR">2. SR</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-stone-500 uppercase">{t.muMatchNo}</span>
              <input name="spielNr" type="number" className="h-9 rounded border border-stone-300 px-2 text-sm [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" />
            </label>
          </div>

          {/* Liga + Datum */}
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-stone-500 uppercase">{t.muLeague}</span>
              <input name="liga" type="text" className="h-9 rounded border border-stone-300 px-2 text-sm" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-stone-500 uppercase">{t.muDate}</span>
              <input name="datum" type="date" defaultValue={new Date().toISOString().split('T')[0]} className="h-9 rounded border border-stone-300 px-2 text-sm" />
            </label>
          </div>

          {/* Ort + Mannschaften */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-stone-500 uppercase">{t.muVenue}</span>
              <input name="ort" type="text" className="h-9 rounded border border-stone-300 px-2 text-sm" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-stone-500 uppercase">{t.muTeams}</span>
              <input name="mannschaften" type="text" className="h-9 rounded border border-stone-300 px-2 text-sm" />
            </label>
          </div>

          {/* Ergebnis: Sätze + Punkte */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-stone-500 uppercase">{t.muResultSets}</span>
              <input name="ergebnisSets" type="text" placeholder="3:1" className="h-9 rounded border border-stone-300 px-2 text-sm" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-stone-500 uppercase">{t.muResultPoints}</span>
              <input name="ergebnisPoints" type="text" placeholder="25:20, 22:25, 25:18, 25:23" className="h-9 rounded border border-stone-300 px-2 text-sm" />
            </label>
          </div>

          {/* SR-Name + SR-Niveau */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-stone-500 uppercase">{t.muRefName}</span>
              {/* By record id, not by name: two rows can spell one name, and
                  the id is what carries the SV number to the server's guard. */}
              <select name="srCoacheeId" defaultValue={coachee.id} className="h-9 rounded border border-stone-300 px-2 text-sm">
                {coachees.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-stone-500 uppercase">{t.muRefLevel}</span>
              <select name="srNiveau" defaultValue={defaultLevel} className="h-9 rounded border border-stone-300 px-2 text-sm">
                <option value="">—</option>
                {allLevels.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </label>
          </div>

          {/* Referee Coach + Gruppe */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-stone-500 uppercase">{t.muRc}</span>
              {fixedRcName ? (
                <>
                  <input type="hidden" name="rc" value={fixedRcName} />
                  <span className="h-9 flex items-center rounded border border-stone-200 bg-stone-50 px-2 text-sm text-stone-700">{fixedRcName}</span>
                </>
              ) : (
                <select name="rcId" defaultValue="" className="h-9 rounded border border-stone-300 px-2 text-sm">
                  <option value="">—</option>
                  {/* The option is the coach's id; the name on the report is
                      read back off the roster row, so it is always that
                      coach's own spelling and never a namesake's. */}
                  {[...rcPeople]
                    .sort((a, b) => bySurname({ full_name: a.fullName }, { full_name: b.fullName }))
                    .map(p => (
                      <option key={p.id} value={p.id}>{surnameFirstLabel({ full_name: p.fullName })}</option>
                    ))}
                </select>
              )}
            </label>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-stone-500 uppercase">{t.muGroup}</span>
              <div className="flex flex-wrap gap-1.5 min-h-[36px] p-1.5 rounded border border-stone-300">
                {allGroups.map(g => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleGroup(g)}
                    className={cn(
                      "px-2 py-0.5 rounded text-xs border transition-colors",
                      selectedGroups.includes(g)
                        ? "bg-red-600 text-white border-red-600"
                        : "bg-white text-stone-600 border-stone-300 hover:border-stone-400"
                    )}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* +/- toggle for grades */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setUsePlusMinus(!usePlusMinus)}
              className={cn(
                "px-3 py-1 rounded text-xs border transition-colors",
                usePlusMinus
                  ? "bg-red-600 text-white border-red-600"
                  : "bg-white text-stone-600 border-stone-300"
              )}
            >
              {t.muPlusMinus}
            </button>
            <span className="text-xs text-stone-400">{usePlusMinus ? t.muPlusMinusOn : t.muPlusMinusOff}</span>
          </div>

          {/* Assessment sections */}
          {sections.map((section) => (
            <div key={section.title}>
              <p className="text-xs font-bold text-stone-700 mb-1">{section.title}</p>
              <div className="space-y-1">
                {section.items.map((item) => (
                  <div key={item.id} className="py-1.5 border-b border-stone-100 last:border-b-0">
                    {/* Criterion first, grades as tap targets underneath: the old
                        14px select opened a 16-entry list over the whole screen. */}
                    <p className="text-xs text-stone-700 leading-snug mb-1.5">{item.label}</p>
                    <RatingPicker
                      name={`rating-${item.id}`}
                      options={ratingOptions}
                      allowNA={NA_ELIGIBLE_IDS.has(item.id)}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* Bottom fields */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-stone-500 uppercase">{t.muGameLevel}</span>
              <select name="spielniveau" defaultValue="" className="h-9 rounded border border-stone-300 px-2 text-sm">
                <option value="" disabled>—</option>
                <option value="leicht">{t.muEasy}</option>
                <option value="normal">{t.muNormal}</option>
                <option value="schwierig">{t.muHard}</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-stone-500 uppercase">{t.muMotivation}</span>
              <select name="motivation" defaultValue="" className="h-9 rounded border border-stone-300 px-2 text-sm">
                <option value="" disabled>—</option>
                <option value="up">↑</option>
                <option value="check">✓</option>
                <option value="down">↓</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-stone-500 uppercase">{t.muOutlook}</span>
              <select name="einstufung" defaultValue="" className="h-9 rounded border border-stone-300 px-2 text-sm">
                <option value="" disabled>—</option>
                <option value="up">↑</option>
                <option value="check">✓</option>
                <option value="down">↓</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-stone-500 uppercase">{t.muSecondVisit}</span>
              <select name="secondBesuch" defaultValue="" className="h-9 rounded border border-stone-300 px-2 text-sm">
                <option value="" disabled>—</option>
                <option value="Y">{t.muYes}</option>
                <option value="N">{t.muNo}</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-stone-500 uppercase">{t.muRefGoal}</span>
              <select name="srZiel" defaultValue="" className="h-9 rounded border border-stone-300 px-2 text-sm">
                <option value="" disabled>—</option>
                {SR_ZIEL_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
              </select>
            </label>
          </div>

          {/* Same divisions as the main feedback form — the manual form only had
              a single "Bemerkungen" box, so those sections were lost on upload. */}
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-stone-500 uppercase">{t.muHighlights}</span>
            <textarea name="highlights" rows={2} className="rounded border border-stone-300 px-2 py-1 text-sm resize-y" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-stone-500 uppercase">{t.muImprovements}</span>
            <textarea name="improvements" rows={2} className="rounded border border-stone-300 px-2 py-1 text-sm resize-y" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-stone-500 uppercase">{t.muGoals}</span>
            <textarea name="goals" rows={2} className="rounded border border-stone-300 px-2 py-1 text-sm resize-y" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-stone-500 uppercase">{t.muRemarks}</span>
            <textarea name="bemerkungen" rows={3} className="rounded border border-stone-300 px-2 py-1 text-sm resize-y" />
          </label>

          {/* The native file input renders "Choose file / No file chosen" in the
              BROWSER's language — that's the English sitting in this German
              form. Hide it and drive it from our own labelled button instead. */}
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-stone-500 uppercase">{t.manualUploadFile}</span>
            <label className="flex items-center gap-3 cursor-pointer">
              <span className="shrink-0 inline-flex items-center gap-1.5 h-9 px-3 rounded border border-stone-300 bg-white text-sm font-medium text-stone-700 hover:bg-stone-50 transition-colors">
                <Upload size={14} /> {t.muChooseFile}
              </span>
              <span className={cn('text-sm truncate', fileName ? 'text-stone-700' : 'text-stone-400')}>
                {fileName || t.muNoFile}
              </span>
              <input
                name="formFile"
                type="file"
                accept=".pdf,image/*"
                className="sr-only"
                onChange={(e) => setFileName(e.target.files?.[0]?.name ?? '')}
              />
            </label>
          </div>

          {/* Notice */}
          {notice && (
            <p className={cn("text-sm font-medium", noticeIsError ? "text-red-600" : "text-green-600")}>
              {notice}
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full h-10 rounded bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 text-sm font-medium flex items-center justify-center gap-2"
          >
            {submitting ? t.muUploading : <><Send size={14} /> {t.manualUploadSubmit}</>}
          </button>
        </form>
      </div>
    </div>
  );
}

function MetaField({ label, value, onChange, type = "text", className = "", readOnly = false }: { label: string, value: string, onChange: (v: string) => void, type?: string, className?: string, readOnly?: boolean }) {
  // Associate the label with the input so a screen reader announces the field's
  // name; without htmlFor/id it read the box as an unlabelled edit field.
  const id = useId();
  return (
    <div className={cn("border-r border-b border-stone-900 p-1.5 flex flex-col min-h-[48px]", className)}>
      <label htmlFor={id} className="block text-[8px] uppercase font-black text-stone-400 leading-none mb-1">{label}</label>
      <input
        id={id}
        type={type}
        className={cn("outline-none text-xs font-medium bg-transparent w-full", readOnly && "text-stone-500")}
        value={value}
        onChange={e => onChange(e.target.value)}
        readOnly={readOnly}
      />
    </div>
  );
}

/** "VBC Züri Unterland - Volley Näfels II" as its two halves, or nothing.
 *
 *  Only an unambiguous split counts: a dash with spaces around it is how both
 *  the form and the sync write the pairing, while a team called "Bern-Muri"
 *  must not become two teams. */
function splitTeams(teams: string): [string, string] | null {
  const parts = String(teams ?? '').split(/\s+[-–—]\s+/);
  if (parts.length !== 2) return null;
  const [home, away] = parts.map((p) => p.trim());
  return home && away ? [home, away] : null;
}

function ResultField({ label, value, onChange, teams = '', readOnly = false, onUnlock, lang, className = "", missing = false }: { label: string; value: string; onChange: (v: string) => void; teams?: string; readOnly?: boolean; onUnlock?: () => void; lang: 'DE' | 'EN'; className?: string; missing?: boolean }) {
  // parseResult reads both the "3:1 | 25:20, …" this field writes and the
  // "3:1 (25:20 / …)" the VolleyManager sync writes — every synced game uses
  // the latter, whose set scores the old split-on-"|" parser dropped silently.
  const parsed = parseResult(value);
  // Only the final result is required; set points are optional (2026-10-09).
  // So the score is typed into its two boxes — until a set is filled in, and
  // from then on it is counted from the sets, so the two can never contradict
  // each other (a 3:0 with a set the winner lost used to be typeable).
  const tally = tallyFromSets(parsed.sets);
  const derived = parsed.sets.some(isSetComplete);
  // While a set is half typed and no score was typed, the string still needs a
  // first pair — it is what tells the score from the sets — and carries "0:0".
  // That is a placeholder, not a result anybody entered: the boxes stay empty.
  const placeholder = parsed.sets.length > 0 && parsed.home === '0' && parsed.away === '0';
  const home = derived ? String(tally.home) : placeholder ? '' : parsed.home;
  const away = derived ? String(tally.away) : placeholder ? '' : parsed.away;
  const write = (h: string, a: string, setsToStore: SetScore[]) =>
    onChange(setsToStore.length > 0 && !h && !a ? formatResult('0', '0', setsToStore) : formatResult(h, a, setsToStore));
  const decided = isMatchDecided(tally, parsed.sets);
  const completed = parsed.sets.filter(isSetComplete).length;
  // One set to start; finishing a set opens the next, up to the fifth, and the
  // match being won closes the rest. 2:2 opens the decider, 3:1 does not.
  const rows = readOnly || decided
    ? Math.max(parsed.sets.length, completed)
    : Math.min(5, Math.max(completed + 1, parsed.sets.length));
  const sets = Array.from({ length: rows }, (_, i) => ({
    h: (parsed.sets[i]?.h ?? '').slice(0, 2),
    a: (parsed.sets[i]?.a ?? '').slice(0, 2),
  }));
  // Only complain once something is actually filled in, and never about the
  // sets still to come — that is the normal state halfway through entry.
  const pending = /^(Bitte alle|Please enter all|Bitte das Endergebnis|Please enter the final result)/;
  // A set is checked the moment both its numbers are there: 12:23 is not a set
  // anybody played, and saying so while it is being typed is the whole point.
  // A score COUNTED from the sets reads "1:1 is not possible" before the third
  // set is won — true, and useless, and it was the only thing this field said
  // for the entire time a score was being entered. So a counted score is asked
  // for once the match is decided; a typed one once both its boxes are filled.
  const setIssue = findSetError(sets, lang);
  const scoreOnly = !derived && parsed.sets.length === 0 && home !== '' && away !== '';
  const error = setIssue?.message ?? ((completed > 0 && decided) || scoreOnly ? validateResult(value, lang) : null);
  const bad = !!error && !pending.test(error);
  const c2 = (v: string) => v.replace(/\D/g, '').slice(0, 2);
  const setPoint = (i: number, side: 'h' | 'a', v: string) => {
    const next = sets.map((s, idx) => idx === i ? { ...s, [side]: c2(v) } : s);
    // Trailing blanks are just the rows on offer, not sets that were played.
    while (next.length > 0 && !next[next.length - 1].h && !next[next.length - 1].a) next.pop();
    if (next.some(isSetComplete)) {
      const t = tallyFromSets(next);
      write(String(t.home), String(t.away), next);
    } else {
      // No set finished: a typed score stays, a counted one goes with its sets.
      write(derived ? '' : home, derived ? '' : away, next);
    }
  };
  const setScore = (side: 'home' | 'away', v: string) => {
    const digit = v.replace(/\D/g, '').slice(0, 1);
    write(side === 'home' ? digit : home, side === 'away' ? digit : away, parsed.sets);
  };
  // Red on the derived match score only when the match score is what is wrong.
  // A bad set marks the set; making both shout leaves the reader hunting.
  const sbox = cn('w-7 h-7 flex items-center justify-center text-sm font-bold rounded border', bad && !setIssue ? 'border-red-500 bg-red-50 text-red-700' : 'border-stone-400 bg-white text-stone-800');
  const pbox = (i: number) => cn(
    'w-7 h-6 text-center text-[11px] font-medium rounded border outline-none focus:ring-2 focus:ring-red-500',
    // Marked on the set that is wrong, not on the row as a whole: with five of
    // them the message alone leaves the reader counting boxes.
    setIssue?.index === i ? 'border-red-500 bg-red-50 text-red-700' : 'border-stone-300',
  );
  const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
  const pair = splitTeams(teams);
  return (
    <div className={cn("border-r border-b border-stone-900 p-1.5 flex flex-col min-h-[48px]", className, missing && GAP_RING)} data-missing={missing ? 'true' : undefined}>
      <label className="block text-[8px] uppercase font-black text-stone-400 leading-none mb-1">{label}</label>
      <div className="flex flex-col gap-1.5">
        {/* Centred: the cell is four columns wide and the score is the one
            thing in it, so it sits in the middle of that space rather than
            hugging the left edge with three quarters of the row empty.
            justify-center alone centred the ROW, which is not the same thing —
            the two team names are rarely the same length ("VBC Rämi D1" against
            "VBC Freies Gymnasium ZH"), so the colon, which is what the eye
            actually centres on, sat well left of the middle and no longer lined
            up with the sets below, which ARE centred on the cell. Giving both
            names an equal, capped column puts the colon on the true centre. */}
        <div className="flex items-center justify-center gap-1">
          {/* The row is a quarter full and the boxes say nothing about which
              side is which, so the teams stand where their numbers do: home to
              the left of the colon, away to the right — for the sets below as
              much as for the count above them.
              `flex-1 basis-0` makes the two columns equal: they grow together
              until the cap, and below it they shrink together, so the pair stays
              symmetric at every width rather than only on a wide screen. */}
          {pair && <span className="min-w-0 flex-1 basis-0 max-w-[10rem] truncate text-right text-[10px] font-semibold text-stone-500 print:max-w-none">{pair[0]}</span>}
          {/* Typed while no set is filled in; counted from the sets once one is. */}
          {derived || readOnly ? (
            <>
              <output className={sbox} aria-label={lang === 'DE' ? 'Sätze Heim' : 'Home sets'}>{home || '–'}</output>
              <span className="text-stone-400 font-bold">:</span>
              <output className={sbox} aria-label={lang === 'DE' ? 'Sätze Gast' : 'Away sets'}>{away || '–'}</output>
            </>
          ) : (
            <>
              <input inputMode="numeric" maxLength={1} value={home} placeholder="–" onChange={e => setScore('home', e.target.value)} className={cn(sbox, 'text-center outline-none focus:ring-2 focus:ring-red-500 placeholder:text-stone-300')} aria-label={lang === 'DE' ? 'Sätze Heim' : 'Home sets'} />
              <span className="text-stone-400 font-bold">:</span>
              <input inputMode="numeric" maxLength={1} value={away} placeholder="–" onChange={e => setScore('away', e.target.value)} className={cn(sbox, 'text-center outline-none focus:ring-2 focus:ring-red-500 placeholder:text-stone-300')} aria-label={lang === 'DE' ? 'Sätze Gast' : 'Away sets'} />
            </>
          )}
          {pair && <span className="min-w-0 flex-1 basis-0 max-w-[10rem] truncate text-[10px] font-semibold text-stone-500 print:max-w-none">{pair[1]}</span>}
          {/* A score already on the game may have come from the coach who filed
              the other referee — so it can be wrong, and locking it would leave
              nobody able to fix it.
              Zero-width and overflowing, so the one row that offers this button
              is not the one row whose score sits off centre. */}
          {readOnly && onUnlock && (
            <span className="no-print relative w-0 self-center">
              <button
                type="button"
                onClick={onUnlock}
                title={lang === 'DE' ? 'Ergebnis korrigieren' : 'Correct the result'}
                aria-label={lang === 'DE' ? 'Ergebnis korrigieren' : 'Correct the result'}
                className="absolute left-1 top-1/2 -translate-y-1/2 p-1 rounded text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
              >
                <Pencil size={12} />
              </button>
            </span>
          )}
        </div>
        {/* On its own line, so a long message cannot shove the score off centre. */}
        {bad && <p className="text-[9px] text-red-600 leading-tight text-center no-print">{error}</p>}
        {rows > 0 && (
          // Each set gets its own boxed cell with the number on top. Laid out
          // inline the digits ran together once they wrapped ("IV 22:25 V 12:15"),
          // so it was hard to see which score belonged to which set.
          <div className="rounded-md border border-stone-200 bg-stone-50/70 px-1.5 py-1">
            <span className="block text-[8px] uppercase font-semibold text-stone-400 leading-none mb-1 text-center">
              {lang === 'DE' ? 'Sätze' : 'sets'}
              {/* Only the final result is required; the printed form needs no hint. */}
              {!readOnly && <span className="no-print">{lang === 'DE' ? ' · freiwillig' : ' · optional'}</span>}
            </span>
            <div className="flex flex-wrap justify-center gap-1">
              {sets.map((s, i) => (
                <div key={i} className="flex flex-col items-center gap-0.5 rounded border border-stone-200 bg-white px-1 py-0.5">
                  <span className="text-[9px] font-bold text-stone-400 leading-none">{ROMAN[i] ?? i + 1}</span>
                  <div className="flex items-center gap-0.5">
                    <input inputMode="numeric" maxLength={2} value={s.h} readOnly={readOnly} onChange={e => setPoint(i, 'h', e.target.value)} className={pbox(i)} aria-label={`${lang === 'DE' ? 'Satz' : 'Set'} ${i + 1} ${lang === 'DE' ? 'Heim' : 'home'}`} />
                    <span className="text-stone-300 text-[10px]">:</span>
                    <input inputMode="numeric" maxLength={2} value={s.a} readOnly={readOnly} onChange={e => setPoint(i, 'a', e.target.value)} className={pbox(i)} aria-label={`${lang === 'DE' ? 'Satz' : 'Set'} ${i + 1} ${lang === 'DE' ? 'Gast' : 'away'}`} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
