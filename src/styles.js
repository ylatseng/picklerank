// ─── Themes, Styles & Fonts ───────────────────────────────────────────────────
export const APP_MODES = [
  { id: "dark", label: "Midnight Dark", bg: "#0d0d0f", card: "#141418", nav: "#0f0f14", border: "#22222c", text: "#e8e8e8", sub: "#888888", faint: "#444444", invert: false },
  { id: "light", label: "Pure Light", bg: "#ffffff", card: "#f3f4f6", nav: "#ffffff", border: "#e5e7eb", text: "#111827", sub: "#6b7280", faint: "#d1d5db", invert: true },
  { id: "navy", label: "Deep Navy", bg: "#080e1a", card: "#0e1828", nav: "#080e18", border: "#1a2840", text: "#e8e8e8", sub: "#8a9bb3", faint: "#3a4b63", invert: false },
  { id: "gray", label: "Slate Gray", bg: "#1f2937", card: "#374151", nav: "#111827", border: "#4b5563", text: "#f9fafb", sub: "#d1d5db", faint: "#6b7280", invert: false },
  { id: "lightblue", label: "Sky Blue", bg: "#e0f2fe", card: "#ffffff", nav: "#ffffff", border: "#bae6fd", text: "#0369a1", sub: "#0284c7", faint: "#bae6fd", invert: true },
  { id: "cream", label: "Warm Cream", bg: "#faf6f0", card: "#ffffff", nav: "#ffffff", border: "#e8dfd0", text: "#3a2e20", sub: "#8a7860", faint: "#d8cdb8", invert: true },
  { id: "mint", label: "Fresh Mint", bg: "#ecfdf5", card: "#ffffff", nav: "#ffffff", border: "#a7f3d0", text: "#064e3b", sub: "#047857", faint: "#a7f3d0", invert: true },
  { id: "lavender", label: "Soft Lavender", bg: "#f5f3ff", card: "#ffffff", nav: "#ffffff", border: "#ddd6fe", text: "#4c1d95", sub: "#7c3aed", faint: "#ddd6fe", invert: true },
  { id: "peach", label: "Peach Blossom", bg: "#fff5f0", card: "#ffffff", nav: "#ffffff", border: "#fed7c3", text: "#7c2d12", sub: "#c2410c", faint: "#fed7c3", invert: true },
  { id: "paper", label: "Paper White", bg: "#fafafa", card: "#ffffff", nav: "#ffffff", border: "#e5e5e5", text: "#1a1a1a", sub: "#666666", faint: "#cccccc", invert: true }
];

export const APP_ACCENTS = [
  { id: "green", label: "Emerald", hex: "#50c878" },
  { id: "blue", label: "Azure", hex: "#3b82f6" },
  { id: "purple", label: "Plum", hex: "#c084fc" },
  { id: "red", label: "Crimson", hex: "#f87171" },
  { id: "orange", label: "Amber", hex: "#f59e0b" },
  { id: "cyan", label: "Cyan", hex: "#06b6d4" },
  { id: "gold", label: "Gold", hex: "#eab308" },
  { id: "magenta", label: "Magenta", hex: "#ec4899" },
  { id: "teal", label: "Teal", hex: "#14b8a6" },
  { id: "indigo", label: "Indigo", hex: "#6366f1" },
];

export const APP_FONTS = [
  { id: "sans", label: "Heiti (黑體)", css: "'Noto Sans TC', 'Microsoft JhengHei', 'Taipei Sans TC', sans-serif" },
  { id: "serif", label: "Mingti (明體)", css: "'Noto Serif TC', 'PMingLiU', 'MingLiU', serif" },
  { id: "kai", label: "Kaiti (楷體)", css: "'TW-Kai', 'BiauKai', 'Kaiti', serif" },
  { id: "creative", label: "Creative (圆體)", css: "'jf-openhuninn-2.0', 'cwTeXHei', 'Noto Sans TC', sans-serif" },
  { id: "inter",       label: "Inter (Modern Sans)",          css: "'Inter', system-ui, sans-serif" },
  { id: "poppins",     label: "Poppins (Friendly Rounded)",   css: "'Poppins', 'Segoe UI', sans-serif" },
  { id: "merriweather",label: "Merriweather (Classic Serif)", css: "'Merriweather', 'Georgia', serif" },
  { id: "roboto",      label: "Roboto (Clean Geometric)",     css: "'Roboto', 'Helvetica', sans-serif" },
  { id: "jetbrains",   label: "JetBrains Mono (Monospace)",   css: "'JetBrains Mono', 'Consolas', monospace" }
];

// ─── Style Generator ──────────────────────────────────────────────────────────
export function makeS(t) {
  const z = t.zoom || 1.0;
  const f = s => Math.round(s * z);
  // Form fields (input/select) must never render below 16px on iOS — Safari
  // auto-zooms the whole viewport in when a text field with font-size < 16px
  // gains focus. On the "Compact" display size (zoom 0.85), f(16) drops to
  // 14px, triggering that auto-zoom every time someone taps a field. This
  // floors just the form-field font-size at 16px regardless of the user's
  // zoom preference, without affecting anything else's sizing.
  const fInput = s => Math.max(16, f(s));
  return {
    // ── iOS PWA safe-area handling ─────────────────────────────────────────
    app:        { color:t.text, height:"100dvh", maxWidth:480, margin:"0 auto", display:"flex", flexDirection:"column",
                  overscrollBehavior:"none" }, 
    header:     { background:t.card, borderBottom:`1px solid ${t.border}`,
                  padding:`calc(${f(12)}px + env(safe-area-inset-top, 0px)) calc(${f(16)}px + env(safe-area-inset-right, 0px)) ${f(12)}px calc(${f(16)}px + env(safe-area-inset-left, 0px))`,
                  flexShrink:0, zIndex:100 },
    headerInner:{ display:"flex", alignItems:"center", gap:f(10) },
    appName:    { fontSize:f(19), fontWeight:800, letterSpacing:"-0.5px", color:t.text },
    appSub:     { fontSize:f(10), letterSpacing:"0.5px", textTransform:"uppercase", fontWeight:600 },
    backBtn:    { background:"none", border:"none", color:t.accent, fontSize:f(28), cursor:"pointer", padding:`0 ${f(6)}px 0 0`, lineHeight:1 },
    iconBtn:    { background:"none", border:"none", fontSize:f(18), cursor:"pointer", padding:`${f(3)}px ${f(4)}px`, flexShrink:0 },
    main:       { flex:1, overflowY:"auto", overflowX:"hidden" },
    view:       { padding:`${f(14)}px ${f(12)}px` },
    sec:        { background:t.card, border:`1px solid ${t.border}`, borderRadius:f(16), padding:`${f(14)}px ${f(12)}px`, marginBottom:f(12) },
    secTitle:   { fontSize:f(12), fontWeight:700, color:t.accent, textTransform:"uppercase", letterSpacing:"0.8px", marginBottom:f(10) },
    bottomNav:  { width:"100%",
                  display:"flex", background:t.nav, borderTop:`1px solid ${t.border}`, zIndex:200,
                  flexShrink:0,
                  paddingBottom:"env(safe-area-inset-bottom, 0px)" },
    navBtn:     { flex:1, background:"none", border:"none", color:t.sub, cursor:"pointer", padding:`${f(8)}px ${f(2)}px`, display:"flex", flexDirection:"column", alignItems:"center", gap:f(2) },
    navLabel:   { fontSize:f(9), fontWeight:600, letterSpacing:"0.3px" },
    lbRow:      { display:"flex", alignItems:"center", gap:f(8), padding:`${f(8)}px 0`, borderBottom:`1px solid ${t.border}`, cursor:"pointer", overflow:"hidden", minWidth:0 },
    lbRank:     { fontSize:f(18), minWidth:f(28), textAlign:"center" },
    lbInfo:     { flex:1, minWidth:0, overflow:"hidden" },
    lbName:     { fontSize:f(14), fontWeight:600, color: t.text, minWidth:0, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" },
    badge:      { borderRadius:f(6), padding:`${f(3)}px ${f(7)}px`, fontSize:f(12), fontWeight:800, color:"#0d0d0f", display:"inline-block", letterSpacing:"-0.3px", flexShrink:0 },
    statPill:   { background:t.bg, border:`1px solid ${t.border}`, borderRadius:f(12), padding:`${f(10)}px ${f(12)}px`, display:"flex", flexDirection:"column", alignItems:"center", gap:f(2), flex:"1 1 30%" },
    
    input:      { background:t.bg, border:`1px solid ${t.border}`, borderRadius:f(10), color:t.text, fontSize:fInput(16), padding:`${f(12)}px ${f(14)}px`, width:"100%", boxSizing:"border-box", outline:"none", lineHeight:1.5 },
    select:     { background:t.bg, border:`1px solid ${t.border}`, borderRadius:f(10), color:t.text, fontSize:fInput(16), padding:`${f(12)}px ${f(14)}px`, width:"100%", boxSizing:"border-box", outline:"none", appearance:"none", lineHeight:1.5 },
    label:      { display:"block", fontSize:f(11), color:t.sub, marginBottom:f(8), lineHeight:1.4 },
    toggle:     { display:"flex", gap:f(6), flexWrap:"wrap" },
    toggleBtn:  { background:t.bg, border:`1px solid ${t.border}`, color:t.sub, borderRadius:f(10), padding:`${f(10)}px ${f(16)}px`, cursor:"pointer", fontSize:f(13), fontWeight:600, lineHeight:1.5 },
    toggleOn:   { background:t.invert ? t.accent+"22" : t.card, border:`1px solid ${t.accent}`, color:t.accent },
    gameRow:    { display:"flex", alignItems:"center", gap:f(4), marginBottom:f(8), flexWrap:"nowrap" },
    scoreInput: { background:t.bg, border:`1px solid ${t.border}`, borderRadius:f(10), color:t.text, fontSize:fInput(16), padding:`${f(8)}px ${f(4)}px`, width:f(64), flex:"0 0 auto", textAlign:"center", outline:"none", lineHeight:1.5, minWidth:0, boxSizing:"border-box" },
    btnPrimary: { background:t.accent, border:"none", borderRadius:f(10), color:t.invert ? "#fff" : "#0d1a10", cursor:"pointer", fontSize:f(14), fontWeight:800, padding:`${f(12)}px ${f(16)}px`, whiteSpace:"normal", textAlign:"center", lineHeight:1.4 },
    btnSecondary:{ background:t.card, border:`1px solid ${t.border}`, borderRadius:f(10), color:t.sub, cursor:"pointer", fontSize:f(13), fontWeight:600, padding:`${f(10)}px ${f(16)}px`, marginTop:f(6), lineHeight:1.5 },
    btnDanger:  { background:"rgba(224,80,80,0.1)", border:"1px solid rgba(224,80,80,0.3)", borderRadius:f(8), color:"#e05050", cursor:"pointer", fontSize:f(12), padding:`${f(8)}px ${f(12)}px`, lineHeight:1.5 },
    btnBig:     { background:`linear-gradient(135deg,${t.accent},${t.accent}bb)`, border:"none", borderRadius:f(14), color:t.invert ? "#fff" : "#0d1a10", cursor:"pointer", fontSize:f(16), fontWeight:800, padding:f(16), width:"100%", marginTop:f(6), lineHeight:1.5 },
    
    successBox: { background:t.card, border:`1px solid ${t.accent}44`, borderRadius:f(14), padding:f(16), marginBottom:f(12) },
    matchCard:  { background:t.bg, border:`1px solid ${t.border}`, borderRadius:f(14), padding:f(12), marginBottom:f(10) },
    typePill:   { fontSize:f(10), background:"rgba(80,144,192,0.15)", color:"#5090c0", borderRadius:f(6), padding:`${f(2)}px ${f(7)}px`, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.5px" },
    gamePill:   { background:t.card, borderRadius:f(8), padding:`${f(4)}px ${f(9)}px`, fontSize:f(13), display:"flex", gap:f(5), alignItems:"center", border:`1px solid ${t.border}`,color: t.text, fontWeight: 700 }
  };
}