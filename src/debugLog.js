// src/debugLog.js
// ─── Rolling debug/error log ────────────────────────────────────────────────
// Captures uncaught errors, unhandled promise rejections, and console.error/
// warn calls into a small rolling buffer in localStorage. This is what powers
// the hidden Diagnostics panel (Settings → tap version number 7x) and lets a
// player generate a bug report without needing to know what a "browser
// console" is — they just tap a button and share/copy the result to you.

const MAX_ENTRIES = 60;
const STORAGE_KEY = "pr_debug_log";

function readLog() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { return []; }
}
function writeLog(entries) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(-MAX_ENTRIES))); } catch {}
}

function safeStringify(a) {
  if (a instanceof Error) return `${a.message}${a.stack ? "\n" + a.stack.split("\n").slice(0, 3).join("\n") : ""}`;
  if (typeof a === "object") { try { return JSON.stringify(a); } catch { return String(a); } }
  return String(a);
}

export function logDebugEvent(level, message) {
  const entries = readLog();
  entries.push({ t: Date.now(), level, message: String(message).slice(0, 500) });
  writeLog(entries);
}

export function getDebugLog() {
  return readLog();
}

export function clearDebugLog() {
  writeLog([]);
}

// Installs the global capture hooks exactly once. Call as early as possible
// (main.jsx, before the app renders) so startup errors are captured too.
let installed = false;
export function installDebugCapture() {
  if (installed) return;
  installed = true;

  const isExtensionError = (src) =>
    typeof src === "string" && /^(chrome|moz|safari)-extension:\/\//.test(src);

  window.addEventListener("error", (e) => {
    if (isExtensionError(e.filename) || isExtensionError(e.error?.stack)) return;
    logDebugEvent("error", `${e.message} (${e.filename ? e.filename.split("/").pop() : "?"}:${e.lineno || "?"})`);
  });
  window.addEventListener("unhandledrejection", (e) => {
    if (isExtensionError(e.reason?.stack)) return;
    logDebugEvent("error", `Unhandled promise rejection: ${safeStringify(e.reason)}`);
  });

  const origError = console.error.bind(console);
  console.error = (...args) => {
    try { logDebugEvent("error", args.map(safeStringify).join(" ")); } catch {}
    origError(...args);
  };
  const origWarn = console.warn.bind(console);
  console.warn = (...args) => {
    try { logDebugEvent("warn", args.map(safeStringify).join(" ")); } catch {}
    origWarn(...args);
  };
}
