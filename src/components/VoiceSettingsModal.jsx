import React, { useEffect, useState } from "react";
import { Mic, Volume2, Square, RotateCcw, X } from "lucide-react";
import { DEFAULT_VOICE_SETTINGS, speakWithVoiceSettings } from "../utils/state";

export default function VoiceSettingsModal({
  voiceSettings = DEFAULT_VOICE_SETTINGS,
  onUpdateVoiceSettings,
  onClose,
}) {
  const settings = { ...DEFAULT_VOICE_SETTINGS, ...voiceSettings };
  const [voices, setVoices] = useState([]);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return undefined;
    const load = () => {
      const all = window.speechSynthesis.getVoices() || [];
      const sorted = [...all].sort((a, b) => {
        const aEn = /^en/i.test(a.lang) ? 0 : 1;
        const bEn = /^en/i.test(b.lang) ? 0 : 1;
        return aEn !== bEn ? aEn - bEn : a.name.localeCompare(b.name);
      });
      setVoices(sorted);
    };
    load();
    window.speechSynthesis.addEventListener?.("voiceschanged", load);
    return () => {
      window.speechSynthesis.removeEventListener?.("voiceschanged", load);
      window.speechSynthesis.cancel();
    };
  }, []);

  function handleTestVoice() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (testing) {
      window.speechSynthesis.cancel();
      setTesting(false);
      return;
    }
    setTesting(true);
    speakWithVoiceSettings(
      "HeatMapIQ Audio Flash-Cram ready! Turning your Red BlindSpots Green, one concept at a time.",
      settings,
      { onEnd: () => setTesting(false) }
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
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
              Audio Flash-Cram Voice
            </span>
            <h2 id="voice-modal-title" className="mt-0.5 font-display text-xl font-bold text-white">
              Voice Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice settings"
            className="rounded-xl border border-slate-700 p-1.5 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Voice Dropdown */}
        <div className="space-y-1.5">
          <label
            htmlFor="voice-name-select"
            className="block font-mono text-[11px] font-bold uppercase text-slate-300"
          >
            Narrator Voice
          </label>
          <select
            id="voice-name-select"
            value={settings.voiceName}
            onChange={(e) => onUpdateVoiceSettings({ voiceName: e.target.value })}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs font-semibold text-white focus:border-cyan-400 focus:outline-none"
          >
            <option value="">Browser Default</option>
            {voices.map((v) => (
              <option key={`${v.name}-${v.lang}`} value={v.name}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
        </div>

        {/* Speed Slider (0.75 to 1.5) */}
        <div className="elevated-card rounded-xl border p-4 space-y-2">
          <div className="flex items-center justify-between font-mono text-xs font-bold">
            <span className="text-slate-300">Speech Rate (Speed)</span>
            <span className="text-cyan-300">{Number(settings.voiceRate).toFixed(2)}×</span>
          </div>
          <input
            type="range"
            min="0.75"
            max="1.5"
            step="0.05"
            value={settings.voiceRate}
            onChange={(e) => onUpdateVoiceSettings({ voiceRate: Number(e.target.value) })}
            className="w-full cursor-pointer accent-cyan-400"
          />
          <div className="flex justify-between font-mono text-[10px] text-slate-500">
            <span>0.75× Slower</span>
            <span>1.0× Normal</span>
            <span>1.5× Fast Cram</span>
          </div>
        </div>

        {/* Pitch Slider (0.8 to 1.2) */}
        <div className="elevated-card rounded-xl border p-4 space-y-2">
          <div className="flex items-center justify-between font-mono text-xs font-bold">
            <span className="text-slate-300">Voice Pitch</span>
            <span className="text-indigo-300">{Number(settings.voicePitch).toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="0.8"
            max="1.2"
            step="0.05"
            value={settings.voicePitch}
            onChange={(e) => onUpdateVoiceSettings({ voicePitch: Number(e.target.value) })}
            className="w-full cursor-pointer accent-indigo-400"
          />
          <div className="flex justify-between font-mono text-[10px] text-slate-500">
            <span>0.80 Deeper</span>
            <span>1.00 Natural</span>
            <span>1.20 Brighter</span>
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
              onClick={onClose}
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
