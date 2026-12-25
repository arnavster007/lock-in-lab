import { DEMO_DECKS } from "../data/demoDecks.js";

export const STORAGE_KEY = "heatmap_iq_state";
export const MS_PER_DAY = 24 * 60 * 60 * 1000;

export const DEFAULT_VOICE_SETTINGS = {
  voiceName: "",   // empty = browser default
  voiceRate: 1.0,  // 0.75 to 1.5
  voicePitch: 1.0, // 0.8 to 1.2
};

export const ARCADE_PRIZES = [
  {
    id: "perk_fuse",
    name: "Extra Bomb Fuse (+5s)",
    desc: "Adds +5 seconds to every AI Saboteur countdown.",
    cost: 60,
    kind: "perk",
  },
  {
    id: "perk_power_strike",
    name: "Boss Power Strike",
    desc: "Your first accurate correction in BlindSpot Boss Battle deals +1 bonus damage!",
    cost: 80,
    kind: "perk",
  },
  {
    id: "perk_time_freeze",
    name: "Match-Up Time Freeze (+10s)",
    desc: "Extends your HeatMap Match-Up sprint clock from 45s to 55s.",
    cost: 70,
    kind: "perk",
  },
  {
    id: "perk_ghost_turbo",
    name: "Ghost Turbo (+50 XP)",
    desc: "Awards +50 bonus XP every time you finish a Brain-Sync Ghost Race.",
    cost: 75,
    kind: "perk",
  },
  {
    id: "consumable_freeze",
    name: "+1 Streak Freeze Shield",
    desc: "Instantly grants an extra ❄️ Streak Freeze Shield to protect your streak!",
    cost: 90,
    kind: "freeze",
  },
  {
    id: "flair_champion",
    name: "Arcade Champion Crown",
    desc: "Unlocks a glowing 👑 Champion badge next to HeatMapIQ in your top header!",
    cost: 120,
    kind: "flair",
  },
];

export function createDefaultArcade() {
  return {
    tokens: 40,
    crowns: {
      saboteur: false,
      boss: false,
      matchup: false,
      ghost: false,
    },
    unlockedPrizes: [],
    bestSaboteurRun: 0,
    bossesDefeated: 0,
    bestMatchRank: null,
    ghostWins: 0,
  };
}

export function speakWithVoiceSettings(text, voiceSettings = DEFAULT_VOICE_SETTINGS, { onEnd } = {}) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(String(text || ""));
  const rate = Math.max(0.75, Math.min(1.5, Number(voiceSettings?.voiceRate) || 1.0));
  const pitch = Math.max(0.8, Math.min(1.2, Number(voiceSettings?.voicePitch) || 1.0));
  u.rate = rate;
  u.pitch = pitch;

  const targetName = String(voiceSettings?.voiceName || "").trim();
  if (targetName) {
    const voices = window.speechSynthesis.getVoices() || [];
    const match = voices.find((v) => v.name === targetName);
    if (match) u.voice = match;
  }

  if (onEnd) {
    u.onend = onEnd;
    u.onerror = onEnd;
  }
  window.speechSynthesis.speak(u);
  return true;
}

export function hydrateDeck(deckData, { starterMastery = null, id = null } = {}) {
  const now = Date.now();
  return {
    id: id || `deck-${now}-${Math.random().toString(36).slice(2, 6)}`,
    deck_title: deckData.deck_title,
    subject: deckData.subject,
    level: deckData.level || "High/GCSE",
    elevator_pitch: Array.isArray(deckData.elevator_pitch) ? deckData.elevator_pitch : [],
    createdAt: now,
    concepts: (deckData.concepts || []).map((c) => ({
      ...c,
      mastery: starterMastery?.[c.id] ?? 22,
      bossCleared: false,
      dangerBlindSpot: false,
      lastPracticedAt: now,
      attempts: 0,
      correctCount: 0,
    })),
  };
}

export function createInitialFriends() {
  return [
    {
      id: "rival-sam",
      handle: "@sam_maths",
      name: "Sam Patel",
      level: "High/GCSE",
      weeklyXp: 1340,
      streak: 5,
      status: "accepted",
      seed: 19,
      redCount: 3,
    },
    {
      id: "rival-alex",
      handle: "@alex_bio",
      name: "Alex Rivera",
      level: "A-Level/AP/IB",
      weeklyXp: 1620,
      streak: 8,
      status: "accepted",
      seed: 37,
      redCount: 2,
    },
    {
      id: "rival-maya",
      handle: "@maya_cs",
      name: "Maya Chen",
      level: "University/Adult",
      weeklyXp: 980,
      streak: 4,
      status: "incoming",
      seed: 53,
      redCount: 4,
    },
  ];
}

export function createDefaultBounties() {
  return [
    {
      id: "bounty-flip",
      title: "Flip 2 Red tiles Green",
      desc: "Turn BlindSpots into Mastered tiles in Blitz Quiz or Arcade",
      target: 2,
      progress: 0,
      rewardXp: 100,
      claimed: false,
      metric: "flipGreen",
    },
    {
      id: "bounty-saboteur",
      title: "Defuse AI Saboteur",
      desc: "Spot the subtle lie before the 15s bomb explodes",
      target: 1,
      progress: 0,
      rewardXp: 75,
      claimed: false,
      metric: "saboteur",
    },
    {
      id: "bounty-boss",
      title: "Clear 1 Boss Battle",
      desc: "Defeat the stubborn AI student to earn a Gold tile",
      target: 1,
      progress: 0,
      rewardXp: 150,
      claimed: false,
      metric: "boss",
    },
  ];
}

export function createInitialRooms() {
  return [
    {
      id: "room-bio-battle",
      code: "IQ-4821",
      name: "GCSE Bio Mock Showdown",
      mode: "team_battle", // "team_battle" | "coop"
      deckTitle: "Cell Structure & Osmosis",
      goalXp: 1000,
      teamA: { name: "Team Cyan", members: ["@you_iq", "@sam_maths"], score: 540 },
      teamB: { name: "Team Coral", members: ["@alex_bio", "@maya_cs"], score: 490 },
      tasks: [
        {
          id: "rt-1",
          title: "Flip 2 Red BlindSpots Green",
          xp: 150,
          doneBy: ["@sam_maths"],
          target: 2,
          completed: false,
        },
        {
          id: "rt-2",
          title: "Clear 1 Speed Micro-Quiz together",
          xp: 120,
          doneBy: [],
          target: 2,
          completed: false,
        },
        {
          id: "rt-3",
          title: "Spot 1 Examiner Common Trap",
          xp: 100,
          doneBy: ["@sam_maths"],
          target: 2,
          completed: false,
        },
        {
          id: "rt-4",
          title: "Win 1 Boss Correction Round",
          xp: 180,
          doneBy: [],
          target: 1,
          completed: false,
        },
      ],
      chat: [
        {
          id: "rc-1",
          sender: "@sam_maths",
          text: "We're ahead by 50 XP! I just cleared Mitochondria — grab one task and we lock the lead!",
          time: "16:58",
        },
        {
          id: "rc-2",
          sender: "@alex_bio",
          text: "Don't celebrate yet Team Cyan, we're about to overtake on Active Transport 👀",
          time: "17:01",
        },
      ],
    },
    {
      id: "room-coop-sprint",
      code: "IQ-9034",
      name: "Co-Op Exam Prep Study Room",
      mode: "coop",
      deckTitle: "Fractions, Ratios & Percentages",
      goalXp: 800,
      teamA: { name: "Study Squad", members: ["@you_iq", "@sam_maths", "@alex_bio"], score: 420 },
      teamB: null,
      tasks: [
        {
          id: "ct-1",
          title: "Solve 2 Ratio & Fraction checks",
          xp: 120,
          doneBy: ["@sam_maths"],
          target: 2,
          completed: false,
        },
        {
          id: "ct-2",
          title: "Review 1 Common Trap together",
          xp: 100,
          doneBy: ["@alex_bio"],
          target: 2,
          completed: false,
        },
        {
          id: "ct-3",
          title: "Pass 1 Quick-Fire Question",
          xp: 140,
          doneBy: [],
          target: 1,
          completed: false,
        },
      ],
      chat: [
        {
          id: "cc-1",
          sender: "@alex_bio",
          text: "Welcome to the Co-Op Room! Let's hit 800 shared XP for the +40 Arcade Token bonus.",
          time: "16:45",
        },
      ],
    },
  ];
}

export function createInitialState() {
  const bioDeck = hydrateDeck(DEMO_DECKS[1].data, {
    starterMastery: DEMO_DECKS[1].starterMastery,
    id: "deck-gcse-biology",
  });
  return {
    level: "High/GCSE",
    vibeTheme: "cyber",
    sfxEnabled: true,
    ambientFocus: false,
    decks: [bioDeck],
    activeDeckId: bioDeck.id,
    xp: 260,
    weeklyXp: 640,
    streak: 2,
    bestStreak: 3,
    usedFreezes: 0,
    totalAnswered: 6,
    totalCorrect: 5,
    blindSpotsCrushed: 1,
    mistakeDna: {
      keyword_gap: 1,
      concept_mixup: 1,
      lucky_guess: 1,
      time_pressure: 0,
    },
    calibration: {
      lockedTotal: 3,
      lockedCorrect: 2,
      guessingTotal: 2,
      guessingCorrect: 1,
    },
    roastMode: true,
    relay: {
      partnerHandle: "@sam_maths",
      partnerName: "Sam Patel",
      sharedStreak: 6,
      batonHolder: "you", // "you" | "partner"
      expiresAt: Date.now() + 5 * 60 * 60 * 1000, // 5 hours left on baton
      lastPassedNote: "@sam_maths cleared 2 Maths tiles and passed you the baton!",
    },
    scratchpad: [],
    ghostRuns: {
      // Pre-seeded demo ghost timestamps (seconds per question for a 5-Q sprint)
      "deck-gcse-biology": {
        label: "Demo Ghost",
        accuracy: 80,
        totalSec: 26,
        checkpoints: [4.8, 10.2, 15.6, 21.0, 26.0],
      },
    },
    friends: createInitialFriends(),
    bounties: createDefaultBounties(),
    peerNotes: [
      {
        id: "peer-1",
        tag: "GCSE · Year 11",
        text: "I genuinely thought I'd fail Biology mocks last month. Fixing just 2 Red tiles a night took me from a 4 to a 7. Small steps beat 4-hour panic sessions.",
      },
      {
        id: "peer-2",
        tag: "A-Level · Year 13",
        text: "If your brain blanks in the exam hall, flip the page, grab the easy 2-mark questions first, and come back. Your memory unlocks once the adrenaline drops.",
      },
      {
        id: "peer-3",
        tag: "Year 8 · KS3",
        text: "Explaining a topic to my dog out loud actually made fractions finally click. You don't need to be perfect, just a tiny bit clearer than yesterday!",
      },
      {
        id: "peer-4",
        tag: "University · CS",
        text: "Sleeping 7 hours before an exam literally added more marks to my score than pulling an all-nighter ever did. Close the tabs and rest when your eyes blur.",
      },
      {
        id: "peer-5",
        tag: "Primary · Year 6",
        text: "Deep breath in, slow breath out! Even teachers have to check their working sometimes — one tricky question never ruins the whole test.",
      },
    ],
    messages: createInitialMessages(false),
    privacy: {
      localOnlyMode: false,
      hideFromLeaderboard: false,
      allowStudyDms: true,
      strictChatFilter: true,
      allowChallengeLinks: true,
    },
    voiceSettings: { ...DEFAULT_VOICE_SETTINGS },
    arcade: createDefaultArcade(),
    rooms: createInitialRooms(),
  };
}

export function createInitialMessages(withJudgeUnreads = false) {
  return {
    "@sam_maths": [
      {
        id: "m-sam-1",
        sender: "friend",
        text: "Just turned Dividing Fractions Green! Keep-Change-Flip finally stuck.",
        time: "10:14",
        unread: false,
        type: "text",
      },
      {
        id: "m-sam-2",
        sender: "you",
        text: "Nice!! I'm grinding Cell Structure & Osmosis before the quiz.",
        time: "10:18",
        unread: false,
        type: "text",
      },
      {
        id: "m-sam-3",
        sender: "friend",
        text: "Race me on Osmosis after you clear the Boss Battle? I'm at 74%!",
        time: "10:22",
        unread: withJudgeUnreads,
        type: "text",
      },
    ],
    "@alex_bio": [
      {
        id: "m-alex-1",
        sender: "friend",
        text: "Heads up: remember mitochondria RELEASE energy, never say 'make' energy!",
        time: "09:40",
        unread: false,
        type: "text",
      },
      {
        id: "m-alex-2",
        sender: "friend",
        text: "Sent my Bio mastery snapshot — bet you can't beat my 84% average today 👀",
        time: "11:05",
        unread: withJudgeUnreads,
        type: "text",
      },
    ],
    "@maya_cs": [
      {
        id: "m-maya-1",
        sender: "friend",
        text: "Hey! Saw your Python deck — mutable default args got me on my lab test too.",
        time: "Yesterday",
        unread: withJudgeUnreads,
        type: "text",
      },
      {
        id: "m-maya-2",
        sender: "friend",
        text: "Accept my request and let's compare Heatmaps!",
        time: "Yesterday",
        unread: false,
        type: "text",
      },
    ],
  };
}

export function validateChatMessage(text) {
  const clean = String(text || "").trim();
  if (!clean) return { ok: false, reason: "Type a message first." };
  if (clean.length > 260) {
    return { ok: false, reason: "Keep study DMs short & focused (under 260 characters)." };
  }
  if (/(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|gg|xyz|co\.uk)\b)/i.test(clean)) {
    return { ok: false, reason: "External links are blocked for student safety." };
  }
  if (/(.)\1{7,}/.test(clean)) {
    return { ok: false, reason: "Spam repetition blocked — keep it readable!" };
  }
  if (/\b(stupid|idiot|hate you|shut up|loser)\b/i.test(clean)) {
    return { ok: false, reason: "Keep study chat supportive and respectful." };
  }
  return { ok: true, clean };
}

export function getSimulatedFriendReply(handle, lastUserMsg = "", deck = null) {
  const lower = String(lastUserMsg || "").toLowerCase();
  const title = deck?.deck_title || "this deck";
  if (lower.includes("race")) {
    return `You're on!! Let's race ${title} — I'm opening Brain-Sync Ghost Race right now!`;
  }
  if (lower.includes("explain") || lower.includes("red")) {
    return `For sure! Check the Simple Analogy in the Quick-Fix Drawer first, then watch the Common Trap — that's what unlocked it for me.`;
  }
  if (lower.includes("reset") || lower.includes("5-min")) {
    return `Yes please — jumping over to Tab 8 for a quick 60s Box Breathing reset, back in 5!`;
  }
  if (lower.includes("challenge") || lower.includes("grid")) {
    return `Challenge accepted! Give me 3 minutes in Blitz Quiz and I'm overtaking your mastery % 🔥`;
  }
  const defaults = [
    `Nice XP streak!! You're flying up the Weekly Leaderboard!`,
    `Love it — let's both turn 2 more Red tiles Green before dinner.`,
    `Wait, did you try AI Saboteur on ${title}? That 15s bomb nearly got me!`,
  ];
  return defaults[Math.floor(Math.random() * defaults.length)];
}

export function createJudgeDemoState(currentState) {
  const now = Date.now();
  const decks = DEMO_DECKS.map((demo, idx) => {
    const hydrated = hydrateDeck(demo.data, {
      starterMastery: demo.starterMastery,
      id: `judge-${demo.key}`,
    });
    if (idx === 1) {
      // Enrich the hero GCSE Biology deck with Red, Danger, Amber, Cooling Green, and Gold Boss-Cleared!
      const preset = [
        { mastery: 92, bossCleared: false, danger: false, daysAgo: 0 },
        { mastery: 100, bossCleared: true, danger: false, daysAgo: 0 },
        { mastery: 58, bossCleared: false, danger: false, daysAgo: 1 },
        { mastery: 86, bossCleared: false, danger: false, daysAgo: 5 },
        { mastery: 20, bossCleared: false, danger: true, daysAgo: 1 },
        { mastery: 24, bossCleared: false, danger: false, daysAgo: 2 },
        { mastery: 30, bossCleared: false, danger: false, daysAgo: 1 },
        { mastery: 62, bossCleared: false, danger: false, daysAgo: 2 },
      ];
      hydrated.concepts = hydrated.concepts.map((c, i) => {
        const p = preset[i % preset.length];
        return {
          ...c,
          mastery: p.mastery,
          bossCleared: p.bossCleared,
          dangerBlindSpot: p.danger,
          lastPracticedAt: now - p.daysAgo * MS_PER_DAY,
          attempts: 3,
          correctCount: p.mastery >= 80 ? 3 : 1,
        };
      });
    }
    return hydrated;
  });

  const ghostRuns = {};
  decks.forEach((d) => {
    ghostRuns[d.id] = {
      label: "Saved PB Ghost",
      accuracy: 80,
      totalSec: 24,
      checkpoints: [4.2, 9.1, 14.3, 19.2, 24.0],
    };
  });

  const bounties = createDefaultBounties();
  bounties[0].progress = 2; // Ready to claim immediately!

  return {
    ...currentState,
    level: "High/GCSE",
    decks,
    activeDeckId: decks[1].id,
    xp: 1180, // 2 Freeze Shields unlocked!
    weeklyXp: 1490,
    streak: 3, // Activates 2x Live Combo Aura!
    bestStreak: 7,
    usedFreezes: 0,
    totalAnswered: 24,
    totalCorrect: 19,
    blindSpotsCrushed: 6,
    mistakeDna: {
      keyword_gap: 3,
      concept_mixup: 2,
      lucky_guess: 2,
      time_pressure: 1,
    },
    calibration: {
      lockedTotal: 9,
      lockedCorrect: 7,
      guessingTotal: 5,
      guessingCorrect: 4,
    },
    roastMode: true,
    relay: {
      partnerHandle: "@sam_maths",
      partnerName: "Sam Patel",
      sharedStreak: 9,
      batonHolder: "you",
      expiresAt: Date.now() + 3 * 60 * 60 * 1000,
      lastPassedNote: "@sam_maths cleared Diffusion & passed the baton to you!",
    },
    ghostRuns,
    friends: createInitialFriends(),
    bounties,
    messages: createInitialMessages(true),
    arcade: {
      tokens: 135,
      crowns: { saboteur: true, boss: false, matchup: false, ghost: false },
      unlockedPrizes: [],
      bestSaboteurRun: 3,
      bossesDefeated: 1,
      bestMatchRank: "A",
      ghostWins: 1,
    },
    rooms: createInitialRooms(),
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.decks) || parsed.decks.length === 0) {
      return createInitialState();
    }
    return { ...createInitialState(), ...parsed };
  } catch {
    return createInitialState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

/* -------------------- MASTERY, DECAY & CONFIDENCE MATH -------------------- */

export function getEffectiveMastery(concept, simDaysOffset = 0, now = Date.now()) {
  const base = Math.max(0, Math.min(100, Number(concept?.mastery) || 0));
  const lastAt = Number(concept?.lastPracticedAt) || now;
  const elapsedDays = Math.max(0, (now + simDaysOffset * MS_PER_DAY - lastAt) / MS_PER_DAY);

  if (base < 40 || elapsedDays < 2.2) {
    return { effective: base, decay: 0, cooling: false };
  }
  let decay = 0;
  if (elapsedDays >= 11) decay = Math.min(58, Math.round(34 + (elapsedDays - 11) * 4));
  else if (elapsedDays >= 6.5) decay = Math.min(36, Math.round(18 + (elapsedDays - 6.5) * 3));
  else decay = Math.round(6 + (elapsedDays - 2.2) * 2.5);

  return {
    effective: Math.max(18, base - decay),
    decay,
    cooling: decay > 0,
  };
}

export function getTier(mastery) {
  if (mastery >= 80) return "green";
  if (mastery >= 40) return "amber";
  return "red";
}

export function getComboMultiplier(streak) {
  if (streak >= 8) return 5;
  if (streak >= 5) return 3;
  if (streak >= 3) return 2;
  return 1;
}

export function getXpLevel(xp) {
  const level = Math.floor((Number(xp) || 0) / 300) + 1;
  const into = (Number(xp) || 0) % 300;
  return { level, into, needed: 300, pct: Math.round((into / 300) * 100) };
}

export function getAvailableFreezes(state) {
  const earned = Math.floor((state.xp || 0) / 500);
  return Math.max(0, earned - (state.usedFreezes || 0));
}

export function computeConfidenceMastery(prevMastery, isCorrect, confidence = "kinda") {
  const prev = Math.max(0, Math.min(100, Number(prevMastery) || 0));
  if (isCorrect) {
    if (confidence === "guessing") {
      // Right + Guessing stays capped in Amber so it MUST be re-tested!
      return {
        nextMastery: Math.min(68, Math.max(52, prev + 16)),
        luckyGuess: true,
        dangerBlindSpot: false,
      };
    }
    const gain = confidence === "locked" ? 36 : 28;
    return {
      nextMastery: Math.min(100, prev + gain),
      luckyGuess: false,
      dangerBlindSpot: false,
    };
  }
  if (confidence === "locked") {
    // Wrong + Locked In flashes Deep Red Danger BlindSpot!
    return {
      nextMastery: Math.max(10, Math.min(26, prev - 28)),
      luckyGuess: false,
      dangerBlindSpot: true,
    };
  }
  return {
    nextMastery: Math.max(10, prev - 14),
    luckyGuess: false,
    dangerBlindSpot: false,
  };
}

export function getDeckStats(deck, simDaysOffset = 0) {
  const concepts = deck?.concepts || [];
  if (concepts.length === 0) {
    return { total: 0, red: 0, amber: 0, green: 0, gold: 0, avg: 0 };
  }
  let red = 0;
  let amber = 0;
  let green = 0;
  let gold = 0;
  let sum = 0;
  concepts.forEach((c) => {
    const { effective } = getEffectiveMastery(c, simDaysOffset);
    sum += effective;
    const t = getTier(effective);
    if (t === "red") red += 1;
    else if (t === "amber") amber += 1;
    else {
      green += 1;
      if (c.bossCleared) gold += 1;
    }
  });
  return {
    total: concepts.length,
    red,
    amber,
    green,
    gold,
    avg: Math.round(sum / concepts.length),
  };
}

/**
 * Knowledge Gravity: reverses `depends_on` into downstream dependent concept IDs
 * so hovering a Red tile immediately highlights every tile that relies on it!
 */
export function getDependentsMap(deck) {
  const concepts = deck?.concepts || [];
  const map = {};
  concepts.forEach((c) => {
    map[c.id] = [];
  });
  concepts.forEach((c, idx) => {
    const deps = Array.isArray(c.depends_on) ? c.depends_on : [];
    deps.forEach((depId) => {
      if (map[depId] && !map[depId].includes(c.id)) {
        map[depId].push(c.id);
      }
    });
    // Ensure even custom decks with empty depends_on have a sensible next-tile link
    if (deps.length === 0 && idx > 0) {
      const prevId = concepts[idx - 1].id;
      if (!map[prevId].includes(c.id)) map[prevId].push(c.id);
    }
  });
  return map;
}

export function buildBlitzQueue(deck, { focusConceptId = null, simDaysOffset = 0 } = {}) {
  const concepts = deck?.concepts || [];
  if (!concepts.length) return { items: [], allMastered: false };

  const sortWeakFirst = (a, b) => {
    if (a.dangerBlindSpot && !b.dangerBlindSpot) return -1;
    if (!a.dangerBlindSpot && b.dangerBlindSpot) return 1;
    return (
      getEffectiveMastery(a, simDaysOffset).effective -
      getEffectiveMastery(b, simDaysOffset).effective
    );
  };

  const weak = concepts
    .filter((c) => getTier(getEffectiveMastery(c, simDaysOffset).effective) !== "green" || c.dangerBlindSpot)
    .sort(sortWeakFirst);
  const allMastered = weak.length === 0;
  let ordered = allMastered ? [...concepts].sort(sortWeakFirst) : weak;

  if (focusConceptId) {
    const target = concepts.find((c) => c.id === focusConceptId);
    if (target) ordered = [target, ...ordered.filter((c) => c.id !== focusConceptId)];
  }

  const items = [];
  ordered.forEach((c) => {
    if (c.questions?.length) {
      items.push({
        conceptId: c.id,
        questionIndex: (c.attempts || 0) % c.questions.length,
      });
    }
  });
  return { items, allMastered };
}

export function buildFriendGrid(friend, deck) {
  const seed = Number(friend?.seed) || 23;
  return (deck?.concepts || []).map((c, idx) => {
    const h = (seed * 29 + (idx + 1) * 17 + c.title.length * 11) % 100;
    const mastery = Math.max(15, Math.min(96, Math.round(30 + h * 0.68)));
    return { conceptId: c.id, title: c.title, mastery };
  });
}

/* --------------------- 1v1 ?challenge=... BASE64 LINK --------------------- */

export function encodeChallenge(deck, simDaysOffset = 0) {
  if (!deck) return "";
  const stats = getDeckStats(deck, simDaysOffset);
  const payload = {
    title: deck.deck_title,
    subject: deck.subject,
    level: deck.level,
    avg: stats.avg,
    tiles: (deck.concepts || []).map((c) => ({
      t: c.title,
      m: getEffectiveMastery(c, simDaysOffset).effective,
    })),
  };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let bin = "";
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeChallenge(encoded) {
  if (!encoded) return null;
  try {
    const padded = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const pad = (4 - (padded.length % 4)) % 4;
    const bin = atob(padded + "=".repeat(pad));
    const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed?.title || !Array.isArray(parsed.tiles)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function buildCramMarkdown(deck, simDaysOffset = 0) {
  if (!deck) return "";
  const reds = (deck.concepts || [])
    .filter((c) => getTier(getEffectiveMastery(c, simDaysOffset).effective) === "red")
    .sort(
      (a, b) =>
        getEffectiveMastery(a, simDaysOffset).effective -
        getEffectiveMastery(b, simDaysOffset).effective
    );

  const lines = [
    `# HeatMapIQ Cram Sheet — ${deck.deck_title}`,
    `**Subject:** ${deck.subject} | **Level:** ${deck.level} | **Red BlindSpots:** ${reds.length}`,
    "",
    "## 60-Second Elevator Pitch",
    ...(deck.elevator_pitch || []).map((b, i) => `${i + 1}. ${b}`),
    "",
    "## Remaining Red BlindSpots",
  ];

  if (reds.length === 0) {
    lines.push("Zero Red BlindSpots left! Every concept is Amber or Green.");
  } else {
    reds.forEach((c, i) => {
      const m = getEffectiveMastery(c, simDaysOffset).effective;
      lines.push(`### ${i + 1}. ${c.title} (${m}%)`);
      lines.push(`- **Summary:** ${c.summary_standard}`);
      lines.push(`- **Exam-Speak:** ${c.summary_exam}`);
      lines.push(`- **Common Trap:** ${c.common_trap}`);
      lines.push("");
    });
  }
  return lines.join("\n");
}

/* ---------------- 1. EXAMINER'S RED PEN (MARK-SCHEME X-RAY) ---------------- */
const VAGUE_FILLER = new Set([
  "basically", "literally", "kind", "sort", "stuff", "things", "thing", "really", "very",
  "just", "actually", "maybe", "probably", "good", "bad", "nice", "big", "small", "lots",
  "some", "many", "often", "usually", "something", "somehow", "pretty", "quite", "like",
  "the", "and", "for", "that", "this", "with", "from", "they", "them", "their", "then",
  "when", "what", "which", "have", "has", "had", "been", "were", "was", "are", "is", "be",
  "can", "will", "would", "could", "should", "into", "about", "because", "makes", "does",
]);

const HIGH_MARK_TERMS = new Set([
  "osmosis", "diffusion", "mitosis", "meiosis", "respiration", "aerobic", "mitochondria",
  "ribosomes", "cellulose", "membrane", "partially", "permeable", "gradient", "concentration",
  "dilute", "concentrated", "active", "transport", "energy", "releases", "eukaryotic",
  "prokaryotic", "nucleus", "plasmids", "magnification", "resolution", "numerator",
  "denominator", "equivalent", "reciprocal", "hcf", "lcm", "ratio", "percentage", "multiplier",
  "mutable", "immutable", "alias", "shallow", "copy", "slicing", "range", "comprehension",
  "return", "none", "local", "global", "legb", "enumerate", "iterable", "diploid", "haploid",
  "potential", "water", "carrier", "proteins", "atp", "interphase", "replicates", "identical",
  "divide", "multiply", "simplify", "exclude", "excludes", "exclusive", "default",
]);

export function analyzeExaminerRedPen(text, concept = null) {
  const raw = String(text || "");
  if (!raw.trim()) {
    return { tokens: [], markHits: 0, fillerHits: 0, missingTriggers: [] };
  }

  // Build dynamic concept-specific trigger words if a concept is supplied (e.g., Boss Battle)
  const conceptTriggers = new Set();
  if (concept) {
    const corpus = `${concept.summary_exam || ""} ${concept.summary_standard || ""} ${concept.saboteur_correction || ""}`
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 5 && !VAGUE_FILLER.has(w));
    corpus.slice(0, 12).forEach((w) => conceptTriggers.add(w));
  }

  const parts = raw.split(/(\s+)/);
  let markHits = 0;
  let fillerHits = 0;
  const seenClean = new Set();

  const tokens = parts.map((part, idx) => {
    if (!part || /^\s+$/.test(part)) return { id: idx, text: part, kind: "space" };
    const clean = part.toLowerCase().replace(/^[^a-z0-9=%×÷]+|[^a-z0-9=%×÷]+$/g, "");
    if (!clean) return { id: idx, text: part, kind: "neutral" };
    seenClean.add(clean);

    const hasFormula = /[0-9=%×÷:]/.test(clean);
    const isMark =
      HIGH_MARK_TERMS.has(clean) ||
      conceptTriggers.has(clean) ||
      hasFormula ||
      (clean.length >= 9 && !VAGUE_FILLER.has(clean));

    if (isMark) {
      markHits += 1;
      return { id: idx, text: part, kind: "mark" };
    }
    if (VAGUE_FILLER.has(clean)) {
      fillerHits += 1;
      return { id: idx, text: part, kind: "filler" };
    }
    return { id: idx, text: part, kind: "neutral" };
  });

  // Identify missing trigger words underlined in coral
  const missingTriggers = [];
  if (concept) {
    conceptTriggers.forEach((w) => {
      if (!seenClean.has(w) && missingTriggers.length < 4) {
        missingTriggers.push(w);
      }
    });
  } else {
    const lower = raw.toLowerCase();
    const generalChecks = [
      { test: "osmosis", need: ["water", "partially permeable", "concentration gradient"] },
      { test: "mitochondria", need: ["releases energy", "aerobic respiration"] },
      { test: "fraction", need: ["common denominator", "reciprocal", "simplify"] },
      { test: "ratio", need: ["sum of parts", "same units", "highest common factor"] },
      { test: "python", need: ["mutable", "return", "stop index excluded"] },
    ];
    generalChecks.forEach((chk) => {
      if (lower.includes(chk.test)) {
        chk.need.forEach((phrase) => {
          if (!lower.includes(phrase) && missingTriggers.length < 4) {
            missingTriggers.push(phrase);
          }
        });
      }
    });
  }

  return { tokens, markHits, fillerHits, missingTriggers };
}

/* ------------- 2. PREREQUISITE BLOCKER (LOCKED-TILE PHYSICS) -------------- */
export function getBlockedPrereqs(concept, deck, simDaysOffset = 0) {
  const deps = Array.isArray(concept?.depends_on) ? concept.depends_on : [];
  if (!deps.length || !deck?.concepts) return [];
  return deps
    .map((id) => deck.concepts.find((c) => c.id === id))
    .filter((c) => c && getTier(getEffectiveMastery(c, simDaysOffset).effective) === "red");
}

/* ----------- 3. 30-SECOND MISCONCEPTION ROAST (LEVEL-CALIBRATED) ---------- */
export function generateLevelRoast({ concept, level = "High/GCSE" }) {
  const title = concept?.title || "that topic";
  const roastsByLevel = {
    Primary: [
      `Whoa — the sneaky ${title} gremlin tripped you up! High-five your brain and bounce right back!`,
      `Plot twist! ${title} tried a magic trick on you — read the clue and zap it next turn!`,
      `Oopsie! Even math/science superheroes miss ${title} once before turning it bright Green!`,
    ],
    "Middle/KS3": [
      `${title} just pulled a classic textbook bamboozle — good thing you caught it now and not on test day!`,
      `Close, but ${title} hit you with the trap card! Check the rule and settle the score next round.`,
      `Your brain tried to speedrun ${title} without the map — quick pit-stop, then back to Green!`,
    ],
    "High/GCSE": [
      `The examiner literally high-fived their red pen on ${title} — don't hand them free marks like that!`,
      `You walked straight into the #1 GCSE trap on ${title}. Respect the boldness, now fix the rule!`,
      `${title} just taxed your grade by 2 marks — take them right back on the next question.`,
    ],
    "A-Level/AP/IB": [
      `Confident guess, bold execution, zero mark-scheme credit on ${title}. Time for precision!`,
      `${title} just reminded us why "sounds right" and "mark-scheme exact" are two different planets.`,
      `Examiner's Report 2026: "Candidates once again fell for ${title}." Not you after today!`,
    ],
    "University/Adult": [
      `That ${title} answer passed the vibe check and failed the unit test. Patch the mental model!`,
      `Bold hypothesis on ${title} — sadly peer review rejected it in 0.4 seconds.`,
      `Your intuition just shipped a bug straight to production on ${title}. Read the diff and redeploy!`,
    ],
  };
  const pool = roastsByLevel[level] || roastsByLevel["High/GCSE"];
  return pool[Math.floor(Math.random() * pool.length)];
}

/* ---------------- 4. EXAM-DAY WEATHER FORECAST WIDGET --------------------- */
export function buildWeatherForecast(deck, currentOffset = 0) {
  const concepts = deck?.concepts || [];
  if (!concepts.length) return [];

  const horizons = [
    { label: "Tomorrow (+1d)", offset: Math.max(1, currentOffset + 1) },
    { label: "+3 Days Out", offset: Math.max(3, currentOffset + 3) },
    { label: "Exam Day (+14d)", offset: 14 },
  ];

  return horizons.map((h) => {
    const evaluated = concepts.map((c) => {
      const m = getEffectiveMastery(c, h.offset).effective;
      return { title: c.title, id: c.id, mastery: m, tier: getTier(m) };
    });
    const reds = evaluated.filter((e) => e.tier === "red").sort((a, b) => a.mastery - b.mastery);
    const ambers = evaluated.filter((e) => e.tier === "amber").sort((a, b) => a.mastery - b.mastery);

    if (reds.length >= 2) {
      return {
        label: h.label,
        weather: "storm",
        headline: `Coral Storm Risk (${reds.length} Red)`,
        detail: `High chance of Coral Storm on ${reds[0].title} & ${reds[1].title}.`,
        topRiskId: reds[0].id,
      };
    }
    if (reds.length === 1 || ambers.length >= 2) {
      const focus = reds[0] || ambers[0];
      return {
        label: h.label,
        weather: "amber",
        headline: `Scattered Amber (${ambers.length} Shaky)`,
        detail: `Scattered Amber clouds around ${focus.title}${ambers[1] ? ` & ${ambers[1].title}` : ""}.`,
        topRiskId: focus.id,
      };
    }
    return {
      label: h.label,
      weather: "clear",
      headline: "Clear Emerald Skies",
      detail: "All topics holding strong above 80% mastery!",
      topRiskId: null,
    };
  });
}

/* ----------- 6. CONFIDENCE CALIBRATION SCORE (METACOGNITION) -------------- */
export function getCalibrationRating(calibration) {
  const cal = calibration || {};
  const lTot = cal.lockedTotal || 0;
  const lCor = cal.lockedCorrect || 0;
  const gTot = cal.guessingTotal || 0;
  const gCor = cal.guessingCorrect || 0;
  const total = lTot + gTot;

  if (total < 2) {
    return {
      score: 72,
      rating: "Building Radar",
      badgeClass: "bg-slate-800 text-slate-300 border-slate-700",
      summary: "Use Guessing & Locked In during Blitz Quiz to calibrate your self-awareness score.",
      lockedAcc: lTot ? Math.round((lCor / lTot) * 100) : 0,
      guessingAcc: gTot ? Math.round((gCor / gTot) * 100) : 0,
    };
  }

  const lockedAcc = lTot ? Math.round((lCor / lTot) * 100) : 85;
  const guessingAcc = gTot ? Math.round((gCor / gTot) * 100) : 40;

  // Ideal calibration: Locked In should be ~90%+ accurate; Guessing ~30-55% accurate
  const overconfPenalty = Math.max(0, 88 - lockedAcc);
  const underconfPenalty = Math.max(0, guessingAcc - 65) * 0.6;
  const score = Math.max(20, Math.min(99, Math.round(96 - overconfPenalty - underconfPenalty)));

  if (lTot >= 2 && lockedAcc < 65) {
    return {
      score,
      rating: "Overconfident",
      badgeClass: "bg-rose-500/20 text-rose-300 border-rose-500/40",
      summary: `Locked-In answers are only ${lockedAcc}% accurate. Slow down and check the Common Trap before locking in.`,
      lockedAcc,
      guessingAcc,
    };
  }
  if (gTot >= 2 && guessingAcc >= 75) {
    return {
      score,
      rating: "Modest Genius",
      badgeClass: "bg-cyan-500/20 text-cyan-200 border-cyan-400/40",
      summary: `You get ${guessingAcc}% of your "Guesses" right! Trust your instincts more — you know more than you think.`,
      lockedAcc,
      guessingAcc,
    };
  }
  return {
    score,
    rating: "Sharp Radar",
    badgeClass: "bg-emerald-500/20 text-emerald-300 border-emerald-400/40",
    summary: `Locked-In accuracy is ${lockedAcc}% — you accurately sense when you truly know a topic vs. when you need practice.`,
    lockedAcc,
    guessingAcc,
  };
}

/* ----------- 7. ZERO-JARGON TRANSLATOR FOR PARENTS & CARERS --------------- */
export function buildParentBriefing(deck, simDaysOffset = 0) {
  const concepts = deck?.concepts || [];
  const ranked = [...concepts]
    .map((c) => ({ c, eff: getEffectiveMastery(c, simDaysOffset).effective }))
    .sort((a, b) => a.eff - b.eff);

  const weakestThree = ranked.slice(0, 3);
  const strongest = ranked[ranked.length - 1];

  return {
    headline: `Parent & Carer Home Briefing: ${deck?.deck_title || "Study Deck"}`,
    shining: strongest
      ? `They're strongest on "${strongest.c.title}" (${strongest.eff}%) — praise this first to build confidence!`
      : "Encourage short 10-minute bursts rather than long cramming sessions.",
    askTonight: weakestThree.map(({ c, eff }) => ({
      topic: c.title,
      mastery: eff,
      questionToAsk: `In your own everyday words, how would you explain "${c.title}" to someone who's never heard of it?`,
      greatAnswerSoundsLike: c.summary_simple || c.summary_standard,
      watchOutFor: c.common_trap,
    })),
  };
}
