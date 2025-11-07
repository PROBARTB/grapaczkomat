// puzzles.mjs — placeholder puzzle generation per spec

import { makeIdFactory } from "./prng.mjs";

const EASY_PROMPTS = [
  "🟢EASY testprompt1",
  "🟢EASY testprompt2",
];
const HARD_PROMPTS = [
  "🔴HARD testprompt1",
  "🔴HARD testprompt2",
];

export function makePuzzleIdFactory() {
  return makeIdFactory("P");
}

export function generateEasyCode(prng) {
  const len = prng.int(4, 8);
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let s = "";
  for (let i=0;i<len;i++) s += chars[prng.int(0,chars.length-1)];
  return s;
}

export function generateHardCode(prng) {
  let s = "";
  for (let i=0;i<6;i++) s += String(prng.int(0,9));
  return s;
}


// Placeholders: prompt must include the chosen label AND the solution text
export function makeEasyPuzzle(prng, idGen, solution) {
  const base = EASY_PROMPTS[prng.int(0, EASY_PROMPTS.length - 1)];
  const prompt = `${base} + ${solution}`;
  return {
    id: idGen(),
    difficulty: "easy",
    prompt,
    hint: "easy test hint",
    solution,
  };
}

export function makeHardPuzzle(prng, idGen, solution) {
  const base = HARD_PROMPTS[prng.int(0, HARD_PROMPTS.length - 1)];
  const prompt = `${base} + ${solution}`;
  return {
    id: idGen(),
    difficulty: "hard",
    prompt,
    hint: "hard test hint",
    solution,
  };
}

