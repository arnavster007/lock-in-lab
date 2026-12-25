import React, { useState } from "react";
import {
  Sparkles,
  ArrowRight,
  Loader2,
  Trash2,
  KeyRound,
  AlertCircle,
  BookOpen,
  Layers,
  PenTool,
} from "lucide-react";
import { ACADEMIC_LEVELS } from "../data/levels";
import { DEMO_DECKS } from "../data/demoDecks";
import { generateMasteryDeck, getSavedApiKey, runGeminiRedPen, saveApiKey } from "../services/gemini";
import { analyzeExaminerRedPen, getDeckStats } from "../utils/state";

export default function ImportTab({
  level,
  localOnlyMode = false,
  onChangeLevel,
  decks,
  activeDeckId,
  simDaysOffset,
  onDeckCreated,
  onSelectDeck,
  onDeleteDeck,
  onNotify,
}) {
  const [notes, setNotes] = useState("");
  const [redPenOn, setRedPenOn] = useState(false);
  const [geminiTriggers, setGeminiTriggers] = useState([]);
  const [redPenLoading, setRedPenLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [apiKeyInput, setApiKeyInput] = useState(getSavedApiKey);
  const [showKeyBox, setShowKeyBox] = useState(false);

  async function handleGenerate(inputText, overrideLevel = level) {
    setError("");
    setLoading(true);
    try {
      const { deckData, starterMastery, notice } = await generateMasteryDeck(inputText, {
        level: overrideLevel,
        apiKey: localOnlyMode ? "" : apiKeyInput,
      });
      onDeckCreated(deckData, { starterMastery });
      if (notice) onNotify({ type: "amber", text: notice });
      else
        onNotify({
          type: "emerald",
          text: `Generated "${deckData.deck_title}" (${deckData.concepts.length} concepts · ${overrideLevel})!`,
        });
    } catch (err) {
      setError(err.message || "Could not generate mastery grid.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-7 animate-float-in">
      {/* Hero Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-cyan-300">
            <Sparkles className="h-3.5 w-3.5" />
            Universal Study Engine · All Ages &amp; Levels
          </span>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Turn any notes into a{" "}
            <span className="bg-gradient-to-r from-cyan-400 via-emerald-400 to-indigo-400 bg-clip-text text-transparent">
              live mastery heatmap
            </span>
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
            Paste class notes, textbook bullet points, or a lecture syllabus — or launch one of 3
            pre-cached decks across Primary, GCSE, and University levels.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowKeyBox((v) => !v)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:border-cyan-400/50 hover:text-white"
        >
          <KeyRound className="h-3.5 w-3.5 text-cyan-400" />
          {apiKeyInput ? "Gemini Key Saved" : "Add Gemini API Key"}
        </button>
      </div>

      {/* Optional Gemini Key Drawer */}
      {showKeyBox && (
        <div className="surface-card flex flex-wrap items-center gap-2 rounded-2xl border p-4 animate-float-in">
          <input
            type="password"
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
            placeholder="Paste free Google AI Studio VITE_GEMINI_API_KEY (optional — demo decks work offline!)"
            className="min-w-[240px] flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              saveApiKey(apiKeyInput);
              setShowKeyBox(false);
              onNotify({ type: "emerald", text: "Gemini API key saved locally in browser." });
            }}
            className="rounded-xl bg-cyan-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-300"
          >
            Save Key
          </button>
        </div>
      )}

      {/* 3 One-Click Pre-Cached Demo Decks Spanning All Ages */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-400">
            3 One-Click Pre-Cached Demo Decks (Zero API Wait)
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {DEMO_DECKS.map((demo) => (
            <div
              key={demo.key}
              className="surface-card group flex flex-col justify-between rounded-2xl border p-5 transition hover:-translate-y-0.5 hover:border-cyan-400/50"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-indigo-500/20 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-indigo-300">
                    {demo.badge}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    {demo.data.concepts.length} tiles
                  </span>
                </div>
                <h3 className="mt-2.5 font-display text-lg font-bold text-white">
                  {demo.data.deck_title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{demo.tagline}</p>
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-slate-800 pt-3.5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    onChangeLevel(demo.data.level);
                    setNotes(demo.sampleNotes);
                    handleGenerate(demo.sampleNotes, demo.data.level);
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 transition hover:brightness-110 disabled:opacity-50"
                >
                  Launch Grid
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChangeLevel(demo.data.level);
                    setNotes(demo.sampleNotes);
                  }}
                  className="rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                >
                  Paste
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Main Paste Notes + Year/Level Selector Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleGenerate(notes, level);
        }}
        className="surface-card rounded-2xl border p-6 shadow-xl space-y-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <label htmlFor="notes-box" className="font-display text-base font-bold text-white">
              Paste Any Study Notes, Syllabus, or Textbook Bullets
            </label>
            <p className="text-xs text-slate-400">
              Explanations, micro-questions, and AI Saboteur lies adapt automatically to your chosen
              level.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="tab1-level-select"
              className="font-mono text-[10px] font-bold uppercase text-slate-400"
            >
              Year / Level:
            </label>
            <select
              id="tab1-level-select"
              value={level}
              onChange={(e) => onChangeLevel(e.target.value)}
              className="rounded-xl border border-cyan-400/40 bg-slate-950 px-3 py-2 text-xs font-bold text-cyan-200 focus:border-cyan-400 focus:outline-none"
            >
              {ACADEMIC_LEVELS.map((lv) => (
                <option key={lv.id} value={lv.id}>
                  {lv.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <textarea
          id="notes-box"
          rows={7}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Paste bullet points from Biology, Maths, History, Python, Economics, Psychology, Languages, Medicine — anything you need to master..."
          className="w-full resize-y rounded-xl border border-slate-700/80 bg-slate-950/90 p-4 font-mono text-xs leading-relaxed text-slate-100 placeholder-slate-500 focus:border-cyan-400 focus:outline-none sm:text-sm"
        />

        {/* 1. Examiner's Red Pen (Mark-Scheme X-Ray) */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={async () => {
                const next = !redPenOn;
                setRedPenOn(next);
                if (next && notes.trim() && apiKeyInput && !localOnlyMode) {
                  setRedPenLoading(true);
                  const aiRes = await runGeminiRedPen(notes, { level, apiKey: apiKeyInput });
                  if (aiRes?.missing_triggers) setGeminiTriggers(aiRes.missing_triggers);
                  setRedPenLoading(false);
                }
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                redPenOn
                  ? "border-cyan-400 bg-cyan-500/20 text-cyan-200 shadow-sm shadow-cyan-500/20"
                  : "border-slate-700 bg-slate-900 text-slate-300 hover:border-cyan-400/50"
              }`}
            >
              <PenTool className="h-3.5 w-3.5 text-rose-400" />
              Examiner&apos;s Red Pen (Mark-Scheme X-Ray): {redPenOn ? "ON" : "OFF"}
            </button>

            {redPenOn && notes.trim() && (() => {
              const scan = analyzeExaminerRedPen(notes);
              return (
                <div className="flex flex-wrap gap-3 font-mono text-[10px] font-bold">
                  <span className="text-cyan-300">■ {scan.markHits} Mark-Earning</span>
                  <span className="text-slate-500">■ {scan.fillerHits} Filler/Vague</span>
                  <span className="text-rose-400 underline decoration-wavy">
                    Missing Triggers
                  </span>
                </div>
              );
            })()}
          </div>

          {redPenOn && (
            <div className="elevated-card rounded-xl border border-cyan-400/30 p-4 text-xs leading-relaxed space-y-3 animate-float-in">
              {!notes.trim() ? (
                <p className="text-slate-400">
                  Paste your notes above (or click &ldquo;Paste&rdquo; on any Demo Deck) to run
                  Mark-Scheme X-Ray: mark-earning keywords glow cyan, filler fades grey, and missing
                  trigger words underline in coral.
                </p>
              ) : (() => {
                const scan = analyzeExaminerRedPen(notes);
                const mergedMissing = Array.from(
                  new Set([...geminiTriggers, ...scan.missingTriggers])
                ).slice(0, 4);
                return (
                  <>
                    <p className="whitespace-pre-wrap font-mono text-xs leading-6">
                      {scan.tokens.map((tok) =>
                        tok.kind === "mark" ? (
                          <span
                            key={tok.id}
                            className="rounded bg-cyan-400/20 px-1 py-0.5 font-extrabold text-cyan-200 shadow-[0_0_10px_rgba(34,211,238,0.28)]"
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
                    {(mergedMissing.length > 0 || redPenLoading) && (
                      <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 pt-2.5">
                        <span className="font-mono text-[10px] font-extrabold uppercase text-rose-400">
                          {redPenLoading ? "Scanning missing triggers…" : "Missing Trigger Words:"}
                        </span>
                        {mergedMissing.map((word) => (
                          <span
                            key={word}
                            className="rounded bg-rose-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-rose-300 underline decoration-rose-400 decoration-wavy underline-offset-4"
                          >
                            {word}
                          </span>
                        ))}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          )}
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-xs text-slate-500">
            {notes.length.toLocaleString()} chars · Adapts to{" "}
            <strong className="text-cyan-300">{level}</strong>
          </span>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 via-cyan-400 to-indigo-500 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Extracting Concepts with Gemini…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate Mastery Grid
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </form>

      {/* Saved Deck Switcher Pills */}
      {decks.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-slate-400">
            <Layers className="h-3.5 w-3.5" />
            Saved Decks ({decks.length}) — Click to Switch
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {decks.map((d) => {
              const s = getDeckStats(d, simDaysOffset);
              const isActive = d.id === activeDeckId;
              return (
                <div
                  key={d.id}
                  onClick={() => onSelectDeck(d.id, true)}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-2.5 transition ${
                    isActive
                      ? "border-cyan-400 bg-cyan-500/15 text-white shadow-md shadow-cyan-500/15"
                      : "surface-card text-slate-300 hover:border-slate-500"
                  }`}
                >
                  <BookOpen className="h-4 w-4 text-cyan-400" />
                  <div>
                    <div className="text-xs font-bold">{d.deck_title}</div>
                    <div className="flex items-center gap-2 font-mono text-[10px] text-slate-400">
                      <span>{d.level}</span>
                      <span>·</span>
                      <span className="text-rose-400">{s.red}R</span>
                      <span className="text-amber-400">{s.amber}A</span>
                      <span className="text-emerald-400">{s.green}G</span>
                    </div>
                  </div>
                  {decks.length > 1 && (
                    <button
                      type="button"
                      title="Delete deck"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteDeck(d.id);
                      }}
                      className="ml-1 rounded-lg p-1 text-slate-500 hover:bg-rose-500/20 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
