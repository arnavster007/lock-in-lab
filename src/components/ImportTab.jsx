import React, { useRef, useState } from "react";
import {
  Camera,
  Upload,
  Sparkles,
  ArrowRight,
  Loader2,
  Trash2,
  KeyRound,
  AlertCircle,
  BookOpen,
  FileText,
  Image as ImageIcon,
  X,
  CheckCircle2,
} from "lucide-react";
import { ACADEMIC_LEVELS } from "../data/levels";
import { DEMO_DECKS } from "../data/demoDecks";
import {
  generateDeckFromTestPhoto,
  generateMasteryDeck,
  getSavedApiKey,
  saveApiKey,
} from "../services/gemini";
import { getDeckStats } from "../utils/state";

/**
 * Generates a realistic marked test-paper PNG data URL so judges & students can test
 * photo-to-revision-doc scanning in one click even without a paper on their desk.
 */
function buildSampleTestPhotoDataUrl(kind = "science-test") {
  const isMaths = kind === "maths-test";
  const svg = isMaths
    ? `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="540" viewBox="0 0 840 540">
        <rect width="840" height="540" fill="#fcfaf2" rx="18"/>
        <rect x="24" y="24" width="792" height="492" fill="none" stroke="#d6d3c4" stroke-width="2" rx="10"/>
        <text x="48" y="72" font-family="Georgia, serif" font-size="26" font-weight="bold" fill="#1e293b">Year 6 Maths Quiz — Fractions &amp; Ratios</text>
        <text x="640" y="74" font-family="sans-serif" font-size="28" font-weight="bold" fill="#dc2626">Score: 3 / 5</text>
        <line x1="48" y1="92" x2="792" y2="92" stroke="#cbd5e1" stroke-width="2"/>
        <text x="52" y="138" font-family="sans-serif" font-size="18" font-weight="bold" fill="#334155">1. Work out: 1/2 + 1/4 =</text>
        <text x="90" y="170" font-family="Comic Sans MS, cursive" font-size="20" fill="#1d4ed8">2/6</text>
        <text x="200" y="170" font-family="sans-serif" font-size="20" font-weight="bold" fill="#dc2626">✗  Match denominators first! (3/4)</text>
        <text x="52" y="228" font-family="sans-serif" font-size="18" font-weight="bold" fill="#334155">2. Calculate: 2/3 ÷ 4/5 =</text>
        <text x="90" y="260" font-family="Comic Sans MS, cursive" font-size="20" fill="#1d4ed8">3/2 × 4/5 = 12/10</text>
        <text x="310" y="260" font-family="sans-serif" font-size="20" font-weight="bold" fill="#dc2626">✗  Keep-Change-Flip the 2nd fraction!</text>
        <text x="52" y="318" font-family="sans-serif" font-size="18" font-weight="bold" fill="#334155">3. Share £30 in the ratio 2 : 3</text>
        <text x="90" y="350" font-family="Comic Sans MS, cursive" font-size="20" fill="#1d4ed8">30 ÷ 2 = £15 and 30 ÷ 3 = £10</text>
        <text x="410" y="350" font-family="sans-serif" font-size="19" font-weight="bold" fill="#d97706">~ Add parts first (2+3=5)</text>
        <text x="52" y="408" font-family="sans-serif" font-size="18" font-weight="bold" fill="#334155">4. Find 15% of 80</text>
        <text x="90" y="440" font-family="Comic Sans MS, cursive" font-size="20" fill="#1d4ed8">10% = 8, 5% = 4 → 12</text>
        <text x="360" y="440" font-family="sans-serif" font-size="22" font-weight="bold" fill="#16a34a">✓ Great method!</text>
        <text x="52" y="488" font-family="sans-serif" font-size="18" font-weight="bold" fill="#334155">5. Write an equivalent fraction to 3/5:  6/10</text>
        <text x="460" y="488" font-family="sans-serif" font-size="22" font-weight="bold" fill="#16a34a">✓ Correct!</text>
      </svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="540" viewBox="0 0 840 540">
        <rect width="840" height="540" fill="#fcfaf2" rx="18"/>
        <rect x="24" y="24" width="792" height="492" fill="none" stroke="#d6d3c4" stroke-width="2" rx="10"/>
        <text x="48" y="72" font-family="Georgia, serif" font-size="26" font-weight="bold" fill="#1e293b">Biology Test Paper — Cells &amp; Osmosis</text>
        <text x="640" y="74" font-family="sans-serif" font-size="28" font-weight="bold" fill="#dc2626">Score: 2 / 5</text>
        <line x1="48" y1="92" x2="792" y2="92" stroke="#cbd5e1" stroke-width="2"/>
        <text x="52" y="138" font-family="sans-serif" font-size="18" font-weight="bold" fill="#334155">1. Define Osmosis (2 marks):</text>
        <text x="80" y="168" font-family="Comic Sans MS, cursive" font-size="18" fill="#1d4ed8">"Movement of sugar and salt from high to low"</text>
        <text x="470" y="168" font-family="sans-serif" font-size="18" font-weight="bold" fill="#dc2626">✗ Water ONLY + membrane!</text>
        <text x="52" y="222" font-family="sans-serif" font-size="18" font-weight="bold" fill="#334155">2. Why does Active Transport need mitochondria?</text>
        <text x="80" y="252" font-family="Comic Sans MS, cursive" font-size="18" fill="#1d4ed8">"Because it goes from high to low passively"</text>
        <text x="465" y="252" font-family="sans-serif" font-size="18" font-weight="bold" fill="#dc2626">✗ Low → High needs energy!</text>
        <text x="52" y="306" font-family="sans-serif" font-size="18" font-weight="bold" fill="#334155">3. Convert 2 mm into µm for Magnification (I = A × M):</text>
        <text x="80" y="336" font-family="Comic Sans MS, cursive" font-size="18" fill="#1d4ed8">"2 × 100 = 200 µm"</text>
        <text x="310" y="336" font-family="sans-serif" font-size="18" font-weight="bold" fill="#dc2626">✗ 1 mm = 1,000 µm (not 100!)</text>
        <text x="52" y="390" font-family="sans-serif" font-size="18" font-weight="bold" fill="#334155">4. What is the role of Mitochondria?</text>
        <text x="80" y="420" font-family="Comic Sans MS, cursive" font-size="18" fill="#1d4ed8">"Makes energy for the cell"</text>
        <text x="360" y="420" font-family="sans-serif" font-size="18" font-weight="bold" fill="#d97706">~ Say "releases energy"!</text>
        <text x="52" y="476" font-family="sans-serif" font-size="18" font-weight="bold" fill="#334155">5. Name 2 parts only in plant cells: Cell wall &amp; Chloroplasts</text>
        <text x="570" y="476" font-family="sans-serif" font-size="21" font-weight="bold" fill="#16a34a">✓ Full marks!</text>
      </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

async function svgDataUrlToPngBase64(svgDataUrl) {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 840;
      canvas.height = 540;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const pngUrl = canvas.toDataURL("image/png");
      resolve({ dataUrl: pngUrl, base64: pngUrl.split(",")[1], mimeType: "image/png" });
    };
    img.onerror = () => resolve({ dataUrl: svgDataUrl, base64: "", mimeType: "image/png" });
    img.src = svgDataUrl;
  });
}

export default function ImportTab({
  level,
  onChangeLevel,
  decks,
  activeDeckId,
  onDeckCreated,
  onSelectDeck,
  onDeleteDeck,
  onNotify,
}) {
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const [photo, setPhoto] = useState(null); // { previewUrl, base64, mimeType, fileName, sampleKey }
  const [extraNote, setExtraNote] = useState("");
  const [notes, setNotes] = useState("");
  const [showTextMode, setShowTextMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [apiKeyInput, setApiKeyInput] = useState(getSavedApiKey);
  const [showKeyBox, setShowKeyBox] = useState(false);

  function handleFileChosen(file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please pick a photo file (JPG, PNG, or WebP).");
      return;
    }
    setError("");
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : "";
      setPhoto({
        previewUrl: dataUrl,
        base64,
        mimeType: file.type || "image/jpeg",
        fileName: file.name,
        sampleKey: null,
      });
    };
    reader.readAsDataURL(file);
  }

  async function handleLoadSamplePhoto(kind) {
    setError("");
    const svgUrl = buildSampleTestPhotoDataUrl(kind);
    const png = await svgDataUrlToPngBase64(svgUrl);
    if (kind === "maths-test") onChangeLevel("Primary");
    else onChangeLevel("High/GCSE");
    setPhoto({
      previewUrl: png.dataUrl,
      base64: png.base64,
      mimeType: png.mimeType,
      fileName: kind === "maths-test" ? "sample-maths-quiz.png" : "sample-biology-test.png",
      sampleKey: kind,
    });
  }

  async function handleScanPhoto() {
    if (!photo) return;
    setError("");
    setLoading(true);
    try {
      const targetLevel = photo.sampleKey === "maths-test" ? "Primary" : level;
      const { deckData, starterMastery, notice } = await generateDeckFromTestPhoto({
        base64Data: photo.base64,
        mimeType: photo.mimeType,
        fileName: photo.fileName,
        extraNotes: extraNote,
        sampleKey: photo.sampleKey,
        level: targetLevel,
        apiKey: apiKeyInput,
      });
      onDeckCreated(deckData, {
        starterMastery,
        photoPreview: photo.previewUrl,
        goToTab: "doc",
      });
      onNotify({
        type: "emerald",
        text: notice || `Created "${deckData.deck_title}" Revision Doc & Heatmap!`,
      });
    } catch (err) {
      setError(err.message || "Could not scan that photo. Try again!");
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerateNotes(inputText, overrideLevel = level) {
    setError("");
    setLoading(true);
    try {
      const { deckData, starterMastery, notice } = await generateMasteryDeck(inputText, {
        level: overrideLevel,
        apiKey: apiKeyInput,
      });
      onDeckCreated(deckData, { starterMastery, goToTab: "grid" });
      onNotify({
        type: "emerald",
        text: notice || `Ready! Created "${deckData.deck_title}" (${deckData.concepts.length} topics).`,
      });
    } catch (err) {
      setError(err.message || "Could not create revision pack.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 animate-float-in">
      {/* Simple, Welcoming Hero */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Take a picture of your test,{" "}
            <span className="bg-gradient-to-r from-cyan-400 to-emerald-400 bg-clip-text text-transparent">
              get an instant revision doc
            </span>
          </h1>
          <p className="mt-1.5 text-sm text-slate-300">
            Upload a marked quiz, homework sheet, or class notes. LockIn Lab finds what you missed
            and builds a simple study map, practice quiz, and printable revision guide.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowKeyBox((v) => !v)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:border-cyan-400/50 hover:text-white"
        >
          <KeyRound className="h-3.5 w-3.5 text-cyan-400" />
          {apiKeyInput ? "AI Key Ready" : "Add Gemini Key"}
        </button>
      </div>

      {/* Optional Gemini Key Box */}
      {showKeyBox && (
        <div className="surface-card flex flex-wrap items-center gap-2 rounded-2xl border p-4 animate-float-in">
          <input
            type="password"
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
            placeholder="Paste your free Google Gemini API key to scan any custom photo with AI Vision"
            className="min-w-[240px] flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              saveApiKey(apiKeyInput);
              setShowKeyBox(false);
              onNotify({ type: "emerald", text: "Gemini API key saved in your browser." });
            }}
            className="rounded-xl bg-cyan-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-300"
          >
            Save Key
          </button>
        </div>
      )}

      {/* MAIN FEATURE: Snap or Upload a Picture of a Test */}
      <section className="surface-card rounded-3xl border border-cyan-400/35 p-6 shadow-xl space-y-5">
        {/* Hidden file/camera inputs */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => handleFileChosen(e.target.files?.[0])}
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFileChosen(e.target.files?.[0])}
        />

        {!photo ? (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFileChosen(e.dataTransfer.files?.[0]);
            }}
            className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-cyan-400/40 bg-slate-950/60 px-6 py-9 text-center transition hover:border-cyan-400/80"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/40">
              <Camera className="h-7 w-7" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-white">
              Snap or Upload a Picture of a Test
            </h2>
            <p className="mt-1 max-w-md text-xs text-slate-400">
              Drop any photo of a graded test, worksheet, or notebook page here — we&apos;ll spot the
              wrong answers and turn them into a clean Revision Document.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
              >
                <Camera className="h-4 w-4" />
                Take Photo
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-900 px-5 py-3 text-sm font-bold text-white transition hover:border-cyan-400/60 hover:bg-slate-800"
              >
                <Upload className="h-4 w-4 text-cyan-300" />
                Upload Picture
              </button>
            </div>

            {/* 1-Click Sample Test Photos for Instant Try-Out */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2 border-t border-slate-800/80 pt-5">
              <span className="text-xs font-semibold text-slate-400">
                No test paper nearby? Try a sample photo:
              </span>
              <button
                type="button"
                onClick={() => handleLoadSamplePhoto("science-test")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/20"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Sample Science Test
              </button>
              <button
                type="button"
                onClick={() => handleLoadSamplePhoto("maths-test")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/20"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Sample Maths Quiz (Age 8–11)
              </button>
            </div>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 items-center">
            {/* Photo Preview */}
            <div className="relative overflow-hidden rounded-2xl border border-slate-700 bg-slate-950">
              <img
                src={photo.previewUrl}
                alt="Uploaded test preview"
                className="max-h-72 w-full object-contain"
              />
              <button
                type="button"
                onClick={() => setPhoto(null)}
                aria-label="Remove photo"
                className="absolute right-2.5 top-2.5 rounded-full bg-slate-950/90 p-1.5 text-slate-200 hover:bg-rose-500 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Confirm & Generate */}
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Photo ready: {photo.fileName}
              </div>

              <h2 className="font-display text-2xl font-bold text-white">
                Turn this test into your Revision Document
              </h2>
              <p className="text-xs leading-relaxed text-slate-300">
                We&apos;ll read the questions and marks, highlight the topics you missed in{" "}
                <strong className="text-rose-400">Red</strong>, and build a printable study guide +
                quick practice quiz.
              </p>

              <input
                type="text"
                value={extraNote}
                onChange={(e) => setExtraNote(e.target.value)}
                placeholder="Optional note (e.g. 'Help me with questions 1 and 2')"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleScanPhoto}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 via-cyan-400 to-indigo-400 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating Revision Document…
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Create Revision Doc &amp; Heatmap
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            {error}
          </div>
        )}
      </section>

      {/* Secondary: Paste Notes OR Quick Starter Packs */}
      <section className="surface-card rounded-2xl border p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-cyan-400" />
            <h2 className="font-display text-base font-bold text-white">
              Or Paste Notes / Pick a Ready-Made Topic
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setShowTextMode((v) => !v)}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-cyan-300 hover:border-cyan-400/60"
          >
            {showTextMode ? "Hide Paste Box" : "Paste Text Notes"}
          </button>
        </div>

        {showTextMode && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleGenerateNotes(notes, level);
            }}
            className="space-y-3 animate-float-in"
          >
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Paste bullet points from any subject — Maths, Science, History, English, Coding..."
              className="w-full resize-y rounded-xl border border-slate-700 bg-slate-950 p-3.5 text-xs leading-relaxed text-slate-100 placeholder-slate-500 focus:border-cyan-400 focus:outline-none sm:text-sm"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <select
                aria-label="Study level"
                value={level}
                onChange={(e) => onChangeLevel(e.target.value)}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-bold text-cyan-200 focus:border-cyan-400 focus:outline-none"
              >
                {ACADEMIC_LEVELS.map((lv) => (
                  <option key={lv.id} value={lv.id}>
                    {lv.label}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                disabled={loading || !notes.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-cyan-300 disabled:opacity-50"
              >
                {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                Build Revision Pack
              </button>
            </div>
          </form>
        )}

        {/* 3 Featured Starter Packs */}
        <div className="grid gap-3 md:grid-cols-3">
          {DEMO_DECKS.slice(0, 3).map((demo) => (
            <button
              key={demo.key}
              type="button"
              disabled={loading}
              onClick={() => {
                onChangeLevel(demo.data.level);
                handleGenerateNotes(demo.sampleNotes, demo.data.level);
              }}
              className="elevated-card group flex flex-col justify-between rounded-xl border p-4 text-left transition hover:border-cyan-400/60"
            >
              <div>
                <span className="rounded-md bg-indigo-500/20 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-indigo-300">
                  {demo.badge}
                </span>
                <div className="mt-2 font-display text-sm font-bold text-white group-hover:text-cyan-300">
                  {demo.data.deck_title}
                </div>
                <p className="mt-1 text-xs text-slate-400">{demo.tagline}</p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-cyan-300">
                Open Pack <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Saved Study Packs */}
      {decks.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            My Saved Packs ({decks.length})
          </h3>
          <div className="flex flex-wrap gap-2.5">
            {decks.map((d) => {
              const s = getDeckStats(d);
              const isActive = d.id === activeDeckId;
              return (
                <div
                  key={d.id}
                  onClick={() => onSelectDeck(d.id)}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-2.5 transition ${
                    isActive
                      ? "border-cyan-400 bg-cyan-500/15 text-white"
                      : "surface-card text-slate-300 hover:border-slate-500"
                  }`}
                >
                  <BookOpen className="h-4 w-4 text-cyan-400" />
                  <div>
                    <div className="text-xs font-bold">{d.deck_title}</div>
                    <div className="flex items-center gap-2 font-mono text-[10px] text-slate-400">
                      <span className="text-rose-400">{s.red} Red</span>
                      <span className="text-amber-400">{s.amber} Almost</span>
                      <span className="text-emerald-400">{s.green} Got It</span>
                    </div>
                  </div>
                  {decks.length > 1 && (
                    <button
                      type="button"
                      title="Delete pack"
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
