import React, { useEffect, useMemo, useState } from "react";
import {
  Wind,
  Heart,
  Sparkles,
  RefreshCw,
  MessageCircleHeart,
  Send,
  Play,
  Square,
  CheckCircle2,
  Loader2,
  Pin,
} from "lucide-react";
import { askCalmCoach, getSavedApiKey } from "../services/gemini";
import { getDeckStats, getEffectiveMastery, getTier } from "../utils/state";

const BREATH_PHASES = [
  { label: "Inhale Slowly", cue: "Breathe in through your nose", scale: "scale-125", glow: "rgba(134, 239, 172, 0.35)" },
  { label: "Hold Gently", cue: "Keep your shoulders relaxed", scale: "scale-125", glow: "rgba(165, 180, 252, 0.35)" },
  { label: "Exhale Smoothly", cue: "Let the tension drop out", scale: "scale-90", glow: "rgba(134, 239, 172, 0.18)" },
  { label: "Hold & Reset", cue: "Notice the quiet stillness", scale: "scale-90", glow: "rgba(165, 180, 252, 0.18)" },
];

const QUICK_STRESSORS = [
  {
    id: "blanked",
    label: "I blanked out on a question",
    title: "Resetting a Mental Blank in 20 Seconds",
    byLevel: {
      Primary: [
        "Take one big slow breath — your brain didn't lose the answer, it's just hiding behind nerves.",
        "Put a tiny star next to the question, skip to an easier one, and grab an easy win first.",
        "Come back later and write down any tiny clue or number you DO know — that wakes up the rest!",
      ],
      default: [
        "Adrenaline temporarily blocks recall. Drop your shoulders and exhale longer than you inhale (4s in, 6s out).",
        "Skip immediately and bank 2–3 easy marks on another question — momentum lowers stress hormones and unlocks memory.",
        "When you return, jot down 2 related keywords or the formula in the margin; partial method marks add up fast.",
      ],
    },
  },
  {
    id: "behind",
    label: "I'm way behind on revision",
    title: "How to Catch Up Without Burning Out",
    byLevel: {
      Primary: [
        "You do NOT need to revise everything tonight! Just pick 2 Red tiles on your Heatmap.",
        "Read the Simple Analogy, then answer 2 quick questions — that's already a huge win.",
        "15 calm minutes beats 2 hours of crying at a textbook every single time.",
      ],
      default: [
        "Stop trying to re-read whole chapters. Open Tab 5 (Cram Sheet) and look ONLY at your top 3 Red BlindSpots.",
        "80% of exam marks come from fixing high-frequency traps — turning 2 Red tiles Amber tonight moves the needle more than rereading Green notes.",
        "Set a 20-minute timer, drill only Red tiles in Blitz Quiz, then stop guilt-free.",
      ],
    },
  },
  {
    id: "letdown",
    label: "I'm terrified of letting people down",
    title: "Separating Your Worth From One Exam Score",
    byLevel: {
      Primary: [
        "The people who love you care about how hard you try and how kind you are — never just one number on a page.",
        "Every single grown-up you admire has messed up a test before and turned out totally fine.",
        "Your only job tomorrow is to do your calmest best on the questions in front of you.",
      ],
      default: [
        "One exam measures what you remembered on one specific morning — it is not a verdict on your intelligence or future.",
        "People who truly care about you want you healthy and proud of your effort, not crushed by perfectionism.",
        "Trade 'I have to make everyone proud' for 'I'm going to give this paper a calm, honest shot.'",
      ],
    },
  },
  {
    id: "exhausted",
    label: "I'm exhausted & can't focus",
    title: "Why Stopping Right Now Actually Raises Your Marks",
    byLevel: {
      Primary: [
        "A tired brain is like a tablet at 2% battery — staring at notes won't make them stick!",
        "Drink a glass of water, stretch your arms up to the ceiling, and step away from the screen for 15 minutes.",
        "Sleep is literally when your brain glues today's learning into place.",
      ],
      default: [
        "Memory consolidation happens during rest and sleep, NOT during foggy late-night scrolling.",
        "Close your notes for 15 minutes: hydrate, step into fresh air or away from screens, and let your prefrontal cortex recharge.",
        "If it's late at night, read your 4-bullet 60-Second Elevator Pitch once and go to sleep — rested recall beats tired cramming.",
      ],
    },
  },
];

export default function CalmAdviceTab({ state, activeDeck, simDaysOffset, onAddPeerNote }) {
  // 1. Box Breathing 4-4-4-4 + 60s Exam Panic Reset Timer
  const [breathingOn, setBreathingOn] = useState(false);
  const [breathTick, setBreathTick] = useState(0); // increments every 1s
  const [examCountdown, setExamCountdown] = useState(null); // null or 60..0

  // 2. Quick-Advice + Ask the Coach
  const [selectedStressId, setSelectedStressId] = useState("blanked");
  const [worryInput, setWorryInput] = useState("");
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachReply, setCoachReply] = useState(null);

  // 3. Reframe Flip Cards
  const [flippedCards, setFlippedCards] = useState({});

  // 5. Peer Advice Wall
  const [newPeerText, setNewPeerText] = useState("");
  const [newPeerTag, setNewPeerTag] = useState(state.level);

  useEffect(() => {
    if (!breathingOn) return undefined;
    const id = setInterval(() => {
      setBreathTick((t) => t + 1);
      setExamCountdown((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          setBreathingOn(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [breathingOn]);

  const phaseIdx = Math.floor((breathTick % 16) / 4);
  const secInPhase = 4 - (breathTick % 4);
  const phase = BREATH_PHASES[phaseIdx];

  // 4. Real-Time "You're Doing Fine" Reality Check Data
  const reality = useMemo(() => {
    let green = 0;
    let amber = 0;
    let red = 0;
    let total = 0;
    (state.decks || []).forEach((d) => {
      (d.concepts || []).forEach((c) => {
        total += 1;
        const t = getTier(getEffectiveMastery(c, simDaysOffset).effective);
        if (t === "green") green += 1;
        else if (t === "amber") amber += 1;
        else red += 1;
      });
    });
    const activeStats = getDeckStats(activeDeck, simDaysOffset);
    const nonRedPct = total ? Math.round(((green + amber) / total) * 100) : 0;
    return { green, amber, red, total, activeStats, nonRedPct };
  }, [state.decks, activeDeck, simDaysOffset]);

  const reframeCards = useMemo(
    () => [
      {
        id: "rf-1",
        panic: "“I don't know anything — I'm going to fail.”",
        reframe: `Look at your real Heatmap data: you already have ${reality.green} Green Mastered tile(s) and ${reality.amber} Amber tile(s) — ${reality.nonRedPct}% of your syllabus is already out of the Red zone!`,
      },
      {
        id: "rf-2",
        panic: "“I haven't done enough work this week.”",
        reframe: `Fact check: you've answered ${state.totalAnswered} practice questions, earned ${state.xp.toLocaleString()} XP, and crushed ${state.blindSpotsCrushed} BlindSpot(s). That is real, measurable progress.`,
      },
      {
        id: "rf-3",
        panic: "“One hard question means the entire exam is ruined.”",
        reframe: `Exams are built to include stretch questions. In "${activeDeck?.deck_title || "your deck"}", you only have ${reality.activeStats.red} Red tile(s) left — securing the rest already locks in strong marks.`,
      },
      {
        id: "rf-4",
        panic: "“If I stop to breathe or sleep, I'll forget everything.”",
        reframe:
          "Neuroscience says the exact opposite: a 60-second breath reset lowers cortisol so your hippocampus can actually retrieve the Green tiles you already studied.",
      },
    ],
    [reality, state.totalAnswered, state.xp, state.blindSpotsCrushed, activeDeck?.deck_title]
  );

  const activeStressor =
    QUICK_STRESSORS.find((s) => s.id === selectedStressId) || QUICK_STRESSORS[0];
  const stressorSteps =
    state.level === "Primary" ? activeStressor.byLevel.Primary : activeStressor.byLevel.default;

  async function handleAskCoach(e) {
    e.preventDefault();
    if (!worryInput.trim() || coachLoading) return;
    setCoachLoading(true);
    const res = await askCalmCoach(worryInput, {
      level: state.level,
      apiKey: state.privacy?.localOnlyMode ? "" : getSavedApiKey(),
    });
    setCoachReply(res);
    setCoachLoading(false);
  }

  function handlePinPeerNote(e) {
    e.preventDefault();
    if (!newPeerText.trim()) return;
    onAddPeerNote({
      id: `peer-${Date.now()}`,
      tag: newPeerTag || state.level,
      text: newPeerText.trim(),
    });
    setNewPeerText("");
  }

  return (
    <div className="space-y-7 animate-float-in">
      {/* Gentle Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/30 bg-emerald-300/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-200">
            <Wind className="h-3.5 w-3.5" />
            Tab 8 · Calm &amp; Advice · Soft Visual Mode Active
          </span>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-emerald-50">
            The Pressure Board
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-300/90">
            Drop your shoulders, unclench your jaw, and take 60 seconds. Everything here is tuned
            calmly to your level (<strong className="text-indigo-200">{state.level}</strong>).
          </p>
        </div>
      </div>

      {/* 4. Real-Time "You're Doing Fine" Reality Check Strip */}
      <section className="rounded-2xl border border-emerald-200/25 bg-[#19262c]/90 p-5 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              Real-Time &ldquo;You&apos;re Doing Fine&rdquo; Reality Check
            </span>
            <p className="text-sm font-medium leading-relaxed text-emerald-50">
              Anxiety lies — data doesn&apos;t. You&apos;ve answered{" "}
              <strong className="text-emerald-300">{state.totalAnswered} questions</strong>, crushed{" "}
              <strong className="text-emerald-300">{state.blindSpotsCrushed} BlindSpot(s)</strong>,
              locked in <strong className="text-emerald-300">{reality.green} Green tiles</strong>,
              and hit a best streak of{" "}
              <strong className="text-indigo-200">{state.bestStreak}</strong>.
            </p>
          </div>
          <div className="flex gap-2 font-mono text-xs font-bold">
            <span className="rounded-xl border border-emerald-300/30 bg-emerald-300/10 px-3 py-2 text-emerald-200">
              {reality.nonRedPct}% Out of Red
            </span>
            <span className="rounded-xl border border-indigo-300/30 bg-indigo-300/10 px-3 py-2 text-indigo-200">
              {state.xp.toLocaleString()} XP Earned
            </span>
          </div>
        </div>
      </section>

      {/* Row 1: 60-Second Breathing Orb (5 cols) + What's Stressing You Out Board (7 cols) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* 1. 60-Second Exam Panic Reset (Interactive Breathing Orb) */}
        <section className="lg:col-span-5 flex flex-col items-center justify-between rounded-2xl border border-emerald-200/20 bg-[#172228] p-6 text-center shadow-lg">
          <div className="w-full text-left">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-indigo-200">
              1. 4-4-4-4 Box Breathing
            </span>
            <h2 className="mt-0.5 font-display text-xl font-bold text-emerald-50">
              60-Second Exam Panic Reset
            </h2>
          </div>

          {/* Smooth Glowing Pulsing Breathing Orb */}
          <div className="relative my-8 flex h-52 w-52 items-center justify-center">
            <div
              style={{
                boxShadow: breathingOn
                  ? `0 0 60px ${phase.glow}, inset 0 0 30px ${phase.glow}`
                  : "0 0 24px rgba(134, 239, 172, 0.14)",
              }}
              className={`flex h-36 w-36 flex-col items-center justify-center rounded-full border border-emerald-200/40 bg-gradient-to-br from-emerald-300/25 via-teal-400/20 to-indigo-400/25 transition-transform duration-[3800ms] ease-in-out ${
                breathingOn ? phase.scale : "scale-100"
              }`}
            >
              <span className="font-display text-base font-bold text-emerald-50">
                {breathingOn ? phase.label : "Ready"}
              </span>
              <span className="mt-1 font-mono text-2xl font-extrabold text-emerald-200">
                {breathingOn ? `${secInPhase}s` : "4·4·4·4"}
              </span>
            </div>
          </div>

          <p className="min-h-[20px] text-xs text-slate-300">
            {examCountdown === 0
              ? "60 seconds complete. Your heart rate is steadier — you've got this."
              : breathingOn
              ? phase.cue
              : "Inhale 4s → Hold 4s → Exhale 4s → Hold 4s."}
          </p>

          {/* 4 Phase Indicator Dots */}
          <div className="mt-3 flex items-center gap-2">
            {BREATH_PHASES.map((p, i) => (
              <span
                key={p.label}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  breathingOn && phaseIdx === i ? "w-7 bg-emerald-300" : "w-2 bg-slate-600"
                }`}
              />
            ))}
          </div>

          <div className="mt-5 flex w-full flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                setBreathTick(0);
                setExamCountdown(60);
                setBreathingOn(true);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-300/90 px-4 py-2.5 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-200"
            >
              <Wind className="h-4 w-4" />
              {examCountdown && breathingOn
                ? `Before I Walk Into the Exam (${examCountdown}s left)`
                : "Before I Walk Into the Exam (60s Timer)"}
            </button>

            <button
              type="button"
              onClick={() => {
                if (breathingOn) {
                  setBreathingOn(false);
                } else {
                  setBreathTick(0);
                  setExamCountdown(null);
                  setBreathingOn(true);
                }
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-200/30 bg-indigo-300/10 px-4 py-2 text-xs font-bold text-indigo-100 hover:bg-indigo-300/20"
            >
              {breathingOn ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {breathingOn ? "Pause Breathing" : "Open Free Breathing"}
            </button>
          </div>
        </section>

        {/* 2. "What's Stressing You Out?" Quick-Advice Board + Ask the Coach */}
        <section className="lg:col-span-7 rounded-2xl border border-indigo-200/20 bg-[#172228] p-6 shadow-lg space-y-5">
          <div>
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              2. Instant Pre-Cached Advice + AI Coach
            </span>
            <h2 className="mt-0.5 font-display text-xl font-bold text-emerald-50">
              What&apos;s Stressing You Out Right Now?
            </h2>
          </div>

          {/* 4 Instant Mood / Pressure Buttons */}
          <div className="grid gap-2 sm:grid-cols-2">
            {QUICK_STRESSORS.map((item) => {
              const active = selectedStressId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedStressId(item.id)}
                  className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition ${
                    active
                      ? "border-emerald-300/70 bg-emerald-300/15 text-emerald-100"
                      : "border-slate-700/80 bg-[#1d2a31] text-slate-300 hover:border-indigo-300/40 hover:text-white"
                  }`}
                >
                  &ldquo;{item.label}&rdquo;
                </button>
              );
            })}
          </div>

          {/* Instant Advice Card */}
          <div className="rounded-xl border border-emerald-200/20 bg-[#1d2b32] p-4 space-y-2.5">
            <h3 className="font-display text-sm font-bold text-emerald-200">
              {activeStressor.title}
            </h3>
            <ol className="space-y-2 text-xs leading-relaxed text-slate-200">
              {stressorSteps.map((step, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-300/20 font-mono text-[10px] font-extrabold text-emerald-200">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Ask the Coach Box */}
          <form onSubmit={handleAskCoach} className="space-y-2.5 border-t border-slate-700/70 pt-4">
            <label className="block text-xs font-bold text-indigo-200">
              Ask the Coach — type a specific worry for a calm 3-step action plan ({state.level}):
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={worryInput}
                onChange={(e) => setWorryInput(e.target.value)}
                placeholder="e.g. I have 2 exams tomorrow morning and keep mixing up formulas..."
                className="flex-1 rounded-xl border border-slate-700 bg-[#11181c] px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-300 focus:outline-none"
              />
              <button
                type="submit"
                disabled={coachLoading || !worryInput.trim()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-300 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-indigo-200 disabled:opacity-45"
              >
                {coachLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                3-Step Plan
              </button>
            </div>
          </form>

          {coachReply && (
            <div className="rounded-xl border border-indigo-300/35 bg-indigo-400/10 p-4 text-xs space-y-2 animate-float-in">
              <p className="font-semibold text-indigo-100">{coachReply.reassurance}</p>
              <ol className="space-y-1.5 text-slate-200">
                {coachReply.steps.map((st, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-mono font-bold text-emerald-300">{idx + 1}.</span>
                    <span>{st}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>
      </div>

      {/* 3. "Reframe the Thought" Interactive Flip Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-indigo-200">
              3. Cognitive Reframing · Powered by Your Live Stats
            </span>
            <h2 className="font-display text-xl font-bold text-emerald-50">
              &ldquo;Reframe the Thought&rdquo; Flip Cards (Click Any Card to Flip)
            </h2>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {reframeCards.map((card) => {
            const isFlipped = Boolean(flippedCards[card.id]);
            return (
              <button
                key={card.id}
                type="button"
                onClick={() =>
                  setFlippedCards((prev) => ({ ...prev, [card.id]: !prev[card.id] }))
                }
                className={`group flex min-h-[168px] flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-500 ${
                  isFlipped
                    ? "border-emerald-300/50 bg-emerald-300/15 animate-tile-flip"
                    : "border-indigo-300/25 bg-[#172228] hover:border-indigo-300/50"
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px] font-extrabold uppercase">
                  <span className={isFlipped ? "text-emerald-300" : "text-indigo-200"}>
                    {isFlipped ? "Grounded Reality" : "Panic Thought"}
                  </span>
                  <RefreshCw className="h-3.5 w-3.5 text-slate-400 group-hover:text-white" />
                </div>

                <p
                  className={`my-3 text-sm leading-relaxed ${
                    isFlipped ? "font-semibold text-emerald-50" : "font-bold text-slate-200"
                  }`}
                >
                  {isFlipped ? card.reframe : card.panic}
                </p>

                <span className="font-mono text-[10px] text-slate-400">
                  {isFlipped ? "Tap to flip back" : "Tap to reframe with your data →"}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. Peer Advice Wall (Anonymous Notes persisted in localStorage) */}
      <section className="rounded-2xl border border-emerald-200/20 bg-[#172228] p-6 shadow-lg space-y-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              <MessageCircleHeart className="h-4 w-4" />
              5. Anonymous Peer Advice Wall
            </span>
            <h2 className="mt-0.5 font-display text-xl font-bold text-emerald-50">
              Real Tips &amp; Encouragement From Other Students
            </h2>
          </div>

          <form onSubmit={handlePinPeerNote} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={newPeerTag}
              onChange={(e) => setNewPeerTag(e.target.value)}
              placeholder="Year / Level"
              className="w-28 rounded-xl border border-slate-700 bg-[#11181c] px-2.5 py-2 font-mono text-xs text-emerald-200 focus:border-emerald-300 focus:outline-none"
            />
            <input
              type="text"
              value={newPeerText}
              onChange={(e) => setNewPeerText(e.target.value)}
              placeholder="Pin an anonymous tip or kind note..."
              className="w-60 sm:w-72 rounded-xl border border-slate-700 bg-[#11181c] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-300 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!newPeerText.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-300 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-200 disabled:opacity-40"
            >
              <Pin className="h-3.5 w-3.5" />
              Pin Note
            </button>
          </form>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {(state.peerNotes || []).map((note) => (
            <div
              key={note.id}
              className="flex flex-col justify-between rounded-xl border border-slate-700/70 bg-[#1d2a31] p-4"
            >
              <p className="text-xs leading-relaxed text-slate-100">&ldquo;{note.text}&rdquo;</p>
              <div className="mt-3 flex items-center justify-between border-t border-slate-700/60 pt-2.5 font-mono text-[10px] font-bold">
                <span className="text-indigo-200">— Anonymous ({note.tag})</span>
                <Heart className="h-3.5 w-3.5 text-emerald-300/80" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
