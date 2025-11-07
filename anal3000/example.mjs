import { generateGameRound } from "../src/Game/RoundGenerator.mjs";
import { writeFileSync } from 'fs';

const layout = [
  [4, 2, 2, 2, 2, 2, 4],
  [4, 2, 2, 2, 2, 2, 4],
  [4, 1, 1, 1, 1, 1, 1, 1, 1, 2, 4],
  [4, 1, 1, 1, 1, 1, 1, 1, 1, 2, 4],
  ["controlColumnNew"],
  [4, 1, 1, 1, 1, 1, 1, 1, 1, 2, 4],
  [4, 1, 1, 1, 1, 1, 1, 1, 1, 2, 4],
  [4, 2, 2, 2, 2, 2, 4],
  [4, 2, 2, 2, 2, 2, 4],
  [4, 2, 2, 2, 2, 2, 4],
];

const itemsInput = [
  { type: "crowbar", slotId: "bottom-left" },
  { type: "screwdriver", slotId: "top-right" },
  { type: "tapeCutter", slotId: "center" },
  { type: "magnetKey", slotId: "control" },
];

const result = generateGameRound({
  seed: "Bartosz-Seed-002",
  layout,
  fillPercent: 65,
  bombPercent: 12,
  itemsInput,
  minWinningDistance: 4,
});

// Save to a file
writeFileSync("gameRoundResult.json", JSON.stringify(result, null, 2), "utf-8");

// Optionally still log to console
console.log("Result saved to gameRoundResult.json");
