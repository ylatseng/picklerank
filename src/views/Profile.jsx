import React, { useMemo, useState } from 'react';
import { t, fmtDate, ratingColor, ratingLabel, fmtDelta, ratingConfidence, computeVolatility, getRatingExtremes, getPlayerRank, getPlayerGoal, setPlayerGoal, performLogout, DEFAULT_RATING } from '../engine.js';
import { makeS } from '../styles.js';
import {
  Avatar, CollapsibleSec, AccordionRow, RadarChart, MatchCard, ConfirmInline,
  EditBaseRating, SynergyRow, Sparkline, MatchEditModal, Empty,
  NameEditor, AppearanceControls, QuickLogToggle, PinManager
} from '../components/Shared.jsx';

// ── Personal Goal sub-component ───────────────────────────────────────────────
// Must be a proper named component (not an IIFE) so React hook rules are satisfied.
function GoalSection({ player: p, user, setUser, theme }) {
  const S = makeS(theme);
  const z = theme.zoom || 1.0;
  const goal = getPlayerGoal(user, p.id);

  const [showForm, setShowForm] = useState(false);
  const [goalFormat, setGoalFormat] = useState(goal?.format || "doubles");
  const [goalTarget, setGoalTarget] = useState(goal?.targetRating || "");

  const currentRating = goalFormat === "singles" ? (p.ratingSingles || DEFAULT_RATING) : (p.ratingDoubles || DEFAULT_RATING);
  const target = parseFloat(goalTarget);
  const startRating = goal?.startRating || DEFAULT_RATING;
  const progress = goal
    ? Math.min(100, Math.max(0, ((currentRating - startRating) / ((goal.targetRating - startRating) || 1)) * 100))
    : 0;
  const reached = goal && currentRating >= goal.targetRating;
  const away = goal ? Math.max(0, goal.targetRating - currentRating).toFixed(3) : null;

  return (
    <CollapsibleSec title={t("goal_sec")} theme={theme} defaultOpen={false}>
      {goal && (
        <div style={{marginBottom:12*z}}>
          <div style={{display:"flex",justifyContent:"space-between",fontSize:11*z,marginBottom:4*z}}>
            <span style={{color:theme.sub}}>{t("goal_progress")} ({goal.format}): <strong style={{color:theme.accent}}>{goal.targetRating.toFixed(3)}</strong></span>
            {reached
              ? <span style={{color:"#f0c040",fontWeight:700}}>{t("goal_reached")}</span>
              : <span style={{color:theme.sub}}>{away} {t("goal_away")}</span>}
          </div>
          <div style={{height:8*z,background:theme.border,borderRadius:4*z,overflow:"hidden"}}>
            <div style={{width:`${progress}%`,height:"100%",background:reached?"#f0c040":theme.accent,borderRadius:4*z,transition:"width 0.6s"}}/>
          </div>
          <div style={{display:"flex",justifyContent:"space-between",fontSize:9*z,color:theme.sub,marginTop:2*z}}>
            <span>{startRating.toFixed(3)}</span>
            <span>{Math.round(progress)}%</span>
            <span>{goal.targetRating.toFixed(3)}</span>
          </div>
        </div>
      )}
      {!showForm && (
        <div style={{display:"flex",gap:8*z}}>
          <button style={{...S.btnSecondary,marginTop:0,flex:1,fontSize:11*z}} onClick={()=>setShowForm(true)}>
            {goal ? t("goal_set_target") : `+ ${t("goal_set_target")}`}
          </button>
          {goal && <button style={{...S.btnDanger,marginTop:0,fontSize:11*z}} onClick={()=>setPlayerGoal(setUser,p.id,null)}>{t("goal_clear")}</button>}
        </div>
      )}
      {showForm && (
        <div style={{display:"flex",flexDirection:"column",gap:8*z}}>
          <div style={{display:"flex",gap:8*z}}>
            <div style={{flex:1}}>
              <label style={S.label}>{t("goal_format_lbl")}</label>
              <select style={S.input} value={goalFormat} onChange={e=>setGoalFormat(e.target.value)}>
                <option value="doubles">{t("overview_doubles")}</option>
                <option value="singles">{t("overview_singles")}</option>
              </select>
            </div>
            <div style={{flex:1}}>
              <label style={S.label}>{t("goal_target_lbl")} (1.5–6.5)</label>
              <input style={S.input} type="text" inputMode="decimal"
                value={goalTarget} onChange={e=>setGoalTarget(e.target.value)}
                placeholder="e.g. 4.000"/>
            </div>
          </div>
          <div style={{display:"flex",gap:8*z}}>
            <button style={{...S.btnSecondary,marginTop:0}} onClick={()=>setShowForm(false)}>{t("cancel")}</button>
            <button style={{...S.btnPrimary,marginTop:0,flex:1}} onClick={()=>{
              if (!isNaN(target) && target >= 1.5 && target <= 6.5) {
                setPlayerGoal(setUser, p.id, { targetRating: target, format: goalFormat, startRating: currentRating });
                setShowForm(false);
              }
            }}>{t("goal_save")}</button>
          </div>
        </div>
      )}
    </CollapsibleSec>
  );
}

// ── Rating Records — Peak/Low for both formats, surfaced near the top of the
// page since these are exactly the numbers people want right away, instead
// of buried under the Sparkline charts further down. ───────────────────────
function RatingRecordsCard({ doublesHistory, singlesHistory, theme, z }) {
  const dExt = getRatingExtremes(doublesHistory);
  const sExt = getRatingExtremes(singlesHistory);
  const hasD = dExt && doublesHistory && doublesHistory.length >= 2;
  const hasS = sExt && singlesHistory && singlesHistory.length >= 2;
  if (!hasD && !hasS) return null;
  const cells = [];
  if (hasD) cells.push({ key:"dHigh", label:`${t("overview_doubles")} 🔺 ${t("record_high_lbl")||"Peak"}`, val:dExt.high.rating, date:dExt.high.date, color:"#50c878" });
  if (hasD) cells.push({ key:"dLow", label:`${t("overview_doubles")} 🔻 ${t("record_low_lbl")||"Low"}`, val:dExt.low.rating, date:dExt.low.date, color:"#e05050" });
  if (hasS) cells.push({ key:"sHigh", label:`${t("overview_singles")} 🔺 ${t("record_high_lbl")||"Peak"}`, val:sExt.high.rating, date:sExt.high.date, color:"#50c878" });
  if (hasS) cells.push({ key:"sLow", label:`${t("overview_singles")} 🔻 ${t("record_low_lbl")||"Low"}`, val:sExt.low.rating, date:sExt.low.date, color:"#e05050" });
  return (
    <CollapsibleSec title={t("rating_records_sec")||"📊 Rating Records"} theme={theme}>
      <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:8*z}}>
        {cells.map(c => (
          <div key={c.key} style={{background:theme.bg, border:`1px solid ${theme.border}`, borderRadius:8*z, padding:`${7*z}px ${9*z}px`}}>
            <div style={{fontSize:9*z, color:theme.sub, textTransform:"uppercase", letterSpacing:"0.4px"}}>{c.label}</div>
            <div style={{fontSize:15*z, fontWeight:800, color:c.color, marginTop:2*z}}>{c.val.toFixed(3)}</div>
            <div style={{fontSize:9*z, color:theme.sub, marginTop:1*z}}>{fmtDate(c.date)}</div>
          </div>
        ))}
      </div>
    </CollapsibleSec>
  );
}

export default function Profile({player:p,matches,players,nav,set,theme,isAdmin,user,setUser,state}) {
  const S=makeS(theme);
  const z = theme.zoom || 1.0;
  const myMatches=useMemo(()=>[...matches].filter(m=>m.teams?.flat().includes(p.id)).reverse(),[matches,p.id]);
  const getName=id=>players.find(x=>x.id===id)?.name??"?";
  const [editingMatch,setEditingMatch]=useState(null);
  const [pendingDeleteMatch,setPendingDeleteMatch]=useState(null);

  // This view doubles as both "your own Profile tab" and "drill into a
  // teammate's profile from Rankings/History" — the rank card, personal
  // settings, and logout below only make sense in the former case.
  const isOwnProfile = !!user?.myPlayerId && user.myPlayerId === p.id;
  const rankOpts = { inactivityDays: state?.inactivityDays || 60, minGames: state?.minGamesToShow || 0, filterEnabled: state?.rankingsFilterEnabled !== false, confidenceFilterEnabled: state?.rankingsConfidenceFilterEnabled === true };
  const doublesRank = isOwnProfile ? getPlayerRank(players, p.id, "doubles", rankOpts) : null;
  const singlesRank = isOwnProfile ? getPlayerRank(players, p.id, "singles", rankOpts) : null;

  function delMatch(match){
    // Move to trash (same pattern as History) — never hard-delete directly
    set(s => ({
      ...s,
      trash: [...(s.trash||[]), { id: match.id, type:'match', data: match, deletedAt: Date.now() }],
      matches: (s.matches||[]).filter(m => m.id !== match.id)
    }));
    setTimeout(()=>setPendingDeleteMatch(null),0);
  }

  function saveEditMatch(updated){
    set(s=>({...s, matches:(s.matches||[]).map(m=>m.id===updated.id?updated:m)}));
    setEditingMatch(null);
  }

  function share(m){
    const t1=m.teamNames?.t1||m.teams?.[0]?.map(getName).join(" & ")||"TBD";
    const t2=m.teamNames?.t2||m.teams?.[1]?.map(getName).join(" & ")||"TBD";
    const winner=m.winnerTeam===0?t1:t2;
    let txt=`🥒 PickleRanks Match\n📅 ${fmtDate(m.date)} · ${m.type}\n📍 ${m.venue||""}\n${t1} vs ${t2}\n`+(m.games||[]).map((g,i)=>`G${i+1}: ${g.a}–${g.b}`).join(" | ");
    txt+=`\n🏆 Winner: ${winner} (${m.team1Wins}–${m.team2Wins} games)`;
    if(navigator.share) navigator.share({title:"PickleRanks Match",text:txt});
    else { navigator.clipboard.writeText(txt); alert("Copied!"); }
  }
  
  const gamesPlayed = p.gamesPlayed || 0;
  const winPct = p.winPct || 0;
  const longestWinStreak = p.longestWinStreak || 0;
  const bestWinDelta = p.bestWinDelta || 0;
  const singlesConf = p.singlesConfidence ?? 0;
  const doublesConf = p.doublesConfidence ?? 0;

  // ─── Confidence colour helper ──────────────────────────────────────────────
  const confColor = c => c >= 75 ? "#50c878" : c >= 45 ? "#f0a830" : "#e05050";
  const confLabel = c => c >= 75 ? (t("conf_high") || "High") : c >= 45 ? (t("conf_medium") || "Medium") : (t("conf_low") || "Low");

  const ALL_BADGES = [
    { id: 'centurion', icon:"🎖️", label:t("badge_centurion") || "Centurion", earned: gamesPlayed >= 100, progress: `${gamesPlayed}/100` },
    { id: 'ironman', icon:"🛡️", label:t("badge_ironman") || "Ironman", earned: gamesPlayed >= 50, progress: `${gamesPlayed}/50` },
    { id: 'streaker', icon:"🌋", label:t("badge_streaker") || "On Fire", earned: longestWinStreak >= 5, progress: `${longestWinStreak}/5` },
    { id: 'sharp', icon:"🎯", label:t("badge_sharp") || "Sharpshooter", earned: winPct >= 60 && gamesPlayed >= 10, progress: gamesPlayed < 10 ? `${gamesPlayed}/10` : `${winPct}%` },
    { id: 'slayer', icon:"🗡️", label:t("badge_slayer") || "Giant Slayer", earned: bestWinDelta >= 0.3, progress: `+${bestWinDelta.toFixed(2)}/0.30` }
  ];

  const provS = ((p.ratingHistorySingles?.length || 1) - 1) < 5;
  const provD = ((p.ratingHistoryDoubles?.length || 1) - 1) < 5;

  // ─── Fun Stats Calculator ───────────────────────────────────────────────────
  const funStats = useMemo(() => {
    const partners = {};
    const opponents = {};

    myMatches.forEach(m => {
      const myTeamIdx = m.teams?.[0]?.includes(p.id) ? 0 : (m.teams?.[1]?.includes(p.id) ? 1 : -1);
      if (myTeamIdx === -1) return;
      const oppTeamIdx = myTeamIdx === 0 ? 1 : 0;
      const won = m.winnerTeam === myTeamIdx;

      // Partners
      m.teams[myTeamIdx].forEach(pid => {
        if (pid !== p.id) {
          if (!partners[pid]) partners[pid] = { w: 0, l: 0 };
          if (won) partners[pid].w++; else partners[pid].l++;
        }
      });

      // Opponents
      m.teams[oppTeamIdx].forEach(pid => {
        if (!opponents[pid]) opponents[pid] = { w: 0, l: 0 };
        if (won) opponents[pid].w++; else opponents[pid].l++;
      });
    });

    let bestPartner = null, maxP = -1;
    Object.entries(partners).forEach(([pid, s]) => {
      const t = s.w + s.l;
      if (t >= 2) { // Min 2 matches to be considered a Best Partner
        const wr = s.w / t;
        if (wr > maxP || (wr === maxP && s.w > (partners[bestPartner?.pid]?.w || 0))) {
          maxP = wr; bestPartner = { pid, pct: wr, record: `${s.w}W - ${s.l}L` };
        }
      }
    });

    let nemesis = null, maxL = 0;
    Object.entries(opponents).forEach(([pid, s]) => {
      if (s.l > maxL) { maxL = s.l; nemesis = { pid, pct: s.l / (s.w + s.l), record: `${s.w}W - ${s.l}L` }; }
    });

    let pigeon = null, maxW = 0;
    Object.entries(opponents).forEach(([pid, s]) => {
      if (s.w > maxW) { maxW = s.w; pigeon = { pid, pct: s.w / (s.w + s.l), record: `${s.w}W - ${s.l}L` }; }
    });

    return { bestPartner, nemesis, pigeon };
  }, [myMatches, p.id]);

  return (
    <div style={S.view}>
      {editingMatch&&(
        <MatchEditModal match={editingMatch} players={players} onSave={saveEditMatch} onClose={()=>setEditingMatch(null)} theme={theme}/>
      )}

      <CollapsibleSec title={t("profile_card_lbl")||"Profile"} theme={theme}>
        <div style={{display:"flex",alignItems:"flex-start",gap:14*z,marginBottom:16*z}}>
          <Avatar name={p.name} url={p.avatar} size={60}/>
          <div style={{flex:1, minWidth:0}}>
            <div style={{display:"flex", alignItems:"flex-start", justifyContent:"space-between", gap:8*z}}>
              <div style={{fontSize:22*z,fontWeight:800,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:"100%"}}>{p.name}</div>
              {/* Logout — pinned here (always-open, top of page) instead of
                  buried below ~14 collapsible cards at the bottom. */}
              {isOwnProfile && (
                <button
                  onClick={() => performLogout(setUser, nav)}
                  style={{
                    background:"transparent", border:"none", cursor:"pointer", flexShrink:0,
                    display:"flex", alignItems:"center", gap:3*z,
                    fontSize:11*z, fontWeight:700, color:"#e05050", padding:`${2*z}px 0`
                  }}>
                  🚪 {t("logout_btn")}
                </button>
              )}
            </div>

            {/* Doubles rating + confidence */}
            <div style={{display:"flex", gap:6*z, marginTop:6*z, alignItems:"center"}}>
              <span style={{fontSize:11*z, padding:"2px 6px", background:theme.bg, border:`1px solid ${theme.border}`, borderRadius:6*z, fontWeight:600}}>
                {t("overview_doubles")}: <strong style={{color:theme.accent}}>{(p.ratingDoubles||3).toFixed(3)}</strong>
                <span style={{fontSize:9*z, color:theme.sub}}> ({provD ? t("provisional_status") : t("verified_status")})</span>
              </span>
            </div>
            <div style={{display:"flex", alignItems:"center", gap:6*z, marginTop:3*z, marginLeft:2*z}}>
              <div style={{flex:1, maxWidth:140*z, height:5*z, background:theme.border, borderRadius:3*z, overflow:"hidden"}}>
                <div style={{width:`${doublesConf}%`, height:"100%", background:confColor(doublesConf), borderRadius:3*z, transition:"width 0.4s"}}/>
              </div>
              <span style={{fontSize:10*z, color:confColor(doublesConf), fontWeight:700}}>{doublesConf}%</span>
              <span title="Rating Confidence" style={{fontSize:9*z, color:theme.sub}}>📊 · {confLabel(doublesConf)}</span>
            </div>

            {/* Singles rating + confidence */}
            <div style={{display:"flex", gap:6*z, marginTop:6*z, alignItems:"center"}}>
              <span style={{fontSize:11*z, padding:"2px 6px", background:theme.bg, border:`1px solid ${theme.border}`, borderRadius:6*z, fontWeight:600}}>
                {t("overview_singles")}: <strong style={{color:theme.accent}}>{(p.ratingSingles||3).toFixed(3)}</strong>
                <span style={{fontSize:9*z, color:theme.sub}}> ({provS ? t("provisional_status") : t("verified_status")})</span>
              </span>
            </div>
            <div style={{display:"flex", alignItems:"center", gap:6*z, marginTop:3*z, marginLeft:2*z}}>
              <div style={{flex:1, maxWidth:140*z, height:5*z, background:theme.border, borderRadius:3*z, overflow:"hidden"}}>
                <div style={{width:`${singlesConf}%`, height:"100%", background:confColor(singlesConf), borderRadius:3*z, transition:"width 0.4s"}}/>
              </div>
              <span style={{fontSize:10*z, color:confColor(singlesConf), fontWeight:700}}>{singlesConf}%</span>
              <span title="Rating Confidence" style={{fontSize:9*z, color:theme.sub}}>📊 · {confLabel(singlesConf)}</span>
            </div>
          </div>
        </div>
        {/* Stats grid — CSS Grid with explicit columns scales cleanly at any zoom.
            3 columns on normal width, drops to 2 on very narrow screens. */}
        <div style={{display:"grid", gridTemplateColumns:"repeat(3, 1fr)", gap:8*z}}>
          {[[t("stat_matches"),gamesPlayed],[t("stat_wins"),p.wins||0],[t("stat_losses"),p.losses||0],
            [t("stat_win_pct"),p.winPct!==null?`${p.winPct}%`:"—"],
            [t("stat_pt_win_pct") || "🎯 Pt Win%", p.ptWinPct !== null ? `${p.ptWinPct}%` : "—"],
            [p.streakType==="W"?t("stat_w_streak"):t("stat_l_streak"),p.streak||0]].map(([label,val])=>(
            <div key={label} style={{
              background: theme.bg, border: `1px solid ${theme.border}`,
              borderRadius: 12*z, padding: `${10*z}px ${4*z}px`,
              display: "flex", flexDirection: "column", alignItems: "center",
              gap: 2*z, minWidth: 0, overflow: "hidden"
            }}>
              <div style={{fontSize:10*z, color:theme.sub, textAlign:"center", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", maxWidth:"100%"}}>{label}</div>
              <div style={{fontSize:16*z, fontWeight:800, textAlign:"center"}}>{val}</div>
            </div>
          ))}
        </div>
      </CollapsibleSec>

      {/* ── PERSONAL RECORDS — longest win / loss streaks, overall + per
          format. Sits right under the Profile card's Win% row. ──────────── */}
      {gamesPlayed > 0 && (
        <CollapsibleSec title={t("personal_records_sec") || "🔥 Personal Records"} theme={theme} defaultOpen={false}>
          <div style={{fontSize:11*z, color:theme.sub, marginBottom:12*z}}>
            {t("personal_records_desc") || "Longest runs of consecutive match wins and losses, all-time."}
          </div>
          <div style={{display:"grid", gridTemplateColumns:"1fr auto auto", columnGap:16*z, rowGap:10*z, alignItems:"center"}}>
            <span/>
            <span style={{fontSize:10*z, color:theme.sub, fontWeight:700, textAlign:"right", textTransform:"uppercase", letterSpacing:"0.4px"}}>🔥 {t("longest_win_streak_lbl") || "Win"}</span>
            <span style={{fontSize:10*z, color:theme.sub, fontWeight:700, textAlign:"right", textTransform:"uppercase", letterSpacing:"0.4px"}}>🧊 {t("longest_loss_streak_lbl") || "Loss"}</span>
            {[
              { key:"o", label:t("record_overall_lbl") || "Overall", show:true, w:p.longestWinStreak||0, l:p.longestLossStreak||0 },
              { key:"d", label:t("overview_doubles") || "Doubles", show:(p.doublesPlayed||0) > 0, w:p.longestWinStreakDoubles||0, l:p.longestLossStreakDoubles||0 },
              { key:"s", label:t("overview_singles") || "Singles", show:(p.singlesPlayed||0) > 0, w:p.longestWinStreakSingles||0, l:p.longestLossStreakSingles||0 },
            ].filter(r => r.show).map(r => (
              <React.Fragment key={r.key}>
                <span style={{fontSize:12*z, color:theme.text, fontWeight:600, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap"}}>{r.label}</span>
                <span style={{fontSize:16*z, fontWeight:800, color:"#50c878", textAlign:"right", fontVariantNumeric:"tabular-nums"}}>{r.w}</span>
                <span style={{fontSize:16*z, fontWeight:800, color:"#e05050", textAlign:"right", fontVariantNumeric:"tabular-nums"}}>{r.l}</span>
              </React.Fragment>
            ))}
          </div>
        </CollapsibleSec>
      )}

      {/* ── YOUR RANK — only meaningful on your own profile ──────────────── */}
      {isOwnProfile && (
        <CollapsibleSec title={t("your_rank_sec")||"🏆 Your Rank"} theme={theme}>
          <div style={{display:"flex", gap:8*z}}>
            {[
              { rank: doublesRank, label: t("overview_doubles"), rating: p.ratingDoubles, played: p.doublesPlayed },
              { rank: singlesRank, label: t("overview_singles"), rating: p.ratingSingles, played: p.singlesPlayed },
            ].map(r => (
              <div key={r.label} style={{flex:1, background:theme.bg, border:`1px solid ${theme.border}`, borderRadius:10*z, padding:`${9*z}px ${8*z}px`, textAlign:"center"}}>
                <div style={{fontSize:19*z, fontWeight:800, color:"#f0c040", fontVariantNumeric:"tabular-nums"}}>
                  {(r.played||0) === 0 ? "—" : r.rank ? `#${r.rank}` : (t("rank_hidden")||"Hidden")}
                </div>
                <div style={{fontSize:9*z, color:theme.sub, textTransform:"uppercase", letterSpacing:"0.4px", marginTop:2*z}}>{r.label}</div>
                <div style={{fontSize:10*z, color:theme.accent, fontWeight:700, marginTop:1*z}}>{(r.rating||3).toFixed(3)}</div>
              </div>
            ))}
          </div>
        </CollapsibleSec>
      )}

      {/* ── RATING RECORDS — Peak/Low, right after Your Rank since both
          answer "where do I stand" ──────────────────────────────────────── */}
      <RatingRecordsCard doublesHistory={p.ratingHistoryDoubles} singlesHistory={p.ratingHistorySingles} theme={theme} z={z}/>

      {/* ── QUICK LOG TOGGLE — reachable here and via the ⚡ icon in the header
          on every screen — same toggle either way. ── */}
      {isOwnProfile && (
        <CollapsibleSec title={t("quick_log_floater")||"⚡ Quick Log Button"} theme={theme}>
          <QuickLogToggle user={user} setUser={setUser} theme={theme}/>
        </CollapsibleSec>
      )}

      {/* ── MY SETTINGS — moved up here (was buried near the bottom) since
          it's the single most-visited card on your own profile. Reuses the
          exact same components Settings.jsx uses for these, so changing your
          language/theme/PIN here and there can never drift. ── */}
      {isOwnProfile && (
        <CollapsibleSec title={t("my_settings_sec")||"⚙️ My Settings"} theme={theme} defaultOpen={false}>
          <NameEditor player={p} myPlayerId={user.myPlayerId} theme={theme} setShared={set}/>
          <div style={{borderTop:`1px solid ${theme.border}`, margin:`${14*z}px 0`}}/>
          <AppearanceControls user={user} setUser={setUser} theme={theme} player={p} setShared={set}/>
          <div style={{borderTop:`1px solid ${theme.border}`, margin:`${14*z}px 0`}}/>
          <PinManager player={p} hasPIN={!!p.pin} theme={theme} onSave={(newPin) => {
            set(s => ({ ...s, players: (s.players||[]).map(pl => pl.id === p.id ? { ...pl, pin: newPin || null } : pl) }));
          }}/>
        </CollapsibleSec>
      )}

      {/* ── PERFORMANCE — merges the Radar, Point Win %, both Rating Trend
          sparklines, and Rating Volatility into one card (was 5 separate
          bordered cards). Each stays individually expandable. ── */}
      <CollapsibleSec title={t("performance_sec")||"📊 Performance"} theme={theme} defaultOpen={false}>
        <AccordionRow icon="👤" title={t("performance_profile")} theme={theme}>
          <RadarChart player={p} theme={theme} />
        </AccordionRow>

        {(p.ptWinPct !== null) && (
          <AccordionRow icon="🎯" title={t("pt_win_pct_sec") || "Point Win %"} theme={theme}>
            <div style={{fontSize:11*z, color:theme.sub, marginBottom:10*z}}>{t("pt_win_pct_desc") || "Points won vs total points played. 50% = perfectly even; elite players typically hold 54–58%."}</div>
            {[
              { label: t("overview_total_matches") || "Overall", pct: p.ptWinPct, played: gamesPlayed },
              { label: t("overview_doubles"), pct: p.doublesPtWinPct, played: p.doublesPlayed },
              { label: t("overview_singles"), pct: p.singlesPtWinPct, played: p.singlesPlayed },
            ].map(({ label, pct, played }) => pct === null ? null : (
              <div key={label} style={{marginBottom:10*z}}>
                <div style={{display:"flex", justifyContent:"space-between", fontSize:11*z, marginBottom:3*z}}>
                  <span style={{color:theme.text, fontWeight:600}}>{label}</span>
                  <span style={{color: pct >= 50 ? "#50c878" : "#e05050", fontWeight:700}}>{pct}% <span style={{color:theme.sub, fontWeight:400}}>({played} {t("stat_matches") || "matches"})</span></span>
                </div>
                <div style={{height:7*z, background:theme.border, borderRadius:4*z, overflow:"hidden", position:"relative"}}>
                  {/* 50% marker */}
                  <div style={{position:"absolute", left:"50%", top:0, width:1, height:"100%", background:theme.sub, opacity:0.5, zIndex:1}}/>
                  <div style={{width:`${Math.min(100,pct)}%`, height:"100%", background: pct >= 50 ? "#50c878" : "#e05050", borderRadius:4*z, transition:"width 0.4s"}}/>
                </div>
              </div>
            ))}
          </AccordionRow>
        )}

        <AccordionRow icon="📈" title={`${t("rating_history_sec")} (${t("overview_doubles")})`} theme={theme}>
          <Sparkline history={p.ratingHistoryDoubles} width={320} height={60} theme={theme}/>
        </AccordionRow>
        <AccordionRow icon="📈" title={`${t("rating_history_sec")} (${t("overview_singles")})`} theme={theme}>
          <Sparkline history={p.ratingHistorySingles} width={320} height={60} theme={theme}/>
        </AccordionRow>

        {(() => {
          const dVol = computeVolatility(p.ratingHistoryDoubles);
          const sVol = computeVolatility(p.ratingHistorySingles);
          if (dVol === null && sVol === null) return null;
          const volLabel = v => v < 0.02 ? t("volatility_low") : v < 0.05 ? t("volatility_med") : t("volatility_high");
          const volColor = v => v < 0.02 ? "#50c878" : v < 0.05 ? "#f0a830" : "#e05050";
          const VolBar = ({ vol, label }) => vol === null ? null : (
            <div style={{marginBottom:8*z}}>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:11*z,marginBottom:3*z}}>
                <span style={{color:theme.sub}}>{label}</span>
                <span style={{color:volColor(vol),fontWeight:700}}>{volLabel(vol)} ({vol.toFixed(3)})</span>
              </div>
              <div style={{height:6*z,background:theme.border,borderRadius:3*z,overflow:"hidden"}}>
                <div style={{width:`${Math.min(100, vol / 0.08 * 100)}%`,height:"100%",background:volColor(vol),borderRadius:3*z,transition:"width 0.4s"}}/>
              </div>
            </div>
          );
          return (
            <AccordionRow icon="📉" title={t("volatility_sec")} theme={theme}>
              <div style={{fontSize:11*z,color:theme.sub,marginBottom:10*z}}>{t("volatility_desc")}</div>
              <VolBar vol={dVol} label={t("overview_doubles")} />
              <VolBar vol={sVol} label={t("overview_singles")} />
            </AccordionRow>
          );
        })()}
      </CollapsibleSec>

      {/* ── FUN & ACHIEVEMENTS — merges Fun Stats + Achievements into one card ── */}
      <CollapsibleSec title={t("fun_achievements_sec")||"🎉 Fun & Achievements"} theme={theme} defaultOpen={false}>
        <AccordionRow icon="🎉" title={t("fun_stats_sec")} theme={theme}>
          {!funStats.bestPartner && !funStats.nemesis && !funStats.pigeon ? (
             <div style={{fontSize:12*z, color:theme.sub, textAlign:"center", padding:"10px 0"}}>
               {t("unlock_fun_stats")} <br/><span style={{fontSize: 10*z}}>{t("requires_min_games")}</span>
             </div>
          ) : (
             <div style={{display:"flex", flexDirection:"column", gap: 0}}>
               {funStats.bestPartner && <SynergyRow icon="👯" title={t("best_partner") || "Best Partner"} pid={funStats.bestPartner.pid} pct={funStats.bestPartner.pct} color="#50c878" theme={theme} getName={getName} record={funStats.bestPartner.record} />}
               {funStats.nemesis && <SynergyRow icon="👹" title={t("nemesis") || "Nemesis"} pid={funStats.nemesis.pid} pct={funStats.nemesis.pct} subText="Loss Rate" color="#e05050" theme={theme} getName={getName} record={funStats.nemesis.record} />}
               {funStats.pigeon && <SynergyRow icon="🐦" title={t("pigeon") || "Pigeon"} pid={funStats.pigeon.pid} pct={funStats.pigeon.pct} color="#40a0e0" theme={theme} getName={getName} record={funStats.pigeon.record} />}
             </div>
          )}
        </AccordionRow>

        <AccordionRow icon="🎖️" title={t("badges_sec")} theme={theme}>
          <div style={{display:"flex", gap:8*z, flexWrap:"wrap"}}>
            {ALL_BADGES.map(b => (
              <div key={b.label} className={b.earned ? "badge-earned" : "badge-locked"} style={{display:"flex", flexDirection:"column", alignItems:"flex-start", gap:2*z, background:theme.bg, border:`1px solid ${theme.border}`, padding:`${6*z}px ${8*z}px`, borderRadius:8*z, flex:"1 1 45%"}}>
                <div style={{display:"flex", alignItems:"center", gap:6*z}}>
                  <span style={{fontSize:16*z}}>{b.icon}</span>
                  <span style={{fontSize:11*z, fontWeight:600, color:theme.text}}>{b.label}</span>
                </div>
                {!b.earned && <div style={{fontSize:9*z, color:theme.sub, marginLeft:22*z}}>{b.progress}</div>}
              </div>
            ))}
          </div>
        </AccordionRow>
      </CollapsibleSec>

      {/* ── PERSONAL GOAL — kept standalone; it's an input form, not a
          read-only stat, so it didn't fit cleanly inside Performance. ── */}
      {(isAdmin || user?.myPlayerId === p.id) && (
        <GoalSection player={p} user={user} setUser={setUser} theme={theme} />
      )}

      {/* ── ADMIN TOOLS — merges Starting/Base Rating + Admin Role Grant into
          one card, admin only. Regular users cannot alter their own ratings
          as that would allow gaming the system. ── */}
      {isAdmin && (
        <CollapsibleSec title={t("admin_tools_sec")||"🔑 Admin Tools"} theme={theme} defaultOpen={false}>
          <AccordionRow icon="🎯" title={t("base_rating_sec")||"Starting / Base Rating"} theme={theme}>
            <EditBaseRating player={p} set={set} theme={theme} bare/>
          </AccordionRow>
          <AccordionRow icon="🔑" title={t("admin_role_title")||"Admin Role"} theme={theme}>
            <div style={{fontSize:12*z, color:theme.sub, marginBottom:12*z}}>
              {t("admin_role_desc")||"When enabled, this player will receive full admin access automatically after verifying their PIN."}
            </div>
            <div style={{display:"flex", justifyContent:"space-between", alignItems:"center"}}>
              <div>
                <div style={{fontSize:13*z, fontWeight:700, color: p.isAdminPlayer ? theme.accent : theme.text}}>
                  {p.isAdminPlayer ? (t("admin_granted")||"✅ Admin access granted") : (t("admin_regular")||"Regular player")}
                </div>
                <div style={{fontSize:11*z, color:theme.sub, marginTop:2*z}}>
                  {p.isAdminPlayer ? (t("admin_login_admin")||"Logs in with PIN → gets admin access") : (t("admin_login_regular")||"Logs in with PIN → regular access")}
                </div>
              </div>
              <button
                onClick={() => set(s => ({
                  ...s,
                  players: (s.players || []).map(pl => pl.id === p.id ? {...pl, isAdminPlayer: !pl.isAdminPlayer} : pl)
                }))}
                style={{
                  padding:`${8*z}px ${16*z}px`, borderRadius:8*z, fontSize:12*z, fontWeight:700,
                  cursor:"pointer", border:`1px solid ${p.isAdminPlayer ? "#e05050" : theme.accent}`,
                  background:"transparent", color: p.isAdminPlayer ? "#e05050" : theme.accent,
                  flexShrink: 0
                }}>
                {p.isAdminPlayer ? (t("revoke_admin")||"Revoke Admin") : (t("grant_admin")||"Grant Admin")}
              </button>
            </div>
          </AccordionRow>
        </CollapsibleSec>
      )}

      <CollapsibleSec title={`${t("recent_matches")} (${Math.min(myMatches.length, 5)} of ${myMatches.length})`} theme={theme} defaultOpen={false}>
        {myMatches.slice(0,5).map(m => {
          // Regular users can edit matches they played in, but ONLY admin can delete
          const isParticipant = user?.myPlayerId && m.teams?.flat()?.includes(user?.myPlayerId);
          const canEditMatch = isAdmin || isParticipant;
          const canDeleteMatch = isAdmin;

          return (
            <React.Fragment key={m.id}>
              <MatchCard match={m} players={players} theme={theme} isAdmin={canEditMatch} highlightPlayerId={p.id}
                onEdit={canEditMatch ? setEditingMatch : undefined} onShare={share} onDelete={canDeleteMatch ? () => setPendingDeleteMatch(m.id) : undefined} />
              {pendingDeleteMatch===m.id&&(
                <ConfirmInline msg={t("delete_match_q")} note={t("ratings_recalculated")}
                  onConfirm={()=>delMatch(m)} onCancel={()=>setPendingDeleteMatch(null)} theme={theme}/>
              )}
            </React.Fragment>
          );
        })}
        {myMatches.length===0&&<Empty text={t("no_matches")} theme={theme}/>}
        {myMatches.length > 5 && (
          <button
            onClick={() => nav("history", { historyPlayerId: p.id })}
            style={{
              marginTop: 12*z, width:"100%", padding:`${8*z}px`,
              background:"transparent", border:`1px solid ${theme.border}`,
              borderRadius:8*z, color:theme.accent, fontSize:12*z,
              fontWeight:700, cursor:"pointer"
            }}>
            {t("view_all_matches_link").replace("{n}", myMatches.length) || `View all ${myMatches.length} matches in History →`}
          </button>
        )}
      </CollapsibleSec>

      {/* ── LEGENDS & GROUP STATS — slim link rows, own profile only ── */}
      {isOwnProfile && (
        <>
          <div onClick={() => nav("legends")} style={{
            display:"flex", alignItems:"center", justifyContent:"space-between", cursor:"pointer",
            background:theme.card, border:`1px solid ${theme.border}`, borderRadius:12*z,
            padding:`${12*z}px ${14*z}px`, marginBottom:10*z
          }}>
            <span style={{fontSize:13*z, fontWeight:700, color:theme.text}}>ℹ️ {t("legends")||"Legends"}</span>
            <span style={{color:theme.sub}}>→</span>
          </div>
          <div onClick={() => nav("stats")} style={{
            display:"flex", alignItems:"center", justifyContent:"space-between", cursor:"pointer",
            background:theme.card, border:`1px solid ${theme.border}`, borderRadius:12*z,
            padding:`${12*z}px ${14*z}px`, marginBottom:10*z
          }}>
            <span style={{fontSize:13*z, fontWeight:700, color:theme.text}}>📊 {t("stats")||"Group Stats"}</span>
            <span style={{color:theme.sub}}>→</span>
          </div>
        </>
      )}

      {/* ── ADMIN SETTINGS — page-ending action, own profile only. Settings is
          no longer a bottom-nav tab; this is now the only way a linked Admin
          reaches Rankings Settings, Login Activity, Branding, Backup/Restore,
          and the Danger Zone. (Logout itself now lives at the top of the
          Profile card above, next to the name — no scrolling required.) ── */}
      {isOwnProfile && isAdmin && (
        <div onClick={() => nav("settings")} style={{
          display:"flex", alignItems:"center", justifyContent:"space-between", cursor:"pointer",
          background:"#e0505011", border:"1px solid #e0505044", borderRadius:12*z,
          padding:`${12*z}px ${14*z}px`, marginBottom:10*z
        }}>
          <span style={{fontSize:13*z, fontWeight:700, color:"#e08080"}}>🔐 {t("admin_settings_link")||"Admin Settings"}</span>
          <span style={{color:"#e08080"}}>→</span>
        </div>
      )}
    </div>
  );
}