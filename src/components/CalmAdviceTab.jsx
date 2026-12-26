import React, { useEffect, useState } from "react";
import { Wind, Play, Pause, RotateCcw, Volume2, Square, Sparkles, Loader2 } from "lucide-react";
import { askCalmHelper } from "../services/gemini";
import { speakWithVoiceSettings, stopSpeaking } from "../utils/state";

const BREATH_PHASES = [
  { label: "Breathe In", seconds: 4, scale: "scale-110 border-emerald-300 bg-emerald-400/20" },
  { label: "Hold Gently", seconds: 4, scale: "scale-110 border-cyan-300 bg-cyan-400/20" },
  { label: "Breathe Out", seconds: 4, scale: "scale-95 border-indigo-300 bg-indigo-400/20" },
  { label: "Rest", seconds: 4, scale: "scale-95 border-slate-500 bg-slate-800/40" },
];

const QUICK_FEELINGS = [
  {
    label: "I'm nervous about my test",
    reassurance: "Feeling butterflies just means you care — and you've already taken the hardest step by showing up.",
    steps: [
      "Drop your shoulders and take 2 slow breaths with the bubble.",
      "Open your Revision Doc and read just the top 4 takeaways once.",
      "Remind yourself: one tricky question never ruins a whole test.",
    ],
  },
  {
    label: "My brain feels blank",
    reassurance: "Your memory isn't gone — stress just puts a temporary pause on recall until you breathe.",
    steps: [
      "Close your eyes for 15 seconds and breathe out longer than you breathe in.",
      "Pick ONE easy card on your Heatmap to warm your brain back up.",
      "Say the answer out loud in your own simple words.",
    ],
  },
  {
    label: "There's too much to revise",
    reassurance: "You don't need to learn everything today — fixing just one red topic makes a huge difference.",
    steps: [
      "Ignore the green topics you already know well.",
      "Pick only your top 1 or 2 red cards for the next 10 minutes.",
      "Take a 5-minute stretch break as soon as one card turns yellow or green!",
    ],
  },
  {
    label: "I feel tired & stuck",
    reassurance: "Tired brains learn much slower — resting for a few minutes actually helps memories stick better.",
    steps: [
      "Drink a glass of water and step away from the screen for 3 minutes.",
      "Press Listen Aloud on one topic instead of reading with tired eyes.",
      "Stop early enough to get a good night's sleep before your test.",
    ],
  },
];

export default function CalmAdviceTab({ level, voiceSettings }) {
  const [running, setRunning] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [secLeft, setSecLeft] = useState(4);
  const [selectedGuide, setSelectedGuide] = useState(QUICK_FEELINGS[0]);
  const [worryInput, setWorryInput] = useState("");
  const [loadingAi, setLoadingAi] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => () => stopSpeaking(), []);

  useEffect(() => {
    if (!running) return undefined;
    const t = setTimeout(() => {
      if (secLeft > 1) {
        setSecLeft((s) => s - 1);
      } else {
        const nextIdx = (phaseIdx + 1) % BREATH_PHASES.length;
        setPhaseIdx(nextIdx);
        setSecLeft(BREATH_PHASES[nextIdx].seconds);
      }
    }, 1000);
    return () => clearTimeout(t);
  }, [running, secLeft, phaseIdx]);

  function handleResetBreath() {
    setRunning(false);
    setPhaseIdx(0);
    setSecLeft(4);
  }

  function handleListenCalm() {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const text = `${selectedGuide.reassurance} Here are three gentle steps. ${selectedGuide.steps.join(" ")} Okay, thank you so much. Have a good revision session with me.`;
    setSpeaking(true);
    speakWithVoiceSettings(text, voiceSettings, { onEnd: () => setSpeaking(false) });
  }

  async function handleAskCalm(e) {
    e.preventDefault();
    if (!worryInput.trim()) return;
    setLoadingAi(true);
    const res = await askCalmHelper(worryInput, { level });
    setSelectedGuide({
      label: worryInput.trim(),
      reassurance: res.reassurance,
      steps: res.steps,
    });
    setWorryInput("");
    setLoadingAi(false);
  }

  const phase = BREATH_PHASES[phaseIdx];

  return (
    <div className="space-y-6 animate-float-in">
      {/* Gentle Calm Header */}
      <div>
        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-emerald-300">
          <Wind className="h-3.5 w-3.5" />
          Take a Deep Breath
        </span>
        <h1 className="mt-1 font-display text-3xl font-bold text-white">Calm Corner</h1>
        <p className="mt-1 text-sm text-slate-300">
          Feeling stressed before a test? Take 60 seconds here to breathe and reset.
        </p>
      </div>

      {/* Simple 2-Card Layout: Breathing Bubble + Gentle Advice */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Card 1: Simple 4-4-4-4 Breathing Bubble */}
        <section className="surface-card flex flex-col items-center justify-between rounded-3xl border border-emerald-400/30 p-7 text-center space-y-6">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              60-Second Calm Breathing
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Follow the glowing circle — breathe in for 4, hold for 4, breathe out for 4.
            </p>
          </div>

          <div className="flex h-52 items-center justify-center">
            <div
              className={`flex h-44 w-44 flex-col items-center justify-center rounded-full border-2 transition-all duration-1000 ${
                running ? phase.scale : "scale-100 border-emerald-400/50 bg-emerald-500/10"
              }`}
            >
              <span className="font-display text-lg font-bold text-emerald-200">
                {running ? phase.label : "Ready"}
              </span>
              <span className="mt-1 font-mono text-3xl font-extrabold text-white">
                {running ? `${secLeft}s` : "4·4·4·4"}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-6 py-3 text-sm font-extrabold text-slate-950 hover:bg-emerald-300"
            >
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {running ? "Pause" : "Start Breathing"}
            </button>

            <button
              type="button"
              onClick={handleResetBreath}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-xs font-bold text-slate-300 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </section>

        {/* Card 2: How Are You Feeling? + Sweet Voice Read-Aloud */}
        <section className="surface-card flex flex-col justify-between rounded-3xl border border-indigo-400/25 p-6 space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-white">
                How Are You Feeling?
              </h2>
              <button
                type="button"
                onClick={handleListenCalm}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                  speaking
                    ? "border-rose-400 bg-rose-500/20 text-rose-200"
                    : "border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                }`}
              >
                {speaking ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                {speaking ? "Stop" : "Listen"}
              </button>
            </div>

            {/* 4 Easy Feeling Buttons */}
            <div className="grid gap-2 sm:grid-cols-2">
              {QUICK_FEELINGS.map((item) => {
                const active = selectedGuide.label === item.label;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      stopSpeaking();
                      setSpeaking(false);
                      setSelectedGuide(item);
                    }}
                    className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition ${
                      active
                        ? "border-emerald-400 bg-emerald-500/20 text-emerald-100"
                        : "border-slate-700 bg-slate-900/60 text-slate-300 hover:border-emerald-400/50"
                    }`}
                  >
                    &ldquo;{item.label}&rdquo;
                  </button>
                );
              })}
            </div>

            {/* Kind 3-Step Advice Card */}
            <div className="elevated-card rounded-2xl border border-emerald-400/30 p-4 space-y-3">
              <p className="text-sm font-semibold leading-relaxed text-emerald-100">
                {selectedGuide.reassurance}
              </p>
              <ol className="space-y-2 text-xs leading-relaxed text-slate-200">
                {selectedGuide.steps.map((step, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 font-mono text-[10px] font-extrabold text-emerald-300">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Simple Custom Worry Box */}
          <form onSubmit={handleAskCalm} className="flex gap-2 border-t border-slate-800 pt-4">
            <input
              type="text"
              value={worryInput}
              onChange={(e) => setWorryInput(e.target.value)}
              placeholder="Or type what's on your mind..."
              className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loadingAi || !worryInput.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-300 disabled:opacity-50"
            >
              {loadingAi ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              Help Me
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
