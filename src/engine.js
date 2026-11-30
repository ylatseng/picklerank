import { doc, getDoc, getDocs, updateDoc, onSnapshot, collection, writeBatch, deleteField } from "firebase/firestore"; 
import { db } from "./firebase.js";
// Re-export translation functions so the rest of the app doesn't need path updates
export { TRANSLATIONS, setLang, getLang, t, fmtDate} from './translations.js';

// Formats a Date as a local YYYY-MM-DD string (for comparing/matching against
// History's calendar day selection — using local date parts, not UTC, so it
// matches what a person actually sees on their calendar).
export function toYYYYMMDD(d) {
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
}
import { APP_VERSION } from './releases.js';
export { db };

// ─── Constants ────────────────────────────────────────────────────────────────
export const DEFAULT_RATING = 3.0;
export const K_FACTOR = 0.08;
// Matches below this threshold (per discipline) are "provisional" — same cutoff
// already shown to users in Profile/Legends. Their ratings move faster so they
// converge toward their true skill level quickly, then taper to the normal K_FACTOR.
export const PROVISIONAL_MATCH_THRESHOLD = 5;
export const PROVISIONAL_K_MULTIPLIER = 2; // provisional players move up to 2x faster
export const STORAGE_KEY = "pkl_tracker_v4"; 
// Official USA Pickleball cap: matches are one game, best 2-of-3, or best 3-of-5 — 5 games max.
export const MAX_GAMES_PER_MATCH = 5;


// ─── Rating Engine ────────────────────────────────────────────────────────────
// ─── Session counter ──────────────────────────────────────────────────────────
// Returns the 1-based session number for a given prefix on today's date.
// Used to distinguish multiple Session/KOTC/Tournament logs on the same day.
// e.g. first Session of the day → 1, second → 2, etc.
export function getSessionNum(matches, notePrefix, sysNoteKey = null) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const todaySessions = new Set(
    (matches || [])
      .filter(m => {
        if (!m.date) return false;
        const matchDay = new Date(m.date).toISOString().slice(0, 10);
        if (matchDay !== todayStr) return false;
        if (sysNoteKey && m.sysNoteKey === sysNoteKey) return true;
        return Boolean(m.notes && m.notes.startsWith(notePrefix));
      })
      .map(m => {
        // Extract the session number from notes like "Session #2 Round 1 of 3"
        const match = (m.notes || "").match(/#(\d+)/);
        if (match) return match[1];
        if (sysNoteKey && m.sysNoteVars?.num != null) return String(m.sysNoteVars.num);
        return "1";
      })
  );
  return todaySessions.size + 1;
}

export function calcExpected(rA, rB) { return 1 / (1 + Math.pow(10, (rB - rA) / 0.4)); }

// ─── Name shortening ──────────────────────────────────────────────────────────
// Abbreviates "Allen Tw" → "Allen T." when needed (long names or large zoom).
// Use everywhere a player name appears in chrome (lists, dropdowns, badges) so
// the UI stays consistent. Profile pages always show the full name.
//
//   force = "auto"    — abbreviate only when name.length >= 12
//   force = "always"  — always abbreviate (e.g. caller knows space is tight)
//   force = "never"   — always return full name (profile pages)
export function shortName(name, force = "auto") {
  if (!name) return "";
  if (force === "never") return name;
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) return name;
  const tooLong = name.length >= 12;
  if (force === "always" || tooLong) {
    // First pass: First + Last initial → "Michael J."
    const firstLastInit = `${parts[0]} ${parts[parts.length - 1][0]}.`;
    // If still >12 chars (very long first name), go full initials → "M.J."
    if (firstLastInit.length > 12) {
      return parts.map(p => p[0].toUpperCase() + ".").join("");
    }
    return firstLastInit;
  }
  return name;
}

// smartName: used in leaderboard at large zoom — abbreviates if needed
export function smartName(name, zoom) {
  if (!name) return "";
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) return name;
  const z = zoom || 1.0;
  // Threshold: at large zoom abbreviate anything with 2+ words;
  // at standard/compact only abbreviate names longer than 13 chars total
  const shouldAbbreviate = isLargeZoom(z) || name.length > 13;
  if (!shouldAbbreviate) return name;
  const abbreviated = `${parts[0]} ${parts[parts.length - 1][0]}.`;
  // If first name itself is >10 chars or result still >12, go full initials
  if (parts[0].length > 10 || abbreviated.length > 12) {
    return parts.map(p => p[0].toUpperCase() + ".").join("");
  }
  return abbreviated;
}

// Helper: convenience reading of "is the current user at Large zoom?" — used
// by views to decide whether to force-abbreviate names even when name.length<12.
export function isLargeZoom(zoom) { return (zoom || 1) >= 1.13; }

// FIXED: was calcScoreMargin(gamesWonByTeam, gamesWonByOtherTeam) — for a typical
// single-game match that's always 1 vs 0, so margin was ALWAYS 1.0 no matter if the
// score was 11-9 or 11-0. Now computes margin from real points scored across every
// game in the match, relative to the team that won the match overall, so a nail-biter
// and a blowout actually produce different K-adjustments.
export function calcScoreMargin(games = [], winnerTeam = 0) {
  let winPts = 0, lossPts = 0;
  (games || []).forEach(g => {
    if (!g || isNaN(g.a) || isNaN(g.b)) return;
    if (winnerTeam === 0) { winPts += g.a; lossPts += g.b; }
    else { winPts += g.b; lossPts += g.a; }
  });
  const total = winPts + lossPts;
  return total === 0 ? 0.5 : winPts / total;
}

// NEW: ramps K_FACTOR up to PROVISIONAL_K_MULTIPLIER× for a player's first
// PROVISIONAL_MATCH_THRESHOLD matches (per discipline), then tapers linearly back
// down to the normal K_FACTOR. This is what the "Provisional" badge in the UI was
// always supposed to mean — previously every player moved at the same fixed rate
// regardless of how many matches they'd played.
export function dynamicKFactor(matchesPlayed = 0) {
  const played = Math.max(0, matchesPlayed);
  if (played >= PROVISIONAL_MATCH_THRESHOLD) return K_FACTOR;
  const t = played / PROVISIONAL_MATCH_THRESHOLD;
  return K_FACTOR * (PROVISIONAL_K_MULTIPLIER - t * (PROVISIONAL_K_MULTIPLIER - 1));
}

export function updateRating(current, expected, actual, margin, kFactor = K_FACTOR) {
  const kAdj = kFactor * (1 + (margin - 0.5));
  return Math.max(1.5, Math.min(6.5, current + kAdj * (actual - expected)));
}

// ─── Rating Confidence (DUPR-style reliability %) ─────────────────────────────
// Two components multiplied together:
//  1. Sample size: confidence rises with matches played, saturating (diminishing
//     returns) rather than capping hard — this mirrors how a real rating becomes
//     statistically trustworthy gradually, not at one magic match count.
//  2. Recency: a rating built on real matches but untouched for months is stale —
//     confidence decays the longer it's been since the player's last match in
//     that discipline, down to a floor (it never goes to 0 just from being idle).
export const CONFIDENCE_FULL_MATCHES = 30;       // matches played at which the sample-size component nears 100%
export const CONFIDENCE_RECENCY_WINDOW_DAYS = 90; // grace period before recency starts dragging confidence down
export const CONFIDENCE_RECENCY_FLOOR = 0.7;      // recency alone can't drag confidence below 70% of its matches-based value

export function ratingConfidence(matchesPlayed = 0, lastMatchDate = null, now = new Date()) {
  const played = Math.max(0, matchesPlayed);
  const sampleComponent = 1 - Math.exp((-3 * played) / CONFIDENCE_FULL_MATCHES);

  let recencyComponent = 1;
  if (lastMatchDate) {
    const daysSince = (now - new Date(lastMatchDate)) / 86400000;
    if (daysSince > CONFIDENCE_RECENCY_WINDOW_DAYS) {
      const decayProgress = Math.min(1, (daysSince - CONFIDENCE_RECENCY_WINDOW_DAYS) / CONFIDENCE_RECENCY_WINDOW_DAYS);
      recencyComponent = 1 - decayProgress * (1 - CONFIDENCE_RECENCY_FLOOR);
    }
  } else if (played > 0) {
    recencyComponent = CONFIDENCE_RECENCY_FLOOR;
  }

  return Math.round(Math.max(0, Math.min(1, sampleComponent * recencyComponent)) * 100);
}

// Hybrid rankings-visibility rule: a per-player manual override always wins
// ("show" or "hide"); otherwise a player is considered active if they've
// played at least `minGames` games (in the given format, or overall if
// format is omitted) AND played within the last `inactivityDays` days.
// A player who has never played at all is never auto-hidden by the
// inactivity-date rule alone — inactivity implies "used to play, then
// stopped", not "hasn't joined yet" — but IS subject to the games-played
// minimum, same as anyone else.
// Shared by App.jsx and Players.jsx for the per-device "starred players" list
// (favoredPlayerIds). Was previously duplicated independently in both files
// with identical logic — harmless while they stayed identical, but exactly
// the kind of thing that silently drifts apart the next time only one of
// the two call sites gets edited. One source of truth now.
export function getStarKey(user) {
  return user?.isAdmin ? '__admin__' : (user?.myPlayerId || '__guest__');
}

export function isPlayerActive(p, format, inactivityDays = 60, minGames = 0, filterEnabled = true) {
  // Admin kill switch — when off, Rankings shows every player unconditionally,
  // ignoring both the configured thresholds and any per-player override.
  if (!filterEnabled) return true;
  if (p.rankingsOverride === "show") return true;
  if (p.rankingsOverride === "hide") return false;

  const gamesPlayed = format === "singles" ? (p.singlesPlayed || 0) : format === "doubles" ? (p.doublesPlayed || 0) : (p.gamesPlayed || 0);
  if (minGames > 0 && gamesPlayed < minGames) return false;

  const lastDate = format === "singles" ? p.lastSinglesDate : format === "doubles" ? p.lastDoublesDate : p.lastMatchDate;
  if (!lastDate) return true;
  const daysSince = (Date.now() - new Date(lastDate).getTime()) / 86400000;
  return daysSince <= inactivityDays;
}

// Confidence-based ranking: a player only counts as "High" confidence (and
// therefore eligible for a rank number) at or above this threshold. Same cut
// used for the accent color / label shown on Profile's rating bars, so a
// player who reads as green "High" there is exactly who qualifies here.
export const CONFIDENCE_HIGH_THRESHOLD = 75;

export function isPlayerConfidentlyRanked(p, format, confidenceFilterEnabled = false) {
  // Admin kill switch — when off, everyone is eligible regardless of confidence.
  if (!confidenceFilterEnabled) return true;
  const conf = format === "singles" ? (p.singlesConfidence || 0) : (p.doublesConfidence || 0);
  return conf >= CONFIDENCE_HIGH_THRESHOLD;
}

// Ranking sort: zero-game players sink to the bottom (rather than being
// excluded), then by rating (descending), then by games played as a
// tiebreaker. When confidenceFilterEnabled is on, players whose rating
// confidence isn't "High" sink below everyone who qualifies (but are still
// ordered by rating among themselves) — they're unranked, not removed.
// Single source of truth for Dashboard's leaderboard AND per-player rank
// lookups below — previously this comparator lived only inline in App.jsx's
// leaderboard useMemo, which meant computing "your rank" anywhere else would
// have needed its own copy that could silently drift.
export function sortLeaderboard(players, format, opts = {}) {
  const { confidenceFilterEnabled = false } = opts;
  return [...(players || [])].sort((a, b) => {
    if (confidenceFilterEnabled) {
      const qualA = isPlayerConfidentlyRanked(a, format, true);
      const qualB = isPlayerConfidentlyRanked(b, format, true);
      if (qualA && !qualB) return -1;
      if (!qualA && qualB) return 1;
    }
    const gamesA = format === "singles" ? (a.singlesPlayed || 0) : (a.doublesPlayed || 0);
    const gamesB = format === "singles" ? (b.singlesPlayed || 0) : (b.doublesPlayed || 0);
    if (gamesA === 0 && gamesB > 0) return 1;
    if (gamesB === 0 && gamesA > 0) return -1;
    const rateA = format === "singles" ? (a.ratingSingles || 3) : (a.ratingDoubles || 3);
    const rateB = format === "singles" ? (b.ratingSingles || 3) : (b.ratingDoubles || 3);
    // When ratings match to 2 decimal places, break ties by higher format point differential
    const r2A = Math.round(rateA * 100);
    const r2B = Math.round(rateB * 100);
    if (r2A !== r2B) return rateB - rateA;
    const diffA = format === "singles" ? a.ptDiffSingles : a.ptDiffDoubles;
    const diffB = format === "singles" ? b.ptDiffSingles : b.ptDiffDoubles;
    if (diffA != null && diffB != null && diffA !== diffB) return diffB - diffA;
    if (diffA != null && diffB == null) return -1;
    if (diffA == null && diffB != null) return 1;
    if (rateA !== rateB) return rateB - rateA;
    return (b.gamesPlayed || 0) - (a.gamesPlayed || 0);
  });
}

// A player's 1-based rank within the same visible set Rankings itself shows
// (respects the inactivity/min-games filter and its admin kill switch, plus
// the confidence-ranking kill switch) — so "#3" on Profile always matches
// what they'd see by scrolling to Rankings. Returns null if the player
// themselves is filtered out (e.g. inactive, or not "High" confidence while
// that rule is on).
export function getPlayerRank(players, playerId, format, opts = {}) {
  const { inactivityDays = 60, minGames = 0, filterEnabled = true, confidenceFilterEnabled = false } = opts;
  let visible = (players || []).filter(p => isPlayerActive(p, format, inactivityDays, minGames, filterEnabled));
  if (confidenceFilterEnabled) visible = visible.filter(p => isPlayerConfidentlyRanked(p, format, true));
  const sorted = sortLeaderboard(visible, format);
  const idx = sorted.findIndex(p => p.id === playerId);
  return idx === -1 ? null : idx + 1;
}

// WIN_TO_OPTIONS: the standard point targets used in real pickleball play.
// 11 = standard rec/league game, 15 & 21 = common single-game/tournament formats.
export const WIN_TO_OPTIONS = [11, 15, 21];

// FIXED: the old version checked `high >= winTo && (high - low) >= winBy` — both
// conditions independently. That meant 25-2 passed (25>=11 true, 23>=2 true), even
// though the game would have legally ended the moment the score hit 11-2. A score
// is only legal if it's the EXACT point the game would have stopped:
//   - high === winTo and the lead is at least winBy (won outright, no deuce needed), or
//   - high > winTo and the lead is exactly winBy (deuce situation — the instant the
//     lead reaches winBy is when play stops, so a bigger lead at a higher score is impossible)
export function validatePickleballScore(s1, s2, winTo = 11, winBy = 2) {
  if (s1 == null || s2 == null || isNaN(s1) || isNaN(s2)) return null;
  const high = Math.max(s1, s2);
  const low = Math.min(s1, s2);
  if (high === low) return null;
  const diff = high - low;

  const legal = (high === winTo && diff >= winBy) || (high > winTo && diff === winBy);
  if (legal) {
    return { winner: s1 > s2 ? 0 : 1 };
  }
  return null; 
}

export function replayAllMatches(players = [], matches = []) {
  const ratingMap = { singles: {}, doubles: {} };
  const historyMap = { singles: {}, doubles: {} };
  
  players.forEach(p => {
      const base = p.baseRating ?? DEFAULT_RATING;
      ratingMap.singles[p.id] = p.ratingSingles ?? base;
      ratingMap.doubles[p.id] = p.ratingDoubles ?? base;
      historyMap.singles[p.id] = p.ratingHistorySingles ?? [{ rating: base, date: p.joinedDate || new Date().toISOString() }];
      historyMap.doubles[p.id] = p.ratingHistoryDoubles ?? [{ rating: base, date: p.joinedDate || new Date().toISOString() }];
    });
    
  // Sort chronologically, with match id as a deterministic tie-breaker for
  // matches sharing an identical timestamp. This matters more than it might
  // look: the date/time picker only has minute precision, so any two
  // matches logged within the same minute get an identical `date` value —
  // common for back-to-back Custom-logged matches. Firestore does not
  // guarantee a stable document read order, so without an explicit
  // tie-breaker here, a plain stable sort would simply preserve whatever
  // (possibly different, load to load) order Firestore happened to deliver
  // same-timestamp matches in — silently reordering the replay and
  // producing different computed ratings for the exact same match data,
  // with no new matches involved at all.
  const orderedMatches = [...matches].sort((a, b) => {
    const dateDiff = new Date(a.date) - new Date(b.date);
    if (dateDiff !== 0) return dateDiff;
    return String(a.id).localeCompare(String(b.id));
  });
  
  orderedMatches.forEach(match => {
    const isSingles = match.type === "singles";
    const currentPool = isSingles ? ratingMap.singles : ratingMap.doubles;
    const historyPool = isSingles ? historyMap.singles : historyMap.doubles;
    
    const t1ids = match.teams?.[0] || [], t2ids = match.teams?.[1] || [], allIds = [...t1ids, ...t2ids];
    
    match.ratingSnaps = {};
    allIds.forEach(id => { match.ratingSnaps[id] = currentPool[id] ?? DEFAULT_RATING; });
    
    const avg = ids => ids.reduce((s, id) => s + (currentPool[id] ?? DEFAULT_RATING), 0) / Math.max(1, ids.length);
    const rA = avg(t1ids), rB = avg(t2ids);
    const act0 = match.winnerTeam === 0 ? 1 : 0;
    const margin = calcScoreMargin(match.games, match.winnerTeam);
    
    const deltas = {}, kFactors = {};
    allIds.forEach(id => {
      const isT1 = t1ids.includes(id);
      const old = currentPool[id] ?? DEFAULT_RATING;
      const oppAvg = isT1 ? rB : rA;
      const exp = calcExpected(old, oppAvg);
      const act = isT1 ? act0 : 1 - act0;
      const matchesSoFar = (historyPool[id]?.length || 1) - 1; // matches in THIS discipline before this one
      const kF = dynamicKFactor(matchesSoFar);
      const nr = updateRating(old, exp, act, margin, kF);
      
      deltas[id] = nr - old;
      kFactors[id] = kF;
      currentPool[id] = nr;
      
      if (!historyPool[id]) historyPool[id] = [];
      historyPool[id].push({ rating: nr, date: match.date });
    });
    
    match.ratingDeltas = deltas;
    match.kFactors = kFactors;
    match.marginUsed = margin;
  });
  
  const derivedPlayers = players.map(p => ({
    ...p,
    ratingSingles: ratingMap.singles[p.id] ?? DEFAULT_RATING,
    ratingDoubles: ratingMap.doubles[p.id] ?? DEFAULT_RATING,
    ratingHistorySingles: historyMap.singles[p.id],
    ratingHistoryDoubles: historyMap.doubles[p.id],
  }));
  
  return { derivedPlayers, derivedMatches: orderedMatches };
}

export function computeStats(players = [], matches = []) {
  // Single pass over matches: bucket each match to its unique participants — O(players + matches)
  const buckets = new Map();
  for (let i = 0; i < players.length; i++) {
    buckets.set(players[i].id, []);
  }
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const teams = m?.teams;
    if (!Array.isArray(teams)) continue;
    const seen = new Set();
    for (let ti = 0; ti < teams.length; ti++) {
      const team = teams[ti];
      if (!Array.isArray(team)) continue;
      for (let pi = 0; pi < team.length; pi++) {
        const pid = team[pi];
        if (seen.has(pid)) continue;
        seen.add(pid);
        const bucket = buckets.get(pid);
        if (bucket) bucket.push(m);
      }
    }
  }

  return players.map(p => {
    const pid = p.id;
    const my = buckets.get(pid) || [];

    let overallPlayed = 0, overallWins = 0;
    let singlesPlayed = 0, singlesWins = 0;
    let doublesPlayed = 0, doublesWins = 0;

    let streak = 0, streakType = null;
    let lwO = 0, llO = 0, cwO = 0, clO = 0;
    let lwS = 0, llS = 0, cwS = 0, clS = 0;
    let lwD = 0, llD = 0, cwD = 0, clD = 0;

    let bestWinDelta = 0, bestWinMatch = null;
    const teammateStats = {}, opponentStats = {};

    let totalPtsFor = 0, totalPtsAgainst = 0;
    let singlesPtsFor = 0, singlesPtsAgainst = 0, singlesGameCount = 0;
    let doublesPtsFor = 0, doublesPtsAgainst = 0, doublesGameCount = 0;

    let lastSinglesDate = null;
    let lastDoublesDate = null;

    // Single chronological pass over this player's own matches
    for (let i = 0; i < my.length; i++) {
      const m = my[i];
      const isWin = Boolean(m.teams[m.winnerTeam]?.includes(pid));
      const inTeam0 = Boolean(m.teams[0]?.includes(pid));
      const myTeam = inTeam0 ? m.teams[0] : m.teams[1];
      const oppTeam = inTeam0 ? m.teams[1] : m.teams[0];
      const myTeamIndex = inTeam0 ? 0 : 1;

      overallPlayed++;
      if (isWin) {
        overallWins++;
        if (streakType === "W") streak++; else { streakType = "W"; streak = 1; }
        cwO++; clO = 0; if (cwO > lwO) lwO = cwO;
      } else {
        if (streakType === "L") streak++; else { streakType = "L"; streak = 1; }
        clO++; cwO = 0; if (clO > llO) llO = clO;
      }

      if (m.type === "singles") {
        singlesPlayed++;
        lastSinglesDate = m.date;
        if (isWin) { singlesWins++; cwS++; clS = 0; if (cwS > lwS) lwS = cwS; }
        else       { clS++; cwS = 0; if (clS > llS) llS = clS; }
      } else if (m.type === "doubles") {
        doublesPlayed++;
        lastDoublesDate = m.date;
        if (isWin) { doublesWins++; cwD++; clD = 0; if (cwD > lwD) lwD = cwD; }
        else       { clD++; cwD = 0; if (clD > llD) llD = clD; }
      }

      let gW = 0, gL = 0;
      const games = m.games;
      if (games) {
        for (let gi = 0; gi < games.length; gi++) {
          const g = games[gi];
          if (g.winner === myTeamIndex) gW++; else gL++;
          if (g.a === "" || g.b === "" || g.a == null || g.b == null) continue;
          const aPts = Number(g.a);
          const bPts = Number(g.b);
          if (!Number.isFinite(aPts) || !Number.isFinite(bPts)) continue;
          const myPts  = myTeamIndex === 0 ? aPts : bPts;
          const oppPts = myTeamIndex === 0 ? bPts : aPts;
          totalPtsFor += myPts; totalPtsAgainst += oppPts;
          if (m.type === "singles") { singlesPtsFor += myPts; singlesPtsAgainst += oppPts; singlesGameCount++; }
          else                      { doublesPtsFor += myPts; doublesPtsAgainst += oppPts; doublesGameCount++; }
        }
      }

      if (myTeam) {
        for (let ti = 0; ti < myTeam.length; ti++) {
          const tid = myTeam[ti];
          if (tid !== pid) {
            let ts = teammateStats[tid];
            if (!ts) ts = teammateStats[tid] = { mW: 0, mL: 0, gW: 0, gL: 0 };
            if (isWin) ts.mW++; else ts.mL++;
            ts.gW += gW; ts.gL += gL;
          }
        }
      }

      if (oppTeam) {
        for (let oi = 0; oi < oppTeam.length; oi++) {
          const oid = oppTeam[oi];
          let os = opponentStats[oid];
          if (!os) os = opponentStats[oid] = { mW: 0, mL: 0, gW: 0, gL: 0 };
          if (isWin) os.mW++; else os.mL++;
          os.gW += gW; os.gL += gL;
          if (isWin) {
            const snap = m.ratingSnaps?.[oid], mine = m.ratingSnaps?.[pid];
            if (snap && mine && snap - mine > bestWinDelta) { bestWinDelta = snap - mine; bestWinMatch = m; }
          }
        }
      }
    }

    let bestPartner = null, bestPartnerWinPct = -1, bestPartnerRecord = "", bestPartnerGamePct = -1;
    let worstPartner = null, worstPartnerWinPct = 2, worstPartnerRecord = "", worstPartnerGamePct = 2;
    for (const [tid, stats] of Object.entries(teammateStats)) {
      const total = stats.mW + stats.mL, pct = stats.mW / total, gamePct = stats.gW / ((stats.gW + stats.gL) || 1);
      if (total >= 2) {
        if (pct > bestPartnerWinPct || (pct === bestPartnerWinPct && gamePct > bestPartnerGamePct)) {
          bestPartnerWinPct = pct; bestPartner = tid; bestPartnerGamePct = gamePct; bestPartnerRecord = `${stats.mW}W - ${stats.mL}L`;
        }
        if (pct < worstPartnerWinPct || (pct === worstPartnerWinPct && gamePct < worstPartnerGamePct)) {
          worstPartnerWinPct = pct; worstPartner = tid; worstPartnerGamePct = gamePct; worstPartnerRecord = `${stats.mW}W - ${stats.mL}L`;
        }
      }
    }

    let nemesis = null, nemesisWinPct = 2, nemesisRecord = "", nemesisGamePct = 2;
    let easyTarget = null, easyTargetWinPct = -1, easyTargetRecord = "", easyTargetGamePct = -1;
    for (const [oid, stats] of Object.entries(opponentStats)) {
      const total = stats.mW + stats.mL, pct = stats.mW / total, gamePct = stats.gW / ((stats.gW + stats.gL) || 1);
      if (total >= 2) {
        if (pct < nemesisWinPct || (pct === nemesisWinPct && gamePct < nemesisGamePct)) {
          nemesisWinPct = pct; nemesis = oid; nemesisGamePct = gamePct; nemesisRecord = `${stats.mW}W - ${stats.mL}L`;
        }
        if (pct > easyTargetWinPct || (pct === easyTargetWinPct && gamePct > easyTargetGamePct)) {
          easyTargetWinPct = pct; easyTarget = oid; easyTargetGamePct = gamePct; easyTargetRecord = `${stats.mW}W - ${stats.mL}L`;
        }
      }
    }

    const ptWinPct        = (totalPtsFor + totalPtsAgainst) > 0 ? Math.round(totalPtsFor / (totalPtsFor + totalPtsAgainst) * 1000) / 10 : null;
    const singlesPtWinPct = (singlesPtsFor + singlesPtsAgainst) > 0 ? Math.round(singlesPtsFor / (singlesPtsFor + singlesPtsAgainst) * 1000) / 10 : null;
    const doublesPtWinPct = (doublesPtsFor + doublesPtsAgainst) > 0 ? Math.round(doublesPtsFor / (doublesPtsFor + doublesPtsAgainst) * 1000) / 10 : null;
    const ptDiffSingles   = singlesGameCount > 0 ? (singlesPtsFor - singlesPtsAgainst) / singlesGameCount : null;
    const ptDiffDoubles   = doublesGameCount > 0 ? (doublesPtsFor - doublesPtsAgainst) / doublesGameCount : null;

    const lastMatchDate = my.length ? my[my.length - 1]?.date : null;
    const singlesConfidence = ratingConfidence(singlesPlayed, lastSinglesDate);
    const doublesConfidence = ratingConfidence(doublesPlayed, lastDoublesDate);
    const overallConfidence = ratingConfidence(overallPlayed, lastMatchDate);

    return { ...p,
      gamesPlayed: overallPlayed || 0, wins: overallWins || 0, losses: (overallPlayed - overallWins) || 0, winPct: overallPlayed ? Math.round((overallWins / overallPlayed) * 100) : null,
      singlesPlayed: singlesPlayed || 0, singlesWins: singlesWins || 0, singlesLosses: (singlesPlayed - singlesWins) || 0,
      doublesPlayed: doublesPlayed || 0, doublesWins: doublesWins || 0, doublesLosses: (doublesPlayed - doublesWins) || 0,
      ptWinPct, singlesPtWinPct, doublesPtWinPct, ptDiffSingles, ptDiffDoubles,
      singlesConfidence, doublesConfidence, overallConfidence,
      lastMatchDate,
      lastSinglesDate, lastDoublesDate,
      streak: streak || 0, streakType: streakType || null,
      longestWinStreak: lwO || 0, longestLossStreak: llO || 0,
      longestWinStreakSingles: lwS || 0, longestLossStreakSingles: llS || 0,
      longestWinStreakDoubles: lwD || 0, longestLossStreakDoubles: llD || 0,
      bestWinDelta: bestWinDelta || 0, bestWinMatch: bestWinMatch || null,
      bestPartner, bestPartnerWinPct, bestPartnerRecord, worstPartner, worstPartnerWinPct, worstPartnerRecord,
      nemesis, nemesisWinPct, nemesisRecord, easyTarget, easyTargetWinPct, easyTargetRecord
    };
  });
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
export function genId() { return Math.random().toString(36).slice(2, 10); }
export function ratingColor(r) {
  if (r >= 5.5) return "#f0c040"; if (r >= 4.5) return "#e06030";
  if (r >= 3.5) return "#40a0e0"; if (r >= 2.5) return "#50c878"; return "#888";
}
export function ratingLabel(r) {
  if (r >= 5.5) return "rating_elite"; if (r >= 4.5) return "rating_advanced";
  if (r >= 3.5) return "rating_intermediate"; if (r >= 2.5) return "rating_recreational"; 
  return "rating_beginner";
}
export function avatarColor(name) {
  if (!name) return "#888";
  const colors = ["#e05050","#e09040","#e0c040","#50c878","#40a0e0","#8060e0","#e060a0","#40c0c0"];
  let h = 0; for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return colors[Math.abs(h) % colors.length];
}
export function initials(name) {
  if (!name) return "Deleted User";
  const parts = name.trim().split(" ");
  return parts.length >= 2 ? (parts[0][0]+parts[parts.length-1][0]).toUpperCase() : name.slice(0,2).toUpperCase();
}

export function fmtDelta(d) { return { text: d >= 0 ? `+${d.toFixed(3)}` : (d || 0).toFixed(3), color: d > 0 ? "#50c878" : d < 0 ? "#e05050" : "#888" }; }
export function isoToDatetimeLocal(iso) {
  const d = new Date(iso); const pad = n => String(n).padStart(2,"0");
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function sortOptionsAlpha(opts, favoredIds = []) {
  if (!opts) return [];
  return [...opts].sort((a,b) => {
     const favA = favoredIds.includes(a.value);
     const favB = favoredIds.includes(b.value);
     if (favA && !favB) return -1;
     if (!favA && favB) return 1;
     return (a.label || "").localeCompare(b.label || "");
  });
}

export function processImage(file, callback, maxDim = 120) {
  const reader = new FileReader();
  reader.onload = ev => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let w = img.width, h = img.height;
      if (w > h) { if (w > maxDim) { h *= maxDim / w; w = maxDim; } } else { if (h > maxDim) { w *= maxDim / h; h = maxDim; } }
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d'); ctx.drawImage(img, 0, 0, w, h);
      callback(canvas.toDataURL('image/jpeg', 0.8));
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

// ─── Shared Database State ────────────────────────────────────────────────────
const DB_DOC_ID = "main_group"; 

export function blankState() {
  return {
    players: [],
    matches: [],
    savedGroups: [],
    trash: [], 
    events: [],
    presence: {},
    activeView: "dashboard",
    logoText: "LS",
    logoData: null,
    adminPass: "1234",
    leaderboardFormat: "doubles",
    inactivityDays: 60,
    minGamesToShow: 0
  };
}

// ─── Subcollection-based storage ──────────────────────────────────────────────
// players / matches / trash / events are each stored as their OWN document
// inside a Firestore subcollection, instead of as one big array field on a
// single document. This is the structural fix for the "player B wipes player
// A's match" bug: two clients writing at the same time now touch two
// different documents instead of both overwriting the same array field.
//
// Everything else (savedGroups, presence, logoText, logoData, adminPass,
// leaderboardFormat, compareIds) is small, low-churn, and stays on the main
// doc — but is still only ever written as a targeted field patch, never as a
// full-document overwrite.
const COLLECTION_FIELDS = ["players", "matches", "trash", "events"];
// ⚠️ KEEP IN SYNC WITH firestore.rules — the main settings doc's security
// rule has a matching hasOnly([...]) whitelist. Adding a field here without
// adding it there too means every write attempt for that field is silently
// rejected by Firestore itself, with no client-side error surfaced beyond a
// console.warn — this exact mismatch was the actual root cause of Rankings
// Settings appearing to "never save" for a long time (v2.2.91). If you add a
// new field to this list, update firestore.rules in the same change AND
// re-publish the rules in the Firebase console — a code deploy alone does
// NOT update security rules.
const SETTINGS_FIELDS = ["savedGroups", "presence", "logoText", "logoData", "adminPass", "leaderboardFormat", "compareIds", "inactivityDays", "minGamesToShow", "rankingsFilterEnabled", "rankingsConfidenceFilterEnabled"];

function subRef(name) {
  return collection(db, "picklerank", DB_DOC_ID, name);
}

// Firestore does not allow an array to directly contain another array as an
// element (e.g. teams: [["p1","p2"], ["p3","p4"]] is rejected). The old code
// dodged this by storing matches as one big JSON *string*, which hid the
// nested-array structure from Firestore entirely. Now that each match is a
// real document, we need to encode/decode nested arrays ourselves:
// on the way in, any array found as an element of another array gets wrapped
// as { __arr: [...] }; on the way out, that wrapper is unwrapped back to a
// plain array. Recursive, so it's safe regardless of nesting depth or which
// field it shows up in.
function encodeForFirestore(value) {
  if (Array.isArray(value)) {
    return value.map(v => Array.isArray(v) ? { __arr: encodeForFirestore(v) } : encodeForFirestore(v));
  }
  if (value && typeof value === "object") {
    const out = {};
    for (const k in value) out[k] = encodeForFirestore(value[k]);
    return out;
  }
  return value;
}

function decodeFromFirestore(value) {
  if (Array.isArray(value)) {
    return value.map(v => decodeFromFirestore(v));
  }
  if (value && typeof value === "object") {
    if (Object.prototype.hasOwnProperty.call(value, "__arr") && Object.keys(value).length === 1) {
      return decodeFromFirestore(value.__arr);
    }
    const out = {};
    for (const k in value) out[k] = decodeFromFirestore(value[k]);
    return out;
  }
  return value;
}

// Diff two id-keyed arrays. Returns which items need to be written (new or
// changed) and which ids need to be deleted (present before, gone now).
function diffById(prevList, nextList) {
  const prevMap = new Map((prevList || []).map(x => [String(x.id), x]));
  const nextMap = new Map((nextList || []).map(x => [String(x.id), x]));
  const changed = [];
  for (const [id, item] of nextMap) {
    const old = prevMap.get(id);
    if (!old || JSON.stringify(old) !== JSON.stringify(item)) changed.push(item);
  }
  const deletedIds = [];
  for (const id of prevMap.keys()) {
    if (!nextMap.has(id)) deletedIds.push(id);
  }
  return { changed, deletedIds };
}

// ─── Offline-aware State Persistence ─────────────────────────────────────────
//
// Architecture:
//   1. LOAD:  Try Firestore (with 8s timeout). On success, mirror to localStorage
//             as "pr_state_cache" so it's available on next offline load.
//             If Firestore fails/times out (offline), use the cached snapshot.
//   2. SAVE:  Always write to Firestore (SDK queues offline writes automatically).
//             Also mirror to localStorage so the cache stays fresh.
//   3. QUEUE: New matches added while offline go into "pr_pending_matches" in
//             localStorage. On reconnect, they're merged into Firestore before
//             any other write, preserving chronological order.
//
const CACHE_KEY     = "pr_state_cache";
const PENDING_KEY   = "pr_pending_matches";
const CACHE_VERSION = 1;

export function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // If version matches, return as-is
    if (parsed.v === CACHE_VERSION) return parsed.data;
    // Version mismatch: older cache — merge with blankState to fill any missing fields
    // This prevents cache invalidation on every schema update
    if (parsed.data) {
      console.info("Cache version mismatch — merging with defaults");
      return { ...blankState(), ...parsed.data };
    }
    return null;
  } catch { return null; }
}

function writeCache(state) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ v: CACHE_VERSION, data: state, ts: Date.now() }));
  } catch {}
}

export function readPendingMatches() {
  try { return JSON.parse(localStorage.getItem(PENDING_KEY) || "[]"); } catch { return []; }
}

export function writePendingMatches(matches) {
  try { localStorage.setItem(PENDING_KEY, JSON.stringify(matches)); } catch {}
}

export function clearPendingMatches() {
  try { localStorage.removeItem(PENDING_KEY); } catch {}
}

export function queueMatchOffline(match) {
  const pending = readPendingMatches();
  pending.push(match);
  writePendingMatches(pending);
}

const PENDING_PLAYERS_KEY = "pr_pending_players";
const PENDING_TRASH_KEY   = "pr_pending_trash";

// ─── Offline Player Queue ─────────────────────────────────────────────────────
export function readPendingPlayers() {
  try { return JSON.parse(localStorage.getItem(PENDING_PLAYERS_KEY) || "[]"); } catch { return []; }
}
export function writePendingPlayers(players) {
  try { localStorage.setItem(PENDING_PLAYERS_KEY, JSON.stringify(players)); } catch {}
}
export function clearPendingPlayers() {
  try { localStorage.removeItem(PENDING_PLAYERS_KEY); } catch {}
}
export function queuePlayerOffline(player) {
  const pending = readPendingPlayers();
  const existingIdx = pending.findIndex(p => p.id === player.id);
  if (existingIdx >= 0) pending[existingIdx] = player; // Update if editing offline
  else pending.push(player); // Add if new offline
  writePendingPlayers(pending);
}
// Write a batch of items to a subcollection, one document per item, keyed by
// item.id. Chunked to Firestore's 500-operation-per-batch limit.
async function writeItemsToCollection(name, items) {
  for (let i = 0; i < items.length; i += 450) {
    const chunk = items.slice(i, i + 450);
    const batch = writeBatch(db);
    chunk.forEach(item => batch.set(doc(db, "picklerank", DB_DOC_ID, name, String(item.id)), encodeForFirestore(item)));
    await batch.commit();
  }
}

export async function syncPendingPlayers() {
  const pending = readPendingPlayers();
  if (pending.length === 0) return 0;
  try {
    // Each player is its own document — just write them. No read-modify-write,
    // so there's nothing for a concurrent writer to collide with.
    await writeItemsToCollection("players", pending);
    clearPendingPlayers();
    return pending.length;
  } catch (e) {
    console.error("syncPendingPlayers failed:", e);
    return 0;
  }
}

// ─── Offline Trash Queue ──────────────────────────────────────────────────────
export function readPendingTrash() {
  try { return JSON.parse(localStorage.getItem(PENDING_TRASH_KEY) || "[]"); } catch { return []; }
}
export function writePendingTrash(trash) {
  try { localStorage.setItem(PENDING_TRASH_KEY, JSON.stringify(trash)); } catch {}
}
export function clearPendingTrash() {
  try { localStorage.removeItem(PENDING_TRASH_KEY); } catch {}
}
export function queueTrashOffline(trashItem) {
  const pending = readPendingTrash();
  const existingIdx = pending.findIndex(t => t.id === trashItem.id);
  if (existingIdx >= 0) pending[existingIdx] = trashItem;
  else pending.push(trashItem);
  writePendingTrash(pending);
}
export async function syncPendingTrash() {
  const pending = readPendingTrash();
  if (pending.length === 0) return 0;
  try {
    await writeItemsToCollection("trash", pending);
    clearPendingTrash();
    return pending.length;
  } catch (e) {
    console.error("syncPendingTrash failed:", e);
    return 0;
  }
}

// Real-time Firestore listener — restores live sync between devices.
// Subscribes to the main settings doc PLUS each of the four subcollections
// (players/matches/trash/events) independently. Each one calls onChange with
// ONLY the field(s) it owns (never a merged snapshot of everything), so an
// update to one never risks stomping another. Returns an unsubscribe
// function that tears down all five listeners.
export function subscribeToState(onChange) {
  // Each listener reports ONLY the field(s) it actually owns — never the
  // whole merged state. Previously this maintained one shared `merged`
  // object and re-broadcast the ENTIRE thing on every single listener
  // firing, including settings fields like inactivityDays. Since the 5
  // listeners (main doc + 4 subcollections) have no guaranteed ordering,
  // an unrelated collection update (e.g. adding a match) could fire before
  // the settings listener had caught up with a recent change, re-sending
  // the still-default inactivityDays and silently reverting it — this was
  // the actual cause of Rankings Settings "resetting" after other actions.
  // Emitting narrow per-listener patches makes that class of bug
  // structurally impossible: a matches update can only ever touch
  // state.matches, never anything else.
  const mainRef = doc(db, "picklerank", DB_DOC_ID);
  const unsubMain = onSnapshot(mainRef, (snap) => {
    if (!snap.exists()) return;
    const data = snap.data();
    const patch = {};
    SETTINGS_FIELDS.forEach(key => { if (data[key] !== undefined) patch[key] = decodeFromFirestore(data[key]); });
    if (Object.keys(patch).length > 0) onChange(patch);
  }, (err) => console.warn("subscribeToState[settings]:", err));

  const unsubs = COLLECTION_FIELDS.map(name =>
    onSnapshot(subRef(name), (snap) => {
      onChange({ [name]: snap.docs.map(d => decodeFromFirestore(d.data())) });
    }, (err) => console.warn(`subscribeToState[${name}]:`, err))
  );

  return () => { unsubMain(); unsubs.forEach(u => u()); };
}

// Diff-based save: compares `prevShared` (the last state we know this client
// already reflected) against `nextShared` (the new local state) and writes
// ONLY the players/matches/trash/events that actually changed or were
// removed, plus only the settings fields that changed. Every write targets a
// single document — never a whole array/collection — so two clients saving
// at nearly the same time can never wipe each other's data, even if one of
// them is working from a slightly stale snapshot.
export async function saveState(nextShared, prevShared) {
  // Write to localStorage cache FIRST — synchronously — before any async network call.
  writeCache(nextShared);

  const prev = prevShared || blankState();
  const next = nextShared || blankState();

  try {
    const allChanges = [];
    for (const name of COLLECTION_FIELDS) {
      const { changed, deletedIds } = diffById(prev[name], next[name]);
      changed.forEach(item => allChanges.push({ type: "set", ref: doc(db, "picklerank", DB_DOC_ID, name, String(item.id)), data: encodeForFirestore(item) }));
      deletedIds.forEach(id => allChanges.push({ type: "delete", ref: doc(db, "picklerank", DB_DOC_ID, name, String(id)) }));
    }

    const settingsPatch = {};
    for (const key of SETTINGS_FIELDS) {
      if (JSON.stringify(prev[key]) !== JSON.stringify(next[key])) {
        settingsPatch[key] = next[key] === undefined ? null : next[key];
      }
    }
    if (Object.keys(settingsPatch).length > 0) {
      allChanges.push({ type: "set", ref: doc(db, "picklerank", DB_DOC_ID), data: encodeForFirestore(settingsPatch), merge: true });
    }

    // Firestore batches cap at 500 ops, so chunk defensively (e.g. "clear all data").
    for (let i = 0; i < allChanges.length; i += 450) {
      const chunk = allChanges.slice(i, i + 450);
      const batch = writeBatch(db);
      chunk.forEach(op => op.type === "set" ? batch.set(op.ref, op.data, op.merge ? { merge: true } : undefined) : batch.delete(op.ref));
      await batch.commit();
    }
    return { ok: true };
  } catch (e) {
    // Offline or error — cache was already written above, so data is safe.
    console.warn("saveState: Firestore unavailable, data cached locally:", e.message);
    // permission-denied means Firestore's security rules rejected the write
    // outright — unlike an offline/network blip, this will NEVER self-heal
    // by retrying, no matter how many times the app tries again. This is
    // exactly the failure mode that silently blocked Rankings Settings for
    // a long time: the rules whitelist hadn't been updated to match a
    // newer field the app was trying to save, so every attempt failed
    // silently here with nothing visible to the user. Returning the error
    // code lets the caller surface a real warning for this specific case,
    // while staying quiet for ordinary connectivity issues.
    return { ok: false, code: e.code, message: e.message };
  }
}

// ─── ONE-TIME MIGRATION ────────────────────────────────────────────────────────
// Moves the OLD schema (players array + matches/trash JSON strings, all on the
// single main_group doc) into the NEW schema (one document per item, in
// players/matches/trash/events subcollections). Safe to call more than once —
// it skips any collection that already has documents in it, and it removes
// the legacy fields from the main doc once migrated so they can't be read by
// mistake later. Call this once (e.g. from the browser console:
// `import('./engine.js').then(m => m.migrateToSubcollections())`) after
// deploying this version, BEFORE anyone starts using the app again.
export async function migrateToSubcollections() {
  const mainRef = doc(db, "picklerank", DB_DOC_ID);
  const mainSnap = await getDoc(mainRef);
  if (!mainSnap.exists()) return { migrated: false, reason: "main doc does not exist" };
  const legacy = mainSnap.data();

  const results = {};
  for (const name of COLLECTION_FIELDS) {
    const existingSnap = await getDocs(subRef(name));
    if (!existingSnap.empty) {
      results[name] = `skipped — ${existingSnap.size} docs already exist`;
      continue;
    }
    let items = legacy[name];
    if (typeof items === "string") {
      try { items = JSON.parse(items); } catch { items = []; }
    }
    if (!Array.isArray(items) || items.length === 0) {
      results[name] = "skipped — no legacy data found";
      continue;
    }
    await writeItemsToCollection(name, items);
    results[name] = `migrated ${items.length} items`;
  }

  // Remove legacy fields from the main doc so they never shadow the new data.
  const deletion = {};
  COLLECTION_FIELDS.forEach(name => { if (legacy[name] !== undefined) deletion[name] = deleteField(); });
  if (Object.keys(deletion).length > 0) {
    await updateDoc(mainRef, deletion);
  }

  console.info("migrateToSubcollections results:", results);
  return { migrated: true, results };
}

// One-time cleanup: strips any field on the main doc that isn't in
// SETTINGS_FIELDS. An older version of the app accidentally synced local-only
// settings (accentId, activeView, favoredPlayerIds, fontId, historyPlayerId,
// isAdmin, langId, etc.) up to Firestore — this removes that leftover cruft
// so the doc only contains what's actually meant to be shared. Safe to run
// more than once; it's a no-op if there's nothing stray left. Run it once
// from the browser console the same way as migrateToSubcollections:
// `import('./engine.js').then(m => m.cleanupStrayMainDocFields().then(console.log))`
export async function cleanupStrayMainDocFields() {
  const mainRef = doc(db, "picklerank", DB_DOC_ID);
  const mainSnap = await getDoc(mainRef);
  if (!mainSnap.exists()) return { cleaned: false, reason: "main doc does not exist" };
  const data = mainSnap.data();

  const strayKeys = Object.keys(data).filter(key => !SETTINGS_FIELDS.includes(key));
  if (strayKeys.length === 0) return { cleaned: true, removed: [] };

  const deletion = {};
  strayKeys.forEach(key => { deletion[key] = deleteField(); });
  await updateDoc(mainRef, deletion);

  console.info("cleanupStrayMainDocFields removed:", strayKeys);
  return { cleaned: true, removed: strayKeys };
}

export async function loadState() {
  // If clearly offline, skip the network call entirely and use cache immediately
  if (!navigator.onLine) {
    const cached = readCache();
    if (cached) return cached;
    return blankState();
  }
  // Online: try Firestore with a timeout — fetching 1 doc + 4 subcollections in parallel
  try {
    const mainRef = doc(db, "picklerank", DB_DOC_ID);
    const fetchPromise = Promise.all([
      getDoc(mainRef),
      ...COLLECTION_FIELDS.map(name => getDocs(subRef(name)))
    ]);
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Firestore timeout")), 8000)
    );
    const [mainSnap, ...collectionSnaps] = await Promise.race([fetchPromise, timeoutPromise]);

    const data = blankState();
    if (mainSnap.exists()) {
      const mainData = mainSnap.data();
      // Whitelist: only pull known settings fields — see note in subscribeToState.
      SETTINGS_FIELDS.forEach(key => { if (mainData[key] !== undefined) data[key] = decodeFromFirestore(mainData[key]); });
    }
    COLLECTION_FIELDS.forEach((name, i) => {
      data[name] = collectionSnaps[i].docs.map(d => decodeFromFirestore(d.data()));
    });

    writeCache(data); // keep cache fresh
    return data;
  } catch (e) {
    // Network error or timeout — use localStorage cache
    console.warn("loadState: Firestore unavailable, using local cache:", e.message);
    const cached = readCache();
    if (cached) return cached;
    return blankState();
  }
}

// Merge queued offline matches into Firestore and clear the queue.
// Called by App.jsx when isOnline flips true. Each match is its own document,
// so this is a plain write — no read-modify-write, no dedup risk.
export async function syncPendingMatches() {
  const pending = readPendingMatches();
  if (pending.length === 0) return 0;
  try {
    await writeItemsToCollection("matches", pending);
    clearPendingMatches();
    // Update local cache with the merged matches so a page refresh shows correct data
    try {
      const cached = readCache() || blankState();
      const map = new Map((cached.matches || []).map(m => [String(m.id), m]));
      pending.forEach(m => map.set(String(m.id), m));
      cached.matches = Array.from(map.values());
      writeCache(cached);
    } catch {}
    return pending.length;
  } catch (e) {
    console.error("syncPendingMatches failed:", e);
    return 0;
  }
}

export function patchPlayerRatings(players) {
  return players.map(p => ({
    ...p,
    ratingSingles: p.ratingSingles ?? p.baseRating ?? DEFAULT_RATING,
    ratingDoubles: p.ratingDoubles ?? p.baseRating ?? DEFAULT_RATING,
    ratingHistorySingles: p.ratingHistorySingles ?? [{ rating: p.baseRating ?? DEFAULT_RATING, date: p.joinedDate || new Date().toISOString() }],
    ratingHistoryDoubles: p.ratingHistoryDoubles ?? [{ rating: p.baseRating ?? DEFAULT_RATING, date: p.joinedDate || new Date().toISOString() }]
  }));
}

export async function pingPresence(playerId, sessionId, loginAt) {
  if (!playerId) return;
  try {
    const docRef = doc(db, "picklerank", "main_group");
    await updateDoc(docRef, { [`presence.${playerId}`]: { ts: Date.now(), sid: sessionId || "", loginAt: loginAt || 0 } });
  } catch (e) {
    // Fails silently if offline
  }
}

// Called when a user logs OUT or switches to a different player —
// sets their timestamp to 0 so the green dot disappears immediately for everyone.
export async function clearPresence(playerId) {
  if (!playerId) return;
  try {
    const docRef = doc(db, "picklerank", "main_group");
    await updateDoc(docRef, { [`presence.${playerId}`]: { ts: 0, sid: "", loginAt: 0 } });
  } catch (e) {
    // Fails silently if offline
  }
}

// Clear Local Storage cache and sessionStorage when the user logs out or switches accounts.
export function clearLocalCache() {
  localStorage.removeItem(STORAGE_KEY); // Wipes your main match data cache
  localStorage.removeItem("user_settings"); // Wipes user-specific preferences
  sessionStorage.clear(); // Wipes draft states (QuickLog, Match modes)
  console.log("Local cache cleared for user logout.");
}

// Shared logout flow — was previously local to Settings.jsx, now also used
// from Profile.jsx's own logout button. Wipes per-session drafts so the next
// person on this device never sees a half-finished match log, event, or
// tournament bracket left behind by whoever was logged in before them.
export function performLogout(setUser, nav) {
  try {
    const keysToRemove = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (!k) continue;
      if (k.startsWith("logMatch:") || k.startsWith("session:") ||
          k.startsWith("kotc:") || k.startsWith("tourney:") ||
          k.startsWith("events:") || k.startsWith("player:") ||
          k.startsWith("event:")) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach(k => sessionStorage.removeItem(k));
  } catch (e) { /* sessionStorage may be unavailable */ }

  clearLocalCache();
  setUser({
    myPlayerId: "", guestMode: false, pendingAutoLink: false, verifiedHash: "", isAdmin: false,
    // Also clear this device's flat appearance defaults. These only exist as
    // a pre-login preview (the Welcome screen) and a fallback for identities
    // with nothing of their own to persist to (Admin has no player record).
    // Left alone, whoever just logged out — Admin especially — leaves their
    // look behind for the next person, and it can get permanently baked into
    // a brand-new player's account via the first-login seeding in App.jsx.
    langId: undefined, modeId: undefined, accentId: undefined, fontId: undefined, zoomLevel: undefined
  });
  nav("dashboard");
}

// Quick Log floater on/off — single source of truth for both the read and
// the write side, used by the header icon, the Profile settings card, and
// App.jsx's own render-the-floater check. Previously each of these computed
// the enabled/disabled value with its own copy of this same fallback chain.
export function getQuickLogEnabled(user) {
  const pref = (user?.myPlayerId && user.preferences) ? user.preferences[user.myPlayerId] : {};
  return user?.myPlayerId ? (pref?.quickLogEnabled ?? true) : (user?.quickLogEnabled ?? true);
}
export function toggleQuickLogEnabled(user, setUser) {
  const isEnabled = getQuickLogEnabled(user);
  if (user.myPlayerId) {
    setUser(prev => ({
      ...prev,
      preferences: {
        ...(prev.preferences || {}),
        [user.myPlayerId]: { ...((prev.preferences || {})[user.myPlayerId] || {}), quickLogEnabled: !isEnabled }
      }
    }));
  } else {
    setUser({ quickLogEnabled: !isEnabled });
  }
}

// ─── Feature: Balanced Team Suggester ─────────────────────────────────────────
// Given 4 player IDs + a rating map, returns all 3 possible pairings sorted
// by fairness (smallest avg-rating gap = most balanced first).
export function suggestBalancedTeams(ids, ratingMap) {
  if (ids.length !== 4) return [];
  const r = id => ratingMap[id] ?? DEFAULT_RATING;
  const pairings = [
    { t1: [ids[0], ids[1]], t2: [ids[2], ids[3]] },
    { t1: [ids[0], ids[2]], t2: [ids[1], ids[3]] },
    { t1: [ids[0], ids[3]], t2: [ids[1], ids[2]] },
  ].map(p => {
    const avg1 = (r(p.t1[0]) + r(p.t1[1])) / 2;
    const avg2 = (r(p.t2[0]) + r(p.t2[1])) / 2;
    return { ...p, avg1, avg2, gap: Math.abs(avg1 - avg2) };
  });
  return pairings.sort((a, b) => a.gap - b.gap);
}

// ─── Feature: Partner Matrix ──────────────────────────────────────────────────
// For every pair of players who have been on the same doubles team, computes
// their combined W/L record as partners.
// Returns: { "idA|idB": { wins, total, pct } } (key is always sorted low→high)
export function computePartnerMatrix(matches) {
  const stats = {};
  const key = (a, b) => [a, b].sort().join('|');

  (matches || []).filter(m => m.type === 'doubles' && m.teams?.length === 2).forEach(m => {
    m.teams.forEach((team, ti) => {
      if (!team || team.length < 2) return;
      const matchWon = m.winnerTeam === ti;

      // Count games won/lost for this team within this match.
      // g.a = team-0 score, g.b = team-1 score — so use ti to read the right side.
      let gamesWon = 0, gamesLost = 0;
      (m.games || []).forEach(g => {
        if (isNaN(g.a) || isNaN(g.b)) return;
        const thisTeamScore = ti === 0 ? g.a : g.b;
        const oppTeamScore  = ti === 0 ? g.b : g.a;
        if (thisTeamScore > oppTeamScore) gamesWon++;
        else if (oppTeamScore > thisTeamScore) gamesLost++;
        // equal scores ignored (shouldn't happen with validated scores)
      });

      for (let i = 0; i < team.length; i++) {
        for (let j = i + 1; j < team.length; j++) {
          const k = key(team[i], team[j]);
          if (!stats[k]) stats[k] = { wins: 0, total: 0, gamesWon: 0, gamesLost: 0 };
          stats[k].total++;
          if (matchWon) stats[k].wins++;
          stats[k].gamesWon  += gamesWon;
          stats[k].gamesLost += gamesLost;
        }
      }
    });
  });

  // Compute derived percentages
  Object.values(stats).forEach(s => {
    s.pct     = s.total > 0               ? Math.round(s.wins / s.total * 100) : null;
    s.gamePct = (s.gamesWon + s.gamesLost) > 0
      ? Math.round(s.gamesWon / (s.gamesWon + s.gamesLost) * 100)
      : null;
  });

  return stats;
}

// Shared single points tally helper for Session, Rotation, and Event summaries
function tallyPlayerPoints(matches) {
  const pts = {};
  const touch = id => (pts[id] = pts[id] || { pointsFor: 0, pointsAgainst: 0 });
  (matches || []).forEach(m => {
    if (!m.teams) return;
    (m.games || []).forEach(gm => {
      (m.teams[0] || []).forEach(pid => { if (pid) { touch(pid).pointsFor += gm.a || 0; touch(pid).pointsAgainst += gm.b || 0; } });
      (m.teams[1] || []).forEach(pid => { if (pid) { touch(pid).pointsFor += gm.b || 0; touch(pid).pointsAgainst += gm.a || 0; } });
    });
  });
  return pts;
}

// ─── Feature: Session Summary ─────────────────────────────────────────────────
// Given just-logged matches and the full post-session derived players array,
// computes a rich summary for the recap card (reused by SessionMode & RotationMode).
export function computeSessionSummary(sessionMatches, preMatchPlayers, postMatchPlayers) {
  const getName = id => postMatchPlayers.find(p => p.id === id)?.name ?? "Deleted User";
  const getPost = id => postMatchPlayers.find(p => p.id === id);
  const getPre  = id => preMatchPlayers.find(p => p.id === id);
  const allIds  = [...new Set(sessionMatches.flatMap(m => m.teams.flat()))];
  const ptsMap  = tallyPlayerPoints(sessionMatches);

  // Per-player session W/L, pointsFor/pointsAgainst/diff, and rating delta
  const playerStats = allIds.map(id => {
    const wins   = sessionMatches.filter(m => m.teams[m.winnerTeam].includes(id)).length;
    const losses = sessionMatches.filter(m => m.teams[m.winnerTeam === 0 ? 1 : 0].includes(id)).length;
    const preRating  = getPre(id)?.ratingDoubles  ?? DEFAULT_RATING;
    const postRating = getPost(id)?.ratingDoubles ?? DEFAULT_RATING;
    const delta = postRating - preRating;
    const pointsFor = ptsMap[id]?.pointsFor || 0;
    const pointsAgainst = ptsMap[id]?.pointsAgainst || 0;
    const diff = pointsFor - pointsAgainst;
    return { id, name: getName(id), wins, losses, pointsFor, pointsAgainst, diff, preRating, postRating, delta };
  });

  // MVP = most wins; tiebreak = most rating gain
  const mvp = [...playerStats].sort((a, b) => b.wins - a.wins || b.delta - a.delta)[0];

  // Most improved = biggest positive delta
  const mostImproved = [...playerStats].sort((a, b) => b.delta - a.delta)[0];

  // Total points played
  const totalPts = sessionMatches.reduce((s, m) => {
    return s + (m.games || []).reduce((gs, g) => gs + (g.a || 0) + (g.b || 0), 0);
  }, 0);

  // Scores per match
  const matchSummaries = sessionMatches.map(m => {
    const t1 = m.teams[0].map(getName).join(' & ');
    const t2 = m.teams[1].map(getName).join(' & ');
    const score = (m.games || []).map(g => `${g.a}–${g.b}`).join(', ');
    const winnerLabel = m.teams[m.winnerTeam].map(getName).join(' & ');
    return { t1, t2, score, winnerLabel, winnerTeam: m.winnerTeam };
  });

  return { playerStats, mvp, mostImproved, totalPts, matchSummaries };
}

// ─── Feature: Event History ────────────────────────────────────────────────
// Groups individually-logged matches back into the "event" they came from —
// a Session, King of the Court, or Tournament (SE/DE/RR) — using the notes
// prefix + "#N" number that each mode stamps onto its matches at log time
// (see session_round_note / kotc_match_note / tourney_match_note above).
// getSessionNum() scopes N to a single calendar day, so the day is part of
// the grouping key too, or two different events on different days would
// collide under the same "#1".
const EVENT_MODE_DEFS = [
  { mode: "session",  prefix: "Session",              icon: "🔄" },
  { mode: "rotation", prefix: "Rotation",             icon: "🔁", sysNoteKey: "rotation_round_note" },
  { mode: "kotc",     prefix: "King of the Court",     icon: "👑" },
  { mode: "se",       prefix: "Single Elimination",    icon: "🏆" },
  { mode: "de",       prefix: "Double Elimination",    icon: "🏆" },
  { mode: "rr",       prefix: "Round Robin",           icon: "🏆" },
];

export function groupMatchesIntoEvents(matches, players) {
  const getName = id => players.find(p => p.id === id)?.name ?? "Deleted User";
  const raw = new Map();
  (matches || []).forEach(m => {
    if (!m.notes && !m.sysNoteKey) return;
    const def = EVENT_MODE_DEFS.find(d =>
      (d.sysNoteKey && m.sysNoteKey === d.sysNoteKey) ||
      (m.notes && m.notes.startsWith(d.prefix))
    );
    if (!def) return;
    const numMatch = (m.notes || "").match(/#(\d+)/);
    const num = numMatch ? numMatch[1] : (m.sysNoteVars?.num != null ? String(m.sysNoteVars.num) : "1");
    const dayStr = toYYYYMMDD(new Date(m.date));
    const key = `${def.mode}|${dayStr}|${num}`;
    if (!raw.has(key)) raw.set(key, { key, mode: def.mode, def, num, dayStr, matches: [] });
    raw.get(key).matches.push(m);
  });

  return Array.from(raw.values()).map(g => {
    const sortedMatches = [...g.matches].sort((a, b) => new Date(a.date) - new Date(b.date));

    // Per-player W/L, net rating delta, and point differential across the event
    const ptsMap = tallyPlayerPoints(sortedMatches);
    const record = {};
    const touch = id => (record[id] = record[id] || { wins: 0, losses: 0, ratingDelta: 0, singlesDelta: 0, doublesDelta: 0, singlesPlayed: 0, doublesPlayed: 0, pointsFor: 0, pointsAgainst: 0 });
    sortedMatches.forEach(m => {
      if (m.winnerTeam == null || !m.teams) return;
      const loseIdx = m.winnerTeam === 0 ? 1 : 0;
      const isSingles = m.type === "singles";
      (m.teams[m.winnerTeam] || []).forEach(pid => { if (pid) touch(pid).wins++; });
      (m.teams[loseIdx] || []).forEach(pid => { if (pid) touch(pid).losses++; });
      [...(m.teams[0] || []), ...(m.teams[1] || [])].forEach(pid => {
        if (!pid) return;
        if (isSingles) touch(pid).singlesPlayed++; else touch(pid).doublesPlayed++;
      });
      // Singles deltas move ratingSingles, doubles deltas move ratingDoubles —
      // two separate scales — so they're accumulated apart and surfaced as
      // distinct S / D figures, never summed into one combined number.
      Object.entries(m.ratingDeltas || {}).forEach(([pid, d]) => {
        touch(pid).ratingDelta += d;
        if (isSingles) touch(pid).singlesDelta += d; else touch(pid).doublesDelta += d;
      });
    });
    Object.entries(ptsMap).forEach(([pid, p]) => {
      touch(pid).pointsFor = p.pointsFor;
      touch(pid).pointsAgainst = p.pointsAgainst;
    });
    const playerRows = Object.entries(record)
      .map(([pid, rec]) => ({ pid, name: getName(pid), ...rec, diff: rec.pointsFor - rec.pointsAgainst }))
      .sort((a, b) => (b.wins - b.losses) - (a.wins - a.losses) || b.wins - a.wins || b.diff - a.diff);

    const totalGames = sortedMatches.reduce((s, m) => s + (m.games?.length || 0), 0);
    const venue = sortedMatches.find(m => m.venue)?.venue || null;
    const date = sortedMatches[sortedMatches.length - 1]?.date;

    // Champion / King resolution — differs per mode
    let champion = null;
    if (g.mode === "kotc") {
      if (playerRows.length) champion = { ids: [playerRows[0].pid], label: playerRows[0].name };
    } else if (g.mode === "se" || g.mode === "de") {
      const finalRoundName = g.mode === "se" ? "Final" : "Grand Final";
      const finalMatch = sortedMatches.find(m =>
        m.sysNoteVars?.round === finalRoundName || new RegExp(`:\\s*${finalRoundName}$`).test(m.notes || "")
      );
      if (finalMatch && finalMatch.winnerTeam != null) {
        const winIds = finalMatch.teams[finalMatch.winnerTeam] || [];
        champion = { ids: winIds, label: winIds.map(getName).join(" & ") };
      }
    } else if (g.mode === "rr") {
      const teamTally = {};
      sortedMatches.forEach(m => {
        if (m.winnerTeam == null || !m.teams) return;
        const t1key = [...(m.teams[0] || [])].sort().join("|");
        const t2key = [...(m.teams[1] || [])].sort().join("|");
        teamTally[t1key] = teamTally[t1key] || { ids: m.teams[0], wins: 0, diff: 0 };
        teamTally[t2key] = teamTally[t2key] || { ids: m.teams[1], wins: 0, diff: 0 };
        const a = (m.games || []).reduce((s, gm) => s + (gm.a || 0), 0);
        const b = (m.games || []).reduce((s, gm) => s + (gm.b || 0), 0);
        if (m.winnerTeam === 0) { teamTally[t1key].wins++; teamTally[t1key].diff += (a - b); teamTally[t2key].diff += (b - a); }
        else { teamTally[t2key].wins++; teamTally[t2key].diff += (b - a); teamTally[t1key].diff += (a - b); }
      });
      const sortedTeams = Object.values(teamTally).sort((x, y) => y.wins - x.wins || y.diff - x.diff);
      if (sortedTeams.length) champion = { ids: sortedTeams[0].ids, label: sortedTeams[0].ids.map(getName).join(" & ") };
    }

    return {
      key: g.key, mode: g.mode, num: g.num, dayStr: g.dayStr, date, icon: g.def.icon,
      matches: sortedMatches, playerRows, totalMatches: sortedMatches.length, totalGames, venue, champion,
    };
  }).sort((a, b) => new Date(b.date) - new Date(a.date));
}

// ─── Feature: Match of the Day ────────────────────────────────────────────────
// Finds the single most interesting match from the last 24h (or last session).
// Scores each match on: upset factor + score tightness + rating swing magnitude.
export function computeMatchOfDay(matches, players, dayOffset = 0) {
  const earliestMatchTime = (matches || []).reduce((min, m) => {
    const t = m.date ? new Date(m.date).getTime() : Infinity;
    return t < min ? t : min;
  }, Infinity);

  if (!matches?.length) return { best: null, label: "", canGoOlder: false };

  const now = new Date();
  const targetDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset);
  const windowStart = targetDay.getTime();
  const windowEnd = new Date(targetDay.getFullYear(), targetDay.getMonth(), targetDay.getDate() + 1).getTime();
  const label = targetDay.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  const canGoOlder = earliestMatchTime < windowStart;

  let pool = matches.filter(m => m.date && new Date(m.date).getTime() >= windowStart && new Date(m.date).getTime() < windowEnd);
  // "Today" specifically falls back to the most recent matches if nothing's
  // been logged yet today — keeps the existing behavior of always showing
  // something interesting on a quiet day. Past days you navigate back to
  // intentionally show nothing if that specific day had no matches, since
  // the whole point of browsing back is to see what a specific day
  // actually had, not a fallback from a different day.
  if (pool.length === 0 && dayOffset === 0) {
    pool = matches.slice(-5);
  }
  if (pool.length === 0) return { best: null, label, canGoOlder };

  const getName = id => players.find(p => p.id === id)?.name ?? "Deleted User";
  let best = null, bestScore = -1;

  pool.forEach(m => {
    if (!m.teams || !m.ratingSnaps || !m.ratingDeltas) return;
    const wTeam = m.teams[m.winnerTeam] || [];
    const lTeam = m.teams[m.winnerTeam === 0 ? 1 : 0] || [];
    const winAvg = wTeam.reduce((s, id) => s + (m.ratingSnaps[id] ?? 3), 0) / Math.max(1, wTeam.length);
    const loseAvg = lTeam.reduce((s, id) => s + (m.ratingSnaps[id] ?? 3), 0) / Math.max(1, lTeam.length);
    const upsetFactor = Math.max(0, loseAvg - winAvg); // positive = underdog won

    // Tightness: total points scored / max possible points (higher = tighter game)
    const totalPts = (m.games || []).reduce((s, g) => s + (g.a || 0) + (g.b || 0), 0);
    const maxPts = (m.games || []).reduce((s, g) => s + Math.max(g.a || 0, g.b || 0) * 2, 0);
    const tightness = maxPts > 0 ? totalPts / maxPts : 0;

    // Max rating swing among all players
    const maxSwing = Object.values(m.ratingDeltas || {}).reduce((s, d) => Math.max(s, Math.abs(d)), 0);

    const interestScore = upsetFactor * 3 + tightness * 1.5 + maxSwing * 2;
    if (interestScore > bestScore) {
      bestScore = interestScore;
      best = { match: m, upsetFactor, tightness, maxSwing, winTeam: wTeam.map(getName), loseTeam: lTeam.map(getName) };
    }
  });
  return { best, label, canGoOlder };
}

// ─── Feature: Player of the Month ────────────────────────────────────────────
// Returns top gainers over the last 30 days, sorted by rating gain (doubles).
// ─── Feature: Player of the Month ─────────────────────────────────────────────
// Eligibility gate prevents brand-new players from "winning" via 2-3 lucky
// provisional matches. A real PoTM requires:
//   - 10+ total games played (sustained commitment)
//   - 5+ games within the current window (active recent participation)
export const POTM_MIN_TOTAL_GAMES   = 10;
export const POTM_MIN_WINDOW_GAMES  = 5;
// Players of the Week uses a lower window-games gate than the month version —
// a full calendar week naturally has far fewer opportunities to rack up 5
// games than a full month does, so requiring the same 5 would exclude nearly
// everyone every single week.
export const POW_MIN_WINDOW_GAMES   = 2;

// Shared aggregation: given an explicit [windowStart, windowEnd) calendar
// range, compute each player's net rating gain from matches within that
// range, ranked highest-first. Using real calendar boundaries (rather than
// Date.now() - N days) means numbers don't drift day to day just from time
// passing — they only change when something is actually added within the
// window, and reset cleanly when the window rolls over (new month / week).
//
// "Gain" is the sum of the player's own per-match rating changes (ratingDeltas)
// for their in-window matches — never (end snapshot − start snapshot). A
// player who mixes singles and doubles in one window has two ratings on two
// separate scales, so a snapshot difference across formats is meaningless;
// summing the stored per-match deltas is scale-safe and also splits cleanly
// into an S / D breakdown. It's likewise unaffected by anything that happened
// to their live rating after the window closed.
function computeRatingGainers(players, matches, windowStart, windowEnd, minWindowGames) {
  const windowMatches = matches.filter(m => {
    if (!m.date) return false;
    const t = new Date(m.date).getTime();
    return t >= windowStart && t < windowEnd;
  });
  if (!windowMatches.length) return [];

  return players.map(p => {
    const playerMatches = windowMatches
      .filter(m => m.teams?.flat().includes(p.id))
      .sort((a, b) => {
        const dateDiff = new Date(a.date) - new Date(b.date);
        if (dateDiff !== 0) return dateDiff;
        return String(a.id).localeCompare(String(b.id));
      });
    if (!playerMatches.length) return null;

    // Eligibility gates
    if ((p.gamesPlayed || 0) < POTM_MIN_TOTAL_GAMES) return null;
    if (playerMatches.length < minWindowGames) return null;

    // Sum each in-window match's own rating change for this player, kept split
    // by format so the card can show an S / D breakdown. The rank metric is
    // the combined total — total rating points earned across all their play.
    let singlesGain = 0, doublesGain = 0, singlesPlayed = 0, doublesPlayed = 0;
    playerMatches.forEach(m => {
      const d = m.ratingDeltas?.[p.id] ?? 0;
      if (m.type === "singles") { singlesGain += d; singlesPlayed++; }
      else                      { doublesGain += d; doublesPlayed++; }
    });
    const gain = singlesGain + doublesGain;
    const wins = playerMatches.filter(m => m.teams[m.winnerTeam].includes(p.id)).length;
    return { id: p.id, name: p.name, gain, singlesGain, doublesGain, singlesPlayed, doublesPlayed, wins, played: playerMatches.length };
  }).filter(Boolean).sort((a, b) => b.gain - a.gain).slice(0, 5);
}

// Players of the Month — pinned to an actual calendar month, not a rolling
// 30-day window (a rolling window would keep shifting day to day even with
// zero new matches, since old matches age out of it as time passes).
// monthOffset: 0 = current month, -1 = last month, -2 = two months ago, etc.
// Returns { results, label, canGoOlder } — label is a human-readable
// month/year string, canGoOlder tells the UI whether an even-older month
// has any match data at all (so a "previous" arrow can disable itself
// instead of paging back through empty months forever).
export function computePlayerOfMonth(players, matches, monthOffset = 0) {
  const now = new Date();
  const targetMonth = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  const windowStart = targetMonth.getTime();
  const windowEnd = new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 1).getTime();
  const results = computeRatingGainers(players, matches, windowStart, windowEnd, POTM_MIN_WINDOW_GAMES);
  const label = targetMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const earliestMatchTime = matches.reduce((min, m) => {
    const t = m.date ? new Date(m.date).getTime() : Infinity;
    return t < min ? t : min;
  }, Infinity);
  const canGoOlder = earliestMatchTime < windowStart;
  return { results, label, canGoOlder };
}

// Players of the Week — pinned to an actual calendar week (Sunday–Saturday),
// same reasoning as above. weekOffset: 0 = current week, -1 = last week, etc.
export function computePlayersOfWeek(players, matches, weekOffset = 0) {
  const now = new Date();
  const dayOfWeek = now.getDay(); // 0 = Sunday
  const thisWeekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek);
  const targetWeekStart = new Date(thisWeekStart.getFullYear(), thisWeekStart.getMonth(), thisWeekStart.getDate() + weekOffset * 7);
  const windowStart = targetWeekStart.getTime();
  const windowEnd = new Date(targetWeekStart.getFullYear(), targetWeekStart.getMonth(), targetWeekStart.getDate() + 7).getTime();
  const results = computeRatingGainers(players, matches, windowStart, windowEnd, POW_MIN_WINDOW_GAMES);
  const windowEndDisplay = new Date(windowEnd - 86400000); // last day of week, for the label
  const label = `${targetWeekStart.toLocaleDateString(undefined, { month: "short", day: "numeric" })} – ${windowEndDisplay.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
  const earliestMatchTime = matches.reduce((min, m) => {
    const t = m.date ? new Date(m.date).getTime() : Infinity;
    return t < min ? t : min;
  }, Infinity);
  const canGoOlder = earliestMatchTime < windowStart;
  return { results, label, canGoOlder };
}

// ─── Feature: Form Indicator ──────────────────────────────────────────────────
// Returns a player's last N match results as an array of 'W' | 'L'.
export function getRecentForm(playerId, matches, n = 3) {
  const mine = [...(matches || [])]
    .filter(m => m.teams?.flat().includes(playerId))
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(-n);
  return mine.map(m => m.teams[m.winnerTeam].includes(playerId) ? 'W' : 'L');
}

// ─── Feature: Rating Volatility ───────────────────────────────────────────────
// Measures how much a player's rating swings match-to-match (std deviation).
// High = inconsistent results, Low = steady player.
export function computeVolatility(ratingHistory = []) {
  const ratings = (ratingHistory || []).map(h => h.rating).filter(r => !isNaN(r));
  if (ratings.length < 3) return null;
  const deltas = ratings.slice(1).map((r, i) => r - ratings[i]);
  const mean = deltas.reduce((s, d) => s + d, 0) / deltas.length;
  const variance = deltas.reduce((s, d) => s + (d - mean) ** 2, 0) / deltas.length;
  return Math.sqrt(variance);
}

// ─── Feature: Rating Peak / Low ───────────────────────────────────────────────
// Given a player's rating history ([{rating, date}, ...], chronological,
// including the starting entry), finds the all-time high and low points —
// shown on Profile as historical records alongside the current rating.
export function getRatingExtremes(ratingHistory = []) {
  if (!ratingHistory || ratingHistory.length === 0) return null;
  let high = ratingHistory[0], low = ratingHistory[0];
  for (const h of ratingHistory) {
    if (h.rating > high.rating) high = h;
    if (h.rating < low.rating) low = h;
  }
  return { high, low };
}

// ─── Feature: Last-Day Rating Change ──────────────────────────────────────────
// Net rating movement across a player's most recent day of activity in one
// discipline. `history` is [{rating, date}, ...] chronological, with entry 0
// the starting/base rating and one entry appended per match. Used by the
// Rankings rows so the +/- figure reflects "how far did they move on their
// last playing day", not just the single most recent game.
export function lastDayRatingDelta(history = []) {
  if (!history || history.length < 2) return 0;
  const last = history[history.length - 1];
  const lastDay = toYYYYMMDD(new Date(last.date));
  // Walk back to the newest entry that lands on an earlier calendar day — its
  // rating is what the player carried into that final day. If every entry is
  // on the same day (e.g. joined and played all on day one), fall back to the
  // starting entry.
  let startRating = history[0].rating;
  for (let i = history.length - 1; i >= 0; i--) {
    if (toYYYYMMDD(new Date(history[i].date)) !== lastDay) { startRating = history[i].rating; break; }
  }
  return last.rating - startRating;
}

// ─── Feature: Rematch Detector ────────────────────────────────────────────────
// Groups matches by the sorted set of all 4 player IDs on the same day.
// Returns groups where the same 4 players played more than once.
export function detectRematches(matches) {
  const groups = {};
  (matches || []).forEach(m => {
    const allIds = m.teams?.flat().sort().join('|');
    if (!allIds) return;
    const day = m.date ? m.date.slice(0, 10) : 'unknown';
    const key = `${allIds}::${day}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(m);
  });
  return Object.values(groups).filter(g => g.length > 1);
}

// ─── Feature: Personal Goal ───────────────────────────────────────────────────
// Goals are stored in user.goals[playerId] = { targetRating, format }
// This helper reads/writes goals from the user settings object.
export function getPlayerGoal(user, playerId) {
  return (user?.goals || {})[playerId] || null;
}
export function setPlayerGoal(setUser, playerId, goal) {
  setUser(prev => ({
    ...prev,
    goals: { ...(prev.goals || {}), [playerId]: goal }
  }));
}