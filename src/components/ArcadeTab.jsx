import React, { useEffect, useMemo, useState } from "react";
import {
  Bomb,
  Bot,
  Grid,
  Ghost,
  ArrowLeft,
  ArrowRight,
  Crown,
  Lightbulb,
  Loader2,
  RotateCcw,
  Trophy,
  Zap,
  Heart,
  PenTool,
  Flame,
  VolumeX,
  Coins,
  Gift,
  CheckCircle2,
  Flag,
  Sparkles,
} from "lucide-react";
import { evaluateBossTurn, getSavedApiKey } from "../services/gemini";
import {
  analyzeExaminerRedPen,
  ARCADE_PRIZES,
  createDefaultArcade,
  generateLevelRoast,
  getEffectiveMastery,
} from "../utils/state";
import { playSfx } from "../utils/sound";
import { launchConfetti } from "../utils/confetti";

const GAMES = [
  {
    id: "saboteur",
    title: "AI Saboteur",
    sub: "3-Bomb Defusal Mission",
    goal: "Defuse 3 bombs in a row to win the Saboteur Crown",
    reward: "+75 XP · +45 Tokens",
    icon: Bomb,
    accent: "from-rose-500/20 to-slate-900 border-rose-500/40",
    iconColor: "text-rose-400",
  },
  {
    id: "boss",
    title: "BlindSpot Boss Battle",
    sub: "Animated Reverse-Tutor Arena",
    goal: "Drain Boss's 3 HP to turn tile Gold & win the Boss Crown",
    reward: "+150 XP · +50 Tokens",
    icon: Bot,
    accent: "from-amber-500/20 to-slate-900 border-amber-400/50",
    iconColor: "text-amber-300",
  },
  {
    id: "matchup",
    title: "HeatMap Match-Up",
    sub: "Combo Fever Speed Tiles",
    goal: "Clear the board at A/S-Rank to win the Match-Up Crown",
    reward: "+20 XP × Fever · +50 Tokens",
    icon: Grid,
    accent: "from-emerald-500/20 to-slate-900 border-emerald-400/40",
    iconColor: "text-emerald-400",
  },
  {
    id: "ghost",
    title: "Brain-Sync Ghost Race",
    sub: "Live Track & Finish Flag",
    goal: "Cross the checkered flag ahead of the Ghost for the Ghost Crown",
    reward: "+100 XP PB · +55 Tokens",
    icon: Ghost,
    accent: "from-cyan-500/20 to-slate-900 border-cyan-400/40",
    iconColor: "text-cyan-300",
  },
];

export default function ArcadeTab({
  deck,
  state,
  simDaysOffset,
  onToggleRoastMode,
  onArcadeReward,
  onBuyPrize,
  onSaveGhostRun,
}) {
  const [gameId, setGameId] = useState(null);
  const [showVault, setShowVault] = useState(false);

  const arcade = { ...createDefaultArcade(), ...(state.arcade || {}) };
  const crownsEarned = Object.values(arcade.crowns || {}).filter(Boolean).length;
  const perks = arcade.unlockedPrizes || [];

  if (!deck || !(deck.concepts || []).length) return null;

  return (
    <div className="space-y-6 animate-float-in">
      {/* Arcade Grand Goal & Token Wallet Header (Always visible on Hub & Vault) */}
      {!gameId && (
        <>
          <div className="surface-card rounded-2xl border p-5 shadow-xl space-y-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-amber-300">
                  <Crown className="h-4 w-4" />
                  Arcade Grand Goal · Collect All 4 Crowns ({crownsEarned}/4)
                </span>
                <h1 className="mt-1 font-display text-3xl font-bold text-white">
                  Study Arcade &amp; Prize Vault
                </h1>
                <p className="mt-0.5 text-xs text-slate-400">
                  Win Arcade Tokens &amp; Crowns on <strong>{deck.deck_title}</strong>, then spend
                  Tokens on real power-ups, Streak Freezes &amp; Champion Flair!
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="inline-flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2.5 font-mono text-sm font-extrabold text-amber-300">
                  <Coins className="h-4 w-4" />
                  {arcade.tokens} Tokens
                </div>

                <button
                  type="button"
                  onClick={() => setShowVault((v) => !v)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                    showVault
                      ? "bg-cyan-400 text-slate-950"
                      : "bg-gradient-to-r from-amber-400 to-rose-500 text-slate-950 shadow-lg hover:brightness-110"
                  }`}
                >
                  <Gift className="h-4 w-4" />
                  {showVault ? "Back to 4 Games" : `Prize Vault (${ARCADE_PRIZES.length})`}
                </button>
              </div>
            </div>

            {/* 4-Crown Visual Progress Strip */}
            <div className="space-y-1.5">
              <div className="flex justify-between font-mono text-[11px] font-bold">
                <span className="text-slate-300">
                  {crownsEarned === 4
                    ? "GRANDMASTER UNLOCKED! All 4 Arcade Crowns collected!"
                    : `Next Milestone: Collect ${4 - crownsEarned} more Crown(s) to become Arcade Grandmaster`}
                </span>
                <span className="text-amber-300">{Math.round((crownsEarned / 4) * 100)}%</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
                <div
                  style={{ width: `${Math.max(4, (crownsEarned / 4) * 100)}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 via-emerald-400 to-cyan-400 transition-all duration-700"
                />
              </div>
            </div>
          </div>

          {showVault ? (
            /* ARCADE PRIZE VAULT */
            <section className="space-y-4 animate-float-in">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-white">
                  Spend Arcade Tokens on Real Power-Ups &amp; Rewards
                </h2>
                <span className="font-mono text-xs text-slate-400">
                  Perks activate immediately inside every game!
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {ARCADE_PRIZES.map((prize) => {
                  const owned = prize.kind !== "freeze" && perks.includes(prize.id);
                  const canAfford = arcade.tokens >= prize.cost;
                  return (
                    <div
                      key={prize.id}
                      className={`flex flex-col justify-between rounded-2xl border p-5 transition ${
                        owned
                          ? "border-emerald-400/50 bg-emerald-500/10"
                          : "surface-card hover:border-amber-400/50"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-md bg-amber-500/20 px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-amber-300">
                            {prize.cost} Tokens
                          </span>
                          {owned && (
                            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-extrabold uppercase text-emerald-300">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Active
                            </span>
                          )}
                        </div>
                        <h3 className="mt-3 font-display text-base font-bold text-white">
                          {prize.name}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-400">{prize.desc}</p>
                      </div>

                      <button
                        type="button"
                        disabled={owned || !canAfford}
                        onClick={() => {
                          playSfx("streak5x", state.sfxEnabled);
                          launchConfetti({ count: 45 });
                          onBuyPrize(prize);
                        }}
                        className={`mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition ${
                          owned
                            ? "bg-emerald-500/20 text-emerald-300 cursor-default"
                            : canAfford
                            ? "bg-amber-400 text-slate-950 hover:bg-amber-300"
                            : "bg-slate-800 text-slate-500 cursor-not-allowed"
                        }`}
                      >
                        {owned
                          ? "Equipped & Active"
                          : canAfford
                          ? `Unlock for ${prize.cost} Tokens`
                          : `Need ${prize.cost - arcade.tokens} more Tokens`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : (
            /* 4 GAME CARDS WITH CROWN STATUS & CLEAR GOAL */
            <div className="grid gap-4 md:grid-cols-2">
              {GAMES.map((g) => {
                const Icon = g.icon;
                const hasCrown = Boolean(arcade.crowns?.[g.id]);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGameId(g.id)}
                    className={`group flex flex-col justify-between rounded-2xl border bg-gradient-to-br p-6 text-left shadow-lg transition hover:-translate-y-1 ${g.accent}`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-950/80">
                          <Icon className={`h-5 w-5 ${g.iconColor}`} />
                        </div>
                        <div className="flex items-center gap-1.5">
                          {hasCrown && (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1 font-mono text-[10px] font-extrabold text-slate-950">
                              <Crown className="h-3 w-3" /> CROWNED
                            </span>
                          )}
                          <span className="rounded-lg bg-slate-950/75 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-300">
                            {g.reward}
                          </span>
                        </div>
                      </div>
                      <h2 className="mt-4 font-display text-xl font-bold text-white">{g.title}</h2>
                      <div className="font-mono text-xs font-semibold text-slate-300">{g.sub}</div>
                      <div className="mt-3 rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-xs text-slate-200">
                        <strong className="text-cyan-300">Goal:</strong> {g.goal}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3.5 text-xs font-extrabold text-white">
                      <span>{hasCrown ? "Play Again for Tokens" : "Start Mission"}</span>
                      <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Active Game Stage */}
      {gameId && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setGameId(null)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-200 hover:bg-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Arcade Hub ({arcade.tokens} Tokens)
            </button>
            <span className="font-mono text-xs text-slate-400">
              {deck.deck_title} · {state.level}
            </span>
          </div>

          {gameId === "saboteur" && (
            <AiSaboteurGame
              deck={deck}
              extraFuse={perks.includes("perk_fuse")}
              sfxEnabled={state.sfxEnabled}
              onReward={onArcadeReward}
            />
          )}
          {gameId === "boss" && (
            <BossBattleGame
              deck={deck}
              level={state.level}
              powerStrike={perks.includes("perk_power_strike")}
              localOnlyMode={Boolean(state.privacy?.localOnlyMode)}
              roastMode={state.roastMode}
              onToggleRoastMode={onToggleRoastMode}
              simDaysOffset={simDaysOffset}
              sfxEnabled={state.sfxEnabled}
              onReward={onArcadeReward}
            />
          )}
          {gameId === "matchup" && (
            <MatchUpGame
              deck={deck}
              timeFreeze={perks.includes("perk_time_freeze")}
              sfxEnabled={state.sfxEnabled}
              onReward={onArcadeReward}
            />
          )}
          {gameId === "ghost" && (
            <GhostRaceGame
              deck={deck}
              ghostTurbo={perks.includes("perk_ghost_turbo")}
              ghostRun={state.ghostRuns?.[deck.id] || null}
              sfxEnabled={state.sfxEnabled}
              onSaveGhostRun={(rec) => onSaveGhostRun(deck.id, rec)}
              onReward={onArcadeReward}
            />
          )}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. AI SABOTEUR (3-Bomb Defusal Mission → Crown + 45 Tokens + Confetti!)    */
/* -------------------------------------------------------------------------- */
function AiSaboteurGame({ deck, extraFuse, sfxEnabled, onReward }) {
  const baseTime = extraFuse ? 20 : 15;
  const [idx, setIdx] = useState(0);
  const [seconds, setSeconds] = useState(baseTime);
  const [picked, setPicked] = useState(null);
  const [hintedOut, setHintedOut] = useState(null);
  const [usedHint, setUsedHint] = useState(false);
  const [missionStreak, setMissionStreak] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [missionComplete, setMissionComplete] = useState(false);

  const concept = deck.concepts[idx % deck.concepts.length];
  const sentences = concept.saboteur_sentences || [
    `${concept.title} is an important syllabus concept.`,
    `Common misconception: ${concept.common_trap}`,
    concept.summary_standard,
  ];
  const fakeIndex = Number.isInteger(concept.saboteur_fake_index)
    ? Math.max(0, Math.min(sentences.length - 1, concept.saboteur_fake_index))
    : 1;

  useEffect(() => {
    setSeconds(baseTime);
    setPicked(null);
    setHintedOut(null);
    setUsedHint(false);
  }, [idx, deck.id, baseTime]);

  useEffect(() => {
    if (picked !== null || missionComplete || hearts <= 0) return undefined;
    if (seconds <= 0) {
      playSfx("bomb", sfxEnabled);
      setPicked(-1);
      setMissionStreak(0);
      setHearts((h) => Math.max(0, h - 1));
      return undefined;
    }
    if (seconds <= 5) playSfx("tick", sfxEnabled);
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds, picked, missionComplete, hearts, sfxEnabled]);

  useEffect(() => {
    function onKey(e) {
      if (picked !== null || missionComplete) return;
      const n = ["1", "2", "3", "4"].indexOf(e.key);
      if (n !== -1 && n < sentences.length && n !== hintedOut) choose(n);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked, missionComplete, sentences.length, hintedOut]);

  function useHint() {
    if (usedHint || picked !== null) return;
    const innocent = sentences.map((_, i) => i).filter((i) => i !== fakeIndex);
    if (innocent.length > 0) {
      setHintedOut(innocent[0]);
      setUsedHint(true);
      playSfx("tick", sfxEnabled);
      onReward({ xp: -25, label: "Wire Scanner used (-25 XP): 1 safe wire eliminated." });
    }
  }

  function choose(i) {
    if (picked !== null) return;
    setPicked(i);
    if (i === fakeIndex) {
      const nextStreak = missionStreak + 1;
      setMissionStreak(nextStreak);
      const wonMission = nextStreak >= 3;
      if (wonMission) {
        setMissionComplete(true);
        playSfx("streak5x", sfxEnabled);
        launchConfetti({ count: 75 });
        onReward({
          xp: 150,
          tokens: 45,
          crown: "saboteur",
          deckId: deck.id,
          conceptId: concept.id,
          masteryBoost: 18,
          bountyMetric: "saboteur",
          label: "3/3 BOMBS DEFUSED! Saboteur Crown + 45 Tokens + 150 XP!",
        });
      } else {
        playSfx("flipGreen", sfxEnabled);
        onReward({
          xp: 75,
          tokens: 15,
          deckId: deck.id,
          conceptId: concept.id,
          masteryBoost: 15,
          bountyMetric: "saboteur",
          label: `Bomb ${nextStreak}/3 defused! (+75 XP, +15 Tokens)`,
        });
      }
    } else {
      playSfx("bomb", sfxEnabled);
      setMissionStreak(0);
      setHearts((h) => Math.max(0, h - 1));
    }
  }

  function resetMission() {
    setHearts(3);
    setMissionStreak(0);
    setMissionComplete(false);
    setIdx((n) => n + 1);
  }

  return (
    <div className="surface-card rounded-2xl border p-6 shadow-xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-rose-400">
            <Bomb className="h-4 w-4" /> AI Saboteur · Mission Goal: Defuse 3 Bombs in a Row
          </span>
          <h2 className="mt-0.5 font-display text-2xl font-bold text-white">{concept.title}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 font-mono text-xs font-extrabold">
            <span className="text-slate-400">MISSION:</span>
            <span className="text-emerald-400">{missionStreak}/3</span>
          </div>
          <div className="flex items-center gap-0.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5">
            {[0, 1, 2].map((h) => (
              <Heart
                key={h}
                className={`h-4 w-4 ${h < hearts ? "fill-rose-500 text-rose-500" : "text-slate-700"}`}
              />
            ))}
          </div>
          <button
            type="button"
            disabled={usedHint || picked !== null || missionComplete}
            onClick={useHint}
            className="inline-flex items-center gap-1 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25 disabled:opacity-40"
          >
            <Lightbulb className="h-3.5 w-3.5" />
            Scan (-25 XP)
          </button>
          <span
            className={`rounded-xl px-3.5 py-1.5 font-mono text-sm font-extrabold ${
              seconds <= 5 ? "bg-rose-600 text-white animate-pulse" : "bg-slate-800 text-cyan-300"
            }`}
          >
            {seconds}s {extraFuse ? "(+5s)" : ""}
          </span>
        </div>
      </div>

      {/* Live Sparking Bomb Fuse */}
      <div className="space-y-1">
        <div className="h-3 overflow-hidden rounded-full bg-slate-900 p-0.5">
          <div
            style={{ width: `${(seconds / baseTime) * 100}%` }}
            className={`h-full rounded-full transition-all duration-1000 linear ${
              seconds <= 5
                ? "bg-gradient-to-r from-rose-600 to-orange-400"
                : seconds <= 10
                ? "bg-amber-400"
                : "bg-gradient-to-r from-emerald-400 to-cyan-400"
            }`}
          />
        </div>
      </div>

      {missionComplete ? (
        <div className="tile-gold rounded-2xl border p-6 text-center space-y-3 animate-float-in">
          <Crown className="mx-auto h-11 w-11 text-amber-300" />
          <h3 className="font-display text-2xl font-bold text-white">
            MISSION COMPLETE! Saboteur Crown Unlocked!
          </h3>
          <p className="font-mono text-xs text-amber-200">
            3 Bombs Defused in a row · Earned +150 XP &amp; +45 Arcade Tokens!
          </p>
          <button
            type="button"
            onClick={resetMission}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Start New 3-Bomb Run
          </button>
        </div>
      ) : hearts <= 0 ? (
        <div className="tile-red rounded-2xl border p-6 text-center space-y-3">
          <h3 className="font-display text-2xl font-bold text-white">
            BOOM! Out of Hearts — Regroup &amp; Retry!
          </h3>
          <p className="text-xs text-rose-100">
            Real fact: {concept.saboteur_correction || concept.summary_standard}
          </p>
          <button
            type="button"
            onClick={resetMission}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-5 py-2.5 text-xs font-extrabold text-slate-950"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Retry Mission
          </button>
        </div>
      ) : (
        <>
          <p className="text-xs text-slate-400">
            Cut the ONE sabotaged wire (click or press 1–{sentences.length}) before 0s:
          </p>

          <div className="space-y-2.5">
            {sentences.map((s, i) => {
              const isFake = i === fakeIndex;
              const isEliminated = i === hintedOut;
              let cls =
                "border-slate-700 bg-slate-900/80 text-slate-100 hover:border-rose-400 hover:bg-rose-500/10";
              if (isEliminated && picked === null) {
                cls = "border-slate-800 bg-slate-950/40 text-slate-500 line-through opacity-45";
              } else if (picked !== null) {
                if (isFake) cls = "border-emerald-400 bg-emerald-500/20 text-emerald-100";
                else if (i === picked) cls = "border-rose-500 bg-rose-500/25 text-rose-100";
                else cls = "border-slate-800 bg-slate-950/40 text-slate-500 opacity-50";
              }

              return (
                <button
                  key={i}
                  type="button"
                  disabled={picked !== null || isEliminated}
                  onClick={() => choose(i)}
                  className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left text-sm leading-relaxed transition ${cls}`}
                >
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-800 font-mono text-xs font-extrabold text-cyan-300">
                    Wire {i + 1}
                  </span>
                  <span>{s}</span>
                </button>
              );
            })}
          </div>

          {picked !== null && (
            <div className="elevated-card flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 animate-float-in">
              <div className="max-w-2xl text-xs leading-relaxed">
                <strong className={picked === fakeIndex ? "text-emerald-400" : "text-rose-400"}>
                  {picked === fakeIndex
                    ? `WIRE CUT! (${missionStreak}/3 toward Crown) `
                    : "DETONATED! Streak reset. "}
                </strong>
                <span className="text-slate-200">
                  {concept.saboteur_correction || concept.summary_standard}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIdx((n) => n + 1)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-cyan-300"
              >
                Next Bomb <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. BLINDSPOT BOSS BATTLE (Animated Boss Mood + Floating Hits + Crown!)     */
/* -------------------------------------------------------------------------- */
function BossBattleGame({
  deck,
  level,
  powerStrike,
  localOnlyMode,
  roastMode,
  onToggleRoastMode,
  simDaysOffset,
  sfxEnabled,
  onReward,
}) {
  const sorted = useMemo(
    () =>
      [...deck.concepts].sort(
        (a, b) =>
          getEffectiveMastery(a, simDaysOffset).effective -
          getEffectiveMastery(b, simDaysOffset).effective
      ),
    [deck.concepts, simDaysOffset]
  );

  const [bossIdx, setBossIdx] = useState(0);
  const concept = sorted[bossIdx % sorted.length];
  const [hp, setHp] = useState(3);
  const [usedPower, setUsedPower] = useState(false);
  const [hitBanner, setHitBanner] = useState(null);
  const [reply, setReply] = useState("");
  const [checking, setChecking] = useState(false);
  const [botLog, setBotLog] = useState([]);

  const botClaim = `Obviously for ${concept.title}, I don't need to worry because ${concept.common_trap}`;
  const bossMood =
    hp === 3
      ? { face: "😏", status: "Overconfident & Smug", bar: "bg-rose-500" }
      : hp === 2
      ? { face: "😅", status: "Sweating Slightly…", bar: "bg-amber-400" }
      : hp === 1
      ? { face: "😱", status: "CRITICAL — 1 HP Left!", bar: "bg-orange-500" }
      : { face: "🏳️", status: "Defeated! Tile Turned Gold", bar: "bg-emerald-400" };

  useEffect(() => {
    setHp(3);
    setUsedPower(false);
    setHitBanner(null);
    setReply("");
    setBotLog([]);
  }, [concept.id]);

  async function handleAttack(e) {
    e.preventDefault();
    if (!reply.trim() || checking || hp <= 0) return;
    setChecking(true);
    const res = await evaluateBossTurn({
      concept,
      botClaim,
      userReply: reply,
      level,
      apiKey: localOnlyMode ? "" : getSavedApiKey(),
    });
    const bonusDmg = res.hit && powerStrike && !usedPower ? 1 : 0;
    const totalDmg = res.hit ? Math.min(3, res.damage + bonusDmg) : 0;
    if (bonusDmg > 0) setUsedPower(true);

    const nextHp = Math.max(0, hp - totalDmg);
    const redPen = analyzeExaminerRedPen(reply, concept);
    const roast = !res.hit && roastMode ? generateLevelRoast({ concept, level }) : null;
    setHp(nextHp);
    setHitBanner(
      totalDmg > 0
        ? `-${totalDmg} HP ${totalDmg >= 2 ? "CRITICAL STRIKE!" : "DIRECT HIT!"}`
        : "BLOCKED! Check the Red Pen triggers!"
    );
    setTimeout(() => setHitBanner(null), 2200);

    setBotLog((prev) => [
      {
        user: reply.trim(),
        bot: res.bot_reply,
        damage: totalDmg,
        redPen,
        roast,
      },
      ...prev,
    ]);
    setReply("");
    setChecking(false);

    if (nextHp === 0) {
      playSfx("streak5x", sfxEnabled);
      launchConfetti({ count: 80 });
      onReward({
        xp: 150,
        tokens: 50,
        crown: "boss",
        deckId: deck.id,
        conceptId: concept.id,
        bossCleared: true,
        bountyMetric: "boss",
        label: `BOSS DEFEATED! "${concept.title}" turned GOLD + Boss Crown + 50 Tokens!`,
      });
    } else if (res.hit) {
      playSfx("bossHit", sfxEnabled);
    } else {
      playSfx("wrong", sfxEnabled);
    }
  }

  return (
    <div className="surface-card rounded-2xl border p-6 shadow-xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-amber-300">
            <Crown className="h-4 w-4" /> BlindSpot Boss Arena · Goal: Drain 3 HP → Gold Tile
          </span>
          <h2 className="mt-0.5 font-display text-2xl font-bold text-white">
            Boss: {concept.title}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setBossIdx((n) => n + 1)}
          className="rounded-xl border border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-300 hover:bg-slate-800"
        >
          Switch Boss →
        </button>
      </div>

      {/* Animated Boss Health Bar & Mood Portrait */}
      <div className="relative rounded-2xl border border-amber-400/50 bg-gradient-to-r from-amber-500/15 via-slate-900 to-rose-500/15 p-4 space-y-3">
        {hitBanner && (
          <div className="absolute right-4 top-3 rounded-lg bg-rose-600 px-3 py-1 font-mono text-xs font-extrabold text-white shadow-lg animate-bounce">
            {hitBanner}
          </div>
        )}

        <div className="flex items-center gap-3.5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-amber-400/40 bg-slate-950 text-3xl">
            {bossMood.face}
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center justify-between font-mono text-xs font-extrabold">
              <span className="text-amber-300">
                Stubborn AI Student · {bossMood.status}
              </span>
              <span className="text-rose-300">{hp} / 3 HP</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-slate-950">
              <div
                style={{ width: `${(hp / 3) * 100}%` }}
                className={`h-full rounded-full transition-all duration-500 ${bossMood.bar}`}
              />
            </div>
          </div>
        </div>

        <p className="rounded-xl bg-slate-950/75 p-3 font-display text-sm font-bold text-amber-50">
          &ldquo;{botClaim}&rdquo;
        </p>
      </div>

      {hp === 0 ? (
        <div className="tile-gold rounded-2xl border p-6 text-center space-y-3 animate-float-in">
          <Crown className="mx-auto h-11 w-11 text-amber-300" />
          <h3 className="font-display text-2xl font-bold text-white">
            BOSS DEFEATED! Gold Tile + Boss Crown + 50 Tokens!
          </h3>
          <p className="text-xs text-amber-100">{botLog[0]?.bot}</p>
          <button
            type="button"
            onClick={() => setBossIdx((n) => n + 1)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
          >
            Challenge Next Boss <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <form onSubmit={handleAttack} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-300">
              Type a 1–2 sentence correction to hit the Boss {powerStrike && !usedPower ? "(⚡ Power Strike Ready!)" : ""}:
            </label>
            <button
              type="button"
              onClick={() =>
                setReply(`Actually that's wrong! For ${concept.title}, remember: `)
              }
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-[10px] font-bold text-cyan-300 hover:border-cyan-400"
            >
              + Starter Sentence
            </button>
          </div>
          <textarea
            rows={3}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder={`Catch their mistake and explain the real rule for ${concept.title}...`}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={checking || !reply.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-rose-500 px-5 py-2.5 text-xs font-extrabold text-slate-950 hover:brightness-110 disabled:opacity-50"
          >
            {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
            Launch Correction Strike
          </button>
        </form>
      )}

      {botLog.length > 0 && (
        <div className="space-y-3 border-t border-slate-800 pt-4">
          {botLog.map((entry, i) => (
            <div key={i} className="elevated-card rounded-xl border p-4 text-xs space-y-2.5">
              <div className="flex justify-between font-mono font-bold">
                <span className="inline-flex items-center gap-1.5 text-cyan-300">
                  <PenTool className="h-3.5 w-3.5 text-rose-400" />
                  Examiner&apos;s Red Pen X-Ray:
                </span>
                <span className={entry.damage > 0 ? "text-emerald-400" : "text-rose-400"}>
                  {entry.damage > 0 ? `-${entry.damage} HP HIT!` : "0 DMG — Blocked"}
                </span>
              </div>

              <p className="font-mono leading-6">
                {(entry.redPen?.tokens || []).map((tok) =>
                  tok.kind === "mark" ? (
                    <span
                      key={tok.id}
                      className="rounded bg-cyan-400/20 px-1 py-0.5 font-extrabold text-cyan-200"
                    >
                      {tok.text}
                    </span>
                  ) : tok.kind === "filler" ? (
                    <span key={tok.id} className="text-slate-500 opacity-65">
                      {tok.text}
                    </span>
                  ) : (
                    <span key={tok.id} className="text-slate-200">
                      {tok.text}
                    </span>
                  )
                )}
              </p>

              {entry.redPen?.missingTriggers?.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[10px] font-bold uppercase text-rose-400">
                    Missing Triggers:
                  </span>
                  {entry.redPen.missingTriggers.map((w) => (
                    <span
                      key={w}
                      className="rounded bg-rose-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-300 underline decoration-rose-400 decoration-wavy underline-offset-2"
                    >
                      {w}
                    </span>
                  ))}
                </div>
              )}

              <p className="text-amber-200">
                <strong>Bot:</strong> {entry.bot}
              </p>

              {entry.roast && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-orange-400/40 bg-orange-500/10 px-3 py-2 text-orange-200">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Flame className="h-3.5 w-3.5 shrink-0 text-orange-400" />
                    {entry.roast}
                  </span>
                  <button
                    type="button"
                    onClick={onToggleRoastMode}
                    title="Mute roasts"
                    className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold text-orange-300 hover:bg-orange-500/20"
                  >
                    <VolumeX className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. HEATMAP MATCH-UP (Combo Fever 2x + S/A/B Rank + Crown!)                 */
/* -------------------------------------------------------------------------- */
function MatchUpGame({ deck, timeFreeze, sfxEnabled, onReward }) {
  const startClock = timeFreeze ? 55 : 45;
  const [mode, setMode] = useState("definitions");
  const [pairs, setPairs] = useState([]);
  const [rightList, setRightList] = useState([]);
  const [selLeft, setSelLeft] = useState(null);
  const [matched, setMatched] = useState([]);
  const [combo, setCombo] = useState(1);
  const [mistakes, setMistakes] = useState(0);
  const [wrongId, setWrongId] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(startClock);
  const [done, setDone] = useState(false);

  function setup(m = mode) {
    const slice = [...deck.concepts].sort(() => Math.random() - 0.5).slice(0, 6);
    const built = slice.map((c) => {
      const txt = m === "traps" ? c.common_trap : c.summary_standard;
      return {
        id: c.id,
        left: c.title,
        right: txt.length > 92 ? `${txt.slice(0, 89)}…` : txt,
      };
    });
    setPairs(built);
    setRightList([...built].sort(() => Math.random() - 0.5));
    setSelLeft(null);
    setMatched([]);
    setCombo(1);
    setMistakes(0);
    setWrongId(null);
    setSecondsLeft(startClock);
    setDone(false);
  }

  useEffect(() => {
    setup(mode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deck.id, mode, startClock]);

  useEffect(() => {
    if (done || secondsLeft <= 0) return undefined;
    const t = setTimeout(() => {
      if (secondsLeft <= 1) {
        setSecondsLeft(0);
        setDone(true);
        playSfx("wrong", sfxEnabled);
      } else setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => clearTimeout(t);
  }, [done, secondsLeft, sfxEnabled]);

  const feverOn = combo >= 3;
  const finalRank =
    matched.length < pairs.length
      ? "C"
      : mistakes === 0 && secondsLeft >= 15
      ? "S"
      : mistakes <= 2
      ? "A"
      : "B";

  function pickRight(item) {
    if (!selLeft || matched.includes(item.id) || done) return;
    if (selLeft === item.id) {
      const next = [...matched, item.id];
      const gained = 20 * combo;
      setMatched(next);
      setSelLeft(null);
      setCombo((c) => Math.min(5, c + 1));
      playSfx(combo >= 3 ? "flipGreen" : "correct", sfxEnabled);

      if (next.length === pairs.length) {
        setDone(true);
        const timeBonus = secondsLeft * 3;
        const rank = mistakes === 0 && secondsLeft >= 15 ? "S" : mistakes <= 2 ? "A" : "B";
        const wonCrown = rank === "S" || rank === "A";
        playSfx("streak5x", sfxEnabled);
        launchConfetti({ count: 70 });
        onReward({
          xp: gained + timeBonus,
          tokens: wonCrown ? 50 : 25,
          crown: wonCrown ? "matchup" : null,
          label: `${rank}-Rank Clear! +${gained + timeBonus} XP & +${wonCrown ? 50 : 25} Tokens!`,
        });
      } else {
        onReward({ xp: gained });
      }
    } else {
      playSfx("wrong", sfxEnabled);
      setCombo(1);
      setMistakes((m) => m + 1);
      setWrongId(item.id);
      setSecondsLeft((s) => Math.max(1, s - 2));
      setTimeout(() => setWrongId(null), 450);
    }
  }

  return (
    <div
      className={`surface-card rounded-2xl border p-6 shadow-xl space-y-5 transition-all ${
        feverOn && !done ? "ring-2 ring-amber-400 shadow-[0_0_40px_rgba(251,191,36,0.22)]" : ""
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-emerald-400">
            <Grid className="h-4 w-4" /> HeatMap Match-Up · Goal: A or S-Rank for Crown
          </span>
          <h2 className="mt-0.5 font-display text-2xl font-bold text-white">
            Match Concepts to {mode === "definitions" ? "Definitions" : "Common Traps"}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {feverOn && !done && (
            <span className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 font-mono text-xs font-extrabold text-slate-950 animate-pulse">
              <Sparkles className="h-3.5 w-3.5" /> FEVER {combo}×
            </span>
          )}
          <div className="inline-flex rounded-xl bg-slate-950 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setMode("definitions")}
              className={`rounded-lg px-3 py-1 ${
                mode === "definitions" ? "bg-emerald-400 text-slate-950" : "text-slate-400"
              }`}
            >
              Definitions
            </button>
            <button
              type="button"
              onClick={() => setMode("traps")}
              className={`rounded-lg px-3 py-1 ${
                mode === "traps" ? "bg-emerald-400 text-slate-950" : "text-slate-400"
              }`}
            >
              Common Traps
            </button>
          </div>
          <span
            className={`rounded-xl px-3.5 py-1.5 font-mono text-xs font-extrabold ${
              secondsLeft <= 10 ? "bg-rose-600 text-white" : "bg-slate-800 text-cyan-300"
            }`}
          >
            {secondsLeft}s {timeFreeze ? "(+10s)" : ""}
          </span>
        </div>
      </div>

      {done ? (
        <div className="tile-gold rounded-2xl border p-6 text-center space-y-3 animate-float-in">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400 font-display text-4xl font-extrabold text-slate-950">
            {finalRank}
          </div>
          <h3 className="font-display text-2xl font-bold text-white">
            {matched.length === pairs.length
              ? `Rank ${finalRank} Clear with ${secondsLeft}s Left! (${mistakes} mistakes)`
              : `Time's Up! (${matched.length}/${pairs.length} Matched)`}
          </h3>
          <button
            type="button"
            onClick={() => setup(mode)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-5 py-2.5 text-xs font-extrabold text-slate-950"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Play New Board
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            {pairs.map((p) => {
              const isDone = matched.includes(p.id);
              const isSel = selLeft === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={isDone}
                  onClick={() => setSelLeft(p.id)}
                  className={`w-full rounded-xl border p-3.5 text-left text-xs font-bold transition ${
                    isDone
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400 line-through opacity-40"
                      : isSel
                      ? "border-cyan-400 bg-cyan-400 text-slate-950 scale-[1.01]"
                      : "border-slate-700 bg-slate-900/80 text-white hover:border-cyan-400/50"
                  }`}
                >
                  {p.left}
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            {rightList.map((p) => {
              const isDone = matched.includes(p.id);
              const isWrong = wrongId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={isDone || !selLeft}
                  onClick={() => pickRight(p)}
                  className={`w-full rounded-xl border p-3.5 text-left text-xs leading-relaxed transition ${
                    isDone
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400 opacity-40"
                      : isWrong
                      ? "border-rose-500 bg-rose-500/25 text-rose-100"
                      : "border-slate-700 bg-slate-900/80 text-slate-200 hover:border-emerald-400 disabled:opacity-60"
                  }`}
                >
                  {p.right}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. BRAIN-SYNC GHOST RACE (Live Track, 1st/2nd Position Badge & Crown!)     */
/* -------------------------------------------------------------------------- */
function GhostRaceGame({ deck, ghostTurbo, ghostRun, sfxEnabled, onSaveGhostRun, onReward }) {
  const questions = useMemo(
    () =>
      deck.concepts
        .filter((c) => c.questions?.[0])
        .slice(0, 5)
        .map((c) => ({ concept: c, question: c.questions[0] })),
    [deck]
  );

  const targetGhost = ghostRun || {
    label: "Demo Ghost",
    accuracy: 80,
    totalSec: 26,
    checkpoints: [4.8, 10.2, 15.6, 21.0, 26.0],
  };

  const [started, setStarted] = useState(false);
  const [qIdx, setQIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [myCheckpoints, setMyCheckpoints] = useState([]);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!started || finished) return undefined;
    const id = setInterval(() => setElapsed((e) => Number((e + 0.1).toFixed(1))), 100);
    return () => clearInterval(id);
  }, [started, finished]);

  const ghostCompleted = started
    ? (targetGhost.checkpoints || []).filter((ts) => elapsed >= ts).length
    : 0;
  const ghostPct = Math.min(
    100,
    Math.round(
      ((ghostCompleted +
        (ghostCompleted < questions.length
          ? Math.min(
              0.9,
              Math.max(
                0,
                (elapsed - (targetGhost.checkpoints?.[ghostCompleted - 1] || 0)) /
                  Math.max(
                    1,
                    (targetGhost.checkpoints?.[ghostCompleted] || targetGhost.totalSec) -
                      (targetGhost.checkpoints?.[ghostCompleted - 1] || 0)
                  )
              )
            )
          : 0)) /
        Math.max(1, questions.length)) *
        100
    )
  );
  const myPct = Math.round(((finished ? questions.length : qIdx) / Math.max(1, questions.length)) * 100);
  const inFirstPlace = myPct >= ghostPct;

  function answer(optIdx) {
    const cur = questions[qIdx];
    const hit = optIdx === cur.question.correct_index;
    const nextCorrect = correct + (hit ? 1 : 0);
    const nextChecks = [...myCheckpoints, elapsed];
    setCorrect(nextCorrect);
    setMyCheckpoints(nextChecks);
    playSfx(hit ? "correct" : "wrong", sfxEnabled);

    if (qIdx + 1 >= questions.length) {
      setFinished(true);
      const acc = Math.round((nextCorrect / questions.length) * 100);
      const isPb =
        acc > targetGhost.accuracy ||
        (acc === targetGhost.accuracy && elapsed < targetGhost.totalSec);
      const turboXp = ghostTurbo ? 50 : 0;

      if (isPb) {
        onSaveGhostRun({
          label: "Your PB Ghost",
          accuracy: acc,
          totalSec: Math.max(3, Number(elapsed.toFixed(1))),
          checkpoints: nextChecks,
        });
        playSfx("streak5x", sfxEnabled);
        launchConfetti({ count: 80 });
        onReward({
          xp: 100 + turboXp,
          tokens: 55,
          crown: "ghost",
          label: `1ST PLACE PB (${acc}% in ${elapsed.toFixed(1)}s)! Ghost Crown + 55 Tokens!`,
        });
      } else {
        onReward({
          xp: 45 + turboXp,
          tokens: 20,
          label: `Ghost Race finished (${acc}% in ${elapsed.toFixed(1)}s) +${45 + turboXp} XP & +20 Tokens`,
        });
      }
    } else {
      setQIdx((n) => n + 1);
    }
  }

  useEffect(() => {
    if (!started || finished) return undefined;
    function onKey(e) {
      const n = ["1", "2", "3", "4"].indexOf(e.key);
      if (n !== -1 && n < (questions[qIdx]?.question?.options?.length || 0)) answer(n);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, finished, qIdx, elapsed, correct, myCheckpoints]);

  function startRun() {
    setStarted(true);
    setQIdx(0);
    setCorrect(0);
    setElapsed(0);
    setMyCheckpoints([]);
    setFinished(false);
  }

  const finalAcc = Math.round((correct / Math.max(1, questions.length)) * 100);
  const beatGhost =
    finished &&
    (finalAcc > targetGhost.accuracy ||
      (finalAcc === targetGhost.accuracy && elapsed < targetGhost.totalSec));

  return (
    <div className="surface-card rounded-2xl border p-6 shadow-xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-cyan-300">
            <Ghost className="h-4 w-4" /> Brain-Sync Ghost Race · Goal: Beat Ghost for Crown
          </span>
          <h2 className="mt-0.5 font-display text-2xl font-bold text-white">
            Beat {targetGhost.label} ({targetGhost.accuracy}% in {targetGhost.totalSec}s)
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {started && !finished && (
            <span
              className={`rounded-xl px-3 py-1.5 font-mono text-xs font-extrabold ${
                inFirstPlace
                  ? "bg-emerald-400 text-slate-950"
                  : "bg-rose-500/20 text-rose-300 border border-rose-500/40"
              }`}
            >
              {inFirstPlace ? "1ST PLACE ⚡" : "2ND — PUSH!"}
            </span>
          )}
          <span className="rounded-xl bg-slate-800 px-3.5 py-1.5 font-mono text-sm font-extrabold text-white">
            {elapsed.toFixed(1)}s
          </span>
        </div>
      </div>

      {/* Live Checkered-Flag Track */}
      <div className="elevated-card rounded-2xl border p-4 space-y-3">
        <div className="space-y-1">
          <div className="flex justify-between font-mono text-xs font-bold">
            <span className="text-emerald-400">⚡ YOU ({myPct}%)</span>
            <span className="inline-flex items-center gap-1 text-slate-300">
              {correct}/{questions.length} right <Flag className="h-3.5 w-3.5 text-amber-300" />
            </span>
          </div>
          <div className="h-3.5 overflow-hidden rounded-full bg-slate-900">
            <div
              style={{ width: `${Math.max(4, myPct)}%` }}
              className="h-full rounded-full bg-emerald-400 shadow-[0_0_14px_rgba(52,211,153,0.7)] transition-all duration-300"
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between font-mono text-xs font-bold text-cyan-300/80">
            <span>👻 {targetGhost.label} ({ghostPct}%)</span>
            <span>Finish: {targetGhost.totalSec}s</span>
          </div>
          <div className="h-3.5 overflow-hidden rounded-full bg-slate-900/70">
            <div
              style={{ width: `${Math.max(4, ghostPct)}%` }}
              className="h-full rounded-full bg-cyan-400/45 backdrop-blur-sm transition-all duration-100"
            />
          </div>
        </div>
      </div>

      {!started ? (
        <div className="py-6 text-center space-y-3">
          <p className="text-sm text-slate-300">
            Sprint 5 questions faster &amp; more accurately than the Ghost to win the Ghost Crown +
            55 Tokens!
          </p>
          <button
            type="button"
            onClick={startRun}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-6 py-3 text-sm font-extrabold text-slate-950"
          >
            <Zap className="h-4 w-4" /> Start Ghost Race
          </button>
        </div>
      ) : finished ? (
        <div className="tile-gold rounded-2xl border p-6 text-center space-y-3 animate-float-in">
          <Trophy className={`mx-auto h-11 w-11 ${beatGhost ? "text-amber-300" : "text-slate-400"}`} />
          <h3 className="font-display text-2xl font-bold text-white">
            {beatGhost
              ? "1ST PLACE PERSONAL BEST! Ghost Crown + 55 Tokens!"
              : "Photo Finish — Ghost Held On! (+20 Tokens)"}
          </h3>
          <p className="font-mono text-xs text-slate-200">
            You: {finalAcc}% in {elapsed.toFixed(1)}s vs Ghost: {targetGhost.accuracy}% in{" "}
            {targetGhost.totalSec}s
          </p>
          <button
            type="button"
            onClick={startRun}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400 px-5 py-2.5 text-xs font-extrabold text-slate-950"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Rematch Ghost
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="font-mono text-xs text-cyan-300">
            Q{qIdx + 1}/{questions.length} · {questions[qIdx].concept.title}
          </div>
          <h3 className="font-display text-xl font-bold text-white">
            {questions[qIdx].question.prompt}
          </h3>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {questions[qIdx].question.options.map((opt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => answer(i)}
                className="flex items-start gap-2.5 rounded-xl border border-slate-700 bg-slate-900/80 p-3.5 text-left text-sm font-semibold text-white transition hover:border-emerald-400"
              >
                <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-cyan-300">
                  {i + 1}
                </span>
                <span>{opt}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
