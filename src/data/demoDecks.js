/**
 * 3 One-Click Pre-Cached Demo Decks spanning Primary/KS3, High/GCSE, and University/Coding.
 * Strictly conforms to the required LockIn Lab Gemini API JSON schema.
 */

export const DEMO_DECKS = [
  {
    key: "primary-maths",
    badge: "Primary / KS3",
    tagline: "Visual analogies, sharing ratios, and quick percentage conversions.",
    starterMastery: {
      "equiv-fractions": 88,
      "adding-fractions": 62,
      "multiplying-fractions": 32,
      "dividing-fractions": 20,
      "simplifying-ratios": 84,
      "sharing-in-ratio": 28,
      "fraction-to-percent": 58,
      "percent-of-amount": 22,
    },
    sampleNotes: `Fractions, Ratios & Percentages (Primary / KS3)
- Equivalent fractions represent the same amount; multiply or divide both numerator and denominator by the same non-zero number.
- Adding fractions requires a common denominator first; add numerators only, keep denominator unchanged.
- Multiplying fractions: multiply numerators together and denominators together, then simplify.
- Dividing fractions: Keep the first fraction, Change ÷ to ×, Flip the second fraction (KCF).
- Ratios compare parts (e.g., 2:3 has 5 total parts). Simplify by dividing all parts by their highest common factor.
- Sharing in a ratio: add the ratio parts, divide the total by the sum of parts to find 1 part, then multiply.
- Percentages mean "out of 100". Convert fractions by making denominator 100 or dividing numerator by denominator × 100.
- Finding percentages of amounts: find 10% (divide by 10), 5% (half of 10%), 1% (divide by 100), and combine.`,
    data: {
      deck_title: "Fractions, Ratios & Percentages",
      subject: "Mathematics",
      level: "Primary",
      elevator_pitch: [
        "Fractions stay equal only when you multiply or divide BOTH top and bottom by the exact same number.",
        "To add fractions, match the bottom numbers first; to divide fractions, use Keep-Change-Flip.",
        "For ratios like 2:3, always add the parts (2 + 3 = 5) to find the value of 1 single share first.",
        "Percent literally means 'out of 100' — break tricky percentages into easy 10%, 5%, and 1% chunks.",
      ],
      concepts: [
        {
          id: "equiv-fractions",
          title: "Equivalent Fractions",
          summary_simple:
            "Cutting a pizza into 4 slices and eating 2 is the exact same amount of pizza as cutting it into 2 halves and eating 1.",
          summary_standard:
            "Equivalent fractions have different numerators and denominators but represent the same value. Multiply or divide top and bottom by the same number.",
          summary_exam:
            "Two fractions a/b and (ka)/(kb) are equivalent for any non-zero integer k; simplify to lowest terms by dividing by the HCF.",
          common_trap:
            "Adding the same number to the top and bottom (e.g., turning 1/2 into 2/3) breaks equivalence.",
          depends_on: [],
          saboteur_sentences: [
            "Equivalent fractions represent the exact same portion of a whole.",
            "To make an equivalent fraction, you add the same number to both the numerator and denominator.",
            "Simplifying a fraction means dividing both top and bottom by their highest common factor.",
          ],
          saboteur_fake_index: 1,
          saboteur_correction:
            "You must MULTIPLY or DIVIDE (never add or subtract) both numerator and denominator by the same number.",
          questions: [
            {
              prompt: "Which fraction is equivalent to 3/4?",
              options: ["9/12", "6/7", "4/5", "9/16"],
              correct_index: 0,
              explanation: "Multiply both 3 and 4 by 3 to get 9/12.",
            },
            {
              prompt: "Simplify 12/18 to its lowest terms.",
              options: ["3/4", "2/3", "4/6", "1/2"],
              correct_index: 1,
              explanation: "Divide both 12 and 18 by their highest common factor (6) to get 2/3.",
            },
          ],
        },
        {
          id: "adding-fractions",
          title: "Adding Fractions",
          summary_simple:
            "You can't add 1 big slice and 1 tiny slice until you cut the whole pizza into matching-size pieces first!",
          summary_standard:
            "Find a common denominator first, convert both fractions, then add only the numerators while keeping the denominator the same.",
          summary_exam:
            "Express both fractions over their lowest common multiple (LCM) denominator before summing numerators; never sum denominators.",
          common_trap:
            "Adding both numerators AND denominators straight across (writing 1/3 + 1/4 = 2/7).",
          depends_on: ["equiv-fractions"],
          saboteur_sentences: [
            "Before adding fractions with different denominators, find a common denominator.",
            "Once denominators match, add both the numerators and the denominators together.",
            "Always check if your final fraction can be simplified.",
          ],
          saboteur_fake_index: 1,
          saboteur_correction:
            "Only add the numerators; keep the common denominator unchanged.",
          questions: [
            {
              prompt: "What is 1/3 + 1/6?",
              options: ["2/9", "1/2", "2/6", "1/9"],
              correct_index: 1,
              explanation: "1/3 = 2/6, and 2/6 + 1/6 = 3/6 = 1/2.",
            },
            {
              prompt: "What is 2/5 + 3/10?",
              options: ["5/15", "7/10", "5/10", "1/2"],
              correct_index: 1,
              explanation: "2/5 = 4/10, and 4/10 + 3/10 = 7/10.",
            },
          ],
        },
        {
          id: "multiplying-fractions",
          title: "Multiplying Fractions",
          summary_simple:
            "Taking half of half a chocolate bar leaves a quarter — multiply tops together and bottoms together!",
          summary_standard:
            "Multiply the numerators straight across and multiply the denominators straight across, then simplify.",
          summary_exam:
            "For (a/b) × (c/d) = (ac)/(bd); cross-cancelling common factors prior to multiplication reduces arithmetic error.",
          common_trap:
            "Wasting time finding a common denominator or forgetting to multiply the denominators.",
          depends_on: ["equiv-fractions"],
          saboteur_sentences: [
            "You do not need a common denominator to multiply two fractions.",
            "Multiply numerator by numerator and denominator by denominator.",
            "Multiplying two proper fractions always produces a result larger than both fractions.",
          ],
          saboteur_fake_index: 2,
          saboteur_correction:
            "Multiplying two proper fractions (between 0 and 1) gives a SMALLER result than either fraction.",
          questions: [
            {
              prompt: "What is 2/3 × 3/5 in simplest form?",
              options: ["5/8", "2/5", "6/8", "10/9"],
              correct_index: 1,
              explanation: "(2×3)/(3×5) = 6/15, which simplifies by ÷3 to 2/5.",
            },
            {
              prompt: "What is 3/4 × 1/2?",
              options: ["3/8", "4/6", "3/6", "6/4"],
              correct_index: 0,
              explanation: "3×1 = 3 and 4×2 = 8, giving 3/8.",
            },
          ],
        },
        {
          id: "dividing-fractions",
          title: "Dividing Fractions (KCF)",
          summary_simple:
            "Keep the first fraction, Change ÷ into ×, and Flip the second fraction upside down like a pancake!",
          summary_standard:
            "Dividing by a fraction is identical to multiplying by its reciprocal: Keep, Change, Flip.",
          summary_exam:
            "Evaluate (a/b) ÷ (c/d) as (a/b) × (d/c), multiplying by the multiplicative inverse of the divisor.",
          common_trap:
            "Flipping the FIRST fraction instead of the second divisor fraction.",
          depends_on: ["multiplying-fractions"],
          saboteur_sentences: [
            "To divide fractions, use the Keep-Change-Flip method.",
            "Flip the first fraction upside down and keep the second fraction the same.",
            "Change the division sign into a multiplication sign before multiplying straight across.",
          ],
          saboteur_fake_index: 1,
          saboteur_correction:
            "Always KEEP the first fraction and FLIP the SECOND fraction (the divisor).",
          questions: [
            {
              prompt: "What is 1/2 ÷ 1/4?",
              options: ["1/8", "2", "1/2", "4"],
              correct_index: 1,
              explanation: "Keep 1/2, Change to ×, Flip 1/4 to 4/1 → 4/2 = 2.",
            },
            {
              prompt: "What is 2/3 ÷ 4/5?",
              options: ["8/15", "5/6", "6/5", "10/8"],
              correct_index: 1,
              explanation: "2/3 × 5/4 = 10/12 = 5/6.",
            },
          ],
        },
        {
          id: "simplifying-ratios",
          title: "Simplifying Ratios",
          summary_simple:
            "Mixing 4 cups of squash with 8 cups of water tastes identical to 1 cup of squash with 2 cups of water.",
          summary_standard:
            "Simplify a ratio by dividing every term by their highest common factor until no whole number > 1 divides them all.",
          summary_exam:
            "Convert quantities to identical units first, then divide all parts of a:b by HCF(a, b) to write in simplest integer form.",
          common_trap:
            "Simplifying numbers with different units (like 50 cm : 2 m) before converting them to the same unit.",
          depends_on: ["equiv-fractions"],
          saboteur_sentences: [
            "Ratios compare quantities part-to-part in a specific order.",
            "You can simplify 50 cm : 2 m directly to 25 : 1 without changing units.",
            "Divide every part of the ratio by the highest common factor to simplify.",
          ],
          saboteur_fake_index: 1,
          saboteur_correction:
            "Convert 2 m to 200 cm first: 50 : 200 simplifies to 1 : 4, NOT 25 : 1.",
          questions: [
            {
              prompt: "Simplify the ratio 18 : 24.",
              options: ["2 : 3", "3 : 4", "6 : 8", "9 : 12"],
              correct_index: 1,
              explanation: "Divide both 18 and 24 by their HCF (6) to get 3 : 4.",
            },
            {
              prompt: "Simplify 50 cm : 2 m.",
              options: ["25 : 1", "1 : 4", "1 : 2", "5 : 2"],
              correct_index: 1,
              explanation: "2 m = 200 cm, so 50 : 200 = 1 : 4.",
            },
          ],
        },
        {
          id: "sharing-in-ratio",
          title: "Sharing in a Ratio",
          summary_simple:
            "Sharing £20 in the ratio 2:3 means making 5 equal piles first (£4 each), then giving 2 piles and 3 piles!",
          summary_standard:
            "Add the ratio parts, divide the total by that sum to get 1 part, then multiply by each share.",
          summary_exam:
            "For total T split in ratio a:b, compute unit part u = T/(a+b), yielding shares au and bu; verify au + bu = T.",
          common_trap:
            "Dividing the total directly by 2 or 3 instead of dividing by the SUM of parts (2 + 3 = 5).",
          depends_on: ["simplifying-ratios"],
          saboteur_sentences: [
            "First, add all the parts in the ratio to find the total number of equal shares.",
            "Next, divide the total amount by the largest single number in the ratio.",
            "Finally, multiply the value of one part by each person's ratio number.",
          ],
          saboteur_fake_index: 1,
          saboteur_correction:
            "Divide the total amount by the SUM of all ratio parts, not by the largest single number.",
          questions: [
            {
              prompt: "Share £35 in the ratio 2 : 5. What is the larger share?",
              options: ["£10", "£25", "£20", "£15"],
              correct_index: 1,
              explanation: "2 + 5 = 7 parts; 1 part = £35 ÷ 7 = £5; larger share = 5 × £5 = £25.",
            },
            {
              prompt: "A bag has 24 marbles in a 1 : 3 red-to-blue ratio. How many are red?",
              options: ["8", "6", "18", "12"],
              correct_index: 1,
              explanation: "1 + 3 = 4 parts; 24 ÷ 4 = 6 red marbles.",
            },
          ],
        },
        {
          id: "fraction-to-percent",
          title: "Fractions to Percentages",
          summary_simple:
            "'Percent' means 'out of 100' — turn the bottom number into 100 and the top number IS your percentage!",
          summary_standard:
            "Convert a fraction to a percentage by scaling the denominator to 100, or dividing numerator by denominator and multiplying by 100.",
          summary_exam:
            "For fraction a/b, percentage = (a ÷ b) × 100%; recognize key benchmarks: 1/4 = 25%, 1/5 = 20%, 1/8 = 12.5%.",
          common_trap:
            "Thinking 1/4 equals 40% or 1/5 equals 50% just because of the denominator digit.",
          depends_on: ["equiv-fractions"],
          saboteur_sentences: [
            "Percent literally means 'per hundred' or out of 100.",
            "To convert 3/20 to a percentage, multiply top and bottom by 5 to get 15%.",
            "The fraction 1/5 is equal to 50%.",
          ],
          saboteur_fake_index: 2,
          saboteur_correction: "1/5 = 20/100 = 20% (whereas 1/2 is 50%).",
          questions: [
            {
              prompt: "Write 7/20 as a percentage.",
              options: ["7%", "35%", "70%", "28%"],
              correct_index: 1,
              explanation: "Multiply top and bottom by 5: 35/100 = 35%.",
            },
            {
              prompt: "Which percentage equals 3/8?",
              options: ["38%", "37.5%", "30%", "33.3%"],
              correct_index: 1,
              explanation: "1/8 = 12.5%, so 3/8 = 3 × 12.5% = 37.5%.",
            },
          ],
        },
        {
          id: "percent-of-amount",
          title: "Percentages of Amounts",
          summary_simple:
            "Find 10% by knocking off a zero (÷10), cut that in half for 5%, and stack the Lego blocks to build any %!",
          summary_standard:
            "Build percentages using mental benchmarks: 10% = ÷10, 5% = half of 10%, 1% = ÷100, then sum the pieces.",
          summary_exam:
            "Calculate p% of N using the decimal multiplier (p/100) × N, or non-calculator decomposition into 10%, 5%, and 1%.",
          common_trap:
            "Using 0.5 as the multiplier for 5% instead of 0.05 (0.5 is 50%!).",
          depends_on: ["fraction-to-percent"],
          saboteur_sentences: [
            "To find 10% of a number, divide it by 10.",
            "To find 5% of a number on a calculator, multiply the number by 0.5.",
            "You can find 15% by adding 10% and 5% together.",
          ],
          saboteur_fake_index: 1,
          saboteur_correction:
            "5% as a decimal multiplier is 0.05 — multiplying by 0.5 gives 50%!",
          questions: [
            {
              prompt: "What is 15% of 80?",
              options: ["8", "12", "15", "16"],
              correct_index: 1,
              explanation: "10% of 80 = 8; 5% = 4; 8 + 4 = 12.",
            },
            {
              prompt: "Which decimal multiplier finds 6% of an amount?",
              options: ["0.6", "0.06", "6.0", "1.06"],
              correct_index: 1,
              explanation: "6 ÷ 100 = 0.06.",
            },
          ],
        },
      ],
    },
  },
  {
    key: "gcse-biology",
    badge: "High School / GCSE",
    tagline: "Organelles, osmosis, active transport & microscopy mark-scheme traps.",
    starterMastery: {
      "eukaryotic-vs-prokaryotic": 86,
      "mitochondria-ribosomes": 90,
      "cell-membrane-wall": 55,
      "diffusion-gradients": 64,
      "osmosis-water": 22,
      "active-transport": 18,
      "microscopy-magnification": 26,
      "mitosis-cell-cycle": 48,
    },
    sampleNotes: `GCSE Biology: Cell Structure & Osmosis
- Eukaryotic cells (plants, animals) have a membrane-bound nucleus; prokaryotic cells (bacteria) have free circular DNA and plasmids.
- Mitochondria are the site of aerobic respiration (releasing energy). Ribosomes synthesize proteins.
- Cell membrane controls entry/exit of substances. Plant cell walls are made of cellulose for structural strength.
- Diffusion is passive net movement of particles from high to low concentration down a concentration gradient.
- Osmosis is diffusion of WATER molecules across a partially permeable membrane from a dilute solution (high water concentration) to a concentrated solution.
- Active transport moves substances AGAINST a concentration gradient (low to high) using energy from respiration.
- Magnification = Image size ÷ Actual size (I = A × M). Convert mm to micrometres (×1000).
- Mitosis produces 2 genetically identical diploid daughter cells for growth and repair.`,
    data: {
      deck_title: "Cell Structure & Osmosis",
      subject: "Biology",
      level: "High/GCSE",
      elevator_pitch: [
        "Eukaryotes keep DNA inside a nucleus; prokaryotes (bacteria) have free circular DNA loops plus plasmids.",
        "Mitochondria RELEASE energy via aerobic respiration (never say 'make' energy); ribosomes build proteins.",
        "Osmosis is ONLY water moving across a partially permeable membrane from dilute to concentrated solution.",
        "Active transport goes UP the gradient (low → high) using respiration energy; always convert mm to µm (×1000) in I = A × M.",
      ],
      concepts: [
        {
          id: "eukaryotic-vs-prokaryotic",
          title: "Eukaryotic vs Prokaryotic",
          summary_simple:
            "Eukaryotes keep their DNA locked in a VIP office (nucleus); bacteria let their DNA loop float right in the open room!",
          summary_standard:
            "Animal and plant cells are eukaryotic with a membrane-bound nucleus. Bacterial cells are prokaryotic with free circular DNA and plasmids.",
          summary_exam:
            "Prokaryotes lack a true nucleus and membrane-bound organelles (no mitochondria); genetic material exists as a single circular DNA strand plus plasmid rings.",
          common_trap:
            "Thinking bacteria have a tiny nucleus or mitochondria — they have neither, though they DO have ribosomes.",
          depends_on: [],
          saboteur_sentences: [
            "Plant and animal cells are eukaryotic and store DNA inside a nucleus.",
            "Bacterial cells are prokaryotic and contain small mitochondria for aerobic respiration.",
            "Bacteria can also contain small rings of DNA called plasmids.",
          ],
          saboteur_fake_index: 1,
          saboteur_correction:
            "Prokaryotic bacterial cells do NOT contain mitochondria or any membrane-bound organelles.",
          questions: [
            {
              prompt: "Which structure is found in prokaryotic bacterial cells?",
              options: ["Nucleus", "Mitochondria", "Plasmid DNA rings", "Chloroplasts"],
              correct_index: 2,
              explanation: "Bacteria lack a nucleus and mitochondria, but carry circular DNA and plasmids.",
            },
            {
              prompt: "Which statement correctly distinguishes a eukaryotic cell?",
              options: [
                "It never has a cell wall",
                "Its DNA is enclosed inside a membrane-bound nucleus",
                "It is always smaller than a bacterium",
                "It lacks ribosomes",
              ],
              correct_index: 1,
              explanation: "A membrane-bound nucleus is the defining feature of eukaryotes.",
            },
          ],
        },
        {
          id: "mitochondria-ribosomes",
          title: "Mitochondria & Ribosomes",
          summary_simple:
            "Mitochondria are the cell's power plants releasing fuel; ribosomes are tiny 3D printers snapping amino acids into proteins.",
          summary_standard:
            "Mitochondria carry out aerobic respiration to release energy; ribosomes are the site of protein synthesis.",
          summary_exam:
            "Mitochondria are the site of aerobic respiration, releasing energy (ATP) for metabolic processes; ribosomes translate mRNA for protein synthesis.",
          common_trap:
            "Writing that mitochondria 'make' or 'produce' energy — mark schemes require 'RELEASE energy'.",
          depends_on: ["eukaryotic-vs-prokaryotic"],
          saboteur_sentences: [
            "Ribosomes are the tiny organelles responsible for protein synthesis.",
            "Mitochondria create brand-new energy during photosynthesis.",
            "Muscle cells contain many mitochondria because they need lots of energy for contraction.",
          ],
          saboteur_fake_index: 1,
          saboteur_correction:
            "Mitochondria RELEASE energy during aerobic respiration (energy cannot be created, and chloroplasts do photosynthesis).",
          questions: [
            {
              prompt: "Which phrase earns full GCSE marks for the role of mitochondria?",
              options: [
                "Produces energy by photosynthesis",
                "Releases energy through aerobic respiration",
                "Creates brand-new energy for the cell",
                "Stores genetic instructions",
              ],
              correct_index: 1,
              explanation: "Examiners specifically award marks for 'releases energy' via aerobic respiration.",
            },
            {
              prompt: "Where are proteins synthesized inside a cell?",
              options: ["Vacuole", "Ribosomes", "Cell wall", "Cell membrane"],
              correct_index: 1,
              explanation: "Ribosomes assemble amino acids into proteins.",
            },
          ],
        },
        {
          id: "cell-membrane-wall",
          title: "Membrane vs Cell Wall",
          summary_simple:
            "The membrane is the bouncer checking who enters; the cellulose cell wall is the rigid brick fence outside!",
          summary_standard:
            "The cell membrane is partially permeable and controls what enters/leaves. Plant cell walls are made of cellulose to strengthen the cell.",
          summary_exam:
            "Cell membrane selectively regulates substance transport; plant/algal cell walls consist of cellulose fibres providing turgor resistance and structural support.",
          common_trap:
            "Saying the cell wall controls what enters the cell — that's the cell membrane's job.",
          depends_on: ["eukaryotic-vs-prokaryotic"],
          saboteur_sentences: [
            "Both plant and animal cells possess a partially permeable cell membrane.",
            "The cellulose cell wall actively decides which minerals can enter a plant cell.",
            "Cellulose gives plant cells rigidity and stops them bursting in pure water.",
          ],
          saboteur_fake_index: 1,
          saboteur_correction:
            "The cell MEMBRANE controls what enters and leaves; the cell wall is fully permeable for structural strength.",
          questions: [
            {
              prompt: "What material forms a plant cell wall?",
              options: ["Starch", "Cellulose", "Glycogen", "Chitin"],
              correct_index: 1,
              explanation: "Plant and algal cell walls are strengthened by cellulose.",
            },
            {
              prompt: "Which structure controls the movement of substances into and out of a cell?",
              options: ["Cell wall", "Cytoplasm", "Cell membrane", "Vacuole"],
              correct_index: 2,
              explanation: "The partially permeable cell membrane regulates transport.",
            },
          ],
        },
        {
          id: "diffusion-gradients",
          title: "Diffusion & Gradients",
          summary_simple:
            "Spray perfume in one corner and particles spread out naturally from crowded to empty spaces — zero energy needed!",
          summary_standard:
            "Diffusion is the passive net movement of particles from an area of higher concentration to lower concentration.",
          summary_exam:
            "Net passive movement of particles down a concentration gradient; rate increases with temperature, surface area, and gradient steepness.",
          common_trap:
            "Forgetting the word 'NET' — particles move randomly in all directions, so the overall (net) movement is down the gradient.",
          depends_on: ["cell-membrane-wall"],
          saboteur_sentences: [
            "Diffusion is a passive process that does not require energy from respiration.",
            "Higher temperatures increase kinetic energy, speeding up the rate of diffusion.",
            "During diffusion, particles only move from low concentration to high concentration.",
          ],
          saboteur_fake_index: 2,
          saboteur_correction:
            "Diffusion is the net movement from HIGH concentration to LOW concentration.",
          questions: [
            {
              prompt: "Which change INCREASES the rate of diffusion across a membrane?",
              options: [
                "Lowering temperature",
                "Increasing surface area",
                "Thickening the membrane",
                "Flattening the concentration gradient",
              ],
              correct_index: 1,
              explanation: "A larger surface area allows more particles to diffuse simultaneously.",
            },
            {
              prompt: "Does diffusion require energy from cellular respiration?",
              options: [
                "Yes, always",
                "No — it is passive",
                "Only in plants",
                "Only for oxygen",
              ],
              correct_index: 1,
              explanation: "Diffusion relies purely on random kinetic energy of particles.",
            },
          ],
        },
        {
          id: "osmosis-water",
          title: "Osmosis (Water Only)",
          summary_simple:
            "Osmosis is VIP diffusion for WATER ONLY — water slips through a mesh from watery (dilute) to salty (concentrated).",
          summary_standard:
            "Osmosis is the diffusion of water from a dilute solution to a concentrated solution across a partially permeable membrane.",
          summary_exam:
            "Net movement of water molecules from a region of higher water potential (dilute) to lower water potential (concentrated) across a partially permeable membrane.",
          common_trap:
            "Saying sugar/salt moves by osmosis, or forgetting 'partially permeable membrane'.",
          depends_on: ["diffusion-gradients", "cell-membrane-wall"],
          saboteur_sentences: [
            "Osmosis involves the net movement of water molecules across a partially permeable membrane.",
            "In osmosis, sugar and salt molecules diffuse from a dilute solution into a concentrated solution.",
            "A potato strip placed in concentrated sugar solution loses mass as water leaves its cells.",
          ],
          saboteur_fake_index: 1,
          saboteur_correction:
            "Osmosis is strictly the movement of WATER molecules, never sugar or salt solutes!",
          questions: [
            {
              prompt: "What happens to a potato cylinder placed in a very concentrated sugar solution?",
              options: [
                "Gains mass as sugar enters",
                "Loses mass as water leaves by osmosis",
                "Bursts immediately",
                "No change in mass",
              ],
              correct_index: 1,
              explanation: "Water moves out of the potato cells into the lower water-potential sugar solution.",
            },
            {
              prompt: "Which two keywords are mandatory in a full-mark osmosis definition?",
              options: [
                "Solute and energy",
                "Water molecules and partially permeable membrane",
                "ATP and cell wall",
                "Glucose and nucleus",
              ],
              correct_index: 1,
              explanation: "Osmosis must specify WATER and a PARTIALLY PERMEABLE MEMBRANE.",
            },
          ],
        },
        {
          id: "active-transport",
          title: "Active Transport",
          summary_simple:
            "Like paddling a kayak UP a waterfall — moving from low to high concentration requires burning energy!",
          summary_standard:
            "Active transport moves substances from a more dilute to a more concentrated solution (against the gradient) using energy from respiration.",
          summary_exam:
            "Movement of ions/molecules against a concentration gradient via carrier proteins, requiring ATP released from aerobic respiration (e.g., root hair mineral uptake).",
          common_trap:
            "Confusing active transport with diffusion — active transport goes LOW → HIGH and needs respiration energy.",
          depends_on: ["mitochondria-ribosomes", "diffusion-gradients"],
          saboteur_sentences: [
            "Active transport moves mineral ions into plant root hair cells against a concentration gradient.",
            "Active transport is a passive process that needs zero energy from respiration.",
            "Cells performing lots of active transport typically contain many mitochondria.",
          ],
          saboteur_fake_index: 1,
          saboteur_correction:
            "Active transport is NOT passive — it requires energy released by aerobic respiration.",
          questions: [
            {
              prompt: "How do plant root hair cells absorb mineral ions when soil concentration is lower than inside the root?",
              options: ["Osmosis", "Passive diffusion", "Active transport", "Evaporation"],
              correct_index: 2,
              explanation: "Moving ions from low (soil) to high (root) concentration requires active transport.",
            },
            {
              prompt: "Why do small intestine epithelial cells have abundant mitochondria?",
              options: [
                "To speed up osmosis",
                "To release energy for active transport of glucose",
                "To make cellulose",
                "To store starch",
              ],
              correct_index: 1,
              explanation: "Mitochondria release ATP energy needed to pump glucose against a gradient.",
            },
          ],
        },
        {
          id: "microscopy-magnification",
          title: "Microscopy & I = A × M",
          summary_simple:
            "Remember 'I AM' (Image = Actual × Magnification) — and always turn mm into tiny micrometres (×1000) first!",
          summary_standard:
            "Magnification = Image size ÷ Actual size. Both measurements must be in the same unit (1 mm = 1000 µm).",
          summary_exam:
            "Apply M = I / A with consistent SI units (1 mm = 10³ µm); electron microscopes offer vastly higher resolution and magnification than light microscopes.",
          common_trap:
            "Dividing image size in mm by actual size in µm without converting units first (off by 1000×!).",
          depends_on: ["eukaryotic-vs-prokaryotic"],
          saboteur_sentences: [
            "Use the triangle formula Magnification = Image size ÷ Actual size.",
            "To convert millimetres (mm) into micrometres (µm), divide by 1000.",
            "Electron microscopes have much higher resolution than light microscopes.",
          ],
          saboteur_fake_index: 1,
          saboteur_correction:
            "1 mm = 1000 µm, so to convert mm into µm you MULTIPLY by 1000.",
          questions: [
            {
              prompt: "A cell image measures 40 mm and its actual size is 80 µm. What is the magnification?",
              options: ["0.5×", "500×", "50×", "3200×"],
              correct_index: 1,
              explanation: "40 mm = 40,000 µm; 40,000 ÷ 80 = 500×.",
            },
            {
              prompt: "Why can an electron microscope reveal ribosomes when a light microscope cannot?",
              options: [
                "It uses brighter sunlight",
                "It has much higher resolution and magnification",
                "It stains cells green",
                "It enlarges living cells without focusing",
              ],
              correct_index: 1,
              explanation: "Electron beams have far shorter wavelengths, giving vastly superior resolution.",
            },
          ],
        },
        {
          id: "mitosis-cell-cycle",
          title: "Mitosis & Cell Cycle",
          summary_simple:
            "Before splitting, a cell photocopies all its DNA so BOTH new daughter cells get an exact full copy!",
          summary_standard:
            "Before mitosis, DNA and organelles replicate. Mitosis then divides the nucleus to produce 2 genetically identical diploid cells.",
          summary_exam:
            "Cell cycle comprises interphase (growth + DNA replication), mitosis (sister chromatid separation), and cytokinesis, yielding 2 genetically identical diploid daughter cells for growth and repair.",
          common_trap:
            "Mixing up mitosis (2 identical diploid cells) with meiosis (4 non-identical haploid gametes).",
          depends_on: ["eukaryotic-vs-prokaryotic"],
          saboteur_sentences: [
            "During interphase before mitosis, the cell grows and replicates its DNA.",
            "Mitosis produces four genetically different gametes for sexual reproduction.",
            "Mitosis is essential for growth, development, and replacing damaged cells.",
          ],
          saboteur_fake_index: 1,
          saboteur_correction:
            "Mitosis produces TWO genetically IDENTICAL cells (meiosis produces 4 non-identical gametes).",
          questions: [
            {
              prompt: "What does one complete round of mitosis produce?",
              options: [
                "4 genetically different cells",
                "2 genetically identical daughter cells",
                "2 haploid gametes",
                "1 cell with half the chromosomes",
              ],
              correct_index: 1,
              explanation: "Mitosis creates 2 genetically identical diploid cells.",
            },
            {
              prompt: "What must happen to DNA before mitosis can divide the nucleus?",
              options: [
                "It must dissolve",
                "It must replicate to form two copies of each chromosome",
                "It must halve",
                "It must leave the cell",
              ],
              correct_index: 1,
              explanation: "DNA replication in interphase ensures each daughter cell gets a full genome.",
            },
          ],
        },
      ],
    },
  },
  {
    key: "uni-python",
    badge: "University / Coding",
    tagline: "Python loops, list mutability, slicing, scope & default argument traps.",
    starterMastery: {
      "list-slicing": 88,
      "list-aliasing": 22,
      "for-vs-while": 84,
      "range-bounds": 62,
      "list-comprehensions": 56,
      "return-vs-print": 30,
      "mutable-defaults": 18,
      "variable-scope": 48,
    },
    sampleNotes: `Python Fundamentals: Loops, Lists & Functions
- List slicing lst[start:stop:step] includes start and excludes stop. Negative indices count from the end (-1 is last).
- Lists are mutable objects: b = a creates an alias pointing to the SAME list; use a.copy() or a[:] for a shallow copy.
- for loops iterate cleanly over any iterable; while loops repeat until a condition becomes False (guard against infinite loops).
- range(start, stop, step) generates integers lazily up to stop - 1.
- List comprehensions [expr for x in iterable if cond] build transformed/filtered lists concisely.
- return exits a function and hands a value back to the caller; print() only outputs text and returns None.
- Never use a mutable default argument like def f(x=[]): because the same list persists across calls; use None instead.
- Local variables inside a function shadow outer globals (LEGB scope rule).`,
    data: {
      deck_title: "Python Fundamentals (Loops, Lists & Functions)",
      subject: "Computer Science",
      level: "University/Adult",
      elevator_pitch: [
        "Slices lst[start:stop] and range(start, stop) ALWAYS include start and EXCLUDE stop.",
        "Assigning b = a aliases the SAME mutable list in memory — use a.copy() to avoid spooky side effects.",
        "print() displays text and returns None; return actually hands data back to the caller.",
        "Never write def f(items=[]): — mutable default args persist across calls; default to None and initialize inside.",
      ],
      concepts: [
        {
          id: "list-slicing",
          title: "List Slicing & Indices",
          summary_simple:
            "Think of slice [1:4] as 'start at 1, stop RIGHT BEFORE 4' — and [-1] grabs the very last item!",
          summary_standard:
            "lst[start:stop:step] extracts a new shallow-copied sublist starting at start and ending at stop - 1.",
          summary_exam:
            "Half-open interval [start, stop) semantics avoid off-by-one length bugs (len = stop - start); lst[::-1] returns a reversed copy in O(n).",
          common_trap:
            "Assuming lst[1:3] includes index 3 — Python slices ALWAYS exclude the stop index.",
          depends_on: [],
          saboteur_sentences: [
            "Negative index -1 accesses the final element of a non-empty Python list.",
            "In Python, the slice nums[1:4] includes indices 1, 2, 3, and 4.",
            "Using nums[::-1] creates a new reversed copy of the list.",
          ],
          saboteur_fake_index: 1,
          saboteur_correction:
            "nums[1:4] excludes the stop index 4, so it only includes indices 1, 2, and 3.",
          questions: [
            {
              prompt: "Given nums = [10, 20, 30, 40, 50], what does nums[1:4] return?",
              options: ["[20, 30, 40, 50]", "[20, 30, 40]", "[10, 20, 30]", "[30, 40]"],
              correct_index: 1,
              explanation: "Start at index 1 (20), stop before index 4 → [20, 30, 40].",
            },
            {
              prompt: "What does nums[-2] evaluate to for [10, 20, 30, 40]?",
              options: ["20", "30", "40", "IndexError"],
              correct_index: 1,
              explanation: "-1 is 40, so -2 is the second-from-last element: 30.",
            },
          ],
        },
        {
          id: "list-aliasing",
          title: "List Mutability & Aliasing",
          summary_simple:
            "Writing b = a doesn't photocopy your list — it puts TWO nametags on the exact same whiteboard!",
          summary_standard:
            "Lists are mutable reference objects. Assigning b = a binds both names to the same object; mutating b mutates a. Use a.copy() instead.",
          summary_exam:
            "Assignment binds object references rather than cloning heap memory; use list.copy() or slicing for shallow copies and copy.deepcopy() for nested mutables.",
          common_trap:
            "Writing backup = data and assuming data.append(9) won't modify backup.",
          depends_on: ["list-slicing"],
          saboteur_sentences: [
            "Python lists are mutable and can be modified in-place with .append() or .sort().",
            "Writing b = a creates an independent copy of list a so changes to b never affect a.",
            "Calling a.copy() or a[:] creates a separate shallow copy of the list.",
          ],
          saboteur_fake_index: 1,
          saboteur_correction:
            "b = a creates an ALIAS pointing to the exact same list object in memory, not a copy.",
          questions: [
            {
              prompt: "a = [1, 2]; b = a; b.append(3). What is a now?",
              options: ["[1, 2]", "[1, 2, 3]", "[3]", "TypeError"],
              correct_index: 1,
              explanation: "a and b point to the exact same list object in memory.",
            },
            {
              prompt: "How do you safely create a new shallow copy of list a?",
              options: ["b = a", "b = a.copy()", "b == a", "copy(a) without import"],
              correct_index: 1,
              explanation: "a.copy() (or a[:]) allocates a new list object.",
            },
          ],
        },
        {
          id: "for-vs-while",
          title: "for vs while Loops",
          summary_simple:
            "Use a 'for' loop when you have a checklist of items; use 'while' when you keep going until a condition flips!",
          summary_standard:
            "for loops iterate directly over sequences/iterables; while loops repeat as long as a boolean condition remains True.",
          summary_exam:
            "Prefer Pythonic iteration (`for item in seq` / `enumerate`) over manual index loops; ensure every while loop guarantees termination.",
          common_trap:
            "Modifying a list's length while iterating over it, or forgetting to update a while-loop counter (infinite loop).",
          depends_on: ["list-slicing"],
          saboteur_sentences: [
            "A for loop iterates directly over elements of any iterable like a list or string.",
            "A while loop automatically increments your counter variable on every iteration.",
            "break exits the nearest enclosing loop immediately, while continue skips to the next iteration.",
          ],
          saboteur_fake_index: 1,
          saboteur_correction:
            "while loops NEVER auto-increment counters — you must update the state variable yourself to avoid an infinite loop.",
          questions: [
            {
              prompt: "Which keyword skips the rest of the current loop body and jumps to the next iteration?",
              options: ["break", "continue", "pass", "return"],
              correct_index: 1,
              explanation: "continue advances immediately to the next iteration without exiting the loop.",
            },
            {
              prompt: "Which helper gives both index AND value cleanly in a for loop?",
              options: ["range()", "enumerate()", "zip()", "len()"],
              correct_index: 1,
              explanation: "for i, val in enumerate(items) yields (index, value) pairs cleanly.",
            },
          ],
        },
        {
          id: "range-bounds",
          title: "range() Bounds & Steps",
          summary_simple:
            "range(5) counts 0, 1, 2, 3, 4 — five numbers total, stopping right BEFORE 5!",
          summary_standard:
            "range(start, stop, step) generates numbers lazily starting at start up to (but excluding) stop.",
          summary_exam:
            "range is an immutable O(1)-memory lazy sequence type supporting half-open [start, stop) progression with non-zero integer steps.",
          common_trap:
            "Writing range(1, 10) expecting 10 to be included (you need range(1, 11)).",
          depends_on: ["for-vs-while"],
          saboteur_sentences: [
            "range(5) generates the five integers 0, 1, 2, 3, and 4.",
            "list(range(1, 5)) produces [1, 2, 3, 4, 5].",
            "range(10, 0, -2) counts downward in steps of 2.",
          ],
          saboteur_fake_index: 1,
          saboteur_correction:
            "range(1, 5) excludes 5, so list(range(1, 5)) is [1, 2, 3, 4].",
          questions: [
            {
              prompt: "What does list(range(2, 10, 3)) evaluate to?",
              options: ["[2, 5, 8]", "[2, 5, 8, 10]", "[2, 4, 6, 8]", "[3, 6, 9]"],
              correct_index: 0,
              explanation: "Starts at 2, adds 3 → 5 → 8 (next is 11, which is >= 10).",
            },
            {
              prompt: "Which call loops through 1, 2, 3, 4, 5 inclusive?",
              options: ["range(1, 5)", "range(1, 6)", "range(0, 5)", "range(5)"],
              correct_index: 1,
              explanation: "Stop bound is exclusive, so use range(1, 6) to include 5.",
            },
          ],
        },
        {
          id: "list-comprehensions",
          title: "List Comprehensions",
          summary_simple:
            "A compact 1-line factory: [what_to_make for item in source if filter_passes].",
          summary_standard:
            "List comprehensions build a new list by applying an expression and optional filter to each element of an iterable.",
          summary_exam:
            "Comprehensions execute iteration at C-speed inside the interpreter, typically outperforming manual .append() loops while keeping pure transformations readable.",
          common_trap:
            "Putting an if-else ternary AFTER the for-clause (if-only filters go at the end; if-else goes BEFORE 'for').",
          depends_on: ["for-vs-while", "range-bounds"],
          saboteur_sentences: [
            "[x * 2 for x in range(4)] evaluates to [0, 2, 4, 6].",
            "A filter condition like `if x % 2 == 0` is placed at the end of a list comprehension.",
            "List comprehensions always mutate the original input list in place.",
          ],
          saboteur_fake_index: 2,
          saboteur_correction:
            "List comprehensions always construct and return a BRAND-NEW list without mutating the source iterable.",
          questions: [
            {
              prompt: "What does [x**2 for x in range(4) if x % 2 == 1] produce?",
              options: ["[1, 9]", "[0, 4]", "[1, 4, 9]", "[1, 3]"],
              correct_index: 0,
              explanation: "Odd values in 0..3 are 1 and 3; squaring them gives [1, 9].",
            },
            {
              prompt: "Where does a filtering `if` (with no `else`) go in a list comprehension?",
              options: [
                "Before the expression",
                "At the end, after the for-clause",
                "Inside range()",
                "Outside the brackets",
              ],
              correct_index: 1,
              explanation: "Syntax is [expr for x in iterable if condition].",
            },
          ],
        },
        {
          id: "return-vs-print",
          title: "return vs print()",
          summary_simple:
            "print() shouts an answer out loud to the screen; return actually hands the box back to your program!",
          summary_standard:
            "return terminates the function and sends a value back to the caller. A function that only calls print() implicitly returns None.",
          summary_exam:
            "Functions without an explicit return statement evaluate to None; side-effect I/O (print) should be decoupled from pure return values.",
          common_trap:
            "Writing res = my_func() when my_func() only used print(), then crashing with TypeError on None.",
          depends_on: [],
          saboteur_sentences: [
            "Executing a return statement immediately exits the function and passes a value to the caller.",
            "A Python function that only calls print(42) automatically returns the integer 42.",
            "If a function finishes without hitting return, it returns None.",
          ],
          saboteur_fake_index: 1,
          saboteur_correction:
            "print(42) only displays 42 to stdout — the function returns None unless you write `return 42`.",
          questions: [
            {
              prompt: "def add(a, b): print(a + b). What is `x = add(2, 3)`?",
              options: ["5", "'5'", "None", "SyntaxError"],
              correct_index: 2,
              explanation: "Without a return statement, add() implicitly returns None.",
            },
            {
              prompt: "What happens to code placed right after a `return` line in the same block?",
              options: [
                "It runs before returning",
                "It is unreachable and never executes",
                "It raises a RuntimeError",
                "It runs in the background",
              ],
              correct_index: 1,
              explanation: "return exits the function immediately.",
            },
          ],
        },
        {
          id: "mutable-defaults",
          title: "Mutable Default Args",
          summary_simple:
            "Putting items=[] in a function header gives ALL future calls the exact same shared backpack!",
          summary_standard:
            "Default parameter values are evaluated ONCE when `def` runs, not on every call. Use `items=None` and create a fresh list inside.",
          summary_exam:
            "Default arguments bind at function-definition time on the function object's `__defaults__`; mutable defaults leak state across invocations.",
          common_trap:
            "Writing `def add_item(x, bag=[]):` and wondering why items from previous calls keep reappearing.",
          depends_on: ["list-aliasing", "return-vs-print"],
          saboteur_sentences: [
            "Default argument expressions in Python are evaluated once at function definition time.",
            "Using `def f(x, bag=[]):` creates a brand-new empty list every time you call f(x).",
            "The safe idiom is `def f(x, bag=None):` followed by `if bag is None: bag = []`.",
          ],
          saboteur_fake_index: 1,
          saboteur_correction:
            "`bag=[]` reuses the SAME list object across every call that omits `bag`!",
          questions: [
            {
              prompt: "def f(x, a=[]): a.append(x); return a. What does f(1); f(2) return on the second call?",
              options: ["[2]", "[1, 2]", "[1]", "None"],
              correct_index: 1,
              explanation: "The default list persists across calls, accumulating [1, 2].",
            },
            {
              prompt: "What is the standard Pythonic fix for a mutable default list parameter?",
              options: [
                "Use a=[] with global",
                "Default to None and assign a = [] inside the function",
                "Use a=() and call .append()",
                "Pass list() as the default",
              ],
              correct_index: 1,
              explanation: "Defaulting to None guarantees a fresh list on every call.",
            },
          ],
        },
        {
          id: "variable-scope",
          title: "LEGB Variable Scope",
          summary_simple:
            "Variables born inside a function stay inside that function's room unless you explicitly return them!",
          summary_standard:
            "Python resolves names using LEGB: Local → Enclosing → Global → Built-in. Assigning a variable inside a function makes it local.",
          summary_exam:
            "Any assignment inside a function body marks that identifier local at compile time; referencing it before assignment raises UnboundLocalError.",
          common_trap:
            "Trying to do `count += 1` on a global variable inside a function without passing it in or declaring `global`.",
          depends_on: ["return-vs-print"],
          saboteur_sentences: [
            "Python resolves variable names in LEGB order: Local, Enclosing, Global, Built-in.",
            "Assigning `x = 10` inside a function automatically overwrites a global variable named `x`.",
            "Passing arguments in and returning updated values is cleaner than mutating globals.",
          ],
          saboteur_fake_index: 1,
          saboteur_correction:
            "Assigning `x = 10` inside a function creates a separate LOCAL variable shadowing global `x`.",
          questions: [
            {
              prompt: "What does LEGB stand for in Python name resolution?",
              options: [
                "Loop, Else, Global, Break",
                "Local, Enclosing, Global, Built-in",
                "List, Enum, Generator, Bytes",
                "Line, Expression, Group, Block",
              ],
              correct_index: 1,
              explanation: "Python searches Local → Enclosing → Global → Built-in namespaces.",
            },
            {
              prompt: "What error occurs if you read a global variable `x` and then assign `x = x + 1` inside a function without `global x`?",
              options: ["KeyError", "UnboundLocalError", "IndexError", "TypeError"],
              correct_index: 1,
              explanation: "Assignment marks `x` as local, so reading it before local assignment raises UnboundLocalError.",
            },
          ],
        },
      ],
    },
  },
  {
    key: "ks3-forces",
    badge: "Middle / KS3",
    tagline: "Speed formulas, balanced forces, energy transfers, and mass vs weight.",
    starterMastery: {
      "speed-distance-time": 26,
      "balanced-forces": 34,
      "friction-drag": 58,
      "energy-stores": 84,
      "mass-vs-weight": 22,
    },
    sampleNotes: `Forces, Speed & Energy (Middle School / KS3)
- Speed = Distance ÷ Time; use a distance-time graph where a flat horizontal line means stationary.
- Balanced forces cause zero change in motion (object stays still or moves at constant speed); unbalanced forces cause acceleration.
- Friction and air resistance always act in the opposite direction to movement and transfer kinetic energy to thermal energy.
- Energy cannot be created or destroyed, only transferred between stores (kinetic, gravitational, thermal, chemical).
- Mass is measured in kg and stays the same everywhere; Weight is a force measured in Newtons (Weight = Mass × Gravity).`,
    data: {
      deck_title: "Forces, Speed & Energy",
      subject: "Science / Physics",
      level: "Middle/KS3",
      elevator_pitch: [
        "Speed = Distance ÷ Time — and on a distance-time graph, a flat line means stopped.",
        "Balanced forces mean constant speed or stopped; unbalanced forces make things speed up, slow down, or turn.",
        "Energy is never created or destroyed — it only shifts between stores like kinetic and thermal.",
        "Mass (kg) stays the same everywhere, while Weight (Newtons) changes with gravity.",
      ],
      concepts: [
        {
          id: "speed-distance-time",
          title: "Speed = Distance ÷ Time",
          summary_simple: "Speed tells you how far something travels in one second or one hour: divide distance by time!",
          summary_standard: "Calculate average speed by dividing total distance travelled by time taken (m/s or km/h).",
          summary_exam: "Apply v = d / t with consistent SI units (metres and seconds); steeper distance-time gradient indicates greater speed.",
          common_trap: "Multiplying distance by time instead of dividing distance by time.",
          questions: [
            {
              prompt: "A runner covers 100 metres in 20 seconds. What is their average speed?",
              options: ["2,000 m/s", "5 m/s", "0.2 m/s", "80 m/s"],
              correct_index: 1,
              explanation: "Speed = Distance ÷ Time = 100 ÷ 20 = 5 m/s.",
            },
          ],
        },
        {
          id: "balanced-forces",
          title: "Balanced vs Unbalanced Forces",
          summary_simple: "In tug-of-war, if both sides pull equally, nothing changes; if one pulls harder, it speeds up that way!",
          summary_standard: "Balanced forces (resultant force = 0 N) keep an object stationary or at constant speed; unbalanced forces cause acceleration.",
          summary_exam: "When resultant force is zero, velocity remains constant; a non-zero resultant force produces acceleration in its direction.",
          common_trap: "Thinking a moving car at steady speed needs a bigger forward force than backward force.",
          questions: [
            {
              prompt: "What happens when the forward force on a bike equals the air resistance and friction?",
              options: [
                "It immediately stops",
                "It keeps moving at a constant speed",
                "It speeds up forever",
                "It moves backwards",
              ],
              correct_index: 1,
              explanation: "Equal opposite forces are balanced, so velocity stays constant.",
            },
          ],
        },
        {
          id: "mass-vs-weight",
          title: "Mass vs Weight",
          summary_simple: "Mass is how much 'stuff' is inside you (kg). Weight is how hard gravity pulls on you (Newtons)!",
          summary_standard: "Mass (kg) is constant everywhere, whereas Weight (N) is the gravitational pull: Weight = Mass × g.",
          summary_exam: "Distinguish scalar mass (kg) from vector gravitational force weight (W = mg, measured in N with a newtonmeter).",
          common_trap: "Saying your mass changes on the Moon — only your weight changes!",
          questions: [
            {
              prompt: "If an astronaut travels from Earth to the Moon, what changes?",
              options: [
                "Their mass gets smaller",
                "Their weight gets smaller, but mass stays the same",
                "Both mass and weight double",
                "Nothing changes",
              ],
              correct_index: 1,
              explanation: "Moon gravity is weaker so weight (N) decreases, while mass (kg) stays unchanged.",
            },
          ],
        },
        {
          id: "friction-drag",
          title: "Friction & Air Resistance",
          summary_simple: "Friction is the grip between surfaces rubbing together, and air resistance is air pushing back against moving objects.",
          summary_standard: "Both friction and drag oppose motion, slowing objects down and heating surfaces.",
          summary_exam: "Resistive forces act opposite to velocity and dissipate kinetic energy into the thermal store of surroundings.",
          common_trap: "Forgetting that streamlining reduces air resistance (drag), not gravity.",
          questions: [
            {
              prompt: "Which direction does friction always act?",
              options: [
                "The same way as movement",
                "Opposite to the direction of movement",
                "Straight upwards",
                "Towards the North Pole",
              ],
              correct_index: 1,
              explanation: "Friction always opposes motion between two surfaces.",
            },
          ],
        },
        {
          id: "energy-stores",
          title: "Energy Stores & Transfers",
          summary_simple: "Energy is like money that can't vanish — it just moves from one pocket (store) to another!",
          summary_standard: "Energy is conserved and shifts between kinetic, gravitational, elastic, chemical, and thermal stores.",
          summary_exam: "State the law of conservation of energy: total energy in a closed system remains constant across mechanical, electrical, or heating pathways.",
          common_trap: "Saying energy gets 'used up' instead of transferred to the thermal store of the surroundings.",
          questions: [
            {
              prompt: "As a ball rolls downhill, which energy transfer happens?",
              options: [
                "Gravitational potential → Kinetic",
                "Kinetic → Chemical",
                "Energy is destroyed",
                "Thermal → Nuclear",
              ],
              correct_index: 0,
              explanation: "Losing height shifts energy from the gravitational store into the kinetic store.",
            },
          ],
        },
      ],
    },
  },
  {
    key: "alevel-calculus",
    badge: "A-Level / AP / IB",
    tagline: "Differentiation rules, chain & product rules, turning points, and integration.",
    starterMastery: {
      "chain-rule": 22,
      "product-rule": 28,
      "stationary-points": 54,
      "power-rule": 88,
      "integration-basics": 35,
    },
    sampleNotes: `Calculus — Derivatives & Chain Rule (A-Level / AP / IB)
- Power Rule: d/dx (a·x^n) = a·n·x^(n-1); constants differentiate to 0.
- Chain Rule: differentiate the outer function keeping the inner unchanged, then multiply by the derivative of the inner function: dy/dx = dy/du · du/dx.
- Product Rule: d/dx (u·v) = u'v + uv'.
- Stationary points occur where dy/dx = 0; classify with the second derivative d²y/dx² (> 0 minimum, < 0 maximum).
- Integration is the reverse of differentiation: ∫ x^n dx = x^(n+1)/(n+1) + C (for n ≠ -1); never forget + C for indefinite integrals.`,
    data: {
      deck_title: "Calculus — Derivatives & Chain Rule",
      subject: "Mathematics",
      level: "A-Level/AP/IB",
      elevator_pitch: [
        "Power Rule: multiply by the old power, then subtract 1 from the power.",
        "Chain Rule: differentiate the outside, leave the inside alone, then multiply by the inside's derivative.",
        "Stationary points happen where dy/dx = 0; check d²y/dx² (> 0 is a minimum, < 0 is a maximum).",
        "Never drop the constant of integration (+ C) on indefinite integrals!",
      ],
      concepts: [
        {
          id: "chain-rule",
          title: "The Chain Rule",
          summary_simple: "Peel an onion layer by layer: differentiate the outside shell first, then multiply by the derivative of what's inside!",
          summary_standard: "For composite functions f(g(x)), multiply f'(g(x)) by g'(x): dy/dx = (dy/du)(du/dx).",
          summary_exam: "Apply dy/dx = dy/du · du/dx rigorously to nested algebraic, trigonometric, and exponential composites.",
          common_trap: "Differentiating the outer function and forgetting to multiply by the derivative of the inner expression.",
          questions: [
            {
              prompt: "What is the derivative of y = (3x + 1)⁴?",
              options: [
                "4(3x + 1)³",
                "12(3x + 1)³",
                "12(3x + 1)⁴",
                "3(3x + 1)³",
              ],
              correct_index: 1,
              explanation: "Outer gives 4(3x + 1)³, multiplied by inner derivative 3 gives 12(3x + 1)³.",
            },
          ],
        },
        {
          id: "product-rule",
          title: "The Product Rule",
          summary_simple: "When two x-parts are multiplied together, differentiate one at a time and add the two results!",
          summary_standard: "If y = u·v, then dy/dx = u(dv/dx) + v(du/dx).",
          summary_exam: "For y = u(x)v(x), evaluate dy/dx = u'v + uv' and factor common exponential or algebraic terms to locate roots.",
          common_trap: "Multiplying u' and v' directly instead of summing u'v + uv'.",
          questions: [
            {
              prompt: "Which formula correctly gives d/dx [u(x)·v(x)]?",
              options: ["u' · v'", "u'v + uv'", "u'v - uv'", "(u'v - uv') / v²"],
              correct_index: 1,
              explanation: "The Product Rule is u'v + uv'.",
            },
          ],
        },
        {
          id: "integration-basics",
          title: "Indefinite Integration (+ C)",
          summary_simple: "Integration runs differentiation backwards: add 1 to the power, divide by the new power, and always add + C!",
          summary_standard: "∫ xⁿ dx = xⁿ⁺¹ / (n + 1) + C for all n ≠ -1.",
          summary_exam: "Evaluate antiderivatives using the reverse power rule, retaining the arbitrary constant C unless definite bounds or boundary conditions are supplied.",
          common_trap: "Forgetting the constant of integration + C or applying the power rule to x⁻¹ (which integrates to ln|x|).",
          questions: [
            {
              prompt: "What is ∫ 3x² dx?",
              options: ["6x + C", "x³ + C", "3x³ + C", "x³"],
              correct_index: 1,
              explanation: "Raise power 2 → 3 and divide 3 by 3 to get x³, plus constant C.",
            },
          ],
        },
        {
          id: "stationary-points",
          title: "Stationary Points & d²y/dx²",
          summary_simple: "A curve is flat at hills and valleys (slope = 0). The second derivative tells you if it's a valley (+) or hilltop (-)!",
          summary_standard: "Solve dy/dx = 0 to locate stationary points; use d²y/dx² > 0 for a local minimum and d²y/dx² < 0 for a local maximum.",
          summary_exam: "Establish stationary coordinates via f'(x) = 0 and justify nature using f''(x) or sign change of f'(x) when f''(x) = 0.",
          common_trap: "Thinking d²y/dx² > 0 means a maximum — positive curvature curves UP like a cup (minimum)!",
          questions: [
            {
              prompt: "At a point where dy/dx = 0 and d²y/dx² = -6, the point is a:",
              options: [
                "Local minimum",
                "Local maximum",
                "Vertical asymptote",
                "x-intercept",
              ],
              correct_index: 1,
              explanation: "Negative second derivative means concave down, so it is a local maximum.",
            },
          ],
        },
        {
          id: "power-rule",
          title: "The Power Rule",
          summary_simple: "Bring the power down to the front to multiply, then drop the power by 1!",
          summary_standard: "d/dx (axⁿ) = anxⁿ⁻¹; rewrite roots and fractions as fractional or negative indices first.",
          summary_exam: "Convert surds and reciprocals to index form (e.g., 1/√x = x⁻¹/²) before applying d/dx(xⁿ) = nxⁿ⁻¹.",
          common_trap: "Forgetting to rewrite 1/x² as x⁻² before differentiating.",
          questions: [
            {
              prompt: "What is the derivative of f(x) = 5x³ + 7?",
              options: ["15x² + 7", "15x²", "5x²", "15x³"],
              correct_index: 1,
              explanation: "5 × 3 = 15, power drops 3 → 2, and the constant 7 differentiates to 0.",
            },
          ],
        },
      ],
    },
  },
];

export function getDemoDeckForLevel(levelId) {
  return (
    DEMO_DECKS.find((d) => d.data.level === levelId) ||
    DEMO_DECKS.find((d) => d.key === "gcse-biology") ||
    DEMO_DECKS[0]
  );
}

export function findMatchingDemoDeck(notesText) {
  const norm = String(notesText || "").trim().toLowerCase();
  if (!norm) return null;
  for (const demo of DEMO_DECKS) {
    if (
      norm === demo.sampleNotes.trim().toLowerCase() ||
      norm.includes(demo.data.deck_title.toLowerCase())
    ) {
      return demo;
    }
  }
  return null;
}

