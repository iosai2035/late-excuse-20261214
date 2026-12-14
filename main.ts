// The Funniest One-Line Late Excuse
// A tiny, deterministic judging program: eighteen original one-sentence
// excuses compete on five weighted criteria, and the winner is written
// to /output/entry.txt. No randomness, no dependencies, no clichés
// (no traffic, no alarm clocks, no dogs eating anything).

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

interface Candidate {
  line: string;
  device: string;
  // Scores are 0..10 on each criterion, in CRITERIA order.
  scores: [number, number, number, number, number];
  note: string;
}

const CRITERIA = [
  "funny on first read",
  "fresh / original angle",
  "sounds like a real excuse",
  "specific voice / detail",
  "brevity / punch last word",
] as const;

// Funny matters most, then freshness; brevity is the tiebreaker weight.
const WEIGHTS: readonly number[] = [5, 4, 3, 2, 1];
const MAX_SCORE = WEIGHTS.reduce((a, b) => a + b, 0) * 10; // 150

const CANDIDATES: Candidate[] = [
  {
    line: "I got held up helping a stranger parallel-park his canoe.",
    device: "specific absurd detail",
    scores: [10, 10, 6, 9, 10],
    note: "Plain setup, then one impossible noun lands last; the picture forms instantly.",
  },
  {
    line: "A magician made my bus disappear, and honestly, respect.",
    device: "understatement",
    scores: [9, 9, 5, 8, 9],
    note: "The shrug of 'respect' sells it, but it needs the bus to do the work.",
  },
  {
    line: "The coffee shop wrote my name so wrong I had to wait and see who I was.",
    device: "misdirection",
    scores: [9, 8, 8, 8, 7],
    note: "Relatable setup pivoting into identity confusion; slightly long tail.",
  },
  {
    line: "My building's elevator stopped at every floor to collect nobody, politely.",
    device: "personification",
    scores: [8, 8, 9, 8, 8],
    note: "'Collect nobody' is a clean image and 'politely' is a soft, final punch.",
  },
  {
    line: "I was on time until my neighbor made me judge a staring contest between her twins.",
    device: "escalation",
    scores: [8, 9, 7, 9, 6],
    note: "Specific and visual, but the funniest idea arrives mid-sentence.",
  },
  {
    line: "The bus driver waited for a running man who turned out to be jogging past us.",
    device: "reversal",
    scores: [8, 8, 10, 7, 7],
    note: "Most believable of the field; the reversal is gentle rather than sharp.",
  },
  {
    line: "My neighbor locked himself out in a bathrobe, so I became his ladder.",
    device: "benign violation",
    scores: [9, 8, 7, 9, 8],
    note: "Strong final word and a vivid scene; a shade less surprising than the winner.",
  },
  {
    line: "I took a shortcut through the park and got adopted by a lost tour group.",
    device: "reversal",
    scores: [8, 8, 7, 8, 7],
    note: "'Adopted' does the lifting; the tour group is a familiar comic prop.",
  },
  {
    line: "A toddler pressed every elevator button, then appointed me floor captain.",
    device: "specific detail",
    scores: [8, 7, 8, 9, 8],
    note: "'Floor captain' is charming, though elevator-button jokes are well worn.",
  },
  {
    line: "I followed my GPS into a farmers market and had to buy my way out with jam.",
    device: "exaggeration",
    scores: [8, 8, 6, 9, 7],
    note: "Jam as currency is fresh; two beats compete for the laugh.",
  },
  {
    line: "I was delayed by a goose with a grudge and excellent footwork.",
    device: "specific absurd detail",
    scores: [8, 7, 6, 9, 8],
    note: "Geese are funny, but the grudge-goose is a known internet character.",
  },
  {
    line: "My cat sat on my shoes, so legally I live there now.",
    device: "understatement",
    scores: [8, 6, 8, 7, 9],
    note: "Tight and quotable; cat-on-shoes territory is heavily settled.",
  },
  {
    line: "I spent ten minutes apologizing to a pigeon that kept not accepting.",
    device: "escalation",
    scores: [8, 9, 6, 8, 7],
    note: "Cut to the refusal itself; 'accepting' now lands as the last word.",
  },
  {
    line: "A street performer mistook me for his assistant and handed me a flaming bowling pin.",
    device: "specific absurd detail",
    scores: [8, 8, 5, 9, 7],
    note: "Great prop, weaker excuse logic — why stay and hold it?",
  },
  {
    line: "I was early, bought flowers, then had to explain to a stranger they weren't for her.",
    device: "misdirection",
    scores: [7, 8, 7, 8, 6],
    note: "Sweet social awkwardness, but the punch is a clarification, not a twist.",
  },
  {
    line: "My sourdough starter rose ahead of schedule and demanded a name before I left.",
    device: "personification",
    scores: [7, 8, 6, 9, 6],
    note: "Bakers will grin; everyone else needs a beat to catch up.",
  },
  {
    line: "I got stuck in a revolving door with a man carrying a wedding cake and strong opinions.",
    device: "rule of two",
    scores: [8, 8, 6, 9, 6],
    note: "'Strong opinions' is a good tail, but the cake steals focus from the excuse.",
  },
  {
    line: "I held the door for a man carrying a grandfather clock, and we disagreed whose time it was.",
    device: "misdirection",
    scores: [8, 9, 6, 9, 7],
    note: "Replaced a phone-update line (a forming cliché) with a fresher time joke.",
  },
];

function weightedTotal(c: Candidate): number {
  return c.scores.reduce((sum, s, i) => sum + s * WEIGHTS[i], 0);
}

function isSingleSentence(line: string): boolean {
  // Exactly one sentence terminator, at the very end. Abbreviations and
  // ellipses would break the gate, so they are banned outright.
  const terminators = line.match(/[.!?]/g) ?? [];
  return terminators.length === 1 && /[.!?]$/.test(line);
}

function validate(candidates: Candidate[]): void {
  const seen = new Set<string>();
  for (const c of candidates) {
    const chars = [...c.line].length;
    if (chars < 1 || chars > 160) {
      throw new Error(`Candidate is ${chars} chars (must be 1-160): ${c.line}`);
    }
    if (c.line !== c.line.trim() || /[\r\n]/.test(c.line)) {
      throw new Error(`Candidate has stray whitespace or a newline: ${c.line}`);
    }
    if (seen.has(c.line)) {
      throw new Error(`Duplicate candidate: ${c.line}`);
    }
    seen.add(c.line);
    if (!isSingleSentence(c.line)) {
      throw new Error(`Candidate is not a single sentence: ${c.line}`);
    }
    if (c.scores.length !== WEIGHTS.length) {
      throw new Error(`Candidate needs ${WEIGHTS.length} scores: ${c.line}`);
    }
    for (const s of c.scores) {
      if (!Number.isInteger(s) || s < 0 || s > 10) {
        throw new Error(`Score out of range (0-10): ${s} in ${c.line}`);
      }
    }
  }
}

function main(): void {
  validate(CANDIDATES);

  // Deterministic ranking: highest weighted total wins; ties go to the
  // earlier candidate, so the output never changes between runs.
  const ranked = CANDIDATES.map((c, index) => ({
    ...c,
    index,
    total: weightedTotal(c),
  })).sort((a, b) => b.total - a.total || a.index - b.index);

  const winner = ranked[0];

  console.log("The Funniest One-Line Late Excuse — ranking");
  console.log(
    `Criteria (weights): ${CRITERIA.map((name, i) => `${name} x${WEIGHTS[i]}`).join(", ")}`,
  );
  console.log(`Maximum score: ${MAX_SCORE}\n`);
  ranked.forEach((c, rank) => {
    const chars = [...c.line].length;
    console.log(
      `${String(rank + 1).padStart(2)}. [${c.total}/${MAX_SCORE}] (${chars} chars, ${c.device}) ${c.line}`,
    );
    console.log(`    scores ${c.scores.join("/")}; ${c.note}`);
  });

  const outputPath = "/output/entry.txt";
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, `${winner.line}\n`, "utf8");
  console.log(
    `\nWinner (${winner.total}/${MAX_SCORE}, ${[...winner.line].length} chars) written to ${outputPath}:`,
  );
  console.log(winner.line);
}

main();
