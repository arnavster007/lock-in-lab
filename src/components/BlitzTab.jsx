import React, { useEffect, useMemo, useState } from "react";
import {
  Flame,
  Timer,
  HeartPulse,
  HelpCircle,
  Sparkles,
  Lock,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  ArrowRight,
  Grid2X2,
  AlertTriangle,
  Shuffle,
  VolumeX,
} from "lucide-react";
import {
  buildBlitzQueue,
  generateLevelRoast,
  getComboMultiplier,
  getEffectiveMastery,
  getTier,
} from "../utils/state";
import { playSfx } from "../utils/sound";

const LETTERS = ["A", "B", "C", "D"];

const CONFIDENCE = [
  {
    id: "guessing",
    label: "Guessing",
    sub: "Right stays Amber",
    icon: HelpCircle,
    cls: "border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25",
  },
  {
    id: "kinda",
    label: "Kinda",
    sub: "Normal check",
    icon: Sparkles,
    cls: "border-slate-600 bg-slate-800/80 text-slate-100 hover:bg-slate-700",
  },
  {
    id: "locked",
    label: "Locked In",
    sub: "Max XP · Danger if wrong",
    icon: Lock,
    cls: "border-emerald-400/60 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25",
  },
];

export default function BlitzTab({
  deck,
  allDecks = [],
  state,
  simDaysOffset,
  focusConceptId,
  onToggleRoastMode,
  onClearFocus,
  onAnswerSubmitted,
  onGoGrid,
}) {
  const [shotClock, setShotClock] = useState(true);
  const [panicRoom, setPanicRoom] = useState(false);
  const [rouletteMode, setRouletteMode] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [queueIdx, setQueueIdx] = useState(0);
  const [pendingOpt, setPendingOpt] = useState(null);
  const [answered, setAnswered] = useState(null);
  const [panicLog, setPanicLog] = useState([]);

  // 5. Blind-Spot Roulette: pulls the single Reddest tile from each saved deck into a 3-Q warm-up!
  const rouletteItems = useMemo(() => {
    const picks = [];
    (allDecks || []).forEach((d) => {
      const weakest = [...(d.concepts || [])]
        .filter((c) => c.questions?.length)
        .sort(
          (a, b) =>
            getEffectiveMastery(a, simDaysOffset).effective -
            getEffectiveMastery(b, simDaysOffset).effective
        )[0];
      if (weakest) {
        picks.push({
          deckId: d.id,
          deckTitle: d.deck_title,
          subject: d.subject,
          conceptId: weakest.id,
          questionIndex: (weakest.attempts || 0) % weakest.questions.length,
        });
      }
    });
    // If only 1–2 decks saved, fill up to 3 weakest tiles across decks
    if (picks.length < 3 && deck?.concepts) {
      const extras = [...deck.concepts]
        .filter((c) => c.questions?.length && !picks.some((p) => p.conceptId === c.id))
        .sort(
          (a, b) =>
            getEffectiveMastery(a, simDaysOffset).effective -
            getEffectiveMastery(b, simDaysOffset).effective
        );
      for (const ex of extras) {
        if (picks.length >= 3) break;
        picks.push({
          deckId: deck.id,
          deckTitle: deck.deck_title,
          subject: deck.subject,
          conceptId: ex.id,
          questionIndex: (ex.attempts || 0) % ex.questions.length,
        });
      }
    }
    return picks.slice(0, 3);
  }, [allDecks, deck, simDaysOffset]);

  const initialQueue = useMemo(
    () => buildBlitzQueue(deck, { focusConceptId, simDaysOffset }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [deck?.id, focusConceptId]
  );
  const [queue, setQueue] = useState(initialQueue);

  useEffect(() => {
    setQueue(initialQueue);
    setQueueIdx(0);
    setPendingOpt(null);
    setAnswered(null);
    setSecondsLeft(30);
  }, [initialQueue, rouletteMode]);

  const activeItems = rouletteMode ? rouletteItems : queue.items;
  const currentItem = activeItems[queueIdx] || null;
  const itemDeck = rouletteMode
    ? allDecks.find((d) => d.id === currentItem?.deckId) || deck
    : deck;
  const concept = (itemDeck?.concepts || []).find((c) => c.id === currentItem?.conceptId) || null;
  const question = concept?.questions?.[currentItem?.questionIndex] || null;

  useEffect(() => {
    if (!shotClock || !question || answered) return undefined;
    if (secondsLeft <= 0) {
      submitChoice(pendingOpt, "guessing", true);
      return undefined;
    }
    if (secondsLeft <= 5) playSfx("tick", state.sfxEnabled);
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shotClock, secondsLeft, question, answered, pendingOpt]);

  // 1-4 keys pick quiz answers; Enter advances
  useEffect(() => {
    function onKey(e) {
      if (!question) return;
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (!answered) {
        const idx = ["1", "2", "3", "4"].indexOf(e.key);
        if (idx !== -1 && idx < question.options.length) {
          setPendingOpt(idx);
          return;
        }
        if (pendingOpt !== null) {
          if (e.key.toLowerCase() === "g") submitChoice(pendingOpt, "guessing", false);
          else if (e.key.toLowerCase() === "k" || e.key === "Enter") {
            e.preventDefault();
            submitChoice(pendingOpt, "kinda", false);
          } else if (e.key.toLowerCase() === "l") submitChoice(pendingOpt, "locked", false);
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        goNext();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question, answered, pendingOpt, queueIdx, queue]);

  if (!deck || !concept || !question) return null;

  function submitChoice(selectedIndex, confidence, timedOut) {
    if (answered) return;
    const isCorrect = !timedOut && selectedIndex === question.correct_index;
    const outcome = onAnswerSubmitted({
      deckId: itemDeck.id,
      conceptId: concept.id,
      isCorrect,
      confidence,
      timedOut,
    });

    const roastLine =
      !isCorrect && state.roastMode
        ? generateLevelRoast({ concept, level: state.level })
        : null;

    if (outcome?.nextStreak >= 5 && isCorrect) playSfx("streak5x", state.sfxEnabled);
    else if (outcome?.flippedGreen) playSfx("flipGreen", state.sfxEnabled);
    else playSfx(isCorrect ? "correct" : "wrong", state.sfxEnabled);

    if (panicRoom) {
      setPanicLog((prev) => [
        ...prev,
        {
          title: concept.title,
          isCorrect,
          correctText: question.options[question.correct_index],
        },
      ]);
      // In Panic Room, hide hints until the end and jump cleanly to next!
      if (queueIdx + 1 < Math.min(5, queue.items.length)) {
        setQueueIdx((i) => i + 1);
        setPendingOpt(null);
        setSecondsLeft(20);
        return;
      }
    }

    setAnswered({
      isCorrect,
      selectedIndex,
      confidence,
      timedOut,
      roastLine,
      ...outcome,
    });
  }

  function goNext() {
    if (focusConceptId) onClearFocus();
    if (queueIdx + 1 < activeItems.length) {
      setQueueIdx((i) => i + 1);
    } else if (rouletteMode) {
      setRouletteMode(false);
      setQueueIdx(0);
    } else {
      const fresh = buildBlitzQueue(deck, { simDaysOffset });
      setQueue(fresh);
      setQueueIdx(0);
    }
    setPendingOpt(null);
    setAnswered(null);
    setSecondsLeft(panicRoom ? 20 : 30);
  }

  const combo = getComboMultiplier(state.streak);
  const currentEff = getEffectiveMastery(concept, simDaysOffset).effective;
  const liveMastery = answered ? answered.nextMastery : currentEff;
  const liveTier = getTier(liveMastery);
  const tileVisual = answered?.dangerBlindSpot
    ? "tile-danger"
    : liveTier === "green"
    ? "tile-green"
    : liveTier === "amber"
    ? "tile-amber"
    : "tile-red";

  return (
    <div
      className={`space-y-6 rounded-3xl transition-all duration-500 animate-float-in ${
        panicRoom ? "bg-black/70 p-4 ring-2 ring-rose-500/70 shadow-[0_0_60px_rgba(244,63,94,0.22)]" : ""
      }`}
    >
      {/* Top Controls Bar + Blind-Spot Roulette + Roast Toggle */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="surface-card flex items-center justify-between rounded-2xl border px-4 py-3">
          <div>
            <div className="font-mono text-[10px] font-bold uppercase text-slate-400">
              Combo Streak
            </div>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-extrabold text-white">{state.streak}</span>
              <span className="rounded bg-amber-400/20 px-1.5 py-0.5 font-mono text-xs font-extrabold text-amber-300">
                {combo}x XP
              </span>
            </div>
          </div>
          <Flame className="h-6 w-6 text-amber-400" />
        </div>

        {/* 5. Blind-Spot Roulette (Multi-Deck Mashup) */}
        <div className="surface-card flex items-center justify-between rounded-2xl border px-4 py-3">
          <div>
            <div className="font-mono text-[10px] font-bold uppercase text-indigo-300">
              Blind-Spot Roulette
            </div>
            <div className="text-[11px] text-slate-400">
              {rouletteMode ? `Mashup Q${queueIdx + 1}/${activeItems.length}` : "3-Q Cross-Deck Warmup"}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setRouletteMode((v) => !v);
              setQueueIdx(0);
              setAnswered(null);
              setPendingOpt(null);
            }}
            className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-mono text-xs font-bold ${
              rouletteMode
                ? "bg-indigo-400 text-slate-950"
                : "bg-slate-800 text-indigo-200 hover:bg-slate-700"
            }`}
          >
            <Shuffle className="h-3.5 w-3.5" />
            {rouletteMode ? "ACTIVE" : "SPIN"}
          </button>
        </div>

        <div className="surface-card flex items-center justify-between rounded-2xl border px-4 py-3">
          <div>
            <div className="font-mono text-[10px] font-bold uppercase text-slate-400">
              30s Clock · Roasts
            </div>
            <div className="mt-0.5 flex items-center gap-2 font-mono text-sm font-extrabold text-cyan-300">
              <span>{shotClock ? `${secondsLeft}s` : "OFF"}</span>
              <button
                type="button"
                onClick={onToggleRoastMode}
                className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                  state.roastMode
                    ? "bg-orange-500/20 text-orange-300"
                    : "bg-slate-800 text-slate-500"
                }`}
              >
                Roast: {state.roastMode ? "ON" : "MUTE"}
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setShotClock((v) => !v);
              setSecondsLeft(30);
            }}
            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 font-mono text-xs font-bold ${
              shotClock ? "bg-cyan-400 text-slate-950" : "bg-slate-800 text-slate-400"
            }`}
          >
            <Timer className="h-3.5 w-3.5" />
            {shotClock ? "ON" : "OFF"}
          </button>
        </div>

        <div className="surface-card flex items-center justify-between rounded-2xl border px-4 py-3">
          <div>
            <div className="font-mono text-[10px] font-bold uppercase text-rose-300">
              Exam Panic Room
            </div>
            <div className="text-[11px] text-slate-400">
              {panicRoom ? "Dimmed · No Hints" : "High-stress mode"}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setPanicRoom((v) => !v);
              setPanicLog([]);
              setAnswered(null);
              setSecondsLeft(20);
            }}
            className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-mono text-xs font-bold ${
              panicRoom ? "bg-rose-600 text-white animate-pulse" : "bg-slate-800 text-slate-300"
            }`}
          >
            <HeartPulse className="h-3.5 w-3.5" />
            {panicRoom ? "ACTIVE" : "OFF"}
          </button>
        </div>
      </div>

      {/* Main Arena Split */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Question + Confidence Check (8 cols) */}
        <div className="surface-card lg:col-span-8 rounded-2xl border p-6 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-400">
            <span>
              {rouletteMode
                ? `Blind-Spot Roulette · ${itemDeck.subject} (${itemDeck.deck_title})`
                : queue.allMastered
                ? "Mastery Review"
                : "Weak-First Queue"}{" "}
              · Q{queueIdx + 1}/{activeItems.length}
            </span>
            <span>Keys 1–4 pick · G / K / L confidence</span>
          </div>

          <h2 className="mt-4 font-display text-xl font-bold leading-snug text-white sm:text-2xl">
            {question.prompt}
          </h2>

          <div className="mt-5 grid gap-2.5">
            {question.options.map((opt, idx) => {
              const isCorrectOpt = idx === question.correct_index;
              const isPicked = answered ? answered.selectedIndex === idx : pendingOpt === idx;

              let cls =
                "border-slate-700/80 bg-slate-900/70 text-slate-100 hover:border-cyan-400/60";
              if (!answered && isPicked) {
                cls = "border-cyan-400 bg-cyan-500/20 text-white ring-1 ring-cyan-400";
              } else if (answered) {
                if (isCorrectOpt) cls = "border-emerald-400 bg-emerald-500/20 text-emerald-100";
                else if (isPicked) cls = "border-rose-500 bg-rose-500/20 text-rose-100";
                else cls = "border-slate-800 bg-slate-950/50 text-slate-500 opacity-50";
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={Boolean(answered)}
                  onClick={() => setPendingOpt(idx)}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${cls}`}
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-800 font-mono text-xs font-extrabold text-cyan-300">
                    {LETTERS[idx]}
                  </span>
                  <span className="pt-0.5 text-sm font-medium">{opt}</span>
                </button>
              );
            })}
          </div>

          {/* Confidence Check Bar */}
          {!answered && (
            <div
              className={`mt-5 rounded-2xl border p-4 transition ${
                pendingOpt !== null
                  ? "border-cyan-400/50 bg-slate-950/80"
                  : "border-slate-800 bg-slate-950/40 opacity-60"
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                <span>
                  Confidence Check{" "}
                  <span className="font-normal text-slate-400">
                    {pendingOpt !== null
                      ? `— How sure are you about ${LETTERS[pendingOpt]}?`
                      : "— Select A–D first"}
                  </span>
                </span>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {CONFIDENCE.map((c) => {
                  const Icon = c.icon;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={pendingOpt === null}
                      onClick={() => submitChoice(pendingOpt, c.id, false)}
                      className={`flex flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition disabled:cursor-not-allowed ${c.cls}`}
                    >
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold">
                        <Icon className="h-3.5 w-3.5" />
                        {c.label}
                      </span>
                      <span className="mt-0.5 text-[10px] opacity-80">{c.sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Feedback + Explanation */}
          {answered && (
            <div className="mt-5 space-y-4 border-t border-slate-800 pt-5 animate-float-in">
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-sm font-bold ${
                  answered.dangerBlindSpot
                    ? "border-rose-500 bg-rose-600 text-white"
                    : answered.luckyGuess
                    ? "border-amber-400/70 bg-amber-500/20 text-amber-200"
                    : answered.isCorrect
                    ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-200"
                    : "border-rose-500/60 bg-rose-500/15 text-rose-200"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  {answered.dangerBlindSpot ? (
                    <ShieldAlert className="h-5 w-5" />
                  ) : answered.isCorrect ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    <XCircle className="h-5 w-5" />
                  )}
                  {answered.dangerBlindSpot
                    ? "DANGER BLINDSPOT! Confident mistake flagged Deep Red."
                    : answered.luckyGuess
                    ? `Lucky Guess! Correct, but stays Amber (${answered.nextMastery}%) to re-test.`
                    : answered.isCorrect
                    ? `Locked in! +${answered.xpEarned} XP`
                    : answered.timedOut
                    ? "Time's up! Review the explanation below."
                    : "Not quite — review why below:"}
                </span>
                <span className="font-mono text-xs">
                  {answered.prevMastery}% → {answered.nextMastery}%
                </span>
              </div>

              {/* 3. 30-Second Misconception Roast (Age/Level-Calibrated, 1-Click Mute) */}
              {answered.roastLine && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-orange-400/50 bg-orange-500/15 px-4 py-3 text-xs text-orange-100">
                  <div className="flex items-start gap-2">
                    <Flame className="mt-0.5 h-4 w-4 shrink-0 text-orange-400" />
                    <div>
                      <span className="font-mono text-[10px] font-extrabold uppercase text-orange-300">
                        Misconception Roast ({state.level})
                      </span>
                      <p className="mt-0.5 font-semibold">{answered.roastLine}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleRoastMode}
                    title="Mute roasts"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-orange-400/40 px-2 py-1 font-mono text-[10px] font-bold text-orange-200 hover:bg-orange-500/20"
                  >
                    <VolumeX className="h-3 w-3" /> Mute
                  </button>
                </div>
              )}

              <div className="elevated-card rounded-xl border p-4 text-sm leading-relaxed text-slate-200">
                <strong className="text-cyan-300">Why: </strong>
                {question.explanation}
              </div>

              {!answered.isCorrect && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    <strong>Common Trap:</strong> {concept.common_trap}
                  </span>
                </div>
              )}

              {panicLog.length > 0 && (
                <div className="rounded-xl border border-rose-500/40 bg-slate-950 p-3 text-xs space-y-1">
                  <div className="font-mono font-bold uppercase text-rose-300">
                    Panic Room Debrief ({panicLog.filter((l) => l.isCorrect).length}/{panicLog.length} right)
                  </div>
                  {panicLog.map((l, i) => (
                    <div key={i} className="flex justify-between text-slate-300">
                      <span>{l.title}</span>
                      <span className={l.isCorrect ? "text-emerald-400" : "text-rose-400"}>
                        {l.isCorrect ? "Correct" : `Missed (${l.correctText})`}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={onGoGrid}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white"
                >
                  <Grid2X2 className="h-4 w-4" />
                  Back to Heatmap
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-cyan-300"
                >
                  Next Question
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Live Flipping Tile (4 cols) */}
        <div className="surface-card lg:col-span-4 rounded-2xl border p-5 space-y-4">
          <div className="font-mono text-[11px] font-bold uppercase text-slate-400">
            Live Tile Flip
          </div>

          <div
            key={`${concept.id}-${answered ? answered.nextMastery : "idle"}`}
            className={`rounded-2xl border p-5 transition-all duration-500 ${tileVisual} ${
              answered ? "animate-tile-flip" : ""
            }`}
          >
            <span className="font-mono text-[10px] font-extrabold uppercase text-slate-200">
              {answered?.dangerBlindSpot
                ? "Danger BlindSpot"
                : liveTier === "green"
                ? "Mastered"
                : liveTier === "amber"
                ? "Shaky"
                : "BlindSpot"}
            </span>
            <h3 className="mt-2 font-display text-lg font-bold text-white">{concept.title}</h3>
            <div className="mt-4 flex items-baseline justify-between">
              <span className="font-mono text-3xl font-extrabold text-white">{liveMastery}%</span>
              {answered && (
                <span
                  className={`font-mono text-sm font-extrabold ${
                    answered.nextMastery >= answered.prevMastery
                      ? "text-emerald-400"
                      : "text-rose-400"
                  }`}
                >
                  {answered.nextMastery - answered.prevMastery >= 0 ? "+" : ""}
                  {answered.nextMastery - answered.prevMastery}%
                </span>
              )}
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-950/80">
              <div
                style={{ width: `${Math.max(5, liveMastery)}%` }}
                className={`h-full rounded-full transition-all duration-700 ${
                  liveTier === "green"
                    ? "bg-emerald-400"
                    : liveTier === "amber"
                    ? "bg-amber-400"
                    : "bg-rose-500"
                }`}
              />
            </div>
          </div>

          {/* Up Next Queue Preview */}
          <div className="space-y-2 pt-2">
            <div className="font-mono text-[10px] font-bold uppercase text-slate-500">
              Up Next in Spaced-Rep Queue
            </div>
            {queue.items.slice(queueIdx + 1, queueIdx + 4).map((item) => {
              const c = deck.concepts.find((x) => x.id === item.conceptId);
              if (!c) return null;
              const eff = getEffectiveMastery(c, simDaysOffset).effective;
              return (
                <div
                  key={c.id}
                  className="elevated-card flex items-center justify-between rounded-xl border px-3 py-2 text-xs"
                >
                  <span className="truncate font-semibold text-slate-200">{c.title}</span>
                  <span
                    className={`ml-2 font-mono font-bold ${
                      eff >= 80
                        ? "text-emerald-400"
                        : eff >= 40
                        ? "text-amber-400"
                        : "text-rose-400"
                    }`}
                  >
                    {eff}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
