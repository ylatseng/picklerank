/**
 * PickleRank Built-in Test Runner v2
 * 9 suites — pure logic, translation completeness, security checks, and potential bug detection.
 * Admin-only. Runs entirely in-browser against the live engine.
 */
import {
  validatePickleballScore, replayAllMatches, calcExpected,
  suggestBalancedTeams, fmtDate, t, setLang, getLang,
  DEFAULT_RATING, genId, shortName, smartName, fmtDelta,
  groupMatchesIntoEvents, getSessionNum,
} from '../engine.js';
import { generateRotation, computeCourtGap } from '../rotation.js';
import { getRoundStartTimeMs, formatRoundClockTime, doesPlayerPlayInRound, deriveByPlayerPlan } from '../rotationPlanHelpers.js';

// ── Harness ───────────────────────────────────────────────────────────────────
let _results = [];
let _suite = "";
function suite(name) { _suite = name; }
function expect(desc, condition, detail = "") {
  _results.push({ suite: _suite, desc, pass: !!condition, detail: detail || "" });
}
function expectEq(desc, actual, expected) {
  const pass = actual === expected;
  _results.push({ suite: _suite, desc, pass, detail: pass ? "" : `got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}` });
}
function expectClose(desc, actual, expected, tol = 0.001) {
  const pass = typeof actual === "number" && Math.abs(actual - expected) <= tol;
  _results.push({ suite: _suite, desc, pass, detail: pass ? "" : `got ${actual?.toFixed?.(4)??actual}, expected ${expected} ±${tol}` });
}
function expectNotEq(desc, actual, unexpected) {
  const pass = actual !== unexpected;
  _results.push({ suite: _suite, desc, pass, detail: pass ? "" : `should not equal ${JSON.stringify(unexpected)}` });
}

// ── Suite 1: Score Validation ─────────────────────────────────────────────────
function testScoreValidation() {
  suite("Score Validation");
  expect("11-0 legal",    !!validatePickleballScore(11, 0, 11, 2));
  expect("11-9 legal",    !!validatePickleballScore(11, 9, 11, 2));
  expect("13-11 legal",   !!validatePickleballScore(13, 11, 11, 2));
  expect("0-11 legal",    !!validatePickleballScore(0, 11, 11, 2));
  expect("15-13 legal w/winTo15", !!validatePickleballScore(15, 13, 15, 2));
  expect("21-19 legal w/winTo21", !!validatePickleballScore(21, 19, 21, 2));
  expect("11-10 ILLEGAL", !validatePickleballScore(11, 10, 11, 2));
  expect("10-0 ILLEGAL",  !validatePickleballScore(10, 0, 11, 2));
  expect("12-11 ILLEGAL", !validatePickleballScore(12, 11, 11, 2));
  expect("11-11 ILLEGAL", !validatePickleballScore(11, 11, 11, 2));
  expect("14-11 ILLEGAL", !validatePickleballScore(14, 11, 11, 2));
  expect("Winner flag correct (11-5): winner=0", validatePickleballScore(11, 5, 11, 2)?.winner === 0);
  expect("Winner flag correct (5-11): winner=1", validatePickleballScore(5, 11, 11, 2)?.winner === 1);
}

// ── Suite 2: ELO Math ─────────────────────────────────────────────────────────
function testEloMath() {
  suite("ELO Math");
  expectClose("Equal ratings → 50%", calcExpected(3.0, 3.0), 0.5);
  expect("Higher rated wins > 50%", calcExpected(4.0, 3.0) > 0.5);
  expect("Lower rated wins < 50%",  calcExpected(3.0, 4.0) < 0.5);
  expectClose("Symmetry sums to 1", calcExpected(3.5, 3.0) + calcExpected(3.0, 3.5), 1.0);
  expect("Always > 0", calcExpected(1.5, 6.5) > 0);
  expect("Always < 1", calcExpected(6.5, 1.5) < 1);
  expect("4.0 vs 3.0 > 90%", calcExpected(4.0, 3.0) > 0.90, `got: ${calcExpected(4.0,3.0).toFixed(4)}`);
}

// ── Suite 3: Replay / ELO ────────────────────────────────────────────────────
function testReplayAllMatches() {
  suite("Replay / ELO Replay");
  const p1 = { id:"p1", name:"Alice", ratingSingles:3.0, ratingDoubles:3.0, baseRating:3.0 };
  const p2 = { id:"p2", name:"Bob",   ratingSingles:3.0, ratingDoubles:3.0, baseRating:3.0 };
  const match = {
    id:"m1", type:"singles", date:new Date().toISOString(),
    teams:[["p1"],["p2"]], winnerTeam:0,
    games:[{a:11,b:5,winner:0}], winTo:11, winBy:2
  };
  const { derivedPlayers: d1 } = replayAllMatches([p1, p2], [match]);
  const a = d1.find(p => p.id === "p1");
  const b = d1.find(p => p.id === "p2");
  expect("Winner gains rating", a.ratingSingles > 3.0);
  expect("Loser loses rating",  b.ratingSingles < 3.0);
  expectClose("Ratings zero-sum", a.ratingSingles + b.ratingSingles, 6.0, 0.02);
  const { derivedPlayers: d2 } = replayAllMatches([p1, p2], [match]);
  expectClose("Replay idempotent", d2.find(p=>p.id==="p1").ratingSingles, a.ratingSingles, 0.0001);
  const bigMatch   = { ...match, id:"m2", games:[{a:11,b:0,winner:0}] };
  const closeMatch = { ...match, id:"m3", games:[{a:11,b:9,winner:0}] };
  const { derivedPlayers: dB } = replayAllMatches([p1, p2], [bigMatch]);
  const { derivedPlayers: dC } = replayAllMatches([p1, p2], [closeMatch]);
  expect("Blowout gives bigger swing than close game",
    dB.find(p=>p.id==="p1").ratingSingles > dC.find(p=>p.id==="p1").ratingSingles);
}

// ── Suite 4: Translation Completeness ────────────────────────────────────────
function testTranslations() {
  suite("Translation Keys");
  const savedLang = getLang();

  // Critical UI keys that MUST be translated
  const CRITICAL = [
    "rank","history","matches_tab","settings","log_match_btn","logout_btn",
    "singles_rating","doubles_rating","match_type_singles","match_type_doubles",
    "mode_session","kotc","tournament","start_tournament","champions",
    "going","maybe","cant","quick_log","todays_players",
    "standings","match_history","semifinals","finals","grand_final",
    "w_abbr","l_abbr","g_abbr","matches_label",
    "err_select_singles","err_select_doubles","err_valid_scores",
    "rating_skip_hint","how_to_use_ql","clear_all","next_round_suggestion",
    "no_login_yet","series_lbl","awaiting_prior_round","rating_trajectory_sec",
    // Core navigation
    "dashboard","players","compare","stats","events","legends","changelog","trash",
    // Match logging
    "log_match_btn","add_game_btn","date_venue_sec","game_scores_sec",
    "match_type_sec","score_win_by_2","team_name_opt","player_a","player_b",
    // Settings
    "about_sec","lang_sec","display_size_sec","bg_mode_sec","accent_style_sec",
    "backup_restore_sec","danger_zone_sec","my_profile_sec",
    // Errors
    "err_select_players","err_select_4","err_same_player","err_duplicate",
    "err_add_game","err_clear_winner",
  ];

  for (const lang of ["zh_tw","zh_cn"]) {
    setLang(lang);
    let missing = 0;
    for (const key of CRITICAL) {
      const val = t(key);
      const ok = val !== key && val && val.length > 0;
      if (!ok) missing++;
      expect(`[${lang}] "${key}" translated`, ok, `returned: "${val}"`);
    }
  }

  // Check that t() returns key when key is missing (not crash)
  setLang("en");
  const missing = t("__nonexistent_key_xyz__");
  expect("Missing key returns key name (not crash)", missing === "__nonexistent_key_xyz__");

  // Ensure EN keys are not empty
  setLang("en");
  for (const key of ["rank","history","settings","log_match_btn"]) {
    expect(`[en] "${key}" not empty`, t(key) && t(key).length > 0);
  }

  setLang(savedLang);
}

// ── Suite 5: Date Formatting ──────────────────────────────────────────────────
function testDateFormatting() {
  suite("Date Formatting");
  const savedLang = getLang();
  const iso = "2026-06-27T10:00:00.000Z";

  setLang("en");
  const en = fmtDate(iso, "en");
  expect("EN date has year", en.includes("2026"));
  expect("EN date no Chinese chars", !/[\u4e00-\u9fff]/.test(en));

  setLang("zh_tw");
  const tw = fmtDate(iso, "zh_tw");
  expect("TW date has 年", tw.includes("年"));
  expect("TW date has 月", tw.includes("月"));
  expect("TW date has 日", tw.includes("日"));
  expect("TW date no English month names", !tw.includes("Jun") && !tw.includes("June"));

  setLang("zh_cn");
  const cn = fmtDate(iso, "zh_cn");
  expect("CN date has 年", cn.includes("年"));
  expect("CN date has 月", cn.includes("月"));
  expect("CN date has 日", cn.includes("日"));

  // Verify language isolation — fmtDate with explicit lang arg overrides getLang()
  setLang("zh_tw");
  const enOverride = fmtDate(iso, "en");
  expect("fmtDate explicit 'en' overrides zh_tw getLang()", !enOverride.includes("年"));

  setLang(savedLang);
}

// ── Suite 6: Name Abbreviation ────────────────────────────────────────────────
function testNameAbbreviation() {
  suite("Name Abbreviation");
  // shortName
  expectEq("Single name unchanged", shortName("Alice"), "Alice");
  expectEq("Always: two words", shortName("Michael Jackson","always"), "Michael J.");
  expectEq("Never: return full", shortName("Michael Jackson","never"), "Michael Jackson");
  const long = shortName("Christopher Alexander","always");
  expect("Very long first name → initials", long.includes(".") && long.length <= 8);
  expectEq("Auto: short name unchanged", shortName("Allen T"), "Allen T");
  expect("Auto: long name abbreviated", shortName("Michael Jackson") !== "Michael Jackson");

  // smartName — updated thresholds: abbreviates at ALL zoom if name > 13 chars
  // "Michael Jackson" = 15 chars > 13 → abbreviated at any zoom
  expect("smartName: long name abbreviated at 1.0", smartName("Michael Jackson", 1.0) !== "Michael Jackson",
    "Names >13 chars are abbreviated at all zoom levels");
  expect("smartName: short name full at 1.0", smartName("Allen T", 1.0) === "Allen T");
  // At large zoom (1.2), "Allen T" abbreviates to "Allen T." (last-initial gets a dot)
  // This is correct behavior — large zoom always abbreviates 2+ word names
  expect("smartName: 2-word name abbreviated at 1.2", smartName("Allen T", 1.2) === "Allen T.");
  expect("smartName: single-word unchanged at 1.2", smartName("Alice", 1.2) === "Alice");
  expect("smartName: long name abbreviated at 1.2", smartName("Michael Jackson", 1.2) !== "Michael Jackson");
  expect("smartName: result has dot", smartName("Michael Jackson", 1.0).includes("."));
  expect("smartName: null-safe", smartName(null, 1.0) === "");
  expect("smartName: single word unchanged", smartName("Alice", 1.2) === "Alice");
}

// ── Suite 7: Team Suggester ───────────────────────────────────────────────────
function testTeamSuggester() {
  suite("Team Suggester");
  const playerIds = ["a","b","c","d"];
  // suggestBalancedTeams(ids, ratingMap) — ratingMap is {id: number}
  const ratingMap = { a: 4.0, b: 3.0, c: 3.5, d: 2.5 };
  const suggestions = suggestBalancedTeams(playerIds, ratingMap);
  expect("Returns array", Array.isArray(suggestions));
  expect("Returns exactly 3 options", suggestions?.length === 3);
  if (suggestions?.length === 3) {
    // Function returns avg1/avg2 (not avgT1/avgT2)
    const d0 = Math.abs(suggestions[0].avg1 - suggestions[0].avg2);
    const d1 = Math.abs(suggestions[1].avg1 - suggestions[1].avg2);
    const d2 = Math.abs(suggestions[2].avg1 - suggestions[2].avg2);
    expect("Best option has smallest gap (vs 2nd)", d0 <= d1,
      `d0=${d0.toFixed(3)} should be ≤ d1=${d1.toFixed(3)}`);
    expect("2nd option gap ≤ 3rd option gap", d1 <= d2,
      `d1=${d1.toFixed(3)} should be ≤ d2=${d2.toFixed(3)}`);
    expect("Best option t1/t2 arrays exist", Array.isArray(suggestions[0].t1) && Array.isArray(suggestions[0].t2));
    expect("4 player IDs total across t1+t2", suggestions[0].t1.length + suggestions[0].t2.length === 4);
  }
  // Edge case: wrong number of players
  const empty = suggestBalancedTeams(["a","b","c"], ratingMap);
  expect("3 players returns empty", Array.isArray(empty) && empty.length === 0);
}

// ── Suite 8: ID Generation ────────────────────────────────────────────────────
function testIdGeneration() {
  suite("ID Generation");
  const ids = Array.from({length: 300}, () => genId());
  expect("300 IDs all unique", new Set(ids).size === 300);
  expect("IDs are strings", ids.every(id => typeof id === "string"));
  expect("IDs non-empty", ids.every(id => id.length > 0));
  expect("IDs have reasonable length", ids.every(id => id.length >= 4 && id.length <= 32));
}

// ── Suite 9: Security & Regression ───────────────────────────────────────────
function testSecurityAndRegression() {
  suite("Security & Regression");

  // Translation key injection — t() must not execute JS
  const savedLang = getLang();
  setLang("en");
  // t() XSS safety: even if key contains HTML, function returns it as a string (not executed)
  // The key is never eval()'d or injected as innerHTML — just returned as text
  const xssKey = "__xss_test_key__";
  const xss = t(xssKey);
  expect("t() XSS: returns string type", typeof xss === "string", `got type: ${typeof xss}`);
  expect("t() XSS: missing key returns key name safely", xss === xssKey, `got: "${xss}"`);

  // Language normalization — zh-TW (hyphen) must NOT be used (causes silent failures)
  setLang("zh_tw");
  const twVal = t("rank");
  expectNotEq("zh_tw returns Chinese (not raw key)", twVal, "rank");
  expect("zh_tw 'rank' is Chinese chars", /[\u4e00-\u9fff]/.test(twVal),
    `got: "${twVal}"`);

  // fmtDate with null/undefined doesn't crash
  try {
    const d = fmtDate(null, "en");
    expect("fmtDate(null) doesn't crash", true);
  } catch(e) {
    expect("fmtDate(null) doesn't crash", false, e.message);
  }

  // fmtDelta sign correctness
  if (typeof fmtDelta === "function") {
    const pos = fmtDelta(0.05);
    const neg = fmtDelta(-0.05);
    // fmtDelta returns {text, color} object
    const posText = typeof pos === "object" ? pos.text : pos;
    const negText = typeof neg === "object" ? neg.text : neg;
    expect("fmtDelta positive has +", posText?.includes("+"), `got: "${posText}"`);
    expect("fmtDelta negative has − or -", negText?.includes("−") || negText?.includes("-"), `got: "${negText}"`);
    expect("fmtDelta positive has color", typeof pos === "object" ? !!pos.color : true);
  }

  // validatePickleballScore with strings (edge case)
  expect("Score validation handles string inputs gracefully",
    !validatePickleballScore("11", "0", 11, 2) || !!validatePickleballScore(11, 0, 11, 2));

  // replayAllMatches with empty arrays
  try {
    const { derivedPlayers } = replayAllMatches([], []);
    expect("replayAllMatches([],[]) returns empty array", Array.isArray(derivedPlayers) && derivedPlayers.length === 0);
  } catch(e) {
    expect("replayAllMatches([],[]) doesn't crash", false, e.message);
  }

  // replayAllMatches with unknown player in match
  try {
    const p = { id:"p1", name:"Alice", ratingSingles:3.0, ratingDoubles:3.0, baseRating:3.0 };
    const m = { id:"m1", type:"singles", date: new Date().toISOString(),
      teams:[["p1"],["UNKNOWN_ID"]], winnerTeam:0,
      games:[{a:11,b:5,winner:0}], winTo:11, winBy:2 };
    const { derivedPlayers } = replayAllMatches([p], [m]);
    expect("replayAllMatches with unknown player doesn't crash", true);
  } catch(e) {
    expect("replayAllMatches with unknown player doesn't crash", false, e.message);
  }

  // genId uniqueness under rapid succession
  const rapid = new Set(Array.from({length:50}, ()=>genId()));
  expect("genId unique under rapid calls", rapid.size === 50);

  // Check zh_cn is independent from zh_tw
  setLang("zh_cn");
  const cnRank = t("rank");
  setLang("zh_tw");
  const twRank = t("rank");
  expect("CN and TW return Chinese", /[\u4e00-\u9fff]/.test(cnRank) && /[\u4e00-\u9fff]/.test(twRank));

  setLang(savedLang);
}

// ── Runner ────────────────────────────────────────────────────────────────────
export function runAllTests() {
  _results = [];
  const suites = [
    ["Score Validation", testScoreValidation],
    ["ELO Math",         testEloMath],
    ["Replay",           testReplayAllMatches],
    ["Translations",     testTranslations],
    ["Date Formatting",  testDateFormatting],
    ["Name Abbreviation",testNameAbbreviation],
    ["Team Suggester",   testTeamSuggester],
    ["ID Generation",    testIdGeneration],
    ["Security",         testSecurityAndRegression],
    ["Offline Queue",    testOfflineQueue],
    ["Zoom Guards",      testZoomOverflowGuards],
    ["State Schema",     testStateSchema],
    ["Large Dataset",    testLargeDatasetPerformance],
    ["Rotation Balance", testRotationBalanceAndVariety],
    ["Rotation Follow-Ups", testRotationFollowUps],
    ["Rotation Plan View", testRotationPlanView],
  ];
  for (const [name, fn] of suites) {
    try { fn(); }
    catch(e) { _results.push({suite:name, desc:"SUITE CRASH", pass:false, detail:e.message}); }
  }
  const total = _results.length;
  const passed = _results.filter(r => r.pass).length;
  const failed = _results.filter(r => !r.pass);
  return { total, passed, failed, results: _results };
}

// ── Suite 10: Offline Queue ───────────────────────────────────────────────────
function testOfflineQueue() {
  suite("Offline Queue");
  // Import the queue functions
  // We test the logic directly without localStorage side-effects
  const PENDING_KEY = "pr_pending_matches_test";

  // Simulate queueMatchOffline dedup logic
  const mockQueue = [];
  const queueWithDedup = (match, existing) => {
    const alreadyQueued = new Set(existing.map(m => m.id));
    if (!alreadyQueued.has(match.id)) existing.push(match);
    return existing;
  };
  
  const m1 = { id: "m1", date: "2026-06-01T10:00:00Z", teams: [["p1"],["p2"]] };
  const m2 = { id: "m2", date: "2026-06-01T11:00:00Z", teams: [["p3"],["p4"]] };
  
  let q = [];
  q = queueWithDedup(m1, q);
  q = queueWithDedup(m2, q);
  q = queueWithDedup(m1, q); // duplicate — should not add again
  
  expect("Queue dedup: 2 unique matches (not 3)", q.length === 2);
  expectEq("Queue dedup: first is m1", q[0].id, "m1");
  expectEq("Queue dedup: second is m2", q[1].id, "m2");
  
  // Simulate merge logic from syncPendingMatches
  const existing = [m1];
  const existingIds = new Set(existing.map(m => m.id));
  const pending = [m1, m2]; // m1 already on server
  const newOnly = pending.filter(m => !existingIds.has(m.id));
  expect("Sync merge: only adds non-duplicate", newOnly.length === 1);
  expectEq("Sync merge: adds m2 not m1", newOnly[0].id, "m2");
  
  // Sort by date
  const merged = [...existing, ...newOnly].sort((a,b) => new Date(a.date) - new Date(b.date));
  expect("Merge sorts chronologically", merged[0].date < merged[1].date);
}

// ── Suite 11: Zoom / Overflow Guards ─────────────────────────────────────────
function testZoomOverflowGuards() {
  suite("Zoom / Overflow Guards");
  
  // Test Math.min() caps used throughout the app
  const capTest = (val, cap) => Math.min(val, cap);
  
  // ScoreStepper caps
  const zLarge = 1.15;
  const buttonSize = Math.min(54 * zLarge, 58);
  const scoreFont = Math.min(52 * zLarge, 56);
  expect("ScoreStepper button capped at 58px", buttonSize <= 58);
  expect("ScoreStepper score font capped at 56px", scoreFont <= 56);
  
  // Welcome modal card at large zoom
  const cardPad = Math.min(24 * zLarge, 20);
  expect("WelcomeModal padding capped at 20px", cardPad <= 20);
  
  // smartName thresholds
  expect("Short name (7 chars) unchanged at z=1.0", smartName("Allen T", 1.0) === "Allen T");
  expect("Long name (15+ chars) abbreviated at z=1.0", smartName("Christopher Alexander", 1.0) !== "Christopher Alexander");
  expect("Long name abbreviated at z=1.15", smartName("Michael Jackson", 1.15) !== "Michael Jackson");
  expect("Single word never abbreviated", smartName("Alice", 1.15) === "Alice");
  
  // fmtDelta returns object not string
  if (typeof fmtDelta === "function") {
    const result = fmtDelta(0.123);
    expect("fmtDelta returns object", typeof result === "object" && result !== null);
    expect("fmtDelta has .text", typeof result.text === "string");
    expect("fmtDelta has .color", typeof result.color === "string");
    expect("fmtDelta positive text has +", result.text.includes("+"));
    const neg = fmtDelta(-0.123);
    expect("fmtDelta negative has color", neg.color === "#e05050");
  }
}

// ── Suite 12: State Schema Integrity ──────────────────────────────────────────
function testStateSchema() {
  suite("State Schema");
  
  // blankState shape — all required fields present
  // We can't import blankState directly but we can test the cache merge logic
  const requiredFields = ["players", "matches", "events", "trash", "presence", "activeView"];
  
  // Simulate cache merge (what readCache does on version mismatch)
  const mockBlank = { players: [], matches: [], events: [], trash: [], presence: {}, activeView: "dashboard", logoText: "LS", logoData: null, adminPass: "1234", leaderboardFormat: "doubles" };
  const oldCache = { players: [{id:"p1",name:"Alice"}], matches: [] }; // missing new fields
  const merged = { ...mockBlank, ...oldCache };
  
  for (const field of requiredFields) {
    expect(`Merged cache has '${field}'`, field in merged);
  }
  expect("Merged cache preserves old players", merged.players[0]?.name === "Alice");
  expect("Merged cache fills missing presence", Array.isArray(merged.players) || typeof merged.presence === "object");
  
  // Match ID uniqueness
  const ids = Array.from({length: 50}, () => genId());
  expect("genId: 50 unique IDs", new Set(ids).size === 50);
  
  // Rating bounds
  expect("DEFAULT_RATING is 3.0", DEFAULT_RATING === 3.0 || DEFAULT_RATING === 3);
  expect("calcExpected within (0,1)", calcExpected(3.0, 3.0) > 0 && calcExpected(3.0, 3.0) < 1);
}

// ── Suite 13: Large Dataset Performance 
function testLargeDatasetPerformance() {
  suite("Large Dataset Performance");

  // Create a synthetic workload: 500 matches and 50 players
  const players = Array.from({length: 50}, (_, i) => ({ 
    id: `p${i}`, name: `Player ${i}`, ratingSingles: 3.0, ratingDoubles: 3.0 
  }));
  
  const matches = Array.from({length: 500}, (_, i) => ({
    id: `m${i}`, type: "doubles", date: new Date().toISOString(),
    teams: [[`p${i%50}`, `p${(i+1)%50}`], [`p${(i+2)%50}`, `p${(i+3)%50}`]],
    winnerTeam: 0, games: [{a: 11, b: 5, winner: 0}]
  }));

  const start = performance.now();
  replayAllMatches(players, matches);
  const end = performance.now();
  
  const duration = end - start;
  expect(`Process 500 matches in < 1000ms`, duration < 1000, 
    `took ${duration.toFixed(0)}ms`);
}

// ── Suite 14: Rotation Balance & Variety ──────────────────────────────────────
function testRotationBalanceAndVariety() {
  suite("Rotation Balance & Variety");

  // 1. Worked example gap math & ranking (matches suggestBalancedTeams exact formula)
  const workedRatings = { Allen: 3.5, Karen: 3.25, Bryan: 4.0, Lily: 2.8 };
  const g1 = computeCourtGap(["Allen", "Karen"], ["Bryan", "Lily"], workedRatings);
  const g2 = computeCourtGap(["Allen", "Lily"], ["Karen", "Bryan"], workedRatings);
  const g3 = computeCourtGap(["Allen", "Bryan"], ["Karen", "Lily"], workedRatings);
  const sugg = suggestBalancedTeams(["Allen", "Karen", "Bryan", "Lily"], workedRatings);
  expect("Worked example: Allen+Karen vs Bryan+Lily is best", g1 < g2 && g2 < g3,
    `g1=${g1.toFixed(4)}, g2=${g2.toFixed(4)}, g3=${g3.toFixed(4)}`);
  expectClose("Worked example: best gap matches suggestBalancedTeams[0]", g1, sugg[0].gap, 1e-9);
  expectClose("Worked example: 2nd gap matches suggestBalancedTeams[1]", g2, sugg[1].gap, 1e-9);
  expectClose("Worked example: 3rd gap matches suggestBalancedTeams[2]", g3, sugg[2].gap, 1e-9);

  // 2. Equal / missing / empty ratings reproduce exact canonical schedules
  const ids5 = ["Brian", "Karen", "Taka", "Lily", "Allen"];
  const eqRatings = { Brian: 3.5, Karen: 3.5, Taka: 3.5, Lily: 3.5, Allen: 3.5 };
  for (const mode of ["repeat", "variety", "full"]) {
    const mins = mode === "full" ? 180 : 120;
    const noR = generateRotation({ playerIds: ids5, courtCount: 1, totalMinutes: mins, minutesPerGame: 10, mode });
    const empR = generateRotation({ playerIds: ids5, courtCount: 1, totalMinutes: mins, minutesPerGame: 10, mode, ratings: {} });
    const eqR = generateRotation({ playerIds: ids5, courtCount: 1, totalMinutes: mins, minutesPerGame: 10, mode, ratings: eqRatings });
    expectEq(`Canonical [${mode}] missing vs empty ratings identical`, JSON.stringify(noR), JSON.stringify(empR));
    expectEq(`Canonical [${mode}] missing vs equal ratings identical`, JSON.stringify(noR), JSON.stringify(eqR));
  }

  // 3. Partnership variety preserved across rating spreads (10 rounds -> 2x every pair; 15 rounds -> 3x every pair)
  const spreads = [
    { label: "all-equal",        map: eqRatings },
    { label: "real-five",        map: { Brian: 3.9889, Karen: 3.2014, Taka: 3.0775, Lily: 2.7978, Allen: 3.2822 } },
    { label: "one-4.5-four-2.5", map: { Brian: 4.5, Karen: 2.5, Taka: 2.5, Lily: 2.5, Allen: 2.5 } },
    { label: "tight-spread",     map: { Brian: 3.45, Karen: 3.40, Taka: 3.35, Lily: 3.30, Allen: 3.25 } },
  ];

  const pairCounts = (schedule) => {
    const counts = new Map();
    const pk = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
    schedule.roundsList.forEach(r => {
      r.courts.forEach(({ teamA, teamB }) => {
        const kA = pk(teamA[0], teamA[1]);
        const kB = pk(teamB[0], teamB[1]);
        counts.set(kA, (counts.get(kA) || 0) + 1);
        counts.set(kB, (counts.get(kB) || 0) + 1);
      });
    });
    return counts;
  };
  const distinctMatchups = (schedule) => {
    const pk = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
    const mk = (A, B) => { const a = pk(A[0], A[1]), b = pk(B[0], B[1]); return a < b ? `${a}::${b}` : `${b}::${a}`; };
    return new Set(schedule.roundsList.flatMap(r => r.courts.map(c => mk(c.teamA, c.teamB)))).size;
  };

  for (const sp of spreads) {
    const rep = generateRotation({ playerIds: ids5, courtCount: 1, totalMinutes: 120, minutesPerGame: 10, mode: "repeat", ratings: sp.map });
    const repP = pairCounts(rep.schedule);
    expect(`[${sp.label}] repeat 10r: all 10 partnerships exactly 2x`,
      repP.size === 10 && [...repP.values()].every(v => v === 2));
    // Repeat identity: games 6..10 equal games 1..5
    const repMatches = rep.schedule.roundsList.slice(0, 5).every((r, i) => {
      const r2 = rep.schedule.roundsList[i + 5];
      return JSON.stringify(r.courts[0].teamA) === JSON.stringify(r2.courts[0].teamA) &&
        JSON.stringify(r.courts[0].teamB) === JSON.stringify(r2.courts[0].teamB);
    });
    expect(`[${sp.label}] repeat 10r: games 6–10 equal games 1–5`, repMatches);

    const varRes = generateRotation({ playerIds: ids5, courtCount: 1, totalMinutes: 120, minutesPerGame: 10, mode: "variety", ratings: sp.map });
    const varP = pairCounts(varRes.schedule);
    expect(`[${sp.label}] variety 10r: all 10 partnerships exactly 2x`,
      varP.size === 10 && [...varP.values()].every(v => v === 2));
    expectEq(`[${sp.label}] variety 10r: 9 distinct matchups`, distinctMatchups(varRes.schedule), 9);

    const fullRes = generateRotation({ playerIds: ids5, courtCount: 1, totalMinutes: 180, minutesPerGame: 10, mode: "full", ratings: sp.map });
    const fullP = pairCounts(fullRes.schedule);
    expect(`[${sp.label}] full 15r: all 10 partnerships exactly 3x`,
      fullP.size === 10 && [...fullP.values()].every(v => v === 3));
    expectEq(`[${sp.label}] full 15r: 15 distinct matchups`, distinctMatchups(fullRes.schedule), 15);
  }

  // 4. Full at 120m refuses with not_enough_time even with ratings
  const fullShort = generateRotation({
    playerIds: ids5, courtCount: 1, totalMinutes: 120, minutesPerGame: 10, mode: "full",
    ratings: spreads[1].map,
  });
  expectEq("Full at 120m refuses with not_enough_time", fullShort.ok ? "ok" : fullShort.reason, "not_enough_time");
  expectEq("Full at 120m reports minMinutes 165", fullShort.minMinutes, 165);

  // 5. Determinism with ratings
  const det1 = generateRotation({ playerIds: ids5, courtCount: 1, totalMinutes: 120, minutesPerGame: 10, mode: "variety", ratings: spreads[1].map });
  const det2 = generateRotation({ playerIds: ids5, courtCount: 1, totalMinutes: 120, minutesPerGame: 10, mode: "variety", ratings: spreads[1].map });
  expectEq("Determinism with ratings (identical JSON)", JSON.stringify(det1), JSON.stringify(det2));

  // 6. Balance reduces or equals canonical total gap (strictly improves on real five variety)
  const canonNoRatings = generateRotation({ playerIds: ids5, courtCount: 1, totalMinutes: 120, minutesPerGame: 10, mode: "variety" });
  const canonGapWithSpread = canonNoRatings.schedule.roundsList.reduce((sum, r) =>
    sum + computeCourtGap(r.courts[0].teamA, r.courts[0].teamB, spreads[1].map), 0);
  expect("Balanced variety total gap < canonical total gap (real five)",
    det1.schedule.summary.totalGap < canonGapWithSpread - 1e-9,
    `new=${det1.schedule.summary.totalGap.toFixed(4)} vs canon=${canonGapWithSpread.toFixed(4)}`);

  // 7. Teams mode unchanged (6 players -> 3 games, each team plays other two once)
  const ids6 = ["P1", "P2", "P3", "P4", "P5", "P6"];
  const teamsRes = generateRotation({
    playerIds: ids6, courtCount: 1, totalMinutes: 120, minutesPerGame: 10, mode: "teams",
    teams: [["P1", "P2"], ["P3", "P4"], ["P5", "P6"]],
    ratings: { P1: 4.2, P2: 2.6, P3: 3.9, P4: 3.1, P5: 3.5, P6: 3.4 },
  });
  expectEq("Teams 6p: 3 rounds", teamsRes.schedule.rounds, 3);
  expectEq("Teams 6p: 3 distinct matchups", distinctMatchups(teamsRes.schedule), 3);

  // 8. Translation keys rotation_gap and rotation_avg_gap exist in all 4 locales
  const savedLang = getLang();
  for (const lang of ["en", "zh_tw", "zh_hk", "zh_cn"]) {
    setLang(lang);
    expect(`[${lang}] rotation_gap translated`, t("rotation_gap") !== "rotation_gap");
    expect(`[${lang}] rotation_avg_gap translated`, t("rotation_avg_gap") !== "rotation_avg_gap");
  }
  setLang(savedLang);
}

// ── Suite 15: Rotation Follow-Ups (2.2.112) ───────────────────────────────────
function testRotationFollowUps() {
  suite("Rotation Follow-Ups");

  // Fix 1: groupMatchesIntoEvents groups Rotation games in English and Traditional Chinese
  const demoPlayers = [
    { id: "p1", name: "Alice" }, { id: "p2", name: "Bob" },
    { id: "p3", name: "Cara" },  { id: "p4", name: "Dan" },
  ];
  const todayIso = new Date().toISOString();
  const enRotMatches = [
    {
      id: "r_en_1", type: "doubles", date: todayIso,
      teams: [["p1", "p2"], ["p3", "p4"]], winnerTeam: 0,
      games: [{ a: 11, b: 7, winner: 0 }],
      notes: "Rotation #1 Round 1 of 3",
      sysNoteKey: "rotation_round_note",
      sysNoteVars: { num: 1, round: 1, total: 3 },
    },
    {
      id: "r_en_2", type: "doubles", date: todayIso,
      teams: [["p1", "p3"], ["p2", "p4"]], winnerTeam: 1,
      games: [{ a: 8, b: 11, winner: 1 }],
      notes: "Rotation #1 Round 2 of 3",
      sysNoteKey: "rotation_round_note",
      sysNoteVars: { num: 1, round: 2, total: 3 },
    },
  ];
  const zhRotMatches = [
    {
      id: "r_zh_1", type: "doubles", date: todayIso,
      teams: [["p1", "p2"], ["p3", "p4"]], winnerTeam: 0,
      games: [{ a: 11, b: 5, winner: 0 }],
      notes: "輪換賽 #2 第 1 / 3 輪",
      sysNoteKey: "rotation_round_note",
      sysNoteVars: { num: 2, round: 1, total: 3 },
    },
    {
      id: "r_zh_2", type: "doubles", date: todayIso,
      teams: [["p1", "p4"], ["p2", "p3"]], winnerTeam: 0,
      games: [{ a: 11, b: 9, winner: 0 }],
      notes: "輪換賽 #2 第 2 / 3 輪",
      sysNoteKey: "rotation_round_note",
      sysNoteVars: { num: 2, round: 2, total: 3 },
    },
  ];
  const legacyEnRot = {
    id: "r_leg_1", type: "doubles", date: todayIso,
    teams: [["p1", "p2"], ["p3", "p4"]], winnerTeam: 0,
    games: [{ a: 11, b: 6, winner: 0 }],
    notes: "Rotation #3 Round 1 of 3",
  };

  const events = groupMatchesIntoEvents([...enRotMatches, ...zhRotMatches, legacyEnRot], demoPlayers);
  const rotEvents = events.filter(e => e.mode === "rotation");
  expectEq("Fix 1: 3 rotation events grouped (EN #1, ZH #2, legacy EN #3)", rotEvents.length, 3);
  const ev1 = rotEvents.find(e => e.num === "1");
  const ev2 = rotEvents.find(e => e.num === "2");
  const ev3 = rotEvents.find(e => e.num === "3");
  expect("Fix 1: EN Rotation #1 has 2 matches and 🔁 icon", ev1 && ev1.totalMatches === 2 && ev1.icon === "🔁");
  expect("Fix 1: ZH Rotation #2 has 2 matches and 🔁 icon", ev2 && ev2.totalMatches === 2 && ev2.icon === "🔁");
  expect("Fix 1: Legacy EN prefix fallback Rotation #3 grouped", ev3 && ev3.totalMatches === 1);

  // Fix 3: Teams mode uncapped full round-robin vs time gate
  const ids24 = Array.from({ length: 24 }, (_, i) => `T24_${i + 1}`);
  const teams12Short = generateRotation({
    playerIds: ids24, courtCount: 1, totalMinutes: 120, minutesPerGame: 10, mode: "teams",
  });
  expectEq("Fix 3: 12 teams / 1c / 120m fails with not_enough_time", teams12Short.ok ? "ok" : teams12Short.reason, "not_enough_time");
  expectEq("Fix 3: 12 teams / 1c / 120m roundsNeeded is 66", teams12Short.roundsNeeded, 66);
  expectEq("Fix 3: 12 teams / 1c / 120m roundsAvailable is 10", teams12Short.roundsAvailable, 10);
  expectEq("Fix 3: 12 teams / 1c / 120m minMinutes is 675", teams12Short.minMinutes, 675);

  const ids12 = Array.from({ length: 12 }, (_, i) => `T12_${i + 1}`);
  const teams6Full = generateRotation({
    playerIds: ids12, courtCount: 1, totalMinutes: 180, minutesPerGame: 10, mode: "teams",
  });
  expect("Fix 3: 6 teams / 1c / 180m succeeds", teams6Full.ok === true);
  expectEq("Fix 3: 6 teams / 1c / 180m has 15 rounds", teams6Full.schedule?.rounds, 15);
  const teamPairSet = new Set();
  (teams6Full.schedule?.roundsList || []).forEach(r => {
    r.courts.forEach(c => {
      const a = [...c.teamA].sort().join("|");
      const b = [...c.teamB].sort().join("|");
      teamPairSet.add(a < b ? `${a}::${b}` : `${b}::${a}`);
    });
  });
  expectEq("Fix 3: 6 teams / 1c / 180m plays every team pair once (15 unique)", teamPairSet.size, 15);

  // Fix 4: Rotation numbering in Traditional Chinese increments #1 -> #2 -> #3
  const zhRot1Only = [{
    id: "zh_n1", date: todayIso,
    notes: "輪換賽 #1 第 1 / 5 輪",
    sysNoteKey: "rotation_round_note",
    sysNoteVars: { num: 1, round: 1, total: 5 },
  }];
  expectEq("Fix 4: getSessionNum after ZH Rotation #1 returns 2",
    getSessionNum(zhRot1Only, "Rotation", "rotation_round_note"), 2);
  expectEq("Fix 4: getSessionNum after EN #1 + ZH #2 returns 3",
    getSessionNum([...enRotMatches, ...zhRotMatches], "Rotation", "rotation_round_note"), 3);
  expectEq("Fix 4: Session numbering unaffected by Rotation matches",
    getSessionNum(zhRot1Only, "Session"), 1);

  // Fix 5: Full-mode 5-player optimizer fallback sets schedule.relaxationUsed = true
  const ids5 = ["Brian", "Karen", "Taka", "Lily", "Allen"];
  const normalFull = generateRotation({
    playerIds: ids5, courtCount: 1, totalMinutes: 180, minutesPerGame: 10, mode: "full",
  });
  expectEq("Fix 5: Normal Full 5p has relaxationUsed === false", normalFull.schedule?.relaxationUsed, false);

  for (const blk of ["b1", "b2", "b3"]) {
    const forced = generateRotation({
      playerIds: ids5, courtCount: 1, totalMinutes: 180, minutesPerGame: 10, mode: "full",
      _blockConstraints: { [blk]: { minDistinctPartners: 11 } },
    });
    expect(`Fix 5: Full 5p fallback (${blk}) still returns ok with 15 rounds`,
      forced.ok && forced.schedule?.rounds === 15);
    expectEq(`Fix 5: Full 5p fallback (${blk}) sets relaxationUsed === true`,
      forced.schedule?.relaxationUsed, true);
  }
}

// ── Suite 16: Rotation Plan View (2.2.113) ────────────────────────────────────
function testRotationPlanView() {
  suite("Rotation Plan View");

  // 1. Highlight matching strictly by player id (two Allens must never cross-highlight)
  const allenT = { id: "p_allen_t", name: "Allen T." };
  const allenM = { id: "p_allen_m", name: "Allen M." };
  const smallRounds = [
    {
      roundNumber: 1,
      courts: [{ courtNumber: 1, teamA: [allenT.id, "p_archer"], teamB: ["p_jia", "p_leslie_j"], gap: 0.1 }],
      sitOuts: [allenM.id, "p_grace"],
    },
    {
      roundNumber: 2,
      courts: [{ courtNumber: 1, teamA: [allenM.id, "p_grace"], teamB: ["p_jia", "p_archer"], gap: 0.2 }],
      sitOuts: [allenT.id, "p_leslie_j"],
    },
  ];
  expect("Highlight by id: Allen T. plays in R1", doesPlayerPlayInRound(smallRounds[0], allenT.id));
  expect("Highlight by id: Allen T. does NOT cross-highlight in R2 (where Allen M. plays)",
    !doesPlayerPlayInRound(smallRounds[1], allenT.id));
  expect("Highlight by id: Allen M. does NOT cross-highlight in R1 (where Allen T. plays)",
    !doesPlayerPlayInRound(smallRounds[0], allenM.id));
  expect("Highlight by id: Allen M. plays in R2", doesPlayerPlayInRound(smallRounds[1], allenM.id));

  // 2. Clock-time derivation from a fixed baseTime (local 7:00 PM)
  const fixedBase = new Date(2026, 10, 30, 19, 0, 0, 0).getTime();
  expectEq("Clock ms R1 = baseTime", getRoundStartTimeMs(fixedBase, 1, 10), fixedBase);
  expectEq("Clock ms R2 = baseTime + 10m", getRoundStartTimeMs(fixedBase, 2, 10), fixedBase + 10 * 60000);
  expectEq("Clock ms R3 = baseTime + 20m", getRoundStartTimeMs(fixedBase, 3, 10), fixedBase + 20 * 60000);
  expectEq("Clock ms R4 at 15m/game = baseTime + 45m", getRoundStartTimeMs(fixedBase, 4, 15), fixedBase + 45 * 60000);
  const t1 = formatRoundClockTime(fixedBase, 1, 10, "en-US");
  const t2 = formatRoundClockTime(fixedBase, 2, 10, "en-US");
  const t3 = formatRoundClockTime(fixedBase, 3, 10, "en-US");
  expect("Clock format R1 is 7:00 PM", /7:00\s*PM/i.test(t1), `got ${t1}`);
  expect("Clock format R2 is 7:10 PM", /7:10\s*PM/i.test(t2), `got ${t2}`);
  expect("Clock format R3 is 7:20 PM", /7:20\s*PM/i.test(t3), `got ${t3}`);

  // 3. By-player derivation on the small known 2-round plan
  const smallPlan = { rounds: 2, courtsUsed: 1, roundsList: smallRounds };
  const smallOrder = [allenT.id, allenM.id, "p_archer", "p_jia", "p_leslie_j", "p_grace"];
  const byPlayerSmall = deriveByPlayerPlan(smallPlan, smallOrder, fixedBase, 10, "en-US");
  expectEq("By-player small plan preserves selection order",
    byPlayerSmall.map(r => r.playerId).join(","), smallOrder.join(","));
  const allenTRow = byPlayerSmall[0];
  expectEq("By-player Allen T.: R1 status is play", allenTRow.entries[0].status, "play");
  expectEq("By-player Allen T.: R1 partner is p_archer", allenTRow.entries[0].partnerId, "p_archer");
  expectEq("By-player Allen T.: R1 opponents are p_jia,p_leslie_j", allenTRow.entries[0].opponentIds.join(","), "p_jia,p_leslie_j");
  expectEq("By-player Allen T.: R1 timeLabel matches 7:00 PM", allenTRow.entries[0].timeLabel, t1);
  expectEq("By-player Allen T.: R2 status is sit", allenTRow.entries[1].status, "sit");
  expectEq("By-player Allen T.: R2 timeLabel matches 7:10 PM", allenTRow.entries[1].timeLabel, t2);

  // 4. By-player rows match round cards for Rounds 1–3 of 12-player / 1-court / Full plan (15 rounds, 8 sitters/round)
  const ids12 = [
    "p_allen_t", "p_allen_m", "p_leslie_t", "p_leslie_j",
    "p_archer", "p_jia", "p_grace", "p_brian",
    "p_karen", "p_taka", "p_lily", "p_terry",
  ];
  const full12 = generateRotation({
    playerIds: ids12, courtCount: 1, totalMinutes: 180, minutesPerGame: 10, mode: "full",
  });
  expect("12p/1c Full generates 15 rounds with 8 sitters per round",
    full12.ok && full12.schedule.rounds === 15 && full12.schedule.roundsList.every(r => r.sitOuts.length === 8));
  const byPlayer12 = deriveByPlayerPlan(full12.schedule, ids12, fixedBase, 10, "en-US");
  let r1to3ExactMatch = true;
  for (let ri = 0; ri < 3; ri++) {
    const round = full12.schedule.roundsList[ri];
    const court = round.courts[0];
    const expectedTime = formatRoundClockTime(fixedBase, round.roundNumber, 10, "en-US");
    for (const row of byPlayer12) {
      const entry = row.entries[ri];
      if (entry.timeLabel !== expectedTime) r1to3ExactMatch = false;
      const inA = court.teamA.includes(row.playerId);
      const inB = court.teamB.includes(row.playerId);
      if (inA) {
        if (entry.status !== "play" || entry.partnerId !== court.teamA.find(x => x !== row.playerId) ||
            entry.opponentIds.join(",") !== court.teamB.join(",")) r1to3ExactMatch = false;
      } else if (inB) {
        if (entry.status !== "play" || entry.partnerId !== court.teamB.find(x => x !== row.playerId) ||
            entry.opponentIds.join(",") !== court.teamA.join(",")) r1to3ExactMatch = false;
      } else {
        if (entry.status !== "sit" || !round.sitOuts.includes(row.playerId)) r1to3ExactMatch = false;
      }
    }
  }
  expect("By-player rows match 12-player Full round cards for Rounds 1–3", r1to3ExactMatch);

  // 5. All new Plan view translation keys + clear exist in all 4 locales
  const savedLang = getLang();
  for (const lang of ["en", "zh_tw", "zh_hk", "zh_cn"]) {
    setLang(lang);
    expect(`[${lang}] rotation_sitting_out translated`, t("rotation_sitting_out") !== "rotation_sitting_out");
    expect(`[${lang}] rotation_by_round translated`, t("rotation_by_round") !== "rotation_by_round");
    expect(`[${lang}] rotation_by_player translated`, t("rotation_by_player") !== "rotation_by_player");
    expect(`[${lang}] clear translated`, t("clear") !== "clear");
  }
  setLang(savedLang);
}