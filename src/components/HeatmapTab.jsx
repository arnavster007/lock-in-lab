import React, { useEffect, useMemo, useState } from "react";
import {
  Zap,
  FileText,
  Volume2,
  Square,
  X,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Video,
} from "lucide-react";
import {
  getDeckStats,
  getDefaultRegisterForLevel,
  getExplanationForLevel,
  getTier,
  speakWithVoiceSettings,
  stopSpeaking,
} from "../utils/state";
import RevisionVideoModal from "./RevisionVideoModal";

const FILTERS = [
  { id: "all", label: "All Topics", dot: "bg-slate-400" },
  { id: "red", label: "Needs Practice", dot: "bg-rose-500" },
  { id: "amber", label: "Almost There", dot: "bg-amber-400" },
  { id: "green", label: "Got It!", dot: "bg-emerald-400" },
];

export default function HeatmapTab({
  deck,
  level,
  voiceSettings,
  onStartPractice,
  onOpenRevisionDoc,
  onOpenVoiceSettings,
  onGoScan,
}) {
  const activeLevel = level || deck?.level || "High/GCSE";
  const [filter, setFilter] = useState("all");
  const [drawerId, setDrawerId] = useState(null);

  const stats = useMemo(() => getDeckStats(deck), [deck]);

  const filteredConcepts = useMemo(() => {
    const list = deck?.concepts || [];
    if (filter === "all") return list;
    return list.filter((c) => getTier(c.mastery) === filter);
  }, [deck, filter]);

  const drawerConcept = useMemo(
    () => (deck?.concepts || []).find((c) => c.id === drawerId) || null,
    [deck, drawerId]
  );

  if (!deck) {
    return (
      <div className="surface-card rounded-3xl border p-12 text-center space-y-4">
        <p className="text-base font-semibold text-slate-300">
          No study pack loaded yet — snap a photo of a test to start!
        </p>
        <button
          type="button"
          onClick={onGoScan}
          className="rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-extrabold text-slate-950"
        >
          Go to Scan Test
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-float-in">
      {/* Clear Summary Header Card */}
      <div className="surface-card rounded-3xl border p-6 shadow-xl space-y-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-cyan-300">
              {deck.subject} · {activeLevel}
            </span>
            <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
              {deck.deck_title}
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Tap any colored card to read or hear an easy explanation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onStartPractice(null)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
            >
              <Zap className="h-4 w-4" />
              {stats.red + stats.amber > 0
                ? `Practice ${stats.red + stats.amber} Weak Topics`
                : "Practice All Topics"}
            </button>

            <button
              type="button"
              onClick={onOpenRevisionDoc}
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-4 py-3 text-sm font-bold text-cyan-200 transition hover:bg-cyan-500/25"
            >
              <FileText className="h-4 w-4" />
              Revision Doc
            </button>
          </div>
        </div>

        {/* Simple Visual Traffic-Light Progress Bar */}
        <div className="elevated-card rounded-2xl border p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-300">Overall Readiness</span>
            <span className="font-mono text-xl font-extrabold text-cyan-300">{stats.avg}%</span>
          </div>
          <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-900">
            <div
              className="bg-emerald-400 transition-all duration-500"
              style={{ width: `${(stats.green / Math.max(1, stats.total)) * 100}%` }}
            />
            <div
              className="bg-amber-400 transition-all duration-500"
              style={{ width: `${(stats.amber / Math.max(1, stats.total)) * 100}%` }}
            />
            <div
              className="bg-rose-500 transition-all duration-500"
              style={{ width: `${(stats.red / Math.max(1, stats.total)) * 100}%` }}
            />
          </div>
          <div className="flex flex-wrap justify-between gap-2 text-xs font-bold">
            <span className="text-rose-400">{stats.red} Needs Practice</span>
            <span className="text-amber-300">{stats.amber} Almost There</span>
            <span className="text-emerald-400">{stats.green} Got It!</span>
          </div>
        </div>
      </div>

      {/* Simple Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const count =
            f.id === "all"
              ? stats.total
              : f.id === "red"
              ? stats.red
              : f.id === "amber"
              ? stats.amber
              : stats.green;
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold transition ${
                active
                  ? "border-cyan-400 bg-cyan-400 text-slate-950"
                  : "border-slate-700 bg-slate-900/80 text-slate-300 hover:border-slate-500"
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${f.dot}`} />
              {f.label}
              <span className="font-mono text-[11px] opacity-80">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Clean Traffic-Light Topic Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredConcepts.map((concept) => {
          const mastery = Math.max(0, Math.min(100, Number(concept.mastery) || 0));
          const tier = getTier(mastery);
          const cardClass =
            tier === "green" ? "tile-green" : tier === "amber" ? "tile-amber" : "tile-red";
          const badgeText =
            tier === "green" ? "Got It!" : tier === "amber" ? "Almost There" : "Needs Practice";
          const accentText =
            tier === "green"
              ? "text-emerald-300"
              : tier === "amber"
              ? "text-amber-300"
              : "text-rose-300";
          const barBg =
            tier === "green" ? "bg-emerald-400" : tier === "amber" ? "bg-amber-400" : "bg-rose-500";

          return (
            <button
              key={concept.id}
              type="button"
              onClick={() => setDrawerId(concept.id)}
              className={`group flex flex-col justify-between rounded-2xl border p-5 text-left transition duration-200 hover:-translate-y-0.5 ${cardClass}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-mono text-[11px] font-extrabold uppercase ${accentText}`}>
                    {badgeText}
                  </span>
                  <span className={`font-mono text-sm font-extrabold ${accentText}`}>
                    {mastery}%
                  </span>
                </div>

                <h3 className="mt-2 font-display text-lg font-bold text-white">
                  {concept.title}
                </h3>

                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-300">
                  {getExplanationForLevel(concept, activeLevel)}
                </p>
              </div>

              <div className="mt-4 space-y-2.5">
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-950/70">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barBg}`}
                    style={{ width: `${mastery}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-400 group-hover:text-white">
                  <span>Tap to learn &amp; listen</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Simple Study Drawer */}
      {drawerConcept && (
        <StudyCardDrawer
          deck={deck}
          level={activeLevel}
          concept={drawerConcept}
          voiceSettings={voiceSettings}
          onOpenVoiceSettings={onOpenVoiceSettings}
          onClose={() => setDrawerId(null)}
          onPractice={(id) => {
            setDrawerId(null);
            onStartPractice(id);
          }}
        />
      )}
    </div>
  );
}

function StudyCardDrawer({ deck, level, concept, voiceSettings, onOpenVoiceSettings, onClose, onPractice }) {
  const [register, setRegister] = useState(() => getDefaultRegisterForLevel(level));
  const [speaking, setSpeaking] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);

  useEffect(() => {
    setRegister(getDefaultRegisterForLevel(level));
  }, [level, concept?.id]);
  const mastery = Math.max(0, Math.min(100, Number(concept.mastery) || 0));
  const tier = getTier(mastery);

  useEffect(() => () => stopSpeaking(), []);

  function toggleListen() {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const explanation = concept[register] || concept.summary_standard;
    const spoken = `Okay, let's go through ${concept.title} together. ${explanation} Just watch out for one tricky mistake: ${concept.common_trap} Have a good revision session with me.`;
    setSpeaking(true);
    speakWithVoiceSettings(spoken, voiceSettings, { onEnd: () => setSpeaking(false) });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
      onClick={() => {
        stopSpeaking();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="surface-card flex h-full w-full max-w-md flex-col justify-between overflow-y-auto border-l p-6 shadow-2xl animate-float-in"
      >
        <div className="space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 font-mono text-[11px] font-extrabold uppercase ${
                  tier === "green"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : tier === "amber"
                    ? "bg-amber-500/20 text-amber-300"
                    : "bg-rose-500/20 text-rose-300"
                }`}
              >
                {tier === "green" && <CheckCircle2 className="h-3 w-3" />}
                {mastery}% ·{" "}
                {tier === "green" ? "Got It!" : tier === "amber" ? "Almost There" : "Needs Practice"}
              </span>
              <h2 className="mt-2 font-display text-2xl font-bold text-white">{concept.title}</h2>
            </div>

            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                onClose();
              }}
              aria-label="Close card"
              className="rounded-xl border border-slate-700 p-2 text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Easy / Normal / Exam Wording Toggle */}
          <div className="elevated-card rounded-2xl border p-4 space-y-3">
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              Choose How to Read It
            </div>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-950 p-1">
              {[
                { id: "summary_simple", label: "Super Easy" },
                { id: "summary_standard", label: "Normal" },
                { id: "summary_exam", label: "Exam Words" },
              ].map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRegister(r.id)}
                  className={`rounded-lg py-2 text-xs font-bold transition ${
                    register === r.id
                      ? "bg-cyan-400 text-slate-950"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <p className="text-sm leading-relaxed text-slate-100">
              {concept[register] || concept.summary_standard}
            </p>
          </div>

          {/* Watch Out Trap */}
          <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 font-mono text-[11px] font-extrabold uppercase text-rose-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              Watch Out For This Mistake
            </div>
            <p className="text-sm leading-relaxed text-rose-100">{concept.common_trap}</p>
          </div>

          {/* Sweet Voice Listen + Watch Video Buttons */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleListen}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl border py-3 text-sm font-bold transition ${
                  speaking
                    ? "border-rose-400 bg-rose-500/20 text-rose-200"
                    : "border-cyan-400/50 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25"
                }`}
              >
                {speaking ? <Square className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                {speaking ? "Stop Reading" : "Read This to Me"}
              </button>
              <button
                type="button"
                onClick={onOpenVoiceSettings}
                className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-3 text-xs font-bold text-slate-300 hover:border-cyan-400/50 hover:text-white"
              >
                Voice
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                setSpeaking(false);
                setVideoOpen(true);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-400/50 bg-indigo-500/15 py-2.5 text-sm font-bold text-indigo-200 transition hover:bg-indigo-500/25"
            >
              <Video className="h-4 w-4" />
              Watch Video Explanation
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onPractice(concept.id)}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 py-3.5 text-sm font-extrabold text-slate-950 transition hover:brightness-110"
        >
          Practice This Topic Now
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {videoOpen && (
        <RevisionVideoModal
          deck={deck}
          concept={concept}
          voiceSettings={voiceSettings}
          onClose={() => setVideoOpen(false)}
        />
      )}
    </div>
  );
}
