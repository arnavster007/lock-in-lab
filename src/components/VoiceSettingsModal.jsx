import React, { useEffect, useMemo, useState } from "react";
import { Mic, Volume2, Square, RotateCcw, X, Sparkles } from "lucide-react";
import {
  DEFAULT_VOICE_SETTINGS,
  isRoboticVoice,
  pickBestNaturalVoice,
  rankNaturalVoices,
  scoreSweetFemaleVoice,
  speakWithVoiceSettings,
  stopSpeaking,
} from "../utils/state";
import { GEMINI_TTS_VOICES, getSavedApiKey, saveApiKey } from "../services/gemini";

export default function VoiceSettingsModal({
  voiceSettings = DEFAULT_VOICE_SETTINGS,
  onUpdateVoiceSettings,
  onClose,
}) {
  const settings = { ...DEFAULT_VOICE_SETTINGS, ...voiceSettings };
  const [voices, setVoices] = useState([]);
  const [showAllVoices, setShowAllVoices] = useState(false);
  const [testing, setTesting] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState(getSavedApiKey);
  const [hasGeminiKey, setHasGeminiKey] = useState(() => Boolean(getSavedApiKey()));

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return undefined;
    const load = () => {
      const all = window.speechSynthesis.getVoices() || [];
      setVoices(rankNaturalVoices(all));
    };
    load();
    window.speechSynthesis.addEventListener?.("voiceschanged", load);
    return () => {
      window.speechSynthesis.removeEventListener?.("voiceschanged", load);
      stopSpeaking();
    };
  }, []);

  const bestAutoVoice = useMemo(() => pickBestNaturalVoice(voices), [voices]);

  const visibleVoices = useMemo(() => {
    if (showAllVoices) return voices;
    const filtered = voices.filter((v) => !isRoboticVoice(v) && /^en/i.test(v.lang));
    return filtered.length > 0 ? filtered : voices.filter((v) => !isRoboticVoice(v));
  }, [voices, showAllVoices]);

  function handleTestVoice() {
    if (testing) {
      stopSpeaking();
      setTesting(false);
      return;
    }
    setTesting(true);
    speakWithVoiceSettings(
      "Okay, thank you so much. Have a good revision session with me.",
      settings,
      { onEnd: () => setTesting(false) }
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={() => {
        stopSpeaking();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="voice-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="surface-card w-full max-w-md rounded-2xl border p-6 shadow-2xl space-y-5 animate-float-in"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-3.5">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-cyan-300">
              <Mic className="h-3.5 w-3.5" />
              Read-Aloud Helper
            </span>
            <h2 id="voice-modal-title" className="mt-0.5 font-display text-xl font-bold text-white">
              Voice Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onClose();
            }}
            aria-label="Close voice settings"
            className="rounded-xl border border-slate-700 p-1.5 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Gemini Sweet Human AI Voice */}
        <div className="elevated-card rounded-xl border p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-cyan-300 shrink-0" />
              <div>
                <div className="text-xs font-bold text-white">Human-Like AI Voice (Gemini)</div>
                <div className="text-[11px] text-slate-400">
                  {hasGeminiKey
                    ? "On — ultra-natural, sweet human female voice"
                    : "Paste a free Gemini key below for truly human voice"}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateVoiceSettings({ useGeminiVoice: !(settings.useGeminiVoice !== false) })
              }
              disabled={!hasGeminiKey}
              className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold transition ${
                hasGeminiKey && settings.useGeminiVoice !== false
                  ? "bg-cyan-400 text-slate-950"
                  : "border border-slate-700 bg-slate-900 text-slate-400"
              } disabled:opacity-50`}
            >
              {hasGeminiKey && settings.useGeminiVoice !== false ? "ON" : "OFF"}
            </button>
          </div>

          {!hasGeminiKey && (
            <div className="flex gap-2">
              <input
                type="password"
                value={apiKeyDraft}
                onChange={(e) => setApiKeyDraft(e.target.value)}
                placeholder="Paste free Gemini API key..."
                className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-[11px] text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  saveApiKey(apiKeyDraft);
                  setHasGeminiKey(Boolean(apiKeyDraft.trim()));
                }}
                className="rounded-xl bg-cyan-400 px-3 py-1.5 text-[11px] font-extrabold text-slate-950 hover:bg-cyan-300"
              >
                Enable
              </button>
            </div>
          )}

          {hasGeminiKey && settings.useGeminiVoice !== false && (
            <select
              aria-label="AI Female Voice"
              value={settings.geminiVoice || "Leda"}
              onChange={(e) => onUpdateVoiceSettings({ geminiVoice: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-white focus:border-cyan-400 focus:outline-none"
            >
              {GEMINI_TTS_VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Browser Natural Female Voice Dropdown */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="voice-name-select"
              className="block font-mono text-[11px] font-bold uppercase text-slate-300"
            >
              {hasGeminiKey && settings.useGeminiVoice !== false
                ? "Backup Browser Voice"
                : "Reader Voice"}
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[10px] text-slate-400">
              <input
                type="checkbox"
                checked={showAllVoices}
                onChange={(e) => setShowAllVoices(e.target.checked)}
                className="accent-cyan-400"
              />
              Show all
            </label>
          </div>
          <select
            id="voice-name-select"
            value={settings.voiceName}
            onChange={(e) => onUpdateVoiceSettings({ voiceName: e.target.value })}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs font-semibold text-white focus:border-cyan-400 focus:outline-none"
          >
            <option value="">
              {bestAutoVoice
                ? `Auto — Sweetest Voice (${bestAutoVoice.name})`
                : "Auto — Sweetest Female Voice"}
            </option>
            {visibleVoices.map((v) => {
              const sweetTop = scoreSweetFemaleVoice(v) >= 160;
              return (
                <option key={`${v.name}-${v.lang}`} value={v.name}>
                  {sweetTop ? "★ " : ""}
                  {v.name} ({v.lang})
                </option>
              );
            })}
          </select>
        </div>

        {/* Speed Slider */}
        <div className="elevated-card rounded-xl border p-4 space-y-2">
          <div className="flex items-center justify-between font-mono text-xs font-bold">
            <span className="text-slate-300">Speed</span>
            <span className="text-cyan-300">{Number(settings.voiceRate).toFixed(2)}×</span>
          </div>
          <input
            type="range"
            min="0.8"
            max="1.4"
            step="0.02"
            value={settings.voiceRate}
            onChange={(e) => onUpdateVoiceSettings({ voiceRate: Number(e.target.value) })}
            className="w-full cursor-pointer accent-cyan-400"
          />
          <div className="flex justify-between font-mono text-[10px] text-slate-500">
            <span>Slower</span>
            <span>1.0× Natural</span>
            <span>Faster</span>
          </div>
        </div>

        {/* Warmth / Pitch Slider */}
        <div className="elevated-card rounded-xl border p-4 space-y-2">
          <div className="flex items-center justify-between font-mono text-xs font-bold">
            <span className="text-slate-300">Voice Tone</span>
            <span className="text-indigo-300">{Number(settings.voicePitch).toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="0.85"
            max="1.25"
            step="0.02"
            value={settings.voicePitch}
            onChange={(e) => onUpdateVoiceSettings({ voicePitch: Number(e.target.value) })}
            className="w-full cursor-pointer accent-indigo-400"
          />
          <div className="flex justify-between font-mono text-[10px] text-slate-500">
            <span>Deeper</span>
            <span>1.00 Most Natural</span>
            <span>Brighter</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-4">
          <button
            type="button"
            onClick={() => onUpdateVoiceSettings({ ...DEFAULT_VOICE_SETTINGS })}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3 py-2 text-xs font-bold text-slate-300 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTestVoice}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                testing
                  ? "border-rose-400 bg-rose-500/20 text-rose-200"
                  : "border-cyan-400/50 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25"
              }`}
            >
              {testing ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              {testing ? "Stop" : "Test Voice"}
            </button>

            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                onClose();
              }}
              className="rounded-xl bg-cyan-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-cyan-300"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
