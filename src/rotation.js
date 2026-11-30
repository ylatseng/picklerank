// src/rotation.js
// Pure, deterministic Rotation match scheduler & standings helper.
// No React, no Firestore, no Date, no Math.random — identical inputs always
// produce identical schedules.

export const WARMUP_MINUTES = 10;
export const BREAK_MINUTES = 5;
export const OVERHEAD_MINUTES = WARMUP_MINUTES + BREAK_MINUTES;
export const MAX_ROUNDS_DEFAULT = 12;
export const MAX_ROUNDS_FULL = 15;
export const VALID_MODES = ["repeat", "variety", "full", "teams"];
export const DEFAULT_ROTATION_RATING = 3.0;
const GAP_EPS = 1e-9;

function resolveRating(ratings, id) {
  if (!ratings) return DEFAULT_ROTATION_RATING;
  const v = ratings instanceof Map ? ratings.get(id) : ratings[id];
  return typeof v === "number" && Number.isFinite(v) ? v : DEFAULT_ROTATION_RATING;
}

// Exact same gap formula as suggestBalancedTeams in src/engine.js:
// |avg(teamA ratings) - avg(teamB ratings)|
export function computeCourtGap(teamA, teamB, ratings) {
  if (!ratings) return 0;
  const avgA = (resolveRating(ratings, teamA[0]) + resolveRating(ratings, teamA[1])) / 2;
  const avgB = (resolveRating(ratings, teamB[0]) + resolveRating(ratings, teamB[1])) / 2;
  return Math.abs(avgA - avgB);
}

export function deriveRoundsFromMinutes(totalMinutes, minutesPerGame = 10) {
  if (!Number.isFinite(totalMinutes) || !Number.isFinite(minutesPerGame) || minutesPerGame <= 0) {
    return 0;
  }
  return Math.floor((totalMinutes - OVERHEAD_MINUTES) / minutesPerGame);
}

export function minMinutesForRounds(rounds, minutesPerGame = 10) {
  return OVERHEAD_MINUTES + rounds * minutesPerGame;
}

function pairKey(a, b) {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

function matchupKey(teamA, teamB) {
  const kA = pairKey(teamA[0], teamA[1]);
  const kB = pairKey(teamB[0], teamB[1]);
  return kA < kB ? `${kA}::${kB}` : `${kB}::${kA}`;
}

function gcd(a, b) {
  let x = Math.abs(a), y = Math.abs(b);
  while (y !== 0) { const t = y; y = x % y; x = t; }
  return x || 1;
}

// Canonical 5-player, 1-court templates (indices 0..4 in selection order):
// Sit-out order [4, 3, 2, 1, 0] guarantees sit-out diff <= 1 after every round
// and zero consecutive sit-outs.
// Cycle 1 covers all 10 distinct partnerships exactly once.
const FIVE_PLAYER_CYCLE_1 = [
  { teamA: [0, 1], teamB: [2, 3], sit: 4 },
  { teamA: [0, 2], teamB: [1, 4], sit: 3 },
  { teamA: [0, 4], teamB: [1, 3], sit: 2 },
  { teamA: [0, 3], teamB: [2, 4], sit: 1 },
  { teamA: [1, 2], teamB: [3, 4], sit: 0 },
];

// Variety Cycle 2: also covers all 10 distinct partnerships exactly once,
// while repeating ONLY Game 1 (9 distinct team-vs-team games across 10 rounds —
// the theoretical maximum while keeping every partnership exactly twice).
const FIVE_PLAYER_VARIETY_CYCLE_2 = [
  { teamA: [0, 1], teamB: [2, 3], sit: 4 },
  { teamA: [0, 4], teamB: [1, 2], sit: 3 },
  { teamA: [4, 1], teamB: [0, 3], sit: 2 },
  { teamA: [4, 3], teamB: [0, 2], sit: 1 },
  { teamA: [4, 2], teamB: [1, 3], sit: 0 },
];

// Full 5-player schedule: all 15 distinct team-vs-team games (5 sitters x 3 splits).
// Ordered in three 5-round blocks so sit-outs stay balanced after every single
// round and no player ever sits consecutively.
const FIVE_PLAYER_FULL_15 = [
  ...FIVE_PLAYER_CYCLE_1,
  // Block 2: 2nd split for each sitter (sits 4, 3, 2, 1, 0)
  { teamA: [0, 2], teamB: [1, 3], sit: 4 },
  { teamA: [0, 4], teamB: [1, 2], sit: 3 },
  { teamA: [4, 1], teamB: [0, 3], sit: 2 },
  { teamA: [4, 3], teamB: [0, 2], sit: 1 },
  { teamA: [4, 2], teamB: [1, 3], sit: 0 },
  // Block 3: 3rd split for each sitter (sits 4, 3, 2, 1, 0)
  { teamA: [0, 3], teamB: [1, 2], sit: 4 },
  { teamA: [0, 1], teamB: [2, 4], sit: 3 },
  { teamA: [0, 1], teamB: [3, 4], sit: 2 },
  { teamA: [0, 4], teamB: [2, 3], sit: 1 },
  { teamA: [1, 4], teamB: [2, 3], sit: 0 },
];

const FOUR_PLAYER_CYCLE = [
  { teamA: [0, 1], teamB: [2, 3] },
  { teamA: [0, 2], teamB: [1, 3] },
  { teamA: [0, 3], teamB: [1, 2] },
];

// All 3 splits for each sitter in [4, 3, 2, 1, 0], retaining canonical teamA/teamB ordering.
const ALL_FIVE_PLAYER_SPLITS = [0, 1, 2, 3, 4].map(r => [
  FIVE_PLAYER_FULL_15[r],
  FIVE_PLAYER_FULL_15[5 + r],
  FIVE_PLAYER_FULL_15[10 + r],
]);

// Build the 3 split options for each round 0..4 with the canonical block's split FIRST
// so lexicographic enumeration breaks all ties in favour of the canonical schedule.
function buildCanonicalOrderedOptions(canonicalBlock, playerIds, ratings, priorMatchups) {
  return [0, 1, 2, 3, 4].map(r => {
    const canon = canonicalBlock[r];
    const canonKey = matchupKey(canon.teamA, canon.teamB);
    const ordered = [canon];
    for (const alt of ALL_FIVE_PLAYER_SPLITS[r]) {
      if (matchupKey(alt.teamA, alt.teamB) !== canonKey) {
        ordered.push(alt);
      }
    }
    return ordered.map(tpl => {
      const mKey = matchupKey(tpl.teamA, tpl.teamB);
      return {
        tpl,
        mKey,
        pA: pairKey(tpl.teamA[0], tpl.teamA[1]),
        pB: pairKey(tpl.teamB[0], tpl.teamB[1]),
        isRepeat: priorMatchups ? priorMatchups.has(mKey) : false,
        gap: computeCourtGap(
          [playerIds[tpl.teamA[0]], playerIds[tpl.teamA[1]]],
          [playerIds[tpl.teamB[0]], playerIds[tpl.teamB[1]]],
          ratings
        ),
      };
    });
  });
}

// Exhaustive 3^5 = 243 search over a 5-round block (sit order [4, 3, 2, 1, 0]).
// Variety (partnership coverage + matchup constraint) is strictly enforced first;
// among valid assignments, picks the first strict minimum total gap (canonical tie-break).
function optimizeFivePlayerBlock({
  playerIds,
  ratings,
  canonicalBlock,
  priorMatchups = null,
  targetRepeats = null,
  minDistinctPartners = 10,
  allowRelaxMatchup = false,
}) {
  const opts = buildCanonicalOrderedOptions(canonicalBlock, playerIds, ratings, priorMatchups);

  const search = (enforceTargetRepeats) => {
    let bestCombo = null;
    let bestRepeats = Infinity;
    let bestDistinct = -1;
    let bestGap = Infinity;

    for (let i0 = 0; i0 < 3; i0++) {
      const o0 = opts[0][i0];
      for (let i1 = 0; i1 < 3; i1++) {
        const o1 = opts[1][i1];
        for (let i2 = 0; i2 < 3; i2++) {
          const o2 = opts[2][i2];
          for (let i3 = 0; i3 < 3; i3++) {
            const o3 = opts[3][i3];
            for (let i4 = 0; i4 < 3; i4++) {
              const o4 = opts[4][i4];

              const repeats =
                (o0.isRepeat ? 1 : 0) +
                (o1.isRepeat ? 1 : 0) +
                (o2.isRepeat ? 1 : 0) +
                (o3.isRepeat ? 1 : 0) +
                (o4.isRepeat ? 1 : 0);
              if (enforceTargetRepeats && targetRepeats !== null && repeats !== targetRepeats) {
                continue;
              }

              const pairs = new Set([
                o0.pA, o0.pB,
                o1.pA, o1.pB,
                o2.pA, o2.pB,
                o3.pA, o3.pB,
                o4.pA, o4.pB,
              ]);
              const distinct = pairs.size;
              if (distinct < minDistinctPartners) continue;

              const totalGap = o0.gap + o1.gap + o2.gap + o3.gap + o4.gap;

              const better =
                !bestCombo ||
                (!enforceTargetRepeats && repeats < bestRepeats) ||
                ((enforceTargetRepeats || repeats === bestRepeats) && distinct > bestDistinct) ||
                ((enforceTargetRepeats || repeats === bestRepeats) &&
                  distinct === bestDistinct &&
                  totalGap < bestGap - GAP_EPS);

              if (better) {
                bestCombo = [o0.tpl, o1.tpl, o2.tpl, o3.tpl, o4.tpl];
                bestRepeats = repeats;
                bestDistinct = distinct;
                bestGap = totalGap;
              }
            }
          }
        }
      }
    }
    return bestCombo;
  };

  const exact = search(true);
  if (exact) return { block: exact, relaxed: false };
  if (allowRelaxMatchup) {
    const relaxed = search(false);
    if (relaxed) return { block: relaxed, relaxed: true };
  }
  return { block: canonicalBlock, relaxed: true };
}

function buildRoundsFromTemplates(templates, count, playerIds) {
  const roundsList = [];
  for (let i = 0; i < count; i++) {
    const tpl = templates[i % templates.length];
    roundsList.push({
      roundNumber: i + 1,
      courts: [
        {
          courtNumber: 1,
          teamA: [playerIds[tpl.teamA[0]], playerIds[tpl.teamA[1]]],
          teamB: [playerIds[tpl.teamB[0]], playerIds[tpl.teamB[1]]],
        },
      ],
      sitOuts: tpl.sit != null ? [playerIds[tpl.sit]] : [],
    });
  }
  return roundsList;
}

// Evaluate a candidate set of courts against cumulative fairness counters.
// Priority order: (3) fewest repeat partnerships, (5) opponent-team variety,
// and finally rating balance (sum of per-court gaps) as the final tuple element.
function scoreCourtsCandidate(courts, partnerCounts, matchupCounts, oppCounts, prioritizeVariety, ratings) {
  let partnerPenalty = 0;
  let matchupPenalty = 0;
  let oppPenalty = 0;
  let gapSum = 0;
  for (let i = 0; i < courts.length; i++) {
    const { teamA, teamB } = courts[i];
    const pA = partnerCounts.get(pairKey(teamA[0], teamA[1])) || 0;
    const pB = partnerCounts.get(pairKey(teamB[0], teamB[1])) || 0;
    // Cubic weight keeps partner repeats strictly dominant over opponent variety
    partnerPenalty += (pA + 1) * (pA + 1) * (pA + 1) - 1;
    partnerPenalty += (pB + 1) * (pB + 1) * (pB + 1) - 1;

    const mC = matchupCounts.get(matchupKey(teamA, teamB)) || 0;
    matchupPenalty += (mC + 1) * (mC + 1) - 1;

    for (let x = 0; x < 2; x++) {
      for (let y = 0; y < 2; y++) {
        const oC = oppCounts.get(pairKey(teamA[x], teamB[y])) || 0;
        oppPenalty += (oC + 1) * (oC + 1) - 1;
      }
    }

    gapSum += computeCourtGap(teamA, teamB, ratings);
  }
  return prioritizeVariety
    ? [partnerPenalty, matchupPenalty, oppPenalty, gapSum]
    : [partnerPenalty, oppPenalty, matchupPenalty, gapSum];
}

function compareScoreTuples(a, b) {
  for (let i = 0; i < a.length; i++) {
    const diff = a[i] - b[i];
    if (Math.abs(diff) > GAP_EPS) return diff;
  }
  return 0;
}

// Exhaustive search for 1 or 2 courts (4 or 8 active players) — deterministic & exact.
function findBestCourtsSmall(activeIds, partnerCounts, matchupCounts, oppCounts, prioritizeVariety, ratings) {
  if (activeIds.length === 4) {
    const [a, b, c, d] = activeIds;
    const candidates = [
      [{ courtNumber: 1, teamA: [a, b], teamB: [c, d] }],
      [{ courtNumber: 1, teamA: [a, c], teamB: [b, d] }],
      [{ courtNumber: 1, teamA: [a, d], teamB: [b, c] }],
    ];
    let best = candidates[0];
    let bestScore = scoreCourtsCandidate(best, partnerCounts, matchupCounts, oppCounts, prioritizeVariety, ratings);
    for (let i = 1; i < candidates.length; i++) {
      const sc = scoreCourtsCandidate(candidates[i], partnerCounts, matchupCounts, oppCounts, prioritizeVariety, ratings);
      if (compareScoreTuples(sc, bestScore) < 0) {
        best = candidates[i];
        bestScore = sc;
      }
    }
    return best;
  }

  // 8 active players -> 2 courts: enumerate all 105 pair partitions x 3 court pairings = 315
  let best = null;
  let bestScore = null;

  function genPairs(rem, pairs) {
    if (rem.length === 0) {
      const [p0, p1, p2, p3] = pairs;
      const courtOptions = [
        [
          { courtNumber: 1, teamA: p0, teamB: p1 },
          { courtNumber: 2, teamA: p2, teamB: p3 },
        ],
        [
          { courtNumber: 1, teamA: p0, teamB: p2 },
          { courtNumber: 2, teamA: p1, teamB: p3 },
        ],
        [
          { courtNumber: 1, teamA: p0, teamB: p3 },
          { courtNumber: 2, teamA: p1, teamB: p2 },
        ],
      ];
      for (let i = 0; i < courtOptions.length; i++) {
        const cand = courtOptions[i];
        const sc = scoreCourtsCandidate(cand, partnerCounts, matchupCounts, oppCounts, prioritizeVariety, ratings);
        if (!bestScore || compareScoreTuples(sc, bestScore) < 0) {
          best = cand;
          bestScore = sc;
        }
      }
      return;
    }
    const first = rem[0];
    for (let i = 1; i < rem.length; i++) {
      const nextRem = [];
      for (let j = 1; j < rem.length; j++) {
        if (j !== i) nextRem.push(rem[j]);
      }
      pairs.push([first, rem[i]]);
      genPairs(nextRem, pairs);
      pairs.pop();
    }
  }

  genPairs(activeIds, []);
  return best;
}

// Deterministic greedy + 2-opt local search for 3..6 courts (12..24 active players).
function findBestCourtsLarge(activeIds, partnerCounts, matchupCounts, oppCounts, prioritizeVariety, ratings) {
  const remaining = [...activeIds];
  const pairs = [];
  while (remaining.length >= 2) {
    const first = remaining.shift();
    let bestIdx = 0;
    let bestCost = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const pCount = partnerCounts.get(pairKey(first, remaining[i])) || 0;
      if (pCount < bestCost) {
        bestCost = pCount;
        bestIdx = i;
      }
    }
    const partner = remaining.splice(bestIdx, 1)[0];
    pairs.push([first, partner]);
  }

  // Pair teams into courts greedily minimizing matchup + opponent repeat counts
  const unusedPairs = [...pairs];
  const courts = [];
  let courtNum = 1;
  while (unusedPairs.length >= 2) {
    const tA = unusedPairs.shift();
    let bestIdx = 0;
    let bestSc = null;
    for (let i = 0; i < unusedPairs.length; i++) {
      const cand = [{ courtNumber: courtNum, teamA: tA, teamB: unusedPairs[i] }];
      const sc = scoreCourtsCandidate(cand, partnerCounts, matchupCounts, oppCounts, prioritizeVariety, ratings);
      if (!bestSc || compareScoreTuples(sc, bestSc) < 0) {
        bestSc = sc;
        bestIdx = i;
      }
    }
    const tB = unusedPairs.splice(bestIdx, 1)[0];
    courts.push({ courtNumber: courtNum++, teamA: tA, teamB: tB });
  }

  // Deterministic 2-opt player-swap refinement across all slots
  const slots = [];
  courts.forEach((c, ci) => {
    slots.push({ ci, side: "teamA", idx: 0 });
    slots.push({ ci, side: "teamA", idx: 1 });
    slots.push({ ci, side: "teamB", idx: 0 });
    slots.push({ ci, side: "teamB", idx: 1 });
  });

  let currentScore = scoreCourtsCandidate(courts, partnerCounts, matchupCounts, oppCounts, prioritizeVariety, ratings);
  let improved = true;
  let passes = 0;
  while (improved && passes < 12) {
    improved = false;
    passes++;
    for (let i = 0; i < slots.length; i++) {
      for (let j = i + 1; j < slots.length; j++) {
        const s1 = slots[i], s2 = slots[j];
        if (s1.ci === s2.ci && s1.side === s2.side) continue;
        const aVal = courts[s1.ci][s1.side][s1.idx];
        const bVal = courts[s2.ci][s2.side][s2.idx];
        courts[s1.ci][s1.side][s1.idx] = bVal;
        courts[s2.ci][s2.side][s2.idx] = aVal;
        const nextScore = scoreCourtsCandidate(courts, partnerCounts, matchupCounts, oppCounts, prioritizeVariety, ratings);
        if (compareScoreTuples(nextScore, currentScore) < 0) {
          currentScore = nextScore;
          improved = true;
        } else {
          courts[s1.ci][s1.side][s1.idx] = aVal;
          courts[s2.ci][s2.side][s2.idx] = bVal;
        }
      }
    }
  }
  return courts;
}

function recordRoundCounters(courts, partnerCounts, matchupCounts, oppCounts) {
  for (let i = 0; i < courts.length; i++) {
    const { teamA, teamB } = courts[i];
    const kA = pairKey(teamA[0], teamA[1]);
    const kB = pairKey(teamB[0], teamB[1]);
    partnerCounts.set(kA, (partnerCounts.get(kA) || 0) + 1);
    partnerCounts.set(kB, (partnerCounts.get(kB) || 0) + 1);
    const mK = matchupKey(teamA, teamB);
    matchupCounts.set(mK, (matchupCounts.get(mK) || 0) + 1);
    for (let x = 0; x < 2; x++) {
      for (let y = 0; y < 2; y++) {
        const oK = pairKey(teamA[x], teamB[y]);
        oppCounts.set(oK, (oppCounts.get(oK) || 0) + 1);
      }
    }
  }
}

// Pick sitters strictly honoring:
// (2) after EVERY round, sit-out counts differ by at most 1
// (4) no consecutive sit-outs if avoidable
function pickFairSitOuts(playerIds, sitOutsPerRound, sitCounts, prevSitSet) {
  if (sitOutsPerRound <= 0) return [];
  const ranked = playerIds.map((id, idx) => ({
    id,
    idx,
    sits: sitCounts.get(id) || 0,
    satPrev: prevSitSet.has(id) ? 1 : 0,
  }));
  // Sort by lowest sit count first, then did-not-sit-last-round, then reverse selection order
  // (reverse order matches the canonical 5-player order: last player sits Round 1)
  ranked.sort((a, b) => a.sits - b.sits || a.satPrev - b.satPrev || b.idx - a.idx);
  return ranked.slice(0, sitOutsPerRound).map(r => r.id);
}

function generateGeneralSchedule(playerIds, courtsUsed, totalRounds, prioritizeVariety, ratings) {
  const sitOutsPerRound = playerIds.length - courtsUsed * 4;
  const sitCounts = new Map(playerIds.map(id => [id, 0]));
  const partnerCounts = new Map();
  const matchupCounts = new Map();
  const oppCounts = new Map();
  let prevSitSet = new Set();
  const roundsList = [];

  for (let r = 0; r < totalRounds; r++) {
    const sitOuts = pickFairSitOuts(playerIds, sitOutsPerRound, sitCounts, prevSitSet);
    const sitSet = new Set(sitOuts);
    sitOuts.forEach(id => sitCounts.set(id, (sitCounts.get(id) || 0) + 1));
    prevSitSet = sitSet;

    const activeIds = playerIds.filter(id => !sitSet.has(id));
    const courts = courtsUsed <= 2
      ? findBestCourtsSmall(activeIds, partnerCounts, matchupCounts, oppCounts, prioritizeVariety, ratings)
      : findBestCourtsLarge(activeIds, partnerCounts, matchupCounts, oppCounts, prioritizeVariety, ratings);

    recordRoundCounters(courts, partnerCounts, matchupCounts, oppCounts);
    roundsList.push({
      roundNumber: r + 1,
      courts,
      sitOuts,
    });
  }
  return roundsList;
}

// Round-robin for fixed teams (even player count: T fixed teams, no floater).
// Uses circle-method 1-factorization so every pair of teams plays once while
// strictly keeping sit-out counts within 1 after EVERY round across all
// team counts (2..12) and court counts (1..6).
function generateFixedTeamsEven(fixedTeams, courtsUsed, maxRoundsCap) {
  const T = fixedTeams.length;
  const allIds = fixedTeams.flat();
  const maxParallel = Math.floor(T / 2);

  // Build circle-method 1-factors: each factor is a disjoint set of floor(T/2) matchups.
  const list = fixedTeams.map((_, i) => i);
  if (list.length % 2 === 1) list.push(-1); // BYE sentinel for odd T
  const m = list.length;
  const factors = [];
  for (let r = 0; r < m - 1; r++) {
    const f = [];
    for (let i = 0; i < m / 2; i++) {
      const a = list[i];
      const b = list[m - 1 - i];
      if (a !== -1 && b !== -1) f.push(a < b ? [a, b] : [b, a]);
    }
    factors.push(f);
    const last = list.pop();
    list.splice(1, 0, last);
  }

  // Fast exact path: when courtsUsed >= floor(T/2), each factor fits in 1 round directly.
  if (courtsUsed >= maxParallel) {
    const roundsList = [];
    for (let r = 0; r < factors.length && roundsList.length < maxRoundsCap; r++) {
      const courts = factors[r].map(([tA, tB], idx) => ({
        courtNumber: idx + 1,
        teamA: [...fixedTeams[tA]],
        teamB: [...fixedTeams[tB]],
      }));
      const playingSet = new Set(courts.flatMap(c => [...c.teamA, ...c.teamB]));
      const sitOuts = allIds.filter(id => !playingSet.has(id));
      roundsList.push({ roundNumber: roundsList.length + 1, courts, sitOuts });
    }
    return roundsList;
  }

  // Constrained-court path (courtsUsed < floor(T/2)):
  // Walk the 1-factors in order. Within each factor, sort matchups so teams with
  // the fewest games played (lowest teamGames) play first. If a factor has fewer
  // matchups left than courtsUsed, top up from later factors ONLY with matchups
  // whose teams are disjoint and keep max(teamGames) - min(teamGames) <= 1.
  const teamGames = new Array(T).fill(0);
  let prevSitTeams = new Set();
  const roundsList = [];
  const pendingFactors = factors.map(f => [...f]);

  while (roundsList.length < maxRoundsCap) {
    // Drop exhausted factors
    while (pendingFactors.length > 0 && pendingFactors[0].length === 0) {
      pendingFactors.shift();
    }
    if (pendingFactors.length === 0) break;

    const chosen = [];
    const usedTeams = new Set();

    const pickFromFactor = (f, strictSpread) => {
      // Score each eligible matchup in factor f: lowest teamGames first, then sat last round
      while (chosen.length < courtsUsed) {
        let bestIdx = -1;
        let bestKey = null;
        for (let i = 0; i < f.length; i++) {
          const [a, b] = f[i];
          if (usedTeams.has(a) || usedTeams.has(b)) continue;
          if (strictSpread) {
            const after = [...teamGames];
            chosen.forEach(([x, y]) => { after[x]++; after[y]++; });
            after[a]++; after[b]++;
            if (Math.max(...after) - Math.min(...after) > 1) continue;
          }
          const gSum = teamGames[a] + teamGames[b];
          const gMax = Math.max(teamGames[a], teamGames[b]);
          const satBonus = (prevSitTeams.has(a) ? 0 : 1) + (prevSitTeams.has(b) ? 0 : 1);
          const key = [gMax, gSum, satBonus, i];
          if (!bestKey || compareScoreTuples(key, bestKey) < 0) {
            bestKey = key;
            bestIdx = i;
          }
        }
        if (bestIdx === -1) break;
        const [a, b] = f.splice(bestIdx, 1)[0];
        chosen.push([a, b]);
        usedTeams.add(a);
        usedTeams.add(b);
      }
    };

    // Always pull from the current 1-factor first (strictly preserves <= 1 spread)
    pickFromFactor(pendingFactors[0], true);
    // If current factor is now empty and courts remain open, opportunistically fill from
    // subsequent factors ONLY if spread stays <= 1
    if (chosen.length < courtsUsed && pendingFactors[0].length === 0) {
      for (let fi = 1; fi < pendingFactors.length && chosen.length < courtsUsed; fi++) {
        pickFromFactor(pendingFactors[fi], true);
      }
    }
    // Safety fallback if nothing matched strict spread
    if (chosen.length === 0) {
      pickFromFactor(pendingFactors[0], false);
    }

    const courts = chosen.map(([a, b], idx) => {
      teamGames[a]++;
      teamGames[b]++;
      return {
        courtNumber: idx + 1,
        teamA: [...fixedTeams[a]],
        teamB: [...fixedTeams[b]],
      };
    });
    const sitTeams = new Set();
    const sitOuts = [];
    for (let ti = 0; ti < T; ti++) {
      if (!usedTeams.has(ti)) {
        sitTeams.add(ti);
        sitOuts.push(fixedTeams[ti][0], fixedTeams[ti][1]);
      }
    }
    prevSitTeams = sitTeams;
    roundsList.push({ roundNumber: roundsList.length + 1, courts, sitOuts });
  }
  return roundsList;
}

// Fixed teams with an odd player count: one floater subs in for whoever sits out;
// fixed teams stay intact whenever both partners are playing.
function generateFixedTeamsWithFloater(fixedTeams, floaterId, playerIds, courtsUsed, totalRounds) {
  const sitOutsPerRound = playerIds.length - courtsUsed * 4;
  const sitCounts = new Map(playerIds.map(id => [id, 0]));
  const matchupCounts = new Map();
  const oppCounts = new Map();
  let prevSitSet = new Set();
  const roundsList = [];

  for (let r = 0; r < totalRounds; r++) {
    // Decide who sits out this round while keeping sit-out counts within 1
    // AND keeping as many fixed teams whole as possible:
    // sitOutsPerRound is always odd (e.g. 1 for 5p/1c, 3 for 7p/1c, 1 for 9p/2c).
    const fullTeamsToSit = Math.floor(sitOutsPerRound / 2);
    const floaterSitsCount = sitCounts.get(floaterId) || 0;
    const minSit = Math.min(...playerIds.map(id => sitCounts.get(id) || 0));

    // Score each fixed team for sitting out together (prefer lowest combined sit count, avoid prev sitters)
    const teamSitOrder = fixedTeams.map((pair, ti) => {
      const s0 = sitCounts.get(pair[0]) || 0;
      const s1 = sitCounts.get(pair[1]) || 0;
      const prevAny = (prevSitSet.has(pair[0]) ? 1 : 0) + (prevSitSet.has(pair[1]) ? 1 : 0);
      return { ti, pair, maxS: Math.max(s0, s1), sumS: s0 + s1, prevAny };
    }).sort((a, b) => a.maxS - b.maxS || a.sumS - b.sumS || a.prevAny - b.prevAny || b.ti - a.ti);

    const sittingTeamIndices = new Set(teamSitOrder.slice(0, fullTeamsToSit).map(x => x.ti));
    const sitOuts = [];
    sittingTeamIndices.forEach(ti => {
      sitOuts.push(fixedTeams[ti][0], fixedTeams[ti][1]);
    });

    // Pick the 1 remaining sitter: either the floater (if eligible at minSit and didn't just sit)
    // or a single member of a playing fixed team (whom the floater will replace).
    const activeTeamIndices = fixedTeams
      .map((_, ti) => ti)
      .filter(ti => !sittingTeamIndices.has(ti));

    const remainingCandidates = [
      { id: floaterId, isFloater: true, ti: -1, slot: -1, sits: floaterSitsCount, satPrev: prevSitSet.has(floaterId) ? 1 : 0, ord: playerIds.indexOf(floaterId) },
    ];
    activeTeamIndices.forEach(ti => {
      fixedTeams[ti].forEach((pid, slot) => {
        remainingCandidates.push({
          id: pid,
          isFloater: false,
          ti,
          slot,
          sits: sitCounts.get(pid) || 0,
          satPrev: prevSitSet.has(pid) ? 1 : 0,
          ord: playerIds.indexOf(pid),
        });
      });
    });
    remainingCandidates.sort((a, b) =>
      a.sits - b.sits ||
      a.satPrev - b.satPrev ||
      // Prefer floater sitting on Round 1 when tied so pure fixed teams open together
      (b.isFloater ? 1 : 0) - (a.isFloater ? 1 : 0) ||
      b.ord - a.ord
    );

    const extraSitter = remainingCandidates[0];
    // Safety fallback: if picking sittingTeamIndices violated sit-out diff <= 1 for any player
    // (possible only in edge cases), fall back to pure fair sit-out selection while still
    // preserving every intact fixed team whose both members are active.
    let finalSitOuts = [...sitOuts, extraSitter.id];
    const testCounts = new Map(sitCounts);
    finalSitOuts.forEach(id => testCounts.set(id, (testCounts.get(id) || 0) + 1));
    const maxAfter = Math.max(...testCounts.values());
    const minAfter = Math.min(...testCounts.values());
    if (maxAfter - minAfter > 1 || finalSitOuts.length !== sitOutsPerRound) {
      finalSitOuts = pickFairSitOuts(playerIds, sitOutsPerRound, sitCounts, prevSitSet);
    }

    const sitSet = new Set(finalSitOuts);
    finalSitOuts.forEach(id => sitCounts.set(id, (sitCounts.get(id) || 0) + 1));
    prevSitSet = sitSet;

    // Form active teams: every fixed team with both members active stays 100% intact;
    // any fixed team missing 1 member gets the floater (or unpaired active player) as sub.
    const playingTeams = [];
    const singlesPool = [];
    fixedTeams.forEach(pair => {
      const aIn = !sitSet.has(pair[0]);
      const bIn = !sitSet.has(pair[1]);
      if (aIn && bIn) {
        playingTeams.push([pair[0], pair[1]]);
      } else if (aIn) {
        singlesPool.push({ id: pair[0], slot: 0 });
      } else if (bIn) {
        singlesPool.push({ id: pair[1], slot: 1 });
      }
    });
    if (!sitSet.has(floaterId)) {
      if (singlesPool.length === 1) {
        // Floater takes the exact vacated slot of the sitting partner
        const lone = singlesPool.pop();
        playingTeams.push(lone.slot === 0 ? [lone.id, floaterId] : [floaterId, lone.id]);
      } else {
        singlesPool.push({ id: floaterId, slot: 1 });
      }
    }
    while (singlesPool.length >= 2) {
      const p1 = singlesPool.shift();
      const p2 = singlesPool.shift();
      playingTeams.push([p1.id, p2.id]);
    }

    // Pair playingTeams into courts minimizing matchup repeats
    const unused = [...playingTeams];
    const courts = [];
    let cNum = 1;
    while (unused.length >= 2) {
      const tA = unused.shift();
      let bestIdx = 0;
      let bestCost = Infinity;
      for (let i = 0; i < unused.length; i++) {
        const mC = matchupCounts.get(matchupKey(tA, unused[i])) || 0;
        let oC = 0;
        for (let x = 0; x < 2; x++) {
          for (let y = 0; y < 2; y++) {
            oC += oppCounts.get(pairKey(tA[x], unused[i][y])) || 0;
          }
        }
        const cost = mC * 100 + oC;
        if (cost < bestCost) {
          bestCost = cost;
          bestIdx = i;
        }
      }
      const tB = unused.splice(bestIdx, 1)[0];
      courts.push({ courtNumber: cNum++, teamA: tA, teamB: tB });
    }

    recordRoundCounters(courts, new Map(), matchupCounts, oppCounts);
    roundsList.push({
      roundNumber: r + 1,
      courts,
      sitOuts: finalSitOuts,
    });
  }
  return roundsList;
}

function buildPlayerSummary(playerIds, roundsList) {
  const players = {};
  const partnerSets = {};
  playerIds.forEach(id => {
    players[id] = { gamesPlayed: 0, sitOuts: 0, distinctPartners: 0 };
    partnerSets[id] = new Set();
  });

  roundsList.forEach(round => {
    round.courts.forEach(({ teamA, teamB }) => {
      players[teamA[0]].gamesPlayed++;
      players[teamA[1]].gamesPlayed++;
      players[teamB[0]].gamesPlayed++;
      players[teamB[1]].gamesPlayed++;
      partnerSets[teamA[0]].add(teamA[1]);
      partnerSets[teamA[1]].add(teamA[0]);
      partnerSets[teamB[0]].add(teamB[1]);
      partnerSets[teamB[1]].add(teamB[0]);
    });
    round.sitOuts.forEach(id => {
      if (players[id]) players[id].sitOuts++;
    });
  });

  playerIds.forEach(id => {
    players[id].distinctPartners = partnerSets[id].size;
  });
  return { players };
}

export function generateRotation({
  playerIds,
  courtCount = 1,
  totalMinutes = 120,
  minutesPerGame = 10,
  mode = "variety",
  teams = null,
  ratings = null,
  _blockConstraints = null,
} = {}) {
  // 1. Validate inputs
  if (!Array.isArray(playerIds) || playerIds.length < 4 || playerIds.length > 24) {
    return { ok: false, reason: "invalid_player_count" };
  }
  const seen = new Set();
  for (let i = 0; i < playerIds.length; i++) {
    const id = playerIds[i];
    if (typeof id !== "string" || id.trim() === "") {
      return { ok: false, reason: "invalid_player_id" };
    }
    if (seen.has(id)) {
      return { ok: false, reason: "duplicate_players" };
    }
    seen.add(id);
  }
  if (!Number.isInteger(courtCount) || courtCount < 1 || courtCount > 6) {
    return { ok: false, reason: "invalid_court_count" };
  }
  if (!VALID_MODES.includes(mode)) {
    return { ok: false, reason: "invalid_mode" };
  }
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0 || !Number.isFinite(minutesPerGame) || minutesPerGame <= 0) {
    return { ok: false, reason: "invalid_time" };
  }

  const N = playerIds.length;
  const courtsAvailable = courtCount;
  const courtsUsed = Math.min(courtCount, Math.floor(N / 4));
  const sitOutsPerRound = N - courtsUsed * 4;
  const roundsDerivedFromMinutes = deriveRoundsFromMinutes(totalMinutes, minutesPerGame);
  const maxCap = mode === "full" ? MAX_ROUNDS_FULL : MAX_ROUNDS_DEFAULT;

  if (roundsDerivedFromMinutes < 1) {
    return {
      ok: false,
      reason: "not_enough_time",
      minMinutes: minMinutesForRounds(1, minutesPerGame),
      roundsNeeded: 1,
      roundsAvailable: Math.max(0, roundsDerivedFromMinutes),
    };
  }

  // 2. Validate & resolve fixed teams for "teams" mode
  let resolvedTeams = null;
  let floaterId = null;
  if (mode === "teams") {
    const expectedTeamCount = Math.floor(N / 2);
    if (teams != null) {
      if (!Array.isArray(teams) || teams.length !== expectedTeamCount) {
        return { ok: false, reason: "invalid_teams" };
      }
      const used = new Set();
      for (let i = 0; i < teams.length; i++) {
        const pair = teams[i];
        if (!Array.isArray(pair) || pair.length !== 2) {
          return { ok: false, reason: "invalid_teams" };
        }
        if (!seen.has(pair[0]) || !seen.has(pair[1]) || pair[0] === pair[1]) {
          return { ok: false, reason: "invalid_teams" };
        }
        if (used.has(pair[0]) || used.has(pair[1])) {
          return { ok: false, reason: "duplicate_players" };
        }
        used.add(pair[0]);
        used.add(pair[1]);
      }
      resolvedTeams = teams.map(p => [p[0], p[1]]);
      const leftovers = playerIds.filter(id => !used.has(id));
      floaterId = leftovers.length === 1 ? leftovers[0] : null;
    } else {
      resolvedTeams = [];
      for (let i = 0; i + 1 < N; i += 2) {
        resolvedTeams.push([playerIds[i], playerIds[i + 1]]);
      }
      floaterId = N % 2 === 1 ? playerIds[N - 1] : null;
    }
  }

  // 3. Determine rounds & generate schedule per mode
  let roundsList;
  let relaxationUsed = false;

  if (mode === "full") {
    let neededRounds;
    if (N === 4 && courtsUsed === 1) neededRounds = 3;
    else if (N === 5 && courtsUsed === 1) neededRounds = 15;
    else neededRounds = Math.min(MAX_ROUNDS_FULL, Math.ceil((N * (N - 1)) / (4 * courtsUsed)));

    if (roundsDerivedFromMinutes < neededRounds) {
      return {
        ok: false,
        reason: "not_enough_time",
        minMinutes: minMinutesForRounds(neededRounds, minutesPerGame),
        roundsNeeded: neededRounds,
        roundsAvailable: roundsDerivedFromMinutes,
      };
    }

    if (N === 5 && courtsUsed === 1) {
      // Block 1: exhaustive over all 10-partnership coverings, minimizing total gap (canonical tie-break).
      const b1Res = optimizeFivePlayerBlock({
        playerIds,
        ratings,
        canonicalBlock: FIVE_PLAYER_CYCLE_1,
        minDistinctPartners: _blockConstraints?.b1?.minDistinctPartners ?? 10,
      });
      const b1Matchups = new Set(b1Res.block.map(tpl => matchupKey(tpl.teamA, tpl.teamB)));
      // Block 2: strictly disjoint from Block 1 (targetRepeats=0 -> preserves all 15 distinct matchups
      // and every partnership 3x across the 15 rounds; mathematically max 8 distinct partners in Block 2
      // because every two 10-partner blocks of K5 share 1 matchup), minimizing Block 2's total gap.
      const b2Res = optimizeFivePlayerBlock({
        playerIds,
        ratings,
        canonicalBlock: FIVE_PLAYER_FULL_15.slice(5, 10),
        priorMatchups: b1Matchups,
        targetRepeats: 0,
        minDistinctPartners: _blockConstraints?.b2?.minDistinctPartners ?? 8,
      });
      const b12Matchups = new Set([
        ...b1Matchups,
        ...b2Res.block.map(tpl => matchupKey(tpl.teamA, tpl.teamB)),
      ]);
      // Block 3: remaining 5 disjoint splits (completes all 15 distinct matchups & 3x every partnership).
      const b3Res = optimizeFivePlayerBlock({
        playerIds,
        ratings,
        canonicalBlock: FIVE_PLAYER_FULL_15.slice(10, 15),
        priorMatchups: b12Matchups,
        targetRepeats: 0,
        minDistinctPartners: _blockConstraints?.b3?.minDistinctPartners ?? 0,
      });
      if (b1Res.relaxed || b2Res.relaxed || b3Res.relaxed) relaxationUsed = true;
      roundsList = buildRoundsFromTemplates([...b1Res.block, ...b2Res.block, ...b3Res.block], 15, playerIds);
    } else if (N === 4 && courtsUsed === 1) {
      roundsList = buildRoundsFromTemplates(FOUR_PLAYER_CYCLE, 3, playerIds);
    } else {
      roundsList = generateGeneralSchedule(playerIds, courtsUsed, neededRounds, true, ratings);
    }
  } else if (mode === "teams") {
    if (floaterId === null) {
      // Even count: full round-robin among all fixed teams (each team plays every other once).
      // Time gate is the only bound — never silently truncate a partial round-robin at 12 rounds.
      const T = resolvedTeams.length;
      const totalGames = (T * (T - 1)) / 2;
      const gamesPerRound = Math.min(courtsUsed, Math.floor(T / 2));
      const neededRounds = Math.ceil(totalGames / gamesPerRound);
      if (roundsDerivedFromMinutes < neededRounds) {
        return {
          ok: false,
          reason: "not_enough_time",
          minMinutes: minMinutesForRounds(neededRounds, minutesPerGame),
          roundsNeeded: neededRounds,
          roundsAvailable: roundsDerivedFromMinutes,
        };
      }
      const fullRR = generateFixedTeamsEven(resolvedTeams, courtsUsed, Infinity);
      if (roundsDerivedFromMinutes < fullRR.length) {
        return {
          ok: false,
          reason: "not_enough_time",
          minMinutes: minMinutesForRounds(fullRR.length, minutesPerGame),
          roundsNeeded: fullRR.length,
          roundsAvailable: roundsDerivedFromMinutes,
        };
      }
      roundsList = fullRR;
    } else {
      const rounds = Math.min(roundsDerivedFromMinutes, maxCap);
      roundsList = generateFixedTeamsWithFloater(resolvedTeams, floaterId, playerIds, courtsUsed, rounds);
    }
  } else if (mode === "repeat") {
    const rounds = Math.min(roundsDerivedFromMinutes, maxCap);
    if (N === 5 && courtsUsed === 1) {
      const b1Res = optimizeFivePlayerBlock({
        playerIds,
        ratings,
        canonicalBlock: FIVE_PLAYER_CYCLE_1,
        minDistinctPartners: 10,
      });
      roundsList = buildRoundsFromTemplates(b1Res.block, rounds, playerIds);
    } else if (N === 4 && courtsUsed === 1) {
      roundsList = buildRoundsFromTemplates(FOUR_PLAYER_CYCLE, rounds, playerIds);
    } else {
      // Build a fair base cycle whose length is an exact multiple of the sit-out
      // balance period N / gcd(N, sitOutsPerRound), guaranteeing sit-out diff <= 1
      // after every single round for any player/court count.
      const sitCycle = sitOutsPerRound > 0 ? N / gcd(N, sitOutsPerRound) : 1;
      const baseLen = sitCycle === 1 ? 3 : sitCycle === 2 ? 4 : sitCycle;
      const cycleLen = Math.min(rounds, baseLen);
      const baseCycle = generateGeneralSchedule(playerIds, courtsUsed, cycleLen, false, ratings);
      roundsList = [];
      for (let i = 0; i < rounds; i++) {
        const src = baseCycle[i % baseCycle.length];
        roundsList.push({
          roundNumber: i + 1,
          courts: src.courts.map(c => ({
            courtNumber: c.courtNumber,
            teamA: [...c.teamA],
            teamB: [...c.teamB],
          })),
          sitOuts: [...src.sitOuts],
        });
      }
    }
  } else {
    // mode === "variety"
    const rounds = Math.min(roundsDerivedFromMinutes, maxCap);
    if (N === 5 && courtsUsed === 1) {
      const b1Res = optimizeFivePlayerBlock({
        playerIds,
        ratings,
        canonicalBlock: FIVE_PLAYER_CYCLE_1,
        minDistinctPartners: 10,
      });
      const b1Matchups = new Set(b1Res.block.map(tpl => matchupKey(tpl.teamA, tpl.teamB)));
      const b2Res = optimizeFivePlayerBlock({
        playerIds,
        ratings,
        canonicalBlock: FIVE_PLAYER_VARIETY_CYCLE_2,
        priorMatchups: b1Matchups,
        targetRepeats: 1,
        minDistinctPartners: 10,
        allowRelaxMatchup: true,
      });
      if (b2Res.relaxed) relaxationUsed = true;
      roundsList = buildRoundsFromTemplates([...b1Res.block, ...b2Res.block], rounds, playerIds);
    } else if (N === 4 && courtsUsed === 1) {
      roundsList = buildRoundsFromTemplates(FOUR_PLAYER_CYCLE, rounds, playerIds);
    } else {
      roundsList = generateGeneralSchedule(playerIds, courtsUsed, rounds, true, ratings);
    }
  }

  // Attach per-court rating gap and compute aggregate totalGap / avgGap
  let totalGap = 0;
  let totalCourts = 0;
  roundsList = roundsList.map(r => {
    const courts = r.courts.map(c => {
      const gap = computeCourtGap(c.teamA, c.teamB, ratings);
      totalGap += gap;
      totalCourts++;
      return { ...c, gap };
    });
    return { ...r, courts };
  });
  const avgGap = totalCourts > 0 ? totalGap / totalCourts : 0;

  const rounds = roundsList.length;
  const estimatedMinutes = minMinutesForRounds(rounds, minutesPerGame);
  const summary = {
    ...buildPlayerSummary(playerIds, roundsList),
    totalGap,
    avgGap,
  };

  return {
    ok: true,
    schedule: {
      courtsAvailable,
      courtsUsed,
      rounds,
      roundsDerivedFromMinutes,
      estimatedMinutes,
      sitOutsPerRound,
      mode,
      teams: resolvedTeams,
      floaterId,
      relaxationUsed,
      roundsList,
      summary,
    },
  };
}

// ─── Standings Derivation ─────────────────────────────────────────────────────
// Mirrors RacketRanks deriveRoundRobinStandings:
// 1. Primary: Win % = wins / played
// 2. Tiebreaker: Avg point differential = (pointsFor - pointsAgainst) / played
// Ties share a rank (1, 1, 3). Sitters do not count sat rounds in played.
// Expects playerStats rows already tallied by computeSessionSummary in engine.js.
export function deriveRoundRobinStandings(playerStats = [], playerOrder = []) {
  const orderIndex = new Map(playerOrder.map((id, i) => [id, i]));
  const rows = (playerStats || []).map(ps => {
    const wins = ps.wins || 0;
    const losses = ps.losses || 0;
    const played = wins + losses;
    const pointsFor = ps.pointsFor || 0;
    const pointsAgainst = ps.pointsAgainst || 0;
    const diff = pointsFor - pointsAgainst;
    const winPct = played > 0 ? wins / played : 0;
    const avgDiff = played > 0 ? diff / played : 0;
    return {
      ...ps,
      wins,
      losses,
      played,
      pointsFor,
      pointsAgainst,
      diff,
      winPct,
      winPctRounded: Math.round(winPct * 100),
      avgDiff,
    };
  });

  const EPS = 1e-9;
  rows.sort((a, b) => {
    if (Math.abs(b.winPct - a.winPct) > EPS) return b.winPct - a.winPct;
    if (Math.abs(b.avgDiff - a.avgDiff) > EPS) return b.avgDiff - a.avgDiff;
    const oA = orderIndex.has(a.id) ? orderIndex.get(a.id) : Infinity;
    const oB = orderIndex.has(b.id) ? orderIndex.get(b.id) : Infinity;
    if (oA !== oB) return oA - oB;
    return (a.name || "").localeCompare(b.name || "");
  });

  let currentRank = 1;
  return rows.map((row, idx) => {
    if (idx > 0) {
      const prev = rows[idx - 1];
      const sameWinPct = Math.abs(row.winPct - prev.winPct) <= EPS;
      const sameAvgDiff = Math.abs(row.avgDiff - prev.avgDiff) <= EPS;
      if (!sameWinPct || !sameAvgDiff) {
        currentRank = idx + 1;
      }
    }
    return { ...row, rank: currentRank };
  });
}

export function formatAvgDiff(avg) {
  if (!Number.isFinite(avg) || Math.abs(avg) < 0.005) return "+0.00";
  return avg > 0 ? `+${avg.toFixed(2)}` : `-${Math.abs(avg).toFixed(2)}`;
}
