import React, { useEffect, useMemo, useState } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  Circle,
  ArrowRight,
  ArrowLeft,
  Video,
  Volume2,
  Square,
  Sparkles,
  RefreshCw,
  BookOpen,
  XCircle,
} from "lucide-react";
import {
  buildWeeklyHomeworkTasks,
  getCurrentWeekInfo,
  getExplanationForLevel,
  speakWithVoiceSettings,
  stopSpeaking,
} from "../utils/state";
import RevisionVideoModal from "./RevisionVideoModal";

const LETTERS = ["A", "B", "C", "D"];

export default function HomeworkTab({
  deck,
  level,
  homeworkState,
  voiceSettings,
  onCompleteTask,
  onNewWeekSet,
}) {
  const weekInfo = useMemo(() => getCurrentWeekInfo(), []);
  const weekOffset = Number(homeworkState?.weekOffset) || 0;
  const completedIds = useMemo(
    () => new Set(homeworkState?.completedTaskIds || []),
    [homeworkState?.completedTaskIds]
  );

  const tasks = useMemo(
    () => buildWeeklyHomeworkTasks(deck, weekOffset),
    [deck, weekOffset]
  );

  const [activeTaskId, setActiveTaskId] = useState(null);
  const [selectedOpt, setSelectedOpt] = useState(null);
  const [status, setStatus] = useState(null); // null | "correct" | "wrong"
  const [speaking, setSpeaking] = useState(false);
  const [videoConcept, setVideoConcept] = useState(null);

  useEffect(() => () => stopSpeaking(), []);

  const activeTask = tasks.find((t) => t.id === activeTaskId) || null;
  const doneCount = tasks.filter((t) => completedIds.has(t.id)).length;
  const pct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;
  const allDone = tasks.length > 0 && doneCount === tasks.length;

  function openTask(task) {
    stopSpeaking();
    setSpeaking(false);
    setActiveTaskId(task.id);
    setSelectedOpt(null);
    setStatus(null);
  }

  function handleCheckAnswer(optIdx) {
    if (!activeTask?.question) return;
    stopSpeaking();
    setSpeaking(false);
    setSelectedOpt(optIdx);
    const isCorrect = optIdx === activeTask.question.correct_index;
    if (isCorrect) {
      setStatus("correct");
      onCompleteTask({
        taskId: activeTask.id,
        deckId: deck.id,
        conceptId: activeTask.conceptId,
      });
    } else {
      setStatus("wrong");
    }
  }

  function handleListenQuestion() {
    if (!activeTask?.question) return;
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const text =
      status === "wrong"
        ? `Good try! Here is a quick hint for ${activeTask.title}. ${getExplanationForLevel(activeTask.concept, level)}`
        : status === "correct"
        ? `Well done! You completed task ${activeTask.code}. ${activeTask.question.explanation}`
        : `Homework task ${activeTask.code}, ${activeTask.title}. ${activeTask.question.prompt}`;
    setSpeaking(true);
    speakWithVoiceSettings(text, voiceSettings, { onEnd: () => setSpeaking(false) });
  }

  if (!deck) return null;

  /* ---------- ACTIVE SPARX-STYLE TASK VIEW ---------- */
  if (activeTask && activeTask.question) {
    const q = activeTask.question;
    return (
      <div className="mx-auto max-w-3xl space-y-5 animate-float-in">
        {/* Top Bar with Back + Bookwork Code + Watch Help Video */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              setSpeaking(false);
              setActiveTaskId(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-200 hover:border-cyan-400/60 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Weekly Tasks
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 font-mono text-xs font-extrabold text-amber-200">
              <BookOpen className="h-3.5 w-3.5" />
              Bookwork Code: {activeTask.code}
            </span>

            <button
              type="button"
              onClick={handleListenQuestion}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                speaking
                  ? "border-rose-400 bg-rose-500/20 text-rose-200"
                  : "border-cyan-400/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25"
              }`}
            >
              {speaking ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              {speaking ? "Stop" : "Listen"}
            </button>

            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                setSpeaking(false);
                setVideoConcept(activeTask.concept);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-400/50 bg-indigo-500/15 px-3 py-1.5 text-xs font-bold text-indigo-200 hover:bg-indigo-500/25"
            >
              <Video className="h-3.5 w-3.5" />
              Help Video
            </button>
          </div>
        </div>

        {/* Question Card */}
        <div className="surface-card rounded-3xl border p-6 shadow-xl sm:p-8 space-y-6">
          <div>
            <span className="font-mono text-xs font-bold uppercase text-cyan-300">
              {activeTask.kind} · {activeTask.title}
            </span>
            <h2 className="mt-1 font-display text-xl font-bold leading-snug text-white sm:text-2xl">
              {q.prompt}
            </h2>
          </div>

          <div className="space-y-3">
            {q.options.map((opt, idx) => {
              let cls =
                "border-slate-700 bg-slate-900/70 text-slate-100 hover:border-cyan-400/70 hover:bg-slate-800/80";
              if (status === "correct" && idx === q.correct_index) {
                cls = "border-emerald-400 bg-emerald-500/20 text-emerald-100";
              } else if (status === "wrong" && idx === selectedOpt) {
                cls = "border-rose-500 bg-rose-500/20 text-rose-100";
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={status === "correct"}
                  onClick={() => handleCheckAnswer(idx)}
                  className={`flex w-full items-center gap-3.5 rounded-2xl border p-4 text-left text-sm font-semibold transition ${cls}`}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-950/70 font-mono text-xs font-extrabold">
                    {LETTERS[idx]}
                  </span>
                  <span className="flex-1">{opt}</span>
                  {status === "correct" && idx === q.correct_index && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                  )}
                  {status === "wrong" && idx === selectedOpt && (
                    <XCircle className="h-5 w-5 shrink-0 text-rose-400" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Retry Hint Box (Sparx Style: retry until 100%!) */}
          {status === "wrong" && (
            <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4 space-y-2.5 animate-float-in">
              <div className="font-display text-sm font-bold text-amber-200">
                Not quite yet — try again! Here&apos;s a helpful hint:
              </div>
              <p className="text-xs leading-relaxed text-slate-200">
                {getExplanationForLevel(activeTask.concept, level)}
              </p>
              <button
                type="button"
                onClick={() => setVideoConcept(activeTask.concept)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-400/50 bg-indigo-500/20 px-3.5 py-2 text-xs font-bold text-indigo-200 hover:bg-indigo-500/30"
              >
                <Video className="h-3.5 w-3.5" />
                Watch Help Video
              </button>
            </div>
          )}

          {/* Task Completed Banner */}
          {status === "correct" && (
            <div className="rounded-2xl border border-emerald-400/50 bg-emerald-500/15 p-5 space-y-3 animate-float-in">
              <div className="flex items-center gap-2 font-display text-base font-bold text-emerald-300">
                <CheckCircle2 className="h-5 w-5" />
                Task {activeTask.code} Complete!
              </div>
              <p className="text-sm leading-relaxed text-slate-100">{q.explanation}</p>
              <button
                type="button"
                onClick={() => {
                  const nextTodo = tasks.find(
                    (t) => t.id !== activeTask.id && !completedIds.has(t.id)
                  );
                  if (nextTodo) openTask(nextTodo);
                  else setActiveTaskId(null);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-300"
              >
                {tasks.some((t) => t.id !== activeTask.id && !completedIds.has(t.id))
                  ? "Next Homework Task"
                  : "Finish Weekly Homework"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {videoConcept && (
          <RevisionVideoModal
            deck={deck}
            concept={videoConcept}
            voiceSettings={voiceSettings}
            onClose={() => setVideoConcept(null)}
          />
        )}
      </div>
    );
  }

  /* ---------- WEEKLY HOMEWORK OVERVIEW (SPARX STYLE) ---------- */
  return (
    <div className="space-y-6 animate-float-in">
      {/* Weekly Progress Banner */}
      <div className="surface-card rounded-3xl border border-cyan-400/35 p-6 shadow-xl space-y-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-cyan-300">
              <CalendarCheck className="h-4 w-4" />
              Weekly Homework · {weekInfo.rangeLabel}
            </span>
            <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
              {deck.deck_title}
            </h1>
            <p className="mt-1 text-xs text-slate-300">
              {weekInfo.dueLabel} · Reach 100% by completing all {tasks.length} bite-sized tasks
              (watch a Help Video anytime you get stuck!).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!allDone && tasks.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const firstTodo = tasks.find((t) => !completedIds.has(t.id)) || tasks[0];
                  openTask(firstTodo);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg hover:brightness-110"
              >
                Start Next Task
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onNewWeekSet}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-xs font-bold text-slate-200 hover:border-cyan-400/50 hover:text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              New Weekly Set
            </button>
          </div>
        </div>

        {/* Big Sparx-Style 0% -> 100% Completion Bar */}
        <div className="elevated-card rounded-2xl border p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-300">
              Weekly Completion ({doneCount} of {tasks.length} tasks done)
            </span>
            <span
              className={`font-mono text-xl font-extrabold ${
                allDone ? "text-emerald-300" : "text-cyan-300"
              }`}
            >
              {pct}%
            </span>
          </div>
          <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-900">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* 100% Complete Celebration */}
      {allDone && (
        <div className="rounded-2xl border border-emerald-400/50 bg-emerald-500/15 p-5 flex flex-wrap items-center justify-between gap-4 animate-float-in">
          <div className="flex items-center gap-3">
            <Sparkles className="h-6 w-6 text-emerald-300 shrink-0" />
            <div>
              <div className="font-display text-lg font-bold text-white">
                100% Weekly Homework Complete!
              </div>
              <p className="text-xs text-emerald-100">
                Amazing work! Your Heatmap scores are boosted and you&apos;re all caught up for this
                week.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onNewWeekSet}
            className="rounded-xl bg-emerald-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-300"
          >
            Try Bonus Week Set →
          </button>
        </div>
      )}

      {/* Bite-Sized Homework Task List (1A, 1B, 2A, 2B) */}
      <div className="grid gap-4 md:grid-cols-2">
        {tasks.map((task) => {
          const isDone = completedIds.has(task.id);
          return (
            <div
              key={task.id}
              className={`flex flex-col justify-between rounded-2xl border p-5 transition ${
                isDone
                  ? "tile-green"
                  : "surface-card border-slate-700/80 hover:border-cyan-400/60"
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-slate-950/80 px-2.5 py-1 font-mono text-xs font-extrabold text-amber-300 ring-1 ring-amber-400/40">
                      {task.code}
                    </span>
                    <span className="font-mono text-[11px] font-bold uppercase text-slate-400">
                      {task.kind}
                    </span>
                  </div>

                  {isDone ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      100% Done
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-0.5 font-mono text-[11px] font-bold text-slate-300">
                      <Circle className="h-3 w-3" />
                      To Do
                    </span>
                  )}
                </div>

                <h3 className="font-display text-lg font-bold text-white">{task.title}</h3>
                <p className="line-clamp-2 text-xs leading-relaxed text-slate-300">
                  {getExplanationForLevel(task.concept, level)}
                </p>
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-slate-800/80 pt-3.5">
                <button
                  type="button"
                  onClick={() => openTask(task)}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                    isDone
                      ? "border border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                      : "bg-cyan-400 text-slate-950 hover:bg-cyan-300"
                  }`}
                >
                  {isDone ? "Review Task" : "Start Task"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setVideoConcept(task.concept)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-400/40 bg-indigo-500/15 px-3 py-2.5 text-xs font-bold text-indigo-200 hover:bg-indigo-500/25"
                >
                  <Video className="h-3.5 w-3.5" />
                  Video
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {videoConcept && (
        <RevisionVideoModal
          deck={deck}
          concept={videoConcept}
          voiceSettings={voiceSettings}
          onClose={() => setVideoConcept(null)}
        />
      )}
    </div>
  );
}
