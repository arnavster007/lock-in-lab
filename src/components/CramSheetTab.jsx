import React, { useMemo, useState } from "react";
import {
  Copy,
  Check,
  Printer,
  RotateCcw,
  Megaphone,
  AlertTriangle,
  CheckCircle2,
  Volume2,
  Square,
  HeartHandshake,
} from "lucide-react";
import {
  buildCramMarkdown,
  buildParentBriefing,
  getEffectiveMastery,
  getTier,
  speakWithVoiceSettings,
} from "../utils/state";

export default function CramSheetTab({
  deck,
  voiceSettings,
  simDaysOffset,
  onOpenVoiceSettings,
  onResetDeckProgress,
}) {
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [parentMode, setParentMode] = useState(false);

  const reds = useMemo(
    () =>
      (deck?.concepts || [])
        .filter((c) => getTier(getEffectiveMastery(c, simDaysOffset).effective) === "red")
        .sort(
          (a, b) =>
            getEffectiveMastery(a, simDaysOffset).effective -
            getEffectiveMastery(b, simDaysOffset).effective
        ),
    [deck, simDaysOffset]
  );

  if (!deck) return null;

  async function handleCopyMarkdown() {
    const md = buildCramMarkdown(deck, simDaysOffset);
    try {
      await navigator.clipboard.writeText(md);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = md;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleAudioReadAll() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const script =
      reds.length > 0
        ? `HeatMapIQ Flash Cram for ${deck.deck_title}. ` +
          reds
            .map(
              (c, i) =>
                `BlindSpot ${i + 1}: ${c.title}. ${c.summary_standard}. Common trap: ${c.common_trap}.`
            )
            .join(" ")
        : `All concepts in ${deck.deck_title} are mastered! Quick recap: ${(deck.elevator_pitch || []).join(". ")}`;
    setSpeaking(true);
    speakWithVoiceSettings(script, voiceSettings, { onEnd: () => setSpeaking(false) });
  }

  return (
    <div className="space-y-6 animate-float-in">
      {/* Toolbar */}
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-rose-400">
            10-Minute Pre-Exam Export
          </span>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">
            One-Page Cram Sheet
          </h1>
          <p className="mt-0.5 text-xs text-slate-400">
            Automatically filters to ONLY your remaining Red BlindSpots ({reds.length}) + 60-Second
            Elevator Pitch.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {/* 7. Zero-Jargon Translator for Parents & Carers */}
          <button
            type="button"
            onClick={() => setParentMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
              parentMode
                ? "border-emerald-400 bg-emerald-400 text-slate-950"
                : "border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
            }`}
          >
            <HeartHandshake className="h-3.5 w-3.5" />
            {parentMode ? "Back to Student Cram Sheet" : "Parent / Carer Briefing"}
          </button>

          <button
            type="button"
            onClick={handleAudioReadAll}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
              speaking
                ? "border-rose-400 bg-rose-500/20 text-rose-200"
                : "border-cyan-400/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25"
            }`}
          >
            {speaking ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            {speaking ? "Stop Audio" : "Audio Flash-Cram"}
          </button>

          <button
            type="button"
            onClick={onOpenVoiceSettings}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-slate-300 hover:border-cyan-400/50 hover:text-white"
          >
            Voice
          </button>

          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-cyan-300"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied Markdown!" : "Copy as Markdown"}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-200 hover:bg-slate-800"
          >
            <Printer className="h-3.5 w-3.5" />
            Print View
          </button>

          <button
            type="button"
            onClick={() => onResetDeckProgress(deck.id)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Deck Progress
          </button>
        </div>
      </div>

      {/* Printable One-Page Sheet OR Zero-Jargon Parent/Carer Briefing */}
      {parentMode ? (() => {
        const brief = buildParentBriefing(deck, simDaysOffset);
        return (
          <article className="print-sheet surface-card rounded-2xl border border-emerald-400/40 p-6 shadow-xl sm:p-8 space-y-6 animate-float-in">
            <div className="border-b border-slate-800 pb-4">
              <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-emerald-400">
                ZERO-JARGON PARENT &amp; CARER BRIEFING · NO SUBJECT EXPERTISE NEEDED
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">{brief.headline}</h2>
              <p className="mt-1.5 text-sm text-emerald-200">{brief.shining}</p>
            </div>

            <div className="space-y-4">
              <h3 className="font-mono text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                3 Things to Ask Your Child Tonight (Dinner-Table Check-In)
              </h3>
              <div className="grid gap-4 md:grid-cols-3">
                {brief.askTonight.map((item, idx) => (
                  <div
                    key={idx}
                    className="print-card elevated-card rounded-2xl border border-emerald-400/30 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] font-extrabold text-emerald-300">
                      <span>QUESTION #{idx + 1}</span>
                      <span>{item.mastery}%</span>
                    </div>
                    <h4 className="font-display text-base font-bold text-white">{item.topic}</h4>
                    <p className="text-xs font-semibold leading-relaxed text-cyan-100">
                      &ldquo;{item.questionToAsk}&rdquo;
                    </p>
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-100">
                      <strong className="block font-mono text-[10px] uppercase text-emerald-300">
                        What a great answer sounds like:
                      </strong>
                      <span className="mt-1 block leading-relaxed">
                        {item.greatAnswerSoundsLike}
                      </span>
                    </div>
                    <p className="text-[11px] text-rose-200">
                      <strong>Common slip-up:</strong> {item.watchOutFor}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </article>
        );
      })() : (
      <article className="print-sheet surface-card rounded-2xl border p-6 shadow-xl sm:p-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-slate-800 pb-4">
          <div>
            <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-cyan-400">
              HEATMAP.IQ CRAM SHEET · {deck.subject} · {deck.level}
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">{deck.deck_title}</h2>
          </div>
          <span className="font-mono text-xs text-slate-400">
            {reds.length} Red BlindSpot(s) remaining
          </span>
        </div>

        {/* 60-Second Elevator Pitch Box */}
        {(deck.elevator_pitch || []).length > 0 && (
          <section className="print-card rounded-2xl border border-amber-400/40 bg-amber-500/10 p-5">
            <div className="flex items-center gap-2 font-mono text-xs font-extrabold uppercase tracking-wider text-amber-300">
              <Megaphone className="h-4 w-4" />
              60-Second Elevator Pitch (Read Walking Into Exam)
            </div>
            <ol className="mt-3 space-y-2 text-sm text-amber-50">
              {deck.elevator_pitch.map((bullet, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-amber-400 font-mono text-[10px] font-extrabold text-slate-950">
                    {idx + 1}
                  </span>
                  <span>{bullet}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* Remaining Red BlindSpots */}
        {reds.length === 0 ? (
          <div className="py-12 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
            <h3 className="mt-3 font-display text-xl font-bold text-white">
              Zero Red BlindSpots Remaining!
            </h3>
            <p className="mt-1 text-sm text-slate-400">
              Every single tile in this deck is Amber or Green. You&apos;re in great shape!
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {reds.map((c, idx) => {
              const eff = getEffectiveMastery(c, simDaysOffset).effective;
              return (
                <div
                  key={c.id}
                  className="print-card elevated-card rounded-2xl border border-rose-500/40 p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between font-mono text-xs font-bold">
                    <span className="text-rose-400">#{idx + 1} BLINDSPOT</span>
                    <span className="text-rose-300">{eff}%</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-white">{c.title}</h3>
                  <p className="text-xs leading-relaxed text-slate-300">{c.summary_standard}</p>
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                    <strong className="inline-flex items-center gap-1 uppercase text-rose-300">
                      <AlertTriangle className="h-3.5 w-3.5" /> Trap:
                    </strong>{" "}
                    {c.common_trap}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </article>
      )}
    </div>
  );
}
