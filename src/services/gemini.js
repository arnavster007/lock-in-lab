import { findMatchingDemoDeck } from "../data/demoDecks.js";
import { getLevelMeta } from "../data/levels.js";

const DEFAULT_MODEL = import.meta.env.VITE_GEMINI_MODEL || "gemini-2.5-flash";
const API_KEY_STORAGE = "heatmap_iq_gemini_key";

export function getSavedApiKey() {
  try {
    const saved = localStorage.getItem(API_KEY_STORAGE);
    if (saved && saved.trim()) return saved.trim();
  } catch {
    // ignore
  }
  return (import.meta.env.VITE_GEMINI_API_KEY || "").trim();
}

export function saveApiKey(key) {
  try {
    if (key && key.trim()) localStorage.setItem(API_KEY_STORAGE, key.trim());
    else localStorage.removeItem(API_KEY_STORAGE);
  } catch {
    // ignore
  }
}

const DECK_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    deck_title: { type: "STRING" },
    subject: { type: "STRING" },
    level: {
      type: "STRING",
      enum: ["Primary", "Middle/KS3", "High/GCSE", "A-Level/AP/IB", "University/Adult"],
    },
    elevator_pitch: {
      type: "ARRAY",
      items: { type: "STRING" },
      description: "Exactly 4 short punchy exam-hall recap bullets.",
    },
    concepts: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          title: { type: "STRING", description: "2-4 word title" },
          summary_simple: { type: "STRING", description: "simple analogy adapted to level" },
          summary_standard: { type: "STRING", description: "clear everyday explanation" },
          summary_exam: { type: "STRING", description: "precise top-mark phrasing / key terms" },
          common_trap: { type: "STRING", description: "exact mistake learners usually make" },
          depends_on: {
            type: "ARRAY",
            items: { type: "STRING" },
            description: "IDs of prerequisite concepts from this deck if any",
          },
          saboteur_sentences: {
            type: "ARRAY",
            items: { type: "STRING" },
            description: "3-4 short sentences where EXACTLY ONE contains a subtle factual lie",
          },
          saboteur_fake_index: { type: "INTEGER" },
          saboteur_correction: { type: "STRING" },
          questions: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                prompt: { type: "STRING" },
                options: { type: "ARRAY", items: { type: "STRING" } },
                correct_index: { type: "INTEGER" },
                explanation: { type: "STRING" },
              },
              required: ["prompt", "options", "correct_index", "explanation"],
            },
          },
        },
        required: [
          "id",
          "title",
          "summary_simple",
          "summary_standard",
          "summary_exam",
          "common_trap",
          "depends_on",
          "saboteur_sentences",
          "saboteur_fake_index",
          "saboteur_correction",
          "questions",
        ],
      },
    },
  },
  required: ["deck_title", "subject", "level", "elevator_pitch", "concepts"],
};

const BOSS_EVAL_SCHEMA = {
  type: "OBJECT",
  properties: {
    hit: { type: "BOOLEAN", description: "True if user correction accurately catches the flaw." },
    damage: { type: "INTEGER", description: "1, 2, or 3 damage dealt if hit is true, else 0." },
    bot_reply: { type: "STRING", description: "In-character 1-2 sentence reply from the stubborn AI student." },
  },
  required: ["hit", "damage", "bot_reply"],
};

async function callGeminiJson({ apiKey, systemInstruction, userPrompt, responseSchema }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    DEFAULT_MODEL
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 35000);
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.25,
        responseMimeType: "application/json",
        responseSchema,
      },
    }),
    signal: controller.signal,
  });
  clearTimeout(timeout);

  if (!res.ok) {
    let msg = `Gemini API error (HTTP ${res.status})`;
    if (res.status === 429) msg = "Gemini free-tier rate limit reached (HTTP 429).";
    else if (res.status === 401 || res.status === 403) msg = "Invalid Gemini API key.";
    throw new Error(msg);
  }

  const body = await res.json();
  const rawText = (body?.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
  const cleaned = rawText.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  return JSON.parse(cleaned);
}

function normalizeDeck(raw, fallbackLevel) {
  const concepts = (Array.isArray(raw?.concepts) ? raw.concepts : [])
    .map((c, idx) => {
      const id = String(c?.id || `concept-${idx + 1}`).trim();
      const title = String(c?.title || `Concept ${idx + 1}`).trim();
      const qs = (Array.isArray(c?.questions) ? c.questions : [])
        .map((q) => {
          const opts = Array.isArray(q?.options)
            ? q.options.map((o) => String(o || "").trim()).filter(Boolean).slice(0, 4)
            : [];
          if (!q?.prompt || opts.length < 2) return null;
          const ci = Number.isInteger(q.correct_index)
            ? Math.max(0, Math.min(opts.length - 1, q.correct_index))
            : 0;
          return {
            prompt: String(q.prompt).trim(),
            options: opts,
            correct_index: ci,
            explanation: String(q.explanation || `Correct answer: ${opts[ci]}`).trim(),
          };
        })
        .filter(Boolean);

      if (qs.length === 0) return null;

      const sabSentences =
        Array.isArray(c?.saboteur_sentences) && c.saboteur_sentences.length >= 2
          ? c.saboteur_sentences.map((s) => String(s).trim()).filter(Boolean)
          : [
              `${title} is a key syllabus concept.`,
              `Always ignore ${c?.common_trap || "the common trap"} to earn full marks.`,
              String(c?.summary_standard || ""),
            ];
      const fakeIdx = Number.isInteger(c?.saboteur_fake_index)
        ? Math.max(0, Math.min(sabSentences.length - 1, c.saboteur_fake_index))
        : 1;

      return {
        id,
        title,
        summary_simple: String(c?.summary_simple || c?.summary_standard || "").trim(),
        summary_standard: String(c?.summary_standard || "").trim(),
        summary_exam: String(c?.summary_exam || c?.summary_standard || "").trim(),
        common_trap: String(c?.common_trap || "Double-check key wording under exam pressure.").trim(),
        depends_on: Array.isArray(c?.depends_on) ? c.depends_on.map(String) : [],
        saboteur_sentences: sabSentences,
        saboteur_fake_index: fakeIdx,
        saboteur_correction: String(c?.saboteur_correction || c?.summary_standard || "").trim(),
        questions: qs,
      };
    })
    .filter(Boolean);

  if (concepts.length === 0) {
    throw new Error("Could not extract valid study concepts from those notes.");
  }

  return {
    deck_title: String(raw?.deck_title || "Custom Mastery Deck").trim(),
    subject: String(raw?.subject || "General Study").trim(),
    level: raw?.level || fallbackLevel,
    elevator_pitch:
      Array.isArray(raw?.elevator_pitch) && raw.elevator_pitch.length > 0
        ? raw.elevator_pitch.slice(0, 4).map((b) => String(b).trim())
        : concepts.slice(0, 4).map((c) => `${c.title}: ${c.summary_standard}`),
    concepts,
  };
}

/**
 * Generates a mastery deck adapted to the selected Year / Academic Level.
 * Gracefully falls back to pre-cached JSON if rate-limited or missing a key on demo decks,
 * or synthesizes a clean local deck from pasted bullet points if offline.
 */
export async function generateMasteryDeck(notesText, { level = "High/GCSE", apiKey } = {}) {
  const trimmed = String(notesText || "").trim();
  if (!trimmed) throw new Error("Paste some notes or click one of the 3 Demo Decks first.");

  const matchedDemo = findMatchingDemoDeck(trimmed);
  const key = (apiKey ?? getSavedApiKey()).trim();
  const levelMeta = getLevelMeta(level);

  if (matchedDemo && !key) {
    return {
      deckData: { ...structuredClone(matchedDemo.data), level },
      starterMastery: matchedDemo.starterMastery,
      source: "cache",
      notice: "Loaded pre-cached demo deck instantly (add a Gemini API key to generate live from any notes).",
    };
  }

  if (!key) {
    // Graceful local offline parser so custom pasted notes STILL work cleanly with zero API key!
    return {
      deckData: buildLocalDeckFromNotes(trimmed, level),
      starterMastery: null,
      source: "local-fallback",
      notice: "No VITE_GEMINI_API_KEY set — parsed your notes locally into a live grid! Add a Gemini key for full AI generation.",
    };
  }

  const sys = `You are HeatMapIQ, an elite adaptive tutor.
Target Academic Level: ${levelMeta.label} (${levelMeta.id}).
Style Directive: ${levelMeta.promptTone}

Extract 6 to 10 distinct sub-concepts from the user's notes.
For EACH concept:
- Write summary_simple (analogy for ${levelMeta.id}), summary_standard, summary_exam (top-mark phrasing).
- Populate depends_on with prerequisite concept IDs from THIS deck when one concept builds on another.
- Write saboteur_sentences (3–4 short sentences where EXACTLY ONE has a subtle factual lie), saboteur_fake_index, and saboteur_correction.
- Write 2 sharp 4-option multiple-choice questions adapted to ${levelMeta.id}.
- Include 4 punchy elevator_pitch recap bullets.
Return strictly valid JSON matching the schema.`;

  try {
    const raw = await callGeminiJson({
      apiKey: key,
      systemInstruction: sys,
      userPrompt: `Turn these study notes into a ${levelMeta.label} mastery heatmap:\n\n---\n${trimmed}\n---`,
      responseSchema: DECK_RESPONSE_SCHEMA,
    });
    return {
      deckData: normalizeDeck(raw, level),
      starterMastery: null,
      source: "gemini",
      notice: null,
    };
  } catch (err) {
    if (matchedDemo) {
      return {
        deckData: { ...structuredClone(matchedDemo.data), level },
        starterMastery: matchedDemo.starterMastery,
        source: "cache",
        notice: `Gemini fallback active (${err.message}) — loaded pre-cached deck seamlessly.`,
      };
    }
    return {
      deckData: buildLocalDeckFromNotes(trimmed, level),
      starterMastery: null,
      source: "local-fallback",
      notice: `Gemini unavailable (${err.message}) — built a local grid from your notes so your session keeps moving.`,
    };
  }
}

function buildLocalDeckFromNotes(notes, level) {
  const lines = notes
    .split(/\n+/)
    .map((l) => l.replace(/^[-*•\d.)\s]+/, "").trim())
    .filter((l) => l.length >= 12);

  const chunks = lines.length >= 3 ? lines.slice(0, 8) : [notes];
  const concepts = chunks.map((line, i) => {
    const colonIdx = line.indexOf(":");
    const rawTitle =
      colonIdx > 2 && colonIdx < 38
        ? line.slice(0, colonIdx).trim()
        : line.split(/\s+/).slice(0, 3).join(" ");
    const id = `note-${i + 1}`;
    const body = colonIdx > 2 && colonIdx < 38 ? line.slice(colonIdx + 1).trim() : line;
    return {
      id,
      title: rawTitle.replace(/[^a-zA-Z0-9\s/-]/g, "").trim() || `Key Idea ${i + 1}`,
      summary_simple: `Think of "${rawTitle}" simply: ${body}`,
      summary_standard: body,
      summary_exam: `Top-mark phrasing for ${rawTitle}: ${body}`,
      common_trap: `Confusing ${rawTitle} with a neighboring concept or skipping key terminology.`,
      depends_on: i > 0 ? [`note-${i}`] : [],
      saboteur_sentences: [
        `This note focuses on ${rawTitle}.`,
        `${rawTitle} is the exact opposite of: ${body}`,
        `Reviewing ${rawTitle} helps lock in higher exam marks.`,
      ],
      saboteur_fake_index: 1,
      saboteur_correction: body,
      questions: [
        {
          prompt: `Which statement accurately describes "${rawTitle}"?`,
          options: [
            body.slice(0, 92),
            `It contradicts the rule for ${rawTitle}`,
            "It only applies when ignoring the main rule",
            "None of the syllabus points cover this",
          ],
          correct_index: 0,
          explanation: body,
        },
      ],
    };
  });

  return {
    deck_title: concepts[0]?.title ? `${concepts[0].title} & Notes` : "Custom Notes Deck",
    subject: "Custom Study",
    level,
    elevator_pitch: concepts.slice(0, 4).map((c) => `${c.title}: ${c.summary_standard.slice(0, 95)}`),
    concepts,
  };
}

/**
 * Evaluates a player's 1–2 sentence correction in BlindSpot Boss Battle (Reverse-Tutor).
 */
export async function evaluateBossTurn({ concept, botClaim, userReply, level = "High/GCSE", apiKey }) {
  const key = (apiKey ?? getSavedApiKey()).trim();
  const levelMeta = getLevelMeta(level);

  const localJudge = () => {
    const clean = String(userReply || "").trim().toLowerCase();
    if (clean.length < 12) {
      return {
        hit: false,
        damage: 0,
        bot_reply: "Ha! That's way too short to convince me. Explain in 1–2 sentences WHY my claim is wrong!",
      };
    }
    const stop = new Set([
      "this", "that", "with", "from", "have", "they", "them", "when", "what", "which",
      "there", "their", "about", "because", "should", "would", "could", "always", "never",
      "actually", "wrong", "right", "instead", "really", "makes", "means",
    ]);
    const truth = `${concept.title} ${concept.summary_standard} ${concept.summary_exam} ${concept.saboteur_correction || ""}`.toLowerCase();
    const keywords = Array.from(
      new Set(
        truth
          .replace(/[^a-z0-9\s]/g, " ")
          .split(/\s+/)
          .filter((w) => w.length >= 4 && !stop.has(w))
      )
    );
    const hits = keywords.filter((w) => clean.includes(w));
    const hasRebuttal = /\b(no|not|wrong|actually|instead|must|need|only|opposite|never|always|because)\b/i.test(clean);

    if (hits.length >= 3 && clean.length >= 35) {
      return {
        hit: true,
        damage: 3,
        bot_reply: `CRITICAL HIT! Fine, you nailed ${hits.slice(0, 3).join(", ")} — my misconception is totally wrecked!`,
      };
    }
    if (hits.length >= 2 || (hits.length >= 1 && hasRebuttal && clean.length >= 24)) {
      return {
        hit: true,
        damage: 2,
        bot_reply: `Oof — good catch on "${hits[0] || concept.title}"! Hit me with one more clear detail to finish me off!`,
      };
    }
    if (hits.length >= 1) {
      return {
        hit: true,
        damage: 1,
        bot_reply: `Tiny scratch! You mentioned "${hits[0]}", but explain the exact rule for ${concept.title} more clearly.`,
      };
    }
    return {
      hit: false,
      damage: 0,
      bot_reply: `Not buying it! Check the trap: "${concept.common_trap.slice(0, 62)}..." and tell me the real rule!`,
    };
  };

  if (!key) return localJudge();

  try {
    const raw = await callGeminiJson({
      apiKey: key,
      systemInstruction: `You are a stubborn, overconfident AI student (${levelMeta.label}) in a reverse-tutor Boss Battle (3 HP). Judge whether the human's 1–2 sentence correction catches your mistake. Deal 3 damage for a complete accurate fix, 2 for a strong fix, 1 for a partial fix, or 0 if it misses the flaw.`,
      userPrompt: `Topic: ${concept.title}\nTrue Rule: ${concept.summary_standard}\nCommon Trap: ${concept.common_trap}\nMy Wrong Claim: ${botClaim}\nHuman's Correction: ${userReply}`,
      responseSchema: BOSS_EVAL_SCHEMA,
    });
    if (typeof raw?.hit === "boolean") {
      return {
        hit: raw.hit,
        damage: raw.hit ? Math.max(1, Math.min(3, Number(raw.damage) || 2)) : 0,
        bot_reply: String(raw.bot_reply || "Whoa, solid correction!"),
      };
    }
    return localJudge();
  } catch {
    return localJudge();
  }
}

const RED_PEN_SCHEMA = {
  type: "OBJECT",
  properties: {
    mark_words: {
      type: "ARRAY",
      items: { type: "STRING" },
      description: "Exact words/phrases in the student text that earn mark-scheme points.",
    },
    filler_words: {
      type: "ARRAY",
      items: { type: "STRING" },
      description: "Vague or filler words/phrases that earn zero marks.",
    },
    missing_triggers: {
      type: "ARRAY",
      items: { type: "STRING" },
      description: "2 to 4 crucial mark-scheme trigger words missing from the student text.",
    },
  },
  required: ["mark_words", "filler_words", "missing_triggers"],
};

/**
 * Gemini-enhanced Examiner's Red Pen (Mark-Scheme X-Ray).
 * Falls back cleanly to local analyzer when key is unset or rate-limited.
 */
export async function runGeminiRedPen(text, { concept = null, level = "High/GCSE", apiKey } = {}) {
  const key = (apiKey ?? getSavedApiKey()).trim();
  if (!key || !String(text || "").trim()) return null;

  try {
    const raw = await callGeminiJson({
      apiKey: key,
      systemInstruction: `You are an Examiner's Red Pen for ${level}. Inspect the student's text and return: mark_words (exact terms earning marks), filler_words (vague fluff), and missing_triggers (2–4 key mark-scheme terms missing).`,
      userPrompt: `${concept ? `Topic: ${concept.title}\nMark-scheme target: ${concept.summary_exam}\n` : ""}Student text:\n${text}`,
      responseSchema: RED_PEN_SCHEMA,
    });
    if (Array.isArray(raw?.missing_triggers)) return raw;
    return null;
  } catch {
    return null;
  }
}

const CALM_COACH_SCHEMA = {
  type: "OBJECT",
  properties: {
    reassurance: {
      type: "STRING",
      description: "1 warm, empathetic, grounded sentence acknowledging the worry without toxic positivity.",
    },
    steps: {
      type: "ARRAY",
      items: { type: "STRING" },
      description: "Exactly 3 calm, concrete, bite-sized action steps tailored to the learner's level.",
    },
  },
  required: ["reassurance", "steps"],
};

/**
 * Calm & Advice "Ask the Coach" — returns a warm 3-step action plan tailored to Year/Level.
 */
export async function askCalmCoach(worryText, { level = "High/GCSE", apiKey } = {}) {
  const clean = String(worryText || "").trim();
  const key = (apiKey ?? getSavedApiKey()).trim();
  const levelMeta = getLevelMeta(level);

  const fallback = () => {
    const isYoung = level === "Primary" || level === "Middle/KS3";
    return {
      reassurance: isYoung
        ? `It is completely normal to feel wobbly about "${clean.slice(0, 60)}" — your brain isn't broken, it's just asking for one tiny step at a time.`
        : `Feeling stretched by "${clean.slice(0, 65)}" doesn't mean you're failing — it just means your brain is carrying too much at once.`,
      steps: isYoung
        ? [
            "Take 3 slow belly breaths and put down your pen for 30 seconds.",
            "Pick just ONE Red tile from your Heatmap and read the Simple Analogy out loud.",
            "Try 1 quick practice question — then take a 5-minute stretch break!",
          ]
        : [
            "Pause the spiral: run 1 round of 4-4-4-4 Box Breathing above to lower cortisol before looking at notes.",
            "Shrink the mountain: pick ONLY your single lowest-scoring Red tile and spend 7 focused minutes on its Exam-Speak summary + Common Trap.",
            "Lock in a small win: answer 2 Blitz questions, then step away for a glass of water so your memory consolidates.",
          ],
      source: "offline",
    };
  };

  if (!key || !clean) return fallback();

  try {
    const raw = await callGeminiJson({
      apiKey: key,
      systemInstruction: `You are a warm, calm, grounded study coach supporting a ${levelMeta.label} student dealing with exam pressure. Never preach or give medical advice; give 1 validating sentence and 3 tiny, practical, immediate steps tailored to ${levelMeta.id}.`,
      userPrompt: `Student worry: "${clean}"`,
      responseSchema: CALM_COACH_SCHEMA,
    });
    if (raw?.reassurance && Array.isArray(raw?.steps) && raw.steps.length >= 2) {
      return {
        reassurance: String(raw.reassurance).trim(),
        steps: raw.steps.slice(0, 3).map((s) => String(s).trim()),
        source: "gemini",
      };
    }
    return fallback();
  } catch {
    return fallback();
  }
}
