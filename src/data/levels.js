export const ACADEMIC_LEVELS = [
  {
    id: "Primary",
    label: "Primary / Elementary (Ages 7–11)",
    shortLabel: "Primary (7–11)",
    promptTone:
      "Use warm, friendly, crystal-clear language for ages 7–11 with concrete everyday analogies (pizza slices, Lego blocks, sports). Keep sentences short and encouraging.",
  },
  {
    id: "Middle/KS3",
    label: "Middle School / KS3 (Ages 11–14)",
    shortLabel: "Middle / KS3 (11–14)",
    promptTone:
      "Use clear, engaging middle-school / KS3 rigor introducing formal vocabulary while keeping explanations visual and approachable.",
  },
  {
    id: "High/GCSE",
    label: "High School / GCSE (Ages 14–16)",
    shortLabel: "High / GCSE (14–16)",
    promptTone:
      "Use sharp GCSE / high-school exam precision, emphasizing mark-scheme command words, common examiner traps, and structured reasoning.",
  },
  {
    id: "A-Level/AP/IB",
    label: "A-Level / AP / IB (Ages 16–18)",
    shortLabel: "A-Level / AP / IB",
    promptTone:
      "Use rigorous pre-university A-Level / AP / IB depth with nuanced mechanisms, exact technical terminology, and multi-step analytical traps.",
  },
  {
    id: "University/Adult",
    label: "University / Adult Learner",
    shortLabel: "University / Adult",
    promptTone:
      "Use concise, university-level / professional rigor focusing on edge cases, formal definitions, trade-offs, and practical mastery.",
  },
];

export function getLevelMeta(levelId) {
  return ACADEMIC_LEVELS.find((l) => l.id === levelId) || ACADEMIC_LEVELS[2];
}

export const VIBE_THEMES = [
  {
    id: "cyber",
    label: "Cyber Neon",
    short: "Cyber",
    swatch: "bg-cyan-400",
    desc: "Deep slate with vibrant cyan & indigo accents",
  },
  {
    id: "forest",
    label: "Forest Focus",
    short: "Forest",
    swatch: "bg-emerald-400",
    desc: "Calm obsidian pine with serene emerald accents",
  },
  {
    id: "midnight",
    label: "Midnight Gold",
    short: "Gold",
    swatch: "bg-amber-400",
    desc: "Exam-boss charcoal with warm gold highlights",
  },
  {
    id: "contrast",
    label: "High Contrast",
    short: "Contrast",
    swatch: "bg-white",
    desc: "Maximum legibility pure black & crisp white borders",
  },
];
