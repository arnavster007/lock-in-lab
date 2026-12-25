import React, { useMemo, useState } from "react";
import {
  Users,
  Swords,
  Plus,
  DoorOpen,
  MessageSquare,
  CheckCircle2,
  Send,
  Sparkles,
  Copy,
  Check,
  X,
  ArrowLeft,
  ShieldCheck,
  Trophy,
  Zap,
} from "lucide-react";
import { getEffectiveMastery, validateChatMessage } from "../utils/state";
import { playSfx } from "../utils/sound";
import { launchConfetti } from "../utils/confetti";

const ROOM_CHAT_CHIPS = [
  "I'll take the next task!",
  "Almost at the goal — let's go!",
  "Anyone need a hint?",
  "GG squad!",
];

export default function StudyRoomsSection({
  rooms = [],
  friends = [],
  deck,
  simDaysOffset,
  sfxEnabled,
  strictChatFilter = true,
  allowDms = true,
  onCreateRoom,
  onCompleteRoomTask,
  onSendRoomChat,
  onSimulateTeammateMove,
  onNotify,
}) {
  const [activeRoomId, setActiveRoomId] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);

  // Create room modal form state
  const [newName, setNewName] = useState("");
  const [newMode, setNewMode] = useState("team_battle");
  const [newGoalXp, setNewGoalXp] = useState(1000);
  const [selectedFriends, setSelectedFriends] = useState(() =>
    friends.filter((f) => f.status === "accepted").map((f) => f.handle)
  );

  // Inside-room state
  const [chatInput, setChatInput] = useState("");
  const [chatErr, setChatErr] = useState("");
  const [activeTaskModal, setActiveTaskModal] = useState(null); // { task, concept, question }
  const [taskFeedback, setTaskFeedback] = useState(null);

  const activeRoom = useMemo(
    () => rooms.find((r) => r.id === activeRoomId) || null,
    [rooms, activeRoomId]
  );

  const acceptedFriends = useMemo(
    () => friends.filter((f) => f.status === "accepted"),
    [friends]
  );

  function handleJoinByCode(e) {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (!cleaned) return;
    const match = rooms.find((r) => r.code.toUpperCase() === cleaned);
    if (match) {
      setActiveRoomId(match.id);
      setJoinCode("");
      playSfx("correct", sfxEnabled);
    } else {
      onNotify?.({
        type: "amber",
        text: `No room found with code "${cleaned}". Try IQ-4821 or create a new room!`,
      });
    }
  }

  function handleCreateSubmit(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    const code = `IQ-${Math.floor(1000 + Math.random() * 9000)}`;
    const teamMates = selectedFriends.length > 0 ? selectedFriends : ["@sam_maths"];
    const half = Math.max(1, Math.ceil(teamMates.length / 2));

    const roomObj = {
      id: `room-${Date.now()}`,
      code,
      name: newName.trim(),
      mode: newMode,
      deckTitle: deck?.deck_title || "Study Deck",
      goalXp: Number(newGoalXp) || 1000,
      teamA: {
        name: newMode === "team_battle" ? "Team Cyan" : "Study Squad",
        members: ["@you_iq", ...teamMates.slice(0, newMode === "team_battle" ? half : teamMates.length)],
        score: 0,
      },
      teamB:
        newMode === "team_battle"
          ? {
              name: "Team Coral",
              members:
                teamMates.slice(half).length > 0 ? teamMates.slice(half) : ["@alex_bio", "@maya_cs"],
              score: 0,
            }
          : null,
      tasks: [
        {
          id: `t-${Date.now()}-1`,
          title: `Clear 2 Red tiles on ${deck?.subject || "active deck"}`,
          xp: 150,
          doneBy: [],
          target: 2,
          completed: false,
        },
        {
          id: `t-${Date.now()}-2`,
          title: "Pass 1 Quick-Fire Question together",
          xp: 120,
          doneBy: [],
          target: 2,
          completed: false,
        },
        {
          id: `t-${Date.now()}-3`,
          title: "Beat 1 Common Trap Challenge",
          xp: 140,
          doneBy: [],
          target: 1,
          completed: false,
        },
      ],
      chat: [
        {
          id: `rc-init-${Date.now()}`,
          sender: "System",
          text: `Room ${code} created! Complete shared tasks together to hit ${newGoalXp} XP.`,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ],
    };

    onCreateRoom(roomObj);
    setCreateOpen(false);
    setNewName("");
    setActiveRoomId(roomObj.id);
    playSfx("flipGreen", sfxEnabled);
  }

  function openLiveTaskChallenge(task) {
    const concepts = (deck?.concepts || []).filter((c) => c.questions?.length);
    if (!concepts.length) {
      // Fallback instant completion if deck has no questions
      onCompleteRoomTask(activeRoom.id, task.id);
      playSfx("flipGreen", sfxEnabled);
      launchConfetti({ count: 45 });
      return;
    }
    // Pick a weak concept for meaningful study!
    const sorted = [...concepts].sort(
      (a, b) =>
        getEffectiveMastery(a, simDaysOffset).effective -
        getEffectiveMastery(b, simDaysOffset).effective
    );
    const pick = sorted[Math.floor(Math.random() * Math.min(3, sorted.length))];
    const q = pick.questions[Math.floor(Math.random() * pick.questions.length)];
    setTaskFeedback(null);
    setActiveTaskModal({ task, concept: pick, question: q });
  }

  function handleSendChat(rawText) {
    if (!activeRoom) return;
    if (strictChatFilter) {
      const check = validateChatMessage(rawText);
      if (!check.ok) {
        setChatErr(check.reason);
        return;
      }
      setChatErr("");
      setChatInput("");
      playSfx("tick", sfxEnabled);
      onSendRoomChat(activeRoom.id, check.clean);
    } else {
      const clean = String(rawText || "").trim();
      if (!clean) return;
      setChatErr("");
      setChatInput("");
      playSfx("tick", sfxEnabled);
      onSendRoomChat(activeRoom.id, clean);
    }
  }

  async function copyRoomCode(code) {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // ignore
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
    onNotify?.({ type: "emerald", text: `Room code ${code} copied! Share it with friends to join.` });
  }

  return (
    <section className="surface-card rounded-2xl border p-5 shadow-lg space-y-5">
      {!activeRoom ? (
        /* ROOMS LOBBY */
        <>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                <Users className="h-3.5 w-3.5" />
                Team Competitions &amp; Live Study Rooms
              </span>
              <h2 className="mt-0.5 font-display text-xl font-bold text-white">
                Compete in Teams, Complete Tasks Together &amp; Chat Live
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <form onSubmit={handleJoinByCode} className="flex gap-1.5">
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  placeholder="Code (e.g. IQ-4821)"
                  className="w-36 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-slate-200 hover:border-cyan-400"
                >
                  Join
                </button>
              </form>

              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-md hover:brightness-110"
              >
                <Plus className="h-4 w-4" />
                Create Team Room
              </button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {rooms.map((room) => {
              const isBattle = room.mode === "team_battle" && room.teamB;
              const pctA = isBattle
                ? Math.round(
                    (room.teamA.score / Math.max(1, room.teamA.score + room.teamB.score)) * 100
                  )
                : Math.min(100, Math.round((room.teamA.score / Math.max(1, room.goalXp)) * 100));
              const doneTasks = (room.tasks || []).filter((t) => t.completed).length;

              return (
                <div
                  key={room.id}
                  className="elevated-card flex flex-col justify-between rounded-2xl border p-4 transition hover:border-cyan-400/50 space-y-3.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase ${
                          isBattle
                            ? "bg-rose-500/20 text-rose-300"
                            : "bg-emerald-500/20 text-emerald-300"
                        }`}
                      >
                        {isBattle ? <Swords className="h-3 w-3" /> : <Users className="h-3 w-3" />}
                        {isBattle ? "Team vs Team Battle" : "Co-Op Study Room"}
                      </span>
                      <span className="font-mono text-[11px] font-bold text-cyan-300">
                        {room.code}
                      </span>
                    </div>

                    <h3 className="mt-2 font-display text-lg font-bold text-white">{room.name}</h3>
                    <p className="text-xs text-slate-400">
                      Deck: <strong className="text-slate-200">{room.deckTitle}</strong> ·{" "}
                      {doneTasks}/{room.tasks.length} tasks done
                    </p>

                    {/* Tug-of-War OR Co-Op Goal Bar */}
                    <div className="mt-3 space-y-1.5">
                      {isBattle ? (
                        <>
                          <div className="flex justify-between font-mono text-[11px] font-bold">
                            <span className="text-cyan-300">
                              {room.teamA.name}: {room.teamA.score} XP
                            </span>
                            <span className="text-rose-300">
                              {room.teamB.name}: {room.teamB.score} XP
                            </span>
                          </div>
                          <div className="flex h-2.5 overflow-hidden rounded-full bg-rose-500/70">
                            <div
                              style={{ width: `${pctA}%` }}
                              className="bg-cyan-400 transition-all duration-500"
                            />
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flex justify-between font-mono text-[11px] font-bold">
                            <span className="text-emerald-300">
                              Shared XP: {room.teamA.score} / {room.goalXp} XP
                            </span>
                            <span className="text-slate-400">{pctA}%</span>
                          </div>
                          <div className="h-2.5 overflow-hidden rounded-full bg-slate-900">
                            <div
                              style={{ width: `${pctA}%` }}
                              className="h-full bg-emerald-400 transition-all duration-500"
                            />
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-800 pt-3">
                    <span className="font-mono text-[10px] text-slate-400">
                      {room.teamA.members.length + (room.teamB?.members.length || 0)} players ·{" "}
                      {room.chat.length} messages
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveRoomId(room.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400 px-3.5 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-cyan-300"
                    >
                      <DoorOpen className="h-3.5 w-3.5" />
                      Enter Room
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        /* INSIDE LIVE STUDY ROOM (TASKS + LIVE ROOM CHAT) */
        <div className="space-y-5 animate-float-in">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveRoomId(null)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-800"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Rooms
              </button>
              <div>
                <h2 className="font-display text-xl font-bold text-white">{activeRoom.name}</h2>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-400">
                  <span>{activeRoom.deckTitle}</span>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => copyRoomCode(activeRoom.code)}
                    className="inline-flex items-center gap-1 text-cyan-300 hover:underline"
                  >
                    {copiedCode ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    Code: {activeRoom.code}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                playSfx("correct", sfxEnabled);
                onSimulateTeammateMove(activeRoom.id);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-amber-400/50 bg-amber-500/10 px-3 py-1.5 font-mono text-[11px] font-bold text-amber-300 hover:bg-amber-500/20"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Simulate Teammate Move
            </button>
          </div>

          {/* Live Competition Scoreboard */}
          {activeRoom.mode === "team_battle" && activeRoom.teamB ? (
            <div className="elevated-card rounded-2xl border p-4 space-y-2.5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="font-mono text-xs font-extrabold text-cyan-300">
                    {activeRoom.teamA.name} · {activeRoom.teamA.score} XP
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    {activeRoom.teamA.members.join(", ")}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-xs font-extrabold text-rose-300">
                    {activeRoom.teamB.name} · {activeRoom.teamB.score} XP
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    {activeRoom.teamB.members.join(", ")}
                  </div>
                </div>
              </div>
              <div className="flex h-3.5 overflow-hidden rounded-full bg-rose-500/80">
                <div
                  style={{
                    width: `${Math.round(
                      (activeRoom.teamA.score /
                        Math.max(1, activeRoom.teamA.score + activeRoom.teamB.score)) *
                        100
                    )}%`,
                  }}
                  className="bg-cyan-400 transition-all duration-500"
                />
              </div>
            </div>
          ) : (
            <div className="elevated-card rounded-2xl border border-emerald-400/35 p-4 space-y-2">
              <div className="flex items-center justify-between font-mono text-xs font-extrabold">
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <Trophy className="h-4 w-4" />
                  Co-Op Goal: {activeRoom.teamA.score} / {activeRoom.goalXp} XP
                </span>
                <span className="text-amber-300">Reward: +40 Tokens</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-slate-900">
                <div
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round((activeRoom.teamA.score / Math.max(1, activeRoom.goalXp)) * 100)
                    )}%`,
                  }}
                  className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-500"
                />
              </div>
              <div className="text-[11px] text-slate-400">
                Squad Members: {activeRoom.teamA.members.join(", ")}
              </div>
            </div>
          )}

          {/* Split Workspace: Shared Room Tasks (7 cols) + Live Room Chat (5 cols) */}
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Shared Room Tasks */}
            <div className="lg:col-span-7 space-y-3">
              <div className="font-mono text-xs font-bold uppercase tracking-wider text-slate-400">
                Shared Room Tasks (Complete Together)
              </div>

              {activeRoom.tasks.map((task) => {
                const count = (task.doneBy || []).length;
                const pct = Math.min(100, Math.round((count / Math.max(1, task.target)) * 100));
                const iDidIt = (task.doneBy || []).includes("@you_iq");
                return (
                  <div
                    key={task.id}
                    className={`rounded-xl border p-4 transition ${
                      task.completed
                        ? "border-emerald-400/40 bg-emerald-500/10"
                        : "elevated-card"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-white">{task.title}</h4>
                        <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                          {count > 0
                            ? `Contributed by: ${task.doneBy.join(", ")}`
                            : "No contributions yet — kick it off!"}
                        </p>
                      </div>
                      <span className="rounded-md bg-amber-400/20 px-2 py-0.5 font-mono text-[11px] font-extrabold text-amber-300">
                        +{task.xp} Team XP
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-3">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-900">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full rounded-full bg-emerald-400 transition-all duration-500"
                        />
                      </div>
                      <span className="font-mono text-xs font-bold text-slate-300">
                        {Math.min(count, task.target)}/{task.target}
                      </span>

                      {task.completed ? (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-emerald-400">
                          <CheckCircle2 className="h-4 w-4" /> Done
                        </span>
                      ) : iDidIt ? (
                        <span className="font-mono text-[10px] font-bold text-cyan-300">
                          You helped!
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openLiveTaskChallenge(task)}
                          className="inline-flex items-center gap-1 rounded-lg bg-cyan-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-cyan-300"
                        >
                          <Zap className="h-3.5 w-3.5" />
                          Do Task
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Live Room Chat */}
            <div className="elevated-card lg:col-span-5 flex h-[430px] flex-col rounded-2xl border overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-white">
                  <MessageSquare className="h-4 w-4 text-cyan-400" />
                  Room Chat
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[9px] text-slate-400">
                  <ShieldCheck className="h-3 w-3 text-emerald-400" />
                  Local demo room
                </span>
              </div>

              {!allowDms ? (
                <div className="flex flex-1 items-center justify-center p-6 text-center text-xs text-slate-400">
                  Study chat is currently muted in Privacy Settings.
                </div>
              ) : (
                <>
                  <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5">
                    {(activeRoom.chat || []).map((m) => {
                      const mine = m.sender === "@you_iq";
                      const isSys = m.sender === "System";
                      if (isSys) {
                        return (
                          <div
                            key={m.id}
                            className="rounded-lg bg-emerald-500/10 px-2.5 py-1.5 text-center font-mono text-[10px] font-bold text-emerald-300"
                          >
                            {m.text}
                          </div>
                        );
                      }
                      return (
                        <div
                          key={m.id}
                          className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                        >
                          <div
                            className={`max-w-[88%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                              mine
                                ? "bg-cyan-400 font-semibold text-slate-950"
                                : "bg-slate-900 text-slate-100 border border-slate-800"
                            }`}
                          >
                            {m.text}
                          </div>
                          <span className="mt-0.5 px-1 font-mono text-[9px] text-slate-500">
                            {mine ? "You" : m.sender} · {m.time}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="border-t border-slate-800 p-3 space-y-2">
                    <div className="flex flex-wrap gap-1">
                      {ROOM_CHAT_CHIPS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => handleSendChat(c)}
                          className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-slate-300 hover:border-cyan-400 hover:text-cyan-200"
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                    {chatErr && (
                      <p className="font-mono text-[10px] font-bold text-rose-400">{chatErr}</p>
                    )}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSendChat(chatInput);
                      }}
                      className="flex gap-1.5"
                    >
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => {
                          setChatInput(e.target.value);
                          if (chatErr) setChatErr("");
                        }}
                        placeholder="Message your team…"
                        className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-cyan-400 px-3 py-1.5 text-slate-950 hover:bg-cyan-300"
                        aria-label="Send team message"
                      >
                        <Send className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CREATE TEAM COMPETITION / STUDY ROOM MODAL */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setCreateOpen(false)}
        >
          <form
            onSubmit={handleCreateSubmit}
            onClick={(e) => e.stopPropagation()}
            className="surface-card w-full max-w-md rounded-2xl border p-6 shadow-2xl space-y-4 animate-float-in"
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase text-cyan-300">
                  New Team Room
                </span>
                <h3 className="font-display text-xl font-bold text-white">
                  Create Team Competition
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg border border-slate-700 p-1.5 text-slate-400"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1">
              <label className="block font-mono text-[10px] font-bold uppercase text-slate-400">
                Room Name
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Friday Night Biology Battle"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-mono text-[10px] font-bold uppercase text-slate-400">
                Competition Mode
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNewMode("team_battle")}
                  className={`rounded-xl border p-2.5 text-xs font-bold ${
                    newMode === "team_battle"
                      ? "border-rose-400 bg-rose-500/20 text-rose-200"
                      : "border-slate-700 bg-slate-900 text-slate-400"
                  }`}
                >
                  Team vs Team Battle
                </button>
                <button
                  type="button"
                  onClick={() => setNewMode("coop")}
                  className={`rounded-xl border p-2.5 text-xs font-bold ${
                    newMode === "coop"
                      ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                      : "border-slate-700 bg-slate-900 text-slate-400"
                  }`}
                >
                  Co-Op Study Sprint
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block font-mono text-[10px] font-bold uppercase text-slate-400">
                Target Team XP Goal
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[600, 1000, 1500].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setNewGoalXp(g)}
                    className={`rounded-xl border py-2 font-mono text-xs font-extrabold ${
                      newGoalXp === g
                        ? "border-cyan-400 bg-cyan-400 text-slate-950"
                        : "border-slate-700 bg-slate-900 text-slate-300"
                    }`}
                  >
                    {g} XP
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block font-mono text-[10px] font-bold uppercase text-slate-400">
                Invite Friends to Room
              </label>
              <div className="flex flex-wrap gap-1.5">
                {acceptedFriends.map((f) => {
                  const picked = selectedFriends.includes(f.handle);
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() =>
                        setSelectedFriends((prev) =>
                          prev.includes(f.handle)
                            ? prev.filter((h) => h !== f.handle)
                            : [...prev, f.handle]
                        )
                      }
                      className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-bold ${
                        picked
                          ? "border-cyan-400 bg-cyan-500/20 text-cyan-200"
                          : "border-slate-700 bg-slate-900 text-slate-400"
                      }`}
                    >
                      {picked ? "✓ " : "+ "}
                      {f.handle}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 py-3 text-xs font-extrabold text-slate-950 hover:brightness-110"
            >
              Launch Study Room &amp; Generate Code
            </button>
          </form>
        </div>
      )}

      {/* LIVE TASK MINI-CHALLENGE MODAL INSIDE ROOM */}
      {activeTaskModal && activeRoom && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setActiveTaskModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="surface-card w-full max-w-lg rounded-2xl border border-cyan-400/50 p-6 shadow-2xl space-y-4 animate-float-in"
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="font-mono text-[10px] font-extrabold uppercase text-cyan-300">
                  Team Task Challenge · +{activeTaskModal.task.xp} Team XP
                </span>
                <h3 className="mt-0.5 font-display text-lg font-bold text-white">
                  {activeTaskModal.concept.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveTaskModal(null)}
                className="rounded-lg border border-slate-700 p-1.5 text-slate-400"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-sm font-semibold text-slate-100">
              {activeTaskModal.question.prompt}
            </p>

            <div className="grid gap-2">
              {activeTaskModal.question.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={taskFeedback === "done"}
                  onClick={() => {
                    if (idx === activeTaskModal.question.correct_index) {
                      playSfx("streak5x", sfxEnabled);
                      launchConfetti({ count: 55 });
                      setTaskFeedback("done");
                      onCompleteRoomTask(activeRoom.id, activeTaskModal.task.id);
                    } else {
                      playSfx("wrong", sfxEnabled);
                      setTaskFeedback("retry");
                    }
                  }}
                  className="rounded-xl border border-slate-700 bg-slate-900 p-3 text-left text-xs font-semibold text-white hover:border-cyan-400"
                >
                  {opt}
                </button>
              ))}
            </div>

            {taskFeedback === "retry" && (
              <p className="text-xs font-bold text-rose-400">
                Close! Try another option to score points for your team!
              </p>
            )}
            {taskFeedback === "done" && (
              <div className="flex items-center justify-between rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-4 py-3 text-xs font-bold text-emerald-200">
                <span>Task Cleared! +{activeTaskModal.task.xp} Team XP &amp; +20 Tokens!</span>
                <button
                  type="button"
                  onClick={() => setActiveTaskModal(null)}
                  className="rounded-lg bg-emerald-400 px-3 py-1 text-slate-950"
                >
                  Back to Room
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
