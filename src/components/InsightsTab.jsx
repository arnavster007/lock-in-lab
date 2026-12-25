import React, { useMemo } from "react";
import {
  Target,
  Flame,
  Snowflake,
  Award,
  Zap,
  ArrowRight,
  Dna,
  BarChart3,
  Gauge,
  HeartHandshake,
} from "lucide-react";
import {
  buildParentBriefing,
  getAvailableFreezes,
  getCalibrationRating,
  getDeckStats,
  getEffectiveMastery,
  getTier,
} from "../utils/state";

const DNA_ROWS = [
  { id: "keyword_gap", label: "Keyword Gap", color: "bg-indigo-400", text: "text-indigo-300" },
  { id: "concept_mixup", label: "Concept Mix-Up", color: "bg-amber-400", text: "text-amber-300" },
  { id: "lucky_guess", label: "Lucky Guess", color: "bg-cyan-400", text: "text-cyan-300" },
  { id: "time_pressure", label: "Time Pressure", color: "bg-rose-500", text: "text-rose-300" },
];

export default function InsightsTab({
  state,
  activeDeck,
  simDaysOffset,
  onQuizWeakest,
  onSelectDeck,
}) {
  const [showParentView, setShowParentView] = React.useState(false);
  const summary = useMemo(() => {
    let total = 0;
    let sum = 0;
    let red = 0;
    let amber = 0;
    let green = 0;
    let weakest = null;

    (state.decks || []).forEach((deck) => {
      (deck.concepts || []).forEach((c) => {
        total += 1;
        const m = getEffectiveMastery(c, simDaysOffset).effective;
        sum += m;
        const t = getTier(m);
        if (t === "red") red += 1;
        else if (t === "amber") amber += 1;
        else green += 1;
        if (!weakest || m < weakest.mastery) {
          weakest = { deck, concept: c, mastery: m };
        }
      });
    });

    return {
      overall: total ? Math.round(sum / total) : 0,
      total,
      red,
      amber,
      green,
      weakest,
    };
  }, [state.decks, simDaysOffset]);

  const freezes = getAvailableFreezes(state);
  const dna = state.mistakeDna || {};
  const dnaTotal = DNA_ROWS.reduce((acc, r) => acc + (dna[r.id] || 0), 0);
  const calibration = useMemo(() => getCalibrationRating(state.calibration), [state.calibration]);
  const parentBrief = useMemo(
    () => (activeDeck ? buildParentBriefing(activeDeck, simDaysOffset) : null),
    [activeDeck, simDaysOffset]
  );

  return (
    <div className="space-y-6 animate-float-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-cyan-300">
            Analytics, Metacognition &amp; Mistake DNA
          </span>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">Study Radar &amp; Insights</h1>
        </div>

        <button
          type="button"
          onClick={() => setShowParentView((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
            showParentView
              ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
              : "border-slate-700 bg-slate-900 text-slate-300 hover:border-emerald-400/50"
          }`}
        >
          <HeartHandshake className="h-4 w-4 text-emerald-400" />
          Parent / Carer Briefing: {showParentView ? "ON" : "OFF"}
        </button>
      </div>

      {/* 7. Zero-Jargon Parent/Carer Briefing (when toggled ON) */}
      {showParentView && parentBrief && (
        <section className="rounded-2xl border border-emerald-400/50 bg-emerald-500/10 p-5 space-y-4 animate-float-in">
          <div>
            <span className="font-mono text-[11px] font-extrabold uppercase text-emerald-300">
              Zero-Jargon Translator · For Parents &amp; Carers
            </span>
            <h2 className="mt-0.5 font-display text-xl font-bold text-white">
              3 Things to Ask Your Child Tonight
            </h2>
            <p className="mt-1 text-xs text-emerald-100">{parentBrief.shining}</p>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {parentBrief.askTonight.map((q, i) => (
              <div key={i} className="elevated-card rounded-xl border p-3.5 text-xs space-y-2">
                <div className="font-mono text-[10px] font-extrabold uppercase text-cyan-300">
                  Ask #{i + 1} · {q.topic}
                </div>
                <p className="font-bold text-white">&ldquo;{q.questionToAsk}&rdquo;</p>
                <p className="text-slate-300">
                  <strong className="text-emerald-300">Good answer sounds like:</strong>{" "}
                  {q.greatAnswerSoundsLike}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Overall Mastery"
          value={`${summary.overall}%`}
          sub={`${summary.green}/${summary.total} tiles mastered`}
          icon={Target}
          accent="text-emerald-400"
        />
        <KpiCard
          label="Total XP"
          value={state.xp.toLocaleString()}
          sub={`${state.totalAnswered} questions answered`}
          icon={Zap}
          accent="text-cyan-400"
        />
        <KpiCard
          label="Streak & Freezes"
          value={`${state.streak} 🔥`}
          sub={`${freezes} Freeze Shield(s) · Best: ${state.bestStreak}`}
          icon={Snowflake}
          accent="text-amber-400"
        />
        <KpiCard
          label="BlindSpots Crushed"
          value={`${state.blindSpotsCrushed}`}
          sub={`${summary.red} Red tiles remaining`}
          icon={Award}
          accent="text-rose-400"
        />
      </div>

      {/* 6. Confidence Calibration Score (Self-Awareness Meter) */}
      <section className="surface-card rounded-2xl border p-5 shadow-lg">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-cyan-300">
                <Gauge className="h-4 w-4" />
                Confidence Calibration Score (Metacognition)
              </span>
              <span
                className={`rounded-md border px-2.5 py-0.5 font-mono text-[11px] font-extrabold ${calibration.badgeClass}`}
              >
                {calibration.rating}
              </span>
            </div>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-300">
              {calibration.summary}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right font-mono text-[11px] text-slate-400">
              <div>
                Locked-In Acc:{" "}
                <strong className="text-emerald-400">{calibration.lockedAcc}%</strong>
              </div>
              <div>
                Guessing Acc:{" "}
                <strong className="text-amber-300">{calibration.guessingAcc}%</strong>
              </div>
            </div>
            <div className="flex h-16 w-16 flex-col items-center justify-center rounded-2xl border border-cyan-400/40 bg-slate-950 font-mono">
              <span className="text-xl font-extrabold text-cyan-300">{calibration.score}</span>
              <span className="text-[9px] uppercase text-slate-500">/100</span>
            </div>
          </div>
        </div>
      </section>

      {/* Next Best Action Recommendation */}
      {summary.weakest && (
        <section className="tile-red flex flex-col gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <span className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-rose-300">
              Next Best Action · {summary.weakest.deck.deck_title}
            </span>
            <h2 className="font-display text-xl font-bold text-white">
              Fix &ldquo;{summary.weakest.concept.title}&rdquo; ({summary.weakest.mastery}%)
            </h2>
            <p className="text-xs text-rose-100/90">
              <strong>Trap:</strong> {summary.weakest.concept.common_trap}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onQuizWeakest(summary.weakest.deck.id, summary.weakest.concept.id)
            }
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-5 py-3 text-xs font-extrabold text-slate-950 hover:bg-slate-200"
          >
            Drill Weakest Tile
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      )}

      {/* SVG Stacked Bar Chart + Mistake DNA */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* SVG Red/Amber/Green Stacked Bar Chart Across Decks (7 cols) */}
        <section className="surface-card lg:col-span-7 rounded-2xl border p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <BarChart3 className="h-4 w-4 text-cyan-400" />
              Mastery Stacked Bar Chart Across Decks
            </h3>
            <div className="flex gap-3 font-mono text-[11px] font-bold">
              <span className="text-emerald-400">■ Green</span>
              <span className="text-amber-400">■ Amber</span>
              <span className="text-rose-400">■ Red</span>
            </div>
          </div>

          <div className="space-y-4">
            {state.decks.map((d) => {
              const s = getDeckStats(d, simDaysOffset);
              const total = Math.max(1, s.total);
              const gW = (s.green / total) * 100;
              const aW = (s.amber / total) * 100;
              const rW = Math.max(0, 100 - gW - aW);

              return (
                <div
                  key={d.id}
                  onClick={() => onSelectDeck(d.id, true)}
                  className="elevated-card cursor-pointer rounded-xl border p-3.5 transition hover:border-cyan-400/50"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">
                      {d.deck_title}{" "}
                      <span className="ml-1 font-mono text-[10px] text-slate-400">
                        ({d.level})
                      </span>
                    </span>
                    <span className="font-mono font-extrabold text-cyan-300">{s.avg}%</span>
                  </div>

                  {/* Pure SVG Stacked Bar */}
                  <svg className="mt-2.5 h-3.5 w-full overflow-hidden rounded-full" viewBox="0 0 100 10" preserveAspectRatio="none">
                    <rect x="0" y="0" width="100" height="10" fill="#1e293b" />
                    {gW > 0 && <rect x="0" y="0" width={gW} height="10" fill="#34d399" />}
                    {aW > 0 && <rect x={gW} y="0" width={aW} height="10" fill="#fbbf24" />}
                    {rW > 0 && <rect x={gW + aW} y="0" width={rW} height="10" fill="#f43f5e" />}
                  </svg>

                  <div className="mt-1.5 flex justify-between font-mono text-[10px] text-slate-400">
                    <span>{s.green} Mastered</span>
                    <span>{s.amber} Shaky</span>
                    <span>{s.red} BlindSpots</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Mistake DNA Breakdown (5 cols) */}
        <section className="surface-card lg:col-span-5 rounded-2xl border p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <Dna className="h-4 w-4 text-rose-400" />
              Mistake DNA Breakdown
            </h3>
            <span className="font-mono text-xs text-slate-400">{dnaTotal} logged</span>
          </div>
          <p className="text-xs text-slate-400">
            Pinpoints the exact reason behind dropped marks and lucky guesses.
          </p>

          <div className="space-y-3.5 pt-1">
            {DNA_ROWS.map((row) => {
              const count = dna[row.id] || 0;
              const pct = dnaTotal ? Math.round((count / dnaTotal) * 100) : 0;
              return (
                <div key={row.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className={row.text}>{row.label}</span>
                    <span className="font-mono text-slate-200">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
                    <div
                      style={{ width: `${Math.max(count > 0 ? 8 : 0, pct)}%` }}
                      className={`h-full rounded-full transition-all duration-500 ${row.color}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

function KpiCard({ label, value, sub, icon: Icon, accent }) {
  return (
    <div className="surface-card rounded-2xl border p-4 shadow-md">
      <div className="flex items-center justify-between text-slate-400">
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider">{label}</span>
        <Icon className={`h-4 w-4 ${accent}`} />
      </div>
      <div className={`mt-2 font-mono text-2xl font-extrabold ${accent}`}>{value}</div>
      <div className="mt-0.5 text-xs text-slate-400">{sub}</div>
    </div>
  );
}
