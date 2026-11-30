import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { t, genId, calcExpected, DEFAULT_RATING, sortOptionsAlpha, shortName, validatePickleballScore } from '../engine.js';
import { usePersistentFormState } from '../hooks.js';
import { ResumeSessionDialog } from '../components/Shared.jsx';

// ── Quick Score Stepper ───────────────────────────────────────────────────────
function ScoreStepper({ value, onChange, color, label, z }) {
  const bSize = Math.min(54*z, 58); // cap button size
  const fSize = Math.min(52*z, 56); // cap score font size
  const btnFont = Math.min(26*z, 28);
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:Math.min(6*z,8) }}>
      <div style={{ fontSize:Math.min(10*z,11), fontWeight:700, color, textTransform:"uppercase", letterSpacing:"0.5px" }}>
        {label}
      </div>
      <button
        onClick={() => onChange(Math.min(30, value + 1))}
        style={{ width:bSize, height:bSize, borderRadius:"50%", fontSize:btnFont, fontWeight:900,
          background:color+"22", border:`2px solid ${color}`, color, cursor:"pointer",
          display:"flex", alignItems:"center", justifyContent:"center", lineHeight:1, flexShrink:0 }}>
        +
      </button>
      <div style={{ fontSize:fSize, fontWeight:900, color, lineHeight:1, minWidth:Math.min(60*z,64), textAlign:"center" }}>
        {value}
      </div>
      <button
        onClick={() => onChange(Math.max(0, value - 1))}
        style={{ width:bSize, height:bSize, borderRadius:"50%", fontSize:btnFont, fontWeight:900,
          background:"transparent", border:`2px solid ${color}66`, color:color+"99", cursor:"pointer",
          display:"flex", alignItems:"center", justifyContent:"center", lineHeight:1, flexShrink:0 }}>
        −
      </button>
    </div>
  );
}

// ── Player Pill ───────────────────────────────────────────────────────────────
function PlayerPill({ player, selected, color, onToggle, z }) {
  return (
    <button onClick={onToggle} style={{
      padding:`${5*z}px ${10*z}px`, borderRadius:20*z,
      fontSize:12*z, fontWeight:700, cursor:"pointer",
      border:`2px solid ${selected ? color : "#88888844"}`,
      background: selected ? color+"22" : "transparent",
      color: selected ? color : "#888",
      transition:"all 0.15s"
    }}>
      {shortName(player.name, "always")}
    </button>
  );
}

// ── How-to Hint Banner (collapsible) ─────────────────────────────────────────
function QuickLogHint({ theme, isAdmin }) {
  const z = theme.zoom || 1.0;
  const [showHint, setShowHint] = React.useState(false);
  return (
    <div style={{marginBottom:12*z, background:theme.accent+"0d", border:`1px solid ${theme.accent}33`, borderRadius:8*z, overflow:"hidden"}}>
      <button onClick={()=>setShowHint(h=>!h)} style={{
        width:"100%", background:"transparent", border:"none", cursor:"pointer",
        display:"flex", justifyContent:"space-between", alignItems:"center",
        padding:`${7*z}px ${10*z}px`
      }}>
        <span style={{fontSize:11*z, fontWeight:700, color:theme.accent}}>💡 {t("how_to_use_ql")||"How to use Quick Log"}</span>
        <span style={{fontSize:10*z, color:theme.sub, transform:showHint?"rotate(180deg)":"none", transition:"transform 0.2s"}}>▾</span>
      </button>
      {showHint && (
        <div style={{padding:`0 ${10*z}px ${8*z}px`, fontSize:11*z, color:theme.sub, lineHeight:1.6}}>
          <div>1. {t("ql_step1")||"Select today's players from the checklist"}</div>
          <div>2. {t("ql_step2")||"Pick teams (T1 / T2) from your Today's Players"}</div>
          <div>3. {t("ql_step3")||"Tap + / − to set scores, or use preset buttons"}</div>
          <div>4. {t("ql_step4")||"Tap ⚡ Log Match — form resets for the next game"}</div>
          <div>5. {t("ql_step5")||"Tap ✕ when done for the session"}</div>
          {isAdmin && (
            <div style={{marginTop:6*z, color:theme.accent, fontSize:10*z}}>
              {t("ql_settings_hint")||"To hide the ⚡ button: Settings → 🎨 Appearance → Quick Log Button"}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Quick Log Modal ───────────────────────────────────────────────────────────
export default function QuickLog({ players, state, set, theme, onClose, showUndo, prefill, user }) {
  const z = theme.zoom || 1.0;
  const T1_COLOR = theme.accent;
  const T2_COLOR = "#e05050";

  const [mode, setMode, clearMode]     = usePersistentFormState("quicklog:mode", "custom"); // "custom" | "session"
  const [type, setType, clearType]     = usePersistentFormState("quicklog:type", "doubles"); // "singles" | "doubles"
  const [t1ids, setT1ids, clearT1ids]  = usePersistentFormState("quicklog:t1ids", []);
  const [t2ids, setT2ids, clearT2ids]  = usePersistentFormState("quicklog:t2ids", []);
  const [tnames, setTnames, clearTnames] = usePersistentFormState("quicklog:tnames", { t1: "", t2: "" });
  const [scoreA, setA, clearScoreA]    = usePersistentFormState("quicklog:scoreA", 11);
  const [scoreB, setB, clearScoreB]    = usePersistentFormState("quicklog:scoreB", 0);

  // Session mode state — 4 players + 3 match scores
  const RR_MATCHUPS = [
    { t1: [0,1], t2: [2,3] },
    { t1: [0,2], t2: [1,3] },
    { t1: [0,3], t2: [1,2] },
  ];
  const [sessionIds, setSessionIds, clearSessionIds] = usePersistentFormState("quicklog:sessionIds", ["","","",""]);
  const [sessionScores, setSessionScores, clearSessionScores] = usePersistentFormState("quicklog:sessionScores", [{a:11,b:0},{a:11,b:0},{a:11,b:0}]);
  const [sessionTeamNames, setSessionTeamNames, clearSessionTeamNames] = usePersistentFormState("quicklog:sessionTeamNames", [{t1:"",t2:""},{t1:"",t2:""},{t1:"",t2:""}]);
  const [err, setErr]     = useState("");
  const [done, setDone]   = useState(false);
  const doneTimerRef      = useRef(null); // prevents race when logging two matches quickly

  // Apply explicit prefill (e.g. Replay from History or Start Session from Events) on mount
  useEffect(() => {
    if (!prefill) return;
    if (prefill.mode) setMode(prefill.mode);
    if (prefill.type) setType(prefill.type);
    if (prefill.t1ids) setT1ids(prefill.t1ids);
    if (prefill.t2ids) setT2ids(prefill.t2ids);
    if (prefill.t1ids || prefill.t2ids) {
      setTnames({ t1: "", t2: "" });
      setA(11);
      setB(0);
    }
  }, []);

  // Show resume prompt on reopen (without explicit prefill) when any player is selected or any non-default score entered
  const [showResume, setShowResume] = useState(() => {
    if (prefill) return false;
    const customHasProgress = (t1ids && t1ids.length > 0) || (t2ids && t2ids.length > 0) || scoreA !== 11 || scoreB !== 0;
    const sessionHasProgress = (Array.isArray(sessionIds) && sessionIds.some(Boolean)) ||
      (Array.isArray(sessionScores) && sessionScores.some(s => s.a !== 11 || s.b !== 0));
    return customHasProgress || sessionHasProgress;
  });

  const clearAllQuickLog = () => {
    clearMode(); clearType(); clearT1ids(); clearT2ids(); clearTnames();
    clearScoreA(); clearScoreB();
    clearSessionIds(); clearSessionScores(); clearSessionTeamNames();
    setErr(""); setDone(false);
  };

  const quickLogResumeSummary = useMemo(() => {
    const getShort = id => shortName(players.find(p => p.id === id)?.name || "?", "always");
    const customHasProgress = (t1ids && t1ids.length > 0) || (t2ids && t2ids.length > 0) || scoreA !== 11 || scoreB !== 0;
    const sessionHasProgress = (Array.isArray(sessionIds) && sessionIds.some(Boolean)) ||
      (Array.isArray(sessionScores) && sessionScores.some(s => s.a !== 11 || s.b !== 0));
    const useSession = mode === "session" ? sessionHasProgress || !customHasProgress : (!customHasProgress && sessionHasProgress);
    const parts = [t("quick_log") || "Quick Log"];
    if (useSession) {
      parts.push(t("mode_session") || "Session");
      const count = (sessionIds || []).filter(Boolean).length;
      if (count > 0) parts.push(`${count} players`);
      const editedRounds = (sessionScores || []).filter(s => s.a !== 11 || s.b !== 0).length;
      if (editedRounds > 0) parts.push(`${editedRounds} of 3 scores entered`);
    } else {
      parts.push(type === "singles" ? (t("match_type_singles") || "Singles") : (t("match_type_doubles") || "Doubles"));
      if (t1ids.length > 0 || t2ids.length > 0) {
        const l1 = t1ids.length ? t1ids.map(getShort).join(" & ") : "TBD";
        const l2 = t2ids.length ? t2ids.map(getShort).join(" & ") : "TBD";
        parts.push(`${l1} vs ${l2}`);
      }
      if (scoreA !== 11 || scoreB !== 0) {
        parts.push(`${scoreA}–${scoreB} entered`);
      }
    }
    return parts.join(" · ");
  }, [mode, type, t1ids, t2ids, scoreA, scoreB, sessionIds, sessionScores, players]);

  // "Today's players" filter — defaults to starred players, user can adjust
  const [todayIds, setTodayIds] = useState(() => {
    try {
      const saved = sessionStorage.getItem("ql_today_players");
      if (saved) return JSON.parse(saved);
    } catch {}
    return state.favoredPlayerIds || [];
  });
  const [todayOpen, setTodayOpen] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem("ql_today_players")||"[]").length === 0; }
    catch { return true; }
  });
  const _setTodayIds = (ids) => {
    const next = typeof ids === "function" ? ids(todayIds) : ids;
    setTodayIds(next);
    try {
      sessionStorage.setItem("ql_today_players", JSON.stringify(next));
      // Notify other components (MatchesSubNav) so they sync without a reload
      window.dispatchEvent(new StorageEvent("storage", { key: "ql_today_players", newValue: JSON.stringify(next) }));
    } catch {}
  };

  // Cross-component sync: when MatchesSubNav writes to sessionStorage, update here too
  React.useEffect(() => {
    const onStorage = (e) => {
      if (e.key === "ql_today_players") {
        try { setTodayIds(JSON.parse(e.newValue || "[]")); } catch {}
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Sorted player list — Today's Players first → starred → alphabetical
  // Must be declared AFTER todayIds to avoid "cannot access before initialization"
  const sortedPlayers = useMemo(() => {
    const starred = state.favoredPlayerIds || [];
    return [...players].sort((a, b) => {
      const aToday = todayIds.includes(a.id);
      const bToday = todayIds.includes(b.id);
      if (aToday && !bToday) return -1;
      if (!aToday && bToday) return 1;
      const aStar = starred.includes(a.id);
      const bStar = starred.includes(b.id);
      if (aStar && !bStar) return -1;
      if (!aStar && bStar) return 1;
      return (a.name || "").localeCompare(b.name || "");
    });
  }, [players, state.favoredPlayerIds, todayIds]);
  // displayPlayers: only today's selected players. Empty when none selected (shows prompt).
  const displayPlayers = useMemo(() => {
    if (todayIds.length === 0) return []; // no selection = show prompt
    return sortedPlayers.filter(p => todayIds.includes(p.id));
  }, [sortedPlayers, todayIds]);

  const toggleTodayPlayer = (id) => {
    _setTodayIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  // Auto-clear error when player selections change — so the error disappears
  // the moment the user fixes the issue without needing to tap Log again
  React.useEffect(() => {
    if (!err) return;
    const need = type === "singles" ? 1 : 2;
    const t1ok = t1ids.length >= need;
    const t2ok = t2ids.length >= need;
    const noOverlap = !t1ids.some(id => t2ids.includes(id));
    if (t1ok && t2ok && noOverlap) setErr("");
  }, [t1ids, t2ids, type]);

  // Auto-clear session error when all 4 slots filled
  React.useEffect(() => {
    if (!err) return;
    if (sessionIds.filter(Boolean).length === 4 && new Set(sessionIds.filter(Boolean)).size === 4) setErr("");
  }, [sessionIds]);

  const togglePlayer = useCallback((id, slot) => {
    // slot = "t1" | "t2"
    const limit = type === "singles" ? 1 : 2;
    if (slot === "t1") {
      if (t1ids.includes(id)) setT1ids(prev => prev.filter(x => x !== id));
      else if (t1ids.length < limit) setT1ids(prev => [...prev, id]);
    } else {
      if (t2ids.includes(id)) setT2ids(prev => prev.filter(x => x !== id));
      else if (t2ids.length < limit) setT2ids(prev => [...prev, id]);
    }
  }, [type, t1ids, t2ids]);

  // Predict win probability if both teams selected
  const prediction = useMemo(() => {
    const allOk = type === "singles"
      ? t1ids.length === 1 && t2ids.length === 1
      : t1ids.length === 2 && t2ids.length === 2;
    if (!allOk) return null;
    const ratingKey = type === "singles" ? "ratingSingles" : "ratingDoubles";
    const avg = ids => ids.reduce((s, id) => s + (players.find(p=>p.id===id)?.[ratingKey] ?? DEFAULT_RATING), 0) / ids.length;
    const t1pct = Math.round(calcExpected(avg(t1ids), avg(t2ids)) * 100);
    return { t1pct, t2pct: 100 - t1pct };
  }, [type, t1ids, t2ids, players]);

  // Validate and log
  const handleSessionLog = () => {
    setErr("");
    const filled = sessionIds.filter(id => id);
    if (filled.length < 4) return setErr((t("err_select_4")||"Select 4 players"));
    if (new Set(sessionIds).size < 4) return setErr((t("err_duplicate")||"All 4 players must be different"));
    // Validate all 3 scores against official pickleball rules (11, win by 2)
    const validated = [];
    for (let i = 0; i < 3; i++) {
      const {a, b} = sessionScores[i];
      const r = validatePickleballScore(a, b, 11, 2);
      if (!r) {
        return setErr(`${t("round_lbl")||"Round"} ${i+1}: ${(t("err_invalid_score_fmt")||"Invalid score. First to {winTo}, win by {winBy}.").replace("{winTo}", 11).replace("{winBy}", 2)}`);
      }
      validated.push(r);
    }
    const now = new Date();
    const matchesToLog = RR_MATCHUPS.map((mu, i) => {
      const {a, b} = sessionScores[i];
      const t1Ids = [sessionIds[mu.t1[0]], sessionIds[mu.t1[1]]];
      const t2Ids = [sessionIds[mu.t2[0]], sessionIds[mu.t2[1]]];
      const winnerTeam = validated[i].winner;
      const matchTime = new Date(now.getTime() + i * 1000).toISOString();
      const tn = sessionTeamNames[i] || {};
      const savedTeamNames = { t1: (tn.t1 || "").trim() || null, t2: (tn.t2 || "").trim() || null };
      return { id: genId(), type: "doubles", date: matchTime, teams: [t1Ids, t2Ids], winnerTeam,
        games: [{a, b, winner: winnerTeam}], teamNames: savedTeamNames, winTo:11, winBy:2,
        venue: null, notes: null, loggedBy: user?.myPlayerId || "quick-session" };
    });
    set(s => ({ ...s, matches: [...(s.matches || []), ...matchesToLog] }));
    showUndo?.(matchesToLog.map(m => m.id), t("undo_session")||"Session logged");
    // Reset session state for next log — stay on screen
    clearSessionIds();
    clearSessionScores();
    clearSessionTeamNames();
    setErr("");
    setDone(true);
    if (doneTimerRef.current) clearTimeout(doneTimerRef.current);
    doneTimerRef.current = setTimeout(() => setDone(false), 2000);
  };

  const handleLog = () => {
    setErr("");
    const need = type === "singles" ? 1 : 2;
    if (t1ids.length < need) return setErr(type === "singles" ? (t("err_select_singles")||"Select 1 player per side") : (t("err_select_doubles")||"Select 2 players per side"));
    if (t2ids.length < need) return setErr(type === "singles" ? (t("err_select_singles")||"Select 1 player per side") : (t("err_select_doubles")||"Select 2 players per side"));
    if (t1ids.some(id => t2ids.includes(id))) return setErr((t("err_same_player")||"Same player on both teams"));
    const scoreRes = validatePickleballScore(scoreA, scoreB, 11, 2);
    if (!scoreRes) {
      return setErr((t("err_invalid_score_fmt")||"Invalid score. First to {winTo}, win by {winBy}.").replace("{winTo}", 11).replace("{winBy}", 2));
    }

    const winnerTeam = scoreRes.winner;
    const savedTeamNames = type === "doubles"
      ? { t1: (tnames.t1 || "").trim() || null, t2: (tnames.t2 || "").trim() || null }
      : { t1: null, t2: null };
    const match = {
      id: genId(),
      type,
      date: new Date().toISOString(),
      teams: [t1ids, t2ids],
      winnerTeam,
      games: [{ a: scoreA, b: scoreB, winner: winnerTeam }],
      teamNames: savedTeamNames,
      winTo: 11, winBy: 2,
      venue: null, notes: null,
      loggedBy: state.players ? (user?.myPlayerId || "quick") : "quick"
    };
    set(s => ({ ...s, matches: [...(s.matches || []), match] }));
    showUndo?.([match.id], t("undo_match")||"Match logged");
    // Reset custom form for next log — stay on screen
    clearT1ids(); clearT2ids(); clearTnames(); clearScoreA(); clearScoreB(); setErr("");
    setDone(true);
    if (doneTimerRef.current) clearTimeout(doneTimerRef.current);
    doneTimerRef.current = setTimeout(() => setDone(false), 2000);
    // Scroll modal to top so user sees the ✅ banner and can start next match
    setTimeout(() => {
      const modal = document.querySelector("[data-ql-modal]");
      if (modal) modal.scrollTop = 0;
    }, 30);
  };

  const T1_NEED = type === "singles" ? 1 : 2;
  const T2_NEED = type === "singles" ? 1 : 2;

  const teamLabel = (ids, color) => {
    if (!ids.length) return <span style={{color:"#88888877", fontStyle:"italic"}}>{t("select_prompt")||"Select…"}</span>;
    return <span style={{color, fontWeight:700}}>{ids.map(id => shortName(players.find(p=>p.id===id)?.name||"?", "always")).join(" & ")}</span>;
  };

  return (
    <div style={{
      position:"fixed", inset:0, zIndex:3000,
      background:"rgba(0,0,0,0.7)", display:"flex", flexDirection:"column",
      justifyContent:"flex-end"
    }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div data-ql-modal style={{
        background:theme.card, borderRadius:`${20*z}px ${20*z}px 0 0`,
        padding:`${16*z}px ${14*z}px calc(${20*z}px + env(safe-area-inset-bottom, 0px))`,
        maxHeight:"calc(90dvh - env(safe-area-inset-top, 0px))", overflowY:"auto"
      }}>

        {/* Header */}
        <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14*z}}>
          <div style={{fontSize:17*z, fontWeight:800, color:theme.text}}>
            ⚡ {t("quick_log")||"Quick Log"}
          </div>
          <button onClick={onClose} style={{background:"transparent", border:"none", fontSize:20*z, cursor:"pointer", color:theme.sub, padding:`${4*z}px ${8*z}px`}}>✕</button>
        </div>

        {done && (
          <div style={{textAlign:"center", padding:`${10*z}px`, fontSize:14*z, fontWeight:700, color:"#50c878",
            background:"rgba(80,200,120,0.12)", borderRadius:8*z, marginBottom:12*z}}>
            {t("match_logged_ok")||"✅ Match logged!"}
          </div>
        )}
        {(<>

          {/* Collapsible how-to hint */}
          <QuickLogHint theme={theme} isAdmin={user?.isAdmin} />

          {/* Custom / Session mode tabs */}
          <div style={{display:"flex", gap:8*z, marginBottom:14*z}}>
            {[
              {id:"custom", label:`➕ ${t("custom")||"Custom"}`},
              {id:"session", label:`🔄 ${t("mode_session")||"Session"}`},
            ].map(m => (
              <button key={m.id} onClick={() => { setMode(m.id); setErr(""); setDone(false); }} style={{
                flex:1, padding:`${9*z}px`, borderRadius:10*z, fontSize:13*z, fontWeight:700, cursor:"pointer",
                border:`2px solid ${mode===m.id ? theme.accent : theme.border}`,
                background:mode===m.id ? theme.accent+"22" : "transparent",
                color:mode===m.id ? theme.accent : theme.sub
              }}>{m.label}</button>
            ))}
          </div>

          {mode === "session" ? (<>
            {/* Session: pick 4 players via dropdowns — same style as Custom tab */}
            <div style={{fontSize:11*z, fontWeight:700, color:theme.sub, textTransform:"uppercase", letterSpacing:"0.5px", marginBottom:8*z}}>
              {t("select_foursome")||"Select 4 Players"}
            </div>
            {(() => {
              const COLORS = [theme.accent, "#e05050", "#50c878", "#f0a830"];
              const LABELS = [
                `${t("player_n")||"Player"} 1`, `${t("player_n")||"Player"} 2`,
                `${t("player_n")||"Player"} 3`, `${t("player_n")||"Player"} 4`
              ];
              const poolPlayers = todayIds.length > 0 ? displayPlayers : sortedPlayers;
              return (
                <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:8*z, marginBottom:12*z}}>
                  {[0,1,2,3].map(slot => (
                    <div key={slot}>
                      <div style={{fontSize:10*z, fontWeight:700, color:COLORS[slot], marginBottom:4*z, textTransform:"uppercase"}}>
                        {LABELS[slot]}
                      </div>
                      <select
                        value={sessionIds[slot]}
                        onChange={e => {
                          const val = e.target.value;
                          setSessionIds(prev => {
                            const n = [...prev];
                            // Clear any other slot that has this player
                            for (let i = 0; i < 4; i++) { if (i !== slot && n[i] === val) n[i] = ""; }
                            n[slot] = val;
                            return n;
                          });
                        }}
                        style={{
                          width:"100%", padding:`${7*z}px ${8*z}px`,
                          borderRadius:8*z, border:`2px solid ${sessionIds[slot] ? COLORS[slot] : theme.border}`,
                          background:theme.card, color:sessionIds[slot] ? theme.text : theme.sub,
                          fontSize:12*z, fontWeight:600, cursor:"pointer"
                        }}>
                        <option value="">{t("select_prompt")||"Select…"}</option>
                        {poolPlayers
                          .filter(p => !sessionIds.includes(p.id) || sessionIds[slot] === p.id)
                          .map(p => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                          ))}
                      </select>
                    </div>
                  ))}
                </div>
              );
            })()}

            {/* Session matchups with score steppers */}
            {sessionIds.filter(Boolean).length === 4 && (
              <div style={{display:"flex", flexDirection:"column", gap:10*z}}>
                {RR_MATCHUPS.map((mu, i) => {
                  const COLORS = [theme.accent, "#e05050", "#50c878", "#f0a830"];
                  const t1Name = [mu.t1[0],mu.t1[1]].map(idx => shortName(players.find(p=>p.id===sessionIds[idx])?.name||"?","always")).join(" & ");
                  const t2Name = [mu.t2[0],mu.t2[1]].map(idx => shortName(players.find(p=>p.id===sessionIds[idx])?.name||"?","always")).join(" & ");
                  const sc = sessionScores[i];
                  return (
                    <div key={i} style={{background:theme.bg, borderRadius:10*z, padding:`${10*z}px ${12*z}px`}}>
                      <div style={{fontSize:10*z, fontWeight:700, color:theme.sub, marginBottom:8*z, textTransform:"uppercase"}}>
                        {t("round")||"Match"} {i+1}
                      </div>
                      <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:8*z, marginBottom:8*z}}>
                        <input
                          value={sessionTeamNames[i]?.t1 || ""}
                          onChange={e => {
                            const val = e.target.value;
                            setSessionTeamNames(prev => prev.map((tn, j) => j === i ? { ...tn, t1: val } : tn));
                          }}
                          placeholder={`${t("team_abbr_1")||"T1"}: ${t("team_name_opt")||"Team Name (optional)"}`}
                          style={{
                            width:"100%", boxSizing:"border-box", background:theme.card,
                            border:`1px solid ${theme.border}`, borderRadius:8*z,
                            color:theme.text, fontSize:Math.max(16, Math.round(12*z)),
                            padding:`${6*z}px ${8*z}px`, outline:"none"
                          }}
                        />
                        <input
                          value={sessionTeamNames[i]?.t2 || ""}
                          onChange={e => {
                            const val = e.target.value;
                            setSessionTeamNames(prev => prev.map((tn, j) => j === i ? { ...tn, t2: val } : tn));
                          }}
                          placeholder={`${t("team_abbr_2")||"T2"}: ${t("team_name_opt")||"Team Name (optional)"}`}
                          style={{
                            width:"100%", boxSizing:"border-box", background:theme.card,
                            border:`1px solid ${theme.border}`, borderRadius:8*z,
                            color:theme.text, fontSize:Math.max(16, Math.round(12*z)),
                            padding:`${6*z}px ${8*z}px`, outline:"none"
                          }}
                        />
                      </div>
                      <div style={{display:"flex", alignItems:"center", justifyContent:"space-around"}}>
                        <ScoreStepper value={sc.a} onChange={v => { setSessionScores(prev => prev.map((s,j)=>j===i?{...s,a:v}:s)); setErr(""); }}
                          color={COLORS[mu.t1[0]]} label={t1Name} z={z}/>
                        <span style={{fontSize:20*z, color:theme.sub, fontWeight:900}}>–</span>
                        <ScoreStepper value={sc.b} onChange={v => { setSessionScores(prev => prev.map((s,j)=>j===i?{...s,b:v}:s)); setErr(""); }}
                          color={COLORS[mu.t2[0]]} label={t2Name} z={z}/>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {todayIds.length > 0 && todayIds.length < 4 && (
              <div style={{fontSize:11*z, color:"#f0a830", marginBottom:8*z, textAlign:"center"}}>
                ⚠️ Session needs 4 players — tap "All" or add more Today's Players
              </div>
            )}

            {err && <div style={{color:"#e05050", fontSize:12*z, marginTop:8*z, textAlign:"center"}}>{err}</div>}

            <button onClick={handleSessionLog} style={{
              width:"100%", padding:`${14*z}px`, borderRadius:12*z, marginTop:14*z,
              background: sessionIds.filter(Boolean).length === 4 ? theme.accent : theme.border,
              border:"none", fontSize:16*z, fontWeight:800, color:"#fff", cursor:"pointer"
            }}>
              🔄 {t("log_match_btn")||"Log Session"}
            </button>
          </>) : (<>

          {/* Singles / Doubles toggle */}
          <div style={{display:"flex", gap:8*z, marginBottom:14*z}}>
            {["singles","doubles"].map(tp => (
              <button key={tp} onClick={() => { setType(tp); setT1ids([]); setT2ids([]); }} style={{
                flex:1, padding:`${9*z}px`, borderRadius:10*z, fontSize:13*z, fontWeight:700, cursor:"pointer",
                border:`2px solid ${type===tp ? theme.accent : theme.border}`,
                background:type===tp ? theme.accent+"22" : "transparent",
                color:type===tp ? theme.accent : theme.sub
              }}>
                {tp === "singles" ? t("match_type_singles")||"Singles" : t("match_type_doubles")||"Doubles"}
              </button>
            ))}
          </div>

          {/* Today's Players selector — collapsible */}
          <div style={{marginBottom:12*z, background:theme.bg, border:`1px solid ${theme.border}`, borderRadius:10*z, overflow:"hidden"}}>
            {/* Header */}
            <button onClick={() => setTodayOpen(o => !o)}
              style={{width:"100%", display:"flex", alignItems:"center", justifyContent:"space-between",
                padding:`${7*z}px ${10*z}px`, background:"transparent", border:"none", cursor:"pointer"}}>
              <div style={{display:"flex", alignItems:"center", gap:6*z}}>
                <span style={{fontSize:12*z}}>👥</span>
                <span style={{fontSize:12*z, fontWeight:700, color:theme.accent, textTransform:"uppercase", letterSpacing:"0.8px"}}>
                  {t("todays_players")||"Today's Players"}
                </span>
                {todayIds.length > 0 && (
                  <span style={{fontSize:10*z, background:theme.accent+"22", color:theme.accent,
                    border:`1px solid ${theme.accent}44`, borderRadius:10*z,
                    padding:`${1*z}px ${6*z}px`, fontWeight:700}}>
                    {todayIds.length}
                  </span>
                )}
              </div>
              <div style={{display:"flex", alignItems:"center", gap:8*z}}>
                {todayIds.length > 0 && !todayOpen && (
                  <span style={{fontSize:10*z, color:theme.sub, maxWidth:140*z,
                    overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap"}}>
                    {sortedPlayers.filter(p=>todayIds.includes(p.id)).map(p=>p.name.split(" ")[0]).join(", ")}
                  </span>
                )}
                <span style={{fontSize:10*z, color:theme.sub}}>{todayOpen ? "▲" : "▼"}</span>
              </div>
            </button>
            {/* Checklist — shown when expanded */}
            {todayOpen && (
              <div style={{padding:`${0}px ${8*z}px ${8*z}px`}}>
                <div style={{
                  background:theme.card, border:`1px solid ${theme.border}`, borderRadius:8*z,
                  maxHeight:160*z, overflowY:"auto", padding:`${4*z}px`
                }}>
                  {sortedPlayers.map(p => {
                    const checked = todayIds.includes(p.id);
                    return (
                      <label key={p.id} style={{
                        display:"flex", alignItems:"center", gap:8*z,
                        padding:`${5*z}px ${6*z}px`, borderRadius:6*z, cursor:"pointer",
                        background: checked ? theme.accent+"11" : "transparent"
                      }}>
                        <div style={{
                          width:16*z, height:16*z, borderRadius:4*z, flexShrink:0,
                          border:`2px solid ${checked ? "#50c878" : theme.border}`,
                          background: checked ? "#50c878" : "transparent",
                          display:"flex", alignItems:"center", justifyContent:"center"
                        }}>
                          {checked && <span style={{color:"#fff", fontSize:10*z, fontWeight:900, lineHeight:1}}>✓</span>}
                        </div>
                        <span style={{fontSize:12*z, color: checked ? theme.text : theme.sub, fontWeight: checked ? 600 : 400}}>
                          {p.name}
                        </span>
                        {(state.favoredPlayerIds||[]).includes(p.id) && (
                          <span style={{fontSize:10*z, color:"#f0c040", marginLeft:"auto"}}>★</span>
                        )}
                        <input type="checkbox" checked={checked} onChange={() => toggleTodayPlayer(p.id)}
                          style={{position:"absolute", opacity:0, width:0, height:0}} />
                      </label>
                    );
                  })}
                </div>
                <div style={{display:"flex", gap:6*z, marginTop:6*z}}>
                  <button onClick={() => _setTodayIds(sortedPlayers.map(p=>p.id))} style={{
                    flex:1, fontSize:10*z, color:theme.sub, background:"transparent",
                    border:`1px solid ${theme.border}`, borderRadius:6*z, padding:`${4*z}px`, cursor:"pointer"
                  }}>{t("select_all")||"All"}</button>
                  <button onClick={() => _setTodayIds(state.favoredPlayerIds||[])} style={{
                    flex:1, fontSize:10*z, color:theme.sub, background:"transparent",
                    border:`1px solid ${theme.border}`, borderRadius:6*z, padding:`${4*z}px`, cursor:"pointer"
                  }}>★ {t("starred")||"Starred"}</button>
                  <button onClick={() => _setTodayIds([])} style={{
                    flex:1, fontSize:10*z, color:theme.sub, background:"transparent",
                    border:`1px solid ${theme.border}`, borderRadius:6*z, padding:`${4*z}px`, cursor:"pointer"
                  }}>{t("clear")||"Clear"}</button>
                </div>
              </div>
            )}
          </div>

          <div style={{height:1, background:theme.border, marginBottom:12*z}}/>

          {/* Team selection — only shown when Today's Players are selected */}
          {displayPlayers.length === 0 ? (
            <div style={{textAlign:"center", color:theme.sub, fontSize:12*z, padding:`${16*z}px`, background:theme.bg, borderRadius:10*z, marginBottom:12*z}}>
              👆 {t("todays_players")||"Select Today's Players"} above to get started
            </div>
          ) : (
          <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:10*z, marginBottom:12*z}}>
            {/* Team 1 */}
            <div>
              <div style={{fontSize:10*z, fontWeight:700, color:T1_COLOR, textTransform:"uppercase", letterSpacing:"0.5px", marginBottom:6*z}}>
                {t("team_abbr_1")||"T1"} ({t1ids.length}/{T1_NEED})
              </div>
              {type === "doubles" && (
                <input
                  value={tnames.t1}
                  onChange={e => setTnames(prev => ({ ...prev, t1: e.target.value }))}
                  placeholder={t("team_name_opt")||"Team Name (optional)"}
                  style={{
                    width:"100%", boxSizing:"border-box", background:theme.bg,
                    border:`1px solid ${theme.border}`, borderRadius:8*z,
                    color:theme.text, fontSize:Math.max(16, Math.round(12*z)),
                    padding:`${6*z}px ${8*z}px`, marginBottom:6*z, outline:"none"
                  }}
                />
              )}
              <div style={{fontSize:12*z, marginBottom:8*z, minHeight:18*z}}>{teamLabel(t1ids, T1_COLOR)}</div>
              <div style={{display:"flex", flexWrap:"wrap", gap:4*z}}>
                {displayPlayers
                  .filter(p => !t2ids.includes(p.id))
                  .map(p => (
                    <PlayerPill key={p.id} player={p}
                      selected={t1ids.includes(p.id)} color={T1_COLOR}
                      onToggle={() => togglePlayer(p.id, "t1")} z={z} />
                  ))}
              </div>
            </div>
            {/* Team 2 */}
            <div>
              <div style={{fontSize:10*z, fontWeight:700, color:T2_COLOR, textTransform:"uppercase", letterSpacing:"0.5px", marginBottom:6*z}}>
                {t("team_abbr_2")||"T2"} ({t2ids.length}/{T2_NEED})
              </div>
              {type === "doubles" && (
                <input
                  value={tnames.t2}
                  onChange={e => setTnames(prev => ({ ...prev, t2: e.target.value }))}
                  placeholder={t("team_name_opt")||"Team Name (optional)"}
                  style={{
                    width:"100%", boxSizing:"border-box", background:theme.bg,
                    border:`1px solid ${theme.border}`, borderRadius:8*z,
                    color:theme.text, fontSize:Math.max(16, Math.round(12*z)),
                    padding:`${6*z}px ${8*z}px`, marginBottom:6*z, outline:"none"
                  }}
                />
              )}
              <div style={{fontSize:12*z, marginBottom:8*z, minHeight:18*z}}>{teamLabel(t2ids, T2_COLOR)}</div>
              <div style={{display:"flex", flexWrap:"wrap", gap:4*z}}>
                {displayPlayers
                  .filter(p => !t1ids.includes(p.id))
                  .map(p => (
                    <PlayerPill key={p.id} player={p}
                      selected={t2ids.includes(p.id)} color={T2_COLOR}
                      onToggle={() => togglePlayer(p.id, "t2")} z={z} />
                  ))}
              </div>
            </div>
          </div>
          )}{/* end displayPlayers conditional */}

          {/* Win probability bar */}
          {prediction && (
            <div style={{marginBottom:12*z, padding:`${8*z}px ${10*z}px`, background:theme.bg, borderRadius:10*z}}>
              <div style={{display:"flex", alignItems:"center", gap:8*z, marginBottom:4*z}}>
                <span style={{fontSize:11*z, fontWeight:700, color:T1_COLOR, minWidth:36*z, textAlign:"center"}}>{prediction.t1pct}%</span>
                <div style={{flex:1, height:6*z, borderRadius:3*z, overflow:"hidden", background:theme.border}}>
                  <div style={{height:"100%", width:`${prediction.t1pct}%`, background:T1_COLOR, transition:"width 0.3s"}}/>
                </div>
                <span style={{fontSize:11*z, fontWeight:700, color:T2_COLOR, minWidth:36*z, textAlign:"center"}}>{prediction.t2pct}%</span>
              </div>
              <div style={{textAlign:"center", fontSize:10*z, color:theme.sub}}>
                {t("match_predictor")||"Match Predictor"}
                {Math.abs(prediction.t1pct - prediction.t2pct) > 15 && (
                  <span> · {prediction.t1pct < prediction.t2pct
                    ? `${t("team_abbr_1")||"T1"} 🐓`
                    : `${t("team_abbr_2")||"T2"} 🐓`} underdog</span>
                )}
              </div>
            </div>
          )}

          {/* Score steppers */}
          <div style={{
            display:"flex", alignItems:"center", justifyContent:"space-around",
            padding:`${14*z}px ${8*z}px`, background:theme.bg, borderRadius:14*z, marginBottom:14*z
          }}>
            <ScoreStepper value={scoreA} onChange={v => { setA(v); setErr(""); }} color={T1_COLOR} label={t("team_abbr_1")||"T1"} z={z} />
            <div style={{fontSize:24*z, color:theme.sub, fontWeight:900, padding:`0 ${8*z}px`}}>–</div>
            <ScoreStepper value={scoreB} onChange={v => { setB(v); setErr(""); }} color={T2_COLOR} label={t("team_abbr_2")||"T2"} z={z} />
          </div>

          {/* Quick preset scores */}
          <div style={{display:"flex", gap:6*z, marginBottom:14*z, flexWrap:"wrap"}}>
            {[[11,0],[11,5],[11,8],[11,9]].map(([a,b]) => (
              <button key={`${a}-${b}`} onClick={() => { setA(a); setB(b); setErr(""); }} style={{
                flex:"1 1 auto", padding:`${6*z}px`, borderRadius:8*z, fontSize:11*z, fontWeight:700,
                border:`1px solid ${theme.border}`, background:theme.card, color:theme.sub, cursor:"pointer"
              }}>{a}–{b}</button>
            ))}
            <button onClick={() => { const tmp = scoreA; setA(scoreB); setB(tmp); setErr(""); }} style={{
              flex:"1 1 auto", padding:`${6*z}px`, borderRadius:8*z, fontSize:11*z, fontWeight:700,
              border:`1px solid ${theme.border}`, background:theme.card, color:theme.sub, cursor:"pointer"
            }}>⇄ Flip</button>
          </div>

          {err && <div style={{color:"#e05050", fontSize:12*z, marginBottom:8*z, textAlign:"center"}}>{err}</div>}

          {/* Log button */}
          <button onClick={handleLog} style={{
            width:"100%", padding:`${14*z}px`, borderRadius:12*z,
            background:theme.accent, border:"none",
            fontSize:16*z, fontWeight:800,
            color:"#fff", cursor:"pointer", letterSpacing:"0.3px"
          }}>
            ⚡ {t("log_match_btn")||"Log Match"}
          </button>
          </>)}
        </>)}
      </div>
      {showResume && (
        <ResumeSessionDialog
          summary={quickLogResumeSummary}
          onContinue={() => setShowResume(false)}
          onCancel={() => { clearAllQuickLog(); setShowResume(false); }}
          onDismiss={() => setShowResume(false)}
          theme={theme}
          zIndex={3050}
        />
      )}
    </div>
  );
}
