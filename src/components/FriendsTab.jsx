import React, { useMemo, useState } from "react";
import {
  Trophy,
  UserPlus,
  Flame,
  Target,
  SplitSquareHorizontal,
  Link2,
  Check,
  Copy,
  CheckCircle2,
  Search,
  Send,
  Clock,
  X,
  Zap,
  MessageSquare,
  Swords,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  buildFriendGrid,
  encodeChallenge,
  getDeckStats,
  getEffectiveMastery,
  getTier,
  validateChatMessage,
} from "../utils/state";
import { playSfx } from "../utils/sound";
import StudyRoomsSection from "./StudyRoomsSection";

const QUICK_CHAT_CHIPS = [
  "Race me on this deck?",
  "Can you explain my Red tile?",
  "Nice XP streak!",
  "Quick 5-min reset?",
];

export default function FriendsTab({
  state,
  deck,
  simDaysOffset,
  onAddFriend,
  onAcceptFriend,
  onDeclineFriend,
  onClaimBounty,
  onPassRelayBaton,
  onSendDm,
  onMarkDmRead,
  onSimulateDmReply,
  onCreateRoom,
  onCompleteRoomTask,
  onSendRoomChat,
  onSimulateTeammateMove,
  onNotify,
}) {
  const [handleInput, setHandleInput] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [relayModalOpen, setRelayModalOpen] = useState(false);
  const [relayResult, setRelayResult] = useState(null);
  const [activeChatHandle, setActiveChatHandle] = useState(null);
  const [chatInput, setChatInput] = useState("");
  const [chatError, setChatError] = useState("");

  const relay = state.relay || {
    partnerHandle: "@sam_maths",
    partnerName: "Sam Patel",
    sharedStreak: 6,
    batonHolder: "you",
    expiresAt: Date.now() + 4 * 60 * 60 * 1000,
    lastPassedNote: "@sam_maths passed you the baton!",
  };
  const hoursLeft = Math.max(1, Math.ceil((relay.expiresAt - Date.now()) / (60 * 60 * 1000)));
  const relayTaskConcept = useMemo(() => {
    const list = deck?.concepts || [];
    return (
      [...list]
        .filter((c) => c.questions?.length)
        .sort(
          (a, b) =>
            getEffectiveMastery(a, simDaysOffset).effective -
            getEffectiveMastery(b, simDaysOffset).effective
        )[0] || null
    );
  }, [deck, simDaysOffset]);

  const accepted = useMemo(
    () => (state.friends || []).filter((f) => f.status === "accepted"),
    [state.friends]
  );
  const pending = useMemo(
    () => (state.friends || []).filter((f) => f.status !== "accepted"),
    [state.friends]
  );

  const [compareId, setCompareId] = useState(accepted[0]?.id || "");
  const compareFriend = accepted.find((f) => f.id === compareId) || accepted[0] || null;

  const privacy = {
    hideFromLeaderboard: false,
    allowStudyDms: true,
    strictChatFilter: true,
    allowChallengeLinks: true,
    ...(state.privacy || {}),
  };

  const leaderboard = useMemo(() => {
    const me = {
      id: "me",
      isMe: true,
      handle: "@you_iq",
      name: "You",
      level: state.level,
      weeklyXp: state.weeklyXp || state.xp,
      streak: state.streak,
    };
    const rows = privacy.hideFromLeaderboard ? [...accepted] : [me, ...accepted];
    return rows.sort((a, b) => b.weeklyXp - a.weeklyXp);
  }, [accepted, privacy.hideFromLeaderboard, state.level, state.streak, state.weeklyXp, state.xp]);

  const challengeUrl = useMemo(() => {
    if (!deck) return "";
    return `${window.location.origin}${window.location.pathname}?challenge=${encodeChallenge(
      deck,
      simDaysOffset
    )}`;
  }, [deck, simDaysOffset]);

  const friendGrid = useMemo(
    () => (compareFriend && deck ? buildFriendGrid(compareFriend, deck) : []),
    [compareFriend, deck]
  );

  async function handleCopyChallenge() {
    if (!challengeUrl) return;
    try {
      await navigator.clipboard.writeText(challengeUrl);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = challengeUrl;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
    onNotify({
      type: "emerald",
      text: "1v1 ?challenge=... link copied! Open it in another tab to test head-to-head!",
    });
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    const clean = handleInput.trim();
    if (!clean) return;
    const formatted = clean.startsWith("@") ? clean : `@${clean}`;
    onAddFriend(formatted);
    setHandleInput("");
    playSfx("correct", state.sfxEnabled);
  }

  const deckStats = getDeckStats(deck, simDaysOffset);

  const messagesMap = state.messages || {};
  const unreadFor = (handle) =>
    (messagesMap[handle] || []).filter((m) => m.sender === "friend" && m.unread).length;
  const totalUnreadDms = accepted.reduce((sum, f) => sum + unreadFor(f.handle), 0);

  function openFriendChat(handle) {
    setActiveChatHandle(handle);
    setChatError("");
    onMarkDmRead?.(handle);
  }

  function handleSendTextDm(rawText) {
    if (!activeChatHandle) return;
    if (privacy.strictChatFilter) {
      const check = validateChatMessage(rawText);
      if (!check.ok) {
        setChatError(check.reason);
        return;
      }
      setChatError("");
      setChatInput("");
      playSfx("tick", state.sfxEnabled);
      onSendDm?.(activeChatHandle, { type: "text", text: check.clean });
    } else {
      const clean = String(rawText || "").trim();
      if (!clean) return;
      setChatError("");
      setChatInput("");
      playSfx("tick", state.sfxEnabled);
      onSendDm?.(activeChatHandle, { type: "text", text: clean });
    }
  }

  function handleSendGridChallenge() {
    if (!activeChatHandle || !deck) return;
    setChatError("");
    playSfx("correct", state.sfxEnabled);
    onSendDm?.(activeChatHandle, {
      type: "challenge",
      text: `Sent a Grid Challenge on ${deck.deck_title} (${deckStats.avg}% mastery)!`,
      challenge: {
        title: deck.deck_title,
        subject: deck.subject,
        avg: deckStats.avg,
        red: deckStats.red,
        green: deckStats.green,
      },
    });
  }

  return (
    <div className="space-y-6 animate-float-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-cyan-300">
            Tab 7 · Social Competition (Zero Backend)
          </span>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">Friends &amp; XP Squad</h1>
        </div>

        {accepted.length > 0 && privacy.allowStudyDms && (
          <button
            type="button"
            onClick={() => openFriendChat(activeChatHandle || accepted[0].handle)}
            className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-4 py-2 text-xs font-extrabold text-cyan-200 transition hover:bg-cyan-500/25"
          >
            <MessageSquare className="h-4 w-4" />
            Study DMs
            {totalUnreadDms > 0 && (
              <span className="rounded-full bg-rose-500 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-white">
                {totalUnreadDms}
              </span>
            )}
          </button>
        )}
      </div>

      {/* Team Competitions & Live Study Rooms (Do Tasks Together & Chat) */}
      <StudyRoomsSection
        rooms={state.rooms || []}
        friends={state.friends || []}
        deck={deck}
        simDaysOffset={simDaysOffset}
        sfxEnabled={state.sfxEnabled}
        strictChatFilter={privacy.strictChatFilter}
        allowDms={privacy.allowStudyDms}
        onCreateRoom={onCreateRoom}
        onCompleteRoomTask={onCompleteRoomTask}
        onSendRoomChat={onSendRoomChat}
        onSimulateTeammateMove={onSimulateTeammateMove}
        onNotify={onNotify}
      />

      {/* 8. Squad Streak Relay (Baton Pass) */}
      <section className="rounded-2xl border border-amber-400/50 bg-gradient-to-r from-amber-500/15 via-rose-500/10 to-slate-900 p-5 shadow-lg">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
              <Flame className="h-4 w-4 text-amber-400" />
              Squad Streak Relay (Baton Pass) · @you_iq × {relay.partnerHandle}
              <span className="inline-flex items-center gap-1 rounded bg-slate-950/80 px-2 py-0.5 text-rose-300">
                <Clock className="h-3 w-3" /> {hoursLeft}h left on timer
              </span>
            </div>
            <h2 className="font-display text-xl font-bold text-white">
              Shared Flame: {relay.sharedStreak}-Day Relay{" "}
              <span className="ml-1 font-mono text-xs font-bold text-cyan-300">
                ({relay.batonHolder === "you" ? "Your Turn to Pass Baton!" : `Waiting on ${relay.partnerHandle}`})
              </span>
            </h2>
            <p className="text-xs text-slate-300">{relay.lastPassedNote}</p>
          </div>

          <div className="flex items-center gap-2">
            {relay.batonHolder === "you" ? (
              <button
                type="button"
                disabled={!relayTaskConcept}
                onClick={() => {
                  setRelayResult(null);
                  setRelayModalOpen(true);
                }}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-rose-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg hover:brightness-110 disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
                Clear Mini-Task &amp; Pass Baton
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onPassRelayBaton({ simulatePartnerReturn: true })}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
              >
                <Zap className="h-3.5 w-3.5" />
                Demo: {relay.partnerHandle} Passes Baton Back
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Top Grid: Weekly XP Leaderboard + 3 Daily XP Bounties */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Live Weekly XP Leaderboard (7 cols) */}
        <section className="surface-card lg:col-span-7 rounded-2xl border p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <Trophy className="h-5 w-5 text-amber-400" />
              Live Weekly XP Leaderboard
            </h2>
            <span className="font-mono text-xs font-bold text-cyan-300">
              Your Weekly XP: {(state.weeklyXp || 0).toLocaleString()}
            </span>
          </div>

          <div className="space-y-2.5">
            {leaderboard.map((row, idx) => (
              <div
                key={row.id}
                className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
                  row.isMe
                    ? "border-cyan-400/70 bg-cyan-500/15"
                    : "elevated-card"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-lg font-mono text-xs font-extrabold ${
                      idx === 0
                        ? "bg-amber-400 text-slate-950"
                        : idx === 1
                        ? "bg-slate-300 text-slate-950"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <div>
                    <div className="text-sm font-bold text-white">
                      {row.name}{" "}
                      <span className="font-mono text-xs font-normal text-slate-400">
                        {row.handle}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-[10px] text-slate-400">
                      <span>{row.level}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5 text-amber-300">
                        <Flame className="h-3 w-3" /> {row.streak} streak
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-sm font-extrabold text-emerald-400">
                    {row.weeklyXp.toLocaleString()} XP
                  </span>
                  {!row.isMe && privacy.allowStudyDms && (
                    <button
                      type="button"
                      onClick={() => openFriendChat(row.handle)}
                      className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-bold text-cyan-200 transition hover:bg-cyan-500/25"
                    >
                      <MessageSquare className="h-3 w-3" />
                      Message
                      {unreadFor(row.handle) > 0 && (
                        <span className="ml-0.5 rounded-full bg-rose-500 px-1.5 py-0.2 font-mono text-[10px] font-extrabold text-white">
                          {unreadFor(row.handle)}
                        </span>
                      )}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* 1v1 Challenge Link Generator (?challenge=...) */}
          {deck && privacy.allowChallengeLinks && (
            <div className="elevated-card rounded-xl border p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-cyan-300">
                  <Link2 className="h-3.5 w-3.5" />
                  1v1 Challenge Link (?challenge=...)
                </span>
                <button
                  type="button"
                  onClick={handleCopyChallenge}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-cyan-300"
                >
                  {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedLink ? "Copied!" : "Copy 1v1 Link"}
                </button>
              </div>
              <input
                type="text"
                readOnly
                value={challengeUrl}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 font-mono text-[11px] text-slate-400"
              />
            </div>
          )}
        </section>

        {/* 3 Daily XP Bounties (5 cols) */}
        <section className="surface-card lg:col-span-5 rounded-2xl border p-5 space-y-4">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <Target className="h-5 w-5 text-emerald-400" />
            3 Daily XP Bounties
          </h2>

          <div className="space-y-3">
            {(state.bounties || []).map((b) => {
              const pct = Math.min(100, Math.round((b.progress / b.target) * 100));
              const canClaim = b.progress >= b.target && !b.claimed;
              return (
                <div
                  key={b.id}
                  className={`rounded-xl border p-4 ${
                    canClaim
                      ? "border-amber-400 bg-amber-500/15"
                      : "elevated-card"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-white">{b.title}</h3>
                      <p className="mt-0.5 text-xs text-slate-400">{b.desc}</p>
                    </div>
                    <span className="shrink-0 rounded-md bg-emerald-500/20 px-2 py-0.5 font-mono text-[11px] font-extrabold text-emerald-300">
                      +{b.rewardXp} XP
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-900">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-emerald-400 transition-all duration-500"
                      />
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-300">
                      {Math.min(b.progress, b.target)}/{b.target}
                    </span>
                    {canClaim ? (
                      <button
                        type="button"
                        onClick={() => {
                          playSfx("flipGreen", state.sfxEnabled);
                          onClaimBounty(b.id);
                        }}
                        className="rounded-lg bg-amber-400 px-3 py-1 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
                      >
                        Claim
                      </button>
                    ) : b.claimed ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Username Search & Friend Request Queue */}
      <section className="surface-card rounded-2xl border p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <UserPlus className="h-5 w-5 text-cyan-400" />
            Username Search &amp; Friend Request Queue
          </h2>
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
              <input
                type="text"
                value={handleInput}
                onChange={(e) => setHandleInput(e.target.value)}
                placeholder="Add @username (e.g. @jordan_chem)"
                className="rounded-xl border border-slate-700 bg-slate-950 py-2 pl-8 pr-3 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-cyan-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-cyan-300"
            >
              Send Request
            </button>
          </form>
        </div>

        {pending.length === 0 ? (
          <p className="text-xs text-slate-400">All friend requests handled!</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pending.map((req) => (
              <div
                key={req.id}
                className="elevated-card flex items-center justify-between rounded-xl border border-amber-400/40 p-3.5"
              >
                <div>
                  <div className="text-xs font-bold text-white">{req.name}</div>
                  <div className="font-mono text-[11px] text-amber-300">
                    {req.handle} · {req.status === "incoming" ? "Incoming" : "Pending"}
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      playSfx("correct", state.sfxEnabled);
                      onAcceptFriend(req.id);
                    }}
                    className="rounded-lg bg-emerald-400 px-2.5 py-1 text-[11px] font-extrabold text-slate-950"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeclineFriend(req.id)}
                    className="rounded-lg border border-slate-700 px-2 py-1 text-[11px] font-bold text-slate-400"
                  >
                    Ignore
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Head-to-Head Heatmap Overlay */}
      {deck && compareFriend && (
        <section className="surface-card rounded-2xl border p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
                <SplitSquareHorizontal className="h-5 w-5 text-emerald-400" />
                Head-to-Head Heatmap Overlay
              </h2>
              <p className="text-xs text-slate-400">
                Compare your Red/Amber/Green tiles directly beside {compareFriend.handle} on{" "}
                <strong>{deck.deck_title}</strong>.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {accepted.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCompareId(f.id)}
                  className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-bold ${
                    compareFriend.id === f.id
                      ? "border-cyan-400 bg-cyan-400 text-slate-950"
                      : "border-slate-700 bg-slate-900 text-slate-300"
                  }`}
                >
                  {f.handle}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {/* Your Grid */}
            <div className="elevated-card rounded-xl border p-4">
              <div className="mb-3 flex items-center justify-between font-mono text-xs font-bold">
                <span className="text-cyan-300">YOUR GRID (@you_iq)</span>
                <span className="text-emerald-400">{deckStats.avg}% avg</span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {deck.concepts.map((c) => {
                  const m = getEffectiveMastery(c, simDaysOffset).effective;
                  const t = getTier(m);
                  return (
                    <div
                      key={c.id}
                      className={`rounded-xl border p-2.5 text-xs ${
                        t === "green" ? "tile-green" : t === "amber" ? "tile-amber" : "tile-red"
                      }`}
                    >
                      <div className="truncate font-bold text-white">{c.title}</div>
                      <div className="mt-1 font-mono font-extrabold text-slate-200">{m}%</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Friend Grid */}
            <div className="elevated-card rounded-xl border p-4">
              <div className="mb-3 flex items-center justify-between font-mono text-xs font-bold">
                <span className="text-amber-300">{compareFriend.handle}</span>
                <span className="text-slate-300">
                  {Math.round(
                    friendGrid.reduce((a, b) => a + b.mastery, 0) / Math.max(1, friendGrid.length)
                  )}
                  % avg
                </span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {friendGrid.map((tile, i) => {
                  const t = getTier(tile.mastery);
                  const myVal = getEffectiveMastery(deck.concepts[i], simDaysOffset).effective;
                  const diff = myVal - tile.mastery;
                  return (
                    <div
                      key={tile.conceptId}
                      className={`rounded-xl border p-2.5 text-xs ${
                        t === "green" ? "tile-green" : t === "amber" ? "tile-amber" : "tile-red"
                      }`}
                    >
                      <div className="truncate font-bold text-white">{tile.title}</div>
                      <div className="mt-1 flex items-center justify-between font-mono font-extrabold">
                        <span className="text-slate-200">{tile.mastery}%</span>
                        <span
                          className={`text-[10px] ${
                            diff >= 0 ? "text-emerald-300" : "text-rose-300"
                          }`}
                        >
                          {diff >= 0 ? `You +${diff}%` : `Behind ${diff}%`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}
      {/* Friend Chat / Study DM Drawer */}
      {activeChatHandle && (() => {
        const activeFriend =
          (state.friends || []).find((f) => f.handle === activeChatHandle) || {
            handle: activeChatHandle,
            name: activeChatHandle.replace("@", ""),
            level: state.level,
          };
        const thread = messagesMap[activeChatHandle] || [];
        return (
          <div
            className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
            onClick={() => setActiveChatHandle(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Friend Study DM Drawer"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="surface-card flex h-full w-full max-w-md flex-col border-l shadow-2xl animate-float-in"
            >
              {/* Drawer Header */}
              <div className="border-b border-slate-800 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-lg font-bold text-white">
                        {activeFriend.name}
                      </h3>
                      <span className="font-mono text-xs text-cyan-300">{activeFriend.handle}</span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400">
                      <ShieldCheck className="h-3 w-3 text-emerald-400" />
                      Local demo chat — no external server or public DMs.
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveChatHandle(null)}
                    aria-label="Close DM drawer"
                    className="rounded-xl border border-slate-700 p-1.5 text-slate-400 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Thread Selector Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {accepted.map((f) => {
                    const count = unreadFor(f.handle);
                    const isCur = f.handle === activeChatHandle;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => openFriendChat(f.handle)}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition ${
                          isCur
                            ? "border-cyan-400 bg-cyan-400 text-slate-950"
                            : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500"
                        }`}
                      >
                        {f.handle}
                        {count > 0 && (
                          <span className="rounded-full bg-rose-500 px-1.5 text-[9px] text-white">
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      playSfx("correct", state.sfxEnabled);
                      onSimulateDmReply?.(activeChatHandle);
                    }}
                    title="Simulate a live reply from this friend for demos"
                    className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-lg border border-dashed border-amber-400/50 bg-amber-500/10 px-2.5 py-1 font-mono text-[10px] font-bold text-amber-300 hover:bg-amber-500/20"
                  >
                    <Sparkles className="h-3 w-3" />
                    Simulate Reply
                  </button>
                </div>
              </div>

              {/* Message Thread Bubbles */}
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {thread.length === 0 ? (
                  <p className="py-10 text-center text-xs text-slate-400">
                    Start a study thread with {activeFriend.handle} — tap a quick chip or send a
                    Grid Challenge below!
                  </p>
                ) : (
                  thread.map((msg) => {
                    const mine = msg.sender === "you";
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                      >
                        {msg.type === "challenge" && msg.challenge ? (
                          <div
                            className={`max-w-[88%] rounded-2xl border p-3.5 text-xs space-y-2 ${
                              mine
                                ? "border-cyan-400/60 bg-cyan-500/15 text-white"
                                : "border-amber-400/50 bg-amber-500/10 text-white"
                            }`}
                          >
                            <div className="flex items-center gap-1.5 font-mono text-[10px] font-extrabold uppercase text-cyan-300">
                              <Swords className="h-3.5 w-3.5" /> Grid Challenge Shared
                            </div>
                            <div className="font-display text-sm font-bold">
                              {msg.challenge.title}
                            </div>
                            <div className="flex items-center gap-3 font-mono text-[11px] font-bold">
                              <span className="text-emerald-400">{msg.challenge.avg}% Mastery</span>
                              <span className="text-rose-400">{msg.challenge.red}R</span>
                              <span className="text-emerald-300">{msg.challenge.green}G</span>
                            </div>
                          </div>
                        ) : (
                          <div
                            className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                              mine
                                ? "bg-gradient-to-r from-cyan-400 to-indigo-500 font-semibold text-slate-950"
                                : "elevated-card border text-slate-100"
                            }`}
                          >
                            {msg.text}
                          </div>
                        )}
                        <span className="mt-1 px-1 font-mono text-[9px] text-slate-500">
                          {mine ? "You" : activeFriend.handle} · {msg.time}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Quick Study-Chat Chips + Inline Challenge Share + Composer */}
              <div className="border-t border-slate-800 p-4 space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_CHAT_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleSendTextDm(chip)}
                      className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition hover:border-cyan-400 hover:text-cyan-200"
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                {deck && (
                  <button
                    type="button"
                    onClick={handleSendGridChallenge}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 py-2 text-xs font-extrabold text-amber-200 transition hover:bg-amber-500/25"
                  >
                    <Swords className="h-3.5 w-3.5" />
                    Send Grid Challenge ({deck.deck_title} · {deckStats.avg}%)
                  </button>
                )}

                {chatError && (
                  <p className="font-mono text-[11px] font-bold text-rose-400">{chatError}</p>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendTextDm(chatInput);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => {
                      setChatInput(e.target.value);
                      if (chatError) setChatError("");
                    }}
                    placeholder={`Message ${activeFriend.handle}…`}
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center rounded-xl bg-cyan-400 px-3.5 py-2 text-slate-950 hover:bg-cyan-300"
                    aria-label="Send message"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Squad Streak Relay Mini-Task Modal */}
      {relayModalOpen && relayTaskConcept && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setRelayModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="surface-card w-full max-w-lg rounded-2xl border border-amber-400/50 p-6 shadow-2xl space-y-4 animate-float-in"
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="font-mono text-[11px] font-extrabold uppercase text-amber-300">
                  Relay Mini-Task · Pass Baton to {relay.partnerHandle}
                </span>
                <h3 className="mt-0.5 font-display text-lg font-bold text-white">
                  {relayTaskConcept.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRelayModalOpen(false)}
                className="rounded-lg border border-slate-700 p-1.5 text-slate-400"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-sm font-semibold text-slate-100">
              {relayTaskConcept.questions[0].prompt}
            </p>

            <div className="grid gap-2">
              {relayTaskConcept.questions[0].options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={relayResult === "passed"}
                  onClick={() => {
                    if (idx === relayTaskConcept.questions[0].correct_index) {
                      playSfx("streak5x", state.sfxEnabled);
                      setRelayResult("passed");
                      onPassRelayBaton({ conceptTitle: relayTaskConcept.title });
                    } else {
                      playSfx("wrong", state.sfxEnabled);
                      setRelayResult("retry");
                    }
                  }}
                  className="rounded-xl border border-slate-700 bg-slate-900 p-3 text-left text-xs font-semibold text-white hover:border-amber-400"
                >
                  {opt}
                </button>
              ))}
            </div>

            {relayResult === "retry" && (
              <p className="text-xs font-bold text-rose-400">
                Not quite — try another option to keep the relay flame alive!
              </p>
            )}
            {relayResult === "passed" && (
              <div className="flex items-center justify-between rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-4 py-3 text-xs font-bold text-emerald-200">
                <span>Baton Passed! Shared Relay bumped to {relay.sharedStreak} days (+60 XP)!</span>
                <button
                  type="button"
                  onClick={() => setRelayModalOpen(false)}
                  className="rounded-lg bg-emerald-400 px-3 py-1 text-slate-950"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
