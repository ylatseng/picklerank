import React, { useState, useEffect, useMemo } from 'react';
// Corrected imports for Changelog.jsx
import { RELEASES } from '../releases.js'; // Version data comes from here
import { t } from '../engine.js';          // Translation function comes through here
import { makeS } from '../styles.js';
import { Sec } from '../components/Shared.jsx';

// How many of the most recent releases to show individually, ungrouped, at
// full detail. Everything older gets bundled into one collapsed row per
// calendar day — with 90+ releases piling up over just a few weeks of rapid
// iteration, a flat list became a very long scroll. Grouping by day (rather
// than week/month) keeps each bundle a reasonable, meaningful size, since in
// practice each day was basically one work session.
const RECENT_COUNT = 5;

function ReleaseCard({ rel, open, onToggle, z, theme, isMajor }) {
  const major = isMajor(rel.version);
  return (
    <div style={{
      marginBottom: 8*z,
      background: major ? "rgba(80,200,120,0.05)" : theme.bg,
      border: `1px solid ${major ? "rgba(80,200,120,0.3)" : theme.border}`,
      borderRadius: 12*z, overflow: "hidden"
    }}>
      <button onClick={onToggle} style={{
        width: "100%", background: "transparent", border: "none",
        cursor: "pointer", padding: `${12*z}px ${14*z}px`,
        display: "flex", justifyContent: "space-between", alignItems: "center",
        gap: 8*z, textAlign: "left"
      }}>
        <div style={{display: "flex", alignItems: "center", gap: 8*z, flex: 1, minWidth: 0}}>
          {major && (
            <span style={{fontSize:10*z, padding:`2px ${6*z}px`, background:"rgba(80,200,120,0.15)", borderRadius:20*z, fontWeight:700, color:"#50c878", flexShrink:0}}>
              🎉 MAJOR
            </span>
          )}
          <span style={{
            fontSize: major ? 15*z : 14*z,
            fontWeight: 800,
            color: major ? "#50c878" : theme.accent,
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"
          }}>
            v{rel.version} — {rel.title}
          </span>
        </div>
        <div style={{display: "flex", alignItems: "center", gap: 8*z, flexShrink: 0}}>
          <span style={{fontSize: 10*z, color: theme.sub}}>{rel.date}</span>
          <span style={{
            fontSize: 10*z, color: theme.sub,
            transform: open ? "rotate(180deg)" : "none",
            transition: "transform 0.2s"
          }}>▾</span>
        </div>
      </button>
      {open && (
        <div style={{padding: `0 ${14*z}px ${12*z}px`, borderTop: `1px solid ${theme.border}`, paddingTop: 10*z}}>
          <div style={{fontSize: 10*z, color: theme.sub, marginBottom: 6*z}}>
            {rel.changes.length} {t("changes") || "changes"}
          </div>
          <ul style={{margin: 0, paddingLeft: 18*z, color: theme.text, fontSize: 12*z, lineHeight: 1.6}}>
            {rel.changes.map((change, i) => (
              <li key={i} style={{marginBottom: 4*z}}>{change}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function Changelog({ theme }) {
  const S = makeS(theme);
  const z = theme.zoom || 1.0;
  // Latest version expanded by default
  const [expanded, setExpanded] = useState({ 0: true });
  const [openDayGroups, setOpenDayGroups] = useState({});
  const isMajor = v => v.endsWith(".0.0");

  const toggle = (i) => setExpanded(prev => ({ ...prev, [i]: !prev[i] }));
  const toggleDayGroup = (date) => setOpenDayGroups(prev => ({ ...prev, [date]: !prev[date] }));

  useEffect(() => {
    const mains = document.querySelectorAll("main");
    const main = mains[mains.length - 1];
    if (main) { main.scrollTop = 0; main.scrollTo({ top: 0, behavior: "instant" }); }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const langNote = t("changelog_lang_note");
  // Only render if the key actually resolves to something other than itself or an empty string
  const showLangNote = langNote && langNote !== "changelog_lang_note" && langNote.length > 0;

  // Split into "recent, shown individually" vs "older, grouped by day".
  const recent = RELEASES.slice(0, RECENT_COUNT);
  const older = RELEASES.slice(RECENT_COUNT);

  const dayGroups = useMemo(() => {
    const map = new Map();
    older.forEach((rel, i) => {
      if (!map.has(rel.date)) map.set(rel.date, []);
      map.get(rel.date).push({ rel, index: RECENT_COUNT + i });
    });
    return Array.from(map.entries()).map(([date, items]) => ({ date, items }));
  }, [older]);

  return (
    <div style={S.view}>
      <Sec title={`📜 ${t("changelog_title")||"Changelog"}`} theme={theme}>
        <div style={{fontSize:11*z, color:theme.sub, marginBottom:12*z}}>
          {t("changelog_hint")||"Tap any version to see details."}
          {showLangNote && <span style={{marginLeft:4}}>({langNote})</span>}
        </div>

        {recent.map((rel, index) => (
          <ReleaseCard key={index} rel={rel} open={!!expanded[index]} onToggle={() => toggle(index)} z={z} theme={theme} isMajor={isMajor} />
        ))}

        {dayGroups.map(({ date, items }) => {
          const dayOpen = !!openDayGroups[date];
          const versionRange = items.length > 1
            ? `v${items[items.length-1].rel.version} – v${items[0].rel.version}`
            : `v${items[0].rel.version}`;
          return (
            <div key={date} style={{marginBottom: 8*z}}>
              <button onClick={() => toggleDayGroup(date)} style={{
                width: "100%", background: theme.bg, border: `1px solid ${theme.border}`,
                borderRadius: 12*z, cursor: "pointer", padding: `${10*z}px ${14*z}px`,
                display: "flex", justifyContent: "space-between", alignItems: "center",
                gap: 8*z, textAlign: "left"
              }}>
                <div style={{display:"flex", alignItems:"center", gap:8*z, minWidth:0}}>
                  <span style={{fontSize:12*z}}>📅</span>
                  <span style={{fontSize:13*z, fontWeight:700, color:theme.text}}>{date}</span>
                  <span style={{fontSize:10*z, color:theme.sub}}>
                    {items.length} {t("changes")||"releases"} · {versionRange}
                  </span>
                </div>
                <span style={{
                  fontSize: 10*z, color: theme.sub,
                  transform: dayOpen ? "rotate(180deg)" : "none",
                  transition: "transform 0.2s"
                }}>▾</span>
              </button>
              {dayOpen && (
                <div style={{paddingTop: 8*z, paddingLeft: 8*z}}>
                  {items.map(({ rel, index }) => (
                    <ReleaseCard key={index} rel={rel} open={!!expanded[index]} onToggle={() => toggle(index)} z={z} theme={theme} isMajor={isMajor} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </Sec>
    </div>
  );
}
