import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { ThemeCtx } from './context.js';

// Views
import Dashboard from './views/Dashboard.jsx';
import Players from './views/Players.jsx';
import History from './views/History.jsx';
import Compare from './views/Compare.jsx';
import StatsView from './views/StatsView.jsx';
import Settings from './views/Settings.jsx';
import Profile from './views/Profile.jsx';
import Trash from './views/Trash.jsx';
import Legends from './views/Legends.jsx';
import Changelog from './views/Changelog.jsx'; 
import Events from './views/Events.jsx';
import QuickLog from './views/QuickLog.jsx';

import { LogMatch, SessionMode, RotationMode, KingOfCourt, TournamentMode } from './views/MatchModes.jsx';
import { Sel, Err } from './components/Shared.jsx';

// Engine & Components
import {
  setLang, t, replayAllMatches, computeStats,  
  loadState, saveState, blankState, pingPresence, clearPresence, genId, DEFAULT_RATING,
  syncPendingMatches, readPendingMatches, queueMatchOffline, readCache, subscribeToState, clearLocalCache, 
  queuePlayerOffline, queueTrashOffline, syncPendingPlayers, syncPendingTrash, readPendingPlayers, readPendingTrash,
  getStarKey, getQuickLogEnabled, toggleQuickLogEnabled, sortLeaderboard
} from './engine.js';

import { makeS, APP_MODES, APP_ACCENTS, APP_FONTS } from './styles.js';
import { Header, BottomNav } from './components/Navigation.jsx';

// Per-player login history and page-view activity logs are both capped at
// this length (oldest entries drop off) — was 50, raised since page-view
// tracking now shares the same array-append pattern and fills up faster.
const ACTIVITY_LOG_CAP = 200;

// Measured full save pipeline (replayAllMatches + computeStats across 40 players):
// 500m ≈ 7ms, 1000m ≈ 9ms, 2000m ≈ 15ms, 5000m ≈ 38ms — comfortably under 100ms.
export const LARGE_DATASET_THRESHOLD = 5000;

// ── Draggable Quick Log Floater — proper component so hooks are valid ────────
function DraggableFloater({ theme, onOpen }) {
  const z = theme.zoom || 1;
  const btnSize = 50 * z;
  const STORAGE_KEY = "ql_pos";
  const defaultPos = { right: 16, bottom: 76 };
  // Keeps the button clear of the status bar / notch / Dynamic Island area —
  // that top-right corner is where iOS intercepts a swipe-down for Control
  // Center, so a button that ever lands there stops receiving touch events
  // entirely and looks "stuck". This margin is generous enough to clear that
  // zone on every iPhone model, including ones with a Dynamic Island.
  const TOP_SAFE_MARGIN = 110;

  const clamp = (p) => ({
    right: Math.max(4, Math.min(window.innerWidth - btnSize - 4, p.right)),
    bottom: Math.max(70, Math.min(window.innerHeight - btnSize - TOP_SAFE_MARGIN, p.bottom)),
  });

  const [pos, setPos] = React.useState(() => {
    let saved = defaultPos;
    try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || defaultPos; }
    catch { saved = defaultPos; }
    // Self-heal: if a previously-saved position is out of the safe range
    // (e.g. from before this fix, or an accidental fast swipe), snap it back
    // into bounds immediately rather than leaving it stuck.
    return clamp(saved);
  });
  const dragging = React.useRef(false);
  const startTouch = React.useRef(null);
  const moved = React.useRef(false);

  const posRef = React.useRef(pos);
  posRef.current = pos;

  // Re-clamp on resize/orientation change too — window dimensions on iOS
  // shift as the address bar shows/hides, and a stale position from a
  // different viewport size could otherwise drift back out of bounds.
  React.useEffect(() => {
    const onResize = () => setPos(p => clamp(p));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const onTouchStart = (e) => {
    dragging.current = true;
    moved.current = false;
    const touch = e.touches[0];
    startTouch.current = { x: touch.clientX, y: touch.clientY, right: posRef.current.right, bottom: posRef.current.bottom };
  };
  const onTouchMove = (e) => {
    if (!dragging.current || !startTouch.current) return;
    const touch = e.touches[0];
    const dx = touch.clientX - startTouch.current.x;
    const dy = touch.clientY - startTouch.current.y;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved.current = true;
    setPos(clamp({ right: startTouch.current.right - dx, bottom: startTouch.current.bottom - dy }));
  };
  const onTouchEnd = () => {
    dragging.current = false;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(posRef.current)); } catch {}
    if (!moved.current) onOpen();
  };

  return (
    <div
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onClick={() => { if (!moved.current) onOpen(); }}
      style={{
        position:"fixed", bottom:pos.bottom, right:pos.right, zIndex:500,
        width:btnSize, height:btnSize, borderRadius:"50%",
        background:theme.accent, boxShadow:"0 3px 12px rgba(0,0,0,0.35)",
        fontSize:22*z, cursor:"pointer",
        display:"flex", alignItems:"center", justifyContent:"center",
        color:"#fff", userSelect:"none", touchAction:"none"
      }}
      title="Quick Log (drag to move)"
    >
      ⚡
    </div>
  );
}


const ADMIN_PASSCODE = "1234";

// --- PIN VERIFICATION GATE ---
function PinVerification({ player, onVerify, onCancel, onAdminLogin, theme }) {
  const S = makeS(theme);
  const z = theme.zoom || 1.0;
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminPin, setAdminPin] = useState("");
  const [adminErr, setAdminErr] = useState(false);

  // Brute-force protection: 3 wrong attempts → 30-second lockout per player
  const lockKey = `pr_pin_lock_${player?.id}`;
  const attKey = `pr_pin_att_${player?.id}`;
  const getLockout = () => {
    const until = parseInt(sessionStorage.getItem(lockKey) || "0");
    return until > Date.now() ? Math.ceil((until - Date.now()) / 1000) : 0;
  };
  const [lockedSecs, setLockedSecs] = useState(() => getLockout());
  useEffect(() => {
    if (lockedSecs <= 0) return;
    const t = setInterval(() => {
      const remaining = getLockout();
      setLockedSecs(remaining);
      if (remaining <= 0) clearInterval(t);
    }, 1000);
    return () => clearInterval(t);
  }, [lockedSecs]);

  const recordWrongAttempt = () => {
    const attempts = parseInt(sessionStorage.getItem(attKey) || "0") + 1;
    sessionStorage.setItem(attKey, String(attempts));
    if (attempts >= 3) {
      sessionStorage.setItem(lockKey, String(Date.now() + 30000));
      sessionStorage.setItem(attKey, "0");
      setLockedSecs(30);
    }
    setError(true);
    setPin("");
  };
  
  if (!player) {
    return <div style={{position:"fixed", inset:0, background:theme.bg, zIndex:9999}} />; 
  }

  return (
    <div style={{position:"fixed", inset:0, background:theme.bg, zIndex:9999, display:"flex", flexDirection:"column"}}>

      {/* Top bar with back button */}
      <div style={{
        padding:`calc(${14*z}px + env(safe-area-inset-top)) calc(${16*z}px + env(safe-area-inset-right)) ${14*z}px calc(${16*z}px + env(safe-area-inset-left))`,
        background:theme.nav,
        borderBottom:`1px solid ${theme.border}`,
        display:"flex", alignItems:"center"
      }}>
        {onCancel && (
          <button onClick={onCancel} style={{background:"transparent", border:"none", color:theme.sub, fontSize:16*z, cursor:"pointer", padding:`${4*z}px ${8*z}px`}}>
            ← {t("cancel")}
          </button>
        )}
        <div style={{flex:1, textAlign:"center", color:theme.text, fontWeight:700, fontSize:16*z}}>
          {t("verify_identity")}
        </div>
        <div style={{width:60*z}} />
      </div>

      {/* Main content */}
      <div style={{flex:1, display:"flex", alignItems:"center", justifyContent:"center", padding:20*z}}>
        <div style={{background:theme.card, border:`1px solid ${theme.border}`, padding:24*z, borderRadius:16*z, width:"100%", maxWidth:320*z, textAlign:"center"}}>

          {!showAdminLogin ? (
            <>
              <div style={{fontSize:32*z, marginBottom:8*z}}>🔒</div>
              <p style={{color:theme.sub, fontSize:14*z, marginBottom:16*z}}>
                {t("verify_desc").replace("{name}", player.name)}
              </p>
              <input 
                style={{...S.input, textAlign:"center", fontSize:24*z, letterSpacing:"8px", marginBottom:8*z}} 
                type="password" 
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength="4" 
                autoFocus 
                placeholder="••••"
                value={pin}
                onChange={e => {setPin(e.target.value.replace(/\D/g,'')); setError(false);}}
                onKeyDown={e => { if (e.key === "Enter" && pin.length === 4 && pin === player.pin) onVerify(pin); }}
              />
              {error && <Err msg={t("incorrect_pin")} theme={theme} />}
              {lockedSecs > 0 && (
                <div style={{marginTop:8*z, padding:`${6*z}px`, background:"rgba(224,80,80,0.1)", borderRadius:8*z, fontSize:12*z, color:"#e05050", fontWeight:600}}>
                  🔒 Too many wrong attempts. Try again in {lockedSecs}s.
                </div>
              )}
              <button 
                style={{...S.btnPrimary, width:"100%", padding:"12px 0", marginTop:10*z, opacity: (pin.length !== 4 || lockedSecs > 0) ? 0.5 : 1}} 
                disabled={pin.length !== 4 || lockedSecs > 0}
                onClick={() => { 
                  if (pin === player.pin) {
                    sessionStorage.removeItem(attKey);
                    sessionStorage.removeItem(lockKey);
                    onVerify(pin);
                  } else { recordWrongAttempt(); }
                }}>
                {lockedSecs > 0 ? `Wait ${lockedSecs}s` : t("unlock")}
              </button>

              {/* Admin login link */}
              {onAdminLogin && (
                <button
                  onClick={() => { setShowAdminLogin(true); setPin(""); setError(false); }}
                  style={{background:"transparent", border:"none", color:theme.sub, fontSize:11*z, cursor:"pointer", marginTop:16*z, textDecoration:"underline"}}>
                  {t("admin_login")}
                </button>
              )}
            </>
          ) : (
            <>
              <div style={{fontSize:32*z, marginBottom:8*z}}>🛡️</div>
              <p style={{color:theme.sub, fontSize:14*z, marginBottom:16*z}}>
                {t("admin_pin_prompt") || "Enter Admin PIN to continue"}
              </p>
              <input
                style={{...S.input, textAlign:"center", fontSize:24*z, letterSpacing:"8px", marginBottom:8*z}}
                type="password"
                autoFocus
                placeholder="••••"
                value={adminPin}
                onChange={e => { setAdminPin(e.target.value); setAdminErr(false); }}
                onKeyDown={e => { if (e.key === "Enter") document.getElementById("adminVerifyBtn")?.click(); }}
              />
              {adminErr && <Err msg={t("incorrect_pin")} theme={theme} />}
              <button
                id="adminVerifyBtn"
                style={{...S.btnPrimary, width:"100%", padding:"12px 0", marginTop:10*z}}
                onClick={() => {
                  if (onAdminLogin(adminPin)) { /* success handled by caller */ }
                  else { setAdminErr(true); setAdminPin(""); }
                }}>
                {t("admin_login")}
              </button>
              <button
                onClick={() => { setShowAdminLogin(false); setAdminPin(""); setAdminErr(false); }}
                style={{background:"transparent", border:"none", color:theme.sub, fontSize:11*z, cursor:"pointer", marginTop:12*z, textDecoration:"underline"}}>
                ← {t("back") || "Back"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// --- ONE-TIME WELCOME MODAL ---
function WelcomeModal({ players, onSelect, onCreate, onAdminLogin, theme, user, setUser }) {
  const S = makeS(theme);
  const z = theme.zoom || 1.0;
  const [mode, setMode] = useState("select"); 
  const [selectedId, setSelectedId] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  // Local counter forces re-render when language changes so t() reflects immediately
  const [, forceLangRender] = useState(0);

  const sortedPlayers = [...players].sort((a,b) => a.name.localeCompare(b.name));

  return (
    <div style={{position:"fixed", inset:0, background:"rgba(0,0,0,0.85)", zIndex:9999, overflowY:"auto", overflowX:"hidden", padding:`calc(${Math.min(16*z, 20)}px + env(safe-area-inset-top)) calc(${Math.min(14*z, 16)}px + env(safe-area-inset-right)) calc(${Math.min(16*z, 20)}px + env(safe-area-inset-bottom)) calc(${Math.min(14*z, 16)}px + env(safe-area-inset-left))`, boxSizing:"border-box"}}>
      <div style={{background:theme.card, border:`1px solid ${theme.border}`, borderRadius:Math.min(16*z,16), padding:Math.min(24*z,20), width:"100%", maxWidth:"min(400px, 100%)", margin:"0 auto", boxShadow:"0 10px 30px rgba(0,0,0,0.5)", position:"relative", boxSizing:"border-box"}}>
        
        {/* Top row: Language + Zoom controls */}
        <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8*z}}>
          <select 
            style={{background:"transparent", border:"none", color:theme.sub, fontSize:13*z, cursor:"pointer", outline:"none"}}
            value={user.langId || "en"}
            onChange={e => { setLang(e.target.value); setUser({langId: e.target.value}); forceLangRender(n => n + 1); }}
          >
            <option value="en">English</option>
            <option value="zh_tw">繁體中文（台灣）</option>
            <option value="zh_hk">繁體中文（香港）</option>
            <option value="zh_cn">简体中文</option>
            <option value="ja">日本語</option>
          </select>
          {/* Zoom adjuster — especially useful when screen is too large */}
          <div style={{display:"flex", alignItems:"center", gap:6*z}}>
            <span style={{fontSize:10*z, color:theme.sub}}>Aa</span>
            {[0.85, 1.0, 1.15].map(zv => (
              <button key={zv} onClick={() => { setUser({zoomLevel: zv}); forceLangRender(n => n + 1); }}
                style={{
                  padding:`${2*z}px ${7*z}px`, borderRadius:6*z, fontSize:11*z,
                  border:`1px solid ${Math.abs((user.zoomLevel||1) - zv) < 0.01 ? theme.accent : theme.border}`,
                  background: Math.abs((user.zoomLevel||1) - zv) < 0.01 ? theme.accent+"22" : "transparent",
                  color: Math.abs((user.zoomLevel||1) - zv) < 0.01 ? theme.accent : theme.sub,
                  cursor:"pointer", fontWeight: Math.abs((user.zoomLevel||1) - zv) < 0.01 ? 700 : 400
                }}>
                {zv === 0.85 ? "S" : zv === 1.0 ? "M" : "L"}
              </button>
            ))}
          </div>
        </div>

        <div style={{textAlign:"center", marginBottom:20*z, marginTop: 12*z}}>
          <div style={{fontSize:40*z, marginBottom:10*z}}>👋</div>
          <h2 style={{margin:0, fontSize:22*z, color:theme.text}}>{t("welcome_title")}</h2>
          <p style={{fontSize:14*z, color:theme.sub, marginTop:8*z}}>
            {mode === "admin" ? t("welcome_desc_admin") : t("welcome_desc_user")}
          </p>
        </div>

        {mode !== "admin" && (
          <div style={{display:"flex", background:theme.bg, borderRadius:8*z, padding:4*z, marginBottom:16*z}}>
            <button style={{flex:1, padding:"8px 0", borderRadius:6*z, border:"none", background: mode==="select"?theme.card:"transparent", color: mode==="select"?theme.text:theme.sub, fontWeight: mode==="select"?700:500, cursor:"pointer"}} onClick={()=>{setMode("select"); setError(false); setPin("");}}>{t("on_roster_btn")}</button>
            <button style={{flex:1, padding:"8px 0", borderRadius:6*z, border:"none", background: mode==="create"?theme.card:"transparent", color: mode==="create"?theme.text:theme.sub, fontWeight: mode==="create"?700:500, cursor:"pointer"}} onClick={()=>{setMode("create"); setError(false); setPin("");}}>{t("new_player_btn")}</button>
          </div>
        )}

        {mode === "select" ? (
          <div style={{marginBottom: 20*z}}>
            <Sel 
              value={selectedId} 
              onChange={(val) => { setSelectedId(val); setError(false); setPin(""); }} 
              opts={sortedPlayers.map(p => ({ value: p.id, label: p.name }))} 
              placeholder={t("select_name_placeholder")} 
              theme={theme} 
            />
            {selectedId && players.find(p => p.id === selectedId)?.pin ? (
              <>
                <input 
                  style={{...S.input, marginTop:10*z}} 
                  type="password" 
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength="4" 
                  placeholder={t("pin_placeholder")} 
                  value={pin}
                  onChange={e=>{setPin(e.target.value.replace(/\D/g,'')); setError(false);}}
                />
                {error && <div style={{marginTop: 10*z}}><Err msg={t("invalid_pin_msg")} theme={theme} /></div>}
              </>
            ) : selectedId ? (
              <div style={{marginTop:10*z, fontSize:11*z, color:"#50c878", textAlign:"center"}}>
                ✓ {t("no_pin_required") || "No PIN required — tap Enter to continue"}
              </div>
            ) : null}
          </div>
        ) : mode === "admin" ? (
          <div style={{marginBottom: 20*z}}>
            <input 
              style={{...S.input, textAlign: "center", letterSpacing: "4px"}} 
              type="password" 
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder={t("admin_pass_placeholder")} 
              value={pin}
              onChange={e=>{setPin(e.target.value); setError(false);}}
            />
            {error && <div style={{marginTop: 10*z}}><Err msg={t("incorrect_pass_msg")} theme={theme} /></div>}
          </div>
        ) : (
          <div style={{marginBottom: 20*z, textAlign: "center", color: theme.sub, fontSize: 13*z, lineHeight: 1.5}}>
            {t("setup_awesome_msg")}
          </div>
        )}

        <button 
          style={{...S.btnPrimary, width:"100%", padding:"12px 0", fontSize:15*z}} 
          disabled={(mode==="select" && (!selectedId || (players.find(p=>p.id===selectedId)?.pin && pin.length !== 4))) || (mode==="admin" && !pin)}
          onClick={() => {
            if (mode === "select") {
              const p = players.find(x => x.id === selectedId);
              if (!p) return;
              if (!p.pin) {
                // No PIN set — log in directly
                onSelect(selectedId, "");
              } else if (p.pin === pin) {
                onSelect(selectedId, pin);
              } else {
                setError(true);
              }
            } else if (mode === "admin") {
              if (pin === ADMIN_PASSCODE) {
                onAdminLogin();
              } else {
                setError(true);
              }
            } else {
              onCreate();
            }
          }}
        >
          {mode === "select" ? t("save_enter_app") : mode === "admin" ? t("enter_as_admin") : t("go_to_setup")}
        </button>

        <div style={{textAlign:"center", marginTop:16*z}}>
          {mode !== "admin" ? (
            <button style={{background:"transparent", border:"none", color:theme.sub, fontSize:13*z, cursor:"pointer", textDecoration:"underline"}} onClick={() => {setMode("admin"); setPin(""); setError(false);}}>
              {t("admin_login")}
            </button>
          ) : (
            <button style={{background:"transparent", border:"none", color:theme.sub, fontSize:13*z, cursor:"pointer", textDecoration:"underline"}} onClick={() => {setMode("select"); setPin(""); setError(false);}}>
              {t("return_player_login")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  // NOTE: PWA service worker registration and update handling lives entirely
  // in main.jsx now (via vite-plugin-pwa's registerSW). This file used to
  // ALSO have its own separate, hand-rolled registration here — manually
  // registering /sw.js directly, comparing a stored version string, and on
  // any mismatch (which is every single deploy) unregistering every service
  // worker, deleting every cache, and force-reloading immediately, with zero
  // awareness of the "wait for pending saves before reloading" logic further
  // down in this same file. Two independent systems were fighting over the
  // same service worker registration the entire time — this is exactly the
  // "hand-written service worker conflicting with Workbox" issue that was
  // supposed to have been fixed already; this leftover copy just never got
  // removed. Found via a live diagnostics report showing "Version mismatch
  // detected... Purging PWA caches" warnings on every version bump, which
  // didn't match anything in main.jsx's actual update flow.
  const [state, setState] = useState(() => blankState());
  // activeView lives in its OWN useState — completely isolated from shared state.
  // This means fetchCloudData, saveState, setShared can NEVER touch it.
  const [activeView, setActiveView] = useState("dashboard");
  const [profileId, setProfileId] = useState(null);
  const [historyPlayerId, setHistoryPlayerId] = useState(null);
  const [historyDateStr, setHistoryDateStr] = useState(null);
  // History's Filter & Search moved out of its own card into a header icon
  // (matches the Quick Log icon pattern) — the open/closed state and active
  // filter count live here so Header can render/control them, while the
  // actual filter values (search text, type, mode, player) stay local to
  // History.jsx as they always have.
  const [historyFilterOpen, setHistoryFilterOpen] = useState(false);
  const [historyFilterCount, setHistoryFilterCount] = useState(0);
  useEffect(() => {
    if (activeView !== "history") setHistoryFilterOpen(false);
    if (["log", "session", "rotation", "kotc", "tourney", "compare"].includes(activeView)) {
      try { sessionStorage.setItem("matches:lastMode", activeView); } catch { /* ignore */ }
    }
  }, [activeView]);
  // Back-navigation history — lets any "‹ back" button return to whatever
  // screen the person actually came from, instead of a hardcoded destination
  // like the dashboard. Pushed onto whenever nav() switches to a genuinely
  // different view; popped by calling nav(-1).
  const navHistoryRef = React.useRef([]);
  const [isLoading, setIsLoading] = useState(() => !readCache());
  // ── Undo last match ────────────────────────────────────────────────────────
  // Store the last logged match IDs in a ref (no re-render needed), plus
  // an undo toast visible for 30 seconds. Undo removes those matches by ID.
  const undoIdsRef = useRef([]);
  const undoTimerRef = useRef(null);
  const [undoToast, setUndoToast] = useState(null);
  const [showQuickLog, setShowQuickLog] = useState(false);
  const [quickLogPrefill, setQuickLogPrefill] = useState(null);

  // Handle QR check-in URL parameter — player scanned a QR code from an event
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const checkin = params.get("checkin");
    if (checkin) {
      const ids = checkin.split(",").filter(Boolean);
      if (ids.length > 0) {
        try { sessionStorage.setItem("ql_today_players", JSON.stringify(ids)); } catch {}
        // Clean the URL without reloading
        const clean = window.location.pathname;
        window.history.replaceState({}, "", clean);
      }
    }
  }, []);

  // Offline indicator — tracks network connectivity
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [hasOfflineChanges, setHasOfflineChanges] = useState(
    () => readPendingMatches().length > 0
  );
  const hasOfflineChangesRef = React.useRef(hasOfflineChanges);
  const [offlineBannerDismissed, setOfflineBannerDismissed] = useState(false);

  // Keep ref in sync with state so the goOnline closure always reads current value
  React.useEffect(() => {
    hasOfflineChangesRef.current = hasOfflineChanges;
  }, [hasOfflineChanges]);
  const [syncStatus, setSyncStatus] = useState(null); // null | "syncing" | "done" | "error"

  // Shows a brief banner when a new app version is about to reload in,
  // fired from main.jsx just before it activates the update. See notes there
  // — iOS PWAs update on foreground/reopen, not silently in the background.
  // The actual listener that reacts to this event lives further down,
  // once pendingSaveRef/saveInFlightRef exist — see the notes there for why.
  const [appUpdating, setAppUpdating] = useState(false);

  useEffect(() => {
    const goOnline = async () => {
      setIsOnline(true);
      setOfflineBannerDismissed(false);

      const hasPending = hasOfflineChangesRef.current ||
                         readPendingMatches().length > 0 ||
                         readPendingPlayers().length > 0 ||
                         readPendingTrash().length > 0;

      if (!hasPending) {
        // No queued offline edits to push — nothing to do here. The
        // real-time listeners set up by subscribeToState() automatically
        // resume and re-deliver anything that changed while offline as soon
        // as Firestore's SDK detects reconnection; a separate manual
        // loadState() fetch here was redundant AND actively harmful — the
        // browser's 'online' event can fire on minor network blips (far
        // more often than genuine "was offline, now reconnected"
        // transitions), and a blind full-state merge from that fetch could
        // overwrite an in-progress edit (like a Settings field being typed)
        // with a stale snapshot, race-style, the same bug class as the
        // subscribeToState fix in v2.2.86 — just via a different code path.
        return;
      }

      setSyncStatus("syncing");
      try {
        // Step 1: Merge queued offline matches into Firestore safely via deduplication
        // Safely push offline creations/edits up to the cloud
        await syncPendingMatches();
        await syncPendingPlayers();
        await syncPendingTrash();

        // No manual loadState()+merge needed here either — same reasoning
        // as above. The real-time listeners will naturally pick up our own
        // just-synced writes (and anything from other devices) as Firestore
        // delivers them, without a separate blind-merge race window.

        // 🚨 CRITICAL FIX: "Step 2" (saveState(currentState)) has been entirely removed here.
        // The app will NO LONGER unconditionally force-push its entire local cache to Firestore 
        // upon reconnecting. This prevents stale devices from wiping the live database.
        
        setHasOfflineChanges(false);
        setSyncStatus("done");
        setTimeout(() => setSyncStatus(null), 4000);
      } catch (e) {
        console.error("Sync error:", e);
        setSyncStatus("error");
        setTimeout(() => setSyncStatus(null), 5000);
      }
    };

    const goOffline = () => { setIsOnline(false); setSyncStatus(null); setOfflineBannerDismissed(false); };
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  // 1. Local User Settings (Isolated to browser)
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("user_settings");
    let parsed = saved ? JSON.parse(saved) : {
      langId: "en",
      isAdmin: false,
      modeId: "sky",
      accentId: "green",
      fontId: "heiti",
      zoomLevel: 1.0,
      myPlayerId: "", 
      pendingAutoLink: false,
      verifiedHash: "",
      pinAuthV1: true,
      preferences: {} // Stores appearance settings keyed by myPlayerId
    };
    if (!parsed.preferences) parsed.preferences = {};
    if (!parsed.pinAuthV1) {
      parsed.myPlayerId = "";
      parsed.verifiedHash = "";
      parsed.isAdmin = false;
      parsed.pendingAutoLink = false;
      parsed.pinAuthV1 = true;
      parsed.preferences = {};
      localStorage.setItem("user_settings", JSON.stringify(parsed));
    }
    // Migration v1: quickLogEnabled was accidentally stored as false for some players.
    // Remove it from all player prefs so it defaults to true for everyone.
    // Only runs once (guarded by migration flag).
    if (!parsed._migQLReset) {
      Object.keys(parsed.preferences || {}).forEach(pid => {
        if (parsed.preferences[pid]?.quickLogEnabled === false) {
          delete parsed.preferences[pid].quickLogEnabled;
        }
      });
      parsed._migQLReset = true;
      localStorage.setItem("user_settings", JSON.stringify(parsed));
    }
    return parsed;
  });

  const hashPin = (id, pin) => btoa(id + "-" + pin);

  // FETCH CLOUD DATA UPDATED FOR REAL-TIME SYNC
  useEffect(() => {
    let isFetching = false;
    const fetchCloudData = async (isInitialLoad = false) => {
      if (isFetching) return;
      isFetching = true;
      try {
        if (isInitialLoad) {
          const cached = readCache();
          if (cached) {
            const { activeView: _ignored, ...safeCache } = cached;
            setState(prev => ({ ...prev, ...safeCache }));
            setIsLoading(false);

            if (!navigator.onLine) {
              setIsLoading(false);
              isFetching = false;
              return;
            }
          } else if (!navigator.onLine) {
            setIsLoading(false);
            isFetching = false;
            return;
          }
        }

        const cloudData = await loadState();
        if (cloudData && cloudData.players !== undefined) {
          const { activeView: _ignored, ...safeCloudData } = cloudData;
          setState(prev => ({ ...prev, ...safeCloudData }));
        }
      } catch (error) {
        console.error("Firebase Error:", error);
      } finally {
        setIsLoading(false);
        isFetching = false;
      }
    };
    fetchCloudData(true);

    // Safety net: flush any leftover pending offline items on startup, in case
    // they got stuck from a previous session (e.g. the tab was closed before
    // the browser's 'online' event fired, or reconnected in a way that
    // doesn't trigger that event). Without this, pending items only ever get
    // a chance to sync when 'online' fires DURING the current session —
    // if it doesn't, they'd sit in local storage indefinitely even though
    // the device is actually online right now.
    if (navigator.onLine) {
      const hasPendingOnStartup = readPendingMatches().length > 0 || readPendingPlayers().length > 0 || readPendingTrash().length > 0;
      if (hasPendingOnStartup) {
        (async () => {
          try {
            await syncPendingMatches();
            await syncPendingPlayers();
            await syncPendingTrash();
          } catch (e) {
            console.warn("Startup pending-queue flush failed:", e.message);
          }
        })();
      }
    }

    // 🔥 THE FIX: Start listening to Firebase in real-time
    const unsub = subscribeToState((cloudData) => {
      const { activeView: _ignored, ...safeCloudData } = cloudData;
      setState(prev => ({ ...prev, ...safeCloudData }));
    });

    // Clean up the listener if the app closes
    return () => unsub();
  }, []);

  // isCurrentlyVerified is cached in a ref to prevent flash when state.players
  // is refreshed from Firestore (which creates a new array reference and would
  // otherwise cause the memo to briefly return false, flashing the PIN screen).
  const verifiedRef = React.useRef(false);
  const isCurrentlyVerified = useMemo(() => {
    if (!user.myPlayerId) { verifiedRef.current = false; return false; }
    const player = state.players?.find(p => p.id === user.myPlayerId);
    if (!player) {
      // Player not found yet (state still loading) — keep last known verified state
      return verifiedRef.current;
    }
    if (!player.pin) { verifiedRef.current = true; return true; }
    const verified = user.verifiedHash === hashPin(user.myPlayerId, player.pin);
    verifiedRef.current = verified;
    return verified;
  }, [user, state.players]);

  // Auto-elevate players who have been granted isAdminPlayer but are already verified.
  // Also de-elevate if the flag was revoked by admin (handles both directions).
  useEffect(() => {
    if (!user.myPlayerId || !isCurrentlyVerified) return;
    const p = state.players?.find(pl => pl.id === user.myPlayerId);
    if (!p) return;
    if (p.isAdminPlayer && !user.isAdmin) {
      // Grant admin — player has the flag and verified PIN
      setUserSettings(s => ({ ...s, isAdmin: true }));
    } else if (!p.isAdminPlayer && user.isAdmin && user.myPlayerId) {
      // Revoke admin — flag was removed but they're still marked admin locally
      setUserSettings(s => ({ ...s, isAdmin: false }));
    }
  }, [user.myPlayerId, user.isAdmin, isCurrentlyVerified, state.players]);

  // Track login when a player is auto-verified from cached credentials.
  // Without this, players who are remembered from their last session (isCurrentlyVerified=true
  // on mount) never trigger the Welcome or PIN screens — so their login goes unrecorded.
  const didTrackAutoLogin = useRef(false);
  useEffect(() => {
    if (!isCurrentlyVerified || !user.myPlayerId || didTrackAutoLogin.current || isLoading) return;
    didTrackAutoLogin.current = true;
    setShared(s => ({
      ...s,
      players: (s.players || []).map(p => {
        if (p.id !== user.myPlayerId) return p;
        const entry = { at: Date.now() };
        const history = [...(p.loginHistory || []), entry].slice(-ACTIVITY_LOG_CAP);
        return { ...p, loginHistory: history, lastLoginAt: Date.now() };
      })
    }));
  }, [isCurrentlyVerified, user.myPlayerId, isLoading]);

  // Rolling vault backup — saves the entire state to localStorage every 12 hours (if there are players).
  useEffect(() => {
    if (isLoading || !state.players || state.players.length === 0) return;
    
    const lastBackupTs = parseInt(localStorage.getItem("pr_vault_ts") || "0");
    const twelveHoursMs = 12 * 60 * 60 * 1000;
    
    if (Date.now() - lastBackupTs > twelveHoursMs) {
      try {
        localStorage.setItem("pr_rolling_vault", JSON.stringify(state));
        localStorage.setItem("pr_vault_ts", Date.now().toString());
      } catch (e) {
        console.warn("Vault write failed:", e);
      }
    }
  }, [state, isLoading]);

  // pendingSaveRef holds { base, next } — `base` is the state as it was
  // BEFORE the first not-yet-saved change, `next` is the latest state.
  // saveState() diffs base -> next to figure out exactly which
  // players/matches/trash/events changed, so it only ever writes the
  // documents that actually changed instead of the whole collection.
  // `base` is captured once and held across multiple setShared() calls that
  // land in the same render batch (React applies each updater in sequence,
  // so `next` here is always the freshest state) — this way even several
  // rapid edits before the save effect flushes are diffed correctly against
  // the last known-saved snapshot, not against each other.
  const pendingSaveRef = React.useRef(null);

  const setShared = useCallback((updater) => {
    setState(prev => {
      const next = typeof updater === "function" ? updater(prev) : { ...prev, ...updater };
      if (!isLoading) {
        if (!isOnline) {
          // Queue matches
          const prevIds = new Set((prev.matches || []).map(m => m.id));
          const alreadyQueued = new Set(readPendingMatches().map(m => m.id));
          const newMatches = (next.matches || []).filter(
            m => !prevIds.has(m.id) && !alreadyQueued.has(m.id)
          );
          newMatches.forEach(m => queueMatchOffline(m));

          // Queue players (catch additions & edits)
          const prevPlayerMap = new Map((prev.players || []).map(p => [p.id, p]));
          (next.players || []).forEach(p => {
            const oldP = prevPlayerMap.get(p.id);
            if (!oldP || JSON.stringify(oldP) !== JSON.stringify(p)) {
              queuePlayerOffline(p);
            }
          });

          // Queue trash
          const prevTrashMap = new Map((prev.trash || []).map(t => [t.id, t]));
          (next.trash || []).forEach(t => {
            if (!prevTrashMap.has(t.id)) {
              queueTrashOffline(t);
            }
          });

          setHasOfflineChanges(true);
        }
        if (!pendingSaveRef.current) {
          pendingSaveRef.current = { base: prev, next };
        } else {
          pendingSaveRef.current.next = next;
        }
      }
      return next;
    });
  }, [isLoading, isOnline]);

  // Save state outside setState updater — avoids async side-effects in render
  // saveInFlightRef tracks whether a saveState() call is currently in
  // progress (network write not yet resolved). This matters for app
  // updates: if a version-update reload fires while a save is still
  // in-flight (e.g. right after changing a Settings field), the abrupt
  // page teardown can abandon that network request before it ever reaches
  // Firestore — the edit looks like it "reverted" on the next load, when
  // really it just never made it to the server at all. See the
  // 'pwa-update-available' listener below, which waits for this to clear
  // before actually applying the update.
  const saveInFlightRef = React.useRef(false);
  const [saveBlockedError, setSaveBlockedError] = React.useState(null);
  React.useEffect(() => {
    if (pendingSaveRef.current && !isLoading) {
      const { base, next } = pendingSaveRef.current;
      pendingSaveRef.current = null;
      saveInFlightRef.current = true;
      saveState(next, base).then(result => {
        // permission-denied means Firestore's rules rejected the write
        // outright — it will NEVER succeed just by retrying, so this is
        // worth a persistent, visible warning rather than staying silent
        // like an ordinary offline/connectivity blip does.
        if (result && result.ok === false && result.code === "permission-denied") {
          setSaveBlockedError("A change couldn't be saved — Firestore rejected it (permission-denied). This usually means the security rules need updating. Your change is safe locally but hasn't reached the server.");
        } else if (result && result.ok) {
          setSaveBlockedError(null);
        }
      }).finally(() => { saveInFlightRef.current = false; });
    }
  }, [state, isLoading]);

  // Applies a pending app update, but only once any queued/in-flight save
  // has actually reached Firestore — otherwise the reload's abrupt page
  // teardown can abandon that network request mid-flight, so an edit (like
  // a just-changed Settings field) never actually reaches the server and
  // silently "reverts" on the next load, even though nothing about the
  // data-saving logic itself was wrong. Capped at 5s so a genuinely stuck
  // save (e.g. offline) can't block updates forever — worst case in that
  // rare scenario, the edit is still safe in the offline queue/local cache
  // and will sync normally once back online.
  React.useEffect(() => {
    const onUpdate = () => {
      setAppUpdating(true);
      const start = Date.now();
      const tryApply = () => {
        const stillPending = pendingSaveRef.current || saveInFlightRef.current;
        if (!stillPending || Date.now() - start > 5000) {
          window.__pickleRankApplyUpdate?.();
        } else {
          setTimeout(tryApply, 100);
        }
      };
      tryApply();
    };
    window.addEventListener('pwa-update-available', onUpdate);
    return () => window.removeEventListener('pwa-update-available', onUpdate);
  }, []);

  // Show a 30-second Undo toast after any match/session/KOTC/tournament log.
  // A new log replaces any toast already showing; Undo removes the logged
  // match IDs directly from state.matches so ratings recalculate via replay.
  const showUndo = useCallback((ids, label) => {
    if (!ids || !ids.length) return;
    undoIdsRef.current = ids;
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoToast({ label: label || t("undo_match") || "Match logged" });
    undoTimerRef.current = setTimeout(() => {
      undoIdsRef.current = [];
      undoTimerRef.current = null;
      setUndoToast(null);
    }, 30000);
  }, []);

  const handleUndo = useCallback(() => {
    const ids = undoIdsRef.current;
    if (!ids || !ids.length) return;
    const idSet = new Set(ids);
    setShared(s => ({ ...s, matches: (s.matches || []).filter(m => !idSet.has(m.id)) }));
    undoIdsRef.current = [];
    if (undoTimerRef.current) { clearTimeout(undoTimerRef.current); undoTimerRef.current = null; }
    setUndoToast(null);
  }, [setShared]);

  const dismissUndo = useCallback(() => {
    undoIdsRef.current = [];
    if (undoTimerRef.current) { clearTimeout(undoTimerRef.current); undoTimerRef.current = null; }
    setUndoToast(null);
  }, []);

  useEffect(() => () => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
  }, []);

  const setUserSettings = useCallback((updater) => {
    setUser(prev => {
      const next = typeof updater === "function" ? updater(prev) : { ...prev, ...updater };
      localStorage.setItem("user_settings", JSON.stringify(next));
      return next;
    });
  }, []);

  useEffect(() => {
    if (!user.myPlayerId) return;
    const pid = user.myPlayerId;
    // Clear this player's dot from local state AND Firebase when they log out
    // or the device switches to someone else.
    return () => {
      clearPresence(pid);
      setState(prev => ({ ...prev, presence: { ...(prev.presence || {}), [pid]: { ts: 0, sid: "", loginAt: 0 } } }));
    };
  }, [user.myPlayerId]);

  // Session UUID + a locally-captured login timestamp. The login timestamp
  // is what actually decides which device is "newer" — comparing it is
  // immune to which device's routine 60s keep-alive ping happens to reach
  // the Firestore server last (that race was the actual bug: it could make
  // the brand-new login see itself as the stale session and show it the
  // "log out" warning instead of the old device).
  const mySessionId = React.useRef(genId());
  const myLoginAtRef = React.useRef(null);
  useEffect(() => {
    if (user.myPlayerId && myLoginAtRef.current === null) myLoginAtRef.current = Date.now();
    if (!user.myPlayerId) myLoginAtRef.current = null;
  }, [user.myPlayerId]);

  const [dualDeviceWarning, setDualDeviceWarning] = React.useState(false);

  useEffect(() => {
    if (!user.myPlayerId || dualDeviceWarning) return;
    const pid = user.myPlayerId;
    // Battery optimization: only ping Firebase when the page is visible.
    // Skipping pings in background prevents unnecessary radio wake-ups on mobile.
    const ping = () => {
      if (document.visibilityState === "hidden") return;
      if (!navigator.onLine) return; // skip presence ping when offline — avoids silent Firestore error
      pingPresence(pid, mySessionId.current, myLoginAtRef.current);
      setState(prev => ({ ...prev, presence: { ...(prev.presence || {}), [pid]: { ts: Date.now(), sid: mySessionId.current, loginAt: myLoginAtRef.current } } }));
    };
    ping();
    const interval = setInterval(ping, 60000);
    return () => clearInterval(interval);
    // Stops pinging (and re-clobbering Firestore with stale data) once this
    // device has recognized itself as the older, supplanted session.
  }, [user.myPlayerId, dualDeviceWarning]);

  useEffect(() => {
    const pid = user.myPlayerId;
    if (!pid || !isCurrentlyVerified || dualDeviceWarning) return;
    const presenceVal = state.presence?.[pid];
    if (!presenceVal) return;
    const firestoreTs      = typeof presenceVal === "object" ? presenceVal.ts      : presenceVal;
    const firestoreSid     = typeof presenceVal === "object" ? presenceVal.sid     : null;
    const firestoreLoginAt = typeof presenceVal === "object" ? (presenceVal.loginAt || 0) : 0;
    if (!firestoreTs || firestoreTs < 100) return;
    const isRecent = (Date.now() - firestoreTs) < 90000;
    const isDifferentSession = firestoreSid && firestoreSid !== mySessionId.current;
    // Only the OLDER login should ever conclude "I've been supplanted" — a
    // device only shows the warning if the conflicting session's login is
    // strictly newer than its own. This makes the newly-logged-in device
    // immune to a stale, late-arriving ping from the device it just replaced.
    const isNewerLogin = firestoreLoginAt > (myLoginAtRef.current || 0);
    if (isRecent && isDifferentSession && isNewerLogin) setDualDeviceWarning(true);
  }, [state.presence, user.myPlayerId, isCurrentlyVerified, dualDeviceWarning]);

  // ── Compute Active Appearance Settings ─────────────────────────────────────
  // Priority: the linked player's own cloud record (`appearance`, stored on
  // their Firestore doc — follows them to any device) > this device's local
  // cache for that player (instant paint + offline fallback) > this device's
  // pre-login default > hardcoded fallback. Previously appearance only ever
  // lived in this device's localStorage, so switching which player was logged
  // in on the SAME device didn't change anything meaningful, and logging in
  // as the same player on a DIFFERENT device always started from scratch.
  const linkedPlayer = user.myPlayerId ? state.players?.find(p => p.id === user.myPlayerId) : null;
  const cloudPref = linkedPlayer?.appearance || {};
  const pref = (user.myPlayerId && user.preferences) ? user.preferences[user.myPlayerId] : {};
  const activeLangId = cloudPref.langId || pref?.langId || user.langId || "en";
  const activeModeId = cloudPref.modeId || pref?.modeId || user.modeId || "sky";
  const activeAccentId = cloudPref.accentId || pref?.accentId || user.accentId || "green";
  const activeFontId = cloudPref.fontId || pref?.fontId || user.fontId || "heiti";
  const activeZoomLevel = cloudPref.zoomLevel || pref?.zoomLevel || user.zoomLevel || 1.0;
  const quickLogEnabled = getQuickLogEnabled(user);

  // setLang is called in a useEffect below to avoid running on every render
  
  const activeMode = APP_MODES.find(m => m.id === activeModeId) || APP_MODES[0];
  const activeAccent = APP_ACCENTS.find(a => a.id === activeAccentId) || APP_ACCENTS[0];
  const activeFont = APP_FONTS.find(f => f.id === activeFontId) || APP_FONTS[0];
  
  // FIX: Memoize the theme object so we stop triggering massive application re-renders
  const theme = useMemo(() => ({
    ...activeMode, 
    accent: activeAccent.hex, 
    zoom: activeZoomLevel, 
    logoText: state.logoText, 
    logoData: state.logoData, 
    format: state.leaderboardFormat 
  }), [activeMode, activeAccent.hex, activeZoomLevel, state.logoText, state.logoData, state.leaderboardFormat]);

  // Apply language change in effect to avoid calling module-level setLang on every render cycle
  // (was previously called directly in render body — caused unnecessary re-renders and battery drain)
  useEffect(() => { setLang(activeLangId); }, [activeLangId]);

  useEffect(() => { 
    document.documentElement.style.background = theme.bg;
    document.body.style.background = theme.bg; 
    document.body.style.color = theme.text;
    document.body.style.fontFamily = activeFont.css;
    document.body.style.overscrollBehavior = "none"; // prevent pull-to-refresh browser reload in PWA
    const metaThemeColor = document.getElementById("theme-color-meta");
    if (metaThemeColor) metaThemeColor.setAttribute("content", theme.bg);
  }, [theme.bg, theme.text, activeFont.css]);

  const { players = [], matches = [] } = state;
  const { derivedPlayers, derivedMatches } = useMemo(() => replayAllMatches(players, matches), [players, matches]);
  const stats = useMemo(() => computeStats(derivedPlayers, derivedMatches),[derivedPlayers, derivedMatches]);
  // Flag for large datasets when match count exceeds the measured pipeline threshold
  const isLargeDataset = matches.length > LARGE_DATASET_THRESHOLD;

  // ── Per-user overrides injected into shared state ────────────────────────
  // Stars are keyed by the logged-in player's ID so each person on the same
  // device gets their own private star list.
  const starKey = getStarKey(user);
  const appState = useMemo(() => ({
    ...state,
    favoredPlayerIds: (user.starredPlayers || {})[starKey] || []
  }), [state, user.starredPlayers, starKey]);
  
  const leaderboard = useMemo(() => sortLeaderboard(stats, state.leaderboardFormat, {
    confidenceFilterEnabled: state.rankingsConfidenceFilterEnabled === true
  }), [stats, state.leaderboardFormat, state.rankingsConfidenceFilterEnabled]);

  const profilePlayer = profileId ? stats.find(p=>p.id===profileId) : null;
  // The header's identity badge always shows the logged-in player, not
  // whichever profile is currently being viewed — see Header below.
  const myOwnPlayer = user.myPlayerId ? stats.find(p=>p.id===user.myPlayerId) : null;

  // ── Feature A: Re-register SW event notifications on every app open ──────
  React.useEffect(() => {
    if (!('serviceWorker' in navigator) || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;
    navigator.serviceWorker.ready.then(reg => {
      const events = state.events || [];
      const now = Date.now();
      events.forEach(ev => {
        if (!ev.date) return;
        const notifyAt = new Date(ev.date).getTime() - 60 * 60 * 1000;
        if (notifyAt <= now) return;
        reg.active?.postMessage({
          type: 'SCHEDULE_NOTIFICATION',
          title: `🥒 Pickleball in 1 hour: ${ev.title}`,
          body: `📍 ${ev.venue || 'TBD'} · Tap to open PickleRanks`,
          tag: `pr-event-${ev.id}`,
          timestamp: notifyAt,
        });
      });
    }).catch(() => {});
  }, [state.events]);

  // ── Feature B: In-app event banner (within-1-hour alert) ─────────────────
  const [eventBanner, setEventBanner] = React.useState(null);
  const [eventBannerDismissed, setEventBannerDismissedRaw] = React.useState(() => {
    try { return JSON.parse(localStorage.getItem("pr_event_banner_dismissed")) || {}; } catch { return {}; }
  });
  const setEventBannerDismissed = (updater) => {
    setEventBannerDismissedRaw(prev => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      try { localStorage.setItem("pr_event_banner_dismissed", JSON.stringify(next)); } catch {}
      return next;
    });
  };

  React.useEffect(() => {
    const check = () => {
      const events = state.events || [];
      const now = Date.now();
      const soonEv = events.find(ev => {
        if (!ev.date) return false;
        const ms = new Date(ev.date).getTime() - now;
        return ms > 0 && ms <= 60 * 60 * 1000 && !eventBannerDismissed[ev.id];
      });
      if (soonEv) {
        const mins = Math.ceil((new Date(soonEv.date).getTime() - now) / 60000);
        setEventBanner({ id: soonEv.id, title: soonEv.title, venue: soonEv.venue, minutesUntil: mins });
      } else {
        setEventBanner(null);
      }
    };
    check();
    const interval = setInterval(check, 60000);
    return () => clearInterval(interval);
  }, [state.events, eventBannerDismissed]);

  // ── Feature C: RSVP nudge ─────────────────────────────────────────────────
  const [rsvpNudge, setRsvpNudge] = React.useState(null);
  // Dismissal is stored ON the event itself (ev.nudgeDismissedBy — an array
  // of player ids), synced through Firestore just like RSVP responses.
  // Previously this lived in localStorage, which is per-device: dismissing
  // the nudge on your phone had no effect on your iPad, since each device
  // keeps its own separate copy — dismissing on one device while it kept
  // reappearing on another was working exactly as localStorage is designed
  // to, just not how anyone would expect "dismiss" to behave. Tying it to
  // the player (synced data) instead of the device (local storage) fixes
  // that: dismiss once, it's dismissed everywhere you're logged in as you.
  function dismissRsvpNudge(eventId) {
    const pid = user?.myPlayerId;
    if (!pid) return;
    setShared(s => ({
      ...s,
      events: (s.events || []).map(e =>
        e.id === eventId
          ? { ...e, nudgeDismissedBy: [...new Set([...(e.nudgeDismissedBy || []), pid])] }
          : e
      )
    }));
  }

  React.useEffect(() => {
    const pid = user?.myPlayerId;
    if (!pid) return;
    const events = state.events || [];
    const now = Date.now();
    const unresponded = events.find(ev => {
      if (!ev.date || new Date(ev.date).getTime() < now) return false;
      const isInvited = (ev.invitees || []).some(id => String(id) === String(pid));
      const hasRsvp = ev.rsvps?.[pid];
      const dismissed = (ev.nudgeDismissedBy || []).some(id => String(id) === String(pid));
      return isInvited && !hasRsvp && !dismissed;
    });
    setRsvpNudge(unresponded ? { id: unresponded.id, title: unresponded.title, date: unresponded.date } : null);
  }, [state.events, user?.myPlayerId]);

  // Records which tab/page each logged-in player visits, so Admin can review
  // activity in Settings → Login Activity. Only tracked for players linked
  // to this device — guests and an admin who hasn't linked to a player have
  // no player record to attach it to. Callers only invoke this when the
  // view actually changes, so repeat taps on the same tab don't spam it.
  const trackPageView = (view) => {
    if (!user.myPlayerId) return;
    setShared(s => ({
      ...s,
      players: (s.players || []).map(p => {
        if (p.id !== user.myPlayerId) return p;
        const entry = { view, at: Date.now() };
        const views = [...(p.pageViews || []), entry].slice(-ACTIVITY_LOG_CAP);
        return { ...p, pageViews: views };
      })
    }));
  };

  const nav = (view, extra={}) => {
    const mains = document.querySelectorAll("main");
    const m = mains[mains.length - 1];
    if (m) m.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: "instant" });

    // nav(-1) means "go back" — pop the history stack instead of navigating
    // to a specific hardcoded view. Falls back to the dashboard if there's
    // nowhere to go back to (e.g. the very first screen after loading).
    if (view === -1) {
      const prevEntry = navHistoryRef.current.pop();
      if (prevEntry) {
        setActiveView(prevEntry.view);
        setProfileId(prevEntry.profileId ?? null);
        setHistoryPlayerId(prevEntry.historyPlayerId ?? null);
        setHistoryDateStr(prevEntry.historyDateStr ?? null);
        if (prevEntry.view !== activeView) trackPageView(prevEntry.view);
      } else {
        setActiveView("dashboard");
        setProfileId(null);
        setHistoryPlayerId(null);
        setHistoryDateStr(null);
        if (activeView !== "dashboard") trackPageView("dashboard");
      }
      return;
    }

    // Only push onto history when actually changing views — re-navigating
    // to the same view (e.g. re-selecting a profile) shouldn't pile up
    // duplicate back-stack entries.
    if (view !== activeView) {
      navHistoryRef.current.push({ view: activeView, profileId, historyPlayerId, historyDateStr });
      // Cap the stack so a long session of clicking around doesn't grow
      // this unboundedly.
      if (navHistoryRef.current.length > 30) navHistoryRef.current.shift();
      trackPageView(view);
    }

    setActiveView(view);
    // extra may contain profileId or historyPlayerId
    if (extra.profileId !== undefined) setProfileId(extra.profileId);
    if (extra.historyPlayerId !== undefined) setHistoryPlayerId(extra.historyPlayerId);
    if (extra.historyDateStr !== undefined) setHistoryDateStr(extra.historyDateStr);
    // Pass any other extras into shared state (e.g. compareIds)
    const { profileId: _p, historyPlayerId: _h, historyDateStr: _d, ...sharedExtra } = extra;
    if (Object.keys(sharedExtra).length > 0) setShared(s => ({ ...s, ...sharedExtra }));
  };

  // Linked players land on their own Profile tab (not the group Dashboard)
  // when they open the app — Settings is no longer a bottom-nav destination,
  // so Profile is now effectively "home" for anyone with a linked player.
  // A pure Admin with no linked player has no profile to show, so they still
  // land on Dashboard.
  //
  // Fires once per distinct player login (tracked by ID, not a plain
  // once-ever flag) so it never fights a manual navigation made right after
  // opening, but still re-fires correctly if someone logs out and a
  // different person logs in on the same device within the same tab
  // session — a plain "already fired" ref would silently stop defaulting
  // for every login after the first one until the page is fully reloaded.
  const lastDefaultedPlayerIdRef = useRef(null);
  useEffect(() => {
    if (!user.myPlayerId) { lastDefaultedPlayerIdRef.current = null; return; }
    const mainAppVisible = user.isAdmin || isCurrentlyVerified;
    if (!mainAppVisible) return;
    if (lastDefaultedPlayerIdRef.current === user.myPlayerId) return;
    lastDefaultedPlayerIdRef.current = user.myPlayerId;
    setActiveView("profile");
    setProfileId(user.myPlayerId);
  }, [user.myPlayerId, user.isAdmin, isCurrentlyVerified]);

  // Scroll to top after every view change
  useEffect(() => {
    const mains = document.querySelectorAll("main");
    const m = mains[mains.length - 1];
    if (m) m.scrollTop = 0;
  }, [activeView]);

  if (isLoading) {
    const hasCache = !!readCache();
    const offline = !navigator.onLine;
    return (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", height: "100dvh", background: "#121212", color: "#50c878", fontSize: "clamp(16px, 5vw, 20px)", fontWeight: "bold", gap: 16, padding: 16, boxSizing: "border-box" }}>
        <div>PickleRanks 🥒</div>
        {offline && !hasCache ? (
          <div style={{ fontSize: "clamp(12px, 3.5vw, 14px)", color: "#e05050", fontWeight: 700, textAlign: "center", maxWidth: "90vw" }}>
            📶 You're offline and no local data is available yet.<br/>
            <span style={{ fontSize: "clamp(11px, 3vw, 12px)", color: "#888", fontWeight: 400, display: "block", marginTop: 8 }}>
              Please connect to the internet to load your data for the first time. After that, the app will work offline.
            </span>
          </div>
        ) : (
          <div style={{ fontSize: "clamp(11px, 3vw, 13px)", color: "#888", fontWeight: 400 }}>
            {offline ? "📶 Offline — loading from local cache..." : "Loading..."}
          </div>
        )}
      </div>
    );
  }

  return (
    <ThemeCtx.Provider value={theme}>
      <div style={makeS(theme).app}>
        
        {/* 1. WELCOME MODAL */}
        {(!user.isAdmin && !user.myPlayerId && !user.pendingAutoLink) && (
          <WelcomeModal 
             players={stats} 
             onSelect={(id, pin) => {
               setUserSettings({myPlayerId: id, verifiedHash: hashPin(id, pin)});
               // Append full login history entry (keep last 50 per player)
               setShared(s => ({
                 ...s,
                 players: (s.players || []).map(p => {
                   if (p.id !== id) return p;
                   const entry = { at: Date.now() };
                   const history = [...(p.loginHistory || []), entry].slice(-ACTIVITY_LOG_CAP);
                   const updated = { ...p, loginHistory: history, lastLoginAt: Date.now() };
                   // First-ever login for this player: seed their cloud appearance
                   // from whatever was picked on this Welcome screen (language,
                   // theme, etc.) so that choice actually sticks instead of
                   // silently reverting once they're linked. A RETURNING player
                   // already has their own `appearance` here, which correctly
                   // takes priority from now on — that's the whole point.
                   if (!p.appearance) {
                     updated.appearance = {
                       langId: user.langId || "en",
                       modeId: user.modeId || "sky",
                       accentId: user.accentId || "green",
                       fontId: user.fontId || "heiti",
                       zoomLevel: user.zoomLevel || 1.0
                     };
                   }
                   return updated;
                 })
               }));
             }}
             onCreate={() => setUserSettings({pendingAutoLink: true})}
             onAdminLogin={() => setUserSettings({isAdmin: true, pendingAutoLink: false, myPlayerId: "", verifiedHash: ""})}
             theme={theme}
             user={user}
             setUser={setUserSettings}
          />
        )}
        
        {/* 2. PIN VERIFICATION */}
        {(!user.isAdmin && user.myPlayerId && !isCurrentlyVerified) && (
           <PinVerification 
             player={stats.find(p => p.id === user.myPlayerId)} 
             onVerify={(pin) => {
               // If this player has been granted admin role, elevate them
               const verifyingPlayer = state.players?.find(p => p.id === user.myPlayerId);
               if (verifyingPlayer?.isAdminPlayer) {
                 setUserSettings({ verifiedHash: hashPin(user.myPlayerId, pin), isAdmin: true, myPlayerId: user.myPlayerId });
               } else {
                 setUserSettings({ verifiedHash: hashPin(user.myPlayerId, pin) });
               }
               // Append full login history entry (keep last 50 per player)
               setShared(s => ({
                 ...s,
                 players: (s.players || []).map(p => {
                   if (p.id !== user.myPlayerId) return p;
                   const entry = { at: Date.now() };
                   const history = [...(p.loginHistory || []), entry].slice(-ACTIVITY_LOG_CAP);
                   return { ...p, loginHistory: history, lastLoginAt: Date.now() };
                 })
               }));
             }}
             onCancel={() => setUserSettings({ myPlayerId: "", verifiedHash: "" })}
             onAdminLogin={(pin) => {
               if (pin === state.adminPass) {
                 setUserSettings({ isAdmin: true, myPlayerId: "", verifiedHash: "", pendingAutoLink: false });
                 return true;
               }
               return false;
             }}
             theme={theme} 
           />
        )}

        {/* 3. FORCED SETUP MODE */}
        {(!user.isAdmin && user.pendingAutoLink && !user.myPlayerId) && (
          <div style={{display: "flex", flexDirection: "column", height: "100dvh", background: theme.bg}}>
            <div style={{padding: `${16*(theme.zoom||1)}px`, background: theme.nav, display: "flex", alignItems: "center", borderBottom: `1px solid ${theme.border}`}}>
              <button onClick={() => setUserSettings({pendingAutoLink: false})} style={{background: "transparent", border: "none", color: theme.sub, fontSize: 16, cursor: "pointer"}}>← {t("cancel")}</button>
              <div style={{flex: 1, textAlign: "center", color: theme.text, fontWeight: "bold", fontSize: 18}}>{t("create_profile")}</div>
              <div style={{width: 60}}></div>
            </div>
            <main style={{flex: 1, overflowY: "auto", overflowX: "hidden"}}>
              <Players players={stats} state={appState} set={setShared} nav={nav} theme={theme} isAdmin={user.isAdmin} user={user} setUser={setUserSettings}/>
            </main>
          </div>
        )}

        {/* 4. MAIN FULL APP */}
        {(user.isAdmin || (user.myPlayerId && isCurrentlyVerified)) && (
          <>
            <Header activeView={activeView} nav={nav} profilePlayer={profilePlayer} myPlayer={myOwnPlayer} theme={theme} isAdmin={user.isAdmin}
              isOwnProfileView={activeView === "profile" && !!user.myPlayerId && profileId === user.myPlayerId}
              quickLogEnabled={quickLogEnabled} onToggleQuickLog={() => toggleQuickLogEnabled(user, setUserSettings)}
              historyFilterOpen={historyFilterOpen} historyFilterCount={historyFilterCount}
              onToggleHistoryFilter={() => setHistoryFilterOpen(v => !v)}/>
            <main style={makeS(theme).main}>
              {activeView==="dashboard" && <Dashboard players={leaderboard} rawStats={stats} state={appState} matches={derivedMatches} nav={nav} theme={theme} set={setShared} format={state.leaderboardFormat} user={user} setUser={setUserSettings} isLargeDataset={isLargeDataset}/>}
              {activeView==="log"       && <LogMatch state={appState} players={stats} derivedPlayers={derivedPlayers} derivedMatches={derivedMatches} set={setShared} nav={nav} theme={theme} user={user} showUndo={showUndo} />}
              {activeView==="session"   && <SessionMode players={stats} derivedPlayers={derivedPlayers} derivedMatches={derivedMatches} state={appState} set={setShared} nav={nav} theme={theme} isAdmin={user.isAdmin} user={user} showUndo={showUndo} />}
              {activeView==="rotation"  && <RotationMode players={stats} derivedPlayers={derivedPlayers} derivedMatches={derivedMatches} state={appState} set={setShared} nav={nav} theme={theme} isAdmin={user.isAdmin} user={user} showUndo={showUndo} />}
              {activeView==="kotc"      && <KingOfCourt players={stats} state={appState} set={setShared} nav={nav} theme={theme} isAdmin={user.isAdmin} user={user} showUndo={showUndo} />}
              {activeView==="tourney"   && <TournamentMode players={stats} state={appState} set={setShared} nav={nav} theme={theme} isAdmin={user.isAdmin} user={user} showUndo={showUndo} />}
              {activeView==="compare"   && <Compare players={stats} matches={derivedMatches} compareIds={state.compareIds || []} set={setShared} nav={nav} theme={theme} state={appState} user={user}/>}
              {activeView==="history"   && <History matches={derivedMatches} players={stats} nav={nav} set={setShared} theme={theme} isAdmin={user.isAdmin} initialPlayerId={historyPlayerId} initialDateStr={historyDateStr} state={appState} user={user} lang={activeLangId}
                filterOpen={historyFilterOpen} onCloseFilter={() => setHistoryFilterOpen(false)} onFilterCountChange={setHistoryFilterCount}
                onSaveNote={(matchId, playerId, note) => {
                  setShared(s => ({
                    ...s,
                    matches: (s.matches||[]).map(m => m.id !== matchId ? m : {
                      ...m,
                      playerNotes: { ...(m.playerNotes||{}), [playerId]: note }
                    })
                  }));
                }}
                onReplay={(m) => {
                  const t1 = m.teams?.[0] || [];
                  const t2 = m.teams?.[1] || [];
                  setQuickLogPrefill({
                    mode: "custom",
                    type: m.type || "doubles",
                    t1ids: t1,
                    t2ids: t2,
                  });
                  setShowQuickLog(true);
                }}
              />}
              {activeView==="profile"   && profilePlayer && <Profile player={profilePlayer} matches={derivedMatches} players={stats} nav={nav} set={setShared} theme={theme} isAdmin={user.isAdmin} user={user} setUser={setUserSettings} state={appState}/>}
              {activeView==="stats"     && <StatsView players={stats} matches={derivedMatches} nav={nav} theme={theme} user={user} format={state.leaderboardFormat}/>}
              {activeView==="settings"  && <Settings state={appState} user={user} setShared={setShared} setUser={setUserSettings} nav={nav} theme={theme} matchCount={matches.length} isLargeDataset={isLargeDataset}/>}
              {activeView==="trash"     && <Trash state={appState} set={setShared} theme={theme} isAdmin={user.isAdmin} />}
              {activeView==="legends"   && <Legends theme={theme} />}
              {activeView==="changelog" && <Changelog theme={theme} />}
              {activeView==="events"    && <Events state={appState} set={setShared} theme={theme} isAdmin={user.isAdmin} user={user} nav={nav}
                onStartSession={(inviteeIds) => {
                  // Navigate to Session tab with invitees pre-saved as today's players in QuickLog
                  try { sessionStorage.setItem("ql_today_players", JSON.stringify(inviteeIds)); } catch {}
                  setQuickLogPrefill({ mode: "session" });
                  setShowQuickLog(true);
                }}
              />}
            </main>
            <BottomNav active={activeView} nav={nav} theme={theme} myPlayerId={user.myPlayerId} profileId={profileId}/>

            {/* ── Quick Log floating button — draggable ── */}
            {quickLogEnabled && (user.isAdmin || isCurrentlyVerified || (user.myPlayerId && !user.pendingAutoLink)) && !showQuickLog && (
              <DraggableFloater theme={theme} onOpen={() => setShowQuickLog(true)} />
            )}

            {/* ── Quick Log modal ── */}
            {showQuickLog && (
              <QuickLog
                players={stats}
                state={appState}
                set={setShared}
                theme={theme}
                showUndo={showUndo}
                prefill={quickLogPrefill}
                user={user}
                onClose={() => { setShowQuickLog(false); setQuickLogPrefill(null); }}
              />
            )}

            {/* ── Undo toast — fixed at bottom above Quick Log modal (zIndex 3000) ── */}
            {undoToast && (
              <div style={{
                position:"fixed",
                left:12, right:12,
                bottom:"calc(16px + env(safe-area-inset-bottom, 0px))",
                maxWidth:456, margin:"0 auto",
                zIndex:3100,
                background:theme.card,
                border:`1.5px solid ${theme.accent}`,
                borderRadius:12*(theme.zoom||1),
                padding:`${10*(theme.zoom||1)}px ${12*(theme.zoom||1)}px`,
                boxShadow:"0 6px 24px rgba(0,0,0,0.45)",
                display:"flex", alignItems:"center", justifyContent:"space-between", gap:10*(theme.zoom||1)
              }}>
                <span style={{
                  fontSize:13*(theme.zoom||1), fontWeight:700, color:theme.text,
                  flex:1, minWidth:0, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap"
                }}>
                  ✅ {undoToast.label}
                </span>
                <button
                  onClick={handleUndo}
                  style={{
                    background:theme.accent, border:"none", borderRadius:8*(theme.zoom||1),
                    color: theme.invert ? "#fff" : "#0d1a10",
                    fontSize:12*(theme.zoom||1), fontWeight:800,
                    padding:`${6*(theme.zoom||1)}px ${12*(theme.zoom||1)}px`,
                    cursor:"pointer", flexShrink:0
                  }}
                >
                  ↩ {t("undo")||"Undo"}
                </button>
                <button
                  onClick={dismissUndo}
                  aria-label="Dismiss"
                  style={{
                    background:"transparent", border:"none", color:theme.sub,
                    fontSize:14*(theme.zoom||1), padding:`0 ${2*(theme.zoom||1)}px`,
                    cursor:"pointer", flexShrink:0
                  }}
                >
                  ✕
                </button>
              </div>
            )}

            {/* ── App update overlay — full-screen and blocking, shown right before the
                 auto-reload for a new version. A thin top banner previously left the rest
                 of the page (including the bottom nav) visible and looking tappable during
                 this window, even though it was about to be torn down for the reload —
                 which is why buttons appeared "frozen" until a manual force-quit/reopen.
                 Covering the whole screen removes anything that could look interactive. ── */}
            {appUpdating && (
              <div style={{
                position:"fixed", inset:0, zIndex:9000,
                background: theme.bg, color: theme.text,
                display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
                gap:16
              }}>
                <div style={{
                  width:40, height:40, borderRadius:"50%",
                  border:`3px solid ${theme.border}`, borderTopColor:theme.accent,
                  animation:"pr-spin 0.8s linear infinite"
                }}/>
                <div style={{fontSize:14, fontWeight:700}}>
                  🔄 {t("app_updating")||"Updating to the latest version..."}
                </div>
                <style>{`@keyframes pr-spin { to { transform: rotate(360deg); } }`}</style>
              </div>
            )}

            {/* ── Save blocked by Firestore rules — persistent until resolved or dismissed ── */}
            {saveBlockedError && (
              <div style={{
                position:"fixed", top:0, left:0, right:0, zIndex:2100,
                background:"#e0a050", color:"#fff",
                padding:"8px 16px", fontSize:12, fontWeight:600,
                paddingTop:"calc(8px + env(safe-area-inset-top))",
                display:"flex", alignItems:"center", justifyContent:"space-between", gap:8
              }}>
                <span>⚠️ {saveBlockedError}{!user.isAdmin ? " Please let your Admin know." : ""}</span>
                <button onClick={() => setSaveBlockedError(null)} style={{background:"transparent", border:"none", color:"#fff", fontSize:16, cursor:"pointer", flexShrink:0}}>✕</button>
              </div>
            )}

            {/* ── Offline banner ── */}
            {!isOnline && !offlineBannerDismissed && (
              <div style={{
                position:"fixed", top:0, left:0, right:0, zIndex:2000,
                background:"#e05050", color:"#fff",
                padding:"6px 12px",
                paddingTop:"calc(6px + env(safe-area-inset-top))",
                fontSize:12, fontWeight:700,
                display:"flex", alignItems:"center", justifyContent:"space-between", gap:6
              }}>
                <span style={{display:"flex", alignItems:"center", gap:6, flex:1, minWidth:0}}>
                  <span style={{flexShrink:0}}>📶</span>
                  <span style={{overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap"}}>
                    {hasOfflineChanges
                      ? (t("offline_changes")||"Offline — changes saved locally, will sync on reconnect")
                      : (t("offline_banner")||"Offline — app works, data syncs when reconnected")}
                  </span>
                </span>
                <button
                  onClick={() => setOfflineBannerDismissed(true)}
                  style={{background:"rgba(255,255,255,0.25)", border:"none", borderRadius:4,
                    color:"#fff", cursor:"pointer", fontSize:13, fontWeight:700,
                    padding:"1px 8px", flexShrink:0, lineHeight:1.4}}
                >
                  ✕
                </button>
              </div>
            )}

            {/* ── Dual-device warning ── */}
            {dualDeviceWarning && (
              <div style={{
                position:"fixed", top:0, left:0, right:0, zIndex:3000,
                background:"#e05050", color:"#fff",
                padding:"12px 16px", paddingTop:"calc(12px + env(safe-area-inset-top))",
                boxShadow:"0 2px 12px rgba(0,0,0,0.4)"
              }}>
                <div style={{fontWeight:800, fontSize:14, marginBottom:6}}>
                  ⚠️ {t("dual_device_title")||"Logged in on another device"}
                </div>
                <div style={{fontSize:12, marginBottom:10, opacity:0.9}}>
                  {t("dual_device_desc")||"Your account is active on another device. Only one session allowed at a time."}
                </div>
                <button onClick={() => {
                  clearPresence(user.myPlayerId);
                  clearLocalCache();
                  setUserSettings(u => ({
                    ...u, myPlayerId:"", verifiedHash:"", isAdmin:false,
                    langId: undefined, modeId: undefined, accentId: undefined, fontId: undefined, zoomLevel: undefined
                  }));
                  setDualDeviceWarning(false);
                  nav("dashboard");
                }} style={{
                  background:"rgba(255,255,255,0.2)", border:"1px solid rgba(255,255,255,0.5)",
                  color:"#fff", borderRadius:8, padding:"6px 16px",
                  fontWeight:700, fontSize:12, cursor:"pointer"
                }}>
                  {t("dual_device_logout")||"Log out this device"}
                </button>
              </div>
            )}

            {/* ── Sync status banners (online only) ── */}
            {isOnline && syncStatus === "syncing" && (
              <div style={{
                position:"fixed", top:0, left:0, right:0, zIndex:2000,
                background:"#f0a830", color:"#fff",
                padding:"8px 16px", textAlign:"center",
                paddingTop:"calc(8px + env(safe-area-inset-top))",
                fontSize:`${12*(theme.zoom||1)}px`, fontWeight:700
              }}>
                ⏳ {t("syncing_matches")||"Syncing your offline matches to the server..."}
              </div>
            )}
            {isOnline && syncStatus === "done" && (
              <div style={{
                position:"fixed", top:0, left:0, right:0, zIndex:2000,
                background:"#50c878", color:"#fff",
                padding:"8px 16px", textAlign:"center",
                paddingTop:"calc(8px + env(safe-area-inset-top))",
                fontSize:12, fontWeight:700
              }}>
                ✅ {t("sync_done")||"All matches synced successfully!"}
              </div>
            )}
            {isOnline && syncStatus === "error" && (
              <div style={{
                position:"fixed", top:0, left:0, right:0, zIndex:2000,
                background:"#e05050", color:"#fff",
                padding:"8px 16px", textAlign:"center",
                paddingTop:"calc(8px + env(safe-area-inset-top))",
                fontSize:12, fontWeight:700
              }}>
                ❌ {t("sync_error")||"Sync failed — your matches are still saved locally. Will retry when reconnected."}
              </div>
            )}

            {/* ── Feature B: In-app event banner — fires when event is ≤60 min away ── */}
            {eventBanner && !syncStatus && isOnline && (
              <div style={{
                position:"fixed", top:0, left:0, right:0, zIndex:1999,
                background:"#f0a830", color:"#fff",
                padding:"8px 12px",
                paddingTop:"calc(8px + env(safe-area-inset-top))",
                display:"flex", alignItems:"center", justifyContent:"space-between", gap:8,
                boxShadow:"0 2px 8px rgba(0,0,0,0.25)"
              }}>
                <span style={{fontSize:14}}>🏓</span>
                <span style={{flex:1, fontSize:12*(theme.zoom||1), fontWeight:700, minWidth:0,
                  overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap"}}>
                  {eventBanner.title} — {eventBanner.minutesUntil} min away
                  {eventBanner.venue ? ` · ${eventBanner.venue}` : ""}
                </span>
                <button
                  onClick={() => { setEventBannerDismissed(d => ({...d, [eventBanner.id]: true})); setEventBanner(null); }}
                  style={{background:"rgba(255,255,255,0.25)", border:"none", borderRadius:4,
                    color:"#fff", cursor:"pointer", fontSize:13, fontWeight:700,
                    padding:"1px 8px", flexShrink:0, lineHeight:1.4}}>
                  ✕
                </button>
              </div>
            )}

            {/* ── Feature C: RSVP nudge — remind logged-in user to respond to upcoming event ── */}
            {rsvpNudge && !eventBanner && (
              <div style={{
                position:"fixed", top:0, left:0, right:0, zIndex:1998,
                background:theme.card, borderBottom:`2px solid ${theme.accent}`,
                padding:"8px 12px",
                paddingTop:"calc(8px + env(safe-area-inset-top))",
                display:"flex", alignItems:"center", justifyContent:"space-between", gap:8,
                boxShadow:"0 2px 8px rgba(0,0,0,0.15)"
              }}>
                <span style={{fontSize:14}}>📅</span>
                <span style={{flex:1, fontSize:11*(theme.zoom||1), color:theme.text, minWidth:0,
                  overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap"}}>
                  <span style={{fontWeight:700, color:theme.accent}}>{rsvpNudge.title}</span>
                  {" — "}{t("going")||"Going"}?
                </span>
                <button onClick={() => { dismissRsvpNudge(rsvpNudge.id); nav("events"); }}
                  style={{background:theme.accent, border:"none", borderRadius:6,
                    color: theme.invert ? "#fff" : "#0d1a10",
                    cursor:"pointer", fontSize:11*(theme.zoom||1), fontWeight:700,
                    padding:`${4*(theme.zoom||1)}px ${8*(theme.zoom||1)}px`, flexShrink:0}}>
                  RSVP →
                </button>
                <button onClick={() => dismissRsvpNudge(rsvpNudge.id)}
                  style={{background:"transparent", border:"none", color:theme.sub,
                    cursor:"pointer", fontSize:13, padding:"0 2px", flexShrink:0}}>
                  ✕
                </button>
              </div>
            )}

          </>
        )}
      </div>
    </ThemeCtx.Provider>
  );
}