import { findMatchingDemoDeck } from "../data/demoDecks.js";
import { getLevelMeta } from "../data/levels.js";

const DEFAULT_MODEL = import.meta.env.VITE_GEMINI_MODEL || "gemini-helium";
const API_KEY_STORAGE = "lockin_lab_gemini_key";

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
  type: "object",
  properties: {
    deck_title: { type: "string" },
    subject: { type: "string" },
    level: {
      type: "string",
      enum: ["Primary", "Middle/KS3", "High/GCSE", "A-Level/AP/IB", "University/Adult"],
    },
    elevator_pitch: {
      type: "array",
      items: { type: "string" },
      description: "4 short, clear summary takeaways for the revision document.",
    },
    concepts: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          title: { type: "string", description: "2-4 word clear topic title" },
          summary_simple: { type: "string", description: "Super simple kid-friendly explanation" },
          summary_standard: { type: "string", description: "Clear everyday explanation" },
          summary_exam: { type: "string", description: "Top-mark exam phrasing and key terms" },
          common_trap: { type: "string", description: "Common mistake to avoid on a test" },
          initial_mastery: {
            type: "integer",
            description: "Estimated starting mastery 0-100 (low 15-35 for missed/wrong test questions, high 80-95 for correct ones).",
          },
          questions: {
            type: "array",
            items: {
              type: "object",
              properties: {
                prompt: { type: "string" },
                options: { type: "array", items: { type: "string" } },
                correct_index: { type: "integer" },
                explanation: { type: "string" },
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
          "questions",
        ],
      },
    },
  },
  required: ["deck_title", "subject", "level", "elevator_pitch", "concepts"],
};

async function callGeminiJson({ apiKey, systemInstruction, contentItems, responseSchema }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 40000);
  const res = await fetch("https://generativelanguage.googleapis.com/v1/interactions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      model: DEFAULT_MODEL,
      system_instruction: systemInstruction,
      input: [{ type: "user_input", content: contentItems }],
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: responseSchema,
      },
      generation_config: {
        temperature: 0.25,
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
  let rawText = "";
  const steps = Array.isArray(body?.steps) ? body.steps : [];
  for (let i = steps.length - 1; i >= 0; i -= 1) {
    const step = steps[i];
    if (step?.type === "model_output" && Array.isArray(step.content)) {
      const txt = step.content
        .filter((c) => c?.type === "text" && c?.text)
        .map((c) => c.text)
        .join("");
      if (txt) {
        rawText = txt;
        break;
      }
    }
  }
  const cleaned = rawText.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  return JSON.parse(cleaned);
}

function normalizeDeck(raw, fallbackLevel) {
  const starterMastery = {};
  const concepts = (Array.isArray(raw?.concepts) ? raw.concepts : [])
    .map((c, idx) => {
      const id = String(c?.id || `concept-${idx + 1}`).trim();
      const title = String(c?.title || `Topic ${idx + 1}`).trim();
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
            explanation: String(q.explanation || `The right answer is ${opts[ci]}.`).trim(),
          };
        })
        .filter(Boolean);

      if (qs.length === 0) return null;

      if (Number.isFinite(Number(c?.initial_mastery))) {
        starterMastery[id] = Math.max(10, Math.min(100, Math.round(Number(c.initial_mastery))));
      }

      return {
        id,
        title,
        summary_simple: String(c?.summary_simple || c?.summary_standard || "").trim(),
        summary_standard: String(c?.summary_standard || "").trim(),
        summary_exam: String(c?.summary_exam || c?.summary_standard || "").trim(),
        common_trap: String(c?.common_trap || "Double-check the key words carefully.").trim(),
        questions: qs,
      };
    })
    .filter(Boolean);

  if (concepts.length === 0) {
    throw new Error("Could not extract study topics from that input.");
  }

  return {
    deckData: {
      deck_title: String(raw?.deck_title || "My Revision Pack").trim(),
      subject: String(raw?.subject || "Study Notes").trim(),
      level: raw?.level || fallbackLevel,
      elevator_pitch:
        Array.isArray(raw?.elevator_pitch) && raw.elevator_pitch.length > 0
          ? raw.elevator_pitch.slice(0, 4).map((b) => String(b).trim())
          : concepts.slice(0, 4).map((c) => `${c.title}: ${c.summary_standard}`),
      concepts,
    },
    starterMastery: Object.keys(starterMastery).length > 0 ? starterMastery : null,
  };
}

/**
 * Turns a photo of a test paper, homework sheet, or class notes into a live
 * Mastery Heatmap + printable Revision Document using Gemini Multimodal Vision.
 */
export async function generateDeckFromTestPhoto({
  base64Data,
  mimeType = "image/png",
  fileName = "test-photo.png",
  extraNotes = "",
  sampleKey = null,
  level = "High/GCSE",
  apiKey,
} = {}) {
  const key = (apiKey ?? getSavedApiKey()).trim();
  const levelMeta = getLevelMeta(level);

  const sampleFallback = () => {
    const sample = getSamplePhotoDeck(sampleKey, fileName, level);
    return {
      deckData: sample.deckData,
      starterMastery: sample.starterMastery,
      source: "offline-sample",
      notice: key
        ? "Used instant demo analysis for this test photo."
        : "Created your revision doc & heatmap! Add a free Gemini API key to scan any custom test photo with AI vision.",
    };
  };

  if (!key) {
    return sampleFallback();
  }

  const sys = `You are LockIn Lab, a warm, crystal-clear tutor for ${levelMeta.label} students.
Style: ${levelMeta.promptTone}

Look carefully at the uploaded photo of a test paper, quiz, worksheet, or notes.
1. Identify 5 to 8 distinct concepts covered in the photo.
2. If you see red marks, X marks, wrong answers, or teacher corrections, give those topics a LOW initial_mastery (15 to 35) so they show up Red in the student's heatmap and at the top of their Revision Document!
3. If you see checkmarks or correct answers, give those topics a HIGH initial_mastery (82 to 95).
4. For every concept, write summary_simple (friendly and easy enough for a young learner), summary_standard, summary_exam, a clear common_trap, and 2 helpful multiple-choice practice questions.
5. Include 4 short elevator_pitch bullets for the top of the Revision Document.
Return strictly valid JSON matching the schema.`;

  const promptText = extraNotes.trim()
    ? `Read this test/notes photo and create a ${levelMeta.label} revision document and mastery heatmap. Student note: "${extraNotes.trim()}"`
    : `Read this test/notes photo and turn every tested topic (especially mistakes!) into a ${levelMeta.label} revision document and mastery heatmap.`;

  try {
    const raw = await callGeminiJson({
      apiKey: key,
      systemInstruction: sys,
      contentItems: [
        { type: "text", text: promptText },
        { type: "image", mime_type: mimeType, data: base64Data },
      ],
      responseSchema: DECK_RESPONSE_SCHEMA,
    });
    const normalized = normalizeDeck(raw, level);
    return {
      ...normalized,
      source: "gemini-vision",
      notice: null,
    };
  } catch (err) {
    const fallback = sampleFallback();
    return {
      ...fallback,
      notice: `Vision fallback (${err.message}) — built your revision doc so you can keep studying right away.`,
    };
  }
}

function getSamplePhotoDeck(sampleKey, fileName, level) {
  if (sampleKey === "maths-test") {
    return {
      deckData: {
        deck_title: "Marked Maths Quiz — Fractions & Ratios",
        subject: "Mathematics",
        level: level || "Primary",
        elevator_pitch: [
          "To add or subtract fractions, always match the bottom numbers first.",
          "When dividing fractions, keep the first, change to times, and flip the second.",
          "For sharing ratios, add all parts first to find the value of 1 single part.",
          "Find 10% by dividing by 10, then build any percentage from there.",
        ],
        concepts: [
          {
            id: "photo-add-frac",
            title: "Adding Fractions",
            summary_simple: "Imagine two pizzas cut into different slice sizes. Cut them into equal slices first, then add the top numbers only.",
            summary_standard: "Find a common denominator before adding fractions, then add only the numerators while keeping the denominator the same.",
            summary_exam: "Convert both fractions to equivalent fractions with a common denominator, sum the numerators, and simplify.",
            common_trap: "Adding both the top and bottom numbers together (like 1/2 + 1/3 = 2/5).",
            questions: [
              {
                prompt: "What is 1/2 + 1/4?",
                options: ["2/6", "3/4", "1/6", "2/4"],
                correct_index: 1,
                explanation: "Change 1/2 into 2/4 so both bottoms match, then 2/4 + 1/4 = 3/4.",
              },
            ],
          },
          {
            id: "photo-div-frac",
            title: "Dividing Fractions",
            summary_simple: "Use Keep, Change, Flip! Keep the first fraction, change divide to times, and flip the second fraction upside down.",
            summary_standard: "Dividing by a fraction is the same as multiplying by its reciprocal.",
            summary_exam: "Multiply the dividend by the reciprocal of the divisor and simplify to lowest terms.",
            common_trap: "Flipping the first fraction instead of the second fraction.",
            questions: [
              {
                prompt: "Which step correctly rewrites 2/3 ÷ 4/5?",
                options: ["3/2 × 4/5", "2/3 × 5/4", "2/3 ÷ 5/4", "3/2 × 5/4"],
                correct_index: 1,
                explanation: "Keep 2/3, change ÷ to ×, and flip 4/5 to 5/4.",
              },
            ],
          },
          {
            id: "photo-ratios",
            title: "Sharing in a Ratio",
            summary_simple: "Add the ratio numbers to count total equal boxes, divide the prize by total boxes, then share them out.",
            summary_standard: "Sum the ratio parts, divide the total amount by that sum to get 1 part, then multiply for each share.",
            summary_exam: "Determine the unit share by dividing the total quantity by the sum of ratio parts, then scale each term.",
            common_trap: "Dividing the total by just one number in the ratio instead of the sum of all parts.",
            questions: [
              {
                prompt: "Share £30 in the ratio 2 : 3. How much is the bigger share?",
                options: ["£10", "£15", "£18", "£20"],
                correct_index: 2,
                explanation: "2 + 3 = 5 parts. £30 ÷ 5 = £6 per part. Bigger share is 3 × £6 = £18.",
              },
            ],
          },
          {
            id: "photo-percent",
            title: "Finding Percentages",
            summary_simple: "Find 10% by dividing by 10, find 5% by halving 10%, then add the chunks you need!",
            summary_standard: "Break percentages into easy building blocks like 10%, 5%, and 1%, or multiply by the decimal equivalent.",
            summary_exam: "Calculate percentage quantities using multiplier decimals or unitary 10% and 1% partitions.",
            common_trap: "Dividing by the percentage number itself instead of finding parts out of 100.",
            questions: [
              {
                prompt: "What is 15% of 80?",
                options: ["8", "12", "15", "16"],
                correct_index: 1,
                explanation: "10% of 80 is 8, and 5% is half of that (4). 8 + 4 = 12.",
              },
            ],
          },
          {
            id: "photo-equiv",
            title: "Equivalent Fractions",
            summary_simple: "Whatever you multiply or divide the top by, do the exact same thing to the bottom!",
            summary_standard: "Multiply or divide both numerator and denominator by the same non-zero number to keep the value equal.",
            summary_exam: "Scale numerator and denominator by an identical factor to produce equivalent fractions.",
            common_trap: "Adding the same number to top and bottom instead of multiplying or dividing.",
            questions: [
              {
                prompt: "Which fraction equals 3/5?",
                options: ["6/10", "4/6", "5/7", "9/10"],
                correct_index: 0,
                explanation: "Multiply top and bottom of 3/5 by 2 to get 6/10.",
              },
            ],
          },
        ],
      },
      starterMastery: {
        "photo-add-frac": 24,
        "photo-div-frac": 20,
        "photo-ratios": 56,
        "photo-percent": 86,
        "photo-equiv": 92,
      },
    };
  }

  // Default science test paper sample (matches the built-in Biology test photo!)
  return {
    deckData: {
      deck_title:
        fileName && !fileName.includes("sample")
          ? `Test Scan — ${fileName.replace(/\.[^.]+$/, "")}`
          : "Marked Science Test — Cells & Osmosis",
      subject: "Biology",
      level,
      elevator_pitch: [
        "Osmosis is ONLY water moving across a partially permeable membrane from high to low water concentration.",
        "Mitochondria release energy through respiration — never say they 'make' energy.",
        "Active transport moves substances from low to high concentration and needs energy.",
        "Always check your units (convert mm to µm by multiplying by 1,000) before using I = A × M.",
      ],
      concepts: [
        {
          id: "scan-osmosis",
          title: "Osmosis (Water Only)",
          summary_simple: "Water moves from where there is lots of water to where there is less water, passing through a tiny filter wall.",
          summary_standard: "Osmosis is the diffusion of water molecules from a dilute solution to a concentrated solution across a partially permeable membrane.",
          summary_exam: "Net movement of water molecules from a region of higher water potential to lower water potential across a partially permeable membrane.",
          common_trap: "Writing that sugar or salt moves by osmosis, or forgetting 'partially permeable membrane'.",
          questions: [
            {
              prompt: "Which substance moves during osmosis?",
              options: ["Sugar molecules", "Water molecules only", "Salt ions", "Proteins"],
              correct_index: 1,
              explanation: "Osmosis is strictly the movement of water molecules across a partially permeable membrane.",
            },
          ],
        },
        {
          id: "scan-active",
          title: "Active Transport",
          summary_simple: "Like pushing a bike uphill — moving things from crowded-less to crowded-more needs extra energy!",
          summary_standard: "Active transport moves substances against a concentration gradient (low to high) using energy from respiration.",
          summary_exam: "Movement of particles from a lower to higher concentration against a gradient using ATP from aerobic respiration.",
          common_trap: "Confusing active transport with diffusion — diffusion is passive (high to low), active transport needs energy (low to high).",
          questions: [
            {
              prompt: "Why does active transport need mitochondria?",
              options: [
                "To release energy for moving particles from low to high concentration",
                "To make the cell wall thicker",
                "To store water",
                "To slow down diffusion",
              ],
              correct_index: 0,
              explanation: "Active transport goes against the gradient, so it requires energy released by respiration in mitochondria.",
            },
          ],
        },
        {
          id: "scan-mito",
          title: "Mitochondria & Energy",
          summary_simple: "Mitochondria are tiny power stations that unlock energy from food so your cells can work.",
          summary_standard: "Mitochondria are the site of aerobic respiration, releasing energy needed for cell processes.",
          summary_exam: "Site of aerobic respiration where energy is released (never 'produced' or 'created').",
          common_trap: "Writing that mitochondria 'make' or 'create' energy instead of 'release' energy.",
          questions: [
            {
              prompt: "Which phrase earns full marks for what mitochondria do?",
              options: [
                "They create new energy",
                "They release energy during aerobic respiration",
                "They make sunlight into sugar",
                "They control what enters the cell",
              ],
              correct_index: 1,
              explanation: "Examiners look for 'release energy' via aerobic respiration.",
            },
          ],
        },
        {
          id: "scan-microscopy",
          title: "Microscopy Units (I = A × M)",
          summary_simple: "Image size equals Actual size times Magnification — just make sure both lengths use the same unit first!",
          summary_standard: "Use Magnification = Image size ÷ Actual size, converting millimetres to micrometres (× 1000) before dividing.",
          summary_exam: "Rearrange I = A × M accurately and convert all measurements into identical units (1 mm = 1000 µm).",
          common_trap: "Forgetting to convert millimetres into micrometres before dividing.",
          questions: [
            {
              prompt: "How many micrometres (µm) are in 2 millimetres (mm)?",
              options: ["20 µm", "200 µm", "2,000 µm", "20,000 µm"],
              correct_index: 2,
              explanation: "Multiply millimetres by 1,000: 2 × 1,000 = 2,000 µm.",
            },
          ],
        },
        {
          id: "scan-eukaryotic",
          title: "Animal vs Plant Cells",
          summary_simple: "Both have a nucleus and membrane, while plant cells also have a tough cell wall, chloroplasts, and a big vacuole.",
          summary_standard: "Plant and animal cells are eukaryotic with a nucleus; plant cells additionally contain a cellulose cell wall, chloroplasts, and a permanent vacuole.",
          summary_exam: "Eukaryotic plant cells possess cellulose cell walls, chloroplasts for photosynthesis, and a permanent vacuole absent in animal cells.",
          common_trap: "Thinking animal cells have a cell wall — they only have a cell membrane.",
          questions: [
            {
              prompt: "Which structure is found in plant cells but NOT animal cells?",
              options: ["Nucleus", "Cell membrane", "Cellulose cell wall", "Ribosomes"],
              correct_index: 2,
              explanation: "Animal cells have a cell membrane, nucleus, and ribosomes, but never a cellulose cell wall.",
            },
          ],
        },
      ],
    },
    starterMastery: {
      "scan-osmosis": 20,
      "scan-active": 25,
      "scan-microscopy": 32,
      "scan-mito": 58,
      "scan-eukaryotic": 92,
    },
  };
}

/**
 * Generates a mastery heatmap + revision doc from pasted study notes.
 */
export async function generateMasteryDeck(notesText, { level = "High/GCSE", apiKey } = {}) {
  const trimmed = String(notesText || "").trim();
  if (!trimmed) throw new Error("Upload a test photo, paste some notes, or try a sample first.");

  const matchedDemo = findMatchingDemoDeck(trimmed);
  const key = (apiKey ?? getSavedApiKey()).trim();
  const levelMeta = getLevelMeta(level);

  if (matchedDemo && !key) {
    return {
      deckData: { ...structuredClone(matchedDemo.data), level },
      starterMastery: matchedDemo.starterMastery,
      source: "cache",
      notice: null,
    };
  }

  if (!key) {
    return {
      deckData: buildLocalDeckFromNotes(trimmed, level),
      starterMastery: null,
      source: "local-fallback",
      notice: "Built your revision pack locally! Add a free Gemini API key for full AI generation.",
    };
  }

  const sys = `You are LockIn Lab, a warm, crystal-clear tutor for ${levelMeta.label} students.
Style: ${levelMeta.promptTone}

Extract 5 to 8 distinct sub-concepts from the user's notes.
For EACH concept write summary_simple, summary_standard, summary_exam, common_trap, and 2 clear 4-option multiple-choice questions.
Also include 4 short elevator_pitch bullets for the Revision Document.
Return strictly valid JSON matching the schema.`;

  try {
    const raw = await callGeminiJson({
      apiKey: key,
      systemInstruction: sys,
      contentItems: [
        {
          type: "text",
          text: `Turn these study notes into a ${levelMeta.label} revision pack and mastery heatmap:\n\n---\n${trimmed}\n---`,
        },
      ],
      responseSchema: DECK_RESPONSE_SCHEMA,
    });
    const normalized = normalizeDeck(raw, level);
    return {
      ...normalized,
      source: "gemini",
      notice: null,
    };
  } catch (err) {
    if (matchedDemo) {
      return {
        deckData: { ...structuredClone(matchedDemo.data), level },
        starterMastery: matchedDemo.starterMastery,
        source: "cache",
        notice: null,
      };
    }
    return {
      deckData: buildLocalDeckFromNotes(trimmed, level),
      starterMastery: null,
      source: "local-fallback",
      notice: `Built a local revision pack (${err.message}).`,
    };
  }
}

function buildLocalDeckFromNotes(notes, level) {
  const lines = notes
    .split(/\n+/)
    .map((l) => l.replace(/^[-*•\d.)\s]+/, "").trim())
    .filter((l) => l.length >= 10);

  const chunks = lines.length >= 3 ? lines.slice(0, 7) : [notes];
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
      summary_simple: `In simple words, ${rawTitle} means ${body}`,
      summary_standard: body,
      summary_exam: `Key wording for ${rawTitle}: ${body}`,
      common_trap: `Mixing up ${rawTitle} with a nearby topic or forgetting the key words.`,
      questions: [
        {
          prompt: `Which statement best describes "${rawTitle}"?`,
          options: [
            body.slice(0, 96),
            `It is the opposite of ${rawTitle}`,
            "It has nothing to do with this topic",
            "None of these apply",
          ],
          correct_index: 0,
          explanation: body,
        },
      ],
    };
  });

  return {
    deck_title: concepts[0]?.title ? `${concepts[0].title} Revision Pack` : "My Revision Pack",
    subject: "Study Notes",
    level,
    elevator_pitch: concepts.slice(0, 4).map((c) => `${c.title}: ${c.summary_standard.slice(0, 95)}`),
    concepts,
  };
}

export const GEMINI_TTS_VOICES = [
  {
    id: "Leda",
    gender: "female",
    title: "Sweet Female",
    voiceName: "Leda",
    tagline: "Youthful, sweet & encouraging",
    style: "warm, sweet, gentle",
  },
  {
    id: "Achird",
    gender: "male",
    title: "Sweet Male",
    voiceName: "Achird",
    tagline: "Kind, calm & friendly",
    style: "warm, sweet, gentle",
  },
];

const ttsAudioCache = new Map();

function base64ToUint8(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function audioBytesToWavUrl(bytes, mimeType) {
  // Already has RIFF WAV header
  if (bytes.length > 4 && bytes[0] === 82 && bytes[1] === 73 && bytes[2] === 70 && bytes[3] === 70) {
    return URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
  }
  // Wrap headerless 16-bit mono PCM (L16) in a 44-byte RIFF WAV header
  const rateMatch = String(mimeType || "").match(/rate=(\d+)/i);
  const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
  const wav = new ArrayBuffer(44 + bytes.length);
  const view = new DataView(wav);
  const writeStr = (off, s) => {
    for (let i = 0; i < s.length; i += 1) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + bytes.length, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, bytes.length, true);
  new Uint8Array(wav, 44).set(bytes);
  return URL.createObjectURL(new Blob([wav], { type: "audio/wav" }));
}

async function requestGeminiTtsModel({ model, key, clean, voice, style, signal }) {
  const contentItem = { type: "text", text: clean };
  if (style) {
    contentItem.annotations = [{ type: "speech_metadata", style }];
  }

  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": key,
    },
    body: JSON.stringify({
      model,
      input: [{ type: "user_input", content: [contentItem] }],
      response_format: { type: "audio" },
      generation_config: {
        speech_config: [{ voice }],
      },
    }),
    signal,
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errJson = await res.json();
      if (errJson?.error?.message) detail = errJson.error.message;
    } catch {
      // ignore
    }
    return { url: null, error: `${model}: ${detail}` };
  }

  const body = await res.json();

  let audioBlock = null;
  const steps = Array.isArray(body?.steps) ? body.steps : [];
  for (let i = steps.length - 1; i >= 0; i -= 1) {
    const step = steps[i];
    if (step?.type === "model_output" && Array.isArray(step.content)) {
      const found = [...step.content].reverse().find((c) => c?.type === "audio" && c?.data);
      if (found) {
        audioBlock = found;
        break;
      }
    }
  }
  if (!audioBlock && body?.output_audio?.data) {
    audioBlock = body.output_audio;
  }
  if (!audioBlock?.data) {
    return { url: null, error: `${model}: No audio data returned` };
  }

  return {
    url: audioBytesToWavUrl(base64ToUint8(audioBlock.data), audioBlock.mime_type),
    model,
    error: null,
  };
}

async function requestGenerateContentTts({ model, key, clean, voice, style, signal }) {
  const prompt = style ? `Speak in a ${style} voice: ${clean}` : clean;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(key)}`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice },
          },
        },
      },
    }),
    signal,
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errJson = await res.json();
      if (errJson?.error?.message) detail = errJson.error.message;
    } catch {
      // ignore
    }
    return { url: null, error: `${model}: ${detail}` };
  }

  const body = await res.json();
  const parts = body?.candidates?.[0]?.content?.parts || [];
  const audioPart = parts.find((p) => p?.inlineData?.data);
  if (!audioPart?.inlineData?.data) {
    return { url: null, error: `${model}: No audio data returned` };
  }
  return {
    url: audioBytesToWavUrl(
      base64ToUint8(audioPart.inlineData.data),
      audioPart.inlineData.mimeType
    ),
    model,
    error: null,
  };
}

/**
 * Generates sweet, natural human speech (Sulafat Female or Achird Male) via Gemini TTS.
 * Tries Gemini 3.8 TTS on Interactions first, with compatibility fallback for public TTS keys.
 * Returns { url, model, error }.
 */
export async function synthesizeGeminiSpeech(
  text,
  {
    voice = "Leda",
    style = "warm, sweet, gentle",
    apiKey,
    signal,
  } = {}
) {
  const key = (apiKey ?? getSavedApiKey()).trim();
  const clean = String(text || "").trim();
  if (!key) return { url: null, model: null, error: "No Gemini API key saved yet." };
  if (!clean) return { url: null, model: null, error: "Empty text." };

  const cacheKey = `${voice}::${style}::${clean}`;
  if (ttsAudioCache.has(cacheKey)) {
    return { url: ttsAudioCache.get(cacheKey), model: "gemini-tts-cached", error: null };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  const onAbort = () => controller.abort();
  signal?.addEventListener?.("abort", onAbort, { once: true });

  try {
    const attempts = [
      () => requestGeminiTtsModel({ model: "gemini-3.8-flash-tts", key, clean, voice, style, signal: controller.signal }),
      () => requestGeminiTtsModel({ model: "gemini-3.8-flash-lite-tts", key, clean, voice, style, signal: controller.signal }),
      () => requestGenerateContentTts({ model: "gemini-2.5-flash-preview-tts", key, clean, voice, style, signal: controller.signal }),
    ];

    let result = { url: null, model: null, error: "Gemini TTS unavailable" };
    const errors = [];
    for (const run of attempts) {
      if (controller.signal.aborted) break;
      const r = await run();
      if (r.url) {
        result = r;
        break;
      }
      if (r.error) errors.push(r.error);
    }

    if (!result.url && errors.length > 0) {
      result = { url: null, model: null, error: errors.join(" | ") };
    }

    if (result.url) {
      if (ttsAudioCache.size > 20) {
        const oldestKey = ttsAudioCache.keys().next().value;
        const oldestUrl = ttsAudioCache.get(oldestKey);
        if (oldestUrl) URL.revokeObjectURL(oldestUrl);
        ttsAudioCache.delete(oldestKey);
      }
      ttsAudioCache.set(cacheKey, result.url);
    }
    return result;
  } catch (err) {
    return { url: null, model: null, error: err?.message || "Network error calling Gemini TTS" };
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener?.("abort", onAbort);
  }
}

const CALM_SCHEMA = {
  type: "object",
  properties: {
    reassurance: { type: "string" },
    steps: { type: "array", items: { type: "string" } },
  },
  required: ["reassurance", "steps"],
};

/**
 * Warm, kid-friendly 3-step calm helper (works offline or enhanced with Gemini).
 */
export async function askCalmHelper(worryText, { level = "High/GCSE", apiKey } = {}) {
  const clean = String(worryText || "").trim();
  const key = (apiKey ?? getSavedApiKey()).trim();
  const levelMeta = getLevelMeta(level);

  const fallback = () => ({
    reassurance:
      "It is completely okay to feel this way. Your brain isn't stuck — it just needs one small, calm step at a time.",
    steps: [
      "Take 3 slow breaths using the breathing bubble on the left.",
      "Pick just ONE red card on your Heatmap and read the Super Easy explanation.",
      "Answer 1 practice question, then grab a sip of water and stretch!",
    ],
  });

  if (!key || !clean) return fallback();

  try {
    const raw = await callGeminiJson({
      apiKey: key,
      systemInstruction: `You are a gentle, kind study buddy helping a ${levelMeta.label} student feel calm before a test. Use warm, simple words an 8-year-old could understand. Give 1 comforting sentence and 3 tiny easy steps.`,
      contentItems: [{ type: "text", text: `The student says: "${clean}"` }],
      responseSchema: CALM_SCHEMA,
    });
    if (raw?.reassurance && Array.isArray(raw?.steps) && raw.steps.length >= 2) {
      return {
        reassurance: String(raw.reassurance).trim(),
        steps: raw.steps.slice(0, 3).map((s) => String(s).trim()),
      };
    }
    return fallback();
  } catch {
    return fallback();
  }
}
