import React, { useEffect, useState } from "react";
import {
  Mic,
  Volume2,
  Square,
  RotateCcw,
  X,
  Sparkles,
  CheckCircle2,
  Loader2,
  AlertCircle,
} from "lucide-react";
import {
  DEFAULT_VOICE_SETTINGS,
  speakWithVoiceSettings,
  stopSpeaking,
} from "../utils/state";
import { KOKORO_VOICES } from "../services/kokoro";

export default function VoiceSettingsModal({
  voiceSettings = DEFAULT_VOICE_SETTINGS,
  onUpdateVoiceSettings,
  onClose,
}) {
  const settings = { ...DEFAULT_VOICE_SETTINGS, ...voiceSettings };
  const [testing, setTesting] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState(null);

  useEffect(() => () => stopSpeaking(), []);

  const activeGender =
    settings.voiceGender === "male" || settings.kokoroVoice === "am_michael" ? "male" : "female";

  function handleSelectVoice(voiceOption) {
    stopSpeaking();
    setTesting(false);
    setVoiceStatus(null);
    onUpdateVoiceSettings({
      voiceGender: voiceOption.gender,
      kokoroVoice: voiceOption.id,
      voiceName: "",
    });
  }

  function handleTestVoice() {
    if (testing) {
      stopSpeaking();
      setTesting(false);
      setVoiceStatus(null);
      return;
    }
    setTesting(true);
    setVoiceStatus(null);
    speakWithVoiceSettings(
      "Okay, thank you so much. Have a good revision session with me.",
      settings,
      {
        onStatus: (st) => setVoiceStatus(st),
        onEnd: () => setTesting(false),
      }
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
        className="surface-card w-full max-w-lg rounded-3xl border border-cyan-400/35 p-6 shadow-2xl space-y-5 animate-float-in"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-3.5">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              <Mic className="h-3.5 w-3.5" />
              Free Kokoro-82M Neural Voice · No API Key Needed
            </span>
            <h2 id="voice-modal-title" className="mt-0.5 font-display text-xl font-bold text-white">
              Choose Your Study Voice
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

        {/* 2 Free Sweet Kokoro Voices: Heart (US Female) & Michael (US Male) */}
        <div className="grid gap-3 sm:grid-cols-2">
          {KOKORO_VOICES.map((v) => {
            const isSelected = activeGender === v.gender;
            const isFemale = v.gender === "female";

            return (
              <button
                key={v.id}
                type="button"
                onClick={() => handleSelectVoice(v)}
                className={`relative flex flex-col items-start rounded-2xl border p-4 text-left transition ${
                  isSelected
                    ? isFemale
                      ? "border-cyan-400 bg-cyan-500/15 shadow-lg shadow-cyan-500/15"
                      : "border-emerald-400 bg-emerald-500/15 shadow-lg shadow-emerald-500/15"
                    : "elevated-card border-slate-700/80 hover:border-slate-500"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase ${
                      isFemale
                        ? "bg-pink-500/20 text-pink-200"
                        : "bg-indigo-500/20 text-indigo-200"
                    }`}
                  >
                    {isFemale ? "Female" : "Male"}
                  </span>
                  {isSelected && (
                    <CheckCircle2
                      className={`h-4 w-4 ${isFemale ? "text-cyan-300" : "text-emerald-300"}`}
                    />
                  )}
                </div>

                <div className="mt-3 font-display text-lg font-bold text-white">{v.title}</div>
                <div className="font-mono text-xs font-bold text-cyan-300">
                  Kokoro: {v.voiceName}
                </div>
                <p className="mt-1 text-xs text-slate-300">{v.tagline}</p>
                <span className="mt-2.5 inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                  100% Free · Zero API Key
                </span>
              </button>
            );
          })}
        </div>

        {/* Simple Speed Slider */}
        <div className="elevated-card rounded-2xl border p-4 space-y-2">
          <div className="flex items-center justify-between font-mono text-xs font-bold">
            <span className="text-slate-300">Reading Speed</span>
            <span className="text-cyan-300">{Number(settings.voiceRate).toFixed(2)}×</span>
          </div>
          <input
            type="range"
            min="0.8"
            max="1.3"
            step="0.02"
            value={settings.voiceRate}
            onChange={(e) => onUpdateVoiceSettings({ voiceRate: Number(e.target.value) })}
            className="w-full cursor-pointer accent-cyan-400"
          />
          <div className="flex justify-between font-mono text-[10px] text-slate-500">
            <span>0.8× Slower</span>
            <span>1.0× Natural</span>
            <span>1.3× Faster</span>
          </div>
        </div>

        {/* Live Status Banner */}
        {voiceStatus && (
          <div
            className={`space-y-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
              voiceStatus.engine === "kokoro"
                ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200"
                : "border-amber-400/40 bg-amber-500/10 text-amber-200"
            }`}
          >
            <div className="flex items-center gap-2">
              {voiceStatus.state === "loading" ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-cyan-300" />
              ) : voiceStatus.engine === "kokoro" ? (
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              )}
              <span>
                {voiceStatus.state === "loading"
                  ? voiceStatus.progress > 0 && voiceStatus.progress < 100
                    ? `Loading free Kokoro voice (${voiceStatus.voice})… ${voiceStatus.progress}%`
                    : `Preparing Kokoro voice (${voiceStatus.voice})…`
                  : voiceStatus.engine === "kokoro"
                  ? `Playing Kokoro-82M Human Voice: ${voiceStatus.voice} (Free · No API Key!)`
                  : voiceStatus.error || "Using offline browser backup voice."}
              </span>
            </div>

            {voiceStatus.state === "loading" && voiceStatus.progress > 0 && voiceStatus.progress < 100 && (
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all"
                  style={{ width: `${voiceStatus.progress}%` }}
                />
              </div>
            )}
          </div>
        )}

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
              className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold transition ${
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
              className="rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-5 py-2 text-xs font-extrabold text-slate-950 hover:brightness-110"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
