import React from "react";
import { X, Swords, ArrowRight } from "lucide-react";
import { getDeckStats, getEffectiveMastery, getTier } from "../utils/state";

export default function ChallengeModal({ challenge, myDeck, simDaysOffset, onRace, onClose }) {
  const myStats = myDeck ? getDeckStats(myDeck, simDaysOffset) : null;
  const myMap = new Map(
    (myDeck?.concepts || []).map((c) => [
      c.title.toLowerCase(),
      getEffectiveMastery(c, simDaysOffset).effective,
    ])
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="surface-card w-full max-w-xl rounded-2xl border p-6 shadow-2xl space-y-5 animate-float-in"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-rose-400">
              <Swords className="h-4 w-4" /> Incoming 1v1 Grid Challenge
            </span>
            <h2 className="mt-0.5 font-display text-2xl font-bold text-white">{challenge.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-700 p-2 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="elevated-card rounded-xl border p-4">
            <div className="font-mono text-[10px] uppercase text-slate-400">Challenger</div>
            <div className="mt-1 font-mono text-3xl font-extrabold text-amber-300">
              {challenge.avg}%
            </div>
          </div>
          <div className="elevated-card rounded-xl border p-4">
            <div className="font-mono text-[10px] uppercase text-slate-400">Your Grid</div>
            <div className="mt-1 font-mono text-3xl font-extrabold text-emerald-400">
              {myStats ? `${myStats.avg}%` : "—"}
            </div>
          </div>
        </div>

        <div className="max-h-64 space-y-2 overflow-y-auto">
          {(challenge.tiles || []).map((t, idx) => {
            const mine = myMap.has(t.t.toLowerCase()) ? myMap.get(t.t.toLowerCase()) : null;
            const cTier = getTier(t.m);
            return (
              <div
                key={idx}
                className="elevated-card grid grid-cols-12 items-center rounded-xl border px-3.5 py-2.5 text-xs"
              >
                <span className="col-span-6 truncate font-bold text-white">{t.t}</span>
                <span
                  className={`col-span-3 text-right font-mono font-bold ${
                    cTier === "green"
                      ? "text-emerald-400"
                      : cTier === "amber"
                      ? "text-amber-400"
                      : "text-rose-400"
                  }`}
                >
                  {t.m}%
                </span>
                <span className="col-span-3 text-right font-mono font-bold text-cyan-300">
                  {mine !== null ? `${mine}%` : "—"}
                </span>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-bold text-slate-300"
          >
            Close
          </button>
          <button
            type="button"
            onClick={onRace}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-extrabold text-slate-950"
          >
            Race in Blitz Quiz <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

