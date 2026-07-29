import React, { useState, useEffect, useMemo } from 'react';
import { t, ratingColor, fmtDelta, patchPlayerRatings, computeMatchOfDay, computePlayerOfMonth, computePlayersOfWeek, shortName, isLargeZoom, isPlayerActive, toYYYYMMDD } from '../engine.js';
import { makeS } from '../styles.js';
import { Sec, Empty, Avatar, LeaderboardRow } from '../components/Shared.jsx';
import Players from './Players.jsx'; // Bring in the heavy lifting!

// Rating tier constants — defined outside component to avoid effect re-runs
const MILESTONE_TIERS = [2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5];
const MILESTONE_NAMES = {2.5:"Recreational",3.0:"Intermediate",3.5:"Mid-Intermediate",4.0:"Advanced",4.5:"Mid-Advanced",5.0:"Elite",5.5:"Pro"};

export default function Dashboard({players, rawStats, state, matches, nav, theme, set, format, user, setUser}) {
  const [view, setView] = useState("rank");
  const [motdExpanded, setMotdExpanded] = useState(false);
  const [powExpanded, setPowExpanded] = useState(false);
  const [potmExpanded, setPotmExpanded] = useState(false);
  const [showInactive, setShowInactive] = useState(false);
  // "Starred Only" Rankings filter — reuses the same per-device star list
  // already used for sorting in Roster/player pickers (user.starredPlayers),
  // so starring someone once applies everywhere, not a separate list to
  // maintain just for this filter.
  const starredOnly = !!user?.rankingsStarredOnly;
  const S = makeS(theme);
  const z = theme.zoom || 1.0;

  // Rating milestone detection — checks if the linked player just crossed a tier
  const [milestone, setMilestone] = useState(null);
  useEffect(() => {
    if (!user?.myPlayerId || !matches.length) return;
    const myPlayer = (rawStats||players).find(p => p.id === user.myPlayerId);
    if (!myPlayer) return;
    const history = myPlayer.ratingHistoryDoubles || myPlayer.ratingHistorySingles || [];
    if (history.length < 2) return;
    const prev = history[history.length - 2];
    const curr = history[history.length - 1];
    const crossed = MILESTONE_TIERS.find(t => prev < t && curr >= t);
    if (!crossed) return;
    const seenKey = `milestone_seen_${user.myPlayerId}_${crossed}`;
    if (sessionStorage.getItem(seenKey)) return;
    sessionStorage.setItem(seenKey, "1");
    setMilestone({ tier: crossed, name: MILESTONE_NAMES[crossed], rating: curr.toFixed(3) });
  }, [matches.length, user?.myPlayerId]);

  // Migration hook to split old baseRating into singles/doubles ratings
  useEffect(() => {
    if (players.length > 0 && players[0].ratingSingles === undefined) {
      const updatedPlayers = patchPlayerRatings(players);
      set(s => ({ ...s, players: updatedPlayers }));
    }
  }, [players]);

  const [dayOffset, setDayOffset] = useState(0);
  const motd = useMemo(() => computeMatchOfDay(matches, rawStats || players, dayOffset), [matches, players, dayOffset]);
  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);
  const pow = useMemo(() => computePlayersOfWeek(rawStats || players, matches, weekOffset), [players, matches, weekOffset]);
  const potm = useMemo(() => computePlayerOfMonth(rawStats || players, matches, monthOffset), [players, matches, monthOffset]);

  // Fall back to English plural if the translation key returns raw
  const powTitle = t("pow_sec") === "pow_sec" ? "Players of the Week" : t("pow_sec");
  // Strip the leading emoji baked into the translated string — it's shown
  // separately as the section's own (dynamic, for MOTD) leading icon, so
  // keeping it here as well would render the icon twice.
  const potmTitle = (t("potm_sec") === "potm_sec" ? "Players of the Month" : t("potm_sec")).replace(/^📅\s*/, "");

  return (
    <div style={S.view}>

      {/* ── RATING MILESTONE CELEBRATION ──────────────────────────────── */}
      {milestone && (
        <div style={{
          background:"linear-gradient(135deg, rgba(240,192,64,0.2), rgba(80,200,120,0.15))",
          border:"2px solid rgba(240,192,64,0.5)", borderRadius:14*z,
          padding:`${14*z}px ${16*z}px`, marginBottom:8*z, textAlign:"center", position:"relative"
        }}>
          <button onClick={()=>setMilestone(null)} style={{
            position:"absolute", top:8*z, right:8*z, background:"transparent", border:"none",
            color:theme.sub, cursor:"pointer", fontSize:14*z, padding:4*z
          }}>✕</button>
          <div style={{fontSize:28*z}}>🎉</div>
          <div style={{fontSize:16*z, fontWeight:800, color:"#f0c040", marginTop:4*z}}>
            Rating Milestone!
          </div>
          <div style={{fontSize:13*z, color:theme.text, marginTop:4*z}}>
            You crossed <strong>{milestone.tier.toFixed(1)}</strong> — <em>{milestone.name}</em>!
          </div>
          <div style={{fontSize:11*z, color:theme.sub, marginTop:2*z}}>
            Current rating: {milestone.rating}
          </div>
        </div>
      )}

      {/* ── MATCH OF THE DAY — compact teaser, expandable, navigable by day ─── */}
      {matches.length > 0 && (() => {
        const best = motd.best;
        const isUpset = best && best.upsetFactor > 0.2;
        // Upsets get gold (universal); everything else uses the user's accent color
        // Card chrome always uses user's accent. Gold only for upset text label.
        const motdColor = theme.accent;
        const motdBg = theme.accent + "11";
        const motdBorder = theme.accent + "44";
        return (
          <div style={{
            background: motdBg,
            border: `1px solid ${motdBorder}`,
            borderRadius: 10*z, marginBottom: 8*z, overflow: "hidden"
          }}>
          {/* Compact one-line teaser — title only */}
          <div onClick={() => setMotdExpanded(e => !e)} style={{
            display:"flex", alignItems:"center", justifyContent:"space-between",
            padding: `${8*z}px ${12*z}px`, cursor:"pointer", gap: 8*z
          }}>
            <div style={{display:"flex", alignItems:"center", gap:8*z, flex:1, minWidth:0, overflow:"hidden"}}>
              <span style={{fontSize:14*z, flexShrink:0}}>
                {isUpset ? "🎉" : best && best.tightness > 0.9 ? "😤" : "⚡"}
              </span>
              <span style={{fontSize:11*z, fontWeight:700, color: motdColor, flexShrink:0, textTransform:"uppercase", letterSpacing:"0.5px"}}>
                {(t("motd_sec")||"").replace(/^⚡\s*/, "")}{isUpset ? " 🎉" : best && best.tightness > 0.9 ? " 😤" : ""}
              </span>
            </div>
            <span style={{fontSize:10*z, color:theme.sub, transform: motdExpanded ? "rotate(180deg)" : "none", transition:"transform 0.2s", flexShrink:0}}>▾</span>
          </div>
          {/* Expanded detail */}
          {motdExpanded && (
            <div style={{padding:`${10*z}px ${12*z}px`, borderTop:`1px solid ${theme.border}`}}>
              <div style={{display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:10*z}}>
                <button onClick={(e) => { e.stopPropagation(); setDayOffset(o => o - 1); }} disabled={!motd.canGoOlder}
                  style={{background:"transparent", border:"none", cursor: motd.canGoOlder ? "pointer" : "default", opacity: motd.canGoOlder ? 1 : 0.3, fontSize:14*z, color:theme.text, padding:`0 ${6*z}px`}}>‹</button>
                <div style={{fontSize:10*z, color:theme.sub, textAlign:"center"}}>{motd.label}</div>
                <button onClick={(e) => { e.stopPropagation(); setDayOffset(o => Math.min(0, o + 1)); }} disabled={dayOffset === 0}
                  style={{background:"transparent", border:"none", cursor: dayOffset === 0 ? "default" : "pointer", opacity: dayOffset === 0 ? 0.3 : 1, fontSize:14*z, color:theme.text, padding:`0 ${6*z}px`}}>›</button>
              </div>
              {!best ? (
                <div style={{fontSize:11*z, color:theme.sub, textAlign:"center", padding:`${8*z}px 0`}}>{t("motd_no_recent")||"No recent matches."}</div>
              ) : (
                <>
                  <div style={{fontSize:13*z, fontWeight:700, color:theme.text, marginBottom:6*z}}>
                    {best.winTeam.join(" & ")}
                    <span style={{color:theme.sub, fontWeight:400}}> {t("motd_beat")} </span>
                    {best.loseTeam.join(" & ")}
                  </div>
                  <div style={{display:"flex", justifyContent:"space-between", marginBottom:4*z}}>
                    <span style={{fontSize:10*z, color:theme.sub}}>
                      {isUpset ? `🎉 ${t("motd_upset")}` : best.tightness > 0.9 ? `😤 ${t("motd_tight")}` : ""}
                    </span>
                    <span style={{fontSize:10*z, color:theme.sub}}>{new Date(best.match.date).toLocaleDateString()}</span>
                  </div>
                  {best.match.games?.length > 0 && (
                    <div style={{fontSize:11*z, color:theme.sub}}>
                      {t("motd_score")}: {best.match.games.map(g => `${g.a}–${g.b}`).join(", ")}
                      {best.upsetFactor > 0.1 && (
                        <span style={{marginLeft:8*z, color:"#f0a830", fontWeight:600}}>
                          🎯 +{best.upsetFactor.toFixed(2)} upset
                        </span>
                      )}
                    </div>
                  )}
                  <button onClick={(e) => {
                    e.stopPropagation();
                    const somePlayer = best.match.teams?.flat()?.[0] || null;
                    nav("history", { historyDateStr: toYYYYMMDD(new Date(best.match.date)), historyPlayerId: somePlayer });
                  }} style={{
                    marginTop: 8*z, background: "transparent", border: `1px solid ${theme.border}`,
                    borderRadius: 6*z, padding: "4px 10px", fontSize: 10*z, color: theme.sub, cursor: "pointer"
                  }}>{t("view_in_history") || "View in History →"}</button>
                </>
              )}
            </div>
          )}
          </div>
        );
      })()}

      {/* ── PLAYERS OF THE WEEK — same podium pattern, navigable by week ── */}
      {matches.length > 0 && (
        <div style={{
          background: theme.card, border:`1px solid ${theme.border}`,
          borderRadius: 10*z, marginBottom: 8*z, overflow: "hidden"
        }}>
          <div onClick={() => setPowExpanded(e => !e)} style={{
            display:"flex", alignItems:"center", justifyContent:"space-between",
            padding: `${8*z}px ${12*z}px`, cursor:"pointer", gap: 8*z
          }}>
            <div style={{display:"flex", alignItems:"center", gap:8*z, flex:1, minWidth:0, overflow:"hidden"}}>
              <span style={{fontSize:14*z, flexShrink:0}}>🔥</span>
              <span style={{fontSize:11*z, fontWeight:700, color:theme.accent, flexShrink:0, textTransform:"uppercase", letterSpacing:"0.5px"}}>
                {powTitle}
              </span>
            </div>
            <span style={{fontSize:10*z, color:theme.sub, transform: powExpanded ? "rotate(180deg)" : "none", transition:"transform 0.2s", flexShrink:0}}>▾</span>
          </div>

          {powExpanded && (
            <div style={{padding:`0 ${12*z}px ${12*z}px`, borderTop:`1px solid ${theme.border}`, paddingTop:12*z}}>
              <div style={{display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:10*z}}>
                <button onClick={(e) => { e.stopPropagation(); setWeekOffset(o => o - 1); }} disabled={!pow.canGoOlder}
                  style={{background:"transparent", border:"none", cursor: pow.canGoOlder ? "pointer" : "default", opacity: pow.canGoOlder ? 1 : 0.3, fontSize:14*z, color:theme.text, padding:`0 ${6*z}px`}}>‹</button>
                <div style={{fontSize:10*z, color:theme.sub, textAlign:"center"}}>{pow.label}</div>
                <button onClick={(e) => { e.stopPropagation(); setWeekOffset(o => Math.min(0, o + 1)); }} disabled={weekOffset === 0}
                  style={{background:"transparent", border:"none", cursor: weekOffset === 0 ? "default" : "pointer", opacity: weekOffset === 0 ? 0.3 : 1, fontSize:14*z, color:theme.text, padding:`0 ${6*z}px`}}>›</button>
              </div>
              {pow.results.length === 0 ? (
                <div style={{fontSize:11*z, color:theme.sub, textAlign:"center", padding:`${8*z}px 0`}}>{t("potm_no_data")||"Not enough recent activity."}</div>
              ) : (
                <div style={{display:"flex", gap:8*z}}>
                  {pow.results.slice(0, 3).map((p, i) => {
                    const medals = ["🥇", "🥈", "🥉"];
                    const bgColors = [
                      "rgba(255, 215, 0, 0.15)",
                      "rgba(200, 200, 200, 0.15)",
                      "rgba(205, 127, 50, 0.15)"
                    ];
                    const borderColors = [
                      "rgba(255, 215, 0, 0.5)",
                      "rgba(200, 200, 200, 0.5)",
                      "rgba(205, 127, 50, 0.5)"
                    ];
                    return (
                      <div key={p.id} onClick={(e) => { e.stopPropagation(); nav("profile", {profileId: p.id}); }} style={{
                        flex: 1,
                        background: bgColors[i] || theme.card,
                        border: `1px solid ${borderColors[i] || theme.border}`,
                        borderRadius: 10*z,
                        padding: `${10*z}px ${6*z}px`,
                        cursor: "pointer",
                        display: "flex", flexDirection: "column",
                        alignItems: "center", textAlign: "center"
                      }}>
                        <div style={{fontSize:14*z, marginBottom:3*z}}>{medals[i]}</div>
                        <div style={{fontWeight:800, fontSize:12*z, color:theme.text, width:"100%", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"}} title={p.name}>
                          {shortName(p.name, isLargeZoom(z) ? "always" : "auto")}
                        </div>
                        <div style={{fontSize:13*z, fontWeight:800, color: p.gain >= 0 ? "#50c878" : "#e05050", marginTop:4*z}}>
                          {p.gain >= 0 ? "+" : ""}{p.gain.toFixed(3)}
                        </div>
                        <div style={{fontSize:10*z, color:theme.sub, marginTop:3*z, fontWeight:600}}>
                          {p.played}G · {p.wins}W
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── PLAYERS OF THE MONTH — compact teaser, expandable podium, navigable by month ── */}
      {matches.length > 0 && (
        <div style={{
          background: theme.card, border:`1px solid ${theme.border}`,
          borderRadius: 10*z, marginBottom: 8*z, overflow: "hidden"
        }}>
          {/* Compact one-line teaser — title only */}
          <div onClick={() => setPotmExpanded(e => !e)} style={{
            display:"flex", alignItems:"center", justifyContent:"space-between",
            padding: `${8*z}px ${12*z}px`, cursor:"pointer", gap: 8*z
          }}>
            <div style={{display:"flex", alignItems:"center", gap:8*z, flex:1, minWidth:0, overflow:"hidden"}}>
              <span style={{fontSize:14*z, flexShrink:0}}>📈</span>
              <span style={{fontSize:11*z, fontWeight:700, color:theme.accent, flexShrink:0, textTransform:"uppercase", letterSpacing:"0.5px"}}>
                {potmTitle}
              </span>
            </div>
            <span style={{fontSize:10*z, color:theme.sub, transform: potmExpanded ? "rotate(180deg)" : "none", transition:"transform 0.2s", flexShrink:0}}>▾</span>
          </div>

          {/* Expanded podium detail */}
          {potmExpanded && (
            <div style={{padding:`0 ${12*z}px ${12*z}px`, borderTop:`1px solid ${theme.border}`, paddingTop:12*z}}>
              <div style={{display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:10*z}}>
                <button onClick={(e) => { e.stopPropagation(); setMonthOffset(o => o - 1); }} disabled={!potm.canGoOlder}
                  style={{background:"transparent", border:"none", cursor: potm.canGoOlder ? "pointer" : "default", opacity: potm.canGoOlder ? 1 : 0.3, fontSize:14*z, color:theme.text, padding:`0 ${6*z}px`}}>‹</button>
                <div style={{fontSize:10*z, color:theme.sub, textAlign:"center"}}>{potm.label}</div>
                <button onClick={(e) => { e.stopPropagation(); setMonthOffset(o => Math.min(0, o + 1)); }} disabled={monthOffset === 0}
                  style={{background:"transparent", border:"none", cursor: monthOffset === 0 ? "default" : "pointer", opacity: monthOffset === 0 ? 0.3 : 1, fontSize:14*z, color:theme.text, padding:`0 ${6*z}px`}}>›</button>
              </div>
              {potm.results.length === 0 ? (
                <div style={{fontSize:11*z, color:theme.sub, textAlign:"center", padding:`${8*z}px 0`}}>{t("potm_no_data")||"Not enough recent activity."}</div>
              ) : (
                <div style={{display:"flex", gap:8*z}}>
                  {potm.results.slice(0, 3).map((p, i) => {
                    const medals = ["🥇", "🥈", "🥉"];
                    const bgColors = [
                      "rgba(255, 215, 0, 0.15)",
                      "rgba(200, 200, 200, 0.15)",
                      "rgba(205, 127, 50, 0.15)"
                    ];
                    const borderColors = [
                      "rgba(255, 215, 0, 0.5)",
                      "rgba(200, 200, 200, 0.5)",
                      "rgba(205, 127, 50, 0.5)"
                    ];
                    return (
                      <div key={p.id} onClick={(e) => { e.stopPropagation(); nav("profile", {profileId: p.id}); }} style={{
                        flex: 1,
                        background: bgColors[i] || theme.card,
                        border: `1px solid ${borderColors[i] || theme.border}`,
                        borderRadius: 10*z,
                        padding: `${10*z}px ${6*z}px`,
                        cursor: "pointer",
                        display: "flex", flexDirection: "column",
                        alignItems: "center", textAlign: "center"
                      }}>
                        <div style={{fontSize:14*z, marginBottom:3*z}}>{medals[i]}</div>
                        <div style={{fontWeight:800, fontSize:12*z, color:theme.text, width:"100%", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"}} title={p.name}>
                          {shortName(p.name, isLargeZoom(z) ? "always" : "auto")}
                        </div>
                        <div style={{fontSize:13*z, fontWeight:800, color: p.gain >= 0 ? "#50c878" : "#e05050", marginTop:4*z}}>
                          {p.gain >= 0 ? "+" : ""}{p.gain.toFixed(3)}
                        </div>
                        <div style={{fontSize:10*z, color:theme.sub, marginTop:3*z, fontWeight:600}}>
                          {p.played}G · {p.wins}W
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}



      {/* Unified Hub Toggle */}
      <div style={{display:"flex", gap:8*z, marginBottom:16*z}}>
        <button style={{...S.btnSecondary, flex:1, marginTop:0, ...(view==="rank"?S.toggleOn:{})}} onClick={() => setView("rank")}>🏆 {t("rankings")}</button>
        <button style={{...S.btnSecondary, flex:1, marginTop:0, ...(view==="roster"?S.toggleOn:{})}} onClick={() => setView("roster")}>
          <span style={{ filter: theme.invert ? "drop-shadow(0px 0px 2px rgba(255,255,255,0.4)) brightness(1.3)" : "none", marginRight: 4*z }}>👥</span> 
          {t("roster")}
        </button>
      </div>

      {view === "rank" ? (
        <>
          <div style={{display:"flex", gap:8*z, marginBottom:12*z}}>
            <button style={{...S.btnSecondary, flex:1, marginTop:0, ...(format==="doubles"?S.toggleOn:{})}} onClick={() => set({leaderboardFormat:"doubles"})}>{t("overview_doubles")}</button>
            <button style={{...S.btnSecondary, flex:1, marginTop:0, ...(format==="singles"?S.toggleOn:{})}} onClick={() => set({leaderboardFormat:"singles"})}>{t("overview_singles")}</button>
          </div>

          {(state?.favoredPlayerIds || []).length > 0 && (() => {
            // Count only stars that match a CURRENTLY existing player — the
            // stored star list can accumulate stale IDs for players who were
            // later removed/renamed, and showing that raw count (rather than
            // what's actually visible in the filtered list below) is exactly
            // what caused the badge number to not match the real list.
            const matchedFavoredCount = players.filter(p => state.favoredPlayerIds.includes(p.id)).length;
            if (matchedFavoredCount === 0) return null;
            return (
              <div style={{display:"flex", marginBottom:12*z}}>
                <button
                  style={{...S.btnSecondary, flex:1, marginTop:0, ...(starredOnly?S.toggleOn:{})}}
                  onClick={() => setUser(prev => ({...prev, rankingsStarredOnly: !prev.rankingsStarredOnly}))}>
                  ⭐ {t("starred_only_lbl")||"Starred Only"} {starredOnly ? `(${matchedFavoredCount})` : ""}
                </button>
              </div>
            );
          })()}

          <Sec title={format === "singles" ? t("singles_title") : t("doubles_title")} theme={theme}>
            {players.length===0
              ? <Empty text={t("no_players")} onAction={()=>setView("roster")} label={t("add_players_btn")} theme={theme}/>
              : (() => {
                  const inactivityDays = state?.inactivityDays || 60;
                  const minGames = state?.minGamesToShow || 0;
                  const rankingsFilterEnabled = state?.rankingsFilterEnabled !== false;
                  const favoredIds = state?.favoredPlayerIds || [];
                  const visiblePlayers = starredOnly ? players.filter(p => favoredIds.includes(p.id)) : players;
                  if (starredOnly && visiblePlayers.length === 0) {
                    return <Empty text={t("no_starred_players")||"You haven't starred any players yet — star some in Roster to use this filter."} theme={theme}/>;
                  }
                  const activePlayers = [], inactivePlayers = [];
                  visiblePlayers.forEach((p) => {
                    // Keep the original overall rank number (position in the full
                    // unfiltered list), not a re-numbered 1..N of just the starred
                    // subset — so "#4" still means the same thing everywhere.
                    const rank = players.findIndex(pp => pp.id === p.id) + 1;
                    (isPlayerActive(p, format, inactivityDays, minGames, rankingsFilterEnabled) ? activePlayers : inactivePlayers).push({ p, rank });
                  });
                  return (
                    <>
                      {activePlayers.map(({p, rank}) => (
                        <LeaderboardRow key={p.id} player={p} rank={rank} onClick={()=>nav("profile",{profileId:p.id})} theme={theme} format={format}/>
                      ))}
                      {inactivePlayers.length > 0 && (
                        <>
                          <div style={{fontSize:10*z, color:theme.sub, padding:`${8*z}px 0 0`, borderTop:`1px solid ${theme.border}`, marginTop:4*z, lineHeight:1.5}}>
                            {(t("ranking_filter_note")||"{count} player(s) hidden — not active within the last {days} days, or fewer than {games} games played. Admin can change this in Settings.")
                              .replace("{count}", inactivePlayers.length)
                              .replace("{days}", inactivityDays)
                              .replace("{games}", minGames)}
                          </div>
                          <button onClick={() => setShowInactive(v => !v)} style={{
                            width:"100%", background:"transparent", border:"none",
                            color:theme.sub,
                            fontSize:11*z, padding:`${10*z}px 0`, cursor:"pointer"
                          }}>
                            <span style={{fontSize:10*z}}>{showInactive ? "▲" : "▼"}</span>{" "}
                            {showInactive
                              ? (t("hide_inactive_players")||"Hide inactive players")
                              : `${t("show_inactive_players")||"Show inactive players"} (${inactivePlayers.length})`}
                          </button>
                          {showInactive && inactivePlayers.map(({p, rank}) => (
                            <LeaderboardRow key={p.id} player={p} rank={rank} onClick={()=>nav("profile",{profileId:p.id})} theme={theme} format={format} dimmed/>
                          ))}
                        </>
                      )}
                    </>
                  );
                })()}
          </Sec>
        </>
      ) : (
        // Embed the fully functional Players view directly. The negative margin offsets the double-padding.
        <div style={{margin: `-${16*z}px`}}>
           <Players players={rawStats || players} state={state || {}} set={set} nav={nav} theme={theme} isAdmin={user?.isAdmin} user={user} setUser={setUser} />
        </div>
      )}
    </div>
  );
}