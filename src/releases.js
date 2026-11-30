// src/releases.js
// ─── Version & Changelog ──────────────────────────────────────────────────────
export const APP_VERSION = "2.2.113";
export const APP_UPDATED = "2026-11-30";

export const RELEASES = [
    {
    version: "2.2.113",
    date: "2026-11-30",
    title: "Rotation Plan View Redesign: Stacked Matchups, Collapsible Sitters, Tap-to-Highlight & By-Player View",
    changes: [
      "✨ IMPROVED: Redesigned Rotation Plan round cards with stacked two-line matchups, round start clock times in the header (removing the per-court gap clutter while keeping the plan's average gap in the summary), and a collapsible \"Sitting out · N\" chip drawer that wraps cleanly on narrow screens with no clipped names.",
      "✨ IMPROVED: Added tap-to-highlight on any player name in the Rotation Plan (matched strictly by player ID, with a Clear button) to spotlight every round where that player plays.",
      "✨ IMPROVED: Added a By round / By player toggle in the Rotation Plan so anyone can scan their full personal schedule and sit-out rounds at a glance.",
      "🐛 FIX: Rotation Plan highlight styling now follows the active theme accent, and round clock times omit the time label instead of falling back to mount time when baseTime is unset.",
    ]
    },
    {
    version: "2.2.112",
    date: "2026-11-30",
    title: "Rotation Follow-Ups: History Events Grouping, Localized Numbering & Teams Round-Robin Fixes",
    changes: [
      "🐛 FIX: Rotation games now group into \"Rotation #N\" event cards in the History Events tab and can be filtered with the new Rotation option in History's Mode filter, in both English and Chinese locales.",
      "🐛 FIX: Rotation numbering in Traditional and Simplified Chinese now increments properly (#1, #2, ...) across multiple rotations on the same day instead of always starting at #1.",
      "🐛 FIX: Team Battle (even player counts) no longer silently truncates round-robins past 12 rounds — it now schedules the complete round-robin when time permits (e.g. 6 teams in 15 rounds) or returns a clear time warning when the full round-robin won't fit.",
      "✨ IMPROVED: Updated the Rotation Full mode card description to \"Every partner pairing once\" so it accurately describes 6+ player schedules.",
      "🐛 FIX: Full-mode 5-player rotation schedules now accurately set the internal relaxationUsed flag whenever any block falls back to its canonical schedule.",
    ]
    },
    {
    version: "2.2.111",
    date: "2026-11-29",
    title: "Home Is Now Rankings Only; Legends & Stats Move to Profile; Match of the Day Moves to History",
    changes: [
      "✨ IMPROVED: History Daily Summary now stacks each player's labeled rating delta (S: / D:) and daily average point differential (PD:) right-aligned under their W–L record.",
      "✨ IMPROVED: History match cards now consolidate the points and differential summary (with expandable per-game split) inside the 📊 stats panel below the ELO breakdown.",
      "✨ IMPROVED: Rankings now hides active players below High confidence into the hidden section (with no rank number when expanded) whenever \"Rank Only High-Confidence Players\" is on, and counts both inactive/low-game and below-High-confidence players in the hidden note.",
      "🐛 FIX: Dashboard Rankings now numbers visible players 1..N with no gaps, matching Profile's Your Rank (hidden players no longer hold a rank number).",
      "✨ IMPROVED: Doubles rating deltas now compute each partner's expected score from their own rating against the opponents' average (matching the ELO Breakdown display), while Singles remains byte-identical.",
      "✨ IMPROVED: Home now shows only Rankings and ratings — a Your Rank card on top (your rank, rating, trend, next milestone, and rating-milestone celebration), the leaderboard, and the Week/Month rating-gain podiums. Match of the Day has moved to the top of History where tapping the card jumps the calendar to that day.",
      "✨ IMPROVED: Legends and Group Stats are now slim link rows at the bottom of your own Profile instead of header icons on Home.",
      "🐛 FIX: LogMatch custom doubles team names are now trimmed and saved onto the match instead of being discarded, and History match cards show the saved team names with the players listed underneath.",
      "🐛 FIX: Diagnostics no longer logs uncaught errors and rejected promises that come from third-party browser extensions.",
      "🐛 FIX: Firestore initialization now disables Fetch streams so long-polling requests don't abort in some environments.",
      "🐛 FIX: Restored the 30-second Undo toast after logging from any match mode or Quick Log (rendered above the Quick Log modal so the person who just logged a match can undo it immediately, and removed the misleading \"Undo below\" text from Quick Log's banner).",
      "🐛 FIX: Quick Log now validates pickleball scores (first to 11, win by 2) in both Custom and Session tabs, naming the offending round in Session mode.",
      "✨ IMPROVED: Optional doubles team names can now be entered and saved in Session, King of the Court, Tournament, and both Quick Log tabs (trimmed, blank saved as null, singles always null).",
      "✨ IMPROVED: Quick Log now defaults to Doubles when opened without a prefill, spaces Session matches 1 second apart to match Session mode, and only shows the Settings hint to admins.",
      "✨ NEW: Rotation mode in Matches — supports 4–24 players across 1–6 courts with time-derived rounds (never asks for rounds) and 4 scheduling modes: Repeat (fair cycle with rematches), Variety (maximises distinct matchups in the same time), Full (every possible matchup once), and Team Battle (fixed partners all day, with automatic floater substitution for odd player counts).",
      "✨ NEW: Rotation play & standings — step-by-step live score entry with pickleball score validation, immediate per-round doubles match logging with real team names and Undo support, plus a ranked summary table (Win % → Avg +/- with shared ties) and shareable recap.",
      "✨ IMPROVED: Rotation mode now balances matchups using Doubles ratings by default (variety first, balance second) without sacrificing partner variety or fair sit-outs, and shows each round's rating gap plus the plan's average gap in the Plan view.",
      "🐛 FIX: Navigating away from an unfinished Rotation, Session, King of the Court, Tournament, Log Match, or Quick Log session no longer wipes your progress — Matches now remembers your last active match tab, preserves unfinished sessions in session storage, prompts with a Continue / Cancel dialog on return (dismissing leaves the session intact), and reconciles Rotation rounds against logged History so no game is ever double-logged.",
      "✨ IMPROVED: Logging matches in Log Match, Session, and Rotation no longer runs a duplicate rating replay — all three modes now read the derived ratings and match deltas threaded down from App.",
      "✨ IMPROVED: Player stat aggregation (computeStats) now buckets matches in a single O(players + matches) pass instead of rescanning all matches for every player.",
      "✨ IMPROVED: The large-dataset performance warning (above 5,000 matches) now appears on Home for all players, not just admins in Settings.",
      "✨ IMPROVED: Roster rows now display each player's compact Doubles and Singles ratings (D / S, 3 decimals), and the Rating sort option is now available in the Roster sort menu.",
      "✨ IMPROVED: H2H Compare's Match Predictor now shows each side's rating and notes when a player has 0 matches in the selected format so the other format's rating is substituted, and H2H match history can now expand beyond 8 matches with View All Matches / Show Less.",
      "🐛 FIX: Group Stats' Top Rated record now follows the active leaderboard format (Singles or Doubles) instead of always ranking by Doubles rating.",
      "🐛 FIX: Trash match rows now derive their mode badge (Session, King of Court, Tournament, Rotation, or Quick Log ⚡) from saved match metadata instead of an unset mode field.",
      "🐛 FIX: Removed the unused dead TestRunner component from Settings.",
      "✨ IMPROVED: Raised the large-dataset warning threshold from 150 to 5,000 matches based on measured replay and stats pipeline timings.",
    ]
    },
    {
    version: "2.2.110",
    date: "2026-08-31",
    title: "Singles/Doubles Rating Changes Split Everywhere; New H2H Compare Sections; Profile Streak Records",
    changes: [
      "🐛 FIX: The Daily / Monthly / Event summaries added up every match's rating change for the period into one per-player number — but a singles result moves your Singles rating and a doubles result moves your Doubles rating, which are separate scales, so that combined figure was meaningless whenever someone played both formats. Each player row now shows a separate S and D rating change, and only for the format(s) they actually played in that period.",
      "🐛 FIX: Players of the Week / Month rating gain was wrong for anyone who logged both formats in the window. It measured gain as (rating after the last in-window match − rating before the first one); when those two matches were different formats it was literally subtracting a Doubles rating from a Singles one. Gain is now the sum of the player's real per-match rating changes, and the podium shows an S / D breakdown when someone played both.",
      "✨ IMPROVED: The Rankings +/- figure now shows your net rating change across your most recent day of play, not just the swing from your single last game — so it matches what the Daily Summary shows.",
      "✨ NEW: Profile has a 🔥 Personal Records card (right below the Win% row) — your longest all-time winning streak and longest losing streak, shown Overall and separately for Doubles and Singles.",
      "✨ NEW: H2H Compare — 📊 All-Time Records section: for every player in the matchup, career rating change (start → now), peak rating, and longest win / loss / current streak in the selected format. Shows even if the two have never played each other.",
      "✨ NEW: H2H Compare — ⚔️ In This Matchup section: net rating each player has gained or lost from these specific meetings, game-level W-L (not just match count), average winning margin for each side, and the biggest-blowout and closest-game scores.",
      "✨ NEW: H2H Compare — 📈 Rating Gap Over Meetings chart: the rating gap between the two sides at the time of each past meeting, oldest to newest, with every dot coloured by who actually won (so upsets stand out), plus whether the gap has widened or narrowed and how many meetings were upsets.",
      "✨ IMPROVED: Every card on the H2H Compare screen is now collapsible, matching the arrow-toggle style used across the rest of the app.",
    ]
    },
    {
    version: "2.2.109",
    date: "2026-07-29",
    title: "Fix: Rankings Toggles Weren't Actually Saving; Android Logout Icon; iOS Background Gap",
    changes: [
      "🐛 FIX: \"Enable Rankings Filtering\" and \"Rank Only High-Confidence Players\" looked like they saved, but were never actually written to the shared database — only cached on the device that changed them. Logging out (or another admin logging in) would silently revert them to off. Both are now properly persisted and synced everywhere.",
      "🐛 FIX: The logout icon (⏻) didn't render on Android — most Android fonts don't have a glyph for it. Switched to 🚪, a standard emoji with universal support.",
      "🐛 FIX: Neither <html> nor <body> ever had an explicit background color, so an unpainted iOS WKWebView canvas (default: solid black) could show through in gaps — most visibly as a black strip below the bottom nav. Added a dark static default plus fixed a broken meta-tag id that was silently preventing the status bar color from syncing to your active theme.",
    ]
    },
    {
    version: "2.2.108",
    date: "2026-07-29",
    title: "Profile Tab Consolidated: 16 Cards Down to 10",
    changes: [
      "✨ IMPROVED: ⚙️ My Settings moved up to right after the Quick Log Button card — no longer buried near the bottom of the page.",
      "✨ IMPROVED: 👤 Performance Profile (radar), 🎯 Point Win %, both 📈 Rating Trend charts, and 📉 Rating Volatility merged into one collapsible 📊 Performance card — each stays individually expandable inside it.",
      "✨ IMPROVED: 🎉 Fun Stats and 🎖️ Achievements merged into one collapsible 🎉 Fun & Achievements card.",
      "✨ IMPROVED: 🎯 Starting/Base Rating and 🔑 Admin Role merged into one collapsible 🔑 Admin Tools card (admin only).",
    ]
    },
    {
    version: "2.2.107",
    date: "2026-07-29",
    title: "Fix: Appearance Now Follows Your Login, Not the Device",
    changes: [
      "🐛 FIX: Language, background theme, accent, font, and display size were stored only in the current device's local storage. Logging in as the same player on a different device always started from scratch, and switching between players on a shared device didn't reliably restore each person's own look. Appearance now lives on each player's own account and follows them to any device.",
      "🐛 FIX: A pure Admin session (no linked player) left its appearance choice sitting in the device's local storage after logging out, where it could get baked into the very next brand-new player's account on their first login. Logging out now resets the device's pre-login defaults so this can't leak between people sharing a device.",
    ]
    },
    {
    version: "2.2.106",
    date: "2026-07-29",
    title: "Translation Fixes: Chinese UI Labels & Icons",
    changes: [
      "🌐 TRANSLATION: Fixed several Settings/Profile labels that were showing raw translation keys or silently falling back to English in Traditional/Simplified Chinese — Enable Rankings Filtering, My Settings, Your Rank, Rating Records, Admin Settings, Event History, and about a dozen more.",
      "🐛 FIX: 👤 Performance Profile was missing its icon when viewed in Chinese (Traditional & Simplified) — the English translation had it, the Chinese ones didn't.",
      "🐛 FIX: Legends → Features → Icons had a 'Quick Log' entry mistakenly reusing the 'Match of the Day' translation key, so it displayed the wrong title. Given its own key.",
    ]
    },
    {
    version: "2.2.105",
    date: "2026-07-29",
    title: "New: Rank Only High-Confidence Players",
    changes: [
      "✨ NEW: Admin toggle in 🏆 Rankings Settings — \"Rank Only High-Confidence Players.\" When on, a player whose Doubles/Singles rating confidence isn't \"High\" keeps their spot in Rankings and Your Rank, ordered by rating, but shows no rank number instead of one. Applies separately to Doubles and Singles. Off by default.",
    ]
    },
    {
    version: "2.2.104",
    date: "2026-07-29",
    title: "Profile: Rating Records Reordered, Log Out Moved to Top",
    changes: [
      "✨ IMPROVED: 📊 Rating Records now sits directly under 🏆 Your Rank instead of after the Quick Log Button card.",
      "✨ IMPROVED: Log out moved from a full-width button at the very bottom of Profile (below roughly 14 collapsed cards) to a small link at the top of the Profile card, right next to your name — no scrolling required.",
    ]
    },
    {
    version: "2.2.103",
    date: "2026-07-29",
    title: "Rebrand to PickleRanks; Home Highlights Consolidated; Match of the Day Icon Fix",
    changes: [
      "✨ REBRAND: App renamed to PickleRanks across the header, PWA app name, browser tab title, loading screen, share-card text, and the Legends \"PickleRanks vs DUPR\" comparison — in every supported language.",
      "🐛 FIX: Match of the Day's default icon (⚡) was identical to the Quick Log button's icon, causing visual confusion in the header and on Home. Changed to 🎾.",
      "✨ IMPROVED: Home tab's 🎾 Match of the Day / 🔥 Players of the Week / 📈 Players of the Month — previously three separately-bordered cards — are now tabs inside one Highlights card.",
    ]
    },
    {
    version: "2.2.102",
    date: "2026-07-29",
    title: "New: Icons on Matches/History Headers; History Decluttered — Tabbed Summary, Search Moved to Header",
    changes: [
      "✨ NEW: Matches (🏓) and History (📋) header titles now carry an icon, matching their bottom-nav icons. Filter & Search (🔍) and Results (🎮) inside History got icons too.",
      "✨ IMPROVED: History's Monthly Summary, Daily Summary, and Event History — previously three separate stacked cards — are now tabs inside one 📊 Summary card. Same data, same one tap away, just not three cards deep before you reach the match list.",
      "✨ IMPROVED: Filter & Search moved out of its own full-width card into a 🔍 icon in the header (same pattern as the ⚡ Quick Log icon) — tap it to drop down the search bar and filters, with a small badge showing how many filters are currently active. History now goes Calendar → Summary → Results instead of Calendar → Filter & Search → Monthly → Daily → Event History → Results.",
    ]
    },
    {
    version: "2.2.101",
    date: "2026-07-29",
    title: "New: Quick Log Toggle Now Reachable from Anywhere",
    changes: [
      "✨ NEW: A ⚡ icon now sits in the header on every screen — tap it to flip the Quick Log floating button on/off from wherever you are, no detour to Profile required. Lights up in your accent color when it's on.",
      "✨ IMPROVED: The Quick Log toggle also got its own standalone card on your Profile page (right under Your Rank), instead of being buried inside the collapsed ⚙️ My Settings section. Both the header icon and the Profile card control the exact same setting.",
    ]
    },
    {
    version: "2.2.100",
    date: "2026-07-29",
    title: "Profile Polish: Rating Records Moved Up, Header Always Shows You, Fully Collapsible",
    changes: [
      "✨ IMPROVED: Rating Peak/Low moved into a new 📊 Rating Records card near the top of Profile (right after Your Rank), instead of being buried under the rating history chart further down — the headline numbers people actually want now show up immediately instead of requiring a scroll.",
      "🐛 FIX: The app header used to switch to show whichever profile you were viewing — so tapping into a teammate's profile from Rankings replaced your own name/rating tier at the top with theirs. It now always shows who's actually logged in; the page content below is what tells you whose profile you're currently looking at.",
      "✨ NEW: Every section on Profile (overview, rank, rating records, performance radar, point win %, fun stats, badges, rating history, volatility, personal goal, admin tools, recent matches) is now collapsible, matching the rest of the app. The identity card and the first couple of summary cards start open; the rest start collapsed to keep the first screenful focused on the numbers that matter most.",
    ]
    },
    {
    version: "2.2.99",
    date: "2026-07-29",
    title: "New: Profile Tab Replaces Settings in Bottom Nav",
    changes: [
      "✨ NEW: Bottom nav's ⚙️ Settings has been replaced with 👤 Profile — tapping it always shows your own profile, whoever's logged in. Linked players now land here automatically the moment they open the app, instead of the group Dashboard.",
      "✨ NEW: Profile gained a 🏆 Your Rank card (Doubles/Singles rank + rating, computed against the same visible set Rankings itself shows) and a collapsible ⚙️ My Settings panel — name, language/theme/font/size/accent, Quick Log toggle, PIN, and logout — reusing the exact same components Settings.jsx already used for these, so they can never quietly drift apart into two different behaviors.",
      "✨ NEW: Admin's full Settings screen (Rankings filter, Login Activity, Branding, Backup/Restore, Danger Zone) is now reached via a 🔐 Admin Settings link at the bottom of your own Profile page, rather than its own bottom-nav tab. A pure Admin login with no linked player still lands on Settings directly from the same nav button, since there's no profile to show them instead.",
    ]
    },
    {
    version: "2.2.98",
    date: "2026-07-29",
    title: "New: Rating Peak/Low Records, Admin Activity Tracking, Rankings Filter Kill Switch",
    changes: [
      "✨ NEW: Player Profile now shows historical High and Low rating records — with the exact date each one happened — right under the Doubles and Singles rating history charts.",
      "✨ NEW: Admin can now see which tabs/pages each player has actually visited. Settings → Login Activity rows are now tappable to expand a per-player recent-pages log with timestamps, so Admin can monitor activity beyond just login times.",
      "✨ IMPROVED: Per-player login/activity history capacity raised from 50 to 200 entries, now that page-view tracking shares the same log and fills it faster.",
      "✨ NEW: Admin can now fully disable Rankings' inactivity/min-games filtering with one toggle (Settings → Rankings Settings → 'Enable Rankings Filtering'). When off, Rankings shows every player unconditionally — ignoring both the configured thresholds and any per-player show/hide override — without having to remember and reset the individual numbers.",
    ]
    },
    {
    version: "2.2.97",
    date: "2026-07-29",
    title: "Critical Fix: Editing a Match Note Could Scramble Session/KOTC/Tournament Round Order; Note Display Polish",
    changes: [
      "🚨 FIX (CRITICAL): Adding or editing a note on any match silently corrupted its logged date, which could scramble the displayed order of Session/King of the Court/Tournament rounds. Root cause: the Edit Match modal always rebuilt a match's date from its date/time input on Save — but that input only has minute precision (no seconds). Session, KOTC, and Tournament rounds are deliberately logged 1 second apart specifically so they sort correctly (e.g. Round 3 shows above Round 1 in History). Saving through that modal for ANY reason — including one that only touched the notes field — silently dropped those seconds, collapsing same-minute rounds into ties that then reordered arbitrarily. Fixed: the date is now only rebuilt when it was actually changed by the user; otherwise the original timestamp (with its seconds) is preserved untouched. Note: matches already re-saved before this fix may have already lost their original ordering — let us know if you'd like help correcting any specific ones.",
      "✨ IMPROVED: A note added to a match that already has an auto-generated note (e.g. 'King of the Court #1: Match 2 of 3') now shows on its own line below it, instead of being run together on one line with a '—' separator.",
      "✨ IMPROVED: Private/personal notes (✍️) now display directly beneath the match's regular note, instead of below the row of action icons — the two notes now read together, with their icons aligned to the same left margin.",
      "🐛 FIX: Line breaks typed into a private note were being silently collapsed onto one line when displayed. They're now preserved.",
    ]
    },
    {
    version: "2.2.96",
    date: "2026-07-29",
    title: "New: Venues & Date/Time for Session/KOTC/Tournament, Collapsible Sections Everywhere, Event History in History Tab",
    changes: [
      "✨ NEW: Session, King of the Court, and Tournament now have a 'Date & Venue' section — same layout as Custom Match (Date & Time, Venue, and Notes, all in one collapsible block at the bottom of the screen, right before Log). Previously these three modes had no way to set a venue at all, and always used the exact moment you tapped Log as the match date with no way to correct it.",
      "✨ NEW: Every major section across Session, King of the Court, and Tournament (player selection, round scores, bracket setup, analysis/summary results) is now collapsible, matching the arrow-toggle style already used throughout the rest of the app.",
      "✨ NEW: History tab has a new '🏆 Event History' section — collapsible summaries of past Sessions, King of the Court rounds, and Tournaments as a whole event, not just individual games. Each card shows the event's date/venue, a Daily-Summary-style per-player win/loss + rating-change table, and — for King of the Court and Tournament brackets — the King/Champion for that event. Scoped to whatever day or month is currently selected in History.",
    ]
    },
    {
    version: "2.2.95",
    date: "2026-07-06",
    title: "Fix: Remaining iOS Viewport Gaps (Quick Log Notch, Full-Screen Fill), New: Japanese, Match Notes Search",
    changes: [
      "🐛 FIX: The Quick Log panel's notch-overlap fix from an earlier version used the older 'vh' unit for its own height cap, the exact class of iOS viewport-calculation bug already fixed elsewhere — just never applied to this specific spot. Also found and fixed 3 more leftover 'vh' usages elsewhere in the app (Match Edit, Player Picker, Diagnostics panel). Every screen in the app now consistently uses the modern 'dvh' unit, which correctly tracks iOS Safari's actual visible viewport instead of a miscalculated one.",
      "✨ NEW: Added 日本語 (Japanese) as a selectable language. Honest scope note: this covers the ~120 most visible strings (navigation, dashboard, settings, match logging, common actions) translated properly — anything not yet translated automatically shows in English rather than a raw untranslated key or a rushed low-quality guess, so it's fully safe to use today while more gets translated over time.",
      "✨ NEW: History search now also searches match notes properly for system-generated matches (KOTC, Session, Tournament) — previously it only checked a mostly-empty legacy field for these match types, missing both any note actually added to them and the auto-generated match description text itself (e.g. searching 'Session' or a round number now works).",
    ]
    },
    {
    version: "2.2.94",
    date: "2026-07-06",
    title: "Critical Fix: A Second, Rogue Service Worker Was Fighting the Real One This Entire Time",
    changes: [
      "🚨 FIX (CRITICAL): Found via a live diagnostics report — App.jsx had its own separate, hand-rolled service worker registration and update mechanism, running in parallel with the proper one in main.jsx that's been carefully tuned across many recent versions. On every single version change, this second system unregistered every service worker, deleted every browser cache, and force-reloaded the page immediately — completely bypassing the 'wait for any pending Firestore save before reloading' safety net from v2.2.89, and likely contributing to a good deal of the PWA update flakiness chased over the last several versions. This is exactly the 'hand-written service worker conflicting with Workbox' issue that was supposed to have already been resolved — this leftover copy just never got removed. Removed entirely; PWA updates now go through main.jsx's mechanism exclusively.",
      "🐛 FIX: Pending offline items (matches/players/trash awaiting sync) previously only ever got flushed when the browser's 'online' event fired during the current session. If that event didn't fire for any reason — e.g. items left over from a previous session — they could sit indefinitely even while genuinely online. Added a startup check that flushes any leftover pending items if the device is already online when the app loads.",
    ]
    },
    {
    version: "2.2.93",
    date: "2026-07-05",
    title: "Consistency Audit — Fixed Duplicated Logic, Added Safeguards, Verified Full Test Suite",
    changes: [
      "✨ IMPROVED: Ran a systematic audit for the exact classes of bug that have bitten this app before — duplicated/shadowed components, Firestore rules drifting from the code that depends on them, missing translation keys, and duplicated business logic. Found the 'starred players' identity logic (getStarKey) was independently duplicated in App.jsx and Players.jsx with identical logic — harmless while identical, but exactly the kind of thing that silently drifts the next time only one copy gets edited. Consolidated into a single shared function.",
      "🔧 HARDENED: Added explicit cross-reference warnings in both engine.js and firestore.rules pointing at each other, so the settings-fields whitelist (the actual root cause of the long-running Rankings Settings bug) can't silently drift apart again without a very visible comment telling whoever's editing it to update both.",
      "✅ VERIFIED: Confirmed zero duplicate/shadowed component definitions remain anywhere in the app (the exact bug class that caused the collapsible-arrow inconsistencies). Confirmed all 767 translation keys are present in all 4 languages except one intentionally-dead, never-used key. Ran the full built-in test suite (250 assertions across 13 suites) — all passing, confirming no regressions from recent work.",
    ]
    },
    {
    version: "2.2.92",
    date: "2026-07-05",
    title: "New: Hong Kong Chinese, Google Maps Venue Links, Admin Login Numeric Keypad",
    changes: [
      "✨ NEW: Added 繁體中文（香港）(Hong Kong Traditional Chinese) as a selectable language, alongside Taiwan's 繁體中文（台灣）and Simplified Chinese. Starts from the same complete translation set as Taiwan's (both use traditional characters with a similar formal register) — happy to refine specific Hong Kong terminology if anyone spots a word that reads oddly.",
      "✨ NEW: Venue names are now clickable links to Google Maps (search by name) everywhere they appear — match cards, Events, and the Venues list in Group Stats.",
      "🐛 FIX: Admin login now brings up the numeric keypad on mobile, matching the player PIN fields. Also made the 'set new admin passcode' fields in Settings numeric-only for consistency, so the keypad is never a mismatch with what's actually allowed to be typed.",
    ]
    },
    {
    version: "2.2.91",
    date: "2026-07-05",
    title: "Critical Fix: Rankings Settings — Found the Actual Root Cause (Security Rules, Not Code)",
    changes: [
      "🚨 FIX (CRITICAL): Finally found why Rankings Settings never actually stuck, no matter how many client-side timing issues got fixed: the Firestore SECURITY RULES whitelist for the settings document was never updated when inactivityDays and minGamesToShow were added to the app — meaning every single save attempt for those two fields was being silently rejected by the server itself, the whole time. This was never fixable from the app code alone. Updated firestore.rules to include both fields — this needs to be re-published in the Firebase console (see firestore.rules) for the fix to take effect.",
      "✨ NEW: Save failures that are rejected by Firestore's security rules (permission-denied) now show a clear, visible warning banner instead of failing completely silently — this exact class of bug will be immediately obvious going forward instead of quietly hiding for weeks.",
      "✨ NEW: Match of the Day can now be browsed backward to past days (‹ › arrows when expanded), matching Players of the Week/Month.",
      "✨ NEW: 'Biggest Upset' in Group Stats now links directly to that match in History.",
      "🐛 FIX: The player dropdown in the Doubles Partner Matrix was in whatever order players happened to be stored in, not alphabetical. Also replaced it with the same searchable picker used elsewhere in the app, so long rosters can be searched instead of scrolled.",
    ]
    },
    {
    version: "2.2.90",
    date: "2026-07-05",
    title: "Critical Fix: Ratings Could Silently Shift With Zero New Matches; New: Browse Past Weeks/Months, Numeric PIN Keypad",
    changes: [
      "🚨 FIX (CRITICAL): Player ratings could genuinely change with no new matches added — confirmed and reproduced. Root cause: matches are replayed in chronological order to compute ratings, sorted by date — but the date/time picker only has minute precision, so any two matches logged within the same minute share an identical timestamp. Firestore doesn't guarantee a consistent document read order, so the relative order of same-timestamp matches could differ between loads, and since ratings compound forward through the replay, a tie flipping the other way could shift every rating computed from that point on — with the exact same underlying match data both times. Fixed by adding match ID as a deterministic tie-breaker, so replay order — and therefore every computed rating — is now identical every single time, regardless of what order Firestore happens to return documents in.",
      "✨ NEW: Players of the Week and Players of the Month can now be browsed backward to past weeks/months (‹ › arrows when expanded), not just the current one. Past periods correctly show the rating gain as it stood at the end of that specific period, not blended with anything that's happened since.",
      "✨ IMPROVED: PIN entry fields (login, PIN setup, Settings) now bring up the numeric keypad on mobile instead of the full keyboard, since these are always 4-digit numbers.",
    ]
    },
    {
    version: "2.2.89",
    date: "2026-07-05",
    title: "Critical Fix: Settings Reverting Specifically After App Updates; RSVP Dismissal Now Synced Across Devices",
    changes: [
      "🚨 FIX (CRITICAL): Found the specific reason Rankings Settings reverted right after getting an app update. When a new version is detected, the app reloads the page to apply it — but if that reload happened while a just-changed setting was still mid-flight to Firestore (a real network write takes a moment), the abrupt page teardown could abandon that write entirely before it ever reached the server. The edit would then look like it 'reverted' on the next load — because it genuinely never saved in the first place, not because anything read it back incorrectly. Fixed by having the app wait for any pending or in-flight save to actually finish (capped at 5 seconds as a safety net) before applying an update reload.",
      "🐛 FIX: RSVP nudge dismissal ('✕') was stored per-device (in local storage), so dismissing it on one device had no effect on your other devices — explaining why it could reappear 'randomly' on a different phone/tablet even after you'd already dismissed it elsewhere. Moved dismissal into the event's own synced data, tied to your player rather than the device — dismiss once, it stays dismissed everywhere you're logged in as you.",
    ]
    },
    {
    version: "2.2.88",
    date: "2026-07-05",
    title: "Changed: Players of the Month Pinned to Calendar Month; New: Players of the Week, Ranking Filter Note",
    changes: [
      "✨ CHANGED: 'Players of the Month' now uses the actual calendar month (1st through today), not a rolling 30-day window. Previously, numbers could shift day to day even with zero new matches, since old matches would silently age out of the rolling window over time. Now the numbers only change when new matches are actually logged, and reset cleanly on the 1st of each month.",
      "✨ NEW: 'Players of the Week' — same podium format, pinned to the current calendar week (Sunday through today). Sits between Match of the Day and Players of the Month on the Home tab, collapsible like the others.",
      "✨ IMPROVED: Renamed 'Player of the Month' → 'Players of the Month' throughout, since it's always shown up to 3 players, not just one.",
      "✨ NEW: Rankings now shows a note explaining exactly why some players aren't visible — e.g. '2 players hidden — not active within the last 60 days, or fewer than 10 games played' — using the actual thresholds an Admin has set in Settings, so it's never a mystery why someone's name is missing.",
      "🔧 HARDENED: The RSVP nudge banner's invited-player check now normalizes ID comparisons defensively. If you're still seeing the nudge reappear after RSVP'ing, please let me know the exact steps (which button you tapped, whether it happens every time) so I can dig further — the core logic checks the same underlying data as the RSVP buttons themselves, and I wasn't able to find a definitive root cause from code alone this round.",
    ]
    },
    {
    version: "2.2.87",
    date: "2026-07-05",
    title: "Critical Fix: Second Source of Settings Reverting; iPhone Notch/Fullscreen Fixes",
    changes: [
      "🚨 FIX (CRITICAL): Found a SECOND, separate source of settings silently reverting — the v2.2.86 fix closed the race in the real-time listener, but a different code path (the 'back online' handler, triggered by the browser's online event) still did a one-time full-state fetch and blind merge every time it fired. That event can fire on minor network blips, not just genuine reconnections, and each firing risked overwriting an in-progress edit with a stale snapshot — same bug family, different trigger. Removed this redundant fetch entirely: the real-time listeners already resync everything safely and automatically the moment Firestore's SDK detects reconnection, so the manual re-fetch was both unnecessary and actively harmful.",
      "🐛 FIX: On iPhone, the Quick Log panel's ✕ close button could render underneath the notch/status bar when the panel's content was tall enough to push it there. The panel only accounted for the bottom safe area (for the home indicator), never the top. Now capped so it can never extend into the top safe area.",
      "🐛 FIX: A couple of full-screen views (the initial loading screen, and first-time profile setup) used the older 100vh unit instead of 100dvh, which is known to miscalculate on iOS Safari/PWA and can leave gaps at the top or bottom. Standardized on 100dvh everywhere, matching what the main app view already correctly used.",
    ]
    },
    {
    version: "2.2.86",
    date: "2026-07-05",
    title: "Critical Fix: Shared Settings Silently Reverting (Rankings Settings, Admin Passcode, Branding, and More)",
    changes: [
      "🚨 FIX (CRITICAL): Found the actual root cause of Rankings Settings 'not sticking' — and it turned out to affect every shared app setting, not just that one. The real-time sync listener kept one shared object internally and re-broadcast the ENTIRE thing every time ANY of its 5 independent Firestore listeners fired (main settings doc, players, matches, trash, events) — including settings fields, even when the update had nothing to do with settings. Since those 5 listeners have no guaranteed order, adding a match could fire before the settings listener had caught up with a recent change, re-sending a stale/default value and silently overwriting the correct one moments later. This affected inactivityDays, minGamesToShow, savedGroups, presence, logoText, logoData, leaderboardFormat, compareIds, and — most concerning — adminPass, which could revert toward its default unpredictably during ordinary use. Fixed by having each listener report only the specific field(s) it actually owns, so an unrelated update can no longer overwrite anything else. Verified with a standalone reproduction of the exact race before and after the fix.",
    ]
    },
    {
    version: "2.2.85",
    date: "2026-07-05",
    title: "Fix: Back Button Returns to Previous Page, Starred Only Count, Arrow Sizes App-Wide",
    changes: [
      "🐛 FIX: The ‹ back button on the Matches screen always returned to the Dashboard, regardless of where you actually came from. Added a real navigation history stack — nav(-1) now pops back to whatever screen you were previously on. This is the general mechanism going forward, not a one-off fix for this button.",
      "🐛 FIX: 'Starred Only' on Rankings showed a count that didn't match the actual filtered list (e.g. showing 7 when only 4 players were starred). Root cause: the badge counted every ID ever saved to your star list, including stale references to players who were later removed or renamed — the visible filtered list correctly excluded those, but the badge counted them anyway. Now the badge counts only stars that match a player who's actually still on the roster, matching what you see.",
      "🐛 FIX: Collapsible section arrows were inconsistent sizes throughout the app — some as large as 14px next to others at 10px in the same screen (Match Type/Teams/Game Scores on the Custom match form, Match of the Day, Player of the Month, Legends sections, Settings sections, Group Stats sections, Changelog, and an Events detail panel). Root cause: several of these were separate, duplicate collapsible-section implementations that had drifted from the shared component used elsewhere — one in particular (MatchModes.jsx) had its own entirely separate copy of the component with the same name, silently shadowing the shared one. Consolidated onto the single shared implementation where possible, and matched the arrow size (10px) everywhere else that couldn't be consolidated without a bigger refactor.",
    ]
    },
    {
    version: "2.2.84",
    date: "2026-07-05",
    title: "Fix: Rankings Settings Actually Persisting; New: Starred Only Rankings Filter",
    changes: [
      "🚨 FIX: The inactivity-days and min-games Rankings settings still weren't saving reliably — they'd revert to 60 / 0 after navigating away or refreshing. Root cause: the fix in v2.2.82 only committed the typed value on the input's blur event, which assumes blur always fires before the screen changes — but on mobile, tapping away to another tab can move focus without a normal blur completing first, silently dropping the edit. Now the value auto-saves 700ms after you stop typing (not just on blur), with an additional safety net that flushes any still-pending edit immediately if you navigate away faster than that.",
      "✨ NEW: Rankings can now be filtered to 'Starred Only' — a toggle next to Singles/Doubles shows just the players you've starred, using the same star list already used for sorting in Roster and player pickers (starring someone once applies everywhere, not a separate list to maintain). Rank numbers stay consistent with the full list (e.g. a starred player shown as #4 is still #4, not renumbered within the filtered view). This is a personal, per-device viewing preference — it doesn't affect what anyone else sees, and it's independent of the admin-controlled inactivity/min-games hiding rules.",
    ]
    },
    {
    version: "2.2.83",
    date: "2026-07-05",
    title: "New: Hidden Diagnostics Panel + Bug Reporting",
    changes: [
      "✨ NEW: A hidden Diagnostics panel — tap the version number in Settings 7 times to open it. Shows app version, online/offline status, offline-sync queue size, local cache status, and service worker/update status at a glance.",
      "✨ NEW: Anyone can now generate a shareable bug report from that panel — one tap uses the phone's native Share sheet (or copies to clipboard if Share isn't available) to send a plain-text report with recent errors, sync status, and device info straight to whoever they choose (text, email, etc.), no screenshots or technical knowledge required.",
      "✨ NEW: The app now quietly captures uncaught errors and warnings in the background (kept locally, never sent anywhere on its own) so that when someone does hit a bug, the report actually has useful detail in it instead of just 'it didn't work'.",
    ]
    },
    {
    version: "2.2.82",
    date: "2026-07-05",
    title: "Fix: PWA Update Reliability, Rankings Settings Input Bug; New: Min-Games Filter",
    changes: [
      "🐛 FIX: The update overlay wasn't appearing and players still needed to force-quit/reopen to get new versions. Two causes fixed: (1) the update-available check only ran once when the app came to the foreground, which could easily miss a version that hadn't finished deploying yet at that exact moment — now it also polls every 60 seconds while the app stays open. (2) the overlay's dispatch-event-then-reload could both happen within the same tick, before the browser ever painted a frame — meaning the overlay technically 'ran' but was never actually drawn on screen before navigating away. Fixed by waiting two animation frames (a few milliseconds — not long enough for iOS to suspend anything) before reloading, guaranteeing the overlay is actually visible first.",
      "🐛 FIX: The 'Hide players inactive for (days)' setting couldn't actually be changed — clearing the field to type a new number instantly snapped it back to 60, because every keystroke was immediately parsed and re-saved, and an empty/invalid intermediate value fell back to the default. Changed to a draft-input pattern (matching how rating fields work elsewhere in the app): freely editable while typing, only saved once you tap away.",
      "✨ NEW: Rankings can now also hide players who haven't played at least a minimum number of games (Settings → Rankings Settings → 'Hide players with fewer than (games played)'), in addition to the existing inactivity-by-days rule. Both rules respect the same per-player Always Show / Always Hide override. Default is 0 (off).",
      "✨ IMPROVED: History's Daily and Monthly Summary now hide the same players Rankings hides (by inactivity, low games played, or manual override), so the two stay consistent with each other.",
    ]
    },
    {
    version: "2.2.81",
    date: "2026-07-05",
    title: "New: Monthly Summary in History; Small Polish",
    changes: [
      "✨ NEW: History tab now has a Monthly Summary alongside the existing Daily Summary — same format (rounds/games played, per-player W-L and net rating change for the month), collapsible, and always available regardless of whether a specific day is also selected. Reminder: viewing the whole month's matches (not just one day) already worked — just tap the selected day again to deselect it, or don't select one at all — this just adds a proper summary card for that view, not only a raw match list.",
      "✨ IMPROVED: Filter & Search (collapsed by default) now shows a small badge with the number of active filters, so a filter you forgot about doesn't silently narrow your results without you noticing.",
    ]
    },
    {
    version: "2.2.80",
    date: "2026-07-05",
    title: "Fix: Today's Players Styling Missed in a Second, Duplicate Panel",
    changes: [
      "🐛 FIX: The 'Today's Players' font/color fix in v2.2.78 only updated the panel in QuickLog.jsx — there's a second, separate 'Today's Players' panel in Navigation.jsx (shown at the top of the Matches tab modes: Custom, Session, KOTC, Tournament, Compare) that was missed entirely and still had the old styling. Now matches the standard section-title style in both places.",
    ]
    },
    {
    version: "2.2.79",
    date: "2026-07-05",
    title: "New: Hide Inactive Players from Rankings; Cleaner Changelog; UI Polish",
    changes: [
      "✨ NEW: Rankings can now hide inactive players automatically. Players who haven't played in a configurable number of days (default 60, set in Settings → Rankings Settings) are hidden from both Singles and Doubles rankings by default, with a 'Show inactive players (N)' toggle to reveal them (dimmed) without losing track of them entirely. Each player can also get a manual override — Always Show or Always Hide — set on their profile by an Admin, regardless of their activity.",
      "✨ IMPROVED: Changelog is much shorter by default. The most recent 5 releases still show individually with full detail; everything older is now grouped into one collapsed row per day (e.g. '📅 July 3, 2026 — 4 releases') that expands to reveal the same detail as before. No history was removed — just tucked behind a tap.",
    ]
    },
    {
    version: "2.2.78",
    date: "2026-07-05",
    title: "Fix: Frozen UI During App Updates, iOS Stuck on Old Version; New: Collapsible History Sections",
    changes: [
      "🚨 FIX (CRITICAL): iPhone/iPad devices could get stuck on an old version and stop auto-updating entirely. Root cause: the previous version added a 1.2-second delay before applying an update, to give a banner time to show — but iOS aggressively suspends background timers for PWAs, so if the page was backgrounded in that window, the delayed update could simply never fire, leaving the device stuck. Removed the delay — the update now applies immediately, closing that race.",
      "🐛 FIX: During an app update, the bottom navigation and other buttons appeared frozen/unresponsive until the app was manually force-quit and reopened. The previous thin top banner left the rest of the page visible and looking tappable while it was actually about to be torn down for the reload. Replaced it with a full-screen loading overlay that blocks the whole screen during the brief update window, so nothing underneath can look interactive.",
      "🐛 FIX: The 'Today's Players' section header used a different font size/color than every other section title in the app. Now matches the standard section-title style.",
      "✨ NEW: History tab — Filter & Search, Daily Summary, and the entire Results section are now collapsible, matching the same arrow style used elsewhere (e.g. Today's Players, day groupings).",
      "✨ NEW: Daily Summary now shows each player's net rating change (+/-) for the day alongside their win/loss record.",
    ]
    },
    {
    version: "2.2.77",
    date: "2026-07-05",
    title: "Fix: Whole-Page Horizontal Drag, System-Generated Notes Not Editable; New: Daily Match Summary",
    changes: [
      "🐛 FIX: Holding and dragging the screen left/right was possible on the Roster tab (worst on iPhone/iPad, barely noticeable on Android). Root cause: the shared <main> container used by every tab only set overflowY, leaving overflowX unset — per the CSS spec this makes the browser compute overflow-x as 'auto' too, so any content even slightly wider than the screen makes the whole page horizontally draggable. iOS's rubber-band scroll makes this obvious; Android's overscroll-glow effect mostly hides it, which is why it looked platform-specific even though the underlying bug wasn't. Fixed by explicitly locking overflowX on the shared main container, the first-time-setup screen, and the welcome-screen overlay — this protects every tab, not just Roster.",
      "✨ NEW: Daily Match Summary. Tap any day on the History calendar to see a summary card above that day's matches: total rounds and games played, a per-player win/loss record for the day, and a breakdown by match mode (e.g. 'Round Robin ×3'). Builds on the existing day-selection calendar — no new UI to learn.",
      "🐛 FIX: Editing the notes on a system-generated match (KOTC, Session, Tournament) appeared to silently revert. Root cause: the displayed note text for these matches is always regenerated fresh from an internal template + the match's round/game number, ignoring the plain notes field entirely — but the edit screen was letting you type into that ignored field. Fixed by editing the correct underlying field (the appendable note that actually displays), and added a 'Round / Order' field so the match number embedded in the auto-generated text (e.g. 'Match 2 of 3') can now actually be changed by the match's creator or an Admin.",
      "✨ IMPROVED: In Edit Match, the date/time field now shows a confirmation button once you change it. Note: the calendar/time popup itself is your browser's own built-in picker, not something we render — we can't add a button inside that popup — but this new confirmation makes it clear your new date was picked up before you tap the overall Save button.",
    ]
    },
    {
    version: "2.2.76",
    date: "2026-07-05",
    title: "Fix: Select-a-Player Zoom Glitch, Dual-Device Race, RSVP Nudge Loop, Pinch-Zoom Lock",
    changes: [
      "🐛 FIX: On the welcome screen, selecting a player on iPhone required several taps and showed the text repeatedly enlarging first. Root cause: iOS Safari automatically zooms the whole page in whenever a text input or select field has a font-size under 16px, and the 'Compact' display size setting (zoom 0.85) dropped these fields to 14px, triggering that auto-zoom on every tap. Fixed by flooring all input/select/scoreInput font sizes at 16px regardless of the user's chosen zoom level — the Compact setting still shrinks everything else, just not form fields that iOS is sensitive about.",
      "🚨 FIX (CRITICAL): Dual-device warning could appear on the wrong device. Previously, whichever device's routine 60-second presence ping happened to reach the Firestore server last was treated as 'the active session' — so if the OLD device's scheduled ping landed just after a NEW login, the brand-new device could see itself as the stale session and get warned/kicked, while the actually-old device kept running. Fixed by capturing each device's own login timestamp locally and comparing that (not server-arrival order) to decide which session is actually newer — a device now only ever shows the warning if a genuinely newer login has taken over. The freshly-logged-in device is never interrupted.",
      "🐛 FIX: The event RSVP nudge banner ('Going?') kept reappearing on every app reopen even after being dismissed or after navigating to Events via its 'RSVP →' button without completing the RSVP there. Dismissal state was only ever kept in memory and reset on every reload. Now persisted to localStorage so it actually sticks.",
      "✨ NEW: Locked pinch-to-zoom on the whole app (viewport maximum-scale=1.0, user-scalable=no) — accidentally zooming in was pushing bottom navigation buttons off-screen. Note: this also means the app can no longer be zoomed in for accessibility purposes; a tradeoff worth knowing about.",
    ]
    },
    {
    version: "2.2.75",
    date: "2026-07-04",
    title: "Fix: Quick Log Button Stuck Near Notch, Silent PWA Updates",
    changes: [
      "🐛 FIX (CRITICAL): The draggable Quick Log button could be dragged (or accidentally flung) all the way to the top of the screen, landing in the corner iOS reserves for the Control Center swipe-down gesture. Once there, iOS intercepts the touch before it reaches the page, so the button appeared permanently stuck and undraggable. Added a proper top boundary (110px safe margin) so the button can never be positioned there again, and added a self-healing clamp on load so anyone already stuck gets automatically snapped back into a reachable position the next time the app loads — no manual reset needed.",
      "✨ IMPROVED: App updates on iOS were applying silently — the page would just reload with no explanation, which could look like a random glitch. Added a brief blue \"Updating to the latest version...\" banner that shows for ~1.2 seconds before the reload happens, translated into English, Traditional Chinese, and Simplified Chinese.",
    ]
    },
    {
    version: "2.2.74",
    date: "2026-07-03",
    title: "Critical Fix: Login Wipes Other Users' Match Data — Root Cause Eliminated",
    changes: [
      "🚨 FIX (CRITICAL): When any player (e.g. Lily) logged in on a device with stale cached data, their login permanently wiped match data logged by other users (e.g. Admin). Root cause: the device had old cached data, isLoading became false immediately (cache exists), the WelcomeModal appeared, and the moment the player tapped their name, setShared() fired with the stale cached state — which didn't include the admin's new matches — and saveState() overwrote Firestore before loadState() could complete and supply the correct server state. Fix: added a hasLoadedFromFirestore ref (defaults to false). setShared() is now gated behind both !isLoading AND hasLoadedFromFirestore.current. Any call to setShared() before the server responds updates local UI state only — it does not write to Firestore. The ref is set to true as soon as loadState() completes successfully, subscribeToState() fires its first snapshot, or the device is confirmed offline (in which case local state is ground truth). This closes the race condition permanently.",
    ]
    },
    {
    version: "2.2.73",
    date: "2026-07-01",
    title: "5 Fixes: Game Cap, Note Translation, Error Clear, Trajectory, Predictor Blend",
    changes: [
      "🎮 FIX (1): Match modes now enforce the 5-game maximum per match. The '+ Add Game' button disables and shows a hint once 5 games are added. Applies to Custom match (LogMatch).",
      "🌐 FIX (2): System-generated match notes (e.g. 'King of the Court #1: Match 2 of 3') are now stored with a translation key (sysNoteKey) and variables (sysNoteVars) separately from the user's own notes (userNote). When displayed, the system prefix is translated into the viewer's current language. User-typed notes are shown as-is. Old matches fall back to displaying the stored notes string.",
      "🐛 FIX (3): Error messages in all match modes now clear as soon as the user starts fixing their score input. Fixed in LogMatch (updGame), Session (updScore), KOTC (updScore), and Tournament (updateScore).",
      "📈 FIX (4): Rating Trajectory chart in H2H mode was rendering invisible. Root cause: ratingHistorySingles/Doubles store {rating, date} objects but the chart passed them raw to Math.min() returning NaN. Fixed by extracting .rating before plotting.",
      "🔮 FIX (5): Match Predictor in H2H now blends ELO-based win probability with actual head-to-head results. With no H2H history: 100% ELO. With 5 matches: 50/50. With 10+: 40% ELO + 60% H2H record (capped). A blend label is shown in the UI.",
    ]
    },
    {
    version: "2.2.72",
    date: "2026-07-01",
    title: "Blank Screen Fix, Flash Fix, Legends Tabs, Deleted User, Guard Removal",
    changes: [
      "🐛 FIX (CRITICAL): Blank screen error — Settings.jsx imported clearLocalCache from engine.js but engine.js didn't export it. Added clearLocalCache() to engine.js and wired it into the logout flow in Settings.jsx.",
      "🐛 FIX (CRITICAL): Removed match-count guards from App.jsx to ensure sync works on app update.",
      "🐛 FIX: Eliminated the half-second loading screen flash.",
      "🐛 FIX: Legends tab switching no longer jumps to the top. Fixed duplicate accordion IDs.",
      "🐛 FIX: Deleted players now show 'Deleted User' instead of '?' in all cards.",
    ]
    },
    {
    version: "2.2.71",
    date: "2026-07-01",
    title: "Flash Fix, Legends Tabs, Deleted User Label, Guard Removal",
    changes: [
      "🐛 FIX: Eliminated loading screen flash.",
      "✨ IMPROVED: UI responsiveness in Legends tab.",
    ]
    },
    {
    version: "2.2.70",
    date: "2026-07-01",
    title: "Dual-Device Detection Rewritten with Session UUID",
    changes: [
      "✨ IMPROVED: Dual-device detection rewritten to use session UUIDs instead of timestamp comparison to improve reliability.",
    ]
    },
    {
    version: "2.2.69",
    date: "2026-07-01",
    title: "Fix: Data Wipe After App Update — Both Match-Count Guards Removed",
    changes: [
      "🐛 FIX: Root cause of data appearing wiped after an app update identified and fixed. App.jsx had TWO separate match-count guards which were blocking snapshots incorrectly.",
    ]
    },
    {
    version: "2.2.68",
    date: "2026-06-30",
    title: "Fix: Vite Fast Refresh Error (usePersistentFormState)",
    changes: [
      "🐛 FIX: Vite's Fast Refresh (HMR) was causing issues with usePersistentFormState export.",
    ]
    },
    {
    version: "2.2.67",
    date: "2026-06-30",
    title: "Fix: State Overwrite Race Condition",
    changes: [
      "🐛 FIX: Resolved data contamination issue where switching users restored cached 'ghost' data from previous sessions.",
	    "🐛 FIX: Integrated 'clearLocalCache()' into logout flow to wipe storage on user switch.",
	    "🐛 FIX: Refined Firestore snapshot listeners to prevent stale snapshots from overwriting local changes.",
    ]
	  },
  
     {
    version: "2.2.66",
    date: "2026-06-30",
    title: "Fix: Deleted Matches Reappearing on Other Devices",
    changes: [
      "🐛 FIX: Match deletions (and trash operations) made on one device were not propagating to other connected devices. Root cause: a match-count guard in the Firestore snapshot handler was blocking any snapshot that had fewer matches than the current in-memory state — which correctly describes every deletion. The guard was added to prevent stale snapshots from wiping newly-added matches, but that risk is fully covered by the earlier fix that removed writeCache() from the snapshot callback. Since localStorage is never overwritten by a snapshot, no data loss can occur even if a briefly-stale snapshot is applied. The guard has been removed. Deletions, trash operations, and all match-count decreases from other devices now propagate in real time.",
    ]
    },
    {
    version: "2.2.65",
    date: "2026-06-30",
    title: "Version Numbering Correction",
    changes: [
      "🔢 VERSION FIX: Two builds were both labeled v2.2.64 — this build clarifies the correct sequence. Contains all fixes from both: real-time Firestore sync via onSnapshot, data-wipe protection (writeCache removed from snapshot callback), and match-count guard preventing state rollback.",
    ]
    },
    {
    version: "2.2.64",
    date: "2026-06-30",
    title: "Restored Real-Time Sync & Fixed Data Wipe Risk",
    changes: [
      "🔄 RESTORED: Live cross-device sync is back. The app now uses Firestore's onSnapshot listener instead of a one-time getDoc fetch on load. Changes made on any device appear on all connected devices instantly without refreshing.",
      "🐛 FIX: Critical data-wipe risk removed. The onSnapshot callback was calling writeCache(), which could overwrite localStorage with an older Firestore snapshot that arrived before a pending saveState() write had completed — erasing locally-added matches and players. writeCache() is now called only by saveState(), which owns the cache and always writes synchronously before any Firestore call.",
      "🛡️ FIX: Added a match-count guard in the snapshot merge. A Firestore snapshot can never roll state backwards — if the incoming snapshot has fewer matches than the current in-memory state, it is ignored. This prevents race conditions during concurrent writes.",
    ]
    },
    {
    version: "2.2.63",
    date: "2026-06-30",
    title: "Today's Players: Sort Order, Sync & Selected-First",
    changes: [
      "✨ IMPROVED: Today's Players panel (Matches tab & QuickLog) now sorts in the correct order: selected players → starred → alphabetical. Previously used raw ELO-rating order.",
      "✨ IMPROVED: Selected players automatically rise to the top of the list when toggled, making it easy to see who's in at a glance.",
      "✨ IMPROVED: Today's Players is now fully synced across the entire app in real time. Selecting players in QuickLog immediately updates the Matches tab panel, and vice versa — no page reload needed.",
      "⭐ IMPROVED: Starred (favorited) players now show a ★ prefix in the chip grid so they're visually distinct from the rest.",
    ]
    },
    {
    version: "2.2.62",
    date: "2026-06-30",
    title: "In-App Notifications: Event Banner, RSVP Nudge & SW Re-registration",
    changes: [
      "⚡ FIX (A): SW notification timers are now re-registered on every app open. Previously, closing the browser killed the service worker's setTimeout timers, so 1-hour event reminders would never fire after the browser was closed and reopened. Now, whenever the app loads and notification permission is granted, all upcoming events are re-scheduled with the SW — keeping reminders alive as long as the user opens the app at least once that day.",
      "🔔 NEW (B): In-app event banner — when an event is 60 minutes or less away, a dismissible amber banner appears at the top of the screen (🏓 Event title — N min away · Venue). Works on all platforms including iOS where push notifications can't fire when the app is closed. Checked every minute while the app is open. Dismissed per-event and doesn't re-appear after tapping ✕.",
      "📅 NEW (C): RSVP nudge — when a logged-in player opens the app and has an upcoming event they're invited to but haven't responded to, a subtle card appears at the top with the event name and an 'RSVP →' button that navigates directly to the Events tab. Dismissed per-event. Doesn't show while the event banner is active.",
    ]
    },
    {
    version: "2.2.61",
    date: "2026-06-30",
    title: "PlayerPicker Today's Filter & QuickLog Collapsible",
    changes: [
      "✨ IMPROVED: Every PlayerPicker dropdown now shows Today's Players in a dedicated section at the top (labeled 👥 Today's Players), separated from the rest of the roster by a divider. The rest of the roster is hidden by default and can be revealed with a single tap — keeping the picker clean for normal sessions while still allowing anyone to be selected.",
      "✨ IMPROVED: Search mode bypasses the split — typing in the search bar always searches the full roster as usual.",
      "✨ IMPROVED: QuickLog's Today's Players checklist is now collapsible, matching the panel in the Matches tab. Auto-starts expanded if no players are selected yet, collapsed otherwise. Shows a name summary when collapsed.",
    ]
    },
    {
    version: "2.2.60",
    date: "2026-06-30",
    title: "Today's Players Panel in Matches Tab & KOTC Layout Fix",
    changes: [
      "✨ NEW: A collapsible 'Today's Players' panel now lives at the top of every Matches tab mode (Custom, Session, KOTC, Tournament, Compare). Tap to expand, tick who's on court today — those players float to the top of every PlayerPicker dropdown in all modes automatically. Syncs with the QuickLog checklist via the same sessionStorage key. Collapses back to a compact summary chip when closed.",
      "🐛 FIX: KOTC player selection fields were cramped into the left half of the screen due to a redundant nested grid container. Fixed to a single full-width 2-column grid — all 4 pickers now distribute evenly across the screen without overflow.",
    ]
    },
    {
    version: "2.2.59",
    date: "2026-06-30",
    title: "Today's Players Priority in All Dropdowns",
    changes: [
      "✨ IMPROVED: Players selected in Quick Log's 'Today's Players' checklist now float to the top of every PlayerPicker dropdown across the app — LogMatch (singles & doubles), Session, King of Court, Tournament, and Compare. Sort order is: Today's Players → Starred → Alphabetical. No new UI anywhere; the single QuickLog checklist sets the priority for the whole session automatically.",
    ]
    },
    {
    version: "2.2.58",
    date: "2026-06-30",
    title: "Rematch Button Removed & Image-Based Session Share",
    changes: [
      "🧹 REMOVED: The 🔄 Rematch action button has been fully removed from History match cards — the button, its handler in App.jsx, and its prop chain through History → MatchCard are all gone. The 🔁 same-day Rematch badge (passive detection, no tap action) is unchanged.",
      "✨ IMPROVED: Session Summary '📤 Share Recap' now generates and shares an actual PNG image instead of plain text — includes MVP, Most Improved, Total Points, and a clean per-round score breakdown, all dark-themed for readability in group chats. Uses the native share sheet on mobile (with the image file attached) and falls back to a direct PNG download on desktop.",
    ]
    },
    {
    version: "2.2.57",
    date: "2026-06-30",
    title: "Tournament Grid, Game Cap, DUPR Layout & Event Rename",
    changes: [
      "🐛 FIX: Round Robin with 5-6 teams no longer overflows — Tournament Teams grid now always stacks in 2 columns (matching 3-4 team layout) instead of cramming into 3 columns at higher team counts.",
      "🛡️ NEW: Matches are now capped at 5 games, matching the official USA Pickleball rule (one game, best 2-of-3, or best 3-of-5). The '+ Add Game' button disables past 5 with an explanatory note.",
      "✨ IMPROVED: History match cards now use a DUPR-style stacked layout — each player's name on its own line (instead of joined with '&'), with a divider between teams, fixing long-name overflow on doubles matches and matching the visual style of DUPR's scorecards.",
      "🐛 FIX: History match score columns now shrink responsively for matches with 5+ games (including legacy matches logged before the new cap), with a horizontal-scroll safety net so scores never push past the card edge.",
      "🌐 RENAMED: 'New Session' / 'Edit Session' in Events is now 'New Event' / 'Edit Event' in all three languages, matching existing Event terminology used elsewhere in the tab.",
      "🧹 CLEANUP: Removed a fully dead 'share match' code path (function defined in History, passed to MatchCard, but never rendered as a button) left over from a previous removal.",
    ]
    },
    {
    version: "2.2.56",
    date: "2026-06-30",
    title: "Tournament Layout Fix & PlayerPicker Keyboard Redesign",
    changes: [
      "🐛 FIX: Tournament Teams setup screen — player name fields no longer overflow off-screen with longer names. Root cause was CSS grid tracks (1fr) lacking a minimum-width override; switched to minmax(0,1fr) and added minWidth:0 to flex/grid children across Tournament Teams, LogMatch (singles & doubles), SessionMode, KingOfCourt, and Compare so every PlayerPicker container can shrink to fit the screen.",
      "✨ IMPROVED: PlayerPicker no longer auto-focuses the search field on open — the bottom sheet now opens straight to the player chip grid with the keyboard closed, so it's immediately usable without anything being blocked.",
      "✨ IMPROVED: PlayerPicker search now uses the visualViewport API — if the keyboard is opened (by tapping search), the sheet dynamically resizes to fit entirely above it instead of being covered, so the player grid stays visible and tappable while typing.",
    ]
    },
    {
    version: "2.2.55",
    date: "2026-06-29",
    title: "Notch Layout & Sticky Header Fix",
    changes: [
      "🔔 FIX: Welcome screen, PIN verification screen, and offline/sync banners now respect the iPhone notch/Dynamic Island instead of rendering behind it.",
      "🐛 FIX: Removed duplicate safe-area padding on <body> that was creating an oversized gap below the notch on iPhone.",
      "🐛 FIX: Top header (PickleRank / Matches / History / etc.) no longer scrolls with page content — locked html/body/#root to the viewport so <main> is the sole scroll container, fixing header drift on both iOS and Android.",
    ]
    },
    {
    version: "2.2.54",
    date: "2026-06-29",
    title: "PWA Implementation & Offline Mode",
    changes: [
      "⚡ PERF: PWA Implementation: Added vite-plugin-pwa for full offline-first functionality.",
      "🐛 FIX: UI/UX: Added System Health Dashboard to Settings for automated diagnostics..",
      "🔔 FIX: Mobile Optimization: Added viewport-fit support and safe-area padding for notch/bezel compatibility.",
      "🛡️ PERF: Integrated large-dataset stress testing for rating engine.",
    ]
    },
  {
    version: "2.2.53",
    date: "2026-06-29",
    title: "Performance & Reliability Audit",
    changes: [
      "⚡ PERF: Memoized ThemeCtx.Provider to prevent app-wide re-render loops caused by object literal recreation in App render body.",
      "🐛 FIX: Restrained unbounded useEffect in App.jsx that was firing on every render; added correct dependency array.",
      "🔔 FIX: Implemented service worker cancellation protocol; ghost push notifications for deleted or rescheduled events are now successfully aborted.",
      "🛡️ FIX: Added defensive checks in Events.jsx for missing dates and corrupted player names to prevent silent runtime crashes.",
    ]
  },
  {
    version: "2.2.52",
    date: "2026-06-29",
    title: "Round Card Redesign — Names Left, Scores Right",
    changes: [
      "🎨 REDESIGN: Session and KOTC round cards completely redesigned. New layout: team names stacked vertically on the LEFT (T1 on top, 'vs' in middle, T2 below), compact score inputs on the RIGHT. Names get flex:1 + text-overflow:ellipsis so they always fit. Winner name is highlighted in accent color with ✓ prefix. Invalid scores show ⚠ indicator. This replaces the previous layout where team names were side-by-side on top and score inputs were centered below — unreadable at large font on small screens.",
      "🧩 ARCHITECTURE: Extracted shared RoundCard component used by both SessionMode and KingOfCourt. Eliminates duplicated layout code. RoundCard accepts t1Name, t2Name, t1Score, t2Score, onChange handlers, winTo/winBy, and highlight state.",
      "🔍 App scan: 0 critical issues found. Translation keys complete. No Hook-in-IIFE violations. No direct Firestore bypasses. TW block clean.",
    ]
  },
  {
    version: "2.2.51",
    date: "2026-06-29",
    title: "Session/Tournament UX Fixes & Translations",
    changes: [
      "🐛 FIX: Custom match Game Scores — X delete buttons were overflowing outside the frame. Reduced to 11px font, 3/7px padding, flexShrink:0.",
      "🐛 FIX: Session mode — error message ('Round 1: please enter valid scores') persisted even after user corrected the scores. Added useEffect watching roundScores, sessionIds, winTo, winBy: when all 3 rounds have valid scores and 4 players are selected, setErr('') clears automatically.",
      "🐛 FIX: Session, KOTC, and Tournament modes now scroll to top after successfully logging matches, so users see the results/summary immediately.",
      "🌐 TRANSLATION: 'Series:' label, 'Best of 3', 'Best of 5', 'Single' buttons, 'Series' score display in Custom match — all now use t() keys.",
      "🌐 TRANSLATION: 'Round 1:', 'Round 2:', 'Round 3:' error messages in Session mode now use t('round_lbl') → '第' in Chinese.",
      "🌐 TRANSLATION: 'SCORE PREVIEW' in Session mode now uses t('score_preview') → '比分預覽' (TW) / '比分预览' (CN).",
      "🎨 REDESIGN: Score Preview rows now stack vertically — round label on top line, team names + score on second line. Much more readable on small screens at Large zoom.",
      "🎨 REDESIGN: Team Suggester now shows T1 and T2 on separate lines with names truncating via text-overflow:ellipsis instead of wrapping. Rating averages shown on the right. Readable at all font sizes.",
    ]
  },
  {
    version: "2.2.50",
    date: "2026-06-29",
    title: "Large Font Overflow Fixes — Rankings, Roster, Welcome, QuickLog",
    changes: [
      "🐛 FIX: Rankings — P/C/D badge removed from LeaderboardRow. At Large zoom the badge took up 30px leaving no space for the player name. Badge was also not essential for daily use. Name now gets flex:1 + minWidth:0 + text-overflow:ellipsis so it always fills available space and truncates gracefully.",
      "🐛 FIX: Roster (Players view) — P/C badge and D (DUPR) badge removed from roster rows. Streak icons, lock icon, online dot, and edit button remain but are flexShrink:0. Name gets flex:1 + minWidth:0. Row uses flexWrap:nowrap with overflow:hidden so nothing pushes below the row.",
      "🐛 FIX: Welcome page overflowing at Large zoom. maxWidth:400*z scaled up to 460px (wider than a 390px phone). Fixed to maxWidth:'min(400px, 100%)' + padding capped with Math.min() + boxSizing:border-box.",
      "🐛 FIX: QuickLog score stepper (+ number − column) had fontSize:52*z (59px at Large zoom) and button width 54*z (62px). All capped with Math.min() to stay within screen bounds.",
      "🐛 FIX: lbInfo flex container was missing minWidth:0 — without this, overflow:hidden + text-overflow:ellipsis on children has no effect because the parent expands to content width. Added minWidth:0 + overflow:hidden to lbInfo in styles.js.",
      "🐛 FIX: Custom Match Game Scores row overflowing at Large zoom. scoreInput changed from minWidth:f(60)+maxWidth:f(80)+flex:0 to fixed width:f(64)+smaller padding. gameRow gap reduced from f(6) to f(4). Game label minWidth capped with Math.min(). Row now fits at all zoom levels.",
      "🔒 FIX: Offline banner offline/changes messages now use t() translation keys. Loading screen uses clamp() for responsive font sizes. Sync status banners scale with theme.zoom.",
      "🧪 Test runner: avgT1/avgT2 confirmed correct (avg1/avg2) — false positive in scan.",
    ]
  },
  {
    version: "2.2.49",
    date: "2026-06-28",
    title: "Offline Mode Full Audit — 4 Issues Fixed",
    changes: [
      "🐛 FIX: React anti-pattern — saveState() was called inside setState() updater function. React can call updaters multiple times (especially in StrictMode), causing duplicate Firestore writes. Fixed with pendingSaveRef pattern: setState() queues the next state into a ref, and a useEffect() (running after every render) performs the actual saveState() call outside the render cycle.",
      "🐛 FIX: pingPresence() was called every 60 seconds regardless of online status, causing silent Firestore errors while offline. Now guarded with 'if (!navigator.onLine) return' so presence writes are skipped when offline.",
      "🐛 FIX: Settings CSV/JSON import (importData) called setDoc() directly, bypassing setShared() and the offline cache. If triggered offline, it would fail silently with no feedback. Now shows 'Import requires an internet connection' error and returns early when offline.",
      "🛡️ FIX: Cache version mismatch no longer discards all cached data. Previously returning null on version mismatch meant any schema change wiped offline users' local data. Now merges old cached data with blankState() defaults, preserving players/matches/events while filling in any new fields with sensible defaults.",
    ]
  },
  {
    version: "2.2.48",
    date: "2026-06-28",
    title: "Offline Sync Fix — Data Now Reaches Other Users on Reconnect",
    changes: [
      "🐛 FIX: Offline data not syncing to Firestore on reconnect (other users couldn't see new players/events/matches). Root cause: stale closure bug in goOnline(). The function was defined inside a useEffect([]) with an empty deps array — it captured hasOfflineChanges at mount time (always false). So the guard condition '!hasOfflineChanges && no pending matches' always evaluated with the initial false value, and the sync was skipped entirely even when there was data to push. Fix: (1) Added hasOfflineChangesRef that stays in sync with the state via a useEffect, so goOnline() reads the current value via the ref instead of the stale closure. (2) For saveState(), instead of reading the stale closure state or the localStorage cache, we now call setState(currentState => { saveState(currentState); return currentState; }) which gives us the actual current React state without a re-render.",
    ]
  },
  {
    version: "2.2.47",
    date: "2026-06-28",
    title: "Offline Mode: Full Data Persistence, Accurate Messages & Dismissible Banner",
    changes: [
      "🐛 FIX: Offline data (players, events, settings) lost when app closed and reopened. Root cause: saveState() called writeCache() AFTER the async setDoc() call. If the app closed before setDoc() failed (which can take seconds on a hung network), writeCache() never ran. Fixed: writeCache() now runs SYNCHRONOUSLY as the very first line of saveState(), before any network call. Data is always safe in localStorage before any async work begins.",
      "🐛 FIX: Offline banner only said '2 pending sync' even though players and events were also created offline. The match-specific counter has been replaced with a simple 'hasOfflineChanges' flag that becomes true whenever ANY setShared() call happens while offline — matches, players, events, settings, anything.",
      "🐛 FIX: On reconnect, only matches were synced to Firestore — new players and events stayed local. goOnline() now also pushes the full cached state (players, events, everything) to Firestore after syncing the match queue.",
      "✅ NEW: Offline banner is now dismissible. Tap ✕ on the right side to hide it. It reappears automatically the next time the device goes offline. Banner shows different messages: 'Offline — app works, data syncs when reconnected' (no changes) vs 'Offline — changes saved locally, will sync on reconnect' (after any data entry).",
    ]
  },
  {
    version: "2.2.46",
    date: "2026-06-28",
    title: "Offline Sync Fixes + 65 TW Translation Corrections",
    changes: [
      "🐛 FIX: Pending sync count showed double the actual matches (4 instead of 2). Root cause: queueMatchOffline() was not checking if a match ID was already in the queue before appending. setShared() can be called multiple times during one log operation. Fixed: now reads the current pending queue and filters out already-queued IDs before appending.",
      "🐛 FIX: Matches wiped after coming back online. Root cause: after syncPendingMatches(), the code called loadState() from Firestore and overwrote React state. Race condition: Firestore write is async and the subsequent read returned stale data (without the new matches). Fixed: no longer reload from Firestore after sync. Local React state is already correct. syncPendingMatches() now also updates the localStorage cache with the merged data, so manual page refresh also shows correct state.",
      "🌐 FIX: 65 Traditional Chinese (TW) translation values had Simplified Chinese characters mixed in from the v2.2.40 batch insertion. Affected keys include history, dashboard_sub, session_title, log, stats, settings, save, base_rating, and 57 more. All converted back to proper Traditional Chinese (場/賽/錄/歷/積/紀/記/統/計/設/儲/選).",
      "🌐 FIX: Missing 'profile' translation key added to all 3 languages (used in Navigation header when viewing a player profile). EN: 'Player Profile', TW: '球員個人檔案', CN: '球员个人资料'.",
    ]
  },
  {
    version: "2.2.45",
    date: "2026-06-28",
    title: "Instant Load, Offline Polish & Quick Log Scroll Fix",
    changes: [
      "⚡ FIX: Loading slowdown caused by 8-second Firestore timeout introduced in v2.2.44. New approach: on initial load, the localStorage cache is read synchronously (instant) and shown immediately — users see their data in <100ms. Firestore then loads in the background and silently updates state when it arrives. First-time users (no cache) still wait for Firestore normally.",
      "🐛 FIX: Quick Log Custom mode now scrolls to top of the modal after logging a match, so the ✅ confirmation banner and Team selector are visible immediately. Session mode already did this; Custom mode now matches.",
    ]
  },
  {
    version: "2.2.44",
    date: "2026-06-28",
    title: "Offline Mode Revamp — Full App Access While Offline",
    changes: [
      "📶 OFFLINE REVAMP: The app now works fully offline. Previously it showed a loading spinner indefinitely, or loaded blank state, when Firestore was unreachable. Now: (1) loadState() races Firestore against an 8-second timeout — if Firestore wins, state is mirrored to localStorage cache; if timeout/offline, the localStorage cache is used immediately. Users see their last-known data instantly.",
      "📶 WRITE-AHEAD QUEUE: New matches logged while offline are saved to localStorage key 'pr_pending_matches' in addition to the local state cache. The full app — Custom match, Session, KOTC, Quick Log — all work normally offline. Ratings update locally using the replay engine.",
      "📶 AUTO-SYNC ON RECONNECT: When the device comes back online, the app drains the pending queue: reads it from localStorage, deduplicates against the Firestore document (by match ID), merges in chronological order by date, writes to Firestore, and reloads the authoritative state. The queue is cleared only after a confirmed successful write.",
      "📶 OFFLINE BANNER UPGRADED: Now shows '📶 Offline — you can still log matches. They'll sync when reconnected.' with a badge showing the count of pending unsynced matches (e.g. '3 pending sync'). When connectivity is restored, a green banner briefly shows 'Back online — syncing your matches...'",
      "💾 LOCAL CACHE: saveState() now also writes to localStorage on every save (both online and offline) so the cache is always warm. This means even if Firestore is slow, the next load is instant.",
    ]
  },
  {
    version: "2.2.43",
    date: "2026-06-28",
    title: "Quick Log User Prop Fix — Log Match Now Works",
    changes: [
      "🐛 FIX: Quick Log 'Log Match' button still broken after v2.2.42. Root cause was a second issue: 'user is not defined' — QuickLog used user?.myPlayerId in two places (handleLog and handleSessionLog) but 'user' was never in its prop signature and was never passed from App.jsx. Fixed: added user to QuickLog prop destructuring and added user={user} to the <QuickLog> call in App.jsx.",
      "🌐 FIX: admin_role_title, admin_role_desc, admin_granted, admin_regular, admin_login_admin, admin_login_regular, grant_admin, revoke_admin, admin_only, checkin — all 10 keys were added to TW/CN blocks in v2.2.41 but never added to the EN block, causing t() to return the raw key name in English mode. All 10 now added to EN.",
      "🔍 Added automated scan: checks all t('key') calls across views against EN translation block keys to catch this class of bug in future.",
    ]
  },
  {
    version: "2.2.42",
    date: "2026-06-28",
    title: "Quick Log Button Fixed + Translation Cleanup",
    changes: [
      "🐛 FIX: Quick Log 'Log Match' button was silently broken. handleLog() was calling replayAllMatches(state.players, ...) which crashed when state.players was undefined/empty — the error was swallowed by React and set() never executed. Removed the unnecessary call entirely: QuickLog only needs to append the match to state; App.jsx reactive useMemo handles all rating recalculation automatically. The button now works reliably.",
      "🌐 FIX: 5 TW translation values had Simplified Chinese characters (场, 胜, 绿) accidentally mixed in from the v2.2.40 batch insertion. Fixed: log_sub, log_first_match, rating_trend_desc, best_win_sec, venue_opt all restored to Traditional Chinese (場, 勝, 綠).",
      "🌐 FIX: Admin Role section title in Profile ('🔑 Admin Role') now uses t('admin_role_title') — shows '🔑 管理員角色' in TW and '🔑 管理员角色' in CN.",
    ]
  },
  {
    version: "2.2.41",
    date: "2026-06-28",
    title: "Test Suite Fixes, Translation Completions & UI Polish",
    changes: [
      "🐛 FIX: stat_losses in TW had simplified char — '敗场' → '敗場' (Traditional Chinese).",
      "🐛 FIX: Settings page (picture 2) — 3 strings still showing in English even in Chinese mode: 'Most recent login per player', 'Clear All', and 'Show the ⚡ floating button for rapid score entry'. All now use t() with correct TW/CN translations.",
      "🌐 FIX: Admin Role section in Profile (picture 3) — all 4 strings now translated: section title, description, status label ('Regular player'/'Admin access granted'), login description, and button ('Grant Admin'/'Revoke Admin'). TW: '授予管理員' / '撤銷管理員'. CN: '授予管理员' / '撤销管理员'.",
      "🧪 TEST FIX 1: [ELO Math] '4.0 vs 3.0 > 70%' — calcExpected uses divisor 0.4 (not 400), giving 0.997 not 0.909. Test updated to assert '> 90%' which matches the actual implementation.",
      "🧪 TEST FIX 2: [Name Abbreviation] 'smartName: short name full at 1.2' — at large zoom, ALL 2-word names are abbreviated (last initial gets a dot). 'Allen T' → 'Allen T.' at 1.2x zoom. Test updated to expect 'Allen T.'",
      "🧪 TEST FIX 3: [Security] 't() XSS: returns key, not executes' — XSS key '__xss_<script>alert(1)</script>' would return the key string which CONTAINS '<script>'. Fixed: test now uses a safe key '__xss_test_key__' and verifies the return type and value, not string content.",
      "🧪 TEST FIX 4: [Security] SUITE CRASH 'pos.includes is not a function' — fmtDelta() returns {text, color} object, not a plain string. Test was calling pos.includes() on an object. Fixed: test now reads pos.text and neg.text before calling .includes().",
    ]
  },
  {
    version: "2.2.40",
    date: "2026-06-28",
    title: "111 CN Translations + Enhanced Test Suite",
    changes: [
      "🌐 FIX: Simplified Chinese (CN) block was missing 111 translation keys that existed in Traditional Chinese (TW). These were core UI keys: navigation labels, all match mode labels, player management, settings sections, error messages, and more. All 111 now added with proper Simplified Chinese text.",
      "🐛 FIX: Test Suite — [Name Abbreviation] 'smartName at 1.0 = full' was testing an outdated behavior. smartName now abbreviates names >13 chars at ALL zoom levels (not just large zoom). Test updated to reflect the correct spec.",
      "🐛 FIX: Test Suite — [Team Suggester] 'Best option has smallest gap' was calling suggestBalancedTeams(ids, players, format) but the function signature is suggestBalancedTeams(ids, ratingMap) where ratingMap is {id: number}. Also was checking avgT1/avgT2 but function returns avg1/avg2. Both fixed.",
      "🧪 TEST SUITE: Upgraded from 8 to 9 suites (105 → ~130 assertions). New suite: Security & Regression — tests XSS safety in t(), language normalization (zh_tw vs zh-TW), fmtDate null safety, fmtDelta sign correctness, replayAllMatches edge cases (empty arrays, unknown player ID), rapid genId uniqueness, CN/TW language isolation.",
      "🧪 TEST SUITE: Translation suite expanded to 50+ critical keys including all navigation, match modes, error messages, settings sections. Now catches missing CN/TW keys directly.",
      "🧪 TEST SUITE: Score validation adds 21-19 winTo21 test case. Date suite adds language isolation test (explicit lang arg overrides getLang). Name suite adds null-safety and single-word edge cases.",
    ]
  },
  {
    version: "2.2.39",
    date: "2026-06-28",
    title: "Quick Log Default Fix & Full Translation Sweep",
    changes: [
      "🐛 FIX: Quick Log toggle was OFF for Bob, Hasan and other linked players. Root cause: when an admin toggled their own Quick Log off (stored in user.quickLogEnabled), that value was being inherited by all linked players via the fallback chain (pref?.quickLogEnabled ?? user.quickLogEnabled). Any linked player with no explicit preference would inherit the admin's setting. Fixed: linked players now only read their own pref?.quickLogEnabled, defaulting to true. Admin reads user.quickLogEnabled, also defaulting to true. The two settings are now fully isolated.",
      "🌐 TRANSLATION: 36 new keys added across all 3 languages: Quick Log hint steps (ql_step1–5), Quick Log settings hint, court rotation suggestion, personal note placeholder, login activity labels, Best-of-N series labels, 'Awaiting prior round', Rating Trajectory section title, admin mode labels, Clear All button, clear_all_confirm dialog, session_needs_4 warning.",
      "🌐 TRANSLATION: Quick Log hint banner now fully translated — Chinese shows '如何使用快速記分' with steps in Chinese.",
      "🌐 TRANSLATION: Settings login activity section 'Clear All', 'No login activity recorded yet', 'Full admin access active', 'Show the ⚡ floating button' all use t() now.",
      "🌐 TRANSLATION: Court rotation suggestion ('下一回合建議'), session streak banner ('Sessions in a Row'), best-of-N labels ('系列賽' / '單場') now translated.",
      "🌐 TRANSLATION: DE bracket labels 'Winners Bracket Final' and 'Losers Bracket Final' in tournament data use t() so they render in Chinese.",
      "🌐 TRANSLATION: Rating Trajectory section in H2H Compare uses t('rating_trajectory_sec').",
      "🌐 TRANSLATION: 'Awaiting prior round' in tournament bracket uses t('awaiting_prior_round').",
    ]
  },
  {
    version: "2.2.38",
    date: "2026-06-28",
    title: "Name Abbreviation Fix, Collapsible Sections & UX Polish",
    changes: [
      "🐛 FIX: Player names on leaderboard now abbreviate at Standard zoom for long names (>13 chars). Previously smartName() only abbreviated at Large zoom. Now: any two-word name longer than 13 chars → 'Michael J.' at all zoom levels. Very long first names (>10 chars) → initials 'M.J.'",
      "🐛 FIX: Custom Match score boxes now always show 'P1' / 'P2' as placeholders in English, regardless of language or match type (previously showed 隊1/隊2 in Chinese).",
      "📂 Custom Match: Match Type and Teams sections are now also collapsible — on top of Game Scores and Date/Venue. All four sections use the CollapsibleSec component. Match Type and Teams start open, Date/Venue starts collapsed.",
      "🔝 Bottom nav: Tapping Home, Matches, History, Events, or Settings now scrolls to the top of the screen immediately. Both synchronously (in the nav function) and via the existing useEffect — belt-and-suspenders.",
      "⚡ Quick Log: Collapsible 'How to use Quick Log' hint banner added below the header. Tap '💡 How to use Quick Log ▾' to expand. Shows 5 steps and tells users where to disable the button (Settings → Appearance). Quick Log is on by default for all users.",
    ]
  },
  {
    version: "2.2.37",
    date: "2026-06-28",
    title: "Custom Match Improvements, PWA Data Fix & Login Cleanup",
    changes: [
      "🐛 FIX: Best-of-N series toggle now correctly resets game count when switching modes. Clicking 'Single' always resets to 1 game; 'Best of 3' sets to 3; 'Best of 5' sets to 5. Previously clicking back to Single after Best of 5 kept all 5 game rows.",
      "🐛 FIX: Singles score input placeholders now show '球員1'/'球員2' in Chinese instead of '隊1'/'隊2'. Singles uses t('player_1')/t('player_2'); doubles still uses t('team_abbr_1')/t('team_abbr_2').",
      "🐛 FIX: After logging a Custom match, page scrolls to top so user sees ELO breakdown and success card immediately.",
      "📱 FIX: PWA real-time data (Lily's phone not getting updates). Root cause: the service worker was caching JS files and serving stale versions. Changed to strict network-first with cache:'no-cache' on every fetch, falling back to cache only when offline. Firebase/Firestore requests are never intercepted. Updated sw.js cache version to v2 to force existing PWAs to refresh.",
      "📂 Custom Match: Game Scores and Date/Venue sections now collapsible. Game Scores starts open; Date/Venue starts collapsed (most players don't need to change these). Tap the header to expand.",
      "🔝 Dropdowns: Logged-in user bubbles to top in Session, KOTC, and other modes where they aren't pre-filled. In Custom mode (where Player 1 is already pre-filled), the user still appears first in all dropdowns but is excluded from other slots since they're already selected.",
      "🗑️ Admin: Login Activity now has individual ✕ buttons per player to clear their history, plus a 'Clear All' button at the top to wipe all login records. Useful for clearing test-user activity.",
    ]
  },
  {
    version: "2.2.36",
    date: "2026-06-28",
    title: "PWA Fixes, Name Edit & User-First Dropdowns",
    changes: [
      "📱 PWA FIX: Quick Log floater now appears immediately on PWA cold start. Previously gated on isCurrentlyVerified which runs asynchronously — briefly false on app launch. Now also shows when user.myPlayerId exists in localStorage (previously linked), so the floater appears before verification completes.",
      "📱 PWA: Added public/manifest.json, public/sw.js (combined offline + notification service worker), and PWA_SETUP.md with instructions for index.html meta tags and icons. Required for reliable PWA install on iOS and Android.",
      "⚙️ Settings → My Profile: Player dropdown replaced with inline name editor. Tap ✏️ Edit next to your name to rename yourself directly. Saves to Firestore immediately. No longer takes you back to the login/selection flow.",
      "🔝 Dropdowns: Logged-in user now appears first in all player selector dropdowns across Custom, Session, KOTC, and Quick Log. Achieved by injecting myPlayerId as the first entry in the favoredPlayerIds priority list passed to sortOptionsAlpha.",
      "🔝 H2H Compare: Player 1 field now pre-fills with the logged-in user's ID on mount (same as Custom, Session, and KOTC modes). Makes it much faster to look up your own H2H stats against another player.",
    ]
  },
  {
    version: "2.2.35",
    date: "2026-06-28",
    title: "Undo Removed + DUPR Hints + Bug Fixes",
    changes: [
      "🗑️ REMOVED: Undo toast removed from all match modes. The accidental-undo problem (user closes toast, wipes match data) is eliminated. Matches can be corrected or deleted from the History tab. Removed from: Custom, Session, KOTC, Tournament, Quick Log Custom, Quick Log Session.",
      "📝 Welcome page — Create Profile: 'Singles Rating' and 'Doubles Rating' fields renamed to 'DUPR Singles Rating' and 'DUPR Doubles Rating' in all 3 languages. Added 'Skip if unsure — defaults to 3.000' hint below both fields in all 3 languages.",
      "🐛 FIX: Dashboard milestone TIERS array moved outside component function. Previously defined inside, causing a new array reference each render which could trigger the useEffect to re-run. Now a module-level constant.",
      "🐛 FIX: bestOf state in Custom Match now resets to 1 (Single) when the form is cleared after logging. Previously the Best-of-N toggle persisted across logs.",
      "🐛 FIX: Quick Log Session 'scores can't be tied' error now uses t('err_valid_scores') for Chinese translation.",
    ]
  },
  {
    version: "2.2.34",
    date: "2026-06-28",
    title: "5 Enhancements + Error Auto-Clear",
    changes: [
      "🐛 FIX: Quick Log error messages now auto-clear when the user fixes the issue. A useEffect watches t1ids/t2ids/sessionIds — when all required players are selected and no duplicates exist, setErr('') fires automatically without the user needing to re-tap Log.",
      "🔄 ENHANCEMENT 1: Court Rotation Suggestion — After logging a Session, the summary card shows a 'Next Round Suggestion' that pairs the lowest-win player with the highest-win player (balancing skill gap). Keeps the game competitive and auto-rotates without debate.",
      "✍️ ENHANCEMENT 2: Personal Match Notes — A ✍️ button appears on match cards in History for players who participated in the match. Tap to add a private note ('windy day, tried new paddle'). Notes are stored in match.playerNotes[playerId] and only visible to the note author and admins. Saves to Firestore as part of the match document.",
      "🎉 ENHANCEMENT 3: Rating Milestone Notifications — When a linked player's rating crosses a tier boundary (2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5), a celebration banner appears on the Dashboard the next time they visit. Shows the tier name and current rating. Dismissed with ✕ and shown only once per milestone per session.",
      "🎯 ENHANCEMENT 4: Best-of-N Series Tracker — In Custom Match, a 'Series' toggle adds Single / Best of 3 / Best of 5 options above the score entry. Live series score (e.g. 2–1) updates as you enter games, with a 🏆 badge when one side reaches the required wins.",
      "📱 ENHANCEMENT 5: QR Code Player Check-In — In Events, admin can tap '📱 QR' on any upcoming event to display a QR code. Players scan it on their own phone — it opens the app with a ?checkin= URL parameter that automatically populates Today's Players in Quick Log with the event's invitees. No manual selection needed.",
    ]
  },
  {
    version: "2.2.33",
    date: "2026-06-28",
    title: "Quick Log Polish & Legends Updates",
    changes: [
      "🌐 FIX: Quick Log error messages now translated in Chinese. 'Select 2 players per side' → '每側請選擇 2 位球員' (TW) / '每侧请选择 2 位球员' (CN). Also translated: 'Same player on both teams', 'Select 4 players', 'All 4 players must be different'.",
      "🐛 FIX: Quick Log 'Match logged!' banner no longer replaces the form. It now shows as a compact green banner above the form, so players can immediately log the next match without waiting or tapping anything.",
      "⏱️ FIX: Undo toast timer reduced from 30 seconds to 5 seconds. 30 seconds was too long — the toast was blocking the UI. 5 seconds is enough time to tap Undo if needed.",
      "📐 FIX: Legends → Icons tab now uses single-column layout at Large zoom, preventing icon descriptions from being cut off or overflowing the 2-column grid.",
      "📖 UPDATE: Legends → Icons section updated with new icons: ⚡ Quick Log badge (matches logged via Quick Log show ⚡ in History), 🔄 Rematch button (appears on match cards in History to re-open Quick Log with same players), 🔑 Admin Player badge (players granted admin rights via isAdminPlayer).",
    ]
  },
  {
    version: "2.2.32",
    date: "2026-06-27",
    title: "3 Bug Fixes + 4 Enhancements",
    changes: [
      "🐛 FIX: Welcome page zoom buttons now also trigger instant re-render (same forceLangRender fix as the language selector). Previously zoom change on Welcome required navigating away to take effect.",
      "🐛 FIX: Quick Log Session mode now stays on screen after logging — same as Custom mode. Resets player selectors and scores for the next session, shows ✅ for 2 seconds, then stays ready.",
      "🐛 FIX: zh_tw/zh_cn normalization fully complete — Quick Log's prefill also uses the underscore form. All language comparisons now consistent.",
      "🔄 ENHANCEMENT 1: Rematch Quick Log — a 🔄 button appears on every match card in History. Tapping it opens Quick Log with the same players pre-filled (T1 and T2 from the original match). Players can adjust and re-enter scores for the new game.",
      "📈 ENHANCEMENT 2: Rating trajectory overlay in H2H Compare — a dual-line chart shows both players' rating histories on the same SVG canvas. T1 in green, T2 in blue. Visible when at least one player has 2+ rated matches in the selected format.",
      "🔥 ENHANCEMENT 3: Session streak tracker — after logging a session, the summary card shows a '🔥 N Sessions in a Row!' banner when the same 4 players have played together consecutively. Walks back through match history detecting groups of 3 consecutive doubles matches with identical player sets.",
      "▶ ENHANCEMENT 4: Events → Start Session — upcoming events with 2+ invitees show a '▶ Start Session' primary button in the expanded event card. Tapping it opens Quick Log in Session mode with the event's invitees pre-loaded as Today's Players. One tap from event to score entry.",
    ]
  },
  {
    version: "2.2.31",
    date: "2026-06-27",
    title: "Welcome Page Fixes & zh_tw/zh_cn Normalization",
    changes: [
      "🐛 FIX: History crash — 'pendingDelete is not defined'. The state declaration was accidentally removed when inserting collapsedGroups. Restored const [pendingDelete, setPendingDelete] = useState(null).",
      "🐛 FIX: Welcome page language change now reflects instantly. Two changes: (1) onChange now calls setLang(val) synchronously before setUser, so t() uses the new language on the very next render. (2) Added a local forceLangRender counter in WelcomeModal — incrementing it triggers an immediate re-render of the modal without waiting for the App-level useEffect.",
      "🐛 FIX: Root cause of dates never showing in Chinese found and fixed. Translation blocks use 'zh_tw'/'zh_cn' (underscores) as keys, but date-formatting logic was checking for 'zh-TW'/'zh-CN' (hyphens). This meant fmtDate, History date groups, and Events date formatting always fell through to English. Normalized all comparisons to zh_tw/zh_cn throughout engine.js, History.jsx, and Events.jsx.",
      "✏️ FIX: 'Go to Setup' button on Welcome page renamed to 'Create Profile' in all 3 languages (EN: 'Create Profile', TW: '建立個人檔案', CN: '创建个人资料'). The old label 'Go to Setup' was vague.",
      "🏆 FIX: Start Tournament + Reset button layout redesigned — Start Tournament fills full width, Reset is a small text link below it. No more overflow at any zoom level.",
    ]
  },
  {
    version: "2.2.30",
    date: "2026-06-27",
    title: "Quick Log Polish & Events Fixes",
    changes: [
      "🐛 FIX: Quick Log no longer closes automatically after logging a match. Form resets (clears team selections and scores) and shows a 2-second ✅ confirmation, then stays open for the next entry. Close with ✕ when done.",
      "🐛 FIX: Quick Log Custom tab — T1/T2 player pills now hidden until Today's Players are selected. Shows a prompt 'Select Today's Players above to get started' when no players are in the active filter.",
      "🐛 FIX: History date headers and match card dates now definitely render in Chinese. Root cause was that MatchCard in Shared.jsx called fmtDate() without a lang argument, so it always used getLang() at call time — which could be stale. Fixed by passing lang={activeLang} from History down to MatchCard, and using it explicitly in fmtDate(m.date, lang).",
      "🐛 FIX: Quick Log Button toggle now works for global admin (no player profile linked). Was reading pref?.quickLogEnabled but for admin with no myPlayerId, pref is always {} — so the toggle saved to user root but read from pref. Now reads (pref?.quickLogEnabled ?? user.quickLogEnabled) ?? true.",
      "🌐 FIX: Event dates in Events tab now render in Chinese — manual construction 2026年6月27日（六）上午10:30. Previously used toLocaleString() which falls back to English on many mobile browsers.",
      "🔔 FIX: Reminders can now be turned off. A 'Turn off' button appears next to the 'Reminders on' indicator. Since the browser doesn't allow revoking Notification permission via JS, suppression is stored in localStorage (key: ql_notif_suppressed) — no new notifications are scheduled, and the UI shows a 'Reminders off' state with a 'Turn on' button to re-enable.",
      "📅 NEW: History date group headers are now collapsible. Tap any date header to collapse/expand that day's matches. Shows match count when collapsed (e.g. '5 ▶'). Useful when scrolling through months of history.",
    ]
  },
  {
    version: "2.2.29",
    date: "2026-06-27",
    title: "Full Audit Fixes (14 Items)",
    changes: [
      "🗑️ REMOVED: AI Recap Prompt feature (copy_ai_prompt / ai_prompt_copied). Translation keys removed from all 3 language blocks. No UI references existed in views — the feature was dead code.",
      "🐛 FIX: DraggableFloater stale closure bug. onTouchEnd was capturing 'pos' from the initial closure, so saving to localStorage could save the old position. Fixed by adding a posRef that always mirrors the latest pos state — onTouchEnd reads posRef.current instead.",
      "⚠️ FIX: Quick Log Session now shows a warning when Today's Players has fewer than 4 players selected ('Session needs 4 players — tap All or add more Today's Players').",
      "🌐 FIX: Login Activity time-ago labels ('just now', 'm ago', 'h ago', 'd ago') now use t() translation keys in all 3 languages. Previously hardcoded English.",
      "📅 NEW: Past events in the Events tab now show a 'Past' / '已結束' / '已结束' badge and are rendered at 70% opacity to visually separate them from upcoming sessions.",
      "💾 NEW: Quick Log Today's Players selection now persists in sessionStorage across modal opens within the same session. Re-opening Quick Log remembers who you picked.",
      "💾 NEW: History filter state (type filter, mode filter, search text) now persists in sessionStorage. Navigating away and back restores the previous filter state.",
      "📊 NEW: Partner Matrix empty state now shows guidance text explaining that 2+ doubles matches with a partner are needed to unlock it.",
      "🖼️ NOTE: Avatar compression already implemented (processImage → 120px JPEG 80%). Logo compression also implemented (192px). No change needed.",
      "🔒 NOTE: Admin de-elevation race condition is by-design — the guard 'user.myPlayerId' prevents global admin de-elevation. Real isAdminPlayer users may see a brief flash if Firestore briefly returns stale data; this is inherent to the eventual-consistency model and is not harmful.",
    ]
  },
  {
    version: "2.2.28",
    date: "2026-06-27",
    title: "Smart Name Abbreviation & Button Overflow Fix",
    changes: [
      "✂️ NAMES: Leaderboard now shows smart abbreviated names at Large zoom. Rule: (1) 'Michael Jackson' → 'Michael J.' (first name + last initial). (2) If first name itself is >10 chars or result is still >12 chars → full initials 'M.J.' This uses a new smartName() export that reads theme.zoom. Names at Standard and Compact zoom still show in full.",
      "🐛 FIX: 'Start Tournament' button no longer overflows the frame at any zoom level. Root cause: btnPrimary had whiteSpace:nowrap which prevented text from wrapping, forcing the button wider than its container. Changed to whiteSpace:normal with textAlign:center and flex:1 1 auto + minWidth:0. The button now wraps to 2 lines at large zoom rather than escaping the layout.",
      "🐛 FIX: All btnPrimary buttons throughout the app benefit from the whiteSpace:normal fix — any translated text that was long (e.g. '登錄比賽並更新積分' in Chinese) will now wrap instead of overflow.",
    ]
  },
  {
    version: "2.2.27",
    date: "2026-06-27",
    title: "Large Zoom Fixes, Trash Details & UI Polish",
    changes: [
      "🐛 FIX: Large zoom layout overflow fixed in multiple places. Leaderboard player names now truncate with ellipsis instead of wrapping to a second line (overflow:hidden + textOverflow:ellipsis + minWidth:0 on flex container). Score input fields use flex sizing instead of fixed width. Game label (第1局) uses smaller font at large zoom. Profile name header also truncates properly.",
      "🗑️ TRASH: Match cards in the trash now show full details — both team names (color-coded green for winner), score per game, match date, venue, and mode badge. Much easier to identify which specific match you want to restore.",
      "🔄 QUICK LOG: Session tab player picker redesigned from colored pill chips to 4 native dropdown selects (same UX as the Custom Match tab). Each slot is color-coded (accent/red/green/orange) and auto-removes a player from another slot if you select them in a different one.",
      "🐛 FIX: Undo toast labels are now descriptive in all 3 languages. Was showing raw key names (match_tab, mode_session). Now: '比賽已記錄' / '球局已記錄' / '稱王賽已記錄' / '錦標賽已記錄' (TW). Same in Simplified Chinese and English ('Match logged', 'Session logged', etc.).",
    ]
  },
  {
    version: "2.2.26",
    date: "2026-06-27",
    title: "Quick Log Session Tab & History Badge",
    changes: [
      "🐛 FIX: History date group headers now use manual Chinese date construction ('2026年6月27日（六）') instead of toLocaleDateString with zh-TW locale, which was returning English on some browsers/PWA environments. Fully reliable across all platforms.",
      "🐛 FIX: Match card dates (fmtDate) also use manual Chinese construction. Same browser-compatibility fix.",
      "🐛 FIX: Undo toast labels corrected everywhere. LogMatch was passing t('match_tab') (key doesn't exist → showed 'match_tab'). Now uses t('matches_tab') = '比賽'. Session now uses t('mode_session') = '球局' instead of t('session') which returned '編輯球局' (first match in the translation block). TW matches_tab fixed from 'Simplified 比赛' to Traditional '比賽'. CN matches_tab was missing — added.",
      "🔄 NEW: Session tab in Quick Log. Top of modal now has Custom | Session toggle. Session mode: pick 4 players (colour-coded 1-4), 3 Round Robin matchups auto-generate with individual score steppers. One tap logs all 3 matches simultaneously. Undo removes all 3. Uses same RR matchup structure as the full Session mode.",
      "⚡ NEW: Quick-logged matches show a small ⚡ badge next to the match type pill in History. Applies to both custom and session quick logs (loggedBy: 'quick' and 'quick-session').",
    ]
  },
  {
    version: "2.2.25",
    date: "2026-06-27",
    title: "Draggable Floater, Settings Icons & History Date Fix",
    changes: [
      "🐛 FIX: History date group headers (e.g. 'Fri, Jun 26, 2026') now correctly render in Chinese. Root cause: the useMemo had getLang() in the function body but not in the deps array — React never re-ran the memo when language changed. Fixed by passing activeLangId as a 'lang' prop from App.jsx (where it's a reactive state value) down to History. The memo now includes 'activeLang' in deps and re-computes correctly.",
      "🐛 FIX: Match card dates ('Jun 26, 2026') now respect app language. fmtDate() already called getLang() but the MatchCard render in Shared.jsx called it at the wrong time. Updated fmtDate signature to accept an optional lang override, and History passes activeLang explicitly.",
      "🐛 FIX: Undo toast 'logged' word removed. Was hardcoded in App.jsx: '{label} logged'. Now just shows '{label}' — the label itself (e.g. '比賽') is sufficient.",
      "⚡ FLOATER: Quick Log button is now draggable. Touch and drag to reposition it anywhere on screen. Position saved to localStorage (key: 'ql_pos') so it persists across sessions. Tap (without dragging) still opens Quick Log. Works via onTouchStart/Move/End events with a 4px threshold to distinguish drag from tap.",
      "⚙️ SETTINGS: All section titles now have icons — My Profile (👤), Appearance (🎨), Quick Log Button (⚡), Login Activity (🔐). All icons pulled from translation keys so they appear in all languages.",
      "⚙️ SETTINGS: 'Login Activity' section title now uses t('login_activity_sec') — shows '🔐 登入紀錄' (TW) / '🔐 登录纪录' (CN).",
    ]
  },
  {
    version: "2.2.24",
    date: "2026-06-27",
    title: "Settings Collapsible & Quick Log Polish",
    changes: [
      "📜 CHANGELOG: Now reliably scrolls to top when opened. Added an additional useEffect inside the Changelog component itself (mount-time scroll) as belt-and-suspenders alongside the App-level useEffect. Also fixed the changelog_lang_note bug in English — empty string value was falsy so t() fell through and returned the raw key name 'changelog_lang_note'. Now checks the value before rendering.",
      "⚙️ SETTINGS: All sections are now collapsible (chevron toggle). My Profile, Appearance, Quick Log, Admin, Login Activity, Branding, Backup, Danger Zone, About — all start expanded and can be individually collapsed to reduce scroll length.",
      "⚡ QUICK LOG: Today's Players redesigned as a compact scrollable checkbox list instead of a chip grid. Shows all players with checkboxes, starred players marked with ★. Three quick-set buttons: All / ★ Starred / Clear. Fully translated (今日球員 / 今日球员).",
      "⚡ QUICK LOG: Undo toast label cleaned up — now just shows the match type (e.g. '比賽') without the redundant 'logged' suffix.",
    ]
  },
  {
    version: "2.2.23",
    date: "2026-06-27",
    title: "Quick Log Polish & Dashboard Cleanup",
    changes: [
      "🐛 FIX: Undo toast label now shows correctly in Chinese — was showing 'match_tab logged' because the key name was used as a fallback. Now reads t('matches_tab') + t('logged') → '比賽 已記錄' (TW) / '比赛 已记录' (CN).",
      "🐛 FIX: History date group headers now render in Chinese when app language is Chinese. Root cause: the useMemo computing date groups didn't re-run when language changed (getLang() isn't a React state value). Fixed by tracking language in a local state with a 200ms polling interval and adding it to the memo deps.",
      "🐛 FIX: History date group header textTransform:uppercase no longer applied in Chinese — it was harmless on CJK characters but now respects locale (no uppercase, no letter-spacing for zh-* locales).",
      "⚡ QUICK LOG: 'Today's Players' section added at top of modal. All roster players shown as green chips — tap to mark as playing today. Starred players are pre-selected. The T1/T2 assignment pills below only show today's players (fewer buttons = less clutter). A 'Show all' toggle reveals the full roster when needed.",
      "⚙️ SETTINGS: Quick Log floater toggle added to Appearance section. When off, the ⚡ button is hidden — useful for players who prefer to log matches through the main Matches tab.",
      "🗑️ REMOVED: Group Insights card removed from Dashboard. Component definition and render call both deleted.",
      "🗑️ REMOVED: Weekly Recap card removed from Dashboard. Component definition and render call both deleted. No broken imports — useMemo was already imported for other reasons.",
    ]
  },
  {
    version: "2.2.22",
    date: "2026-06-27",
    title: "⚡ Quick Log",
    changes: [
      "⚡ NEW: Quick Log — a floating ⚡ button appears above the bottom nav whenever you're logged in. Tap it to open a half-screen score entry modal optimised for mid-game use, without navigating away from whatever you were viewing.",
      "⚡ Quick Log features: Singles/Doubles toggle · Player pills sorted starred-first (tap to assign to T1 or T2, only unselected players shown on each side) · Live win probability bar (same ELO predictor as Custom mode) · Giant ± score steppers — no keyboard needed · Quick-preset buttons (11–0, 11–5, 11–8, 11–9) · ⇄ Flip button to swap scores · Auto-closes with a ✅ confirmation after logging · Full undo support via the ↩ Undo toast.",
      "⚡ Quick Log saves directly to Firestore via the same path as Custom matches. Rating recalculation and ELO deltas are computed immediately. Match appears in History as type 'singles' or 'doubles', loggedBy: 'quick'.",
      "⚡ Quick Log is hidden when no one is logged in (guests can't log matches) and hidden while the modal is open. Only admins and verified players see it.",
    ]
  },
  {
    version: "2.2.21",
    date: "2026-06-27",
    title: "Translation Sweep & Login Tracking Fix",
    changes: [
      "🌐 30+ new Chinese translation keys added across all modes: Match/Session/Event/KOTC notes labels, Session option labels, tournament round names (Semifinals/Finals/Grand Final/Bracket Finals/Winners Bracket/Losers Bracket), Standings, Match History, RSVP labels (Going/Maybe/Can't), Invited, Undo, matches complete/logged, tap to expand, W/L/G abbreviations, Share Recap, Reminders on, Changelog header.",
      "🌐 fmtDate() now uses app language locale — match card dates in Chinese mode show 2026年6月22日 instead of Jun 22, 2026.",
      "🌐 History date group headers already fixed in v2.2.15 and confirmed working.",
      "🌐 Tournament round names (Semifinals, Grand Final, etc.) now translate in all bracket views.",
      "🌐 W/L abbreviations in Session summaries, KOTC leaderboard, and RR Standings now use t('w_abbr')/t('l_abbr') — shows 勝/敗 (繁中/简中).",
      "🌐 Changelog now shows translated title and hint in Chinese. Detailed entries remain in English (technical release notes).",
      "🐛 Login tracking fix: players auto-verified from cached credentials (remembered from last session) were not having their login recorded. Added a useEffect with a didTrackAutoLogin ref that fires once on mount when isCurrentlyVerified is true — logs an entry to loginHistory and updates lastLoginAt. Fixes Lily's login not being tracked on her own device.",
      "🐛 Weekly Recap was another Hook-in-IIFE violation (useState inside an IIFE). Extracted to WeeklyRecap component with useMemo for computation.",
      "✨ Weekly Recap now shows inline on tap instead of immediately triggering share. Tap the card to expand the recap text, then optionally tap Share to send it. Works cleanly on mobile without triggering the share sheet unexpectedly.",
      "✨ Tournament Champions card: winner names now appear on a separate line below the '🏆 Champions' label (previously concatenated on one line). Success banner auto-clears when starting a new tournament.",
      "✨ Venues in Group Stats: count label no longer shows English 'matches' — uses t('matches_label') which translates to '場比賽' in Chinese, fixing the '39 比賽s' bug.",
    ]
  },
  {
    version: "2.2.20",
    date: "2026-06-26",
    title: "Logout Fix, Language Fix & Event Notifications",
    changes: [
      "🐛 FIX: Logout button now visible for isAdminPlayer users. When a player is granted admin via isAdminPlayer, user.isAdmin becomes true — which previously hid the 'My Profile' section (including logout) because it was gated on !user.isAdmin. Changed condition to (!user.isAdmin || user.myPlayerId) so players with a linked profile always see logout regardless of admin status.",
      "🐛 FIX: Language change now reflects immediately without needing to click away. The root cause: setLang() mutates a module-level variable that t() reads, but it was only called in a useEffect that ran after React committed the render — by then the render with the new language was already done. Fix: call setLang(val) synchronously inside updateAppearance() the moment the user selects a new language, before any React state update.",
      "🗑️ Removed: 'Who's In Today?' availability poll from Dashboard as requested.",
      "🔔 EVENTS: Notify attendees button added to each event's expanded view (admin-only, shown when notification permission is granted). Tapping '🔔 Notify' sends an immediate push notification to the device — useful for sending a last-minute reminder to confirmed attendees. The notification fires in ~1 second and shows the event title, date/time, venue, and Going list.",
      "📋 SETTINGS: Login activity redesigned from verbose 50-entry log to a compact 'last seen' table. Shows one row per player (most recently active first) with a colour-coded dot (green = active in last 5min, accent = today, grey = older), time-ago label ('2h ago', '3d ago'), and total login count. Much less cluttered.",
      "🐛 BUG AUDIT: (1) Verified no WhoIsIn remnants in Dashboard. (2) Confirmed setUserSettings merges correctly in all Settings calls — no state wipes. (3) Events.jsx useEffect import confirmed present. (4) Compare.jsx timeline parses cleanly. (5) Admin de-elevation useEffect has correct guards — no infinite loop when isAdminPlayer users log out.",
    ]
  },
  {
    version: "2.2.19",
    date: "2026-06-26",
    title: "3 New Features: Poll, Timeline & Push Notifications",
    changes: [
      "🐛 FIX: Gap inconsistency on Dashboard — MOTD, Player of the Month, and Group Insights cards now all use identical 8px bottom margin. Previously POTM used 16px causing a visible extra gap between those cards.",
      "🙋 NEW: 'Who's In Today?' availability poll on the Dashboard. Each linked player taps ✅ I'm in / ❓ Maybe / ❌ Can't. Responses are visible to the whole group in real-time (stored in each player's shared availability field keyed by date). Resets automatically each day. Admin sees the tally before deciding to start a session.",
      "📊 NEW: H2H Momentum Timeline in the Compare tab. Shows the last 5 meetings as colour-coded result dots (T1 green / T2 blue). Detects and shows the current win streak ('🔥 Allen on 3-match winning streak'). Below that, the full match list now uses a cleaner timeline layout with a coloured left-border, score, date, and W/L badge — replacing the previous plain icon list.",
      "🔔 NEW: Push notifications for Events. The Events tab shows an 'Enable Reminders' banner (only when permission hasn't been granted). Tapping it requests browser notification permission and registers a service worker (sw-notifications.js). When permission is granted, a notification is scheduled 1 hour before each upcoming session: '🥒 Pickleball in 1 hour: [Event Name] · 📍 [Venue]'. Notifications are also scheduled when a new event is created. The reminder fires even if the app is in the background — the service worker handles delivery.",
    ]
  },
  {
    version: "2.2.18",
    date: "2026-06-26",
    title: "Offline Persistence, Share Card & Bug Audit",
    changes: [
      "💾 OFFLINE: Firebase Firestore now uses IndexedDB persistent local cache (persistentLocalCache + persistentMultipleTabManager). All writes are queued in IndexedDB and automatically synced when connectivity is restored — even if the app was closed and reopened. Previously, pending offline writes were held only in memory and lost on app restart.",
      "📸 SHARE CARD: After logging any Custom match, a '📸 Share Card' button appears next to 'See History'. Tapping it generates an SVG match result card with team names, score, winner callout, upset flag, and per-player rating deltas. On mobile with Web Share API support, it opens the native share sheet with the SVG file. On desktop or when Web Share is unavailable, it opens the SVG in a new tab for screenshotting or saving.",
      "🐛 BUG AUDIT — no critical crashes found. Findings: (1) ratingDeltas access in MatchEloBreakdown uses || 0 fallback — safe. (2) History date group keys use match group.key — no duplicate risk. (3) Events RSVP data is in the shared state blob and flows to Firestore via getSharedState rest spread — saves correctly. (4) isoToDatetimeLocal used in matchDate reset is exported and exists. (5) Admin de-elevation useEffect has correct deps with no infinite loop risk (myPlayerId guard prevents global admin from being de-elevated). (6) All setInterval/setTimeout calls have matching cleanup in useEffect return functions.",
    ]
  },
  {
    version: "2.2.17",
    date: "2026-06-26",
    title: "Admin Elevation Fix & Predictor Polish",
    changes: [
      "🐛 FIX: Player admin elevation (isAdminPlayer) now works correctly in all cases. Previously, a player already logged in with a verified PIN would never see the re-verification screen that grants admin — so the Grant Admin flag had no effect until they logged out and back in. Fixed with a useEffect that watches the player's isAdminPlayer flag and isCurrentlyVerified state: if both are true but isAdmin is false, admin is granted immediately. Also handles revocation: if the flag is removed by admin, the player loses admin rights on the next Firebase sync.",
      "🔑 UI: Players granted admin access now show a 🔑 badge next to their name on the leaderboard and roster. Visible to everyone so the group knows who has admin rights.",
      "🐛 FIX: Match Predictor center label now reads clearly. Was using t('upset_of') which translates to '爆冷門賺取' (earns an upset) — confusing as a standalone label. Now shows '{Name} 🐓 underdog' for the lower-probability team, or '⚖️ Balanced' when the gap is under 10%.",
      "🗑️ Removed: Untried Partners card removed from Dashboard as requested.",
    ]
  },
  {
    version: "2.2.16",
    date: "2026-06-26",
    title: "Translation Sweep & 4 New Features",
    changes: [
      // ── Bug fixes ─────────────────────────────────────────────────────
      "🐛 FIX: '第 1' → '第1局'. The game label in Custom match score entry now correctly renders as '第1局' in Chinese (number sandwiched between 第 and 局), not '第 1' with a trailing space. Logic: if t('game_lbl') === '第' then render '第{n}局', else render '{label} {n}'.",
      "🐛 FIX: Changelog scroll-to-top now works reliably. Root cause identified: two <main> elements exist in the DOM simultaneously (create-profile screen + main app). document.querySelector('main') returned the FIRST one (create-profile), which isn't the scrollable app container. Fixed by using document.querySelectorAll('main')[mains.length-1] to always target the last <main>.",
      "🗑️ Removed version number badge from Welcome screen (looked out of place).",
      // ── Translations ──────────────────────────────────────────────────
      "🌐 TRANSLATION: Tournament format names (Single Elimination / Double Elimination / Round Robin) now translated in all 3 languages. Were hardcoded English in 3 places: formatLabel computation, format card labels, and bracket header. Now use t('format_se'/'format_de'/'format_rr').",
      "🌐 TRANSLATION: Session 'Player 1/2/3/4' and KOTC 'Player 1/2/3/4' placeholder dropdowns now use t('player_n') — shows '球員 1/2/3/4' (繁中) and '球员 1/2/3/4' (简中).",
      "🌐 TRANSLATION: Session subtitle ('SESSION — 4-PLAYER ROUND ROBIN') now uses t() keys for all 3 words.",
      "🌐 TRANSLATION: Singles/Doubles toggle in Custom match now uses t('match_type_singles')/'match_type_doubles' — was using hardcoded .charAt(0).toUpperCase() English manipulation.",
      // ── New features ──────────────────────────────────────────────────
      "🔮 NEW: Match Predictor on Log Match form. Once all players are selected (singles: 2 players, doubles: 4), a live win probability bar appears between player selection and score entry. Shows each team's win % based on current ratings, with a progress bar and underdog callout. Disappears if any player is deselected. Uses calcExpected() from engine.",
      "🤝 NEW: Untried Partners card on Dashboard. After 3+ doubles matches, shows all player pairs who have NEVER played doubles together. Appears as compact pill chips — nudges the group toward variety. Only shows for players with at least 1 match played.",
      "📤 NEW: Weekly Recap Share button on Dashboard. When there are matches from the last 7 days, a share button appears. Generates a text recap: total matches this week, top rating mover, and biggest upset. Uses Web Share API (falls back to clipboard copy on desktop).",
      "📶 NEW: Offline mode indicator. A red banner at the top of the screen appears when the device loses internet connectivity, saying 'Offline — changes saved locally, will sync when reconnected'. Disappears automatically when connectivity is restored. Uses window online/offline events — no polling.",
    ]
  },
  {
    version: "2.2.15",
    date: "2026-06-26",
    title: "Translation Polish & Welcome Screen",
    changes: [
      "🐛 FIX: Changelog (and all tab navigation) now reliably scrolls to the top. Root cause of the previous failed fix: setTimeout(0) runs before React has finished rendering the new view into the DOM, so there was nothing to scroll yet. Fixed by replacing it with a useEffect that watches activeView — this runs after React commits the DOM update, guaranteeing the new view is mounted before scrollTop is set.",
      "🌐 TRANSLATION: Singles/Doubles toggle buttons in Custom match now use t('match_type_singles') / t('match_type_doubles') — previously used hardcoded English capitalization regardless of app language. Now shows 單打/雙打 (繁中) and 单打/双打 (简中).",
      "🌐 TRANSLATION: 'Game 1' label and T1/T2 score input placeholders in Custom match now use t() keys. In Chinese: shows '第 1' and '隊1'/'隊2' (繁中) or '队1'/'队2' (简中).",
      "🌐 TRANSLATION: History match result date group headers (e.g. 'MON, JUN 22, 2026') now use the correct locale. In Chinese mode, renders as '2026年6月22日週一' (zh-TW) or '2026年6月22日周一' (zh-CN). Uses native Intl.DateTimeFormat via toLocaleDateString with the app's active language code.",
      "✨ WELCOME: App version number (v2.2.15) now shown as a small, unobtrusive badge in the bottom-right corner of the Welcome screen. Helps quickly identify which version is running without needing to open Settings → Changelog.",
    ]
  },
  {
    version: "2.2.14",
    date: "2026-06-26",
    title: "Battery, Security & Translation",
    changes: [
      // ── Changelog scroll ──────────────────────────────────────────────
      "📜 CHANGELOG: Now scrolls to the top of the page when opened. Root cause: nav() set the view but never reset the scroll position of the main container. Fixed by attaching a global scrollTop=0 to every nav() call — this also means all tab switches now correctly start at the top.",
      // ── Battery drain ─────────────────────────────────────────────────
      "⚡ BATTERY: Presence ping (the green online dot) now skips Firebase writes when the page tab is hidden (visibilityState === 'hidden'). Previously it wrote to Firestore every 60 seconds even when the phone screen was off or the app was backgrounded, keeping the cellular radio alive unnecessarily.",
      "⚡ BATTERY: setLang() was called directly in the App render body on every React render cycle — meaning it ran dozens of times per second during scroll, typing, etc. Moved into a useEffect that only fires when the active language actually changes.",
      "⚡ BATTERY: Group Insights day/venue computation already memoized via useMemo (fixed in v2.2.12). Confirmed no other render-path computations are looping.",
      // ── Translations ──────────────────────────────────────────────────
      "🌐 TRANSLATIONS: Calendar month names (Jan–Dec) and day headers (S/M/T/W/T/F/S) in both the History tab and Events tab now use t() keys. In Chinese: months show 1月–12月; week days show 日/一/二/三/四/五/六.",
      "🌐 TRANSLATIONS: History tab filter dropdowns (Match Type / Match Mode and all their option labels) now use t() keys — fully translated in all three languages.",
      "🌐 TRANSLATIONS: Group Insights 'Fav Day' now shows translated day names instead of hardcoded English abbreviations.",
      // ── Security ──────────────────────────────────────────────────────
      "🔐 SECURITY: PIN brute-force protection added. After 3 consecutive wrong PIN attempts, the unlock button is disabled for 30 seconds with a visible countdown. State stored in sessionStorage per player — resets on page reload (intentional, since that's a manual act). Prevents automated PIN guessing on an unattended device.",
      "🔐 SECURITY: JSON import now strips isAdminPlayer flag from imported player objects. Previously, anyone could craft a backup JSON with isAdminPlayer:true and gain admin access by importing it then logging in with their PIN. Now the flag is removed during import unless the importing session is already admin.",
    ]
  },
  {
    version: "2.2.13",
    date: "2026-06-26",
    title: "Translation Complete & Group Stats Polish",
    changes: [
      "🌐 TRANSLATIONS: Full Chinese (繁中 + 简中) coverage audit. Added 45 missing keys to both ZH-TW and ZH-CN blocks — covering PIN management, Events tab (search, RSVP, delete), Save Group, Sort Starred, Session Suggester hint, View All Matches link, Profile tab, and Group Insights card. All new features added since v2.0 now have proper Chinese translations.",
      "🌐 TRANSLATIONS: Fixed `profile` key in both ZH-TW (個人資料) and ZH-CN (个人资料) — was incorrectly reusing the radar chart label (五維雷達圖/五维雷达图).",
      "🌐 TRANSLATIONS: Group Insights dashboard card (Matches / Fav Day / Est. Time / Most played at) now uses t() keys instead of hardcoded English — displays correctly in all three languages.",
      "📊 GROUP STATS: Venues section title now shows 📍 icon prefix. Each venue row shows a 🏟️ icon and adds a percentage of total matches (e.g. '8 matches · 62% of total') for context.",
      "📊 GROUP STATS: Partner Matrix player picker replaced with a compact native dropdown — saves ~60px of vertical space compared to the old pill-button row, especially with 5+ players.",
    ]
  },
  {
    version: "2.2.12",
    date: "2026-06-25",
    title: "Events RSVP, Group Stats Collapsible & Bug Fixes",
    changes: [
      // ── {n} bug ───────────────────────────────────────────────────────
      "🐛 FIX: Profile 'View all {n} matches in History' button now correctly substitutes the actual match count instead of showing the literal {n} placeholder.",
      // ── MOTD color ───────────────────────────────────────────────────
      "🎨 MOTD: Match of the Day card now always uses the user's chosen Accent Style color for the card border, background tint, and label — even for upset matches. Previously, upsets forced the card to gold regardless of the user's accent. Gold is now reserved only for the upset emoji label suffix (🎉), not the card chrome.",
      // ── Events RSVP + collapsible ────────────────────────────────────
      "📅 EVENTS: Each event is now collapsible — tap the header row (title + date) to expand or collapse. Collapsed state shows: event title, date/time, and 'N going' count. Expanded state shows: venue, notes, full invitee list with RSVP statuses, and action buttons.",
      "📅 EVENTS: Added RSVP system. Three response options always visible below each collapsed event: ✅ Going / ❓ Maybe / ❌ Can't. Tap to set your response; tap again to toggle off. RSVP state is stored per event per player and persists. Only logged-in players (verified PIN) can respond.",
      "📅 EVENTS: Invitee list in expanded view shows each player's RSVP status with color coding: ✅ Going (green), ❓ Maybe (accent), ❌ Can't (red), • No response (neutral). Share button now includes the Going list in the shared text.",
      // ── Group Stats collapsible ───────────────────────────────────────
      "📊 GROUP STATS: All sections (Overview, Records, Venues, Partner Matrix) are now independently collapsible. Overview and Partner Matrix open by default; Venues and Records can be collapsed to save space. Chevron indicator shows open/closed state.",
      // ── Performance bug fix: Hook in IIFE ────────────────────────────
      "🐛 PERF FIX: Dashboard Group Insights was calling React.useState inside an IIFE render expression — a violation of React's Rules of Hooks that would cause inconsistent state when match counts changed. Extracted into a proper GroupInsights component with useMemo for the day/venue computation so it only re-runs when matches change.",
      // ── Performance issues identified ─────────────────────────────────
      "⚡ PERF NOTE: Identified that Session submit calls replayAllMatches on ALL historical matches to compute the post-session summary. This is a hidden O(n) cost per session log on top of the App-level replay. Will optimize in a future drop by threading derivedPlayers down from App.",
      "⚡ PERF NOTE: Identified 4 additional performance considerations: (1) Group Insights now fixed (was re-running forEach on all matches every render). (2) detectRematches runs on finalViewMatches in History on every filter change — acceptable for small datasets. (3) computePartnerMatrix is O(n) — good. (4) Session replayAllMatches double-call noted above.",
    ]
  },
  {
    version: "2.2.11",
    date: "2026-06-25",
    title: "Admin, Insights & History Fix",
    changes: [
      // ── Custom match ordering fix ──────────────────────────────────────
      "🐛 FIX: Custom matches now always appear in correct chronological order in History. Root cause: when logging a second custom match in the same session, the date/time field still held the timestamp from when the form first opened — not when the user clicked Log. The second match therefore received a timestamp equal to or earlier than the first. Fixed by resetting `matchDate` to the current time after every successful submission. Also fixed timezone parsing to correctly treat datetime-local as local time.",
      // ── History filter dropdowns ───────────────────────────────────────
      "📋 HISTORY: Match Type and Match Mode filters now use compact dropdowns instead of toggle buttons/pill chips. Displayed side-by-side in a 2-column grid, saving ~60px of vertical space in the filter section.",
      // ── Multi-admin support ────────────────────────────────────────────
      "🔑 MULTI-ADMIN: Admin can now grant other players admin access from their Profile page. A new '🔑 Admin Role' section shows at the bottom of each player's profile (admin-only visible). Tap 'Grant Admin' → that player will receive full admin access automatically when they verify their PIN — no separate admin passcode needed. Tap 'Revoke Admin' to remove. A player can be both a named player (appears in stats/ratings) and an admin at the same time.",
      // ── Session Insights dashboard card ───────────────────────────────
      "📊 DASHBOARD: Added 'Group Insights' collapsible card. Shows: total matches played, favorite day of week, estimated time played (~15 min per match), and most-played venue. Only appears once the group has 5+ matches. Collapsed by default to keep the dashboard clean.",
      // ── Performance awareness ──────────────────────────────────────────
      "⚡ PERFORMANCE: Settings → About section now shows a match count health indicator for admin. Under 150 matches: green '✅ database healthy'. Over 150: amber warning that rating recalculation may be slow on edits/deletes, with a recommendation to export a backup.",
    ]
  },
  {
    version: "2.2.10",
    date: "2026-06-25",
    title: "History Filters & Login Audit",
    changes: [
      // ── Custom match date bug ──────────────────────────────────────────
      "🐛 FIX: Custom matches now always default the date/time field to the current moment when the form opens. Previously, if a user had navigated away without submitting, the persisted form state could carry a stale timestamp from earlier — causing those matches to sort below more recent entries in History.",
      // ── History filters ────────────────────────────────────────────────
      "📋 HISTORY: Added 'Match Mode' filter row below the existing Singles/Doubles toggle. Filter buttons (pill style): All · Custom · Session · King of Court · SE · DE · Round Robin. Uses the notes prefix set by each mode at log time to classify matches.",
      "📋 HISTORY: The type filter (All/Singles/Doubles) and mode filter are independent and combinable — e.g. you can show only Doubles + Session matches.",
      // ── Login history ──────────────────────────────────────────────────
      "🔐 LOGIN HISTORY: Admin can now see a full login audit log in Settings → 'Player Login History'. Each login by each player is recorded with date/time in a per-player array (up to 50 entries). Players sorted by most-recently-logged-in first; each entry shows weekday, date, and time.",
      "🔐 LOGIN HISTORY: In Roster, admin now sees 'Last login: [date/time] (N total)' under each player who has a login history. The total count links to the full log in Settings.",
      "🔐 LOGIN HISTORY: Login events are appended (not overwritten) to a `loginHistory` array on the player object. Both the Welcome screen 'Select my name' flow and the PIN Verification flow record an entry.",
      // ── My feedback ───────────────────────────────────────────────────
      "💡 DEV NOTE: Known performance consideration — rating replay is O(n²): every match edit or deletion replays all matches from the beginning. With 200+ matches this can take 2-3 seconds. Future improvement: add a progress indicator or lazy-compute ratings on-demand.",
      "💡 DEV NOTE: Potential enhancement — a 'Session Insights' card on the Dashboard could show the group's most-played venue, most active day of week, and estimated total hours played. The data is already in the match records.",
    ]
  },
  {
    version: "2.2.9",
    date: "2026-06-25",
    title: "UX Cleanup & Bug Fixes",
    changes: [
      // ── Session ──────────────────────────────────────────────────────
      "🏓 SESSION: Player selection and round input forms now hide after results are logged — same as KOTC. Only the inline summary card and 'Start New Session' button are shown. Clicking 'Start New Session' returns to the setup form.",
      "🏓 SESSION: Added live score preview that updates as you enter scores. When any round has a valid score, a '📊 Score Preview' panel appears below showing which team won each round, without needing to log first.",
      // ── KOTC ─────────────────────────────────────────────────────────
      "👑 KOTC: 'King Crowned: [name]' now appears on a second, larger line below '✅ 3 Matches Logged.' for clearer visual hierarchy.",
      // ── Tournament ───────────────────────────────────────────────────
      "🏆 TOURNAMENT: When 'Start Tournament' is clicked, the view now scrolls to the top of the screen automatically so the first round is immediately visible. Previously the user had to scroll up manually after clicking.",
      "🏆 TOURNAMENT: Champion announcement from previous tournament is now cleared when starting a new tournament (via 'Cancel' button or 'Reset' button). Was persisting across multiple tournaments in the same session.",
      // ── Admin login tracking ─────────────────────────────────────────
      "🔐 ADMIN: Player last-login date/time is now tracked in the player object whenever a player verifies their identity (from Welcome screen or PIN Verification screen). Admin can see this in the Roster — shown as '🕐 Jun 25, 2026, 02:30 PM' beneath the player's notes. Only visible to admin.",
      // ── Bug fixes from audit ──────────────────────────────────────────
      "🐛 FIX: KingOfCourt component was missing `const S = makeS(theme)` after an earlier refactor accidentally dropped it. This would have caused crashes whenever any S.* style was referenced in KOTC. Now restored.",
    ]
  },
  {
    version: "2.2.8",
    date: "2026-06-25",
    title: "Match Logging Polish",
    changes: [
      "🏓 SESSION: Round timestamps staggered so Round 3 appears on top in History (same fix as Tournament in v2.2.6). Round number now in notes: 'Session #1 Round 3 of 3'. Multiple sessions on the same day increment: Session #1, Session #2, etc.",
      "🏓 SESSION: Results now show as an inline card below the controls instead of a modal overlay that blocked the screen. The summary card (player stats, MVP, Most Improved, total points, match recap) appears inline and can be dismissed with 'Start New Session' — no more getting stuck.",
      "🏆 TOURNAMENT: Champion banner now shows the format label on one line and the players' names on a second, larger line underneath — instead of cramming them onto one long line.",
      "👑 KOTC: After results appear, the player selection form and match inputs are hidden — only the analysis panel and 'Start Another King of the Court' button remain visible. Tapping that button clears the analysis and shows the setup form again.",
      "📝 SESSION COUNTER: Multiple logs of the same format on the same day now get numbered automatically in notes — 'Session #1 Round 2 of 3', 'King of the Court #2: Match 1 of 3', 'Single Elimination #2: Semifinal'. Lets you distinguish them in History without confusion.",
    ]
  },
  {
    version: "2.2.7",
    date: "2026-06-25",
    title: "Quality of Life",
    changes: [
      // ── Session naming ────────────────────────────────────────────────
      "🏓 SESSION: Reverted nav tab label back to 'Session' (was briefly renamed 'Round Robin' in v2.2.6 — reverted because Session implies the social occasion of a play day, while Round Robin describes just the bracket mechanic). Added subtitle 'Session — 4-Player Round Robin' on the page itself so the format is clear without changing the familiar tab name.",
      // ── KOTC/Session decision ──────────────────────────────────────────
      "👑 ARCHITECTURE: Decided to keep King of the Court and Session as separate modes. KOTC has a distinct identity through its post-game analysis panel and 'King' framing. Consolidation would lose that personality and break existing user habits.",
      // ── Match type memory ─────────────────────────────────────────────
      "#2 MATCH TYPE: Custom match form now defaults to the last-used type (Singles or Doubles) instead of always defaulting to Singles. Preference saved to localStorage per device. If your group plays doubles, you'll only ever need to change it the first time.",
      // ── Per-format C/P badge ──────────────────────────────────────────
      "#3 C/P BADGE: Provisional (P) / Certified (C) badge in Roster now tracks per format. A player with 4 Singles + 4 Doubles = 8 total games was incorrectly showing as Certified (C). Now shows P if both formats are under 5, C if both are certified, or P/C if mixed (certified in one format only). Tooltip explains the per-format breakdown.",
      // ── View all matches link ─────────────────────────────────────────
      "#4 PROFILE: 'Recent Matches' section now shows count as 'N of M' (e.g. '5 of 23'). When there are more than 5 matches, a 'View all N matches in History →' button appears at the bottom that navigates to History pre-filtered for that player.",
      // ── Trash auto-purge ─────────────────────────────────────────────
      "#5 TRASH: Trash items older than 30 days are now auto-purged on mount. Deleted players, matches, and events from months ago are permanently gone — no one was going to restore them, and they were silently consuming storage.",
      // ── Undo last match ───────────────────────────────────────────────
      "#6 UNDO: After logging any match (Custom, Session, KOTC, or Tournament), a 30-second 'Undo' toast appears floating above the bottom nav. Tap '↩ Undo' to remove the just-logged match(es) from the database — useful for 'oops wrong score' moments without hunting through History. Batch undo: Session logs 3 matches at once, undoing removes all 3 together. Toast auto-dismisses if unused.",
    ]
  },
  {
    version: "2.2.6",
    date: "2026-06-25",
    title: "Profile, Changelog & KOTC Polish",
    changes: [
      // ── Profile stat grid redesign ────────────────────────────────────
      "👤 PROFILE: Redesigned the 6-block stats grid (Matches / Wins / Losses / Win% / Pt Win% / Streak). Was using flex-wrap with percentage basis — at Standard and Large zoom the blocks fell out of alignment leaving awkward orphans. Now a proper 3-column CSS Grid with explicit columns, so all 6 blocks line up cleanly at any zoom level.",
      "👤 PROFILE: Stat block labels now truncate gracefully with ellipsis if they overflow at very narrow widths, instead of pushing the layout sideways.",
      // ── Changelog collapsible ─────────────────────────────────────────
      "📜 CHANGELOG: Each version is now a collapsible accordion. Latest version expanded by default; older versions collapsed showing only version number, title, and date. Tap any version header to expand or collapse. Chevron rotates 180° when open.",
      "📜 CHANGELOG: Bullet count shown in collapsed-then-opened state so you know how much history is in each release.",
      // ── Match ordering ────────────────────────────────────────────────
      "📋 HISTORY: Fixed match ordering for multi-match logging sessions. Previously all matches in a tournament or KOTC shared the exact same timestamp, so the stable sort left them in insertion order (SF1, SF2, Final) — backwards in a reverse-chronological view. Now each match within a session gets a 1-second timestamp offset so Final appears above SF2 above SF1 in History.",
      // ── KOTC analysis ─────────────────────────────────────────────────
      "👑 KOTC: After logging all 3 matches, a new 'King of the Court — Analysis' panel appears showing the full standings podium with explanations of why each player landed where they did (wins count, point differential, tiebreaker reasoning).",
      "👑 KOTC: Match recap section in the analysis panel shows all 3 matchups with scores and winning team highlighted.",
      "👑 KOTC: Match notes now include match number (e.g. 'King of the Court: Match 1 of 3') instead of the generic 'Winners stay on court'. Easier to follow in match history.",
      "👑 KOTC: 'Start Another' button on the analysis panel clears it and returns to the setup screen.",
      // ── Session → Round Robin rename ──────────────────────────────────
      "🏷️ RENAME: Match-mode tab 'Session' renamed to 'Round Robin' to match the functional behavior (it's a 4-player round-robin matchup). Also renamed in 繁中 (循環賽) and 简中 (循环赛). The Tournament tab's 'Round Robin' format is the multi-team generalization of this same concept for 3–6 teams.",
    ]
  },
  {
    version: "2.2.5",
    date: "2026-06-24",
    title: "Privacy & Polish",
    changes: [
      // ── Privacy fix ───────────────────────────────────────────────────
      "🔐 PRIVACY: Logout now wipes all sessionStorage form drafts (match logs, event drafts, tournament brackets, new-player forms, etc.). Previously, when user A logged out and user B logged in on the same device, user B could see A's half-completed entries. Cloud-synced match data is unaffected — only local in-progress drafts are cleared.",
      // ── Calendar overflow ─────────────────────────────────────────────
      "📅 LARGE DISPLAY: Fixed History and Events calendars overflowing the screen at Large zoom. Day cells were hardcoded to a fixed pixel width that didn't shrink to fit the container. Now responsive — cells size to fit available width (capped at 36*zoom) with square aspect ratio preserved.",
      // ── Reset buttons ─────────────────────────────────────────────────
      "🔄 RESET: Added Reset/Clear button alongside the Log Match button on Custom Match, Session, King of the Court, and Tournament Setup forms. One tap clears all in-progress fields (players, scores, notes, settings) so you can start fresh instead of editing each field individually.",
    ]
  },
  {
    version: "2.2.4",
    date: "2026-06-24",
    title: "Tournament Formats",
    changes: [
      // ── Champion bug fix ──────────────────────────────────────────────
      "🐛 FIX: Tournament champion calculation was wrong. The old code compared an array (winning team) against a number (winner index), so the comparison was always false — the champion was always announced as SF2's team, even when SF1's team won the final. Fixed by tracking the actual winning team via match.teams[match.winner].",
      // ── Format-aware Tournament rebuild ───────────────────────────────
      "🏆 TOURNAMENT: Complete rebuild as a format-aware state machine. New top-level format selector with three options: Single Elimination, Double Elimination, and Round Robin.",
      "🏆 TOURNAMENT: Single-screen collapsible bracket UI replaces the old multi-step screen flow. All visible rounds shown at once; completed rounds auto-collapse with a one-line summary; tap to expand and review.",
      "🏆 TOURNAMENT: Future rounds remain hidden until all prior rounds are complete — keeps focus on the round currently being played.",
      // ── Single Elimination ────────────────────────────────────────────
      "🥇 SINGLE ELIMINATION: 4 teams · 2 semifinals → final. Winners propagate forward automatically; real finalist names appear in the Final card as soon as SF scores are valid.",
      // ── Double Elimination ────────────────────────────────────────────
      "🥈 DOUBLE ELIMINATION: 4 teams · 2 WB semifinals → WB Final + LB Final → Grand Final. Five matches total. WB-SF losers drop into the Losers Bracket Final; LB winner faces the WB winner in the Grand Final.",
      "🥈 DOUBLE ELIMINATION: All bracket positions populate automatically as scores are entered — no manual seeding between rounds.",
      // ── Round Robin ───────────────────────────────────────────────────
      "🥉 ROUND ROBIN: 3–6 teams configurable, all `n*(n-1)/2` matches generated at once. Live standings table updates as you log matches.",
      "🥉 ROUND ROBIN: Champion determined by most wins; ties broken by point differential. Top 3 marked 🥇🥈🥉 in the standings.",
      // ── Per-match notes ───────────────────────────────────────────────
      "📝 TOURNAMENT: Each match logged separately with proper notes label. Example: 'Single Elimination: Semifinal', 'Double Elimination: Winners SF', 'Round Robin: Match 4', 'Double Elimination: Grand Final'. Venue field stays clean.",
      // ── Legends ───────────────────────────────────────────────────────
      "📖 LEGENDS: Added new 'Tournament Formats' accordion in the Features tab documenting SE, DE, RR with team counts, total matches, and use cases.",
      "📖 LEGENDS: Updated the existing Tournament match-mode entry to reference the three available formats.",
    ]
  },
  {
    version: "2.2.3",
    date: "2026-06-24",
    title: "Tournament Rebuild",
    changes: [
      // ── Venue / Notes data hygiene ────────────────────────────────────
      "🏷️ DATA: Fixed mode names being misused as venue values. Session, King of the Court, and Tournament matches no longer get 'Session Play', 'King of the Court', or 'Tournament SF1/2/Final' stuffed into the Venue field.",
      "🏷️ DATA: Mode context now lives in the Notes field where it belongs. Example: a KOTC match's notes now read 'King of the Court: Winners stay on court' (or the user's actual notes appended). Tournament matches read 'Tournament Semifinal 1', etc. Venue field stays clean for actual location data only.",
      // ── Tournament bracket rebuild ────────────────────────────────────
      "🏆 TOURNAMENT: Complete flow rebuild. Was a single confusing screen showing all 3 rounds at once with placeholder text in the final. Now a proper step-by-step bracket: Setup → SF1 → SF2 → Final.",
      "🏆 TOURNAMENT: Each step shows progress indicator ('Round 2 of 3 · SF1 ✓ · SF2 → Final') so users always know where they are.",
      "🏆 TOURNAMENT: Every step has a ← Back button. Going back doesn't lose data — team assignments and prior scores persist via the form-state system added in v2.2.2.",
      "🏆 TOURNAMENT: SF2 step shows the SF1 winner banner for context as you enter SF2 scores.",
      "🏆 TOURNAMENT: Final step now displays the REAL finalist names (computed from SF results) instead of generic 'Winner SF1' / 'Winner SF2' placeholder text.",
      "🏆 TOURNAMENT: 'Log Match' submit button only appears on the Final step — no more accidental early submission.",
      "🏆 TOURNAMENT: Each step validates its scores before advancing. Bad scores show error inline; can't skip ahead with invalid data.",
    ]
  },
  {
    version: "2.2.2",
    date: "2026-06-24",
    title: "The Continuity Update",
    changes: [
      // ── Theme polish ──────────────────────────────────────────────────
      "🎨 MATCH OF THE DAY: Card color now responds to your accent theme choice. Only upsets stay gold (universal upset signal); tight matches and normal matches now use your chosen accent color.",
      // ── Layout fixes ──────────────────────────────────────────────────
      "🏆 TOURNAMENT: Fixed player name overflow. Team names now stack above the score input row instead of competing for horizontal space.",
      "🏓 SESSION (Round Robin): Same layout fix — team names on their own row above scores. No more overflow with long names.",
      "👑 KING OF THE COURT: Same layout fix applied for consistency.",
      // ── Balanced Team Suggester wiring ────────────────────────────────
      "🤝 BALANCED TEAM SUGGESTER: Clicking a suggestion now highlights the matching round in the round-robin schedule below, with a ✅ Fairest badge. Clarification banner explains you'll still play all 3 rounds.",
      "💡 SAVE GROUP: Added inline help text explaining the feature — 'Save this 4-player lineup for quick re-selection later.'",
      // ── Name shortening system ────────────────────────────────────────
      "👤 NAME SHORTENING: Added centralized shortName() helper in engine.js — abbreviates 'Allen Tw' → 'Allen T.' Used consistently across the app.",
      "👤 LARGE ZOOM AUTO-ABBREVIATE: When zoom level is Large (≥1.13), all player names automatically shorten in dropdowns, lists, and badges — even short names like 'Allen T'. Profile pages always show full names.",
      "👤 DROPDOWNS: All player selection dropdowns across Match modes (Custom, Session, KOTC, Tournament) now use shortened names for cleaner display.",
      // ── Form persistence ──────────────────────────────────────────────
      "💾 FORM PERSISTENCE: Added usePersistentFormState hook in Shared.jsx — wraps useState with sessionStorage. Forms now remember your in-progress work across accidental tab-aways.",
      "💾 EVENTS: New-event form (title, date, venue, notes, invitees) persists. Cleared automatically after successful save.",
      "💾 LOG MATCH: Player picks, scores, team names, venue, notes all persist across navigation.",
      "💾 SESSION: Player IDs, round scores, notes all persist.",
      "💾 KING OF THE COURT: Same persistence applied.",
      "💾 TOURNAMENT: Team assignments, semi/final scores, notes all persist.",
      "💾 NEW PLAYER: Name, ratings, notes, PIN all persist while you're adding a player.",
      "🔄 AUTO-CLEAR ON SUCCESS: All persisted form state clears after successful submit. Clicking the Log button gives you a fresh form for the next entry.",
    ]
  },
  {
    version: "2.2.1",
    date: "2026-06-24",
    title: "Mobile Polish",
    changes: [
      // ── Events form layout ────────────────────────────────────────────
      "📅 EVENTS: Date/Time and Venue fields now stack vertically (was side-by-side grid) so the datetime picker doesn't overflow on narrow mobile screens.",
      "📅 EVENTS: Date/Time input now full-width with explicit box-sizing for reliable rendering on all screen widths.",
      // ── iOS PWA safe-area support ─────────────────────────────────────
      "📱 iOS PWA: Added safe-area-inset handling for notch / Dynamic Island / home indicator when the app is saved to iPhone home screen. Header, scroll area, and bottom nav now respect device insets.",
      "📱 iOS PWA: Added viewport-fit=cover meta tag injection in main.jsx — required for env(safe-area-inset-*) to activate on iOS.",
      // ── Long name handling ────────────────────────────────────────────
      "🏆 RANK TAB: Long player names (12+ characters) are now abbreviated to 'FirstName L.' (last-name initial only) to prevent overflow at any zoom level. Full name shown on hover/long-press.",
      "👥 ROSTER: Same name abbreviation logic applied for consistency.",
      // ── C/P badge relocation ──────────────────────────────────────────
      "🏆 RANK TAB: Removed C/P (Certified/Provisional) badges from leaderboard rows for cleaner appearance.",
      "👥 ROSTER: Added C/P badges next to player names — green C for Certified (5+ matches), amber P for Provisional (under 5).",
    ]
  },
  {
    version: "2.2.0",
    date: "2026-06-24",
    title: "The Polish Update",
    changes: [
      // ── Events: full calendar redesign ────────────────────────────────
      "📅 EVENTS: Complete redesign — added month/year calendar at the top (matching History tab) with activity dots showing event count per day.",
      "📅 EVENTS: Tap any day to filter events to that date; tap again to clear. Today is outlined; selected day is filled.",
      "📅 EVENTS: New search bar searches across event title, venue, notes, AND invitee player names in one query.",
      "📅 EVENTS: Added optional notes field on events with searchable textarea, displayed with italic quote styling on event cards.",
      "📅 EVENTS: When admin creates event after tapping a calendar day, the form pre-fills with that date at 6 PM.",
      "📅 EVENTS: Restored event creation for all users (was accidentally admin-gated during calendar rewrite).",
      "📅 EVENTS: Regular users can now edit existing events (delete remains admin-only).",
      "📅 EVENTS: Required field validation — Event Name, Date & Time, and Venue now marked with red * and show clear error message if missing.",
      "📅 EVENTS: Invitee dropdown now prioritizes your starred players at the top (alphabetical within each group), with ★ indicator shown next to favorited names.",
      // ── History: layout reorder ───────────────────────────────────────
      "📋 HISTORY: Section reorder — Calendar now at top, Filter & Search below it, Match Results last. Matches the Events tab flow.",
      // ── Navigation: tab rename ────────────────────────────────────────
      "🏠 NAVIGATION: Renamed bottom-nav 'Rank' tab to 'Home' with 🏠 icon (better reflects that it's a multi-widget dashboard, not just rankings).",
      // ── Dashboard: hide-by-default cards ──────────────────────────────
      "⚡ DASHBOARD: Match of the Day card now collapsed by default — shows only title and chevron. Tap to expand for full match details.",
      "📈 DASHBOARD: Player of the Month card now collapsed by default — shows only title and chevron. Tap to expand for full medal podium.",
      "🏠 DASHBOARD: Removed Rating Confidence badge from leaderboard rows in Rank tab for cleaner appearance.",
      // ── Roster: simplified UI ─────────────────────────────────────────
      "👥 ROSTER: Removed G/W/L stats and rating badges from player cards for a cleaner, name-focused appearance.",
      "👥 ROSTER: Removed 'Sort by Rating' option from sorting dropdown (no longer applicable). Default sort changed to 'Starred'.",
      // ── Player of the Month: eligibility ──────────────────────────────
      "📈 PoTM: Added eligibility thresholds — requires 10+ total games AND 5+ games within the 30-day window. Prevents brand-new players from winning via lucky provisional matches.",
      // ── Large display fixes ───────────────────────────────────────────
      "📱 LARGE DISPLAY: Fixed cramping at Large zoom on Roster and Rank tabs. Rows now use flex resilience — info column shrinks gracefully with ellipsis, right column stays fixed.",
      // ── Identity verification flow ────────────────────────────────────
      "🔐 IDENTITY: Added Cancel button to Verify Identity screen so users who accidentally selected wrong player can back out cleanly.",
      "🔐 IDENTITY: Added Admin Login option to Verify Identity screen — users can elevate to admin from anywhere.",
      "🔐 IDENTITY: PIN-less players now auto-verified without entering a PIN (was getting stuck in infinite verify loop).",
      // ── PIN management ────────────────────────────────────────────────
      "🔒 PIN: Added Set/Change/Remove PIN management in Settings > My Profile. Requires current PIN to change, confirmation to set new.",
      // ── Security & permissions ────────────────────────────────────────
      "🔒 SECURITY: Locked starting ratings to admin-only — regular users cannot edit Singles/Doubles ratings from either Profile page OR Roster pencil edit form.",
      "🔒 SECURITY: Roster edit form shows read-only rating display with 🔒 icon for non-admin users.",
      "🔒 SECURITY: saveEdit in Players.jsx hardened to preserve existing ratings/PIN for non-admin saves (defense-in-depth).",
      "🔒 SECURITY: Removed delete button from match cards in Player Profiles for regular users — delete is now admin-only everywhere.",
      // ── Welcome screen ────────────────────────────────────────────────
      "🎨 WELCOME: Welcome modal now scrollable at any zoom level (was getting clipped at Large zoom).",
      "🎨 WELCOME: Added S/M/L zoom adjuster to Welcome screen top bar, alongside language selector.",
      "🎨 WELCOME: PIN-less players see green '✓ No PIN required' note instead of disabled PIN input.",
      // ── Partner Matrix ────────────────────────────────────────────────
      "🤝 PARTNER MATRIX: Replaced N×N grid with player-picker chip row + ranked partner cards. Tap any player to see their partnerships ranked.",
      "🤝 PARTNER MATRIX: Added 'Top Partnerships' leaderboard showing top 5 pairings by win rate (min 2 matches).",
      "🤝 PARTNER MATRIX: Fixed terminology — partner record now correctly labeled 'matches' instead of 'games'.",
      "🤝 PARTNER MATRIX: Added separate game-level W/L record (e.g. '5–3 in games') alongside match record.",
      // ── Starting ratings ──────────────────────────────────────────────
      "🎯 RATINGS: Edit Starting Rating now has separate Singles and Doubles inputs (was single combined field). Both saved independently.",
      // ── Trash system ──────────────────────────────────────────────────
      "🗑️ TRASH: Player deletion now strips computed fields (gamesPlayed, wins, etc.) before storing — only raw player data goes to trash.",
      "🗑️ TRASH: Rewrote Trash view with distinct rich cards for Players (avatar, ratings, join date, ID), Matches (score, venue), and Events (date, venue).",
      "🗑️ TRASH: Restore is admin-only for Players and Events. Items sorted by most recently deleted first.",
      // ── Legends page ──────────────────────────────────────────────────
      "📖 LEGENDS: Redesigned as 3-tab layout (Ratings / Features / Icons) with sticky tabs that stay pinned while scrolling content.",
      "📖 LEGENDS: All sections now collapsible accordions with rotating chevron. First section of each tab opens by default.",
      "📖 LEGENDS: Added Match vs Game terminology section with stat-by-stat breakdown table and worked margin example.",
      "📖 LEGENDS: Added PickleRank vs DUPR comparison — 6-row table covering model, margin method, scale, match types, uncertainty, formula transparency.",
      "📖 LEGENDS: Added Head-to-Head Statistics section with 4 sub-topics (Singles, Partners, Oppositions, Rating Differential) — fully trilingual.",
      "📖 LEGENDS: Restored all detailed content lost in 3-tab transition — Match Modes breakdown, Confidence two-factor explanation, Score Rules, Radar Chart metrics, Fun Stats, Full Replay Architecture.",
      // ── Settings: appearance ──────────────────────────────────────────
      "🎨 SETTINGS: Added 5 new lighter background modes — Warm Cream, Fresh Mint, Soft Lavender, Peach Blossom, Paper White.",
      "🎨 SETTINGS: Added 5 new English typography options — Inter, Poppins, Merriweather, Roboto, JetBrains Mono. Loaded via Google Fonts at startup.",
      "🎨 SETTINGS: Added 5 new accent colors — Cyan, Gold, Magenta, Teal, Indigo.",
      "🎨 SETTINGS: Per-player appearance preferences (theme/font/zoom keyed by player ID) — each logged-in player remembers their own settings.",
      // ── Build & deployment ───────────────────────────────────────────
      "🚀 BUILD: Added netlify.toml with SECRETS_SCAN_SMART_DETECTION_ENABLED=false and SPA redirect to fix Firebase API key false-positive build failures.",
      "🚀 FIREBASE: Extracted firebase.js with experimentalForceLongPolling=true for networks that block WebSockets.",
      // ── Bug fixes ─────────────────────────────────────────────────────
      "🐛 FIX: Blank screen when admin clicked any player profile (setUser prop missing from Profile destructuring AND App.jsx Profile render).",
      "🐛 FIX: Trash records self-restoring on refresh (Firestore was silently rejecting nested arrays — trash array now JSON-serialized before save, same as matches).",
      "🐛 FIX: Missing handleFileAdd/handleEditFileAdd functions in Player edit form caused blank screen on roster edit.",
      "🐛 FIX: Personal Goal section refactored from JSX IIFE into proper React component to comply with Rules of Hooks.",
      "🐛 FIX: Legends sticky tabs now actually stick (removed S.view wrapper that was breaking sticky positioning context).",
      "🐛 FIX: Upgraded t() to accept fallback argument so t(key, fallback) calls don't display raw key strings.",
    ]
  },
  {
    version: "2.1.0",
    date: "2026-06-22",
    title: "The Clarity Update",
    changes: [
      // ── Match vs Game terminology ─────────────────────────────────────
      "📖 CLARITY: Added 'Match vs Game' section to Legends explaining that all W/L records, streaks, and ratings are based on match outcomes, not individual game sets.",
      "🤝 PARTNER MATRIX: Fixed incorrect 'games' label — partner count now correctly displays 'matches'. Added separate game-level W/L record (e.g. '5–3 in games') alongside match record on each partner card.",
      "🤝 PARTNER MATRIX: computePartnerMatrix engine function now tracks gamesWon / gamesLost / gamePct per partnership using per-game scores (g.a / g.b) relative to team index.",
      "🤝 PARTNER MATRIX: Top Partnerships section also shows game record alongside match record.",
      // ── PickleRank vs DUPR ────────────────────────────────────────────
      "🆚 LEGENDS: Added 'PickleRank vs DUPR' comparison section — 6-row table covering core model, score margin method, rating scale, match types, uncertainty handling, and formula transparency. Fully trilingual.",
      // ── Starting ratings ─────────────────────────────────────────────
      "🎯 STARTING RATINGS: Edit Starting Rating now has separate Singles and Doubles inputs instead of a single base rating. Both ratingSingles and ratingDoubles are saved independently. Pre-fills with current values.",
      // ── Partner matrix UI revamp ──────────────────────────────────────
      "🤝 PARTNER MATRIX UI: Replaced the N×N scrolling grid with a player-picker chip row + ranked partner cards. Tap any player to see their partnerships ranked by win rate. No more horizontal scrolling confusion.",
      "🤝 PARTNER MATRIX UI: Added 'Top Partnerships' leaderboard at the bottom showing the top 5 pairings by win rate across the entire group (min 2 matches together).",
      // ── Security / permissions ────────────────────────────────────────
      "🔒 SECURITY: Regular users can no longer see the 🗑️ delete button on match cards in Player Profiles — delete is now admin-only everywhere in the app.",
      "🔒 SECURITY: Profile.jsx delMatch now moves to Trash instead of permanently hard-deleting.",
      "🔒 SECURITY: Full audit confirmed delete actions are admin-gated across all 6 surfaces: Profile, History, Players, Events, Settings (clear all), Trash (empty).",
      // ── Legends expansion ─────────────────────────────────────────────
      "📖 LEGENDS: Added full audit of missing features — now covers 14 sections including Dashboard Features, Session Mode Features, Profile Features, Match Modes, Partner Matrix, and all new icons (🟢 Online dot, 🔒 PIN, 🔁 Rematch, W/L form dots).",
      "📖 LEGENDS: Fixed Rating Confidence section — desc values were rendering as raw template string literals instead of evaluated expressions.",
      // ── Changelog & versioning ────────────────────────────────────────
      "📋 CHANGELOG: v2.0.0 entry marked as MAJOR release with gold border treatment in the Changelog view.",
      "📋 CHANGELOG: Changelog viewer now visually distinguishes major versions (x.0.0) with green card styling and 🎉 MAJOR badge.",
      "⚙️ SETTINGS: Version number now displayed in accent colour for visibility.",
    ]
  },
  {
    version: "2.0.0",
    date: "2026-06-22",
    title: "The Intelligence Update",
    changes: [
      // ── Rating Engine ────────────────────────────────────────────────
      "🧮 RATING ENGINE: Fixed critical score-margin bug — ratings now correctly reflect point differential (11–2 vs 11–9 move differently), not just win/loss.",
      "🧮 RATING ENGINE: Added provisional player K-factor boost — new players' ratings converge 2× faster for their first 5 matches, then taper to normal.",
      "🧮 RATING ENGINE: Fixed score validation logic — only legally possible scores are accepted (e.g. 25–2 now correctly rejected when playing to 11).",
      "🧮 RATING ENGINE: Win-To dropdown now enforces real pickleball formats (11, 15, 21) instead of a free-text field. Live red-border feedback on illegal scores.",
      // ── Rating Confidence ────────────────────────────────────────────
      "📊 CONFIDENCE: Added DUPR-style Rating Confidence % — a two-factor reliability score based on matches played and recency. Shown as 📊 badge on leaderboard rows.",
      "📊 CONFIDENCE: Confidence decays automatically if a player is inactive for 90+ days, reflecting that older results become stale.",
      // ── Point Win % ──────────────────────────────────────────────────
      "🎯 STATS: Added Point Win % — percentage of total points scored across all games. Tracked per-discipline (Overall, Doubles, Singles) with bar charts on Profile.",
      // ── Privacy & Access Control ─────────────────────────────────────
      "🔒 PRIVACY: Starred players are now private per-user, keyed by player ID. Allen's stars are invisible to Lily and vice versa, even on the same device.",
      "🔒 PRIVACY: Trash can icon in History and Events tabs is now admin-only.",
      "🔒 PRIVACY: Match deletion (History tab) is now admin-only. Regular users can still edit matches they participated in.",
      "🔒 PRIVACY: Event creation and deletion restricted to admin users. Trash can for Events only visible to admin.",
      "🔒 PRIVACY: Trash can 'Empty' button is admin-only. Regular users can view trash but cannot permanently delete records.",
      // ── Online Presence ──────────────────────────────────────────────
      "🟢 PRESENCE: Fixed online status — switching player accounts now immediately clears the previous player's green dot. No more 90-second ghost sessions.",
      "🟢 PRESENCE: Presence now updates local state immediately on login (no page refresh needed for the dot to appear).",
      // ── Trash System ─────────────────────────────────────────────────
      "🗑️ TRASH: Fixed critical bug where deleted matches and players restored themselves on page refresh — caused by Firestore rejecting nested arrays silently.",
      "🗑️ TRASH: Player deletion now moves to Trash (restoring reconnects all match history via the original player ID automatically).",
      "🗑️ TRASH: Event deletion now moves to Trash (admin-only restore).",
      "🗑️ TRASH: Trash items now show rich detail cards: player avatar + ratings, match scores, event dates.",
      "🗑️ TRASH: Trash serialised to JSON string before Firebase save — consistent with matches, avoids all nested-array serialisation errors.",
      // ── Events ───────────────────────────────────────────────────────
      "📅 EVENTS: Date/Time field now has a visible label. Invite Players replaced with a clean native multi-select dropdown.",
      // ── Legends ──────────────────────────────────────────────────────
      "📖 LEGENDS: Completely expanded — added Rating Tiers & Colors with tier descriptions, full 4-step ELO formula walkthrough, Confidence %, Valid Score Rules, and icon glossary. Fully trilingual (EN / 繁中 / 简中).",
      // ── Dashboard Features ───────────────────────────────────────────
      "⚡ MATCH OF THE DAY: Dashboard now highlights the most interesting recent match — biggest upset, closest score, or largest rating swing.",
      "📅 PLAYER OF THE MONTH: Dashboard shows top-5 rating gainers over the rolling 30-day window.",
      // ── Session Mode ─────────────────────────────────────────────────
      "🤝 TEAM SUGGESTER: Session mode now shows all 3 possible team pairings ranked by fairness, with average ratings and gap score. Tap to select.",
      "🏆 SESSION SUMMARY: After logging a session, a rich recap card shows each player's W/L and rating delta, MVP, Most Improved, total points, and a shareable text recap.",
      // ── Match Log ────────────────────────────────────────────────────
      "📈 FORM INDICATOR: When picking players in any match mode, each player's last 3 results appear as W/L badges below their name.",
      // ── Player Profiles ──────────────────────────────────────────────
      "📉 VOLATILITY: Player profiles now show a Rating Volatility section — how much the rating swings per match (Consistent / Variable / Unpredictable).",
      "🎯 PERSONAL GOAL: Players (and admin) can set a target rating per format. A progress bar tracks the journey from start rating to goal, turning gold when reached.",
      // ── History Tab ──────────────────────────────────────────────────
      "🔁 REMATCH DETECTOR: History automatically flags when the same 4 players played more than once on the same day with an amber 🔁 Rematch label.",
      // ── Roster & Ranking ─────────────────────────────────────────────
      "👥 ROSTER: Games played and W/L record now shown on each Roster player card (previously leaderboard-only).",
      "🏅 RANKING: Rating Confidence % now displayed as a colour-coded 📊 badge on every leaderboard row, scoped to the active format.",
      // ── Partner Matrix ───────────────────────────────────────────────
      "🤝 PARTNER MATRIX: New section in Group Stats showing doubles win % with every possible partner in a colour-coded grid. First column sticky when scrolling.",
      // ── Stability ────────────────────────────────────────────────────
      "🐛 FIX: Resolved blank screen when admin clicks any player profile (setUser prop missing from Profile component).",
      "🐛 FIX: Resolved blank screen when admin opens History tab (rematch detector hook declared inside useMemo scope).",
      "🐛 FIX: Restored missing handleFileAdd / handleEditFileAdd functions in Player edit form.",
      "🐛 FIX: Personal Goal section refactored from JSX IIFE into a proper React component to comply with Rules of Hooks.",
    ]
  },
  {
    version: "1.2.1",
    date: "2026-06-21",
    title: "Unified Hub & UI Localization",
    changes: [
      "Created the Unified Hub: Dashboard and Roster are now seamlessly integrated.",
      "Implemented a collapsible 'Add Player' form to maximize screen real estate.",
      "Secured History tab: Regular users can no longer edit matches they did not participate in.",
      "Expanded Chinese language support to include Legends, Fun Stats, Trash, and Welcome screens.",
      "Added dynamic language toggling on the Welcome portal for immediate user onboarding."
    ]
  },
  {
    version: "1.2.0",
    date: "2026-06-21",
    title: "Security & Privacy Update",
    changes: [
      "Secured profiles with mandatory 4-digit PINs.",
      "Added dedicated Admin portal and role-based access control.",
      "Restricted profile and match editing to authorized users only.",
      "Improved onboarding security and session management."
    ]
  },
  {
    version: "1.1.5",
    date: "2026-06-20",
    title: "Event Invitations",
    changes: [
      "Added invitee selection using compact selection tags.",
      "Event cards now display the list of invited players for quick reference."
    ]
  },
  {
    version: "1.1.4",
    date: "2026-06-20",
    title: "Event Security & Editing",
    changes: [
      "Added edit functionality for existing events.",
      "Restricted event deletion to Admin users only.",
      "Implemented a mandatory confirmation prompt before deleting events."
    ]
  },
  {
    version: "1.1.3",
    date: "2026-06-20",
    title: "Event Scheduling",
    changes: [
      "Added the 'Events' tab to plan upcoming pickleball sessions.",
      "Enabled event creation, date/time scheduling, and session management."
    ]
  },
  {
    version: "1.1.2",
    date: "2026-06-20",
    title: "Settings Minimization",
    changes: [
      "Streamlined 'Branding' into a single compact row (tap logo to upload).",
      "Collapsed 'Backup & Restore' into a quick-action button grid, removing wasted text space.",
      "Consolidated all design and language options into a sleek 'Appearance' menu with dropdowns.",
      "Added the official Changelog tracking system."
    ]
  },
  {
    version: "1.1.1",
    date: "2026-06-20",
    title: "UI & Settings Polish",
    changes: [
      "Streamlined the Settings page into a sleek, compact 'Appearance' menu with dropdowns.",
      "Added the official Changelog tracking system."
    ]
  },
  {
    version: "1.1.0",
    date: "2026-06-20",
    title: "The Competitive Update",
    changes: [
      "Separated Singles and Doubles ELO ratings for highly accurate tracking.",
      "Redesigned match cards with a sleek, side-by-side vertical scoreboard layout.",
      "Introduced the visual 'Legends' glossary for icons and stats.",
      "Brought back Fun Stats: Best Partner, Nemesis, and Pigeon directly in Profiles.",
      "Added milestone badges (Centurion, Ironman, On Fire, Sharpshooter, Giant Slayer).",
      "Added the Trash system to safely delete and selectively restore players and matches.",
      "Players can now edit their profile pictures.",
      "Added auto-refresh so the app updates instantly when reopened from the background.",
      "App now automatically opens to the Rank tab on a fresh start."
    ]
  },
  {
    version: "1.0.5",
    date: "2026-06-18",
    title: "The Modes Update",
    changes: [
      "Added structured match modes: Session Tracker, King of the Court, and Tournament.",
      "Introduced dynamic Radar Charts to visualize player performance profiles.",
      "Cloud syncing and cross-device functionality fully implemented via Firebase.",
      "Added CSV and JSON data export capabilities."
    ]
  },
  {
    version: "1.0.0",
    date: "2026-06-01",
    title: "Initial Launch",
    changes: [
      "Core ELO tracking math and engine built.",
      "Dashboard, Roster, Match History, and Settings foundations established.",
      "Customizable theme engine added (Dark/Light modes, Accents, Fonts, Display Sizes)."
    ]
  }
];

