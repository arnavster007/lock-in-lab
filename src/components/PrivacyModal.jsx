import React, { useState } from "react";
import {
  Shield,
  X,
  Lock,
  EyeOff,
  MessageSquareOff,
  Link2,
  KeyRound,
  Download,
  Trash2,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";

const DEFAULT_PRIVACY = {
  localOnlyMode: false,
  hideFromLeaderboard: false,
  allowStudyDms: true,
  strictChatFilter: true,
  allowChallengeLinks: true,
};

export default function PrivacyModal({
  privacy = DEFAULT_PRIVACY,
  hasApiKey,
  onUpdatePrivacy,
  onClearApiKey,
  onExportData,
  onEraseAllData,
  onClose,
}) {
  const [confirmErase, setConfirmErase] = useState(false);
  const p = { ...DEFAULT_PRIVACY, ...privacy };

  const toggles = [
    {
      key: "localOnlyMode",
      icon: Lock,
      title: "100% Local-Only Mode (No External AI Calls)",
      desc: "Keep all pasted notes, Boss Battle answers, and Calm Coach worries strictly on this device — never send text to Gemini.",
      value: p.localOnlyMode,
    },
    {
      key: "hideFromLeaderboard",
      icon: EyeOff,
      title: "Private Study Mode (Hide From Leaderboard)",
      desc: "Hide your weekly XP and streak from the Friends & XP Squad leaderboard.",
      value: p.hideFromLeaderboard,
    },
    {
      key: "allowStudyDms",
      icon: MessageSquareOff,
      title: "Allow Study DMs From Friends",
      desc: "Turn off to mute and hide all Friend Study DM threads & unread badges.",
      value: p.allowStudyDms,
    },
    {
      key: "strictChatFilter",
      icon: ShieldCheck,
      title: "Strict Study Chat Safety Filter",
      desc: "Automatically block external links, spam floods, and unkind phrases in Study DMs.",
      value: p.strictChatFilter,
    },
    {
      key: "allowChallengeLinks",
      icon: Link2,
      title: "Allow 1v1 Challenge Links (?challenge=)",
      desc: "Control whether your mastery snapshot can be packed into shareable base64 URLs.",
      value: p.allowChallengeLinks,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="surface-card flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border shadow-2xl animate-float-in"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              <Shield className="h-3.5 w-3.5" />
              Privacy &amp; Safety Controls
            </span>
            <h2
              id="privacy-modal-title"
              className="mt-0.5 font-display text-xl font-bold text-white"
            >
              Privacy Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy settings"
            className="rounded-xl border border-slate-700 p-1.5 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {/* Local-First Guarantee Banner */}
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-3.5 text-xs text-emerald-100">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              <strong>Zero-Account Architecture:</strong> HeatMapIQ has no login, no remote
              database, and no tracking cookies. Your decks, XP, and messages stay locally inside{" "}
              <code className="rounded bg-slate-950/80 px-1 py-0.5 font-mono text-[11px]">
                heatmap_iq_state
              </code>
              .
            </span>
          </div>

          {/* Toggle List */}
          <div className="space-y-2.5">
            {toggles.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.key}
                  className="elevated-card flex items-center justify-between gap-4 rounded-xl border p-3.5"
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-cyan-300">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">{item.title}</div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                        {item.desc}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.value}
                    onClick={() => onUpdatePrivacy({ [item.key]: !item.value })}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                      item.value ? "bg-emerald-400" : "bg-slate-700"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-slate-950 transition ${
                        item.value ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Data Control Actions */}
          <div className="space-y-2.5 border-t border-slate-800 pt-4">
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Your Data &amp; API Key Controls
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onExportData}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-200 hover:border-cyan-400/50 hover:text-white"
              >
                <Download className="h-3.5 w-3.5 text-cyan-400" />
                Export My Data (JSON)
              </button>

              {hasApiKey && (
                <button
                  type="button"
                  onClick={onClearApiKey}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3.5 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/20"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Remove Saved Gemini Key
                </button>
              )}

              {!confirmErase ? (
                <button
                  type="button"
                  onClick={() => setConfirmErase(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Erase All Local Data
                </button>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-xl border border-rose-500 bg-rose-500/20 px-3 py-1.5 text-xs font-bold text-rose-100">
                  <span>Wipe everything?</span>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmErase(false);
                      onEraseAllData();
                      onClose();
                    }}
                    className="rounded-lg bg-rose-600 px-2.5 py-1 text-white hover:bg-rose-500"
                  >
                    Yes, Erase
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmErase(false)}
                    className="rounded-lg bg-slate-800 px-2.5 py-1 text-slate-300"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-slate-800 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-cyan-400 px-5 py-2 text-xs font-extrabold text-slate-950 hover:bg-cyan-300"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
