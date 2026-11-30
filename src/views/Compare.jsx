import React, { useState, useMemo } from 'react';
import { t, calcExpected, ratingColor, ratingLabel, fmtDate, fmtDelta, sortOptionsAlpha, initials, getRatingExtremes } from '../engine.js';
import { makeS } from '../styles.js';
import { CollapsibleSec, Sel, PlayerPicker, Avatar, Err } from '../components/Shared.jsx';
import { MatchesSubNav } from '../components/Navigation.jsx';
import { dynamicKFactor } from '../engine.js';

export default function Compare({players,matches,compareIds,set,nav,theme,state,user}) {
  const S=makeS(theme);
  const z = theme.zoom || 1.0;
  const [format, setFormat] = useState("doubles");
  
  const [t1p1, setT1p1] = useState(compareIds?.[0] || user?.myPlayerId || "");
  const [t2p1, setT2p1] = useState(compareIds?.[1]||"");
  const [t1p2, setT1p2] = useState("");
  const [t2p2, setT2p2] = useState("");
  const [expandedH2hKey, setExpandedH2hKey] = useState(null);
  const h2hKey = `${format}|${t1p1}|${t1p2}|${t2p1}|${t2p2}`;
  const showAllH2h = expandedH2hKey === h2hKey;

  // Dynamic Duplicate Check & Ready State
  const ids = format === "singles" ? [t1p1, t2p1] : [t1p1, t1p2, t2p1, t2p2];
  const filledIds = ids.filter(Boolean);
  const hasDupes = new Set(filledIds).size < filledIds.length;
  const isReady = (format === "singles" ? filledIds.length === 2 : filledIds.length === 4) && !hasDupes;

  const p1 = players.find(p=>p.id===t1p1);
  const p2 = players.find(p=>p.id===t2p1);
  const p3 = players.find(p=>p.id===t1p2);
  const p4 = players.find(p=>p.id===t2p2);

  const h2h = useMemo(() => {
    if (!isReady) return null;
    let shared = [];
    
    // Safely parse matches to completely prevent the "Blank Screen" array crash
    if (format === "singles") {
        shared = matches.filter(m => m.type === "singles" && m.teams?.length === 2 && Array.isArray(m.teams[0]) && Array.isArray(m.teams[1]) &&
            ((m.teams[0].includes(t1p1) && m.teams[1].includes(t2p1)) || (m.teams[1].includes(t1p1) && m.teams[0].includes(t2p1)))
        );
    } else {
        shared = matches.filter(m => m.type === "doubles" && m.teams?.length === 2 && Array.isArray(m.teams[0]) && Array.isArray(m.teams[1]) &&
            ((m.teams[0].includes(t1p1) && m.teams[0].includes(t1p2) && m.teams[1].includes(t2p1) && m.teams[1].includes(t2p2)) ||
             (m.teams[1].includes(t1p1) && m.teams[1].includes(t1p2) && m.teams[0].includes(t2p1) && m.teams[0].includes(t2p2)))
        );
    }

    let t1w = 0, t2w = 0;
    const results = shared.map(m => {
        const isT1Team0 = m.teams[0].includes(t1p1);
        const won = m.winnerTeam === (isT1Team0 ? 0 : 1);
        if (won) t1w++; else t2w++;
        return { ...m, t1won: won };
    });

    return { matches: results.reverse(), t1w, t2w, total: shared.length };
  }, [format, t1p1, t2p1, t1p2, t2p2, matches, isReady]);

  const _todayIds = (() => { try { return JSON.parse(sessionStorage.getItem("ql_today_players")||"[]"); } catch { return []; } })();
  const opts = sortOptionsAlpha(players.map(p=>({value:p.id,label:p.name})), [...new Set([..._todayIds, ...(state.favoredPlayerIds||[])].filter(Boolean))]);
  const getName = id => players.find(p=>p.id===id)?.name??"?";

  let r1 = 3, r2 = 3, t1Name = `${t("team")} 1`, t2Name = `${t("team")} 2`;
  let t1SubNote = "", t2SubNote = "";
    if (isReady) {
        if (format === "singles") {
            // FIX: Explicitly check if they have played Singles. If not, steal their Doubles rating!
            const p1Sub = !(p1?.singlesPlayed > 0);
            const p2Sub = !(p2?.singlesPlayed > 0);
            r1 = (!p1Sub ? p1?.ratingSingles : p1?.ratingDoubles) || p1?.baseRating || 3;
            r2 = (!p2Sub ? p2?.ratingSingles : p2?.ratingDoubles) || p2?.baseRating || 3;
            t1Name = p1?.name || "?";
            t2Name = p2?.name || "?";
            const subLbl = t("using_format_rating").replace("{format}", t("match_type_doubles"));
            if (p1Sub) t1SubNote = subLbl;
            if (p2Sub) t2SubNote = subLbl;
        } else {
            // Same logic for Doubles: if they've never played Doubles, steal their Singles rating!
            const p1Sub = !(p1?.doublesPlayed > 0);
            const p3Sub = !(p3?.doublesPlayed > 0);
            const p2Sub = !(p2?.doublesPlayed > 0);
            const p4Sub = !(p4?.doublesPlayed > 0);
            r1 = (((!p1Sub ? p1?.ratingDoubles : p1?.ratingSingles) || p1?.baseRating || 3) + 
                  ((!p3Sub ? p3?.ratingDoubles : p3?.ratingSingles) || p3?.baseRating || 3)) / 2;
            r2 = (((!p2Sub ? p2?.ratingDoubles : p2?.ratingSingles) || p2?.baseRating || 3) + 
                  ((!p4Sub ? p4?.ratingDoubles : p4?.ratingSingles) || p4?.baseRating || 3)) / 2;
            t1Name = `${initials(p1?.name)} & ${initials(p3?.name)}`;
            t2Name = `${initials(p2?.name)} & ${initials(p4?.name)}`;
            const subLbl = t("using_format_rating").replace("{format}", t("match_type_singles"));
            if (p1Sub && p3Sub) t1SubNote = subLbl;
            else if (p1Sub) t1SubNote = `${initials(p1?.name)}: ${subLbl}`;
            else if (p3Sub) t1SubNote = `${initials(p3?.name)}: ${subLbl}`;
            if (p2Sub && p4Sub) t2SubNote = subLbl;
            else if (p2Sub) t2SubNote = `${initials(p2?.name)}: ${subLbl}`;
            else if (p4Sub) t2SubNote = `${initials(p4?.name)}: ${subLbl}`;
        }
    }


  // ── Match Predictor: blend pure ELO with actual H2H results ────────────────
  // Pure ELO gives a baseline probability from ratings. Actual H2H results
  // from this specific matchup are blended in as evidence accumulates.
  // Weight toward actual results grows with match count (max 60% at 10+ matches).
  const eloProb = calcExpected(r1, r2);
  let blendedProb = eloProb;
  if (h2h && h2h.total > 0) {
    const h2hWinRate = h2h.t1w / h2h.total;
    const h2hWeight = Math.min(h2h.total / 10, 0.6);
    blendedProb = eloProb * (1 - h2hWeight) + h2hWinRate * h2hWeight;
  }
  const exp = blendedProb;
    // Provisional (new) players move faster, so their predicted swing should reflect that too
    const k1 = format === "singles"
      ? dynamicKFactor(p1?.singlesPlayed || 0)
      : (dynamicKFactor(p1?.doublesPlayed || 0) + dynamicKFactor(p3?.doublesPlayed || 0)) / 2;
    const k2 = format === "singles"
      ? dynamicKFactor(p2?.singlesPlayed || 0)
      : (dynamicKFactor(p2?.doublesPlayed || 0) + dynamicKFactor(p4?.doublesPlayed || 0)) / 2;

  return (
    <div style={S.view}>
      <MatchesSubNav active="compare" nav={nav} theme={theme} />
      
      <CollapsibleSec title={t("compare_sub")} theme={theme}>
        <div style={S.toggle}>
          {[
            { id: "singles", label: t("overview_singles") },
            { id: "doubles", label: t("overview_doubles") }
          ].map(tType=>(
            <button key={tType.id} style={{...S.toggleBtn,...(format===tType.id?{...S.toggleOn,background:theme.card,borderColor:theme.accent,color:theme.accent}:{})}} onClick={()=>{setFormat(tType.id);}}>
              {tType.label}
            </button>
          ))}
        </div>
        
        {format === "singles" ? (
          <div style={{display:"flex",gap:12*z,alignItems:"center", marginTop: 16*z}}>
            <div style={{flex:1, minWidth:0}}><label style={S.label}>{t("player_1")}</label><PlayerPicker opts={opts} value={t1p1} onChange={v=>setT1p1(v)} placeholder={t("select_prompt")} theme={theme}/></div>
            <div style={{fontSize:18*z,color:theme.sub,marginTop:16*z}}>⚔️</div>
            <div style={{flex:1, minWidth:0}}><label style={S.label}>{t("player_2")}</label><PlayerPicker opts={opts} value={t2p1} onChange={v=>setT2p1(v)} placeholder={t("select_prompt")} theme={theme}/></div>
          </div>
        ) : (
          <div style={{display:"flex", flexDirection:"column", gap:12*z, marginTop:16*z}}>
            <div style={{background:theme.bg, border:`1px solid ${theme.border}`, padding:10*z, borderRadius:10*z}}>
              <label style={{...S.label, color:"#50c878", fontWeight:700}}>{t("team")} 1</label>
              <div style={{display:"flex", gap:8*z}}>
                <div style={{flex:1, minWidth:0}}><PlayerPicker opts={opts} value={t1p1} onChange={v=>setT1p1(v)} placeholder={t("player_a")} theme={theme}/></div>
                <div style={{flex:1, minWidth:0}}><PlayerPicker opts={opts} value={t1p2} onChange={v=>setT1p2(v)} placeholder={t("player_b")} theme={theme}/></div>
              </div>
            </div>
            <div style={{textAlign:"center", fontSize:18*z, color:theme.sub}}>⚔️</div>
            <div style={{background:theme.bg, border:`1px solid ${theme.border}`, padding:10*z, borderRadius:10*z}}>
              <label style={{...S.label, color:"#40a0e0", fontWeight:700}}>{t("team")} 2</label>
              <div style={{display:"flex", gap:8*z}}>
                <div style={{flex:1, minWidth:0}}><PlayerPicker opts={opts} value={t2p1} onChange={v=>setT2p1(v)} placeholder={t("player_a")} theme={theme}/></div>
                <div style={{flex:1, minWidth:0}}><PlayerPicker opts={opts} value={t2p2} onChange={v=>setT2p2(v)} placeholder={t("player_b")} theme={theme}/></div>
              </div>
            </div>
          </div>
        )}
        
        {hasDupes && <div style={{marginTop:12*z}}><Err msg={t("err_duplicate")} theme={theme}/></div>}
      </CollapsibleSec>

      {isReady && h2h && (
        <>
          <CollapsibleSec title={t("match_predictor")} theme={theme}>
            {h2h && h2h.total > 0 && (
              <div style={{fontSize:10*(theme.zoom||1), color:theme.sub, marginBottom:8*(theme.zoom||1), fontStyle:"italic"}}>
                {t("predictor_blended")||`Blended: ELO rating ${((1-Math.min(h2h.total/10,0.6))*100).toFixed(0)}% + H2H record (${h2h.total} matches) ${(Math.min(h2h.total/10,0.6)*100).toFixed(0)}%`}
              </div>
            )}
            <div style={{display:"flex", gap:12*z, textAlign:"center"}}>
              <div style={{flex:1, background:theme.bg, padding:10*z, borderRadius:8*z, border:`1px solid ${theme.border}`}}>
                <div style={{fontSize:12*z, fontWeight:600}}>{t1Name}</div>
                <div style={{fontSize:11*z, color:theme.sub, marginTop:2*z, fontVariantNumeric:"tabular-nums"}}>
                  {r1.toFixed(3)}
                  {t1SubNote && <div style={{fontSize:9.5*z, color:theme.sub, fontStyle:"italic", marginTop:1*z}}>({t1SubNote})</div>}
                </div>
                <div style={{fontSize:18*z, color:"#50c878", fontWeight:800, marginTop:4*z}}>{(exp*100).toFixed(1)}%</div>
                <div style={{fontSize:10*z, color:theme.sub}}>{t("prob_win")}</div>
                <div style={{marginTop:12*z, fontSize:11*z, color:theme.sub}}>
                   {t("if_wins").replace("{name}", t1Name)} <br/><span style={{color:"#50c878", fontWeight:700}}>+{(k1 * (1 - exp)).toFixed(3)}</span>
                </div>
              </div>
              <div style={{flex:1, background:theme.bg, padding:10*z, borderRadius:8*z, border:`1px solid ${theme.border}`}}>
                <div style={{fontSize:12*z, fontWeight:600}}>{t2Name}</div>
                <div style={{fontSize:11*z, color:theme.sub, marginTop:2*z, fontVariantNumeric:"tabular-nums"}}>
                  {r2.toFixed(3)}
                  {t2SubNote && <div style={{fontSize:9.5*z, color:theme.sub, fontStyle:"italic", marginTop:1*z}}>({t2SubNote})</div>}
                </div>
                <div style={{fontSize:18*z, color:"#40a0e0", fontWeight:800, marginTop:4*z}}>{((1-exp)*100).toFixed(1)}%</div>
                <div style={{fontSize:10*z, color:theme.sub}}>{t("prob_win")}</div>
                <div style={{marginTop:12*z, fontSize:11*z, color:theme.sub}}>
                   {t("if_wins").replace("{name}", t2Name)} <br/><span style={{color:"#40a0e0", fontWeight:700}}>+{(k2 * (1 - (1-exp))).toFixed(3)}</span>
                </div>
              </div>
            </div>
          </CollapsibleSec>

          {/* ── Rating Trajectory Overlay ─────────────────────────────── */}
          {(() => {
            const histKey = format === "singles" ? "ratingHistorySingles" : "ratingHistoryDoubles";
            // ratingHistory stores {rating, date} objects — extract numbers for plotting
            const h1 = (p1?.[histKey] || []).map(e => typeof e === "object" ? e.rating : e).filter(Number.isFinite);
            const h2 = (p2?.[histKey] || []).map(e => typeof e === "object" ? e.rating : e).filter(Number.isFinite);
            if (h1.length < 2 && h2.length < 2) return null;
            // Align both histories to the same scale
            const allVals = [...h1, ...h2];
            const minV = Math.min(...allVals) - 0.1;
            const maxV = Math.max(...allVals) + 0.1;
            const W = 300, H = 80;
            const toX = (i, len) => Math.round((i / Math.max(len - 1, 1)) * W);
            const toY = (v) => Math.round(H - ((v - minV) / (maxV - minV)) * H);
            const makePath = (hist, color) => {
              if (hist.length < 2) return null;
              const d = hist.map((v, i) => `${i===0?"M":"L"}${toX(i,hist.length)},${toY(v)}`).join(" ");
              return <path d={d} stroke={color} strokeWidth="2" fill="none" strokeLinejoin="round"/>;
            };
            return (
              <CollapsibleSec title={t("rating_trajectory_sec")||"Rating Trajectory"} theme={theme}>
                <div style={{fontSize:11*z,color:theme.sub,marginBottom:8*z}}>
                  {t("overview_doubles")||format} {t("rating_history_sec")||"trend overlay"}
                </div>
                <div style={{display:"flex",gap:12*z,marginBottom:8*z,fontSize:11*z}}>
                  <span style={{color:"#50c878",fontWeight:700}}>— {t1Name}</span>
                  <span style={{color:"#40a0e0",fontWeight:700}}>— {t2Name}</span>
                </div>
                <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{display:"block",overflow:"visible"}}>
                  <rect width={W} height={H} fill={theme.bg} rx="4"/>
                  {makePath(h1, "#50c878")}
                  {makePath(h2, "#40a0e0")}
                  {/* current value dots */}
                  {h1.length > 0 && <circle cx={W} cy={toY(h1[h1.length-1])} r="4" fill="#50c878"/>}
                  {h2.length > 0 && <circle cx={W} cy={toY(h2[h2.length-1])} r="4" fill="#40a0e0"/>}
                </svg>
                <div style={{display:"flex",justifyContent:"space-between",fontSize:10*z,color:theme.sub,marginTop:4*z}}>
                  <span>{t("spark_start")||"Start"}</span>
                  <span>{t("spark_now")||"Now"}</span>
                </div>
              </CollapsibleSec>
            );
          })()}

          {/* ── All-Time Records — career rating movement + longest streaks
              for every player in the matchup, in the selected format. Shown
              even with zero head-to-head meetings. ─────────────────────── */}
          {(() => {
            const involved = format === "singles"
              ? [{ pl: p1, side: "t1" }, { pl: p2, side: "t2" }]
              : [{ pl: p1, side: "t1" }, { pl: p3, side: "t1" }, { pl: p2, side: "t2" }, { pl: p4, side: "t2" }];
            if (involved.some(x => !x.pl)) return null;
            const col = s => (s === "t1" ? "#50c878" : "#40a0e0");
            const histKey = format === "singles" ? "ratingHistorySingles" : "ratingHistoryDoubles";
            const wsKey = format === "singles" ? "longestWinStreakSingles" : "longestWinStreakDoubles";
            const lsKey = format === "singles" ? "longestLossStreakSingles" : "longestLossStreakDoubles";
            // Current streak, scoped to the selected format (computeStats only
            // carries an all-formats-combined streak).
            const fmtCurStreak = pid => {
              const mine = matches
                .filter(m => m.type === format && m.teams?.flat().includes(pid))
                .sort((a, b) => new Date(a.date) - new Date(b.date));
              let s = 0, ty = null;
              for (let i = mine.length - 1; i >= 0; i--) {
                const won = mine[i].teams[mine[i].winnerTeam]?.includes(pid);
                if (ty === null) ty = won ? "W" : "L";
                if ((won && ty === "W") || (!won && ty === "L")) s++; else break;
              }
              return s ? `${s}${ty}` : "—";
            };
            return (
              <CollapsibleSec title={t("compare_records_sec") || "📊 All-Time Records"} theme={theme}>
                <div style={{fontSize:10*z, color:theme.sub, marginBottom:10*z}}>
                  {(format === "singles" ? t("overview_singles") : t("overview_doubles"))} · {t("compare_records_desc") || "career rating change & longest streaks"}
                </div>
                {involved.map(({ pl, side }) => {
                  const hist = (pl[histKey] || []).map(e => (typeof e === "object" ? e : { rating: e, date: null }));
                  const start = hist.length ? hist[0].rating : 3;
                  const now = format === "singles" ? (pl.ratingSingles || 3) : (pl.ratingDoubles || 3);
                  const cd = fmtDelta(now - start);
                  const ext = getRatingExtremes(hist);
                  return (
                    <div key={pl.id} style={{display:"flex", alignItems:"center", gap:8*z, padding:`${8*z}px 0`, borderBottom:`1px solid ${theme.border}`}}>
                      <div style={{width:3*z, alignSelf:"stretch", borderRadius:2*z, background:col(side), flexShrink:0}}/>
                      <div style={{flex:1, minWidth:0}}>
                        <div style={{fontSize:12*z, fontWeight:700, color:theme.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap"}}>{pl.name}</div>
                        <div style={{fontSize:10*z, color:theme.sub, marginTop:2*z}}>
                          {start.toFixed(2)} → <strong style={{color:theme.text}}>{now.toFixed(2)}</strong>
                          {ext && <> · {t("spark_peak") || "Peak"} {ext.high.rating.toFixed(2)}</>}
                        </div>
                      </div>
                      <div style={{textAlign:"right", flexShrink:0}}>
                        <div style={{fontSize:12*z, fontWeight:800, color:cd.color}}>{cd.text}</div>
                        <div style={{fontSize:10*z, color:theme.sub, marginTop:2*z, whiteSpace:"nowrap"}}>
                          🔥{pl[wsKey] || 0} · 🧊{pl[lsKey] || 0} · {fmtCurStreak(pl.id)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </CollapsibleSec>
            );
          })()}

          {/* ── In This Matchup — head-to-head-only extras: net rating swing
              from these meetings, games record + winning margins, rating-gap
              trend, biggest / closest game. ──────────────────────────────── */}
          {h2h.total > 0 && (() => {
            const swing = {};
            let t1GameW = 0, t1GameL = 0;
            let t1MarginSum = 0, t1MarginN = 0, t2MarginSum = 0, t2MarginN = 0;
            let blowout = null, closest = null;
            h2h.matches.forEach(m => {
              const isT1Team0 = m.teams[0].includes(t1p1);
              m.teams.flat().forEach(pid => { swing[pid] = (swing[pid] || 0) + (m.ratingDeltas?.[pid] ?? 0); });
              (m.games || []).forEach(g => {
                const a = parseInt(g.a), b = parseInt(g.b);
                if (isNaN(a) || isNaN(b)) return;
                const t1Pts = isT1Team0 ? a : b;
                const t2Pts = isT1Team0 ? b : a;
                const margin = Math.abs(t1Pts - t2Pts);
                if (t1Pts > t2Pts) { t1GameW++; t1MarginSum += margin; t1MarginN++; }
                else { t1GameL++; t2MarginSum += margin; t2MarginN++; }
                const snap = { margin, t1: t1Pts, t2: t2Pts };
                if (!blowout || margin > blowout.margin) blowout = snap;
                if (!closest || margin < closest.margin) closest = snap;
              });
            });
            const col = s => (s === "t1" ? "#50c878" : "#40a0e0");
            const swingRows = format === "singles"
              ? [[t1p1, "t1"], [t2p1, "t2"]]
              : [[t1p1, "t1"], [t1p2, "t1"], [t2p1, "t2"], [t2p2, "t2"]];
            return (
              <CollapsibleSec title={t("compare_matchup_sec") || "⚔️ In This Matchup"} theme={theme}>
                <div style={{fontSize:10*z, color:theme.sub, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.5px", marginBottom:6*z}}>
                  {t("compare_swing_lbl") || "Net rating from these meetings"}
                </div>
                <div style={{display:"flex", flexWrap:"wrap", gap:8*z, marginBottom:14*z}}>
                  {swingRows.map(([pid, side]) => {
                    const d = fmtDelta(swing[pid] || 0);
                    return (
                      <div key={pid} style={{flex:"1 1 40%", minWidth:0, background:theme.bg, border:`1px solid ${theme.border}`, borderLeft:`3px solid ${col(side)}`, borderRadius:8*z, padding:`${6*z}px ${8*z}px`}}>
                        <div style={{fontSize:10*z, color:theme.sub, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap"}}>{getName(pid)}</div>
                        <div style={{fontSize:13*z, fontWeight:800, color:d.color}}>{d.text}</div>
                      </div>
                    );
                  })}
                </div>

                <div style={{textAlign:"center", marginBottom:12*z}}>
                  <div style={{fontSize:15*z, fontWeight:800}}>
                    <span style={{color:"#50c878"}}>{t1GameW}</span>
                    <span style={{color:theme.sub, fontSize:12*z}}> – </span>
                    <span style={{color:"#40a0e0"}}>{t1GameL}</span>
                  </div>
                  <div style={{fontSize:10*z, color:theme.sub}}>{t("compare_games_lbl") || "Games won"}</div>
                  {(t1MarginN > 0 || t2MarginN > 0) && (
                    <div style={{fontSize:10*z, color:theme.sub, marginTop:2*z}}>
                      {(t("compare_avg_win_margin") || "avg win margin")}: <span style={{color:"#50c878"}}>+{t1MarginN ? (t1MarginSum/t1MarginN).toFixed(1) : "0"}</span> · <span style={{color:"#40a0e0"}}>+{t2MarginN ? (t2MarginSum/t2MarginN).toFixed(1) : "0"}</span>
                    </div>
                  )}
                </div>

                {blowout && closest && (
                  <div style={{display:"flex", gap:14*z, fontSize:10*z, color:theme.sub}}>
                    <span>💥 {t("compare_blowout") || "Biggest"}: {blowout.t1}–{blowout.t2}</span>
                    <span>🤏 {t("compare_closest") || "Closest"}: {closest.t1}–{closest.t2}</span>
                  </div>
                )}
              </CollapsibleSec>
            );
          })()}

          {/* ── Rating Gap Over Meetings — the skill gap between the two sides
              at the time of each past meeting, oldest → newest. Above the
              centre line favours T1, below favours T2; each dot is coloured by
              who actually won that meeting, so upsets stand out. ─────────── */}
          {h2h.total >= 2 && (() => {
            const t1Ids = format === "singles" ? [t1p1] : [t1p1, t1p2];
            const t2Ids = format === "singles" ? [t2p1] : [t2p1, t2p2];
            const avgSnap = (m, sideIds) => {
              const v = sideIds.map(id => m.ratingSnaps?.[id]).filter(Number.isFinite);
              return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null;
            };
            const pts = [...h2h.matches].reverse().map(m => {
              const a = avgSnap(m, t1Ids), b = avgSnap(m, t2Ids);
              return (a != null && b != null) ? { gap: a - b, t1won: m.t1won } : null;
            }).filter(Boolean);
            if (pts.length < 2) return null;

            const W = 300, H = 96, padY = 10;
            const maxAbs = Math.max(0.15, ...pts.map(p => Math.abs(p.gap))) * 1.1;
            const midY = H / 2;
            const toX = i => (i / (pts.length - 1)) * W;
            const toY = g => midY - Math.max(-1, Math.min(1, g / maxAbs)) * (midY - padY);
            const linePath = pts.map((p, i) => `${i === 0 ? "M" : "L"}${toX(i).toFixed(1)},${toY(p.gap).toFixed(1)}`).join(" ");
            const first = pts[0].gap, last = pts[pts.length - 1].gap;
            const widened = Math.abs(last) > Math.abs(first);
            const upsets = pts.filter(p => (p.gap > 0.001 && !p.t1won) || (p.gap < -0.001 && p.t1won)).length;

            return (
              <CollapsibleSec title={t("compare_gap_chart_sec") || "📈 Rating Gap Over Meetings"} theme={theme}>
                <div style={{fontSize:10*z, color:theme.sub, marginBottom:8*z, lineHeight:1.4}}>
                  {(t("compare_gap_chart_desc") || "Skill gap at each meeting · above the line favours {t1}, below favours {t2} · dot colour = winner")
                    .replace("{t1}", t1Name).replace("{t2}", t2Name)}
                </div>
                <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{display:"block", overflow:"visible"}}>
                  <rect x="0" y="0" width={W} height={midY} fill="#50c878" opacity="0.06"/>
                  <rect x="0" y={midY} width={W} height={midY} fill="#40a0e0" opacity="0.06"/>
                  <line x1="0" y1={midY} x2={W} y2={midY} stroke={theme.border} strokeWidth="1" strokeDasharray="3 3"/>
                  <path d={linePath} stroke={theme.sub} strokeWidth="1.5" fill="none" strokeLinejoin="round"/>
                  {pts.map((p, i) => (
                    <circle key={i} cx={toX(i)} cy={toY(p.gap)} r="3.5"
                      fill={p.t1won ? "#50c878" : "#40a0e0"} stroke={theme.bg} strokeWidth="1"/>
                  ))}
                </svg>
                <div style={{display:"flex", justifyContent:"space-between", fontSize:10*z, color:theme.sub, marginTop:4*z}}>
                  <span>{t("compare_gap_first") || "first meeting"}: <strong style={{color: first >= 0 ? "#50c878" : "#40a0e0"}}>{first >= 0 ? "+" : ""}{first.toFixed(2)}</strong></span>
                  <span>{t("spark_now") || "now"}: <strong style={{color: last >= 0 ? "#50c878" : "#40a0e0"}}>{last >= 0 ? "+" : ""}{last.toFixed(2)}</strong></span>
                </div>
                <div style={{fontSize:11*z, color:theme.sub, marginTop:8*z, lineHeight:1.4}}>
                  {widened ? (t("compare_gap_widening_full") || "The skill gap has widened over these meetings.")
                           : (t("compare_gap_closing_full") || "The skill gap has narrowed over these meetings.")}
                  {upsets > 0 && ` ${(t("compare_gap_upsets") || "{n} of {total} were upsets — the lower-rated side won.").replace("{n}", upsets).replace("{total}", pts.length)}`}
                </div>
              </CollapsibleSec>
            );
          })()}

          <CollapsibleSec title={`${t("compare")} (${h2h.total})`} theme={theme}>
            {h2h.total===0?<div style={{color:theme.sub,fontSize:13*z,textAlign:"center",padding:"12px 0"}}>{t("no_matches")}</div>:(
              <>
                {/* W/L Bar */}
                <div style={{marginBottom:14*z}}>
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:6*z}}>
                    <span style={{fontSize:18*z,fontWeight:800,color:"#50c878"}}>{h2h.t1w}</span>
                    <span style={{fontSize:13*z,color:theme.sub}}>{t("win_rate")}</span>
                    <span style={{fontSize:18*z,fontWeight:800,color:"#40a0e0"}}>{h2h.t2w}</span>
                  </div>
                  <div style={{display:"flex",height:8*z,borderRadius:4*z,overflow:"hidden"}}>
                    <div style={{flex:h2h.t1w||0.01,background:"#50c878"}}/>
                    <div style={{flex:h2h.t2w||0.01,background:"#40a0e0"}}/>
                  </div>
                  <div style={{display:"flex",justifyContent:"space-between",marginTop:4*z,fontSize:11*z,color:theme.sub}}>
                    <span>{t1Name}</span><span>{t2Name}</span>
                  </div>
                </div>

                {/* Momentum strip — last 5 results as dots */}
                {h2h.total >= 2 && (() => {
                  const last5 = h2h.matches.slice(0, 5);
                  // Streak detection
                  let streak = 0, streakTeam = null;
                  for (const m of h2h.matches) {
                    const winner = m.t1won ? "t1" : "t2";
                    if (streakTeam === null) { streakTeam = winner; streak = 1; }
                    else if (winner === streakTeam) streak++;
                    else break;
                  }
                  return (
                    <div style={{marginBottom:14*z}}>
                      <div style={{fontSize:10*z,color:theme.sub,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:6*z}}>
                        Last {Math.min(5, h2h.total)} Meetings
                      </div>
                      <div style={{display:"flex",gap:6*z,alignItems:"center"}}>
                        {last5.map((m, i) => (
                          <div key={m.id} style={{
                            flex:1, height:28*z, borderRadius:6*z, display:"flex", alignItems:"center", justifyContent:"center",
                            background: m.t1won ? "#50c87833" : "#40a0e033",
                            border: `2px solid ${m.t1won ? "#50c878" : "#40a0e0"}`,
                            fontSize:10*z, fontWeight:800,
                            color: m.t1won ? "#50c878" : "#40a0e0"
                          }}>
                            {m.t1won ? "T1" : "T2"}
                          </div>
                        ))}
                        {h2h.total > 5 && <div style={{fontSize:10*z,color:theme.sub,flexShrink:0}}>+{h2h.total-5}</div>}
                      </div>
                      {streak >= 2 && (
                        <div style={{marginTop:6*z,fontSize:11*z,color:theme.sub}}>
                          🔥 <strong style={{color:streakTeam==="t1"?"#50c878":"#40a0e0"}}>{streakTeam==="t1"?t1Name:t2Name}</strong> on {streak}-match winning streak
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Match timeline */}
                <div style={{fontSize:10*z,color:theme.sub,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:6*z}}>
                  {t("match_history")||"Match History"}
                </div>
                {(() => {
                  const visibleH2h = showAllH2h ? h2h.matches : h2h.matches.slice(0, 8);
                  return (
                    <>
                      {visibleH2h.map((m, idx) => {
                        const scoreStr = (m.games||[]).map(g=>`${g.a}–${g.b}`).join("  ");
                        const winnerColor = m.t1won ? "#50c878" : "#40a0e0";
                        return (
                          <div key={m.id} style={{
                            display:"flex", alignItems:"center", gap:8*z,
                            padding:`${7*z}px 0`,
                            borderBottom: idx < visibleH2h.length - 1 ? `1px solid ${theme.border}` : "none"
                          }}>
                            <div style={{
                              width:3*z, alignSelf:"stretch", borderRadius:2*z,
                              background: winnerColor, flexShrink:0
                            }}/>
                            <div style={{flex:1, minWidth:0}}>
                              <div style={{fontSize:12*z, fontWeight:700, color:theme.text}}>
                                {m.t1won ? t1Name : t2Name} wins
                              </div>
                              <div style={{fontSize:11*z, color:theme.sub, marginTop:2*z}}>
                                {scoreStr} · {fmtDate(m.date)}
                              </div>
                            </div>
                            <div style={{
                              fontSize:11*z, fontWeight:800, color:winnerColor,
                              background:winnerColor+"22", borderRadius:6*z,
                              padding:`${2*z}px ${6*z}px`, flexShrink:0
                            }}>{m.t1won ? "W" : "L"}</div>
                          </div>
                        );
                      })}
                      {h2h.matches.length > 8 && (
                        <button
                          onClick={() => setExpandedH2hKey(showAllH2h ? null : h2hKey)}
                          style={{
                            ...S.btnSecondary,
                            width: "100%",
                            marginTop: 10*z,
                            padding: `${7*z}px ${12*z}px`,
                            fontSize: 12*z
                          }}
                        >
                          {showAllH2h
                            ? t("show_less")
                            : `${t("view_all_matches")} (${h2h.matches.length})`}
                        </button>
                      )}
                    </>
                  );
                })()}
              </>
            )}
          </CollapsibleSec>
        </>
      )}
    </div>
  );
}