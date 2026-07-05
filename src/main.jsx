import React from 'react'
import ReactDOM from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App.jsx'
import { installDebugCapture } from './debugLog.js'

// Install the rolling error/event log capture immediately, before anything
// else runs, so startup errors are caught too. Powers the hidden Diagnostics
// panel (Settings → tap version number 7x) and its bug-report feature.
installDebugCapture();

// ── PWA service worker registration & auto-update ───────────────────────────
// Previously the app manually registered /public/sw.js, but vite-plugin-pwa
// generates its own Workbox sw.js at build time which silently overwrites
// that file — so the manual registration was talking to a SW that doesn't
// actually exist in production, and updates never reloaded the page. This
// uses the plugin's own registration helper instead, and forces a reload as
// soon as a new version has installed (iOS standalone PWAs don't reliably
// pick up background updates on their own, even via pull-to-refresh).
const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    // A new version finished installing in the background. Let App.jsx show
    // a full-screen "Updating..." overlay, then activate the new version and
    // reload. We dispatch the event and wait for two animation frames before
    // calling updateSW(true) — NOT a setTimeout. A prior version used a 1.2s
    // setTimeout here, but iOS aggressively suspends background timers for
    // PWAs, so a pending timeout could simply never fire if the page got
    // backgrounded in that window, leaving the device stuck on the old
    // version. Two rAFs is a couple of milliseconds, not long enough for
    // iOS to suspend anything, but it guarantees the browser actually
    // paints the overlay to the screen before navigation starts — without
    // this, React's state update and the reload could both happen inside
    // the same tick, before the browser ever draws a frame, making the
    // overlay invisible even though the code "worked".
    window.dispatchEvent(new CustomEvent('pwa-update-available'));
    requestAnimationFrame(() => requestAnimationFrame(() => updateSW(true)));
  },
  onOfflineReady() {
    // App shell cached for offline use — nothing to do, just informational.
  },
});

// Re-check for an update whenever the app regains focus/visibility, AND on a
// recurring interval while it stays visible. iOS PWAs launched from the home
// screen don't get the browser's normal "check for SW update on navigation"
// behavior, and a single check on foreground can easily be missed if the new
// version hadn't finished deploying yet at that exact moment — polling while
// the app is actually being used is the main way updates get noticed at all.
let updateCheckInterval = null;
function startUpdateChecks() {
  if (updateCheckInterval) return;
  updateSW();
  updateCheckInterval = setInterval(() => updateSW(), 60000);
}
function stopUpdateChecks() {
  if (updateCheckInterval) { clearInterval(updateCheckInterval); updateCheckInterval = null; }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') startUpdateChecks();
  else stopUpdateChecks();
});
if (document.visibilityState === 'visible') startUpdateChecks();

// ── iOS PWA viewport-fit=cover ───────────────────────────────────────────────
// Without `viewport-fit=cover`, env(safe-area-inset-*) values are always 0 even
// on devices with notches. This sets it on the existing meta viewport tag, or
// adds one if missing — required for our safe-area padding in styles.js to work.
(function setViewportFit() {
  let vp = document.querySelector('meta[name="viewport"]');
  if (!vp) {
    vp = document.createElement('meta');
    vp.name = 'viewport';
    document.head.appendChild(vp);
  }
  vp.setAttribute('content', 'width=device-width, initial-scale=1, viewport-fit=cover');
})();

// ── Load English typography fonts from Google Fonts ─────────────────────────
// These power the new font options in Settings (Inter, Poppins, Merriweather,
// Roboto, JetBrains Mono). Loaded once at startup with `display=swap` so the
// UI never blocks waiting for them.
(function injectFonts() {
  if (document.getElementById('pickle-fonts')) return;
  const link = document.createElement('link');
  link.id = 'pickle-fonts';
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2' +
    '?family=Inter:wght@400;600;700' +
    '&family=Poppins:wght@400;600;700' +
    '&family=Merriweather:wght@400;700' +
    '&family=Roboto:wght@400;500;700' +
    '&family=JetBrains+Mono:wght@400;600' +
    '&display=swap';
  document.head.appendChild(link);
})();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)