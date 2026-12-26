import React, { useEffect, useMemo, useState } from "react";
import {
  Camera,
  Grid2X2,
  Zap,
  FileText,
  CalendarCheck,
  Users,
  Wind,
  Mic,
  CheckCircle2,
  X,
} from "lucide-react";
import { ACADEMIC_LEVELS, getLevelMeta } from "./data/levels";
import { getDemoDeckForLevel } from "./data/demoDecks";
import {
  buildWeeklyHomeworkTasks,
  DEFAULT_VOICE_SETTINGS,
  getCurrentWeekInfo,
  getDeckStats,
  hydrateDeck,
  loadState,
  saveState,
} from "./utils/state";
import ImportTab from "./components/ImportTab";
import HeatmapTab from "./components/HeatmapTab";
import BlitzTab from "./components/BlitzTab";
import CramSheetTab from "./components/CramSheetTab";
import HomeworkTab from "./components/HomeworkTab";
import FriendsTab from "./components/FriendsTab";
import CalmAdviceTab from "./components/CalmAdviceTab";
import VoiceSettingsModal from "./components/VoiceSettingsModal";

const TABS = [
  { id: "scan", label: "1. Scan Test", icon: Camera },
  { id: "grid", label: "2. Heatmap", icon: Grid2X2 },
  { id: "practice", label: "3. Practice", icon: Zap },
  { id: "doc", label: "4. Revision Doc", icon: FileText },
  { id: "homework", label: "5. Homework", icon: CalendarCheck },
  { id: "friends", label: "6. Friends", icon: Users },
  { id: "calm", label: "7. Calm", icon: Wind },
];

export default function App() {
  const [state, setState] = useState(loadState);
  const [pendingLevel, setPendingLevel] = useState(() => loadState().level || "High/GCSE");
  const [levelSavedFlash, setLevelSavedFlash] = useState(false);
  const [activeTab, setActiveTab] = useState("scan");
  const [focusConceptId, setFocusConceptId] = useState(null);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    document.documentElement.dataset.calmMode = activeTab === "calm" ? "true" : "false";
  }, [activeTab]);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const activeDeck = useMemo(
    () => state.decks.find((d) => d.id === state.activeDeckId) || state.decks[0] || null,
    [state.decks, state.activeDeckId]
  );

  const activeStats = useMemo(() => getDeckStats(activeDeck), [activeDeck]);

  const currentWeek = useMemo(() => getCurrentWeekInfo(), []);
  const homeworkState = useMemo(() => {
    const hw = state.homework;
    if (!hw || hw.weekId !== currentWeek.weekId) {
      return { weekId: currentWeek.weekId, weekOffset: 0, completedTaskIds: [] };
    }
    return hw;
  }, [state.homework, currentWeek.weekId]);

  const homeworkRemaining = useMemo(() => {
    const tasks = buildWeeklyHomeworkTasks(activeDeck, homeworkState.weekOffset);
    const done = new Set(homeworkState.completedTaskIds || []);
    return tasks.filter((t) => !done.has(t.id)).length;
  }, [activeDeck, homeworkState]);

  function handleCompleteHomeworkTask({ taskId, deckId, conceptId }) {
    setState((prev) => {
      const prevHw =
        prev.homework && prev.homework.weekId === currentWeek.weekId
          ? prev.homework
          : { weekId: currentWeek.weekId, weekOffset: 0, completedTaskIds: [] };
      const nextDone = Array.from(new Set([...(prevHw.completedTaskIds || []), taskId]));
      return {
        ...prev,
        homework: { ...prevHw, completedTaskIds: nextDone },
        decks: prev.decks.map((d) =>
          d.id !== deckId
            ? d
            : {
                ...d,
                concepts: d.concepts.map((c) =>
                  c.id !== conceptId
                    ? c
                    : { ...c, mastery: Math.min(100, Math.max(0, Number(c.mastery) || 0) + 30) }
                ),
              }
        ),
      };
    });
  }

  function handleNewHomeworkSet() {
    setState((prev) => {
      const prevOffset = Number(prev.homework?.weekOffset) || 0;
      return {
        ...prev,
        homework: {
          weekId: currentWeek.weekId,
          weekOffset: prevOffset + 1,
          completedTaskIds: [],
        },
      };
    });
    setToast({ type: "emerald", text: "Fresh weekly homework set generated!" });
  }

  const voiceSettings = {
    ...DEFAULT_VOICE_SETTINGS,
    ...(state.voiceSettings || {}),
  };

  useEffect(() => {
    setPendingLevel(state.level);
  }, [state.level]);

  function handleSaveLevel(nextLevel = pendingLevel) {
    const meta = getLevelMeta(nextLevel);
    const matchingDemo = getDemoDeckForLevel(nextLevel);
    let chosenTitle = matchingDemo.data.deck_title;

    setState((prev) => {
      const targetId = `deck-${matchingDemo.key}`;
      const existingForLevel =
        (prev.decks || []).find((d) => d.id === targetId) ||
        (prev.decks || []).find(
          (d) => d.level === nextLevel && d.deck_title === matchingDemo.data.deck_title
        );
      if (existingForLevel) {
        chosenTitle = existingForLevel.deck_title;
        return {
          ...prev,
          level: nextLevel,
          activeDeckId: existingForLevel.id,
        };
      }
      const hydrated = hydrateDeck(matchingDemo.data, {
        starterMastery: matchingDemo.starterMastery,
        id: targetId,
      });
      chosenTitle = hydrated.deck_title;
      return {
        ...prev,
        level: nextLevel,
        decks: [hydrated, ...(prev.decks || [])],
        activeDeckId: hydrated.id,
      };
    });

    setFocusConceptId(null);
    setPendingLevel(nextLevel);
    setLevelSavedFlash(true);
    setTimeout(() => setLevelSavedFlash(false), 1800);
    setToast({
      type: "emerald",
      text: `Switched to ${meta.label} — loaded "${chosenTitle}"!`,
    });
  }

  function handleUpdateVoiceSettings(patch) {
    setState((prev) => ({
      ...prev,
      voiceSettings: { ...voiceSettings, ...patch },
    }));
  }

  function handleDeckCreated(
    deckData,
    { starterMastery = null, photoPreview = null, goToTab = "doc" } = {}
  ) {
    const existing = state.decks.find((d) => d.deck_title === deckData.deck_title);
    const nextDeck = hydrateDeck(deckData, {
      starterMastery,
      photoPreview,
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
    setFocusConceptId(null);
    setActiveTab(goToTab);
  }

  function handleAnswerSubmitted({ deckId, conceptId, isCorrect }) {
    const deck = state.decks.find((d) => d.id === deckId);
    const concept = deck?.concepts.find((c) => c.id === conceptId);
    if (!concept) return null;

    const prevMastery = Math.max(0, Math.min(100, Number(concept.mastery) || 0));
    const nextMastery = isCorrect
      ? Math.min(100, prevMastery + 35)
      : Math.max(15, prevMastery - 10);

    setState((prev) => ({
      ...prev,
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
                      attempts: (c.attempts || 0) + 1,
                      correctCount: (c.correctCount || 0) + (isCorrect ? 1 : 0),
                    }
              ),
            }
      ),
    }));

    return { prevMastery, nextMastery };
  }

  function handleAddFriend({ name, handle }) {
    setState((prev) => {
      if ((prev.friends || []).some((f) => f.handle === handle)) return prev;
      const newBuddy = {
        id: `buddy-${Date.now()}`,
        name,
        handle,
        readiness: 60 + Math.floor(Math.random() * 25),
        status: "Just joined!",
      };
      return {
        ...prev,
        friends: [newBuddy, ...(prev.friends || [])],
        messages: {
          ...(prev.messages || {}),
          [handle]: [
            {
              id: `welcome-${Date.now()}`,
              sender: "friend",
              text: `Hi! Excited to revise together!`,
              time: "Just now",
            },
          ],
        },
      };
    });
  }

  function handleSendFriendMessage(handle, text) {
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setState((prev) => ({
      ...prev,
      messages: {
        ...(prev.messages || {}),
        [handle]: [
          ...((prev.messages || {})[handle] || []),
          { id: `u-${Date.now()}`, sender: "you", text, time },
        ],
      },
    }));

    setTimeout(() => {
      const replies = [
        "Thank you so much! You've got this too!",
        "Yay, let's both get one more topic green!",
        "Good luck — we are going to do great!",
      ];
      const reply = replies[Math.floor(Math.random() * replies.length)];
      setState((prev) => ({
        ...prev,
        messages: {
          ...(prev.messages || {}),
          [handle]: [
            ...((prev.messages || {})[handle] || []),
            { id: `f-${Date.now()}`, sender: "friend", text: reply, time: "Just now" },
          ],
        },
      }));
    }, 600);
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Simple, Clean Top Header */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Brand */}
            <button
              type="button"
              onClick={() => setActiveTab("scan")}
              className="flex items-center gap-3 text-left"
            >
              <div className="grid h-9 w-9 grid-cols-2 gap-1 rounded-xl bg-slate-900 p-1.5 ring-1 ring-cyan-400/40">
                <span className="rounded-sm bg-rose-500" />
                <span className="rounded-sm bg-amber-400" />
                <span className="rounded-sm bg-emerald-400" />
                <span className="rounded-sm bg-cyan-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-lg font-bold tracking-tight text-white">
                    LockIn Lab
                  </span>
                  {activeDeck && (
                    <span className="hidden sm:inline-flex items-center rounded-md border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-200">
                      {activeDeck.deck_title}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400">
                  Snap a test photo → get your revision doc
                </div>
              </div>
            </button>

            {/* Only 2 Essential Controls: Age/Level + Save + Voice */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Choose your age or grade level"
                  value={pendingLevel}
                  onChange={(e) => setPendingLevel(e.target.value)}
                  className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-cyan-200 focus:border-cyan-400 focus:outline-none"
                >
                  {ACADEMIC_LEVELS.map((lv) => (
                    <option key={lv.id} value={lv.id}>
                      {lv.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => handleSaveLevel(pendingLevel)}
                  className={`rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                    pendingLevel !== state.level
                      ? "bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 shadow-md shadow-cyan-500/25 hover:brightness-110"
                      : levelSavedFlash
                      ? "border border-emerald-400/60 bg-emerald-500/20 text-emerald-200"
                      : "border border-slate-700 bg-slate-900 text-slate-300 hover:border-cyan-400/50 hover:text-white"
                  }`}
                >
                  {levelSavedFlash ? "Saved ✓" : "Save"}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setVoiceOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-200 hover:border-cyan-400/60 hover:text-white"
              >
                <Mic className="h-3.5 w-3.5 text-cyan-300" />
                Voice
              </button>
            </div>
          </div>

          {/* 7 Simple Numbered Step Tabs */}
          <nav
            className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-7"
            aria-label="Primary Tabs"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              const weakCount = activeStats.red + activeStats.amber;
              const badge =
                tab.id === "practice" && weakCount > 0
                  ? weakCount
                  : tab.id === "doc" && weakCount > 0
                  ? weakCount
                  : tab.id === "homework" && homeworkRemaining > 0
                  ? homeworkRemaining
                  : null;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2.5 text-xs font-extrabold transition ${
                    isActive
                      ? "bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 shadow-md shadow-cyan-500/20"
                      : "border border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{tab.label}</span>
                  {badge !== null && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-extrabold ${
                        isActive ? "bg-slate-950/20 text-slate-950" : "bg-rose-500/20 text-rose-300"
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
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
        {toast && (
          <div className="no-print mb-5 flex items-center justify-between gap-3 rounded-xl border border-cyan-400/40 bg-slate-900/95 px-4 py-3 text-xs font-bold text-white shadow-lg animate-float-in">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              {toast.text}
            </span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notice"
              className="text-slate-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {activeTab === "scan" && (
          <ImportTab
            level={state.level}
            onChangeLevel={(lv) => handleSaveLevel(lv)}
            decks={state.decks}
            activeDeckId={activeDeck?.id}
            onDeckCreated={handleDeckCreated}
            onSelectDeck={(id) => {
              setState((prev) => ({ ...prev, activeDeckId: id }));
              setActiveTab("grid");
            }}
            onDeleteDeck={(id) => {
              setState((prev) => {
                const nextDecks = prev.decks.filter((d) => d.id !== id);
                return {
                  ...prev,
                  decks: nextDecks,
                  activeDeckId:
                    prev.activeDeckId === id ? nextDecks[0]?.id || null : prev.activeDeckId,
                };
              });
            }}
            onNotify={setToast}
          />
        )}

        {activeTab === "grid" && (
          <HeatmapTab
            deck={activeDeck}
            level={state.level}
            voiceSettings={voiceSettings}
            onStartPractice={(conceptId) => {
              setFocusConceptId(conceptId || null);
              setActiveTab("practice");
            }}
            onOpenRevisionDoc={() => setActiveTab("doc")}
            onOpenVoiceSettings={() => setVoiceOpen(true)}
            onGoScan={() => setActiveTab("scan")}
          />
        )}

        {activeTab === "practice" && (
          <BlitzTab
            deck={activeDeck}
            focusConceptId={focusConceptId}
            voiceSettings={voiceSettings}
            onClearFocus={() => setFocusConceptId(null)}
            onAnswerSubmitted={handleAnswerSubmitted}
            onGoGrid={() => setActiveTab("grid")}
            onOpenRevisionDoc={() => setActiveTab("doc")}
          />
        )}

        {activeTab === "doc" && (
          <CramSheetTab
            deck={activeDeck}
            level={state.level}
            voiceSettings={voiceSettings}
            onOpenVoiceSettings={() => setVoiceOpen(true)}
          />
        )}

        {activeTab === "homework" && (
          <HomeworkTab
            deck={activeDeck}
            level={state.level}
            homeworkState={homeworkState}
            voiceSettings={voiceSettings}
            onCompleteTask={handleCompleteHomeworkTask}
            onNewWeekSet={handleNewHomeworkSet}
          />
        )}

        {activeTab === "friends" && (
          <FriendsTab
            deck={activeDeck}
            friends={state.friends || []}
            messages={state.messages || {}}
            chatEnabled={state.chatEnabled !== false}
            onToggleChat={() =>
              setState((prev) => ({ ...prev, chatEnabled: prev.chatEnabled === false }))
            }
            onAddFriend={handleAddFriend}
            onSendMessage={handleSendFriendMessage}
          />
        )}

        {activeTab === "calm" && (
          <CalmAdviceTab level={state.level} voiceSettings={voiceSettings} />
        )}
      </main>

      {voiceOpen && (
        <VoiceSettingsModal
          voiceSettings={voiceSettings}
          onUpdateVoiceSettings={handleUpdateVoiceSettings}
          onClose={() => setVoiceOpen(false)}
        />
      )}
    </div>
  );
}
