// src/rotationPlanHelpers.js
// Pure display/derivation helpers for RotationMode's Plan view.
// Kept free of React/JSX so both MatchModes.jsx and the built-in test runner
// can import and test the exact same logic.

export function getRoundStartTimeMs(baseTime, roundNumber, minutesPerGame = 10) {
  return baseTime + (roundNumber - 1) * minutesPerGame * 60000;
}

export function formatRoundClockTime(baseTime, roundNumber, minutesPerGame = 10, locale) {
  if (!Number.isFinite(baseTime) || baseTime <= 0) return "";
  const d = new Date(getRoundStartTimeMs(baseTime, roundNumber, minutesPerGame));
  return d.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
}

// Match strictly by player id (never by display name) so players sharing a
// first/short name (e.g. two Allens or two Leslies) never cross-highlight.
export function doesPlayerPlayInRound(round, playerId) {
  if (!playerId || !round || !Array.isArray(round.courts)) return false;
  return round.courts.some(
    c =>
      (Array.isArray(c.teamA) && c.teamA.includes(playerId)) ||
      (Array.isArray(c.teamB) && c.teamB.includes(playerId))
  );
}

// Derive the By-player schedule strictly from plan.roundsList (courts + sitOuts),
// preserving selection order.
export function deriveByPlayerPlan(plan, playerOrder, baseTime, minutesPerGame = 10, locale) {
  if (!plan || !Array.isArray(plan.roundsList)) return [];
  const orderedIds =
    Array.isArray(playerOrder) && playerOrder.length > 0
      ? playerOrder
      : Object.keys(plan.summary?.players || {});

  return orderedIds.map(playerId => {
    let gamesPlayed = 0;
    let sitOuts = 0;
    const entries = plan.roundsList.map(r => {
      const timeLabel = formatRoundClockTime(baseTime, r.roundNumber, minutesPerGame, locale);
      for (const c of r.courts || []) {
        if (Array.isArray(c.teamA) && c.teamA.includes(playerId)) {
          gamesPlayed++;
          return {
            roundNumber: r.roundNumber,
            timeLabel,
            status: "play",
            courtNumber: c.courtNumber,
            partnerId: c.teamA.find(id => id !== playerId) || null,
            opponentIds: [...(c.teamB || [])],
          };
        }
        if (Array.isArray(c.teamB) && c.teamB.includes(playerId)) {
          gamesPlayed++;
          return {
            roundNumber: r.roundNumber,
            timeLabel,
            status: "play",
            courtNumber: c.courtNumber,
            partnerId: c.teamB.find(id => id !== playerId) || null,
            opponentIds: [...(c.teamA || [])],
          };
        }
      }
      sitOuts++;
      return {
        roundNumber: r.roundNumber,
        timeLabel,
        status: "sit",
        courtNumber: null,
        partnerId: null,
        opponentIds: [],
      };
    });
    return { playerId, gamesPlayed, sitOuts, entries };
  });
}
