import { useState, useEffect } from 'react';
import { readPendingMatches, readPendingPlayers, readPendingTrash, readCache } from '../engine.js';
import { APP_VERSION, APP_UPDATED } from '../releases.js';
import { getDebugLog, clearDebugLog } from '../debugLog.js';

function useServiceWorkerStatus() {
  const [status, setStatus] = useState({ checked: false });
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!('serviceWorker' in navigator)) {
          if (!cancelled) setStatus({ checked: true, supported: false });
          return;
        }
        const reg = await navigator.serviceWorker.getRegistration();
        if (cancelled) return;
        setStatus({
          checked: true, supported: true,
          registered: !!reg,
          controllerActive: !!navigator.serviceWorker.controller,
          waiting: !!reg?.waiting,
          installing: !!reg?.installing,
        });
      } catch {
        if (!cancelled) setStatus({ checked: true, supported: true, error: true });
      }
    })();
    return () => { cancelled = true; };
  }, []);
  return status;
}

function buildReportText({ user, isOnline, pending, sw, cacheInfo, log }) {
  const lines = [];
  lines.push(`PickleRanks Diagnostics Report`);
  lines.push(`Generated: ${new Date().toLocaleString()}`);
  lines.push(``);
  lines.push(`App Version: ${APP_VERSION} (${APP_UPDATED})`);
  lines.push(`Online: ${isOnline ? "Yes" : "No"}`);
  lines.push(`Player: ${user?.myPlayerId ? "linked" : "not linked"} · Admin: ${user?.isAdmin ? "yes" : "no"}`);
  lines.push(``);
  lines.push(`Device: ${navigator.userAgent}`);
  lines.push(`Standalone (installed PWA): ${window.matchMedia?.('(display-mode: standalone)').matches ? "yes" : "no"}`);
  lines.push(`Screen: ${window.screen?.width}x${window.screen?.height} · Language: ${navigator.language}`);
  lines.push(``);
  lines.push(`Sync Status:`);
  lines.push(`  Pending matches: ${pending.matches}`);
  lines.push(`  Pending players: ${pending.players}`);
  lines.push(`  Pending trash: ${pending.trash}`);
  lines.push(`  Local cache present: ${cacheInfo.present ? `yes (${cacheInfo.playerCount} players, ${cacheInfo.matchCount} matches)` : "no"}`);
  lines.push(``);
  lines.push(`Service Worker:`);
  if (!sw.checked) lines.push(`  (checking...)`);
  else if (!sw.supported) lines.push(`  Not supported in this browser`);
  else {
    lines.push(`  Registered: ${sw.registered ? "yes" : "no"}`);
    lines.push(`  Controller active: ${sw.controllerActive ? "yes" : "no"}`);
    lines.push(`  Update waiting: ${sw.waiting ? "yes" : "no"}`);
    lines.push(`  Installing: ${sw.installing ? "yes" : "no"}`);
  }
  lines.push(``);
  lines.push(`Recent Errors/Warnings (last ${log.length}):`);
  if (log.length === 0) lines.push(`  (none captured)`);
  else log.forEach(entry => {
    lines.push(`  [${new Date(entry.t).toLocaleTimeString()}] [${entry.level.toUpperCase()}] ${entry.message}`);
  });
  return lines.join("\n");
}

function Row({ label, value, ok, z, theme }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: `${4*z}px 0`, fontSize: 12*z }}>
      <span style={{ color: theme.sub }}>{label}</span>
      <span style={{ color: ok === false ? "#e05050" : ok === true ? "#50c878" : theme.text, fontWeight: 600 }}>{value}</span>
    </div>
  );
}

export default function DebugPanel({ theme, user, onClose }) {
  const z = theme.zoom || 1.0;
  const [log, setLog] = useState(() => getDebugLog());
  const [copyState, setCopyState] = useState(null); // null | "copied" | "shared" | "error"
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const sw = useServiceWorkerStatus();

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => { window.removeEventListener('online', goOnline); window.removeEventListener('offline', goOffline); };
  }, []);

  const pending = {
    matches: readPendingMatches().length,
    players: readPendingPlayers().length,
    trash: readPendingTrash().length,
  };
  const cache = readCache();
  const cacheInfo = {
    present: !!cache,
    playerCount: cache?.players?.length || 0,
    matchCount: cache?.matches?.length || 0,
  };

  const reportText = buildReportText({ user, isOnline, pending, sw, cacheInfo, log });

  async function handleShare() {
    if (navigator.share) {
      try {
        await navigator.share({ title: "PickleRanks Diagnostics Report", text: reportText });
        setCopyState("shared");
        return;
      } catch {
        // user cancelled the share sheet, or it failed — fall through to copy
      }
    }
    try {
      await navigator.clipboard.writeText(reportText);
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
    setTimeout(() => setCopyState(null), 2500);
  }

  function handleClearLog() {
    clearDebugLog();
    setLog([]);
  }



  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 5000, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
      <div style={{ background: theme.card, border: `1px solid ${theme.border}`, borderRadius: `20px 20px 0 0`, padding: "20px 16px 32px", width: "100%", maxWidth: 480, maxHeight: "88dvh", overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16*z }}>
          <div style={{ fontWeight: 800, fontSize: 16*z, color: theme.text }}>🔧 Diagnostics</div>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 22*z, cursor: "pointer", color: theme.text }}>✕</button>
        </div>

        <div style={{ fontSize: 11*z, color: theme.sub, marginBottom: 16*z }}>
          Found a bug? Tap "Share / Copy Report" below and send it to Admin — it includes recent errors and sync status, no screenshots needed.
        </div>

        <div style={{ background: theme.bg, border: `1px solid ${theme.border}`, borderRadius: 12*z, padding: `${10*z}px ${12*z}px`, marginBottom: 12*z }}>
          <Row z={z} theme={theme} label="App Version" value={`${APP_VERSION}`} />
          <Row z={z} theme={theme} label="Online" value={isOnline ? "Yes" : "No"} ok={isOnline} />
          <Row z={z} theme={theme} label="Pending sync" value={`${pending.matches + pending.players + pending.trash} items`} ok={(pending.matches + pending.players + pending.trash) === 0} />
          <Row z={z} theme={theme} label="Local cache" value={cacheInfo.present ? `${cacheInfo.playerCount}p / ${cacheInfo.matchCount}m` : "empty"} ok={cacheInfo.present} />
          <Row z={z} theme={theme} label="Service worker" value={!sw.checked ? "checking..." : !sw.supported ? "unsupported" : sw.controllerActive ? "active" : "inactive"} ok={sw.checked ? sw.controllerActive : undefined} />
          <Row z={z} theme={theme} label="Update waiting" value={sw.waiting ? "yes — will apply soon" : "no"} ok={!sw.waiting} />
        </div>

        <div style={{ display: "flex", gap: 8*z, marginBottom: 16*z }}>
          <button onClick={handleShare} style={{ flex: 1, padding: `${10*z}px 0`, borderRadius: 10*z, border: "none", background: theme.accent, color: "#fff", fontWeight: 700, fontSize: 13*z, cursor: "pointer" }}>
            {copyState === "copied" ? "✓ Copied!" : copyState === "shared" ? "✓ Shared!" : copyState === "error" ? "Failed — try again" : "📋 Share / Copy Report"}
          </button>
          <button onClick={handleClearLog} style={{ padding: `${10*z}px ${14*z}px`, borderRadius: 10*z, border: `1px solid ${theme.border}`, background: "transparent", color: theme.sub, fontWeight: 600, fontSize: 12*z, cursor: "pointer" }}>
            Clear Log
          </button>
        </div>

        <div style={{ fontSize: 11*z, fontWeight: 700, color: theme.accent, textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 8*z }}>
          Recent Errors/Warnings ({log.length})
        </div>
        {log.length === 0 ? (
          <div style={{ fontSize: 12*z, color: theme.sub, fontStyle: "italic" }}>No errors captured this session — good sign!</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 4*z, maxHeight: 240, overflowY: "auto" }}>
            {[...log].reverse().map((entry, i) => (
              <div key={i} style={{
                fontSize: 10*z, fontFamily: "monospace", padding: `${4*z}px ${6*z}px`, borderRadius: 6*z,
                background: entry.level === "error" ? "rgba(224,80,80,0.08)" : "rgba(240,160,40,0.08)",
                color: entry.level === "error" ? "#e05050" : "#f0a828",
                wordBreak: "break-word"
              }}>
                [{new Date(entry.t).toLocaleTimeString()}] {entry.message}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
