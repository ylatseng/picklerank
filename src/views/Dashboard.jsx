import React, { useState, useEffect, useMemo } from 'react';
import { t, ratingColor, ratingLabel, fmtDelta, patchPlayerRatings, computePlayerOfMonth, computePlayersOfWeek, shortName, isLargeZoom, isPlayerActive, isPlayerConfidentlyRanked, getPlayerRank, lastDayRatingDelta, DEFAULT_RATING } from '../engine.js';
import { makeS } from '../styles.js';
import { Sec, Empty, LeaderboardRow } from '../components/Shared.jsx';
import Players from './Players.jsx'; // Bring in the heavy lifting!

// Rating tier constants — defined outside component to avoid effect re-runs
const MILESTONE_TIERS = [2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5];
const MILESTONE_NAMES = {2.5:"Recreational",3.0:"Intermediate",3.5:"Mid-Intermediate",4.0:"Advanced",4.5:"Mid-Advanced",5.0:"Elite",5.5:"Pro"};

export default function Dashboard({players, rawStats, state, matches, nav, theme, set, format, user, setUser, isLargeDataset=false}) {
  const [view, setView] = useState("rank");
  // Week / Month rating-gain podiums share one tabbed card.
  const [highlightTab, setHighlightTab] = useState("pow");
  const [showInactive, setShowInactive] = useState(false);
  // "Starred Only" Rankings filter — reuses the same per-device star list
  // already used for sorting in Roster/player pickers (user.starredPlayers),
  // so starring someone once applies everywhere, not a separate list to
  // maintain just for this filter.
  const starredOnly = !!user?.rankingsStarredOnly;
  const S = makeS(theme);
  const z = theme.zoom || 1.0;

  const activeFormat = format === "singles" ? "singles" : "doubles";
  const allPlayers = rawStats || players;
  const myPlayer = user?.myPlayerId ? allPlayers.find(p => p.id === user.myPlayerId) : null;
  // Mirror Profile.jsx's Your Rank logic so the rank number matches everywhere.
  const rankOpts = {
    inactivityDays: state?.inactivityDays || 60,
    minGames: state?.minGamesToShow || 0,
    filterEnabled: state?.rankingsFilterEnabled !== false,
    confidenceFilterEnabled: state?.rankingsConfidenceFilterEnabled === true,
  };
  const myRank = myPlayer ? getPlayerRank(allPlayers, myPlayer.id, activeFormat, rankOpts) : null;
  const myRating = myPlayer
    ? (activeFormat === "singles" ? (myPlayer.ratingSingles || DEFAULT_RATING) : (myPlayer.ratingDoubles || DEFAULT_RATING))
    : null;
  const myPlayed = myPlayer
    ? (activeFormat === "singles" ? (myPlayer.singlesPlayed || 0) : (myPlayer.doublesPlayed || 0))
    : 0;
  const myHistory = myPlayer
    ? (activeFormat === "singles" ? myPlayer.ratingHistorySingles : myPlayer.ratingHistoryDoubles)
    : [];
  const myTrendDelta = lastDayRatingDelta(myHistory);
  const myTrend = fmtDelta(myTrendDelta);
  const nextMilestoneTier = myRating != null ? MILESTONE_TIERS.find(tier => tier > myRating) : null;
  const prevMilestoneTier = myRating != null
    ? ([...MILESTONE_TIERS].reverse().find(tier => tier <= myRating) ?? 1.5)
    : 1.5;
  const milestonePct = nextMilestoneTier != null && myRating != null
    ? Math.min(100, Math.max(0, ((myRating - prevMilestoneTier) / ((nextMilestoneTier - prevMilestoneTier) || 0.5)) * 100))
    : 100;

  // Rating milestone detection — checks if the linked player just crossed a tier
  const [milestone, setMilestone] = useState(null);
  useEffect(() => {
    if (!user?.myPlayerId || !matches.length) return;
    const mp = (rawStats || players).find(p => p.id === user.myPlayerId);
    if (!mp) return;
    const history = (format === "singles" ? mp.ratingHistorySingles : mp.ratingHistoryDoubles)
      || mp.ratingHistoryDoubles || mp.ratingHistorySingles || [];
    if (history.length < 2) return;
    const prevEntry = history[history.length - 2];
    const currEntry = history[history.length - 1];
    const prev = typeof prevEntry === "object" ? prevEntry?.rating : prevEntry;
    const curr = typeof currEntry === "object" ? currEntry?.rating : currEntry;
    if (typeof prev !== "number" || typeof curr !== "number") return;
    const crossed = MILESTONE_TIERS.find(tier => prev < tier && curr >= tier);
    if (!crossed) return;
    const seenKey = `milestone_seen_${user.myPlayerId}_${crossed}`;
    if (sessionStorage.getItem(seenKey)) return;
    sessionStorage.setItem(seenKey, "1");
    setMilestone({ tier: crossed, name: MILESTONE_NAMES[crossed], rating: curr.toFixed(3) });
  }, [matches.length, user?.myPlayerId, format]);

  // Migration hook to split old baseRating into singles/doubles ratings
  useEffect(() => {
    if (players.length > 0 && players[0].ratingSingles === undefined) {
      const updatedPlayers = patchPlayerRatings(players);
      set(s => ({ ...s, players: updatedPlayers }));
    }
  }, [players]);

  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);
  const pow = useMemo(() => computePlayersOfWeek(rawStats || players, matches, weekOffset), [players, matches, weekOffset]);
  const potm = useMemo(() => computePlayerOfMonth(rawStats || players, matches, monthOffset), [players, matches, monthOffset]);

  return (
    <div style={S.view}>

      {isLargeDataset && (
        <div style={{
          marginBottom: 10*z, padding: `${8*z}px ${10*z}px`,
          background: "rgba(240,160,40,0.1)",
          border: "1px solid #f0a82844",
          borderRadius: 8*z, fontSize: 11*z,
          color: "#f0a828"
        }}>
          {`⚠️ ${matches.length} matches — rating recalculation may be slow on edits/deletes. Consider exporting a backup.`}
        </div>
      )}

      {/* ── YOUR RANK — rank, rating, trend, next milestone (+ milestone celebration folded in) ── */}
      {myPlayer && (
        <div
          onClick={() => nav("profile", { profileId: myPlayer.id })}
          style={{
            background: theme.card,
            border: `1px solid ${milestone ? "rgba(240,192,64,0.55)" : theme.border}`,
            borderRadius: 12*z,
            padding: `${11*z}px ${13*z}px`,
            marginBottom: 10*z,
            cursor: "pointer"
          }}
        >
          <div style={{display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:8*z}}>
            <span style={{fontSize:11*z, fontWeight:700, color:theme.accent, textTransform:"uppercase", letterSpacing:"0.5px"}}>
              {t("your_rank_sec") || "🏆 Your Rank"}
            </span>
            <span style={{fontSize:10*z, color:theme.sub, fontWeight:600}}>
              {activeFormat === "singles" ? t("overview_singles") : t("overview_doubles")} →
            </span>
          </div>

          {milestone && (
            <div
              onClick={e => e.stopPropagation()}
              style={{
                background: "linear-gradient(135deg, rgba(240,192,64,0.2), rgba(80,200,120,0.15))",
                border: "1px solid rgba(240,192,64,0.5)",
                borderRadius: 10*z,
                padding: `${8*z}px ${10*z}px`,
                marginBottom: 10*z,
                display: "flex",
                alignItems: "center",
                gap: 8*z
              }}
            >
              <span style={{fontSize:20*z, flexShrink:0}}>🎉</span>
              <div style={{flex:1, minWidth:0}}>
                <div style={{fontSize:12*z, fontWeight:800, color:"#f0c040"}}>Rating Milestone!</div>
                <div style={{fontSize:11*z, color:theme.text, marginTop:1*z}}>
                  You crossed <strong>{milestone.tier.toFixed(1)}</strong> — <em>{milestone.name}</em> ({milestone.rating})
                </div>
              </div>
              <button
                onClick={() => setMilestone(null)}
                style={{background:"transparent", border:"none", color:theme.sub, cursor:"pointer", fontSize:13*z, padding:2*z, flexShrink:0}}
                aria-label="Dismiss milestone"
              >✕</button>
            </div>
          )}

          <div style={{display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8*z, marginBottom:10*z}}>
            <div style={{background:theme.bg, border:`1px solid ${theme.border}`, borderRadius:9*z, padding:`${8*z}px ${6*z}px`, textAlign:"center"}}>
              <div style={{fontSize:18*z, fontWeight:800, color:"#f0c040", fontVariantNumeric:"tabular-nums"}}>
                {myPlayed === 0 ? "—" : myRank ? `#${myRank}` : (t("rank_hidden") || "Hidden")}
              </div>
              <div style={{fontSize:9*z, color:theme.sub, textTransform:"uppercase", letterSpacing:"0.4px", marginTop:2*z}}>
                {t("rank") || "Rank"}
              </div>
            </div>

            <div style={{background:theme.bg, border:`1px solid ${theme.border}`, borderRadius:9*z, padding:`${8*z}px ${6*z}px`, textAlign:"center"}}>
              <div style={{fontSize:18*z, fontWeight:800, color:ratingColor(myRating), fontVariantNumeric:"tabular-nums"}}>
                {myRating.toFixed(3)}
              </div>
              <div style={{fontSize:9*z, color:theme.sub, textTransform:"uppercase", letterSpacing:"0.4px", marginTop:2*z, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap"}}>
                {t(ratingLabel(myRating))}
              </div>
            </div>

            <div style={{background:theme.bg, border:`1px solid ${theme.border}`, borderRadius:9*z, padding:`${8*z}px ${6*z}px`, textAlign:"center"}}>
              <div style={{fontSize:16*z, fontWeight:800, color: myTrendDelta !== 0 ? myTrend.color : theme.sub, fontVariantNumeric:"tabular-nums", lineHeight:1.15, paddingTop:2*z}}>
                {myTrendDelta !== 0 ? myTrend.text : "—"}
              </div>
              <div style={{fontSize:9*z, color:theme.sub, textTransform:"uppercase", letterSpacing:"0.4px", marginTop:2*z}}>
                {t("trend_lbl") || "Trend"}
              </div>
            </div>
          </div>

          <div>
            <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", fontSize:10*z, marginBottom:4*z, gap:8*z}}>
              <span style={{color:theme.sub, fontWeight:600, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap"}}>
                {nextMilestoneTier != null
                  ? `🎯 Next: ${nextMilestoneTier.toFixed(1)} ${MILESTONE_NAMES[nextMilestoneTier]}`
                  : "👑 Top Tier: 5.5+ Pro"}
              </span>
              <span style={{color:theme.accent, fontWeight:700, flexShrink:0, fontVariantNumeric:"tabular-nums"}}>
                {nextMilestoneTier != null
                  ? `+${Math.max(0, nextMilestoneTier - myRating).toFixed(3)} to go`
                  : myRating.toFixed(3)}
              </span>
            </div>
            <div style={{height:5*z, background:theme.border, borderRadius:3*z, overflow:"hidden"}}>
              <div style={{width:`${milestonePct}%`, height:"100%", background:theme.accent, borderRadius:3*z, transition:"width 0.4s"}}/>
            </div>
          </div>
        </div>
      )}

      {/* ── RATING-GAIN PODIUMS — Players of the Week / Players of the Month ── */}
      {matches.length > 0 && (() => {
        const TABS = [
          { id: "pow",  icon: "🔥", label: t("highlight_tab_week") || "Week" },
          { id: "potm", icon: "📈", label: t("highlight_tab_month") || "Month" },
        ];
        const renderPodium = (results) => (
          <div style={{display:"flex", gap:8*z}}>
            {results.slice(0, 3).map((p, i) => {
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
                <div key={p.id} onClick={() => nav("profile", {profileId: p.id})} style={{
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
                  {/* S / D split — only when this player logged both formats
                      in the window, since the combined total mixes two
                      separate rating scales. */}
                  {(p.singlesPlayed > 0 && p.doublesPlayed > 0) && (
                    <div style={{fontSize:9*z, color:theme.sub, marginTop:2*z, fontWeight:600, whiteSpace:"nowrap"}}>
                      <span title={t("overview_singles")||"Singles"}>S {p.singlesGain >= 0 ? "+" : ""}{p.singlesGain.toFixed(2)}</span>
                      {" · "}
                      <span title={t("overview_doubles")||"Doubles"}>D {p.doublesGain >= 0 ? "+" : ""}{p.doublesGain.toFixed(2)}</span>
                    </div>
                  )}
                  <div style={{fontSize:10*z, color:theme.sub, marginTop:3*z, fontWeight:600}}>
                    {p.played}G · {p.wins}W
                  </div>
                </div>
              );
            })}
          </div>
        );
        return (
          <div style={{
            background: theme.card, border:`1px solid ${theme.border}`,
            borderRadius: 10*z, marginBottom: 8*z, overflow: "hidden"
          }}>
            <div style={{display:"flex", borderBottom:`1px solid ${theme.border}`}}>
              {TABS.map(tab => {
                const active = highlightTab === tab.id;
                return (
                  <button key={tab.id} onClick={() => setHighlightTab(tab.id)} style={{
                    flex:1, background:"transparent", border:"none", cursor:"pointer",
                    display:"flex", flexDirection:"column", alignItems:"center", gap:2*z,
                    padding:`${7*z}px ${4*z}px`, fontSize:9.5*z, fontWeight:700,
                    textTransform:"uppercase", letterSpacing:"0.4px",
                    color: active ? theme.accent : theme.sub,
                    borderBottom:`2px solid ${active ? theme.accent : "transparent"}`,
                    marginBottom:-1
                  }}>
                    <span style={{fontSize:14*z}}>{tab.icon}</span>
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div style={{padding:`${10*z}px ${12*z}px`}}>
              {highlightTab === "pow" && (
                <>
                  <div style={{display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:10*z}}>
                    <button onClick={() => setWeekOffset(o => o - 1)} disabled={!pow.canGoOlder}
                      style={{background:"transparent", border:"none", cursor: pow.canGoOlder ? "pointer" : "default", opacity: pow.canGoOlder ? 1 : 0.3, fontSize:14*z, color:theme.text, padding:`0 ${6*z}px`}}>‹</button>
                    <div style={{fontSize:10*z, color:theme.sub, textAlign:"center"}}>{pow.label}</div>
                    <button onClick={() => setWeekOffset(o => Math.min(0, o + 1))} disabled={weekOffset === 0}
                      style={{background:"transparent", border:"none", cursor: weekOffset === 0 ? "default" : "pointer", opacity: weekOffset === 0 ? 0.3 : 1, fontSize:14*z, color:theme.text, padding:`0 ${6*z}px`}}>›</button>
                  </div>
                  {pow.results.length === 0
                    ? <div style={{fontSize:11*z, color:theme.sub, textAlign:"center", padding:`${8*z}px 0`}}>{t("potm_no_data")||"Not enough recent activity."}</div>
                    : renderPodium(pow.results)}
                </>
              )}

              {highlightTab === "potm" && (
                <>
                  <div style={{display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:10*z}}>
                    <button onClick={() => setMonthOffset(o => o - 1)} disabled={!potm.canGoOlder}
                      style={{background:"transparent", border:"none", cursor: potm.canGoOlder ? "pointer" : "default", opacity: potm.canGoOlder ? 1 : 0.3, fontSize:14*z, color:theme.text, padding:`0 ${6*z}px`}}>‹</button>
                    <div style={{fontSize:10*z, color:theme.sub, textAlign:"center"}}>{potm.label}</div>
                    <button onClick={() => setMonthOffset(o => Math.min(0, o + 1))} disabled={monthOffset === 0}
                      style={{background:"transparent", border:"none", cursor: monthOffset === 0 ? "default" : "pointer", opacity: monthOffset === 0 ? 0.3 : 1, fontSize:14*z, color:theme.text, padding:`0 ${6*z}px`}}>›</button>
                  </div>
                  {potm.results.length === 0
                    ? <div style={{fontSize:11*z, color:theme.sub, textAlign:"center", padding:`${8*z}px 0`}}>{t("potm_no_data")||"Not enough recent activity."}</div>
                    : renderPodium(potm.results)}
                </>
              )}
            </div>
          </div>
        );
      })()}

      {/* Single Filter Row — Rankings/Roster + Doubles/Singles */}
      <div style={{display:"flex", alignItems:"stretch", gap:6*z, marginBottom:12*z}}>
        <button
          style={{...S.btnSecondary, flex:1, minWidth:0, marginTop:0, padding:`${8*z}px ${4*z}px`, fontSize:Math.min(11.5*z, 13), whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", ...(view==="rank"?S.toggleOn:{})}}
          onClick={() => setView("rank")}
        >🏆 {t("rankings")}</button>
        <button
          style={{...S.btnSecondary, flex:1, minWidth:0, marginTop:0, padding:`${8*z}px ${4*z}px`, fontSize:Math.min(11.5*z, 13), whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", ...(view==="roster"?S.toggleOn:{})}}
          onClick={() => setView("roster")}
        >
          <span style={{ filter: theme.invert ? "drop-shadow(0px 0px 2px rgba(255,255,255,0.4)) brightness(1.3)" : "none", marginRight: 3*z }}>👥</span>
          {t("roster")}
        </button>
        <div style={{width:1, background:theme.border, margin:`${4*z}px 0`, flexShrink:0}} />
        <button
          style={{...S.btnSecondary, flex:1, minWidth:0, marginTop:0, padding:`${8*z}px ${4*z}px`, fontSize:Math.min(11.5*z, 13), whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", ...(format==="doubles"?S.toggleOn:{})}}
          onClick={() => { set({leaderboardFormat:"doubles"}); if (view !== "rank") setView("rank"); }}
        >{t("overview_doubles")}</button>
        <button
          style={{...S.btnSecondary, flex:1, minWidth:0, marginTop:0, padding:`${8*z}px ${4*z}px`, fontSize:Math.min(11.5*z, 13), whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", ...(format==="singles"?S.toggleOn:{})}}
          onClick={() => { set({leaderboardFormat:"singles"}); if (view !== "rank") setView("rank"); }}
        >{t("overview_singles")}</button>
      </div>

      {view === "rank" ? (
        <>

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
                  const confidenceFilterEnabled = state?.rankingsConfidenceFilterEnabled === true;
                  const favoredIds = state?.favoredPlayerIds || [];
                  const visiblePlayers = starredOnly ? players.filter(p => favoredIds.includes(p.id)) : players;
                  if (starredOnly && visiblePlayers.length === 0) {
                    return <Empty text={t("no_starred_players")||"You haven't starred any players yet — star some in Roster to use this filter."} theme={theme}/>;
                  }
                  // Compute 1..N rank numbers on the exact same visible set that
                  // getPlayerRank uses (active + confident when toggle is on) so
                  // Dashboard and Profile always agree with no gaps — even when
                  // Starred Only is active.
                  const rankById = new Map();
                  let nextRank = 1;
                  players.forEach(p => {
                    const active = isPlayerActive(p, format, inactivityDays, minGames, rankingsFilterEnabled);
                    const confident = isPlayerConfidentlyRanked(p, format, confidenceFilterEnabled);
                    if (active && confident) {
                      rankById.set(p.id, nextRank++);
                    }
                  });
                  const activePlayers = [], hiddenPlayers = [];
                  visiblePlayers.forEach((p) => {
                    const rank = rankById.get(p.id) ?? null;
                    if (rank != null) activePlayers.push({ p, rank });
                    else hiddenPlayers.push({ p, rank: null });
                  });
                  const hiddenNoteTemplate = confidenceFilterEnabled
                    ? (t("ranking_filter_note_conf") || "{count} player(s) hidden — inactive ({days}+ days), fewer than {games} games, or below High confidence. Admin can change this in Settings.")
                    : (t("ranking_filter_note") || "{count} player(s) hidden — not active within the last {days} days, or fewer than {games} games played. Admin can change this in Settings.");
                  return (
                    <>
                      {activePlayers.map(({p, rank}) => (
                        <LeaderboardRow key={p.id} player={p} rank={rank} onClick={()=>nav("profile",{profileId:p.id})} theme={theme} format={format}/>
                      ))}
                      {hiddenPlayers.length > 0 && (
                        <>
                          <div style={{fontSize:10*z, color:theme.sub, padding:`${8*z}px 0 0`, borderTop:`1px solid ${theme.border}`, marginTop:4*z, lineHeight:1.5}}>
                            {hiddenNoteTemplate
                              .replace("{count}", hiddenPlayers.length)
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
                              : `${t("show_inactive_players")||"Show inactive players"} (${hiddenPlayers.length})`}
                          </button>
                          {showInactive && hiddenPlayers.map(({p}) => (
                            <LeaderboardRow key={p.id} player={p} rank={null} onClick={()=>nav("profile",{profileId:p.id})} theme={theme} format={format} dimmed/>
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