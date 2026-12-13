// Taste of Home: One Line, One Trick
// make.fun bounty entry: a deterministic program that writes one home
// recipe line (1-200 characters) to /output/entry.txt — a named dish
// plus the single trick that makes it taste like home.
//
// Method: a bank of eight original candidate lines, each scored against
// the judge criteria in their published order:
//   1. names a dish and one trick (gate: both must be present)
//   2. mouth-watering on the page (sensory words: butter, crust, sizzle)
//   3. lands a smile (wry family detail, not a bolted-on joke)
//   4. the trick is one concrete, doable move (a spoon, a rest, a pan)
//   5. sounds like a person at their own table (natural utterance)
// The highest-scoring line wins. No randomness, no network, stdlib only.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Candidate = {
  line: string;
  dish: string; // criterion 1a: the named dish, as it appears in the line
  trick: string; // criterion 1b: the one trick, as it appears in the line
  smile: number; // criterion 3: authored rating, 0-10, family-detail humour
};

// Original candidate lines, written for this entry. Each names a dish
// and exactly one trick; vague "cook with love" advice is deliberately
// absent, as the judge brief penalises it.
const CANDIDATES: Candidate[] = [
  {
    line: "Mum's beef rendang — dark, sticky, glistening, falling apart — tastes like home only after a night in the fridge, reheated till it steams; she bans tasting till tomorrow: 'Let it gossip overnight.'",
    dish: "beef rendang",
    trick: "a night in the fridge",
    smile: 9,
  },
  {
    line: "Dad's pancakes taste like home because he rests the lumpy batter ten minutes, then fries them in foaming butter till the edges go lacy — the first one's always ugly, and always his.",
    dish: "pancakes",
    trick: "rests the lumpy batter ten minutes",
    smile: 8,
  },
  {
    line: "Mum's mac and cheese tastes like home because a teaspoon of mustard wakes the sharp cheddar under buttery toasted crumbs — Dad pretends to hate the crust, then eats all four corners.",
    dish: "mac and cheese",
    trick: "a teaspoon of mustard",
    smile: 8,
  },
  {
    line: "Gran's banana bread tastes like home because she uses bananas black enough to embarrass us and a cinnamon-sugar crust that crackles — 'dead bananas, living bread,' she says.",
    dish: "banana bread",
    trick: "bananas black enough to embarrass us",
    smile: 9,
  },
  {
    line: "Gran's mashed potatoes taste like home because she rices them hot, folds in warm milk and too much butter, and leaves three lumps on purpose so we know a person made them.",
    dish: "mashed potatoes",
    trick: "leaves three lumps on purpose",
    smile: 8,
  },
  {
    line: "Nonna's meatballs taste like home because she soaks the breadcrumbs in milk and simmers — never boils — them in tomato sauce for an hour, till they sigh apart on the fork.",
    dish: "meatballs",
    trick: "soaks the breadcrumbs in milk",
    smile: 6,
  },
  {
    line: "Dad's kecap fried rice tastes like home when day-old rice hits a smoking wok and the sweet soy caramelises into crispy, smoky edges — he measures by ear, stopping at the third sizzle.",
    dish: "kecap fried rice",
    trick: "day-old rice hits a smoking wok",
    smile: 7,
  },
  {
    line: "Mum's chicken soup tastes like home because she keeps it barely bubbling for two hours, then adds lemon and dill at the very end — Dad calls it medicine and takes a second bowl.",
    dish: "chicken soup",
    trick: "lemon and dill at the very end",
    smile: 7,
  },
];

// Criterion 2: words that make a reader taste, smell or hear the dish.
const SENSORY = [
  "butter", "buttery", "crust", "steam", "sizzle", "glisten", "sticky",
  "caramelis", "crackle", "lacy", "foaming", "smoky", "crispy", "dark",
  "rich", "falling apart", "warm", "toasted", "sharp", "bubbling",
  "smoking", "hot", "sweet", "coconut",
];

// Criterion 4: markers of one concrete, doable move — quantities,
// times, temperatures and named kitchen actions.
const SPECIFIC = [
  "teaspoon", "spoon", "minute", "hour", "night", "overnight", "fridge",
  "wok", "pan", "oven", "simmer", "rest", "soak", "rice", "fold",
  "three", "ten", "two", "four", "day-old", "black", "end",
];

// Words the brief calls vague; their presence is penalised.
const VAGUE = ["love", "soul", "magic", "secret ingredient", "special touch"];

function countHits(text: string, words: string[]): number {
  const lower = text.toLowerCase();
  return words.reduce(
    (sum, w) => sum + (lower.includes(w) ? 1 : 0),
    0,
  );
}

function score(c: Candidate): number {
  const line = c.line;
  // Criterion 1 (gate): dish and trick both named, inside the cap.
  if (!line.includes(c.dish) || !line.includes(c.trick)) return -Infinity;
  if (line.length < 1 || line.length > 200) return -Infinity;

  // Criterion 2 (most important after the gate): mouth-watering read.
  const mouthWatering = countHits(line, SENSORY) * 10;
  // Criterion 3: the smile.
  const humour = c.smile * 6;
  // Criterion 4: one specific, doable trick. Specific markers help,
  // but stacking several technique clauses dilutes the single trick
  // the brief asks for, so each extra "and <verb>" clause costs a
  // little.
  const stacked = (line.match(/, and | and (then|folds|leaves|eats|takes)/g) ?? []).length;
  const specificity = countHits(line, SPECIFIC) * 5 - stacked * 4;
  // Criterion 5: a person at their own table — family member named,
  // real quoted speech (not the apostrophe in "Mum's"), one utterance
  // rather than a list.
  const family = /^(Mum|Dad|Gran|Nonna)'s/.test(line) ? 6 : 0;
  const quoted = /'[^']{8,}'/.test(line) ? 4 : 0;
  const voice = family + quoted;
  // Penalties: vague advice, and length for its own sake.
  const vague = countHits(line, VAGUE) * 15;
  const length = Math.max(0, line.length - 170) * 0.1;

  return mouthWatering + humour + specificity + voice - vague - length;
}

const ranked = CANDIDATES
  .map((c) => ({ c, s: score(c) }))
  .sort((a, b) => b.s - a.s);

for (const { c, s } of ranked) {
  console.log(`${s.toFixed(1).padStart(6)}  (${c.line.length} chars)  ${c.line}`);
}

const winner = ranked[0].c.line;
if (winner.length < 1 || winner.length > 200 || winner.trim() === "") {
  throw new Error(`winning line fails the gate: ${winner.length} chars`);
}

const outDir = process.env.OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.txt"), winner + "\n", "utf8");
console.log(`\nwrote ${winner.length} chars to ${join(outDir, "entry.txt")}`);
