import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Download,
  X,
  SkipBack,
  SkipForward,
  ExternalLink,
  Video,
  CheckCircle2,
} from "lucide-react";
import { speakWithVoiceSettings, stopSpeaking } from "../utils/state";

function wrapLines(ctx, text, maxWidth) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function buildScenes({ deck, concept }) {
  if (concept) {
    return [
      {
        kind: "intro",
        badge: `${deck?.subject || "Revision"} · Mini Video Lesson`,
        heading: concept.title,
        body: `Let's learn ${concept.title} in 3 quick, easy steps!`,
        spoken: `Okay, let's learn ${concept.title} together in three quick, easy steps.`,
        accent: "#22d3ee",
        durationMs: 4200,
      },
      {
        kind: "easy",
        badge: "Step 1 · Super Easy Picture",
        heading: concept.title,
        body: concept.summary_simple || concept.summary_standard,
        spoken: concept.summary_simple || concept.summary_standard,
        accent: "#34d399",
        durationMs: 7000,
      },
      {
        kind: "key",
        badge: "Step 2 · Key Exam Idea",
        heading: "Remember This Fact",
        body: concept.summary_standard,
        spoken: `Here is the key fact to remember. ${concept.summary_standard}`,
        accent: "#818cf8",
        durationMs: 7000,
      },
      {
        kind: "trap",
        badge: "Step 3 · Watch Out!",
        heading: "Don't Fall For This Trap",
        body: concept.common_trap,
        spoken: `Just watch out for this common mistake. ${concept.common_trap}`,
        accent: "#fb7185",
        durationMs: 6500,
      },
      {
        kind: "outro",
        badge: "Mini Lesson Complete",
        heading: "You've Got This!",
        body: `Now try 1 practice question on ${concept.title} to turn your card green.`,
        spoken: "Thank you so much. Have a good revision session with me.",
        accent: "#34d399",
        durationMs: 4200,
      },
    ];
  }

  // Full Revision Document video (intro + each weak topic + outro)
  const topics = (deck?.concepts || []).filter((c) => (c.mastery || 0) < 80);
  const chosen = topics.length > 0 ? topics.slice(0, 5) : (deck?.concepts || []).slice(0, 5);

  const scenes = [
    {
      kind: "intro",
      badge: `${deck?.subject || "Study"} · Revision Video`,
      heading: deck?.deck_title || "Your Revision Guide",
      body: `Quick animated walkthrough of your top ${chosen.length} topics to master before your test.`,
      spoken: `Okay, welcome to your revision video for ${deck?.deck_title || "your study pack"}. Let's go through your key topics together.`,
      accent: "#22d3ee",
      durationMs: 5000,
    },
  ];

  chosen.forEach((c, idx) => {
    scenes.push({
      kind: "easy",
      badge: `Topic ${idx + 1} of ${chosen.length} · Easy Idea`,
      heading: c.title,
      body: c.summary_simple || c.summary_standard,
      spoken: `${c.title}. ${c.summary_simple || c.summary_standard}`,
      accent: "#34d399",
      durationMs: 6800,
    });
    scenes.push({
      kind: "trap",
      badge: `Topic ${idx + 1} · Watch Out!`,
      heading: `Common Trap: ${c.title}`,
      body: c.common_trap,
      spoken: `Watch out for this mistake on ${c.title}. ${c.common_trap}`,
      accent: "#fb7185",
      durationMs: 6000,
    });
  });

  scenes.push({
    kind: "outro",
    badge: "Revision Video Complete",
    heading: "You're Ready to Shine!",
    body: "Head to Practice Quiz to turn your red cards green!",
    spoken: "Okay, thank you so much. Have a good revision session with me.",
    accent: "#34d399",
    durationMs: 4500,
  });

  return scenes;
}

export default function RevisionVideoModal({
  deck,
  concept = null,
  voiceSettings,
  onClose,
}) {
  const scenes = useMemo(() => buildScenes({ deck, concept }), [deck, concept]);
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const lastSpokenIdxRef = useRef(-1);

  const [sceneIdx, setSceneIdx] = useState(0);
  const [sceneProgress, setSceneProgress] = useState(0); // 0..1
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [recording, setRecording] = useState(false);
  const [downloadReady, setDownloadReady] = useState(false);

  const currentScene = scenes[sceneIdx] || scenes[0];

  // Clean up speech on unmount
  useEffect(() => {
    return () => {
      stopSpeaking();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Speak current scene smoothly when scene changes while playing
  useEffect(() => {
    if (!playing || muted || !currentScene) return;
    if (lastSpokenIdxRef.current === sceneIdx) return;
    lastSpokenIdxRef.current = sceneIdx;
    speakWithVoiceSettings(currentScene.spoken, voiceSettings);
  }, [sceneIdx, playing, muted, currentScene, voiceSettings]);

  // Animate canvas & advance scenes smoothly
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !currentScene) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    let startTs = null;
    let initialOffsetMs = sceneProgress * currentScene.durationMs;

    function renderFrame(ts) {
      if (startTs === null) startTs = ts;
      const elapsed = playing ? initialOffsetMs + (ts - startTs) : initialOffsetMs;
      const progress = Math.min(1, elapsed / currentScene.durationMs);
      setSceneProgress(progress);

      const W = canvas.width;
      const H = canvas.height;

      // Rich animated dark studio gradient background
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, "#070d1b");
      bg.addColorStop(0.55, "#0f172a");
      bg.addColorStop(1, "#091322");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Soft glowing ambient orb
      const orbX = W * (0.2 + 0.6 * progress);
      const orbY = H * 0.25;
      const glow = ctx.createRadialGradient(orbX, orbY, 10, orbX, orbY, 260);
      glow.addColorStop(0, `${currentScene.accent}33`);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      // Top brand watermark + slide counter
      ctx.font = "700 16px 'Space Grotesk', system-ui, sans-serif";
      ctx.fillStyle = "#94a3b8";
      ctx.fillText("LockIn Lab · Video Explainer", 44, 46);
      ctx.textAlign = "right";
      ctx.font = "700 14px 'JetBrains Mono', monospace";
      ctx.fillStyle = currentScene.accent;
      ctx.fillText(`SLIDE ${sceneIdx + 1} / ${scenes.length}`, W - 44, 46);
      ctx.textAlign = "left";

      // Main animated card container
      const slideIn = Math.min(1, progress * 5.5);
      const yShift = (1 - slideIn) * 18;
      ctx.globalAlpha = Math.max(0.15, slideIn);

      drawRoundedRect(ctx, 44, 76 + yShift, W - 88, H - 148, 24);
      ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = `${currentScene.accent}88`;
      ctx.stroke();

      // Badge pill
      ctx.font = "800 14px 'JetBrains Mono', monospace";
      const badgeText = currentScene.badge.toUpperCase();
      const badgeW = ctx.measureText(badgeText).width + 32;
      drawRoundedRect(ctx, 82, 114 + yShift, badgeW, 34, 17);
      ctx.fillStyle = `${currentScene.accent}28`;
      ctx.fill();
      ctx.fillStyle = currentScene.accent;
      ctx.fillText(badgeText, 98, 136 + yShift);

      // Animated Heading
      ctx.font = "800 38px 'Space Grotesk', system-ui, sans-serif";
      ctx.fillStyle = "#ffffff";
      const headingLines = wrapLines(ctx, currentScene.heading, W - 170);
      let cursorY = 198 + yShift;
      headingLines.slice(0, 2).forEach((ln) => {
        ctx.fillText(ln, 82, cursorY);
        cursorY += 46;
      });

      // Glowing animated divider bar
      const barW = Math.max(40, (W - 164) * Math.min(1, progress * 2.2));
      drawRoundedRect(ctx, 82, cursorY - 12, barW, 5, 3);
      ctx.fillStyle = currentScene.accent;
      ctx.fill();

      // Progressive word-by-word body text reveal
      ctx.font = "500 26px 'Inter', system-ui, sans-serif";
      const allWords = String(currentScene.body || "").split(/\s+/).filter(Boolean);
      const revealedCount = Math.max(
        1,
        Math.ceil(allWords.length * Math.min(1, progress * 1.65 + 0.12))
      );
      const shownText = allWords.slice(0, revealedCount).join(" ");
      const bodyLines = wrapLines(ctx, shownText, W - 170);
      ctx.fillStyle = "#e2e8f0";
      let bodyY = cursorY + 34;
      bodyLines.slice(0, 5).forEach((ln) => {
        ctx.fillText(ln, 82, bodyY);
        bodyY += 38;
      });

      ctx.globalAlpha = 1;

      // Bottom overall progress bar across all scenes
      const totalBarX = 44;
      const totalBarY = H - 36;
      const totalBarW = W - 88;
      drawRoundedRect(ctx, totalBarX, totalBarY, totalBarW, 8, 4);
      ctx.fillStyle = "rgba(148, 163, 184, 0.2)";
      ctx.fill();

      const overallPct = (sceneIdx + progress) / scenes.length;
      drawRoundedRect(ctx, totalBarX, totalBarY, Math.max(12, totalBarW * overallPct), 8, 4);
      ctx.fillStyle = currentScene.accent;
      ctx.fill();

      if (playing) {
        if (progress >= 1) {
          if (sceneIdx + 1 < scenes.length) {
            setSceneProgress(0);
            setSceneIdx((idx) => idx + 1);
          } else {
            setPlaying(false);
          }
          return;
        }
        rafRef.current = requestAnimationFrame(renderFrame);
      }
    }

    rafRef.current = requestAnimationFrame(renderFrame);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneIdx, playing, currentScene, scenes.length]);

  function handleTogglePlay() {
    if (playing) {
      setPlaying(false);
      stopSpeaking();
    } else {
      if (sceneIdx === scenes.length - 1 && sceneProgress >= 0.98) {
        lastSpokenIdxRef.current = -1;
        setSceneIdx(0);
        setSceneProgress(0);
      } else {
        lastSpokenIdxRef.current = -1;
      }
      setPlaying(true);
    }
  }

  function handleJumpScene(nextIdx) {
    stopSpeaking();
    lastSpokenIdxRef.current = -1;
    setSceneProgress(0);
    setSceneIdx(Math.max(0, Math.min(scenes.length - 1, nextIdx)));
    setPlaying(true);
  }

  function handleReplay() {
    handleJumpScene(0);
  }

  function handleToggleMute() {
    if (!muted) stopSpeaking();
    else lastSpokenIdxRef.current = -1;
    setMuted((m) => !m);
  }

  function handleDownloadVideo() {
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === "undefined" || !canvas.captureStream) return;
    setRecording(true);
    setDownloadReady(false);
    handleJumpScene(0);

    const stream = canvas.captureStream(30);
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm";
    const recorder = new MediaRecorder(stream, { mimeType: mime });
    const chunks = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const safeName = (concept?.title || deck?.deck_title || "lockin-lab-video")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      a.href = url;
      a.download = `${safeName}-explainer.webm`;
      a.click();
      URL.revokeObjectURL(url);
      setRecording(false);
      setDownloadReady(true);
    };

    recorder.start();
    const totalMs = scenes.reduce((sum, s) => sum + s.durationMs, 0);
    setTimeout(() => {
      if (recorder.state !== "inactive") recorder.stop();
    }, Math.min(totalMs + 400, 45000));
  }

  const youtubeQuery = encodeURIComponent(
    `${concept ? concept.title : deck?.deck_title || ""} ${deck?.subject || ""} ${deck?.level || ""} explained simply`
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={() => {
        stopSpeaking();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="video-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="surface-card w-full max-w-3xl overflow-hidden rounded-3xl border border-cyan-400/40 shadow-2xl animate-float-in"
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300">
              <Video className="h-4 w-4" />
            </span>
            <div>
              <h2 id="video-modal-title" className="font-display text-base font-bold text-white">
                {concept ? `Video Lesson: ${concept.title}` : `Revision Video: ${deck?.deck_title}`}
              </h2>
              <p className="text-[11px] text-slate-400">
                Animated step-by-step explanation with voice narration
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onClose();
            }}
            aria-label="Close video player"
            className="rounded-xl border border-slate-700 p-1.5 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 16:9 Animated Video Canvas */}
        <div className="bg-slate-950 p-3 sm:p-4">
          <canvas
            ref={canvasRef}
            width={960}
            height={540}
            onClick={handleTogglePlay}
            className="w-full cursor-pointer rounded-2xl border border-slate-800 shadow-lg"
          />
        </div>

        {/* Simple Kid-Friendly Player Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:brightness-110"
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {playing ? "Pause" : "Play"}
            </button>

            <button
              type="button"
              onClick={() => handleJumpScene(sceneIdx - 1)}
              disabled={sceneIdx === 0}
              aria-label="Previous slide"
              className="rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-300 hover:text-white disabled:opacity-40"
            >
              <SkipBack className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => handleJumpScene(sceneIdx + 1)}
              disabled={sceneIdx >= scenes.length - 1}
              aria-label="Next slide"
              className="rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-300 hover:text-white disabled:opacity-40"
            >
              <SkipForward className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleReplay}
              aria-label="Replay video"
              className="rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-300 hover:text-white"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleToggleMute}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-slate-200 hover:border-cyan-400/50"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5 text-cyan-300" />}
              {muted ? "Muted" : "Voice ON"}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={recording}
              onClick={handleDownloadVideo}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-60"
            >
              {downloadReady ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              {recording ? "Recording Video…" : downloadReady ? "Saved .webm!" : "Save Video"}
            </button>

            <a
              href={`https://www.youtube.com/results?search_query=${youtubeQuery}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-300 hover:border-cyan-400/50 hover:text-white"
            >
              More on YouTube
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
