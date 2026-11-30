import React, { useState, useEffect, useMemo } from 'react';
import { t, fmtDate, fmtDelta, sortOptionsAlpha, detectRematches, getLang, isPlayerActive, toYYYYMMDD, groupMatchesIntoEvents, computeMatchOfDay } from '../engine.js';
import { makeS } from '../styles.js';
import { Sec, CollapsibleSec, Empty, ConfirmInline, Sel, MatchCard, MatchEditModal } from '../components/Shared.jsx';

// One collapsible card per past Session / KOTC / Tournament event — same
// visual language as SummaryCard (Daily/Monthly Summary), but scoped to a
// single event instance instead of a calendar period, with a champion/king
// callout up top since that's the thing people actually want to look up
// ("who won King of the Court last week?").
function EventSummaryCard({ group, theme, z, isOpen, onToggle }) {
  const titleFor = g => {
    if (g.mode === "session") return t("session_summary_event_title") || "Session Summary";
    if (g.mode === "rotation") return t("rotation") || "Rotation";
    if (g.mode === "kotc") return t("kotc_summary_event_title") || "KOTC Match Summary";
    if (g.mode === "se") return `${t("format_se") || "Single Elimination"} ${t("summary_lbl") || "Summary"}`;
    if (g.mode === "de") return `${t("format_de") || "Double Elimination"} ${t("summary_lbl") || "Summary"}`;
    return `${t("format_rr") || "Round Robin"} ${t("summary_lbl") || "Summary"}`;
  };
  const dateLabel = group.date ? fmtDate(group.date) : "";
  return (
    <div style={{background: theme.bg, border: `1px solid ${theme.border}`, borderRadius: 10*z, marginBottom: 10*z, overflow: "hidden"}}>
      <button onClick={onToggle} style={{
        width:"100%", display:"flex", justifyContent:"space-between", alignItems:"center",
        background:"transparent", border:"none", cursor:"pointer", padding:`${10*z}px ${12*z}px`, textAlign:"left"
      }}>
        <div style={{minWidth:0}}>
          <div style={{fontSize:13*z, fontWeight:800, color:theme.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap"}}>
            {group.icon} {titleFor(group)} #{group.num}
          </div>
          <div style={{fontSize:10*z, color:theme.sub, marginTop:2*z}}>
            {dateLabel}{group.venue ? ` · 📍 ${group.venue}` : ""}
          </div>
        </div>
        <span style={{fontSize:10*z, color:theme.sub, flexShrink:0, marginLeft:8*z, transform: isOpen ? "rotate(180deg)" : "none", transition:"transform 0.2s"}}>▾</span>
      </button>
      {isOpen && (
        <div style={{padding:`0 ${12*z}px ${12*z}px`}}>
          {group.champion && (
            <div style={{
              background:"rgba(240,192,64,0.12)", border:"1px solid rgba(240,192,64,0.35)",
              borderRadius:8*z, padding:`${8*z}px ${10*z}px`, marginBottom:10*z, textAlign:"center"
            }}>
              <span style={{fontSize:12*z, fontWeight:800, color:"#f0c040"}}>
                {group.mode === "kotc" ? "👑" : "🏆"} {group.mode === "kotc" ? (t("king_lbl")||"King") : (t("champion_lbl")||"Champion")}: {group.champion.label}
              </span>
            </div>
          )}
          <SummaryCard summary={group} theme={theme} z={z} />
        </div>
      )}
    </div>
  );
}

function fmtPtDiff2(val) {
  if (val == null || !Number.isFinite(val)) return null;
  const r = Math.round(val * 100) / 100;
  return r > 0 ? `+${r.toFixed(2)}` : r < 0 ? `−${Math.abs(r).toFixed(2)}` : "+0.00";
}
function fmtPtDiffInt(val) {
  return val > 0 ? `+${val}` : val < 0 ? `−${Math.abs(val)}` : "+0";
}
function ptDiffColor(val, theme) {
  const r = Math.round((val || 0) * 100) / 100;
  return r > 0 ? "#50c878" : r < 0 ? "#e05050" : theme.sub;
}

// Daily point-differential highlights: signed-in user's hero average diff
// and per-game differential bar strip.
function DailyDiffOverview({ summary, myPlayerId, theme, z }) {
  const myRow = myPlayerId ? (summary.allPlayerRows || summary.playerRows || []).find(r => r.pid === myPlayerId && r.ptGames > 0) : null;
  const bars = myRow?.gameDiffs?.length ? myRow.gameDiffs : (summary.allGameDiffs || []);
  const maxAbs = Math.max(1, ...bars.map(b => Math.abs(b.diff)));
  const heroText = myRow ? fmtPtDiff2(myRow.avgPtDiff) : null;

  return (
    <div style={{marginBottom: 12*z}}>
      {heroText && (
        <div style={{
          background: theme.bg, border: `1px solid ${theme.border}`, borderRadius: 10*z,
          padding: `${10*z}px ${12*z}px`, marginBottom: 10*z, textAlign: "center"
        }}>
          <div style={{fontSize: 10*z, color: theme.sub, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.5px"}}>
            {t("daily_avg_diff") || "Daily Avg +/-"} · {myRow.name}
          </div>
          <div style={{fontSize: 24*z, fontWeight: 800, color: ptDiffColor(myRow.avgPtDiff, theme), fontVariantNumeric: "tabular-nums", marginTop: 2*z}}>
            {heroText}
          </div>
          <div style={{fontSize: 10*z, color: theme.sub, marginTop: 1*z}}>
            {myRow.ptGames} {t("games_lbl") || "games"}
          </div>
        </div>
      )}

      {bars.length > 0 && (
        <div style={{
          background: theme.bg, border: `1px solid ${theme.border}`, borderRadius: 10*z,
          padding: `${8*z}px ${10*z}px`
        }}>
          <div style={{display: "flex", alignItems: "center", gap: 4*z, overflowX: "auto", paddingBottom: 2*z}}>
            {bars.map((b, idx) => {
              const isPos = b.diff > 0;
              const isNeg = b.diff < 0;
              const barH = Math.max(4*z, Math.round((Math.abs(b.diff) / maxAbs) * 26*z));
              const col = isPos ? "#50c878" : isNeg ? "#e05050" : theme.sub;
              return (
                <div
                  key={`${b.matchId}-${idx}`}
                  title={`G${idx + 1}: ${b.score} (${fmtPtDiffInt(b.diff)})`}
                  style={{
                    flex: "1 0 22px", maxWidth: 36*z, display: "flex", flexDirection: "column",
                    alignItems: "center", fontVariantNumeric: "tabular-nums"
                  }}
                >
                  <div style={{height: 38*z, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", width: "100%"}}>
                    {isPos && (
                      <>
                        <span style={{fontSize: 9*z, fontWeight: 700, color: col, lineHeight: 1, marginBottom: 2*z}}>{fmtPtDiffInt(b.diff)}</span>
                        <div style={{width: "70%", minWidth: 8*z, height: barH, background: col, borderRadius: `${3*z}px ${3*z}px 0 0`}} />
                      </>
                    )}
                  </div>
                  <div style={{width: "100%", height: 1, background: theme.border}} />
                  <div style={{height: 38*z, display: "flex", flexDirection: "column", justifyContent: "flex-start", alignItems: "center", width: "100%"}}>
                    {isNeg && (
                      <>
                        <div style={{width: "70%", minWidth: 8*z, height: barH, background: col, borderRadius: `0 0 ${3*z}px ${3*z}px`}} />
                        <span style={{fontSize: 9*z, fontWeight: 700, color: col, lineHeight: 1, marginTop: 2*z}}>{fmtPtDiffInt(b.diff)}</span>
                      </>
                    )}
                    {!isPos && !isNeg && (
                      <span style={{fontSize: 9*z, color: theme.sub, marginTop: 2*z}}>0</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// Shared rendering for both Daily and Monthly summary cards — totals line
// plus a per-player W-L + net rating change list (and daily avg PD on Daily).
function SummaryCard({ summary, theme, z, showPtDiff = false }) {
  return (
    <>
      <div style={{ fontSize: 13*z, color: theme.sub, marginBottom: 12*z }}>
        {summary.totalMatches} {t("rounds_lbl") || "rounds"} · {summary.totalGames} {t("games_lbl") || "games"}
        {summary.modeSummary ? ` · ${summary.modeSummary}` : ""}
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        {summary.playerRows.map(row => {
          // Singles and doubles rating changes live on separate scales, so
          // they're shown as their own S / D lines — only the format(s) the
          // player actually played in this period appear. Older callers that
          // only carry a combined ratingDelta fall back to a single figure.
          const playedS = (row.singlesPlayed || 0) > 0;
          const playedD = (row.doublesPlayed || 0) > 0;
          const sDelta = fmtDelta(row.singlesDelta || 0);
          const dDelta = fmtDelta(row.doublesDelta || 0);
          const legacy = !playedS && !playedD && (row.ratingDelta || 0) !== 0;
          const legacyDelta = fmtDelta(row.ratingDelta || 0);
          const rowPtDiffText = showPtDiff ? fmtPtDiff2(row.avgPtDiff) : null;
          return (
            <div key={row.pid} style={{
              display: "flex", justifyContent: "space-between", alignItems: "flex-start",
              padding: `${8*z}px 0`, borderBottom: `1px solid ${theme.border}`, gap: 10*z
            }}>
              <span style={{ fontSize: 14*z, color: theme.text, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{row.name}</span>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2*z, flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>
                <span style={{
                  fontSize: 13*z, fontWeight: 700,
                  color: row.wins >= row.losses ? "#50c878" : "#e05050"
                }}>
                  {row.wins}-{row.losses}
                </span>
                {playedS && (
                  <span style={{ fontSize: 11*z, fontWeight: 700, color: sDelta.color, whiteSpace: "nowrap" }}
                    title={t("overview_singles") || "Singles"}>
                    <span style={{ color: theme.sub, fontWeight: 700 }}>S: </span>{sDelta.text}
                  </span>
                )}
                {playedD && (
                  <span style={{ fontSize: 11*z, fontWeight: 700, color: dDelta.color, whiteSpace: "nowrap" }}
                    title={t("overview_doubles") || "Doubles"}>
                    <span style={{ color: theme.sub, fontWeight: 700 }}>D: </span>{dDelta.text}
                  </span>
                )}
                {legacy && (
                  <span style={{ fontSize: 11*z, fontWeight: 700, color: legacyDelta.color }}>{legacyDelta.text}</span>
                )}
                {rowPtDiffText && (
                  <span style={{ fontSize: 11*z, fontWeight: 700, color: ptDiffColor(row.avgPtDiff, theme), whiteSpace: "nowrap" }}
                    title={t("daily_avg_diff") || "Daily Avg +/-"}>
                    <span style={{ color: theme.sub, fontWeight: 700 }}>PD: </span>{rowPtDiffText}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

export default function History({matches,players,nav,set,theme,isAdmin,initialPlayerId,initialDateStr,state,user,lang,onSaveNote,filterOpen,onCloseFilter,onFilterCountChange}) {
  const S=makeS(theme);
  const z = theme.zoom || 1.0;
  
  // Basic Filters
  const [search,setSearch]=useState(()=>{ try{return sessionStorage.getItem("h_search")||""}catch{return""} });
  const [typeFilter,setTypeFilter]=useState(()=>{ try{return sessionStorage.getItem("h_type")||"all"}catch{return"all"} });
  const [modeFilter,setModeFilter]=useState(()=>{ try{return sessionStorage.getItem("h_mode")||"all"}catch{return"all"} });
  const [playerFilter, setPlayerFilter] = useState(initialPlayerId || "");
  const _setSearch=(v)=>{ setSearch(v); try{sessionStorage.setItem("h_search",v)}catch{} };
  const _setTypeFilter=(v)=>{ setTypeFilter(v); try{sessionStorage.setItem("h_type",v)}catch{} };
  const _setModeFilter=(v)=>{ setModeFilter(v); try{sessionStorage.setItem("h_mode",v)}catch{} };

  // Filter & Search now lives behind a header icon (App.jsx owns the
  // open/closed boolean) — this reports the active-filter count back up so
  // the icon can show the same badge the old inline card used to.
  const activeFilterCount = (search ? 1 : 0) + (playerFilter ? 1 : 0) + (typeFilter !== "all" ? 1 : 0) + (modeFilter !== "all" ? 1 : 0);
  useEffect(() => { onFilterCountChange?.(activeFilterCount); }, [activeFilterCount]);

  // Derive match mode from notes field (set by each match mode at log time)
  function getMatchMode(m) {
    if (m.sysNoteKey === "rotation_round_note") return "rotation";
    const notes = (m.notes || "").toLowerCase();
    if (notes.startsWith("rotation")) return "rotation";
    if (notes.startsWith("session")) return "session";
    if (notes.startsWith("king of the court")) return "kotc";
    if (notes.startsWith("single elimination")) return "se";
    if (notes.startsWith("double elimination")) return "de";
    if (notes.startsWith("round robin")) return "rr";
    return "custom";
  }
  
  // Action States
  const [collapsedGroups, setCollapsedGroups] = useState({});
  const toggleGroup = (key) => setCollapsedGroups(prev => ({ ...prev, [key]: !prev[key] }));
  const [openEvents, setOpenEvents] = useState({});
  const toggleEvent = (key) => setOpenEvents(prev => ({ ...prev, [key]: !prev[key] }));
  const [pendingDelete,setPendingDelete]=useState(null);
  const [editingMatch,setEditingMatch]=useState(null);

  // Calendar States
  const [cursorDate, setCursorDate] = useState(() => initialDateStr ? new Date(initialDateStr) : new Date());
  const [selectedDateStr, setSelectedDateStr] = useState(initialDateStr || null); // 'YYYY-MM-DD'
  const [calendarMode, setCalendarMode] = useState("month"); // "month" | "year"

  // Match of the Day — moved here from Home, keeps ‹ › day browsing unchanged
  const [dayOffset, setDayOffset] = useState(0);
  const motd = useMemo(() => computeMatchOfDay(matches, players, dayOffset), [matches, players, dayOffset]);
  // Which tab is active in the combined Monthly/Daily/Events summary card.
  // Jumps to "daily" the moment a specific day is selected (most relevant
  // context for what you just tapped), and back to "monthly" when it's
  // deselected — same as the old separate cards effectively always showing
  // Daily front-and-center once a day was picked.
  const [summaryTab, setSummaryTab] = useState(initialDateStr ? "daily" : "monthly");

  useEffect(() => {
    setPlayerFilter(initialPlayerId || "");
  }, [initialPlayerId]);

  // Only jump tabs when the day-selected state itself flips (no day → a
  // day, or back) — not on every individual day-to-day click. Depending on
  // selectedDateStr directly reset the tab on every single day tapped,
  // which yanked you off the Events tab (and shrank the tab bar from 3
  // buttons to 2) the moment you clicked a different day, even one you
  // never meant to leave that tab for.
  const hasSelectedDate = !!selectedDateStr;
  useEffect(() => {
    setSummaryTab(hasSelectedDate ? "daily" : "monthly");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasSelectedDate]);

  // Deep-link support: jumping here from Match of the Day / Biggest Upset
  // with a specific date should land the calendar on that day, not wherever
  // it was last left.
  useEffect(() => {
    if (initialDateStr) {
      setSelectedDateStr(initialDateStr);
      setCursorDate(new Date(initialDateStr));
    }
  }, [initialDateStr]);

  const getName=id=>players.find(p=>p.id===id)?.name??"Unknown";

  // 1. First, apply text, type, mode, and player filters
  const baseFiltered = useMemo(() => {
    return (matches || []).filter(m => {
      if(typeFilter!=="all"&&m.type!==typeFilter) return false;
      if(modeFilter!=="all"&&getMatchMode(m)!==modeFilter) return false;
      if(playerFilter && !m.teams?.flat().includes(playerFilter)) return false;
      if(search) {
        const q=search.toLowerCase();
        const names=m.teams?.flat().map(getName).join(" ").toLowerCase() || "";
        const venue=(m.venue||"").toLowerCase();
        const teams=[m.teamNames?.t1||"",m.teamNames?.t2||""].join(" ").toLowerCase();
        const notes=(m.notes||"").toLowerCase();
        // For system-generated matches (KOTC/Session/Tournament), the plain
        // `notes` field is often empty or stale — the actual user-added note
        // lives in `userNote`, and the auto-generated text itself (e.g.
        // "King of the Court #4") is only ever reconstructed at render time,
        // never stored literally. Both were previously invisible to search.
        const userNote=(m.userNote||"").toLowerCase();
        let sysNoteText = "";
        if (m.sysNoteKey) {
          sysNoteText = t(m.sysNoteKey) || "";
          Object.entries(m.sysNoteVars || {}).forEach(([k, v]) => { sysNoteText = sysNoteText.replace(`{${k}}`, v); });
          sysNoteText = sysNoteText.toLowerCase();
        }
        if(!(names.includes(q)||venue.includes(q)||teams.includes(q)||notes.includes(q)||userNote.includes(q)||sysNoteText.includes(q))) return false;
      }
      return true;
    });
  }, [matches, typeFilter, modeFilter, playerFilter, search, players]);

  // 2. Pre-calculate match counts per day for the calendar dots
  const matchCountsByDay = useMemo(() => {
    const counts = {};
    baseFiltered.forEach(m => {
      const dStr = toYYYYMMDD(new Date(m.date));
      counts[dStr] = (counts[dStr] || 0) + 1;
    });
    return counts;
  }, [baseFiltered]);

  // 3. Filter matches by Calendar Selection (Month or Specific Day)
  const cYear = cursorDate.getFullYear();
  const cMonth = cursorDate.getMonth();

  const finalViewMatches = useMemo(() => {
    const sorted = [...baseFiltered].sort((a,b) => new Date(b.date) - new Date(a.date));
    return sorted.filter(m => {
      const d = new Date(m.date);
      if (selectedDateStr) {
        return toYYYYMMDD(d) === selectedDateStr;
      }
      return d.getFullYear() === cYear && d.getMonth() === cMonth;
    });
  }, [baseFiltered, selectedDateStr, cYear, cMonth]);

  // Use lang prop (from App's activeLangId) for reactive date formatting
  const activeLang = lang || getLang() || "en";

  // Group final matches by Day for a clean list
  const groupedMatches = useMemo(() => {
    const groups = [];
    let current = null;
    const dayKeysCN = ["日","一","二","三","四","五","六"];
    finalViewMatches.forEach(m => {
      const d = new Date(m.date);
      let key;
      if (activeLang === "zh_tw" || activeLang === "zh_cn" || activeLang === "zh_hk" || activeLang === "ja") {
        // Manually construct Chinese date string — reliable across all browsers/PWA
        const dayName = dayKeysCN[d.getDay()];
        key = `${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日（${dayName}）`;
      } else {
        key = d.toLocaleDateString("en-US", { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
      }
      if (!current || current.key !== key) {
        current = { key, matches: [] };
        groups.push(current);
      }
      current.matches.push(m);
    });
    return groups;
  }, [finalViewMatches, activeLang]);

  // Rematch detection: separate memo so it doesn't break groupedMatches scope
  const rematchIds = useMemo(() => {
    const groups = detectRematches(finalViewMatches);
    return new Set(groups.flatMap(g => g.map(m => m.id)));
  }, [finalViewMatches]);

  // Shared aggregation used by both Daily and Monthly summaries: totals,
  // per-player W-L + net rating change, and a match-mode breakdown.
  function computeSummary(matchList) {
    if (!matchList || matchList.length === 0) return null;
    const totalGames = matchList.reduce((sum, m) => sum + (m.games?.length || 0), 0);

    // Process chronologically so per-game differential bar strips read left-to-right
    const chronoMatches = [...matchList].sort((a, b) => {
      const dd = new Date(a.date) - new Date(b.date);
      return dd !== 0 ? dd : String(a.id).localeCompare(String(b.id));
    });

    const record = {}; // playerId -> {wins, losses, ratingDelta, singles/doubles splits, ptDiff}
    const touch = pid => (record[pid] = record[pid] || {
      wins: 0, losses: 0, ratingDelta: 0,
      singlesDelta: 0, doublesDelta: 0, singlesPlayed: 0, doublesPlayed: 0,
      ptsDiffSum: 0, ptGames: 0, gameDiffs: [],
    });
    const allGameDiffs = [];
    chronoMatches.forEach(m => {
      if (m.winnerTeam == null || !m.teams) return;
      const loseIdx = m.winnerTeam === 0 ? 1 : 0;
      const isSingles = m.type === "singles";
      (m.teams[m.winnerTeam] || []).forEach(pid => { if (pid) touch(pid).wins++; });
      (m.teams[loseIdx] || []).forEach(pid => { if (pid) touch(pid).losses++; });
      [...(m.teams[0] || []), ...(m.teams[1] || [])].forEach(pid => {
        if (!pid) return;
        if (isSingles) touch(pid).singlesPlayed++; else touch(pid).doublesPlayed++;
      });
      // Accumulate per-game point differential for each participant
      (m.games || []).forEach(g => {
        if (!g) return;
        const a = Number(g.a), b = Number(g.b);
        if (!Number.isFinite(a) || !Number.isFinite(b)) return;
        (m.teams[0] || []).forEach(pid => {
          if (!pid) return;
          const r = touch(pid);
          r.ptsDiffSum += (a - b);
          r.ptGames++;
          r.gameDiffs.push({ diff: a - b, score: `${a}–${b}`, matchId: m.id });
        });
        (m.teams[1] || []).forEach(pid => {
          if (!pid) return;
          const r = touch(pid);
          r.ptsDiffSum += (b - a);
          r.ptGames++;
          r.gameDiffs.push({ diff: b - a, score: `${b}–${a}`, matchId: m.id });
        });
        const wPts = m.winnerTeam === 1 ? b : a;
        const lPts = m.winnerTeam === 1 ? a : b;
        allGameDiffs.push({ diff: wPts - lPts, score: `${wPts}–${lPts}`, matchId: m.id });
      });
      // ratingDeltas is computed once per match by the replay engine. A
      // singles match moves ratingSingles; a doubles match moves ratingDoubles
      // — different scales — so the two are accumulated separately and shown
      // as distinct S / D changes rather than summed into one number.
      Object.entries(m.ratingDeltas || {}).forEach(([pid, delta]) => {
        touch(pid).ratingDelta += delta;
        if (isSingles) touch(pid).singlesDelta += delta; else touch(pid).doublesDelta += delta;
      });
    });
    const allPlayerRows = Object.entries(record).map(([pid, rec]) => ({
      pid,
      name: getName(pid),
      ...rec,
      avgPtDiff: rec.ptGames > 0 ? rec.ptsDiffSum / rec.ptGames : null,
    }));
    const playerRows = allPlayerRows
      // Same visibility rule as Rankings — a player hidden there (by
      // inactivity, low games-played, or a manual admin override) is hidden
      // here too, for consistency. Uses the overall (non-format-specific)
      // check since Daily/Monthly Summary mix singles and doubles together.
      .filter(row => {
        const fullPlayer = players.find(p => p.id === row.pid);
        if (!fullPlayer) return true; // deleted player — still show their historical row
        return isPlayerActive(fullPlayer, null, state?.inactivityDays || 60, state?.minGamesToShow || 0, state?.rankingsFilterEnabled !== false);
      })
      .sort((a, b) => (b.wins - b.losses) - (a.wins - a.losses) || b.wins - a.wins);

    const modeCounts = {};
    matchList.forEach(m => {
      const mode = getMatchMode(m);
      modeCounts[mode] = (modeCounts[mode] || 0) + 1;
    });
    const modeLabel = key => ({
      custom: t("mode_custom") || "Custom", session: t("mode_session") || "Session",
      rotation: t("rotation") || "Rotation",
      kotc: t("mode_kotc") || "King of Court", se: t("mode_se") || "Single Elim",
      de: t("mode_de") || "Double Elim", rr: t("mode_rr") || "Round Robin",
    }[key] || key);
    const modeSummary = Object.entries(modeCounts)
      .map(([key, count]) => `${modeLabel(key)} ×${count}`)
      .join(" · ");

    return { totalMatches: matchList.length, totalGames, playerRows, allPlayerRows, allGameDiffs, modeSummary };
  }

  // Daily summary — only when a specific day is selected. finalViewMatches is
  // already filtered down to that single day in that case.
  const dailySummary = useMemo(() => {
    if (!selectedDateStr) return null;
    return computeSummary(finalViewMatches);
  }, [selectedDateStr, finalViewMatches]);

  // Monthly summary — always reflects the whole month currently being viewed
  // (cYear/cMonth), independent of whether a specific day is ALSO selected
  // within it. Sourced from baseFiltered (respects the type/mode/player/
  // search filters, but not the day-vs-month calendar selection).
  const monthlySummary = useMemo(() => {
    const monthMatches = baseFiltered.filter(m => {
      const d = new Date(m.date);
      return d.getFullYear() === cYear && d.getMonth() === cMonth;
    });
    return computeSummary(monthMatches);
  }, [baseFiltered, cYear, cMonth]);

  // Event History — groups matches back into the Session/KOTC/Tournament
  // event they were logged as part of (not just individual games), scoped
  // to whatever finalViewMatches is currently showing (a specific day, or
  // the whole month — respects the same filters as everything else here).
  const eventGroups = useMemo(() => groupMatchesIntoEvents(finalViewMatches, players), [finalViewMatches, players]);

  // Calendar Logic
  const daysInMonth = new Date(cYear, cMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(cYear, cMonth, 1).getDay();
  const monthNames = [
    t("month_jan")||"Jan", t("month_feb")||"Feb", t("month_mar")||"Mar", t("month_apr")||"Apr",
    t("month_may")||"May", t("month_jun")||"Jun", t("month_jul")||"Jul", t("month_aug")||"Aug",
    t("month_sep")||"Sep", t("month_oct")||"Oct", t("month_nov")||"Nov", t("month_dec")||"Dec"
  ];

  function prevCal() {
    if (calendarMode === "year") setCursorDate(new Date(cYear - 1, cMonth, 1));
    else setCursorDate(new Date(cYear, cMonth - 1, 1));
    setSelectedDateStr(null);
  }
  function nextCal() {
    if (calendarMode === "year") setCursorDate(new Date(cYear + 1, cMonth, 1));
    else setCursorDate(new Date(cYear, cMonth + 1, 1));
    setSelectedDateStr(null);
  }

  // Unified "Trash" move logic
  function moveToTrash(match) {
    set(s => ({
      ...s,
      trash: [...(s.trash || []), { id: match.id, type: 'match', data: match, deletedAt: Date.now() }],
      matches: s.matches.filter(m => m.id !== match.id)
    }));
    setPendingDelete(null);
  }

  function saveEdit(updated){
    set(s=>({...s, matches:(s.matches||[]).map(m=>m.id===updated.id?updated:m)}));
    setEditingMatch(null);
  }

  function share(m){
    const t1=m.teamNames?.t1||m.teams?.[0]?.map(getName).join(" & ")||"TBD";
    const t2=m.teamNames?.t2||m.teams?.[1]?.map(getName).join(" & ")||"TBD";
    const winner=m.winnerTeam===0?t1:t2;
    let txt=`🥒 PickleRanks Match\n📅 ${fmtDate(m.date)} · ${m.type}\n📍 ${m.venue||t("local_court")}\n${m.notes ? `📝 ${m.notes}\n` : ""}${t1} vs ${t2}\n`+(m.games||[]).map((g,i)=>`G${i+1}: ${g.a}–${g.b}`).join(" | ");
    txt+=`\n🏆 Winner: ${winner} (${m.team1Wins}–${m.team2Wins} games)`;
    if(navigator.share) navigator.share({title:"PickleRanks Match",text:txt});
    else { navigator.clipboard.writeText(txt); alert("Copied!"); }
  }
  const selectOpts = sortOptionsAlpha(players.map(p=>({value:p.id, label:p.name})), state.favoredPlayerIds);
  const todayStr = toYYYYMMDD(new Date());

  return (
    <div style={S.view}>
      {editingMatch&&(
        <MatchEditModal match={editingMatch} players={players} onSave={saveEdit} onClose={()=>setEditingMatch(null)} theme={theme}/>
      )}

      {/* --- FILTER & SEARCH DRAWER — opened via the 🔍 icon in the header --- */}
      {filterOpen && (
        <div style={{background:theme.card, border:`1px solid ${theme.border}`, borderRadius:16*z, padding:`${14*z}px ${12*z}px`, marginBottom:12*z}}>
          <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10*z}}>
            <span style={{...S.secTitle, marginBottom:0}}>{t("filter_search_sec")}</span>
            <button style={{...S.iconBtn, fontSize:14*z}} onClick={onCloseFilter}>✕</button>
          </div>
          <input style={{...S.input,marginBottom:10*z}} placeholder={t("search_placeholder")} value={search} onChange={e=>setSearch(e.target.value)}/>
          <div style={{display:"flex", gap:8*z, marginBottom:10*z}}>
            <Sel opts={selectOpts} value={playerFilter} onChange={setPlayerFilter} placeholder={t("all_players")} theme={theme}/>
          </div>
          {/* Type + Mode dropdowns side by side */}
          <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:8*z}}>
            <div>
              <label style={{...S.label, marginBottom:4*z}}>{t("match_type_label")||"Match Type"}</label>
              <Sel theme={theme} value={typeFilter} onChange={setTypeFilter} opts={[
                {value:"all",    label:t("all_types")||"All Types"},
                {value:"singles",label:t("match_type_singles")||"Singles"},
                {value:"doubles",label:t("match_type_doubles")||"Doubles"},
              ]} />
            </div>
            <div>
              <label style={{...S.label, marginBottom:4*z}}>{t("match_mode_label")||"Match Mode"}</label>
              <Sel theme={theme} value={modeFilter} onChange={setModeFilter} opts={[
                {value:"all",      label:t("all_modes")||"All Modes"},
                {value:"custom",   label:t("mode_custom")||"Custom"},
                {value:"session",  label:t("mode_session")||"Session"},
                {value:"rotation", label:t("rotation")||"Rotation"},
                {value:"kotc",     label:t("mode_kotc")||"King of Court"},
                {value:"se",       label:t("mode_se")||"Single Elim"},
                {value:"de",       label:t("mode_de")||"Double Elim"},
                {value:"rr",       label:t("mode_rr")||"Round Robin"},
              ]} />
            </div>
          </div>
        </div>
      )}

      {/* --- MATCH OF THE DAY — slim card above the calendar; tap to jump to that day --- */}
      {(matches || []).length > 0 && (() => {
        const best = motd.best;
        const isUpset = best && best.upsetFactor > 0.2;
        const isTight = best && best.tightness > 0.9;
        const motdTitle = (t("motd_sec") || "Match of the Day").replace(/^🎾\s*/, "");
        const jumpToDay = () => {
          if (!best?.match?.date) return;
          const d = new Date(best.match.date);
          if (isNaN(d.getTime())) return;
          setCursorDate(d);
          setSelectedDateStr(toYYYYMMDD(d));
          setCalendarMode("month");
        };
        return (
          <div
            onClick={best ? jumpToDay : undefined}
            style={{
              background: theme.card,
              border: `1px solid ${theme.border}`,
              borderRadius: 12*z,
              padding: `${10*z}px ${12*z}px`,
              marginBottom: 12*z,
              cursor: best ? "pointer" : "default"
            }}
          >
            <div style={{display:"flex", alignItems:"center", justifyContent:"space-between", gap:6*z, marginBottom:6*z}}>
              <span style={{fontSize:11*z, fontWeight:700, color:theme.accent, textTransform:"uppercase", letterSpacing:"0.5px", whiteSpace:"nowrap"}}>
                {isUpset ? "🎉" : isTight ? "😤" : "🎾"} {motdTitle}
              </span>
              <div style={{display:"flex", alignItems:"center", gap:4*z}}>
                <button
                  onClick={(e) => { e.stopPropagation(); setDayOffset(o => o - 1); }}
                  disabled={!motd.canGoOlder}
                  style={{background:"transparent", border:"none", cursor: motd.canGoOlder ? "pointer" : "default", opacity: motd.canGoOlder ? 1 : 0.3, fontSize:14*z, color:theme.text, padding:`0 ${6*z}px`}}
                >‹</button>
                <span style={{fontSize:10*z, color:theme.sub, textAlign:"center"}}>{motd.label}</span>
                <button
                  onClick={(e) => { e.stopPropagation(); setDayOffset(o => Math.min(0, o + 1)); }}
                  disabled={dayOffset === 0}
                  style={{background:"transparent", border:"none", cursor: dayOffset === 0 ? "default" : "pointer", opacity: dayOffset === 0 ? 0.3 : 1, fontSize:14*z, color:theme.text, padding:`0 ${6*z}px`}}
                >›</button>
              </div>
            </div>
            {!best ? (
              <div style={{fontSize:11*z, color:theme.sub, textAlign:"center", padding:`${4*z}px 0`}}>
                {t("motd_no_recent") || "No recent matches."}
              </div>
            ) : (
              <>
                <div style={{fontSize:13*z, fontWeight:700, color:theme.text, marginBottom:4*z}}>
                  {best.winTeam.join(" & ")}
                  <span style={{color:theme.sub, fontWeight:400}}> {t("motd_beat")} </span>
                  {best.loseTeam.join(" & ")}
                </div>
                <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", gap:8*z, flexWrap:"wrap"}}>
                  <div style={{fontSize:11*z, color:theme.sub}}>
                    {best.match.games?.length > 0 && (
                      <span>{t("motd_score")}: {best.match.games.map(g => `${g.a}–${g.b}`).join(", ")}</span>
                    )}
                    {best.upsetFactor > 0.1 && (
                      <span style={{marginLeft:8*z, color:"#f0a830", fontWeight:600}}>
                        🎯 +{best.upsetFactor.toFixed(2)} upset
                      </span>
                    )}
                  </div>
                  <span style={{fontSize:10*z, color:theme.sub}}>
                    {isUpset ? `🎉 ${t("motd_upset")} · ` : isTight ? `😤 ${t("motd_tight")} · ` : ""}
                    {new Date(best.match.date).toLocaleDateString()}
                  </span>
                </div>
              </>
            )}
          </div>
        );
      })()}

      {/* --- CALENDAR WIDGET --- */}
      <Sec theme={theme}>
        <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16*z}}>
          <button style={{...S.iconBtn, fontSize:16*z}} onClick={prevCal}>&lt;</button>
          <button 
            style={{background:"transparent", border:"none", color:theme.text, fontSize:15*z, fontWeight:800, cursor:"pointer", textTransform:"uppercase", letterSpacing:"1px"}}
            onClick={() => setCalendarMode(m => m === "month" ? "year" : "month")}
          >
            {calendarMode === "month" ? `${monthNames[cMonth]} ${cYear}` : cYear} ▾
          </button>
          <button style={{...S.iconBtn, fontSize:16*z}} onClick={nextCal}>&gt;</button>
        </div>

        {calendarMode === "month" ? (
          <div>
            <div style={{display:"grid", gridTemplateColumns:"repeat(7, 1fr)", gap:4*z, marginBottom:8*z}}>
              {[t("day_sun")||'S', t("day_mon")||'M', t("day_tue")||'T', t("day_wed")||'W', t("day_thu")||'T', t("day_fri")||'F', t("day_sat")||'S'].map((d, i) => <div key={i} style={{textAlign:"center", fontSize:11*z, fontWeight:700, color:theme.sub}}>{d}</div>)}
            </div>
            <div style={{display:"grid", gridTemplateColumns:"repeat(7, 1fr)", gap:4*z}}>
              {Array.from({length: firstDayOfWeek}).map((_, i) => <div key={`empty-${i}`} />)}
              {Array.from({length: daysInMonth}).map((_, i) => {
                const day = i + 1;
                const dStr = `${cYear}-${String(cMonth+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
                const isSelected = selectedDateStr === dStr;
                const isToday = todayStr === dStr;
                const matchesCount = matchCountsByDay[dStr] || 0;

                return (
                  <div key={day} style={{display:"flex", flexDirection:"column", alignItems:"center", minWidth:0}}>
                    <button 
                      onClick={() => setSelectedDateStr(isSelected ? null : dStr)}
                      style={{
                        width:"100%", maxWidth:36*z, aspectRatio:"1 / 1",
                        borderRadius: "50%", 
                        border: isToday && !isSelected ? `1px solid ${theme.accent}` : "none",
                        background: isSelected ? theme.accent : "transparent",
                        color: isSelected ? theme.bg : theme.text,
                        fontSize: 13*z, fontWeight: isSelected || isToday ? 800 : 500,
                        cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0
                      }}>
                      {day}
                    </button>
                    {/* Activity Dot */}
                    <div style={{height: 4*z, marginTop: 2*z}}>
                      {matchesCount > 0 && <div style={{width: 4*z, height: 4*z, borderRadius: "50%", background: isSelected ? theme.bg : theme.accent}} />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div style={{display:"grid", gridTemplateColumns:"repeat(3, 1fr)", gap:12*z}}>
            {monthNames.map((mName, i) => (
              <button 
                key={i} 
                onClick={() => { setCursorDate(new Date(cYear, i, 1)); setCalendarMode("month"); }}
                style={{
                  background: cMonth === i ? theme.accent : theme.bg,
                  color: cMonth === i ? theme.bg : theme.text,
                  border: `1px solid ${cMonth === i ? theme.accent : theme.border}`,
                  borderRadius: 8*z, padding: "12px 0", fontSize: 13*z, fontWeight: 700, cursor: "pointer"
                }}>
                {mName}
              </button>
            ))}
          </div>
        )}
      </Sec>

      {/* --- SUMMARY — Monthly / Daily / Events tabbed into one card instead
          of three separate stacked ones. Same data, same one tap away. --- */}
      {(() => {
        const tabs = [
          monthlySummary && { id:"monthly", label: `${t("monthly_summary_lbl")||"Monthly"}` },
          dailySummary && { id:"daily", label: t("daily_summary_lbl")||"Daily" },
          eventGroups.length > 0 && { id:"events", label: t("event_history_sec")||"Events", count: eventGroups.length },
        ].filter(Boolean);
        if (tabs.length === 0) return null;
        const activeTab = tabs.find(tb => tb.id === summaryTab) ? summaryTab : tabs[0].id;
        return (
          <CollapsibleSec title={t("summary_sec_lbl")||"📊 Summary"} theme={theme} defaultOpen={false}>
            <div style={{display:"flex", gap:4*z, background:theme.bg, border:`1px solid ${theme.border}`, borderRadius:10*z, padding:3*z, marginBottom:12*z}}>
              {tabs.map(tb => (
                <button key={tb.id} onClick={() => setSummaryTab(tb.id)} style={{
                  flex:1, textAlign:"center", padding:`${6*z}px 0`, borderRadius:8*z,
                  fontSize:11*z, fontWeight:700, cursor:"pointer", border:"none",
                  background: activeTab === tb.id ? theme.accent+"22" : "transparent",
                  color: activeTab === tb.id ? theme.accent : theme.sub
                }}>
                  {tb.label}{tb.count != null ? ` ${tb.count}` : ""}
                </button>
              ))}
            </div>

            {activeTab === "monthly" && (
              <>
                <div style={{fontSize:11*z, color:theme.sub, marginBottom:10*z}}>{monthNames[cMonth]} {cYear}</div>
                <SummaryCard summary={monthlySummary} theme={theme} z={z} />
              </>
            )}
            {activeTab === "daily" && dailySummary && (
              <>
                <DailyDiffOverview summary={dailySummary} myPlayerId={user?.myPlayerId} theme={theme} z={z} />
                <SummaryCard summary={dailySummary} theme={theme} z={z} showPtDiff={true} />
              </>
            )}
            {activeTab === "events" && (
              <>
                <div style={{fontSize:11*z, color:theme.sub, marginBottom:10*z}}>
                  {selectedDateStr ? (t("event_history_day_desc")||"Session, KOTC & Tournament summaries this day")
                                    : (t("event_history_month_desc")||"Session, KOTC & Tournament summaries this month")}
                </div>
                {eventGroups.map(g => (
                  <EventSummaryCard key={g.key} group={g} theme={theme} z={z}
                    isOpen={!!openEvents[g.key]} onToggle={() => toggleEvent(g.key)} />
                ))}
              </>
            )}
          </CollapsibleSec>
        );
      })()}

      {/* --- MATCH RESULTS --- */}
      <CollapsibleSec title={`${selectedDateStr ? t("results_lbl") + " (" + finalViewMatches.length + ")" : t("results_lbl") + " - " + monthNames[cMonth] + " (" + finalViewMatches.length + ")"}`} theme={theme}>
        {finalViewMatches.length === 0 ? <Empty text={t("no_matches")} theme={theme}/> : 
          groupedMatches.map(group => (
            <div key={group.key} style={{marginBottom: 16*z}}>
              <div
                onClick={() => toggleGroup(group.key)}
                style={{
                  position: "sticky", top: 0, zIndex: 10,
                  background: theme.bg, color: theme.sub, fontSize: 12*z, fontWeight: 800,
                  padding: "8px 0", marginBottom: collapsedGroups[group.key] ? 0 : 12*z,
                  borderBottom: `1px solid ${theme.border}`,
                  textTransform: activeLang.startsWith("zh") ? "none" : "uppercase",
                  letterSpacing: activeLang.startsWith("zh") ? "0" : "1px",
                  display: "flex", justifyContent: "space-between", alignItems: "center",
                  cursor: "pointer", userSelect: "none"
                }}>
                <span>{group.key}</span>
                <span style={{fontSize:10*z, color:theme.sub, fontWeight:500, textTransform:"none", letterSpacing:"0"}}>
                  {collapsedGroups[group.key] ? `${group.matches.length} ▶` : "▼"}
                </span>
              </div>

              {!collapsedGroups[group.key] && group.matches.map(m => {
                // Edit permission: admin, participant, or the player who logged this match
                const myId = user?.myPlayerId;
                const isParticipant = myId && m.teams?.flat()?.includes(myId);
                const isAuthor = myId && m.loggedBy === myId;
                const canEditMatch = isAdmin || isParticipant || isAuthor;
                const canDeleteMatch = isAdmin;

                return (
                  <React.Fragment key={m.id}>
                    {rematchIds.has(m.id) && (
                      <div style={{fontSize:10*z, color:"#f0a830", fontWeight:700,
                        padding:`${2*z}px ${8*z}px`, marginBottom:-4*z}}>
                        {t("rematch_badge")}
                      </div>
                    )}
                    <MatchCard match={m} players={players} theme={theme} isAdmin={canEditMatch} lang={activeLang}
                      myPlayerId={user?.myPlayerId}
                      onSaveNote={onSaveNote}
                      onEdit={canEditMatch ? setEditingMatch : undefined} onDelete={canDeleteMatch ? () => setPendingDelete(m.id) : undefined} />
                    {pendingDelete===m.id&&(
                      <ConfirmInline msg={t("delete_match_q")} note={t("ratings_recalculated")}
                        onConfirm={()=>moveToTrash(m)} onCancel={()=>setPendingDelete(null)} theme={theme}/>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          ))
        }
      </CollapsibleSec>
    </div>
  );
}