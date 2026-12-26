import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  ArrowRight,
  Grid2X2,
  FileText,
  Volume2,
  Square,
  Sparkles,
} from "lucide-react";
import {
  buildPracticeQueue,
  getTier,
  speakWithVoiceSettings,
  stopSpeaking,
} from "../utils/state";

const LETTERS = ["A", "B", "C", "D"];

export default function BlitzTab({
  deck,
  focusConceptId,
  voiceSettings,
  onClearFocus,
  onAnswerSubmitted,
  onGoGrid,
  onOpenRevisionDoc,
}) {
  const initialQueue = useMemo(
    () => buildPracticeQueue(deck, { focusConceptId }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [deck?.id, focusConceptId]
  );

  const [queueIdx, setQueueIdx] = useState(0);
  const [answered, setAnswered] = useState(null); // { chosenIdx, isCorrect, nextMastery }
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    setQueueIdx(0);
    setAnswered(null);
    stopSpeaking();
    setSpeaking(false);
  }, [initialQueue]);

  useEffect(() => () => stopSpeaking(), []);

  const currentItem = initialQueue.items[queueIdx] || null;
  const concept = (deck?.concepts || []).find((c) => c.id === currentItem?.conceptId) || null;
  const question = concept?.questions?.[currentItem?.questionIndex] || null;

  function handlePickOption(optIndex) {
    if (!concept || !question || answered) return;
    stopSpeaking();
    setSpeaking(false);
    const isCorrect = optIndex === question.correct_index;
    const result = onAnswerSubmitted({
      deckId: deck.id,
      conceptId: concept.id,
      isCorrect,
    });
    setAnswered({
      chosenIdx: optIndex,
      isCorrect,
      nextMastery: result?.nextMastery ?? concept.mastery,
    });
  }

  function handleNext() {
    stopSpeaking();
    setSpeaking(false);
    setAnswered(null);
    setQueueIdx((i) => i + 1);
    if (focusConceptId) onClearFocus();
  }

  function handleListenQuestion() {
    if (!question) return;
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const text = answered
      ? answered.isCorrect
        ? `Great job! ${question.explanation}`
        : `Good try! Here is the trick to remember: ${question.explanation}`
      : `${concept.title}. ${question.prompt}`;
    setSpeaking(true);
    speakWithVoiceSettings(text, voiceSettings, { onEnd: () => setSpeaking(false) });
  }

  if (!deck) return null;

  if (!currentItem || !concept || !question) {
    return (
      <div className="surface-card mx-auto max-w-xl rounded-3xl border border-emerald-400/40 p-10 text-center space-y-5 animate-float-in">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300">
          <Sparkles className="h-7 w-7" />
        </div>
        <h2 className="font-display text-3xl font-bold text-white">Practice Round Complete!</h2>
        <p className="text-sm text-slate-300">
          Your Heatmap and Revision Document have been updated with your new scores.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onGoGrid}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-extrabold text-slate-950 hover:bg-cyan-300"
          >
            <Grid2X2 className="h-4 w-4" />
            See My Heatmap
          </button>
          <button
            type="button"
            onClick={onOpenRevisionDoc}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-5 py-3 text-sm font-bold text-emerald-200 hover:bg-emerald-500/25"
          >
            <FileText className="h-4 w-4" />
            Open Revision Doc
          </button>
        </div>
      </div>
    );
  }

  const liveMastery = answered ? answered.nextMastery : Math.round(concept.mastery || 0);
  const liveTier = getTier(liveMastery);

  return (
    <div className="mx-auto max-w-3xl space-y-5 animate-float-in">
      {/* Simple Progress Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono text-xs font-bold uppercase text-cyan-300">
            Question {queueIdx + 1} of {initialQueue.items.length} · Weakest Topics First
          </span>
          <div className="mt-0.5 font-display text-lg font-bold text-white">{concept.title}</div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 font-mono text-xs font-extrabold ${
              liveTier === "green"
                ? "bg-emerald-500/20 text-emerald-300"
                : liveTier === "amber"
                ? "bg-amber-500/20 text-amber-300"
                : "bg-rose-500/20 text-rose-300"
            }`}
          >
            Topic Score: {liveMastery}%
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
        </div>
      </div>

      {/* Question Card */}
      <div className="surface-card rounded-3xl border p-6 shadow-xl sm:p-8 space-y-6">
        <h2 className="font-display text-xl font-bold leading-snug text-white sm:text-2xl">
          {question.prompt}
        </h2>

        <div className="space-y-3">
          {question.options.map((opt, idx) => {
            let btnStyle =
              "border-slate-700 bg-slate-900/70 text-slate-100 hover:border-cyan-400/70 hover:bg-slate-800/80";
            if (answered) {
              if (idx === question.correct_index) {
                btnStyle = "border-emerald-400 bg-emerald-500/20 text-emerald-100";
              } else if (idx === answered.chosenIdx) {
                btnStyle = "border-rose-500 bg-rose-500/20 text-rose-100";
              } else {
                btnStyle = "border-slate-800 bg-slate-950/40 text-slate-500";
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={Boolean(answered)}
                onClick={() => handlePickOption(idx)}
                className={`flex w-full items-center gap-3.5 rounded-2xl border p-4 text-left text-sm font-semibold transition ${btnStyle}`}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-950/70 font-mono text-xs font-extrabold">
                  {LETTERS[idx]}
                </span>
                <span className="flex-1">{opt}</span>
                {answered && idx === question.correct_index && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                )}
                {answered && idx === answered.chosenIdx && !answered.isCorrect && (
                  <XCircle className="h-5 w-5 shrink-0 text-rose-400" />
                )}
              </button>
            );
          })}
        </div>

        {/* Friendly Feedback Box */}
        {answered && (
          <div
            className={`rounded-2xl border p-5 space-y-3 animate-float-in ${
              answered.isCorrect
                ? "border-emerald-400/50 bg-emerald-500/10"
                : "border-rose-400/50 bg-rose-500/10"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`font-display text-base font-bold ${
                  answered.isCorrect ? "text-emerald-300" : "text-rose-300"
                }`}
              >
                {answered.isCorrect
                  ? "Awesome! You nailed it!"
                  : "Not quite — here's the easy way to remember it:"}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-slate-100">{question.explanation}</p>
            <div className="pt-1">
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-cyan-300"
              >
                {queueIdx + 1 < initialQueue.items.length ? "Next Question" : "Finish Practice"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
