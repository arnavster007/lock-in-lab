import React, { useEffect, useMemo, useState } from "react";
import {
  Copy,
  Check,
  Printer,
  Volume2,
  Square,
  Download,
  AlertTriangle,
  CheckCircle2,
  Megaphone,
  Image as ImageIcon,
  Video,
} from "lucide-react";
import {
  buildRevisionMarkdown,
  getExplanationForLevel,
  getTier,
  speakWithVoiceSettings,
  stopSpeaking,
} from "../utils/state";
import RevisionVideoModal from "./RevisionVideoModal";

export default function CramSheetTab({
  deck,
  level,
  voiceSettings,
  onOpenVoiceSettings,
}) {
  const activeLevel = level || deck?.level || "High/GCSE";
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [includeAll, setIncludeAll] = useState(false);
  const [showPhoto, setShowPhoto] = useState(false);
  const [videoTarget, setVideoTarget] = useState(null); // null | { concept: object | null }

  useEffect(() => () => stopSpeaking(), []);

  const weakTopics = useMemo(
    () =>
      (deck?.concepts || [])
        .filter((c) => getTier(c.mastery) !== "green")
        .sort((a, b) => (a.mastery || 0) - (b.mastery || 0)),
    [deck]
  );

  const masteredTopics = useMemo(
    () => (deck?.concepts || []).filter((c) => getTier(c.mastery) === "green"),
    [deck]
  );

  if (!deck) return null;

  function handleCopyDoc() {
    const md = buildRevisionMarkdown(deck, { includeMastered: includeAll });
    navigator.clipboard?.writeText(md).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleDownloadDoc() {
    const md = buildRevisionMarkdown(deck, { includeMastered: includeAll });
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeName = (deck.deck_title || "revision-doc")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    a.href = url;
    a.download = `${safeName}-revision-doc.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleListenAll() {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const items = includeAll ? deck.concepts : weakTopics;
    const script =
      items.length > 0
        ? `Okay, let's revise ${deck.deck_title} together. ` +
          items
            .map(
              (c) =>
                `${c.title}. ${c.summary_simple || c.summary_standard} Just watch out for this mistake: ${c.common_trap}`
            )
            .join(" ") +
          " Thank you so much, and have a good revision session with me."
        : `You have mastered every topic in ${deck.deck_title}! Here are your main points to remember. ${(deck.elevator_pitch || []).join(" ")} Have a good revision session with me.`;
    setSpeaking(true);
    speakWithVoiceSettings(script, voiceSettings, { onEnd: () => setSpeaking(false) });
  }

  const displayedWeak = weakTopics;

  return (
    <div className="space-y-6 animate-float-in">
      {/* Simple Clean Toolbar */}
      <div className="no-print flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-400">
            Ready-to-Print Study Guide
          </span>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">Revision Document</h1>
          <p className="mt-1 text-xs text-slate-400">
            Generated automatically from your test or notes — print it, download it, or listen along.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              setSpeaking(false);
              setVideoTarget({ concept: null });
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-400 via-cyan-400 to-emerald-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-md hover:brightness-110"
          >
            <Video className="h-3.5 w-3.5" />
            Watch Video
          </button>

          <button
            type="button"
            onClick={handleListenAll}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-bold transition ${
              speaking
                ? "border-rose-400 bg-rose-500/20 text-rose-200"
                : "border-cyan-400/50 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25"
            }`}
          >
            {speaking ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            {speaking ? "Stop Reading" : "Listen Aloud"}
          </button>

          <button
            type="button"
            onClick={onOpenVoiceSettings}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-xs font-bold text-slate-300 hover:border-cyan-400/50 hover:text-white"
          >
            Voice
          </button>

          <button
            type="button"
            onClick={handleDownloadDoc}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 hover:brightness-110"
          >
            <Download className="h-3.5 w-3.5" />
            Download Doc
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-800"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF
          </button>

          <button
            type="button"
            onClick={handleCopyDoc}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-slate-300 hover:text-white"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
      </div>

      {/* Mode Switch + Optional Source Test Photo Toggle */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-slate-700 bg-slate-900 p-1">
          <button
            type="button"
            onClick={() => setIncludeAll(false)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              !includeAll ? "bg-cyan-400 text-slate-950" : "text-slate-400 hover:text-white"
            }`}
          >
            Focus on Weak Topics ({weakTopics.length})
          </button>
          <button
            type="button"
            onClick={() => setIncludeAll(true)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              includeAll ? "bg-cyan-400 text-slate-950" : "text-slate-400 hover:text-white"
            }`}
          >
            Full Document ({deck.concepts.length})
          </button>
        </div>

        {deck.photoPreview && (
          <button
            type="button"
            onClick={() => setShowPhoto((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/20"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            {showPhoto ? "Hide Scanned Test Photo" : "View Scanned Test Photo"}
          </button>
        )}
      </div>

      {showPhoto && deck.photoPreview && (
        <div className="no-print surface-card overflow-hidden rounded-2xl border p-4 animate-float-in">
          <img
            src={deck.photoPreview}
            alt="Scanned test paper"
            className="mx-auto max-h-80 rounded-xl object-contain"
          />
        </div>
      )}

      {/* Printable Revision Document */}
      <article className="print-sheet surface-card rounded-3xl border p-6 shadow-xl sm:p-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-slate-800 pb-4">
          <div>
            <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-cyan-400">
              LOCKIN LAB REVISION DOCUMENT · {deck.subject} · {activeLevel}
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">{deck.deck_title}</h2>
          </div>
          <span className="font-mono text-xs text-slate-400">
            {weakTopics.length} weak topic(s) to fix
          </span>
        </div>

        {/* Top Things to Remember */}
        {(deck.elevator_pitch || []).length > 0 && (
          <section className="print-card rounded-2xl border border-amber-400/40 bg-amber-500/10 p-5">
            <div className="flex items-center gap-2 font-mono text-xs font-extrabold uppercase tracking-wider text-amber-300">
              <Megaphone className="h-4 w-4" />
              Top Things to Remember Before Your Test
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

        {/* Weak Topics Cards */}
        {displayedWeak.length === 0 ? (
          <div className="py-10 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
            <h3 className="mt-3 font-display text-xl font-bold text-white">
              You Know Every Topic!
            </h3>
            <p className="mt-1 text-sm text-slate-400">
              Switch to &ldquo;Full Document&rdquo; above if you want to review everything again.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <h3 className="font-mono text-xs font-extrabold uppercase tracking-wider text-rose-300">
              Topics to Practise First
            </h3>
            <div className="grid gap-4 md:grid-cols-2">
              {displayedWeak.map((c, idx) => {
                const m = Math.round(c.mastery || 0);
                const isRed = getTier(m) === "red";
                return (
                  <div
                    key={c.id}
                    className={`print-card elevated-card rounded-2xl border p-4 space-y-2.5 ${
                      isRed ? "border-rose-500/40" : "border-amber-400/40"
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-xs font-bold">
                      <span className={isRed ? "text-rose-400" : "text-amber-300"}>
                        #{idx + 1} {isRed ? "NEEDS PRACTICE" : "ALMOST THERE"}
                      </span>
                      <span className={isRed ? "text-rose-300" : "text-amber-200"}>{m}%</span>
                    </div>
                    <h4 className="font-display text-lg font-bold text-white">{c.title}</h4>
                    <p className="text-xs leading-relaxed text-slate-200">
                      {getExplanationForLevel(c, activeLevel)}
                    </p>
                    {activeLevel !== "High/GCSE" && (
                      <p className="text-xs leading-relaxed text-slate-400">{c.summary_standard}</p>
                    )}
                    <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                      <strong className="inline-flex items-center gap-1 uppercase text-rose-300">
                        <AlertTriangle className="h-3.5 w-3.5" /> Watch out:
                      </strong>{" "}
                      {c.common_trap}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        stopSpeaking();
                        setSpeaking(false);
                        setVideoTarget({ concept: c });
                      }}
                      className="no-print inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/20"
                    >
                      <Video className="h-3.5 w-3.5" />
                      Watch Video Explanation
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Mastered Topics Recap (when Full Document is toggled) */}
        {includeAll && masteredTopics.length > 0 && (
          <div className="space-y-3 border-t border-slate-800 pt-5">
            <h3 className="font-mono text-xs font-extrabold uppercase tracking-wider text-emerald-300">
              Topics You Already Know ({masteredTopics.length})
            </h3>
            <div className="grid gap-3 md:grid-cols-2">
              {masteredTopics.map((c) => (
                <div
                  key={c.id}
                  className="print-card elevated-card rounded-2xl border border-emerald-500/30 p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between font-mono text-xs font-bold text-emerald-300">
                    <span>GOT IT!</span>
                    <span>{Math.round(c.mastery || 0)}%</span>
                  </div>
                  <h4 className="font-display text-base font-bold text-white">{c.title}</h4>
                  <p className="text-xs leading-relaxed text-slate-300">{c.summary_standard}</p>
                  <button
                    type="button"
                    onClick={() => {
                      stopSpeaking();
                      setSpeaking(false);
                      setVideoTarget({ concept: c });
                    }}
                    className="no-print inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/20"
                  >
                    <Video className="h-3.5 w-3.5" />
                    Watch Video
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </article>

      {videoTarget && (
        <RevisionVideoModal
          deck={deck}
          concept={videoTarget.concept}
          voiceSettings={voiceSettings}
          onClose={() => setVideoTarget(null)}
        />
      )}
    </div>
  );
}
