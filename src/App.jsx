import React, { useEffect, useMemo, useState } from "react";
import {
  PlusCircle,
  Grid2X2,
  Zap,
  BarChart3,
  FileDown,
  Gamepad2,
  Users,
  Flame,
  Snowflake,
  Volume2,
  VolumeX,
  Headphones,
  Sparkles,
  CheckCircle2,
  X,
  Wind,
  Shield,
  Mic,
  Crown,
} from "lucide-react";
import { ACADEMIC_LEVELS, VIBE_THEMES } from "./data/levels";
import { getSavedApiKey, saveApiKey } from "./services/gemini";
import {
  computeConfidenceMastery,
  createDefaultArcade,
  createInitialState,
  createJudgeDemoState,
  decodeChallenge,
  DEFAULT_VOICE_SETTINGS,
  getAvailableFreezes,
  getComboMultiplier,
  getDeckStats,
  getEffectiveMastery,
  getSimulatedFriendReply,
  getTier,
  getXpLevel,
  hydrateDeck,
  loadState,
  saveState,
  STORAGE_KEY,
} from "./utils/state";
import { playSfx, setAmbientFocus, stopAmbientFocus } from "./utils/sound";
import ImportTab from "./components/ImportTab";
import HeatmapTab from "./components/HeatmapTab";
import BlitzTab from "./components/BlitzTab";
import InsightsTab from "./components/InsightsTab";
import CramSheetTab from "./components/CramSheetTab";
import ArcadeTab from "./components/ArcadeTab";
import FriendsTab from "./components/FriendsTab";
import CalmAdviceTab from "./components/CalmAdviceTab";
import ScratchpadDrawer from "./components/ScratchpadDrawer";
import ChallengeModal from "./components/ChallengeModal";
import PrivacyModal from "./components/PrivacyModal";
import VoiceSettingsModal from "./components/VoiceSettingsModal";

const TABS = [
  { id: "import", label: "+ New Deck", icon: PlusCircle },
  { id: "grid", label: "Heatmap Grid", icon: Grid2X2 },
  { id: "blitz", label: "Blitz Quiz", icon: Zap },
  { id: "insights", label: "Insights", icon: BarChart3 },
  { id: "cram", label: "Cram Sheet", icon: FileDown },
  { id: "arcade", label: "Arcade & Games", icon: Gamepad2 },
  { id: "friends", label: "Friends & XP", icon: Users },
  { id: "calm", label: "Calm & Advice", icon: Wind },
];

export default function App() {
  const [state, setState] = useState(loadState);
  const [activeTab, setActiveTab] = useState("grid");
  const [simDaysOffset, setSimDaysOffset] = useState(0);
  const [focusConceptId, setFocusConceptId] = useState(null);
  const [recentlyLeveledId, setRecentlyLeveledId] = useState(null);
  const [toast, setToast] = useState(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [incomingChallenge, setIncomingChallenge] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const raw = params.get("challenge") || params.get("deck");
      return raw ? decodeChallenge(raw) : null;
    } catch {
      return null;
    }
  });

  // Persist entire app state in single localStorage key: heatmap_iq_state
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Sync Vibe Theme + Gentle Calm Mode visual shift on <html>
  useEffect(() => {
    document.documentElement.dataset.theme = state.vibeTheme || "cyber";
    document.documentElement.dataset.calmMode = activeTab === "calm" ? "true" : "false";
  }, [state.vibeTheme, activeTab]);

  // Sync Ambient Focus Audio
  useEffect(() => {
    setAmbientFocus(Boolean(state.ambientFocus));
    return () => stopAmbientFocus();
  }, [state.ambientFocus]);

  // Auto-dismiss toasts
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // Keyboard shortcuts: ArrowLeft / ArrowRight switch tabs cleanly
  useEffect(() => {
    function onKey(e) {
      if (
        e.target.tagName === "INPUT" ||
        e.target.tagName === "TEXTAREA" ||
        e.target.tagName === "SELECT"
      ) {
        return;
      }
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const idx = TABS.findIndex((t) => t.id === activeTab);
        const next =
          e.key === "ArrowRight"
            ? (idx + 1) % TABS.length
            : (idx - 1 + TABS.length) % TABS.length;
        setActiveTab(TABS[next].id);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeTab]);

  const activeDeck = useMemo(
    () => state.decks.find((d) => d.id === state.activeDeckId) || state.decks[0] || null,
    [state.decks, state.activeDeckId]
  );

  const activeStats = useMemo(
    () => getDeckStats(activeDeck, simDaysOffset),
    [activeDeck, simDaysOffset]
  );
  const xpInfo = getXpLevel(state.xp);
  const freezes = getAvailableFreezes(state);
  const combo = getComboMultiplier(state.streak);
  const auraClass =
    state.streak >= 8
      ? "combo-aura-5x"
      : state.streak >= 5
      ? "combo-aura-3x"
      : state.streak >= 3
      ? "combo-aura-2x"
      : "";

  const privacy = {
    localOnlyMode: false,
    hideFromLeaderboard: false,
    allowStudyDms: true,
    strictChatFilter: true,
    allowChallengeLinks: true,
    ...(state.privacy || {}),
  };

  const pendingReqCount = (state.friends || []).filter((f) => f.status !== "accepted").length;
  const unreadDmCount = privacy.allowStudyDms
    ? Object.values(state.messages || {}).reduce(
        (sum, thread) =>
          sum +
          (Array.isArray(thread) ? thread.filter((m) => m.sender === "friend" && m.unread).length : 0),
        0
      )
    : 0;
  const friendsBadgeCount = pendingReqCount + unreadDmCount;

  const voiceSettings = {
    ...DEFAULT_VOICE_SETTINGS,
    ...(state.voiceSettings || {}),
  };

  function handleUpdateVoiceSettings(patch) {
    setState((p) => ({
      ...p,
      voiceSettings: { ...voiceSettings, ...patch },
    }));
  }

  function handleUpdatePrivacy(patch) {
    setState((p) => ({
      ...p,
      privacy: { ...privacy, ...patch },
    }));
  }

  function handleExportData() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "heatmapiq-my-data.json";
    a.click();
    URL.revokeObjectURL(url);
    setToast({ type: "emerald", text: "Exported your local study data as JSON." });
  }

  function handleEraseAllData() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    saveApiKey("");
    setState(createInitialState());
    setSimDaysOffset(0);
    setActiveTab("grid");
    setToast({ type: "amber", text: "All local study data & saved API key erased." });
  }

  function handleDeckCreated(deckData, { starterMastery = null } = {}) {
    const existing = state.decks.find((d) => d.deck_title === deckData.deck_title);
    const nextDeck = hydrateDeck(deckData, {
      starterMastery,
      id: existing?.id || null,
    });
    setState((prev) => ({
      ...prev,
      level: deckData.level || prev.level,
      decks: existing
        ? prev.decks.map((d) => (d.id === existing.id ? nextDeck : d))
        : [nextDeck, ...prev.decks],
      activeDeckId: nextDeck.id,
    }));
    setSimDaysOffset(0);
    setFocusConceptId(null);
    setActiveTab("grid");
  }

  function handleAnswerSubmitted({ deckId, conceptId, isCorrect, confidence, timedOut }) {
    const deck = state.decks.find((d) => d.id === deckId);
    const concept = deck?.concepts.find((c) => c.id === conceptId);
    if (!concept) return null;

    const prevMastery = getEffectiveMastery(concept, simDaysOffset).effective;
    const prevTier = getTier(prevMastery);
    const { nextMastery, luckyGuess, dangerBlindSpot } = computeConfidenceMastery(
      prevMastery,
      isCorrect,
      confidence
    );
    const nextTier = getTier(nextMastery);
    const flippedGreen = prevTier !== "green" && nextTier === "green";
    const crushedRed = prevTier === "red" && nextTier !== "red";

    const freezeSaved = !isCorrect && state.streak >= 2 && freezes > 0;
    const nextStreak = isCorrect ? state.streak + 1 : freezeSaved ? state.streak : 0;
    const mult = getComboMultiplier(nextStreak);
    const xpEarned = isCorrect ? Math.round(30 * mult) : 5;

    if (freezeSaved) {
      setToast({
        type: "amber",
        text: `❄️ Freeze Shield saved your ${nextStreak}-streak!`,
      });
    }

    setState((prev) => {
      const nextDna = { ...(prev.mistakeDna || {}) };
      if (luckyGuess) nextDna.lucky_guess = (nextDna.lucky_guess || 0) + 1;
      else if (!isCorrect) {
        if (timedOut) nextDna.time_pressure = (nextDna.time_pressure || 0) + 1;
        else if (confidence === "locked") nextDna.concept_mixup = (nextDna.concept_mixup || 0) + 1;
        else nextDna.keyword_gap = (nextDna.keyword_gap || 0) + 1;
      }

      const nextBounties = (prev.bounties || []).map((b) =>
        b.metric === "flipGreen" && (flippedGreen || crushedRed)
          ? { ...b, progress: Math.min(b.target, b.progress + 1) }
          : b
      );

      const nextCalibration = {
        lockedTotal: (prev.calibration?.lockedTotal || 0) + (confidence === "locked" ? 1 : 0),
        lockedCorrect:
          (prev.calibration?.lockedCorrect || 0) + (confidence === "locked" && isCorrect ? 1 : 0),
        guessingTotal:
          (prev.calibration?.guessingTotal || 0) + (confidence === "guessing" ? 1 : 0),
        guessingCorrect:
          (prev.calibration?.guessingCorrect || 0) +
          (confidence === "guessing" && isCorrect ? 1 : 0),
      };

      return {
        ...prev,
        xp: prev.xp + xpEarned,
        weeklyXp: (prev.weeklyXp || 0) + xpEarned,
        streak: nextStreak,
        bestStreak: Math.max(prev.bestStreak || 0, nextStreak),
        usedFreezes: (prev.usedFreezes || 0) + (freezeSaved ? 1 : 0),
        totalAnswered: (prev.totalAnswered || 0) + 1,
        totalCorrect: (prev.totalCorrect || 0) + (isCorrect ? 1 : 0),
        blindSpotsCrushed: (prev.blindSpotsCrushed || 0) + (crushedRed ? 1 : 0),
        mistakeDna: nextDna,
        calibration: nextCalibration,
        bounties: nextBounties,
        decks: prev.decks.map((d) =>
          d.id !== deckId
            ? d
            : {
                ...d,
                concepts: d.concepts.map((c) =>
                  c.id !== conceptId
                    ? c
                    : {
                        ...c,
                        mastery: nextMastery,
                        dangerBlindSpot,
                        lastPracticedAt: Date.now(),
                        attempts: (c.attempts || 0) + 1,
                        correctCount: (c.correctCount || 0) + (isCorrect ? 1 : 0),
                      }
                ),
              }
        ),
      };
    });

    if (flippedGreen || crushedRed) {
      setRecentlyLeveledId(conceptId);
      setTimeout(() => setRecentlyLeveledId(null), 2000);
    }

    return {
      prevMastery,
      nextMastery,
      prevTier,
      nextTier,
      nextStreak,
      xpEarned,
      luckyGuess,
      dangerBlindSpot,
      flippedGreen,
    };
  }

  function handleArcadeReward({
    xp = 0,
    tokens = 0,
    crown = null,
    deckId = null,
    conceptId = null,
    masteryBoost = 0,
    bossCleared = false,
    bountyMetric = null,
    label = "",
  }) {
    setState((prev) => {
      const curArcade = { ...createDefaultArcade(), ...(prev.arcade || {}) };
      const nextCrowns = { ...(curArcade.crowns || {}) };
      if (crown) nextCrowns[crown] = true;
      return {
        ...prev,
        xp: Math.max(0, prev.xp + xp),
        weeklyXp: Math.max(0, (prev.weeklyXp || 0) + xp),
        arcade: {
          ...curArcade,
          tokens: Math.max(0, (curArcade.tokens || 0) + tokens),
          crowns: nextCrowns,
        },
        bounties: (prev.bounties || []).map((b) =>
          bountyMetric && b.metric === bountyMetric
            ? { ...b, progress: Math.min(b.target, b.progress + 1) }
            : b
        ),
        decks:
          deckId && conceptId
            ? prev.decks.map((d) =>
                d.id !== deckId
                  ? d
                  : {
                      ...d,
                      concepts: d.concepts.map((c) =>
                        c.id !== conceptId
                          ? c
                          : {
                              ...c,
                              mastery: bossCleared
                                ? 100
                                : Math.min(100, (c.mastery || 0) + masteryBoost),
                              bossCleared: bossCleared ? true : c.bossCleared,
                              dangerBlindSpot: false,
                              lastPracticedAt: Date.now(),
                            }
                      ),
                    }
              )
            : prev.decks,
      };
    });
    if (label) setToast({ type: xp >= 0 ? "emerald" : "amber", text: label });
  }

  function handleBuyPrize(prize) {
    setState((prev) => {
      const curArcade = { ...createDefaultArcade(), ...(prev.arcade || {}) };
      if ((curArcade.tokens || 0) < prize.cost) return prev;
      const nextTokens = curArcade.tokens - prize.cost;
      if (prize.kind === "freeze") {
        return {
          ...prev,
          usedFreezes: (prev.usedFreezes || 0) - 1, // grants +1 available Freeze Shield!
          arcade: { ...curArcade, tokens: nextTokens },
        };
      }
      return {
        ...prev,
        arcade: {
          ...curArcade,
          tokens: nextTokens,
          unlockedPrizes: [...new Set([...(curArcade.unlockedPrizes || []), prize.id])],
        },
      };
    });
    setToast({ type: "emerald", text: `Unlocked "${prize.name}" from the Arcade Prize Vault!` });
  }

  function handleCaptureScratchpad(questionText) {
    const shortTitle =
      questionText.length > 34 ? `${questionText.slice(0, 32).trim()}…` : questionText;
    const newConcept = {
      id: `confused-${Date.now()}`,
      title: shortTitle,
      summary_simple: `Question captured mid-study: "${questionText}".`,
      summary_standard: `You flagged this question as confusing: "${questionText}". Review your notes and quiz it until it turns Green.`,
      summary_exam: `Focus on precise terminology to resolve: "${questionText}".`,
      common_trap: "Leaving a confusing question unreviewed before exam day.",
      depends_on: [],
      saboteur_sentences: [
        `You captured this topic: ${shortTitle}.`,
        "Ignoring confusing questions guarantees full marks in exams.",
        "Turning Red BlindSpots into Green tiles boosts retention.",
      ],
      saboteur_fake_index: 1,
      saboteur_correction: "Actively testing confusing topics is what turns BlindSpots into Green mastery.",
      questions: [
        {
          prompt: `For your captured BlindSpot ("${questionText}"), what is the smartest next step?`,
          options: [
            "Break down the rule with an example and re-test",
            "Skip it completely",
            "Memorize without understanding",
            "Guess blindly",
          ],
          correct_index: 0,
          explanation: "Working through a clear example resolves confusion permanently.",
        },
      ],
      mastery: 15,
      bossCleared: false,
      dangerBlindSpot: true,
      lastPracticedAt: Date.now(),
      attempts: 0,
      correctCount: 0,
    };

    playSfx("tick", state.sfxEnabled);
    setState((prev) => ({
      ...prev,
      scratchpad: [{ id: `sp-${Date.now()}`, text: questionText }, ...(prev.scratchpad || [])],
      decks: prev.decks.map((d) =>
        d.id !== prev.activeDeckId ? d : { ...d, concepts: [newConcept, ...d.concepts] }
      ),
    }));
    setToast({ type: "amber", text: "Dropped straight into your Red BlindSpot queue!" });
  }

  function handleToggleRoastMode() {
    setState((p) => ({ ...p, roastMode: !p.roastMode }));
  }

  function handlePassRelayBaton({ conceptTitle = "", simulatePartnerReturn = false } = {}) {
    if (simulatePartnerReturn) {
      setState((p) => ({
        ...p,
        relay: {
          ...(p.relay || {}),
          partnerHandle: p.relay?.partnerHandle || "@sam_maths",
          sharedStreak: (p.relay?.sharedStreak || 6) + 1,
          batonHolder: "you",
          expiresAt: Date.now() + 8 * 60 * 60 * 1000,
          lastPassedNote: `${p.relay?.partnerHandle || "@sam_maths"} cleared a Red tile & passed the baton back to you!`,
        },
      }));
      setToast({ type: "amber", text: "Baton is back in your court — keep the Relay Flame burning!" });
      return;
    }

    setState((p) => ({
      ...p,
      xp: p.xp + 60,
      weeklyXp: (p.weeklyXp || 0) + 60,
      relay: {
        ...(p.relay || {}),
        partnerHandle: p.relay?.partnerHandle || "@sam_maths",
        sharedStreak: (p.relay?.sharedStreak || 6) + 1,
        batonHolder: "partner",
        expiresAt: Date.now() + 24 * 60 * 60 * 1000,
        lastPassedNote: `You cleared "${conceptTitle}" and passed the baton to ${p.relay?.partnerHandle || "@sam_maths"}!`,
      },
    }));
    setToast({ type: "emerald", text: "Relay Baton Passed! Shared Flame extended (+60 XP)!" });
  }

  function handleSendDm(handle, payload) {
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setState((p) => {
      const prevMap = p.messages || {};
      const curThread = prevMap[handle] || [];
      return {
        ...p,
        messages: {
          ...prevMap,
          [handle]: [
            ...curThread,
            {
              id: `dm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              sender: "you",
              time,
              unread: false,
              ...payload,
            },
          ],
        },
      };
    });
  }

  function handleMarkDmRead(handle) {
    setState((p) => {
      const prevMap = p.messages || {};
      const curThread = prevMap[handle];
      if (!curThread) return p;
      return {
        ...p,
        messages: {
          ...prevMap,
          [handle]: curThread.map((m) => (m.unread ? { ...m, unread: false } : m)),
        },
      };
    });
  }

  function handleSimulateDmReply(handle) {
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setState((p) => {
      const prevMap = p.messages || {};
      const curThread = prevMap[handle] || [];
      const lastMine = [...curThread].reverse().find((m) => m.sender === "you");
      const replyText = getSimulatedFriendReply(handle, lastMine?.text || "", activeDeck);
      return {
        ...p,
        messages: {
          ...prevMap,
          [handle]: [
            ...curThread,
            {
              id: `dm-rep-${Date.now()}`,
              sender: "friend",
              type: "text",
              text: replyText,
              time,
              unread: false,
            },
          ],
        },
      };
    });
  }

  function handleCreateRoom(roomObj) {
    setState((p) => ({
      ...p,
      rooms: [roomObj, ...(p.rooms || [])],
    }));
    setToast({ type: "emerald", text: `Created Study Room "${roomObj.name}" (${roomObj.code})!` });
  }

  function handleCompleteRoomTask(roomId, taskId) {
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setState((p) => {
      let earnedXp = 0;
      const nextRooms = (p.rooms || []).map((room) => {
        if (room.id !== roomId) return room;
        let taskTitle = "";
        const nextTasks = room.tasks.map((t) => {
          if (t.id !== taskId) return t;
          taskTitle = t.title;
          earnedXp = t.xp;
          const nextDoneBy = [...new Set([...(t.doneBy || []), "@you_iq"])];
          return {
            ...t,
            doneBy: nextDoneBy,
            completed: nextDoneBy.length >= t.target,
          };
        });
        return {
          ...room,
          teamA: { ...room.teamA, score: (room.teamA?.score || 0) + earnedXp },
          tasks: nextTasks,
          chat: [
            ...(room.chat || []),
            {
              id: `sys-${Date.now()}`,
              sender: "System",
              text: `@you_iq scored +${earnedXp} XP on "${taskTitle}"!`,
              time,
            },
          ],
        };
      });
      const curArcade = { ...createDefaultArcade(), ...(p.arcade || {}) };
      return {
        ...p,
        xp: p.xp + earnedXp,
        weeklyXp: (p.weeklyXp || 0) + earnedXp,
        arcade: { ...curArcade, tokens: (curArcade.tokens || 0) + 20 },
        rooms: nextRooms,
      };
    });
  }

  function handleSendRoomChat(roomId, text) {
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setState((p) => ({
      ...p,
      rooms: (p.rooms || []).map((room) =>
        room.id !== roomId
          ? room
          : {
              ...room,
              chat: [
                ...(room.chat || []),
                { id: `rc-${Date.now()}`, sender: "@you_iq", text, time },
              ],
            }
      ),
    }));
  }

  function handleSimulateTeammateMove(roomId) {
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setState((p) => ({
      ...p,
      rooms: (p.rooms || []).map((room) => {
        if (room.id !== roomId) return room;
        const teammate = room.teamA.members.find((m) => m !== "@you_iq") || "@sam_maths";
        const openTask = room.tasks.find((t) => !t.completed);
        const bonus = openTask ? openTask.xp : 90;
        const nextTasks = room.tasks.map((t) => {
          if (!openTask || t.id !== openTask.id) return t;
          const nextDone = [...new Set([...(t.doneBy || []), teammate])];
          return { ...t, doneBy: nextDone, completed: nextDone.length >= t.target };
        });
        const rivalBoost = room.teamB ? 70 : 0;
        return {
          ...room,
          teamA: { ...room.teamA, score: (room.teamA?.score || 0) + bonus },
          teamB: room.teamB
            ? { ...room.teamB, score: (room.teamB.score || 0) + rivalBoost }
            : null,
          tasks: nextTasks,
          chat: [
            ...(room.chat || []),
            {
              id: `sim-sys-${Date.now()}`,
              sender: "System",
              text: `${teammate} completed a task (+${bonus} Team XP)!`,
              time,
            },
            {
              id: `sim-msg-${Date.now() + 1}`,
              sender: teammate,
              text: "Just banked more points for our squad — your turn on the next task! 🔥",
              time,
            },
          ],
        };
      }),
    }));
  }

  function handleJudgeDemoMode() {
    setState((prev) => createJudgeDemoState(prev));
    setSimDaysOffset(0);
    setActiveTab("grid");
    playSfx("streak5x", state.sfxEnabled);
    setToast({
      type: "emerald",
      text: "Judge Demo Mode loaded: Red/Amber/Green/Gold tiles, pending friend requests, Ghost PB & 2x Combo Aura!",
    });
  }

  function handleCloseChallenge() {
    setIncomingChallenge(null);
    try {
      const u = new URL(window.location.href);
      u.searchParams.delete("challenge");
      u.searchParams.delete("deck");
      window.history.replaceState({}, "", u.toString());
    } catch {
      // ignore
    }
  }

  return (
    <div className={`min-h-screen flex flex-col transition-shadow duration-500 ${auraClass}`}>
      {/* Always-Visible Global Header & Utilities */}
      <header className="no-print sticky top-0 z-40 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 py-3 space-y-3">
          {/* Top Utility Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Brand + Active Deck Badge */}
            <div className="flex items-center gap-3">
              <div className="grid h-9 w-9 grid-cols-2 gap-1 rounded-xl bg-slate-900 p-1.5 ring-1 ring-cyan-400/40">
                <span className="rounded-sm bg-rose-500" />
                <span className="rounded-sm bg-amber-400" />
                <span className="rounded-sm bg-emerald-400" />
                <span className="rounded-sm bg-cyan-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-lg font-bold tracking-tight text-white">
                    HeatMapIQ
                  </span>
                  {(state.arcade?.unlockedPrizes || []).includes("flair_champion") && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-400 px-2 py-0.5 font-mono text-[10px] font-extrabold text-slate-950">
                      <Crown className="h-3 w-3" /> Champion
                    </span>
                  )}
                  {activeDeck && (
                    <span className="hidden sm:inline-flex items-center rounded-md border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-200">
                      {activeDeck.deck_title}
                    </span>
                  )}
                </div>
                <div className="font-mono text-[10px] text-slate-400">
                  Turn any notes into a live mastery heatmap
                </div>
              </div>
            </div>

            {/* Global Utilities Cluster */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Year / Level Selector */}
              <select
                aria-label="Global Year or Academic Level"
                value={state.level}
                onChange={(e) => setState((p) => ({ ...p, level: e.target.value }))}
                className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-cyan-200 focus:border-cyan-400 focus:outline-none"
              >
                {ACADEMIC_LEVELS.map((lv) => (
                  <option key={lv.id} value={lv.id}>
                    {lv.shortLabel}
                  </option>
                ))}
              </select>

              {/* XP Level Bar */}
              <div className="hidden md:flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-1.5">
                <span className="font-mono text-[11px] font-extrabold text-cyan-300">
                  LVL {xpInfo.level}
                </span>
                <div className="h-2 w-16 overflow-hidden rounded-full bg-slate-800">
                  <div
                    style={{ width: `${xpInfo.pct}%` }}
                    className="h-full bg-gradient-to-r from-cyan-400 to-indigo-400 transition-all duration-500"
                  />
                </div>
                <span className="font-mono text-[10px] font-bold text-slate-400">
                  {state.xp} XP
                </span>
              </div>

              {/* Streak + Freeze Shields + Combo Badge */}
              <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/90 px-2.5 py-1.5 font-mono text-xs font-extrabold">
                <Flame className="h-3.5 w-3.5 text-amber-400" />
                <span className="text-white">{state.streak}</span>
                {combo > 1 && (
                  <span className="rounded bg-amber-400/20 px-1 text-[10px] text-amber-300">
                    {combo}x
                  </span>
                )}
                <span className="ml-1 inline-flex items-center gap-0.5 text-[11px] text-cyan-300" title="1 Freeze Shield earned per 500 XP">
                  <Snowflake className="h-3 w-3" />
                  {freezes}
                </span>
              </div>

              {/* SFX & Focus Audio Toggles */}
              <button
                type="button"
                title="Toggle Retro Micro-SFX"
                onClick={() => setState((p) => ({ ...p, sfxEnabled: !p.sfxEnabled }))}
                className={`rounded-xl border p-2 transition ${
                  state.sfxEnabled
                    ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                    : "border-slate-700 bg-slate-900 text-slate-500"
                }`}
              >
                {state.sfxEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                title="Toggle Ambient Focus Tone"
                onClick={() => setState((p) => ({ ...p, ambientFocus: !p.ambientFocus }))}
                className={`rounded-xl border p-2 transition ${
                  state.ambientFocus
                    ? "border-cyan-400/60 bg-cyan-500/20 text-cyan-200"
                    : "border-slate-700 bg-slate-900 text-slate-500"
                }`}
              >
                <Headphones className="h-3.5 w-3.5" />
              </button>

              {/* 4 Vibe Themes Switcher */}
              <div className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 p-1">
                {VIBE_THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    title={t.label}
                    onClick={() => setState((p) => ({ ...p, vibeTheme: t.id }))}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                      state.vibeTheme === t.id
                        ? "bg-white text-slate-950"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${t.swatch}`} />
                    <span className="hidden xl:inline">{t.short}</span>
                  </button>
                ))}
              </div>

              {/* Voice Settings Button */}
              <button
                type="button"
                onClick={() => setVoiceOpen(true)}
                title="Voice Settings (Narrator, Rate & Pitch)"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-[11px] font-bold text-slate-300 transition hover:border-cyan-400/50 hover:text-white"
              >
                <Mic className="h-3.5 w-3.5 text-cyan-400" />
                <span className="hidden sm:inline">Voice</span>
              </button>

              {/* Privacy Settings Button */}
              <button
                type="button"
                onClick={() => setPrivacyOpen(true)}
                title="Privacy & Safety Settings"
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 font-mono text-[11px] font-bold transition ${
                  privacy.localOnlyMode || privacy.hideFromLeaderboard
                    ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-200"
                    : "border-slate-700 bg-slate-900 text-slate-300 hover:border-cyan-400/50 hover:text-white"
                }`}
              >
                <Shield className="h-3.5 w-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Privacy</span>
              </button>

              {/* Discreet Judge Demo Mode Button */}
              <button
                type="button"
                onClick={handleJudgeDemoMode}
                title="Instantly seeds Red/Amber/Green/Gold tiles, pending friend requests & a saved Ghost run"
                className="inline-flex items-center gap-1 rounded-xl border border-dashed border-amber-400/50 bg-amber-500/10 px-2.5 py-1.5 font-mono text-[11px] font-bold text-amber-300 transition hover:bg-amber-500/20"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Judge Demo
              </button>
            </div>
          </div>

          {/* 7-Tab Persistent Navigation Bar */}
          <nav className="flex items-center gap-1.5 overflow-x-auto pb-0.5" aria-label="Primary Tabs">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              let badge = null;
              if (tab.id === "blitz" && activeStats.red + activeStats.amber > 0) {
                badge = activeStats.red + activeStats.amber;
              } else if (tab.id === "cram" && activeStats.red > 0) {
                badge = activeStats.red;
              } else if (tab.id === "arcade") {
                badge = 4;
              } else if (tab.id === "friends" && friendsBadgeCount > 0) {
                badge = friendsBadgeCount;
              }

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    isActive
                      ? tab.id === "calm"
                        ? "bg-gradient-to-r from-emerald-300 to-indigo-300 text-slate-950 shadow-md"
                        : "bg-gradient-to-r from-cyan-400 to-indigo-500 text-slate-950 shadow-md shadow-cyan-500/20"
                      : "text-slate-400 hover:bg-slate-800/80 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                  {badge !== null && (
                    <span
                      className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-extrabold ${
                        isActive ? "bg-slate-950/20 text-slate-950" : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
        {toast && (
          <div className="no-print mb-5 flex items-center justify-between gap-3 rounded-xl border border-cyan-400/40 bg-slate-900/95 px-4 py-3 text-xs font-bold text-white shadow-lg animate-float-in">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              {toast.text}
            </span>
            <button type="button" onClick={() => setToast(null)}>
              <X className="h-4 w-4 text-slate-400 hover:text-white" />
            </button>
          </div>
        )}

        {activeTab === "import" && (
          <ImportTab
            level={state.level}
            localOnlyMode={privacy.localOnlyMode}
            onChangeLevel={(lv) => setState((p) => ({ ...p, level: lv }))}
            decks={state.decks}
            activeDeckId={activeDeck?.id}
            simDaysOffset={simDaysOffset}
            onDeckCreated={handleDeckCreated}
            onSelectDeck={(id, goGrid) => {
              setState((p) => ({ ...p, activeDeckId: id }));
              if (goGrid) setActiveTab("grid");
            }}
            onDeleteDeck={(id) =>
              setState((p) => {
                const rem = p.decks.filter((d) => d.id !== id);
                return {
                  ...p,
                  decks: rem,
                  activeDeckId: p.activeDeckId === id ? rem[0]?.id || null : p.activeDeckId,
                };
              })
            }
            onNotify={setToast}
          />
        )}

        {activeTab === "grid" && (
          <HeatmapTab
            deck={activeDeck}
            voiceSettings={voiceSettings}
            simDaysOffset={simDaysOffset}
            onSetSimDaysOffset={setSimDaysOffset}
            recentlyLeveledId={recentlyLeveledId}
            onOpenVoiceSettings={() => setVoiceOpen(true)}
            onQuizTile={(conceptId) => {
              setFocusConceptId(conceptId);
              setActiveTab("blitz");
            }}
            onStartBlitz={() => {
              setFocusConceptId(null);
              setActiveTab("blitz");
            }}
          />
        )}

        {activeTab === "blitz" && (
          <BlitzTab
            deck={activeDeck}
            allDecks={state.decks}
            state={state}
            simDaysOffset={simDaysOffset}
            focusConceptId={focusConceptId}
            onToggleRoastMode={handleToggleRoastMode}
            onClearFocus={() => setFocusConceptId(null)}
            onAnswerSubmitted={handleAnswerSubmitted}
            onGoGrid={() => setActiveTab("grid")}
          />
        )}

        {activeTab === "insights" && (
          <InsightsTab
            state={state}
            activeDeck={activeDeck}
            simDaysOffset={simDaysOffset}
            onQuizWeakest={(deckId, conceptId) => {
              setState((p) => ({ ...p, activeDeckId: deckId }));
              setFocusConceptId(conceptId);
              setActiveTab("blitz");
            }}
            onSelectDeck={(deckId, goGrid) => {
              setState((p) => ({ ...p, activeDeckId: deckId }));
              if (goGrid) setActiveTab("grid");
            }}
          />
        )}

        {activeTab === "cram" && (
          <CramSheetTab
            deck={activeDeck}
            voiceSettings={voiceSettings}
            simDaysOffset={simDaysOffset}
            onOpenVoiceSettings={() => setVoiceOpen(true)}
            onResetDeckProgress={(deckId) => {
              setState((p) => ({
                ...p,
                decks: p.decks.map((d) =>
                  d.id !== deckId
                    ? d
                    : {
                        ...d,
                        concepts: d.concepts.map((c) => ({
                          ...c,
                          mastery: 20,
                          bossCleared: false,
                          dangerBlindSpot: false,
                          attempts: 0,
                          correctCount: 0,
                        })),
                      }
                ),
              }));
              setToast({ type: "amber", text: "Deck progress reset to 20% Red BlindSpots." });
            }}
          />
        )}

        {activeTab === "arcade" && (
          <ArcadeTab
            deck={activeDeck}
            state={state}
            simDaysOffset={simDaysOffset}
            onToggleRoastMode={handleToggleRoastMode}
            onArcadeReward={handleArcadeReward}
            onBuyPrize={handleBuyPrize}
            onSaveGhostRun={(deckId, rec) =>
              setState((p) => ({
                ...p,
                ghostRuns: { ...(p.ghostRuns || {}), [deckId]: rec },
              }))
            }
          />
        )}

        {activeTab === "friends" && (
          <FriendsTab
            state={state}
            deck={activeDeck}
            simDaysOffset={simDaysOffset}
            onAddFriend={(handle) =>
              setState((p) => {
                if ((p.friends || []).some((f) => f.handle.toLowerCase() === handle.toLowerCase())) {
                  return p;
                }
                return {
                  ...p,
                  friends: [
                    {
                      id: `f-${Date.now()}`,
                      handle,
                      name: handle.replace("@", ""),
                      level: p.level,
                      weeklyXp: 820 + Math.floor(Math.random() * 600),
                      streak: 3,
                      status: "outgoing",
                      seed: Math.floor(Math.random() * 70) + 12,
                    },
                    ...(p.friends || []),
                  ],
                };
              })
            }
            onAcceptFriend={(id) =>
              setState((p) => ({
                ...p,
                friends: (p.friends || []).map((f) =>
                  f.id === id ? { ...f, status: "accepted" } : f
                ),
              }))
            }
            onDeclineFriend={(id) =>
              setState((p) => ({
                ...p,
                friends: (p.friends || []).filter((f) => f.id !== id),
              }))
            }
            onClaimBounty={(bountyId) => {
              const target = (state.bounties || []).find((b) => b.id === bountyId);
              if (!target || target.claimed || target.progress < target.target) return;
              setState((p) => ({
                ...p,
                xp: p.xp + target.rewardXp,
                weeklyXp: (p.weeklyXp || 0) + target.rewardXp,
                bounties: p.bounties.map((b) =>
                  b.id === bountyId ? { ...b, claimed: true } : b
                ),
              }));
              setToast({ type: "emerald", text: `Bounty Claimed! +${target.rewardXp} XP` });
            }}
            onPassRelayBaton={handlePassRelayBaton}
            onSendDm={handleSendDm}
            onMarkDmRead={handleMarkDmRead}
            onSimulateDmReply={handleSimulateDmReply}
            onCreateRoom={handleCreateRoom}
            onCompleteRoomTask={handleCompleteRoomTask}
            onSendRoomChat={handleSendRoomChat}
            onSimulateTeammateMove={handleSimulateTeammateMove}
            onNotify={setToast}
          />
        )}

        {activeTab === "calm" && (
          <CalmAdviceTab
            state={state}
            activeDeck={activeDeck}
            simDaysOffset={simDaysOffset}
            onAddPeerNote={(note) => {
              setState((p) => ({
                ...p,
                peerNotes: [note, ...(p.peerNotes || [])],
              }));
              setToast({ type: "emerald", text: "Pinned your anonymous encouragement note to the Peer Wall!" });
            }}
          />
        )}
      </main>

      {/* Floating Bottom-Right "I'm Confused" Scratchpad */}
      <ScratchpadDrawer
        notes={state.scratchpad || []}
        onAdd={handleCaptureScratchpad}
        onDelete={(id) =>
          setState((p) => ({
            ...p,
            scratchpad: (p.scratchpad || []).filter((n) => n.id !== id),
          }))
        }
      />

      {/* Voice Settings Modal */}
      {voiceOpen && (
        <VoiceSettingsModal
          voiceSettings={voiceSettings}
          onUpdateVoiceSettings={handleUpdateVoiceSettings}
          onClose={() => setVoiceOpen(false)}
        />
      )}

      {/* Privacy Settings Modal */}
      {privacyOpen && (
        <PrivacyModal
          privacy={privacy}
          hasApiKey={Boolean(getSavedApiKey())}
          onUpdatePrivacy={handleUpdatePrivacy}
          onClearApiKey={() => {
            saveApiKey("");
            setToast({ type: "amber", text: "Removed saved Gemini API key from this browser." });
          }}
          onExportData={handleExportData}
          onEraseAllData={handleEraseAllData}
          onClose={() => setPrivacyOpen(false)}
        />
      )}

      {/* Incoming ?challenge=... Modal */}
      {incomingChallenge && (
        <ChallengeModal
          challenge={incomingChallenge}
          myDeck={
            state.decks.find(
              (d) => d.deck_title.toLowerCase() === incomingChallenge.title.toLowerCase()
            ) || activeDeck
          }
          simDaysOffset={simDaysOffset}
          onRace={() => {
            handleCloseChallenge();
            setActiveTab("blitz");
          }}
          onClose={handleCloseChallenge}
        />
      )}
    </div>
  );
}

