import { DEMO_DECKS } from "../data/demoDecks.js";
import { getSavedApiKey, synthesizeGeminiSpeech } from "../services/gemini.js";

export const STORAGE_KEY = "lockin_lab_state_v2";

export const DEFAULT_VOICE_SETTINGS = {
  voiceGender: "female", // "female" (Leda) | "male" (Achird)
  voiceName: "",         // empty = Auto (best natural voice for selected gender)
  voiceRate: 1.0,        // natural studio pace
  voicePitch: 1.0,       // keep at 1.0 to avoid robotic browser pitch-shift distortion
  useGeminiVoice: true,  // uses Gemini TTS when API key is saved
  geminiVoice: "Leda",   // Leda (Sweet Female) or Achird (Sweet Male)
};

/* ---------------- SWEET HUMAN FEMALE VOICE ENGINE ---------------- */

const ROBOTIC_VOICE_RE =
  /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|eddy|flo|fred|good news|grandma|grandpa|jester|junior|kathy|organ|ralph|reed|rocko|sandy|shelley|superstar|trinoids|whisper|wobble|zarvox|espeak|festival|eloquence)\b/i;

const MALE_VOICE_RE =
  /\b(male|daniel|alex|arthur|aaron|guy|ryan|andrew|brian|christopher|david|eric|george|james|liam|mark|oliver|richard|roger|steffan|thomas|tony|william|evan|jamie|rishi|lee|gordon|oliver)\b/i;

const SWEET_FEMALE_PREMIUM_RE =
  /\b(ava|emma|aria|jenny|sonia|libby|samantha|zoe|noelle|serena|karen|stephanie|clara|olivia|maisie|michelle|ana|natasha|google us english|google uk english female)\b/i;

const FEMALE_NAMES_RE =
  /\b(female|samantha|ava|zoe|noelle|serena|karen|stephanie|aria|jenny|sonia|libby|emma|clara|olivia|moira|tessa|fiona|martha|catherine|allison|victoria|nora|veena|kate|susan|heather|hazel|zira)\b/i;

const NEURAL_QUALITY_RE =
  /\b(natural|neural|premium|enhanced|siri|online \(natural\)|wavenet|studio)\b/i;

export function isRoboticVoice(voice) {
  return ROBOTIC_VOICE_RE.test(String(voice?.name || ""));
}

export function scoreVoiceForGender(voice, gender = "female") {
  const name = String(voice?.name || "");
  const lang = String(voice?.lang || "");
  let score = 0;

  if (/^en[-_]?(US|GB|AU|CA|IE)/i.test(lang)) score += 50;
  else if (/^en/i.test(lang)) score += 30;
  else score -= 60;

  if (ROBOTIC_VOICE_RE.test(name)) score -= 300;
  if (NEURAL_QUALITY_RE.test(name)) score += 120;

  if (gender === "male") {
    if (FEMALE_NAMES_RE.test(name) && !MALE_VOICE_RE.test(name)) score -= 90;
    if (/microsoft (andrew|brian|guy|ryan|christopher|steffan).*natural/i.test(name)) score += 160;
    if (/google uk english male/i.test(name)) score += 145;
    if (/\b(daniel|arthur|oliver|evan|jamie|aaron|guy|ryan|alex|andrew|brian)\b/i.test(name)) {
      score += 95;
    } else if (MALE_VOICE_RE.test(name)) {
      score += 65;
    }
    if (voice?.localService === false && /^en/i.test(lang) && MALE_VOICE_RE.test(name)) {
      score += 45;
    }
  } else {
    if (MALE_VOICE_RE.test(name)) score -= 90;
    if (/microsoft (ava|emma|aria|jenny|sonia|libby|ana|michelle).*natural/i.test(name)) score += 160;
    if (/google us english/i.test(name)) score += 145;
    else if (/google uk english female/i.test(name)) score += 125;
    if (SWEET_FEMALE_PREMIUM_RE.test(name)) score += 95;
    else if (FEMALE_NAMES_RE.test(name)) score += 65;
    if (voice?.localService === false && /^en/i.test(lang) && !MALE_VOICE_RE.test(name)) {
      score += 45;
    }
  }

  if (/compact/i.test(name)) score -= 35;
  return score;
}

export function scoreSweetFemaleVoice(voice) {
  return scoreVoiceForGender(voice, "female");
}

export function rankNaturalVoices(voices = [], gender = "female") {
  return [...voices]
    .filter((v) => v && v.name)
    .sort((a, b) => {
      const diff = scoreVoiceForGender(b, gender) - scoreVoiceForGender(a, gender);
      return diff !== 0 ? diff : a.name.localeCompare(b.name);
    });
}

export function pickBestNaturalVoice(voices = [], gender = "female") {
  const ranked = rankNaturalVoices(voices, gender);
  return ranked.find((v) => !isRoboticVoice(v)) || ranked[0] || null;
}

/**
 * Cleans text so it reads smoothly and continuously like a real human —
 * no extra inserted commas or awkward gaps between words.
 */
export function normalizeTextForSpeech(text) {
  return String(text || "")
    .replace(/\bLockIn Lab\b/gi, "Lock In Lab")
    .replace(/\bBlindSpots\b/gi, "weak spots")
    .replace(/\bBlindSpot\b/gi, "weak spot")
    .replace(/\s*→\s*|\s*->\s*/g, " to ")
    .replace(/\s*×\s*/g, " times ")
    .replace(/\s*÷\s*/g, " divided by ")
    .replace(/\bmm\b/g, "millimeters")
    .replace(/µm/g, "micrometers")
    .replace(/[·|]/g, " ")
    .replace(/\s*—\s*|\s*–\s*/g, ", ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Only splits very long documents (> 320 chars) along full sentences,
 * queuing them directly in speechSynthesis with ZERO artificial timeout gaps
 * so the voice flows smoothly without robotic spacing!
 */
function buildSmoothSegments(text) {
  const clean = normalizeTextForSpeech(text);
  if (!clean) return [];
  if (clean.length <= 320) return [clean];

  const sentences = clean.match(/[^.!?]+[.!?]*/g) || [clean];
  const segments = [];
  let current = "";
  for (const s of sentences) {
    const trimmed = s.trim();
    if (!trimmed) continue;
    if ((current + " " + trimmed).trim().length <= 300) {
      current = (current + " " + trimmed).trim();
    } else {
      if (current) segments.push(current);
      current = trimmed;
    }
  }
  if (current) segments.push(current);
  return segments;
}

let activeSpeechId = 0;
let activeAudioEl = null;
let activeSpeechAbort = null;
let activeLoadTimer = null;

export function stopSpeaking() {
  activeSpeechId += 1;
  if (activeLoadTimer) {
    clearTimeout(activeLoadTimer);
    activeLoadTimer = null;
  }
  if (activeSpeechAbort) {
    activeSpeechAbort.abort();
    activeSpeechAbort = null;
  }
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudioEl = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

function speakViaSmoothBrowser(text, voiceSettings, speechId, { onEnd } = {}) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd?.();
    return false;
  }

  const rate = Math.max(0.8, Math.min(1.4, Number(voiceSettings?.voiceRate) || 0.98));
  const pitch = Math.max(0.85, Math.min(1.25, Number(voiceSettings?.voicePitch) || 1.0));
  const targetName = String(voiceSettings?.voiceName || "").trim();
  const segments = buildSmoothSegments(text);

  if (segments.length === 0) {
    onEnd?.();
    return false;
  }

  const startWithVoices = (voices) => {
    if (speechId !== activeSpeechId) return;
    const gender = voiceSettings?.voiceGender === "male" ? "male" : "female";
    const chosenVoice = targetName
      ? voices.find((v) => v.name === targetName) || pickBestNaturalVoice(voices, gender)
      : pickBestNaturalVoice(voices, gender);

    window.speechSynthesis.cancel();

    // Queue all segments back-to-back natively so there are zero artificial pauses
    segments.forEach((segment, idx) => {
      const u = new SpeechSynthesisUtterance(segment);
      u.rate = rate;
      u.pitch = pitch;
      if (chosenVoice) {
        u.voice = chosenVoice;
        u.lang = chosenVoice.lang;
      }
      if (idx === segments.length - 1) {
        u.onend = () => {
          if (speechId === activeSpeechId) onEnd?.();
        };
      }
      u.onerror = () => {
        if (speechId === activeSpeechId) onEnd?.();
      };
      window.speechSynthesis.speak(u);
    });
  };

  const voices = window.speechSynthesis.getVoices() || [];
  if (voices.length > 0) {
    startWithVoices(voices);
  } else {
    let settled = false;
    const finish = () => {
      if (settled || speechId !== activeSpeechId) return;
      settled = true;
      window.speechSynthesis.removeEventListener?.("voiceschanged", finish);
      startWithVoices(window.speechSynthesis.getVoices() || []);
    };
    window.speechSynthesis.addEventListener?.("voiceschanged", finish);
    activeLoadTimer = setTimeout(finish, 250);
  }

  return true;
}

export function speakWithVoiceSettings(
  text,
  voiceSettings = DEFAULT_VOICE_SETTINGS,
  { onEnd, onStatus, apiKey } = {}
) {
  if (typeof window === "undefined") return false;
  stopSpeaking();
  const speechId = activeSpeechId;
  const settings = { ...DEFAULT_VOICE_SETTINGS, ...(voiceSettings || {}) };
  const cleanText = normalizeTextForSpeech(text);
  if (!cleanText) {
    onEnd?.();
    return false;
  }

  const effectiveKey = String(apiKey ?? getSavedApiKey()).trim();
  const useGemini = settings.useGeminiVoice !== false && Boolean(effectiveKey);
  if (useGemini) {
    const controller = new AbortController();
    activeSpeechAbort = controller;
    const isMale = settings.geminiVoice === "Achird" || settings.voiceGender === "male";
    const targetGeminiVoice = isMale ? "Achird" : "Leda";
    const targetStyle = "warm, sweet, gentle";

    // Pre-create Audio synchronously inside user click gesture so Chrome/Safari never block playback
    const audio = new Audio();
    activeAudioEl = audio;
    onStatus?.({ state: "loading", engine: "gemini", voice: targetGeminiVoice });

    synthesizeGeminiSpeech(cleanText, {
      voice: targetGeminiVoice,
      style: targetStyle,
      apiKey: effectiveKey,
      signal: controller.signal,
    })
      .then((result) => {
        if (speechId !== activeSpeechId) return;
        if (!result?.url) {
          activeAudioEl = null;
          onStatus?.({
            state: "fallback",
            engine: "browser",
            voice: targetGeminiVoice,
            error: result?.error || "Gemini TTS unavailable",
          });
          speakViaSmoothBrowser(cleanText, settings, speechId, { onEnd });
          return;
        }
        audio.src = result.url;
        audio.playbackRate = Math.max(0.8, Math.min(1.4, Number(settings.voiceRate) || 0.98));
        audio.onended = () => {
          if (speechId !== activeSpeechId) return;
          activeAudioEl = null;
          onEnd?.();
        };
        audio.onerror = () => {
          if (speechId !== activeSpeechId) return;
          activeAudioEl = null;
          onStatus?.({
            state: "fallback",
            engine: "browser",
            error: "Could not decode Gemini audio — used browser backup.",
          });
          speakViaSmoothBrowser(cleanText, settings, speechId, { onEnd });
        };
        onStatus?.({
          state: "playing",
          engine: "gemini",
          voice: targetGeminiVoice,
          model: result.model || "gemini-3.8-flash-tts",
        });
        audio.play().catch((playErr) => {
          if (speechId !== activeSpeechId) return;
          activeAudioEl = null;
          onStatus?.({
            state: "fallback",
            engine: "browser",
            error: playErr?.message || "Browser blocked audio playback",
          });
          speakViaSmoothBrowser(cleanText, settings, speechId, { onEnd });
        });
      })
      .catch((err) => {
        if (speechId !== activeSpeechId) return;
        activeAudioEl = null;
        onStatus?.({
          state: "fallback",
          engine: "browser",
          error: err?.message || "Gemini TTS request failed",
        });
        speakViaSmoothBrowser(cleanText, settings, speechId, { onEnd });
      });
    return true;
  }

  onStatus?.({
    state: "fallback",
    engine: "browser",
    error: "No Gemini API key saved — playing built-in browser voice. Paste your key above for real sweet human voices!",
  });
  return speakViaSmoothBrowser(cleanText, settings, speechId, { onEnd });
}

/* ---------------- CLEAN DECK & MASTERY STATE ---------------- */

export function hydrateDeck(deckData, { starterMastery = null, id = null, photoPreview = null } = {}) {
  const now = Date.now();
  return {
    id: id || `deck-${now}-${Math.random().toString(36).slice(2, 6)}`,
    deck_title: deckData.deck_title,
    subject: deckData.subject,
    level: deckData.level || "High/GCSE",
    elevator_pitch: Array.isArray(deckData.elevator_pitch) ? deckData.elevator_pitch : [],
    photoPreview: photoPreview || null,
    createdAt: now,
    concepts: (deckData.concepts || []).map((c) => ({
      ...c,
      mastery: starterMastery?.[c.id] ?? 25,
      attempts: 0,
      correctCount: 0,
    })),
  };
}

export function createInitialFriends() {
  return [
    {
      id: "buddy-sam",
      name: "Sam",
      handle: "@sam",
      readiness: 74,
      status: "Revising Maths",
    },
    {
      id: "buddy-maya",
      name: "Maya",
      handle: "@maya",
      readiness: 82,
      status: "Ready for Science!",
    },
    {
      id: "buddy-alex",
      name: "Alex",
      handle: "@alex",
      readiness: 65,
      status: "Practising Flashcards",
    },
  ];
}

export function createInitialMessages() {
  return {
    "@sam": [
      {
        id: "m1",
        sender: "friend",
        text: "Hey! How is your revision going today?",
        time: "Just now",
      },
    ],
    "@maya": [
      {
        id: "m2",
        sender: "friend",
        text: "You've got this! Just fix one red topic at a time.",
        time: "Earlier",
      },
    ],
    "@alex": [
      {
        id: "m3",
        sender: "friend",
        text: "Want to compare our heatmaps after practice?",
        time: "Earlier",
      },
    ],
  };
}

export function validateFriendlyMessage(text) {
  const clean = String(text || "").trim();
  if (!clean) return { ok: false, reason: "Write a short message first." };
  if (clean.length > 200) return { ok: false, reason: "Keep messages short (under 200 letters)." };
  if (/(https?:\/\/|www\.)/i.test(clean)) {
    return { ok: false, reason: "Links aren't allowed in buddy chat to keep everyone safe." };
  }
  if (/\b(stupid|idiot|hate|shut up|loser|dumb)\b/i.test(clean)) {
    return { ok: false, reason: "Let's keep buddy chat kind and encouraging!" };
  }
  return { ok: true, clean };
}

export function getCurrentWeekInfo(now = new Date()) {
  const d = new Date(now);
  const day = d.getDay(); // 0=Sun..6=Sat
  const diffToMon = (day === 0 ? -6 : 1) - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + diffToMon);
  monday.setHours(0, 0, 0, 0);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const fmt = (dt) =>
    dt.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const weekId = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, "0")}-${String(
    monday.getDate()
  ).padStart(2, "0")}`;

  const daysLeft = Math.max(0, 6 - (day === 0 ? 6 : day - 1));
  return {
    weekId,
    rangeLabel: `${fmt(monday)} – ${fmt(sunday)}`,
    dueLabel: daysLeft === 0 ? "Due tonight at 6:00 PM" : `Due Sunday (${daysLeft}d left)`,
  };
}

export function buildWeeklyHomeworkTasks(deck, weekOffset = 0) {
  const concepts = deck?.concepts || [];
  if (concepts.length === 0) return [];
  const codes = ["1A", "1B", "2A", "2B", "3A"];
  const sorted = [...concepts].sort((a, b) => (a.mastery || 0) - (b.mastery || 0));
  const rotated =
    weekOffset > 0
      ? [...sorted.slice(weekOffset % sorted.length), ...sorted.slice(0, weekOffset % sorted.length)]
      : sorted;

  return rotated.slice(0, 4).map((c, idx) => {
    const q = c.questions?.[weekOffset % Math.max(1, c.questions?.length || 1)] || c.questions?.[0];
    return {
      id: `${deck.id}::${c.id}::w${weekOffset}`,
      code: codes[idx] || `${idx + 1}A`,
      conceptId: c.id,
      title: c.title,
      kind: idx < 3 ? "Compulsory" : "Target Boost",
      concept: c,
      question: q || null,
    };
  });
}

export function createInitialState() {
  const bioDeck = hydrateDeck(DEMO_DECKS[1].data, {
    starterMastery: DEMO_DECKS[1].starterMastery,
    id: "deck-gcse-biology",
  });
  const week = getCurrentWeekInfo();
  return {
    level: "High/GCSE",
    decks: [bioDeck],
    activeDeckId: bioDeck.id,
    voiceSettings: { ...DEFAULT_VOICE_SETTINGS },
    friends: createInitialFriends(),
    messages: createInitialMessages(),
    chatEnabled: true,
    homework: {
      weekId: week.weekId,
      weekOffset: 0,
      completedTaskIds: [],
    },
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.decks) || parsed.decks.length === 0) {
      return createInitialState();
    }
    const merged = { ...createInitialState(), ...parsed };
    // Reset older shifted pitch (1.06) or Sulafat default to Leda
    if (merged.voiceSettings) {
      const vs = { ...merged.voiceSettings };
      if (vs.voicePitch === 1.06) {
        vs.voicePitch = 1.0;
        vs.voiceRate = 1.0;
      }
      if (vs.geminiVoice === "Sulafat") {
        vs.geminiVoice = "Leda";
      }
      merged.voiceSettings = vs;
    }
    return merged;
  } catch {
    return createInitialState();
  }
}

export function saveState(state) {
  try {
    // Strip large photo data URLs if localStorage is tight
    const safeDecks = (state.decks || []).map((d) => ({
      ...d,
      photoPreview:
        typeof d.photoPreview === "string" && d.photoPreview.length < 180000
          ? d.photoPreview
          : null,
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, decks: safeDecks }));
  } catch {
    // ignore quota errors
  }
}

export function getTier(mastery) {
  const m = Number(mastery) || 0;
  if (m >= 80) return "green";
  if (m >= 40) return "amber";
  return "red";
}

export function getDefaultRegisterForLevel(level) {
  if (level === "Primary" || level === "Middle/KS3") return "summary_simple";
  if (level === "A-Level/AP/IB" || level === "University/Adult") return "summary_exam";
  return "summary_standard";
}

export function getExplanationForLevel(concept, level) {
  if (!concept) return "";
  const reg = getDefaultRegisterForLevel(level);
  return concept[reg] || concept.summary_standard || concept.summary_simple || "";
}

export function getDeckStats(deck) {
  const concepts = deck?.concepts || [];
  if (concepts.length === 0) {
    return { total: 0, red: 0, amber: 0, green: 0, avg: 0 };
  }
  let red = 0;
  let amber = 0;
  let green = 0;
  let sum = 0;
  concepts.forEach((c) => {
    const m = Math.max(0, Math.min(100, Number(c.mastery) || 0));
    sum += m;
    const t = getTier(m);
    if (t === "red") red += 1;
    else if (t === "amber") amber += 1;
    else green += 1;
  });
  return {
    total: concepts.length,
    red,
    amber,
    green,
    avg: Math.round(sum / concepts.length),
  };
}

export function buildPracticeQueue(deck, { focusConceptId = null } = {}) {
  const concepts = deck?.concepts || [];
  if (!concepts.length) return { items: [], allMastered: false };

  const sortWeakFirst = (a, b) => (Number(a.mastery) || 0) - (Number(b.mastery) || 0);
  const weak = concepts.filter((c) => getTier(c.mastery) !== "green").sort(sortWeakFirst);
  const allMastered = weak.length === 0;
  let ordered = allMastered ? [...concepts].sort(sortWeakFirst) : weak;

  if (focusConceptId) {
    const target = concepts.find((c) => c.id === focusConceptId);
    if (target) ordered = [target, ...ordered.filter((c) => c.id !== focusConceptId)];
  }

  const items = [];
  ordered.forEach((c) => {
    if (c.questions?.length) {
      items.push({
        conceptId: c.id,
        questionIndex: (c.attempts || 0) % c.questions.length,
      });
    }
  });
  return { items, allMastered };
}

export function buildRevisionMarkdown(deck, { includeMastered = false } = {}) {
  if (!deck) return "";
  const sorted = [...(deck.concepts || [])].sort(
    (a, b) => (Number(a.mastery) || 0) - (Number(b.mastery) || 0)
  );
  const weak = sorted.filter((c) => getTier(c.mastery) !== "green");
  const strong = sorted.filter((c) => getTier(c.mastery) === "green");

  const lines = [
    `# LockIn Lab Revision Document — ${deck.deck_title}`,
    `**Subject:** ${deck.subject} | **Level:** ${deck.level}`,
    "",
    "## Top Takeaways to Remember",
    ...(deck.elevator_pitch || []).map((b, i) => `${i + 1}. ${b}`),
    "",
    `## Topics to Practise First (${weak.length})`,
  ];

  if (weak.length === 0) {
    lines.push("Awesome! You have mastered every topic in this pack.");
  } else {
    weak.forEach((c, i) => {
      lines.push(
        "",
        `### ${i + 1}. ${c.title} (${c.mastery}%)`,
        `- **Easy Explanation:** ${c.summary_simple || c.summary_standard}`,
        `- **Key Facts:** ${c.summary_standard}`,
        `- **Watch Out For:** ${c.common_trap}`
      );
    });
  }

  if (includeMastered && strong.length > 0) {
    lines.push("", `## Topics You Already Know (${strong.length})`);
    strong.forEach((c) => {
      lines.push(`- **${c.title} (${c.mastery}%):** ${c.summary_standard}`);
    });
  }

  return lines.join("\n");
}
