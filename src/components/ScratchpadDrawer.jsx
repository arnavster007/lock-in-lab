import React, { useState } from "react";
import { HelpCircle, Plus, X, Trash2 } from "lucide-react";

export default function ScratchpadDrawer({ notes = [], onAdd, onDelete }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");

  function submit(e) {
    e.preventDefault();
    if (!text.trim()) return;
    onAdd(text.trim());
    setText("");
  }

  return (
    <div className="no-print fixed bottom-5 right-5 z-40">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border border-rose-400/60 bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-white shadow-xl shadow-rose-500/20 transition hover:-translate-y-0.5 hover:bg-rose-600"
        >
          <HelpCircle className="h-4 w-4 text-rose-400" />
          I&apos;m Confused
          {notes.length > 0 && (
            <span className="rounded-full bg-rose-500 px-1.5 py-0.5 font-mono text-[10px]">
              {notes.length}
            </span>
          )}
        </button>
      ) : (
        <div className="surface-card w-80 sm:w-96 rounded-2xl border p-4 shadow-2xl animate-float-in">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <div>
              <div className="font-mono text-[10px] font-extrabold uppercase text-rose-400">
                &ldquo;I&apos;m Confused&rdquo; Scratchpad
              </div>
              <div className="text-xs font-bold text-white">
                Drops straight into your Red BlindSpots
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg border border-slate-700 p-1 text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={submit} className="mt-3 space-y-2">
            <textarea
              rows={2}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type any messy question mid-study..."
              className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-xs text-white placeholder-slate-500 focus:border-rose-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!text.trim()}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-rose-500 py-2 text-xs font-extrabold text-white hover:bg-rose-400 disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" /> Add to Red BlindSpot Queue
            </button>
          </form>

          {notes.length > 0 && (
            <div className="mt-3 max-h-40 space-y-1.5 overflow-y-auto border-t border-slate-800 pt-2.5">
              {notes.map((n) => (
                <div
                  key={n.id}
                  className="flex items-start justify-between gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-xs text-rose-100"
                >
                  <span>{n.text}</span>
                  <button
                    type="button"
                    onClick={() => onDelete(n.id)}
                    className="text-slate-400 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
