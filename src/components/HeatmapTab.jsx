import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Crown,
  GitBranch,
  Snowflake,
  Volume2,
  Square,
  X,
  Zap,
  ArrowRight,
  ShieldAlert,
  Sparkles,
  Lock,
  CloudLightning,
  CloudFog,
  Sun,
} from "lucide-react";
import {
  buildWeatherForecast,
  getBlockedPrereqs,
  getDeckStats,
  getDependentsMap,
  getEffectiveMastery,
  getTier,
  speakWithVoiceSettings,
} from "../utils/state";

const FILTERS = [
  { id: "all", label: "All", dot: "bg-slate-400" },
  { id: "red", label: "Red BlindSpots", dot: "bg-rose-500" },
  { id: "amber", label: "Amber Shaky", dot: "bg-amber-400" },
  { id: "green", label: "Green Mastered", dot: "bg-emerald-400" },
];

const REGISTER_TABS = [
  { id: "summary_simple", label: "Simple Analogy" },
  { id: "summary_standard", label: "Standard" },
  { id: "summary_exam", label: "Top-Mark / Exam-Speak" },
];

export default function HeatmapTab({
  deck,
  voiceSettings,
  simDaysOffset,
  onSetSimDaysOffset,
  recentlyLeveledId,
  onOpenVoiceSettings,
  onQuizTile,
  onStartBlitz,
}) {
  const [filter, setFilter] = useState("all");
  const [gravityOn, setGravityOn] = useState(true);
  const [hoveredRedId, setHoveredRedId] = useState(null);
  const [selectedId, setSelectedId] = useState(null);

  const stats = useMemo(() => getDeckStats(deck, simDaysOffset), [deck, simDaysOffset]);
  const dependentsMap = useMemo(() => getDependentsMap(deck), [deck]);
  const forecast = useMemo(() => buildWeatherForecast(deck, simDaysOffset), [deck, simDaysOffset]);

  const filtered = useMemo(() => {
    const list = deck?.concepts || [];
    if (filter === "all") return list;
    return list.filter(
      (c) => getTier(getEffectiveMastery(c, simDaysOffset).effective) === filter
    );
  }, [deck, filter, simDaysOffset]);

  const selectedConcept = useMemo(
    () => (deck?.concepts || []).find((c) => c.id === selectedId) || null,
    [deck, selectedId]
  );

  // Keyboard shortcut: Space opens/closes the active or first Red tile Quick-Fix Drawer
  useEffect(() => {
    function onKey(e) {
      if (
        e.target.tagName === "INPUT" ||
        e.target.tagName === "TEXTAREA" ||
        e.target.tagName === "SELECT"
      ) {
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        if (selectedId) {
          setSelectedId(null);
        } else {
          const list = deck?.concepts || [];
          const firstRed =
            list.find((c) => getTier(getEffectiveMastery(c, simDaysOffset).effective) === "red") ||
            list[0];
          if (firstRed) setSelectedId(firstRed.id);
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId, deck, simDaysOffset]);

  if (!deck) return null;

  const dominoIds = gravityOn && hoveredRedId ? dependentsMap[hoveredRedId] || [] : [];
  const hoveredRedConcept = (deck.concepts || []).find((c) => c.id === hoveredRedId);

  return (
    <div className="space-y-6 animate-float-in">
      {/* Top Deck Hero & Action Strip */}
      <div className="surface-card rounded-2xl border p-5 shadow-xl space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-cyan-300">
              <span>{deck.subject}</span>
              <span>·</span>
              <span>{deck.level}</span>
              {stats.gold > 0 && (
                <span className="inline-flex items-center gap-1 rounded bg-amber-400/20 px-2 py-0.5 text-amber-300">
                  <Crown className="h-3 w-3" /> {stats.gold} Gold Boss-Cleared
                </span>
              )}
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
              {deck.deck_title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setGravityOn((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition ${
                gravityOn
                  ? "border-rose-400/60 bg-rose-500/15 text-rose-200"
                  : "border-slate-700 bg-slate-900 text-slate-400"
              }`}
            >
              <GitBranch className="h-4 w-4" />
              Knowledge Gravity: {gravityOn ? "ON" : "OFF"}
            </button>

            <button
              type="button"
              onClick={onStartBlitz}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
            >
              <Zap className="h-4 w-4" />
              Blitz {stats.red + stats.amber > 0 ? `${stats.red + stats.amber} Weak Tiles` : "Review"}
            </button>
          </div>
        </div>

        {/* Time-Travel Decay Slider + Mastery Progress Bar */}
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="elevated-card lg:col-span-7 rounded-xl border p-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-cyan-300">
                <Snowflake className="h-3.5 w-3.5" />
                Time-Travel Decay Slider
              </span>
              <span className="font-mono text-xs font-extrabold text-white">
                {simDaysOffset === 0
                  ? "Today"
                  : simDaysOffset >= 14
                  ? "Exam Day (+14d)"
                  : `+${simDaysOffset} Days`}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="14"
              step="1"
              value={simDaysOffset}
              onChange={(e) => onSetSimDaysOffset(Number(e.target.value))}
              aria-label="Time-Travel Decay Slider"
              className="mt-2.5 w-full cursor-pointer accent-cyan-400"
            />
            <div className="mt-1 flex justify-between font-mono text-[10px] font-bold">
              {[
                { d: 0, label: "Today" },
                { d: 3, label: "+3 Days" },
                { d: 7, label: "+7 Days" },
                { d: 14, label: "Exam Day" },
              ].map((s) => (
                <button
                  key={s.d}
                  type="button"
                  onClick={() => onSetSimDaysOffset(s.d)}
                  className={`rounded px-2 py-0.5 transition ${
                    simDaysOffset === s.d
                      ? "bg-cyan-400 text-slate-950"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="elevated-card lg:col-span-5 flex flex-col justify-between rounded-xl border p-4">
            <div className="flex items-baseline justify-between">
              <span className="font-mono text-[11px] font-bold uppercase text-slate-400">
                Live Mastery
              </span>
              <span className="font-mono text-2xl font-extrabold text-emerald-400">
                {stats.avg}%
              </span>
            </div>
            <div className="my-2 flex h-3 overflow-hidden rounded-full bg-slate-800">
              {stats.green > 0 && (
                <div
                  style={{ width: `${(stats.green / stats.total) * 100}%` }}
                  className="bg-emerald-400 transition-all duration-500"
                />
              )}
              {stats.amber > 0 && (
                <div
                  style={{ width: `${(stats.amber / stats.total) * 100}%` }}
                  className="bg-amber-400 transition-all duration-500"
                />
              )}
              {stats.red > 0 && (
                <div
                  style={{ width: `${(stats.red / stats.total) * 100}%` }}
                  className="bg-rose-500 transition-all duration-500"
                />
              )}
            </div>
            <div className="flex justify-between font-mono text-[11px] font-bold">
              <span className="text-rose-400">{stats.red} Red</span>
              <span className="text-amber-400">{stats.amber} Amber</span>
              <span className="text-emerald-400">{stats.green} Green</span>
            </div>
          </div>
        </div>

        {/* 4. Exam-Day Weather Forecast 3-Day Outlook Widget */}
        {forecast.length > 0 && (
          <div className="grid gap-2.5 md:grid-cols-3">
            {forecast.map((f) => {
              const Icon =
                f.weather === "storm"
                  ? CloudLightning
                  : f.weather === "amber"
                  ? CloudFog
                  : Sun;
              const style =
                f.weather === "storm"
                  ? "border-rose-500/40 bg-rose-500/10 text-rose-200"
                  : f.weather === "amber"
                  ? "border-amber-400/40 bg-amber-500/10 text-amber-200"
                  : "border-emerald-400/40 bg-emerald-500/10 text-emerald-200";
              return (
                <button
                  key={f.label}
                  type="button"
                  onClick={() => f.topRiskId && setSelectedId(f.topRiskId)}
                  className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition hover:brightness-110 ${style}`}
                >
                  <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-extrabold uppercase opacity-80">
                      <span>{f.label}</span>
                      <span>·</span>
                      <span>{f.headline}</span>
                    </div>
                    <p className="mt-0.5 text-xs leading-snug text-white/90">{f.detail}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Live Domino Dependency Warning when hovering a Red Tile */}
        {gravityOn && hoveredRedConcept && dominoIds.length > 0 && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/60 bg-rose-500/15 px-4 py-2.5 text-xs font-semibold text-rose-100 animate-float-in">
            <GitBranch className="h-4 w-4 shrink-0 text-rose-400" />
            <span>
              <strong>Knowledge Gravity:</strong> Leaving{" "}
              <span className="underline">{hoveredRedConcept.title}</span> Red puts{" "}
              <strong>{dominoIds.length}</strong> dependent topic(s) at domino-failure risk!
            </span>
          </div>
        )}
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const count = f.id === "all" ? stats.total : stats[f.id];
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? "border-cyan-400 bg-cyan-400 text-slate-950"
                    : "surface-card text-slate-300 hover:border-slate-500"
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${f.dot}`} />
                {f.label}
                <span className="font-mono opacity-80">{count}</span>
              </button>
            );
          })}
        </div>

        <span className="font-mono text-[11px] text-slate-400">
          Click any tile or press <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-white">Space</kbd> for Quick-Fix Drawer
        </span>
      </div>

      {/* Interactive Color-Coded Heatmap Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {filtered.map((concept) => {
          const { effective, decay } = getEffectiveMastery(concept, simDaysOffset);
          const tier = getTier(effective);
          const blockedBy = getBlockedPrereqs(concept, deck, simDaysOffset);
          const isBlocked = blockedBy.length > 0 && tier !== "green";
          const isGold = concept.bossCleared && tier === "green" && decay === 0;
          const isDanger = concept.dangerBlindSpot && tier === "red";
          const isDomino = dominoIds.includes(concept.id);
          const isLeveled = concept.id === recentlyLeveledId;

          const cardClass = isGold
            ? "tile-gold"
            : isDanger
            ? "tile-danger"
            : tier === "green"
            ? "tile-green"
            : tier === "amber"
            ? "tile-amber"
            : "tile-red";

          const badgeText = isGold
            ? "Gold Boss-Cleared"
            : isDanger
            ? "Danger BlindSpot"
            : decay > 0
            ? `Cooled -${decay}%`
            : tier === "green"
            ? "Locked In"
            : tier === "amber"
            ? "Shaky"
            : "BlindSpot";

          const accentText = isGold
            ? "text-amber-300"
            : tier === "green"
            ? "text-emerald-400"
            : tier === "amber"
            ? "text-amber-400"
            : "text-rose-400";

          const barBg = isGold
            ? "bg-amber-400"
            : tier === "green"
            ? "bg-emerald-400"
            : tier === "amber"
            ? "bg-amber-400"
            : "bg-rose-500";

          return (
            <button
              key={concept.id}
              type="button"
              onClick={() => setSelectedId(concept.id)}
              onMouseEnter={() => {
                if (tier === "red") setHoveredRedId(concept.id);
              }}
              onMouseLeave={() => {
                if (hoveredRedId === concept.id) setHoveredRedId(null);
              }}
              className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-500 hover:-translate-y-1 ${cardClass} ${
                isLeveled ? "animate-level-pulse" : ""
              } ${isDomino ? "ring-2 ring-rose-400 ring-offset-2 ring-offset-slate-950" : ""}`}
            >
              <div>
                {isDomino && (
                  <div className="mb-2 inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                    <GitBranch className="h-3 w-3" />
                    At Risk ← {hoveredRedConcept?.title}
                  </div>
                )}

                {/* 2. Prerequisite Blocker (Locked-Tile Physics) */}
                {isBlocked && !isDomino && (
                  <div className="mb-2 inline-flex items-center gap-1 rounded-md border border-rose-400/50 bg-slate-950/85 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-300">
                    <Lock className="h-3 w-3 shrink-0" />
                    Fix Foundation First: {blockedBy[0].title}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <span className={`inline-flex items-center gap-1 font-mono text-[10px] font-extrabold uppercase ${accentText}`}>
                    {isGold ? (
                      <Crown className="h-3.5 w-3.5" />
                    ) : isDanger ? (
                      <ShieldAlert className="h-3.5 w-3.5" />
                    ) : decay > 0 ? (
                      <Snowflake className="h-3 w-3 text-cyan-300" />
                    ) : null}
                    {badgeText}
                  </span>
                  {concept.depends_on?.length > 0 && (
                    <span className="font-mono text-[10px] text-slate-400">
                      {concept.depends_on.length} dep
                    </span>
                  )}
                </div>

                <h3 className="mt-2.5 font-display text-base font-bold leading-snug text-white">
                  {concept.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-300/80">
                  {concept.summary_standard}
                </p>
              </div>

              <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
                <div className="flex items-baseline justify-between">
                  <span className={`font-mono text-2xl font-extrabold ${accentText}`}>
                    {effective}%
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400 group-hover:text-white">
                    Quick-Fix →
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-900/90">
                  <div
                    style={{ width: `${Math.max(5, effective)}%` }}
                    className={`h-full rounded-full transition-all duration-700 ${barBg}`}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Quick-Fix Drawer */}
      {selectedConcept && (
        <QuickFixDrawer
          concept={selectedConcept}
          voiceSettings={voiceSettings}
          blockedBy={getBlockedPrereqs(selectedConcept, deck, simDaysOffset)}
          simDaysOffset={simDaysOffset}
          onOpenVoiceSettings={onOpenVoiceSettings}
          onJumpToConcept={(id) => setSelectedId(id)}
          onClose={() => setSelectedId(null)}
          onQuiz={() => {
            const id = selectedConcept.id;
            setSelectedId(null);
            onQuizTile(id);
          }}
        />
      )}
    </div>
  );
}

function QuickFixDrawer({
  concept,
  voiceSettings,
  blockedBy = [],
  simDaysOffset,
  onOpenVoiceSettings,
  onJumpToConcept,
  onClose,
  onQuiz,
}) {
  const [register, setRegister] = useState("summary_standard");
  const [speaking, setSpeaking] = useState(false);
  const { effective, decay } = getEffectiveMastery(concept, simDaysOffset);
  const tier = getTier(effective);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function toggleAudioCram() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    speakWithVoiceSettings(
      `${concept.title}. ${concept[register] || concept.summary_standard}. Watch out for the common trap: ${concept.common_trap}`,
      voiceSettings,
      { onEnd: () => setSpeaking(false) }
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
      onClick={onClose}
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
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-0.5 font-mono text-[11px] font-extrabold uppercase ${
                  concept.bossCleared && tier === "green"
                    ? "bg-amber-400/20 text-amber-300"
                    : tier === "green"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : tier === "amber"
                    ? "bg-amber-500/20 text-amber-300"
                    : "bg-rose-500/20 text-rose-300"
                }`}
              >
                {effective}% Mastery {decay > 0 ? `(Cooled -${decay}%)` : ""}
              </span>
              <h2 className="mt-2 font-display text-2xl font-bold text-white">{concept.title}</h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="rounded-xl border border-slate-700 p-2 text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Prerequisite Blocker Nudge inside Drawer */}
          {blockedBy.length > 0 && (
            <div className="rounded-2xl border border-rose-500/50 bg-rose-500/15 p-3.5 text-xs text-rose-100 space-y-2">
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-extrabold uppercase text-rose-300">
                <Lock className="h-3.5 w-3.5" />
                Prerequisite Blocker — Fix Foundation First
              </div>
              <p className="leading-relaxed">
                This topic depends on <strong>{blockedBy.map((b) => b.title).join(", ")}</strong>,
                which is still Coral Red. Master the foundation first so this clicks effortlessly!
              </p>
              <button
                type="button"
                onClick={() => onJumpToConcept(blockedBy[0].id)}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-500 px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-rose-400"
              >
                Jump to {blockedBy[0].title} →
              </button>
            </div>
          )}

          {/* Level-Aware Explanation Switcher */}
          <div className="elevated-card rounded-2xl border p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-cyan-300">
                <Sparkles className="h-3.5 w-3.5" /> Explanation Register
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-950 p-1">
              {REGISTER_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setRegister(t.id)}
                  className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
                    register === t.id
                      ? "bg-cyan-400 text-slate-950"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {t.label.split(" ")[0]}
                </button>
              ))}
            </div>

            <p className="text-sm leading-relaxed text-slate-100">
              {concept[register] || concept.summary_standard}
            </p>
          </div>

          {/* Common Trap */}
          <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4">
            <div className="flex items-center gap-1.5 font-mono text-[11px] font-extrabold uppercase text-rose-300">
              <AlertTriangle className="h-4 w-4" />
              Common Trap
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-rose-100">{concept.common_trap}</p>
          </div>

          {/* Audio Flash-Cram Button + Voice Settings */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={toggleAudioCram}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold transition ${
                speaking
                  ? "border-rose-400 bg-rose-500/20 text-rose-200"
                  : "border-cyan-400/40 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20"
              }`}
            >
              {speaking ? <Square className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              {speaking ? "Stop Audio Flash-Cram" : "Audio Flash-Cram (Listen Now)"}
            </button>
            <button
              type="button"
              onClick={onOpenVoiceSettings}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-bold text-slate-300 hover:border-cyan-400/50 hover:text-white"
              title="Customize narrator voice, speed & pitch"
            >
              Voice
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onQuiz}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-5 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg hover:brightness-110"
        >
          Quiz This Tile
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
