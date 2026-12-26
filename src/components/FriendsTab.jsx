import React, { useMemo, useState } from "react";
import {
  Users,
  UserPlus,
  Send,
  Sparkles,
  Check,
  Share2,
  Heart,
  MessageSquare,
  MessageSquareOff,
} from "lucide-react";
import { getDeckStats, validateFriendlyMessage } from "../utils/state";

const QUICK_CHEERS = [
  "You've got this!",
  "Let's revise together!",
  "Good luck on your test!",
  "Take a quick breather!",
];

export default function FriendsTab({
  deck,
  friends = [],
  messages = {},
  chatEnabled = true,
  onToggleChat,
  onAddFriend,
  onSendMessage,
}) {
  const [selectedHandle, setSelectedHandle] = useState(friends[0]?.handle || "@sam");
  const [newName, setNewName] = useState("");
  const [draft, setDraft] = useState("");
  const [chatError, setChatError] = useState("");
  const [copiedShare, setCopiedShare] = useState(false);

  const myStats = useMemo(() => getDeckStats(deck), [deck]);
  const activeFriend =
    friends.find((f) => f.handle === selectedHandle) || friends[0] || null;
  const thread = activeFriend ? messages[activeFriend.handle] || [] : [];

  function handleAdd(e) {
    e.preventDefault();
    const clean = newName.trim();
    if (!clean) return;
    const handle = "@" + clean.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 14);
    onAddFriend({ name: clean, handle });
    setSelectedHandle(handle);
    setNewName("");
  }

  function handleSend(textToSend) {
    if (!activeFriend || !chatEnabled) return;
    const check = validateFriendlyMessage(textToSend);
    if (!check.ok) {
      setChatError(check.reason);
      return;
    }
    setChatError("");
    onSendMessage(activeFriend.handle, check.clean);
    setDraft("");
  }

  function handleShareProgress() {
    const summary = deck
      ? `LockIn Lab update: I'm at ${myStats.avg}% readiness on "${deck.deck_title}" (${myStats.green} topics mastered)!`
      : "Studying on LockIn Lab today!";
    navigator.clipboard?.writeText(summary).catch(() => {});
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2000);
  }

  return (
    <div className="space-y-6 animate-float-in">
      {/* Simple Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-cyan-300">
            <Users className="h-3.5 w-3.5" />
            Study Buddies
          </span>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">
            Revise with Friends
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Compare progress kindly, cheer each other on, and share your revision updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleChat}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition ${
              chatEnabled
                ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                : "border-rose-400/50 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25"
            }`}
          >
            {chatEnabled ? (
              <MessageSquare className="h-3.5 w-3.5" />
            ) : (
              <MessageSquareOff className="h-3.5 w-3.5" />
            )}
            {chatEnabled ? "Chat: ON" : "Chat: OFF"}
          </button>

          <button
            type="button"
            onClick={handleShareProgress}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-4 py-2.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25"
          >
            {copiedShare ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Share2 className="h-3.5 w-3.5" />}
            {copiedShare ? "Copied Progress!" : "Share My Progress"}
          </button>
        </div>
      </div>

      {/* Main 2-Column Layout: Buddy List + Kind Chat */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Left: Your Score + Friends List + Add Friend */}
        <div className="lg:col-span-2 space-y-4">
          {/* Your Progress Card */}
          <div className="surface-card rounded-2xl border border-cyan-400/40 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
                <Sparkles className="h-4 w-4 text-cyan-300" />
                You
              </span>
              <span className="font-mono text-sm font-extrabold text-cyan-300">
                {myStats.avg}% Ready
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-500"
                style={{ width: `${myStats.avg}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-400">
              {deck ? deck.deck_title : "Your current pack"} · {myStats.green} Got It!
            </p>
          </div>

          {/* Buddy List */}
          <div className="surface-card rounded-2xl border p-4 space-y-3">
            <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400">
              My Study Buddies ({friends.length})
            </h2>

            <div className="space-y-2">
              {friends.map((f) => {
                const isSelected = activeFriend?.handle === f.handle;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedHandle(f.handle)}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? "border-cyan-400 bg-cyan-500/15"
                        : "border-slate-800 bg-slate-900/60 hover:border-slate-600"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-sm font-bold text-white">{f.name}</span>
                        <span className="ml-1.5 font-mono text-[11px] text-slate-400">
                          {f.handle}
                        </span>
                      </div>
                      <span className="font-mono text-xs font-extrabold text-emerald-300">
                        {f.readiness}%
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-950">
                      <div
                        className="h-full rounded-full bg-emerald-400"
                        style={{ width: `${f.readiness}%` }}
                      />
                    </div>
                    <div className="mt-1.5 text-[11px] text-slate-400">{f.status}</div>
                  </button>
                );
              })}
            </div>

            {/* Simple Add Buddy Form */}
            <form onSubmit={handleAdd} className="flex gap-2 border-t border-slate-800 pt-3">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Add a buddy's name..."
                className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-cyan-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-cyan-300"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Add
              </button>
            </form>
          </div>
        </div>

        {/* Right: Simple Safe Buddy Chat (or Disabled Focus Card) */}
        <div className="lg:col-span-3 surface-card flex flex-col justify-between rounded-2xl border p-5 space-y-4">
          {!chatEnabled ? (
            <div className="flex flex-1 flex-col items-center justify-center py-14 text-center space-y-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-rose-300 ring-1 ring-rose-400/40">
                <MessageSquareOff className="h-6 w-6" />
              </div>
              <h2 className="font-display text-lg font-bold text-white">Buddy Chat is Turned Off</h2>
              <p className="max-w-sm text-xs leading-relaxed text-slate-400">
                Chats are disabled so you can revise quietly without messages. You can still see
                your friends&apos; progress bars on the left!
              </p>
              <button
                type="button"
                onClick={onToggleChat}
                className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-cyan-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-cyan-300"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                Turn Chat Back On
              </button>
            </div>
          ) : activeFriend ? (
            <>
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    Chat with {activeFriend.name}
                  </h2>
                  <p className="text-xs text-slate-400">
                    {activeFriend.status} · Kind &amp; safe study chat
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 font-mono text-[11px] font-bold text-emerald-300">
                  <Heart className="h-3 w-3" /> Safe Chat
                </span>
              </div>

              {/* Messages */}
              <div className="flex-1 space-y-2.5 overflow-y-auto max-h-72 pr-1">
                {thread.map((msg) => {
                  const mine = msg.sender === "you";
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${mine ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm ${
                          mine
                            ? "bg-cyan-400 font-semibold text-slate-950"
                            : "elevated-card border text-slate-100"
                        }`}
                      >
                        <p>{msg.text}</p>
                        <span
                          className={`mt-1 block font-mono text-[10px] ${
                            mine ? "text-slate-800" : "text-slate-500"
                          }`}
                        >
                          {msg.time}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 1-Tap Quick Cheers */}
              <div className="space-y-3 border-t border-slate-800 pt-3">
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_CHEERS.map((cheer) => (
                    <button
                      key={cheer}
                      type="button"
                      onClick={() => handleSend(cheer)}
                      className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-semibold text-cyan-200 hover:border-cyan-400 hover:bg-cyan-500/15"
                    >
                      {cheer}
                    </button>
                  ))}
                </div>

                {chatError && (
                  <p className="text-xs font-semibold text-rose-300">{chatError}</p>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSend(draft);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={`Send an encouraging note to ${activeFriend.name}...`}
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none sm:text-sm"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 hover:brightness-110"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send
                  </button>
                </form>
              </div>
            </>
          ) : (
            <p className="py-12 text-center text-sm text-slate-400">
              Add a friend on the left to start cheering each other on!
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
