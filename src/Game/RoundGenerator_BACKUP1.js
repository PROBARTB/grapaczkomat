/**
 * Paczkomat game round generator (seeded, deterministic).
 * 
 * Inputs:
 * - seed: string | number (seed for deterministic PRNG)
 * - layout: array of rows, each row array of sizes (1,2,4 or 's','m','l') or special string rows like "controlColumnNew"
 * - fillPercent: number (0..100) percentage of lockers that are "full" (have packages)
 * - bombPercent: number (0..100) percentage of lockers that are bombs among all lockers
 * - itemsInput: array of { type: string, slotId: string } requested items that should appear in packages
 * - minWinningDistance: number (minimum connections away from start node for winning package)
 *
 * Output:
 * {
 *   lockers: [...],
 *   puzzles: [...],
 *   packages: [...],
 *   items: [...],
 *   winningPackageId: string,
 *   packageInfos: { [packageId]: { ... } }
 * }
 *
 * All randomness uses a seeded PRNG for deterministic results per identical seed & inputs.
 * 
 * Notes:
 * - Comments are in English as requested.
 * - Graph is a closed loop with extra edges respecting out-degree and in-degree constraints.
 * - Easy puzzle solution assigns 'number' of the target locker (if target already has a number from another incoming edge, we skip generating the easy puzzle for that edge).
 * - Hard puzzle solution assigns an entry in 'openCodes' of the target locker.
 * - Every locker gets one package object; "full" type indicates it contains a usable package (non-empty), "bomb" indicates a bomb package (special type).
 * - Items are distributed to packages respecting per-item min/max distance constraints from graph start.
 * - Winning package is chosen at distance >= minWinningDistance from start along loop distance.
 */

/* ------------------------------------------------------------
 * Utilities: Seeded PRNG, helpers, and ID factory
 * ------------------------------------------------------------ */

// Simple xorshift32-like PRNG (deterministic with integer seed)
// Not cryptographically secure; sufficient for game content generation.
function makePRNG(seedInput) {
  // Convert seedInput to a 32-bit integer deterministically
  let seedStr = String(seedInput);
  let h = 2166136261 >>> 0; // FNV basis
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  const next = () => {
    // xorshift32
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    // normalize to [0,1)
    return (state >>> 0) / 4294967296;
  };
  const int = (min, maxInclusive) => {
    const r = next();
    const span = (maxInclusive - min + 1);
    return min + Math.floor(r * span);
  };
  const pick = (arr) => arr[int(0, arr.length - 1)];
  const shuffle = (arr) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = int(0, i);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };
  const chance = (percent) => next() < percent / 100;
  const floatFixed = (min, max, decimals = 1) => {
    const r = min + (max - min) * next();
    return Number(r.toFixed(decimals));
  };
  const stringId = (prefix = "") => {
    // produce short deterministic ID strings (not globally unique)
    return prefix + Math.abs(int(0, 0x7fffffff)).toString(36) + Math.abs(int(0, 0x7fffffff)).toString(36);
  };
  return { next, int, pick, shuffle, chance, floatFixed, stringId };
}

/* ------------------------------------------------------------
 * Data source constants (expandable)
 * ------------------------------------------------------------ */

// Size normalization map
const SIZE_MAP = {
  1: "S",
  2: "M",
  4: "L",
  s: "S",
  m: "M",
  l: "L",
  S: "S",
  M: "M",
  L: "L",
};

// Locker types (extensible)
const LOCKER_TYPES = {
  EMPTY: "empty",
  FULL: "full",
  BOMB: "bomb",
};

// Shapes
const SHAPES = ["box", "wrapped", "envelope"];

// Materials
const MATERIALS = ["cardboard-grey", "cardboard-white", "paper-grey", "paper-white", "stretchfilm", "bubblewrap"];

// Tape colors
const TAPE_COLORS = ["transparent", "white", "brown"];

// Regions/destinations (keep consistent patterns)
const COURIER_REGIONS = ["G09", "C12", "G18", "T23", "G27", "F04", "B53"];
const DEST_POINTS = ["PL/WA1", "PL/GD3", "PL/KR4", "PL/PZ2", "PL/LD5"];

// Senders/recipients pools
const SENDERS = [
  "Firma Żydzik-Gas", "Pol-Miedź Trans", "Kantor Logistics", "Centralny Port Komunikacyjny", "Jaruzel IT"
];
const RECIPIENT_CODES = ["GDY68M", "HGH923", "WAW333", "KRK118", "POZ571", "LOD449"];

// Address components
const STREET_POOL = ["Cwertycka", "Łączna", "Piskorska", "Leśna", "Zakole", "Klonowa", "Wiśniowa"];
const CITY_POOL = ["Gdynia", "Warszawa", "Kraków", "Poznań", "Łódź", "Lublin"];

// Remarks (nullable or simple tags)
const REMARKS_POOL = [null, "lorem ipsum", "mam 13 lat i jestem od ciebie mądrzejszy", null, "powiedz mi po co to robisz co ci do da pisanie takich rzeczy", null];

// Item types with distance constraints (min/max distance from start node along loop)
const ITEM_TYPE_RULES = {
  crowbar: { minDistance: 2, maxDistance: 6, props: {} },
  barcodeReader: { minDistance: 1, maxDistance: 5, props: {} },
  squareCodeReader: { minDistance: 3, maxDistance: 7, props: {} },
  WeightScale: { minDistance: 4, maxDistance: 10, props: { } },
  packageInfo: { minDistance: 0, maxDistance: 1000, props: {} },
  fillerItem: { minDistance: 0, maxDistance: 1000, props: {} },
};

// Filler item variants 0..4
const FILLER_VARIANTS = [
  { name: "0" },
  { name: "1" },
  { name: "2" },
  { name: "3" },
  { name: "4" },
];

// Package info strings templates (human-readable messages)
// Keep generic and non-identifying via partial fragments strategy
const PACKAGE_INFO_STRINGS = {
  size: {
    S: "twoja paczka jest gabarytu A",
    M: "twoja paczka jest gabarytu B",
    L: "twoja paczka jest gabarytu C",
  },
  shape: {
    box: "twoja paczka jest pudełkiem",
    wrapped: "twoja paczka jest kopertą",
    envelope: "twoja paczka jest opakowana",
  },
  weight: {
    S: "twoja paczka waży od 3 do 7 kg",
    M: "twoja paczka waży od 7 do 15 kg",
    L: "twoja paczka waży od 10 do 25 kg",
  },
  material: {
    "cardboard-grey": "Materiał paczki: szary karton",
    "cardboard-white": "Materiał paczki: biały karton",
    "paper-grey": "Materiał paczki: szary papier",
    "paper-white": "Materiał paczki: biały papier",
    "stretchfilm": "Materiał paczki: folia stretch",
    "bubblewrap": "Materiał paczki: folia bąbelkowa"
  },
  tapeColor: {
    transparent: "przezroczysta taśma",
    white: "biała taśma",
    brown: "brązowa taśma",
  },
  fragile: {
    true: "ostrożnie, delikatna zawartość",
    false: "bez oznaczeń delikatności",
  },
  thisSideUp: {
    true: "transportuj pionowo",
    false: "brak oznaczenia orientacji",
  },
  keepDry: {
    true: "chronić przed wilgocią",
    false: "brak wskazania ochrony przed wilgocią",
  },
  courierRegion: "obszar doręczeń: ",
  destinationCountry: "kraj doręczeń: Polska",
  destinationPoint: "punkt doręczeń: ",
  senderName: "nadawca: ",
  senderSurname: "nadawca (firma/człon): ",
  recipient: "odbiorca kod: ",
  recipientAddressLine1: "ulica: ",
  recipientAddressLine2: "miasto i kod: ",
  phoneNumberPart: "fragment telefonu: ",
  numberPart: "fragment numeru: ",
  suffixPart: "fragment sufiksu: ",
  barcodePart: "fragment kodu kreskowego: ",
  squareCodePart: "fragment kodu data matrix: ",
  remarks: "uwagi: ",
  locationVertical: "lokalizacja pionowa: ",
  locationHorizontal: "lokalizacja pozioma: ",
};

/* ------------------------------------------------------------
 * Layout parsing and locker placement
 * ------------------------------------------------------------ */

function parseLayoutToLockers(layout) {
  // Interpret layout as COLUMNS. Each entry in the top-level array is a column.
  // - If the entry is a string like "controlColumnNew", it represents a column with NO lockers.
  // - If the entry is an array of size tokens (1,2,4 or 's','m','l'), each token corresponds to a row in that column.
  // Coords follow the provided mapping: { row, col } where col = column index, row = index within the column (top-to-bottom).
  const lockers = [];
  let idCounter = 1;

  for (let col = 0; col < layout.length; col++) {
    const colEntry = layout[col];

    if (typeof colEntry === "string") {
      // A control column exists but contains NO lockers.
      continue;
    }
    if (!Array.isArray(colEntry)) continue;

    for (let row = 0; row < colEntry.length; row++) {
      const token = colEntry[row];
      const size = SIZE_MAP[token];
      if (!size) continue;

      lockers.push({
        id: String(idCounter++),
        number: null,            // assigned via easy puzzle solution (only for FULL lockers in graph)
        openCodes: [],           // hard puzzle solutions pushed here (only for FULL graph)
        type: LOCKER_TYPES.EMPTY, // will be updated based on fill/bomb percentages
        coords: { col, row },    // IMPORTANT: col from outer loop, row from inner loop
        size,
        packageID: null,         // will be set only for FULL lockers
        puzzleIDs: [],           // will be set only for FULL lockers
        // Graph bookkeeping
        edgeOut: [],             // outgoing edges (only on FULL graph)
        edgeInCount: 0,          // incoming edges (only on FULL graph)
        loopIndex: -1,           // loop index (only on FULL graph)
      });
    }
  }

  return lockers;
}


/* ------------------------------------------------------------
 * Assign locker types based on percentages (extensible)
 * ------------------------------------------------------------ */

function assignLockerTypes(prng, lockers, fillPercent, bombPercent) {
  // Determine counts
  const total = lockers.length;
  const bombCount = Math.min(total, Math.floor((bombPercent / 100) * total));
  const fullCount = Math.min(total - bombCount, Math.floor((fillPercent / 100) * total));

  // Create index arrays
  const indices = [...lockers.keys()];
  prng.shuffle(indices);

  // Assign bombs first
  for (let i = 0; i < bombCount && i < indices.length; i++) {
    lockers[indices[i]].type = LOCKER_TYPES.BOMB;
  }

  // Assign full next on remaining
  let assignedFull = 0;
  for (let i = bombCount; i < indices.length && assignedFull < fullCount; i++) {
    const idx = indices[i];
    if (lockers[idx].type === LOCKER_TYPES.EMPTY) {
      lockers[idx].type = LOCKER_TYPES.FULL;
      assignedFull++;
    }
  }

  // The rest remain EMPTY
  return lockers;
}

/* ------------------------------------------------------------
 * Graph generation: closed loop + extra edges by size constraints
 * ------------------------------------------------------------ */

function buildGraph(prng, lockers) {
  // Work only on FULL lockers for the graph
  const fullLockers = lockers.filter(l => l.type === LOCKER_TYPES.FULL);

  if (fullLockers.length === 0) {
    // No graph possible; return empty graph info
    return { lockers: fullLockers, startNodeId: null, loopOrder: [] };
  }

  // Deterministic base order by coords, then seed shuffle for variability
  const ordered = [...fullLockers].sort((a, b) => {
    if (a.coords.col !== b.coords.col) return a.coords.col - b.coords.col;
    return a.coords.row - b.coords.row;
  });
  prng.shuffle(ordered);

  // Create a cycle (closed loop)
  for (let i = 0; i < ordered.length; i++) {
    const from = ordered[i];
    const to = ordered[(i + 1) % ordered.length];
    from.edgeOut.push(to.id);
    to.edgeInCount += 1;
    from.loopIndex = i;
  }

  // Additional edges for M/L respecting constraints
  const idToLocker = Object.fromEntries(ordered.map(l => [l.id, l]));
  const maxIncoming = 2;

  for (const l of ordered) {
    const size = l.size;
    const currentOut = l.edgeOut.length;
    const canAddExtra = (size === "M" || size === "L") && currentOut < 2;
    if (!canAddExtra) continue;

    const candidates = [];
    const N = ordered.length;
    const radius = prng.int(2, Math.min(6, Math.floor(N / 3)));
    for (let offset = 2; offset <= radius; offset++) {
      const forward = ordered[(l.loopIndex + offset) % N];
      const backward = ordered[(l.loopIndex - offset + N) % N];
      candidates.push(forward, backward);
    }
    for (let k = 0; k < 3; k++) candidates.push(prng.pick(ordered));

    const filtered = prng.shuffle(candidates.filter(c => {
      if (c.id === l.id) return false;
      if (l.edgeOut.includes(c.id)) return false;
      if (idToLocker[c.id].edgeInCount >= maxIncoming) return false;
      return true;
    }));

    if (filtered.length > 0) {
      const target = filtered[0];
      l.edgeOut.push(target.id);
      idToLocker[target.id].edgeInCount += 1;
    }
  }

  const startNodeId = ordered[0].id;
  return { lockers: ordered, startNodeId, loopOrder: ordered.map(l => l.id) };
}


/* ------------------------------------------------------------
 * Puzzle generation (seeded)
 * ------------------------------------------------------------ */

function makePuzzleIdFactory(prng) {
  let counter = 1;
  return () => String(counter++); // simple incremental string IDs
}

// Seed-based alphanumeric generator (4..8 chars) for easy puzzles
function generateEasyCode(prng) {
  const len = prng.int(4, 8);
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let s = "";
  for (let i = 0; i < len; i++) {
    s += alphabet[prng.int(0, alphabet.length - 1)];
  }
  return s;
}

// Seed-based 6-digit hard code (as string)
function generateHardCode(prng) {
  let num = "";
  for (let i = 0; i < 6; i++) {
    num += String(prng.int(0, 9));
  }
  return num;
}

// Two test puzzle prompts/hints (expandable later), both deterministic across seeds via ID/selection
const EASY_PROMPTS = [
  { prompt: "TEST PUZZLE EASY 1", hint: "easy puzzle 1 hint" },
  { prompt: "TEST PUZZLE EASY 2", hint: "easy puzzle 2 hint" },
];
const HARD_PROMPTS = [
  { prompt: "TEST PUZZLE HARD 1", hint: "hard puzzle 1 hint" },
  { prompt: "TEST PUZZLE HARD 2", hint: "hard puzzle 2 hint" },
];

function generatePuzzlesForGraph(prng, graphLockers, startNodeId) {
  // graphLockers are ONLY FULL lockers
  const puzzles = [];
  const idFactory = makePuzzleIdFactory(prng);
  const idToLocker = Object.fromEntries(graphLockers.map(l => [l.id, l]));

  for (const from of graphLockers) {
    for (const targetId of from.edgeOut) {
      const target = idToLocker[targetId];
      if (!target) continue; // safety

      // Easy puzzle: only if target doesn't already have locker.number
      if (!target.number) {
        const easyMeta = prng.pick(EASY_PROMPTS);
        const easySolution = generateEasyCode(prng);
        const easyPuzzle = {
          id: idFactory(),
          difficulty: "easy",
          prompt: easyMeta.prompt,
          hint: easyMeta.hint,
          solution: easySolution,
        };
        puzzles.push(easyPuzzle);
        from.puzzleIDs.push(easyPuzzle.id);
        target.number = easySolution;
      }

      // Hard puzzle: always generate
      const hardMeta = prng.pick(HARD_PROMPTS);
      const hardSolution = generateHardCode(prng);
      const hardPuzzle = {
        id: idFactory(),
        difficulty: "hard",
        prompt: hardMeta.prompt,
        hint: hardMeta.hint,
        solution: hardSolution,
      };
      puzzles.push(hardPuzzle);
      from.puzzleIDs.push(hardPuzzle.id);
      target.openCodes.push(hardSolution);
    }
  }

  return puzzles;
}


/* ------------------------------------------------------------
 * Package generation (seeded, unique but similar-looking numbers)
 * ------------------------------------------------------------ */

// Helper: build number strings with shared structure but unique per package
function makeNumberSeries(prng, count, totalDigits, sharedPrefixDigits = 4, sharedSuffixDigits = 3) {
  // shared prefix and suffix are deterministic for the entire series; middles vary
  const digits = "0123456789";
  const makeDigits = (n) => {
    let s = "";
    for (let i = 0; i < n; i++) s += digits[prng.int(0, 9)];
    return s;
  };
  const prefix = makeDigits(sharedPrefixDigits);
  const suffix = makeDigits(sharedSuffixDigits);

  const middleLen = totalDigits - sharedPrefixDigits - sharedSuffixDigits;
  if (middleLen <= 0) throw new Error("totalDigits too small for prefix/suffix");

  const series = new Set();
  const results = [];

  for (let i = 0; i < count; i++) {
    // generate middle with slight overlaps (ensure uniqueness)
    let middle = "";
    for (let j = 0; j < middleLen; j++) {
      // bias middle digits to include some repeated motifs
      const motif = (j % 3 === 0) ? digits[prng.int(0, 9)] : digits[prng.int(0, 9)];
      middle += motif;
    }
    let code = prefix + middle + suffix;
    // Ensure uniqueness by tweaking last middle digits if collision occurs
    let safety = 0;
    while (series.has(code) && safety < 100) {
      // flip a couple of positions
      const pos = prng.int(sharedPrefixDigits, sharedPrefixDigits + middleLen - 1);
      const pos2 = prng.int(sharedPrefixDigits, sharedPrefixDigits + middleLen - 1);
      const arr = code.split("");
      arr[pos] = digits[prng.int(0, 9)];
      arr[pos2] = digits[prng.int(0, 9)];
      code = arr.join("");
      safety++;
    }
    series.add(code);
    results.push({ code, prefix, suffix });
  }
  return results;
}

// 10% probability to reduce package size by one step vs locker size (e.g., L -> M, M -> S)
function maybeReduceSize(prng, lockerSize) {
  if (!prng.chance(10)) return lockerSize;
  if (lockerSize === "L") return "M";
  if (lockerSize === "M") return "S";
  return "S"; // S cannot reduce further
}

function generatePackages(prng, lockers) {
  // Only FULL lockers receive packages
  const fullLockers = lockers.filter(l => l.type === LOCKER_TYPES.FULL);
  const packages = [];
  const count = fullLockers.length;

  const numberSeries = makeNumberSeries(prng, count, 20, 5, 4);
  const barcodeSeries = makeNumberSeries(prng, count, 10, 3, 2);
  const squareSeries = makeNumberSeries(prng, count, 10, 3, 2);
  const suffixSeries = makeNumberSeries(prng, count, 4, 1, 1);
  const phoneSeries = makeNumberSeries(prng, count, 9, 3, 2);

  for (let i = 0; i < fullLockers.length; i++) {
    const l = fullLockers[i];
    const pkgId = String(i + 1);

    const pkgSize = maybeReduceSize(prng, l.size);
    const shape = prng.pick(SHAPES);
    const material = prng.pick(MATERIALS);
    const tapeColor = prng.pick(TAPE_COLORS);
    const fragile = prng.chance(30) ? "true" : "false";
    const thisSideUp = prng.chance(55) ? "true" : "false";
    const keepDry = prng.chance(40) ? "true" : "false";
    const courierRegion = prng.pick(COURIER_REGIONS);
    const destination = prng.pick(DEST_POINTS);
    const COD = prng.chance(25) ? (prng.floatFixed(50, 1200, 2).toFixed(2)) : "0.00";
    const PWW = prng.chance(10) ? "true" : "false";
    const sender = prng.pick(SENDERS);
    const recipient = prng.pick(RECIPIENT_CODES);
    const street = prng.pick(STREET_POOL) + " " + prng.int(1, 120);
    const city = prng.pick(CITY_POOL);
    const postal = String(prng.int(10, 99)).padStart(2, "0") + "-" + String(prng.int(100, 999)).padStart(3, "0");
    const phone = phoneSeries[i].code;

    const number = numberSeries[i].code;
    const suffix = suffixSeries[i].code;
    const barcode = barcodeSeries[i].code;
    const squareCode = squareSeries[i].code;

    const remarks = prng.pick(REMARKS_POOL);
    const refNumber = String(prng.int(10000, 99999));

    const weight = l.size === "S" ? prng.floatFixed(1.5, 7.5, 1) :
                   l.size === "M" ? prng.floatFixed(7.0, 15.0, 1) :
                                    prng.floatFixed(10.0, 30.0, 1);

    const pkg = {
      id: pkgId,
      size: pkgSize,
      shape,
      weight: String(weight),
      material,
      tapeColor,
      fragile,
      thisSideUp,
      keepDry,
      courierRegion,
      destination,
      COD,
      PWW,
      sender,
      recipient,
      recipientAddressLine1: street,
      recipientAddressLine2: `${postal} ${city}`,
      phoneNumber: phone,
      number,
      suffix,
      barcode,
      squareCode,
      remarks,
      refNumber,
      lootIds: [],
    };

    packages.push(pkg);
    l.packageID = pkgId;
  }

  return packages;
}

/* ------------------------------------------------------------
 * Winning package selection
 * ------------------------------------------------------------ */

function computeLoopDistances(loopOrder, startNodeId) {
  const indexMap = new Map();
  for (let i = 0; i < loopOrder.length; i++) indexMap.set(loopOrder[i], i);
  const startIdx = indexMap.get(startNodeId);
  const distFromStart = new Map();
  for (let i = 0; i < loopOrder.length; i++) {
    const id = loopOrder[i];
    const d = (i - startIdx + loopOrder.length) % loopOrder.length;
    distFromStart.set(id, d);
  }
  return { distFromStart };
}

function pickWinningPackage(prng, lockers, loopOrder, startNodeId, minWinningDistance) {
  if (!startNodeId || loopOrder.length === 0) {
    // No graph available; no valid winning package among FULL lockers
    const full = lockers.filter(l => l.type === LOCKER_TYPES.FULL);
    const chosen = full.length ? prng.pick(full) : null;
    return chosen ? chosen.packageID : null;
  }

  const { distFromStart } = computeLoopDistances(loopOrder, startNodeId);
  const candidates = lockers
    .filter(l => l.type === LOCKER_TYPES.FULL && distFromStart.get(l.id) >= minWinningDistance);

  const chosen = candidates.length ? prng.pick(candidates) : prng.pick(lockers.filter(l => l.type === LOCKER_TYPES.FULL));
  return chosen ? chosen.packageID : null;
}


/* ------------------------------------------------------------
 * Package info generation (seeded partial fragments)
 * ------------------------------------------------------------ */

function buildPackageInfos(prng, lockers, packages, winningPackageId, loopOrder, startNodeId) {
  const idToLocker = Object.fromEntries(lockers.map(l => [l.id, l]));
  const pkgMap = Object.fromEntries(packages.map(p => [p.id, p]));
  const winPkg = pkgMap[winningPackageId];

  // Determine location hints based on locker coords in grid
  // Vertical bands: top/middle/bottom; Horizontal: left/center/right (approximate using min/max coords)
  const rows = lockers.map(l => l.coords.row);
  const cols = lockers.map(l => l.coords.col);
  const minRow = Math.min(...rows), maxRow = Math.max(...rows);
  const minCol = Math.min(...cols), maxCol = Math.max(...cols);

  const winLocker = lockers.find(l => l.packageID === winningPackageId);
  const vratio = (winLocker.coords.row - minRow) / Math.max(1, (maxRow - minRow));
  const hratio = (winLocker.coords.col - minCol) / Math.max(1, (maxCol - minCol));
  const locV = vratio < 0.33 ? "w górnej części" : vratio < 0.66 ? "w środkowej części" : "w dolnej części";
  const locH = hratio < 0.33 ? "w lewej części" : hratio < 0.66 ? "w środkowej części" : "w prawej części";

  // Random partial fragments from numeric strings to avoid direct identification
  function randomPartOf(str, length) {
    if (!str || str.length <= length) return str;
    const start = prng.int(0, str.length - length);
    return str.slice(start, start + length);
  }

  // Compose info object
  const info = {
    size: PACKAGE_INFO_STRINGS.size[winPkg.size] || "rozmiar nieokreślony",
    shape: PACKAGE_INFO_STRINGS.shape[winPkg.shape] || "kształt nieokreślony",
    weight: PACKAGE_INFO_STRINGS.weight[winPkg.size] || "waga nieokreślona",
    material: PACKAGE_INFO_STRINGS.material[winPkg.material] || "materiał nieokreślony",
    tapeColor: PACKAGE_INFO_STRINGS.tapeColor[winPkg.tapeColor] || "taśma nieokreślona",
    fragile: PACKAGE_INFO_STRINGS.fragile[winPkg.fragile],
    thisSideUp: PACKAGE_INFO_STRINGS.thisSideUp[winPkg.thisSideUp],
    keepDry: PACKAGE_INFO_STRINGS.keepDry[winPkg.keepDry],
    courierRegion: PACKAGE_INFO_STRINGS.courierRegion + winPkg.courierRegion,
    destinationCountry: PACKAGE_INFO_STRINGS.destinationCountry,
    destinationPoint: PACKAGE_INFO_STRINGS.destinationPoint + winPkg.destination,
    senderName: PACKAGE_INFO_STRINGS.senderName + (winPkg.sender.split(" ")[0] || winPkg.sender),
    senderSurname: PACKAGE_INFO_STRINGS.senderSurname + (winPkg.sender.split(" ")[1] || ""),
    recipient: PACKAGE_INFO_STRINGS.recipient + winPkg.recipient,
    recipientAddressLine1: PACKAGE_INFO_STRINGS.recipientAddressLine1 + winPkg.recipientAddressLine1,
    recipientAddressLine2: PACKAGE_INFO_STRINGS.recipientAddressLine2 + winPkg.recipientAddressLine2,
    phoneNumberPart1: PACKAGE_INFO_STRINGS.phoneNumberPart + randomPartOf(winPkg.phoneNumber, 3),
    phoneNumberPart2: PACKAGE_INFO_STRINGS.phoneNumberPart + randomPartOf(winPkg.phoneNumber, 3),
    phoneNumberPart3: PACKAGE_INFO_STRINGS.phoneNumberPart + randomPartOf(winPkg.phoneNumber, 3),
    numberPart1: PACKAGE_INFO_STRINGS.numberPart + randomPartOf(winPkg.number, 6),
    numberPart2: PACKAGE_INFO_STRINGS.numberPart + randomPartOf(winPkg.number, 6),
    numberPart3: PACKAGE_INFO_STRINGS.numberPart + randomPartOf(winPkg.number, 6),
    suffixPart: PACKAGE_INFO_STRINGS.suffixPart + randomPartOf(winPkg.suffix, 2),
    barcodePart1: PACKAGE_INFO_STRINGS.barcodePart + randomPartOf(winPkg.barcode, 4),
    barcodePart2: PACKAGE_INFO_STRINGS.barcodePart + randomPartOf(winPkg.barcode, 4),
    squareCode1: PACKAGE_INFO_STRINGS.squareCodePart + randomPartOf(winPkg.squareCode, 4),
    squarecode2: PACKAGE_INFO_STRINGS.squareCodePart + randomPartOf(winPkg.squareCode, 4),
    remarks: PACKAGE_INFO_STRINGS.remarks + (winPkg.remarks ? "obecne" : "brak"),
    locationVertical: PACKAGE_INFO_STRINGS.locationVertical + locV,
    locationHorizontal: PACKAGE_INFO_STRINGS.locationHorizontal + locH,
  };

  return { [winningPackageId]: info };
}

/* ------------------------------------------------------------
 * Items generation module (seeded, distance-aware)
 * ------------------------------------------------------------ */

function generateItems(prng, lockers, packages, itemsInput, startNodeId, loopOrder, winningPackageId, packageInfos) {
  const items = [];
  const idFactory = (() => {
    let c = 1;
    return () => String(30000 + c++);
  })();

  const { distFromStart } = computeLoopDistances(loopOrder, startNodeId);
  // Map only lockers that actually have packages (FULL)
  const lockerByPkg = Object.fromEntries(
    lockers.filter(l => l.packageID).map(l => [l.packageID, l])
  );
  const pkgMap = Object.fromEntries(packages.map(p => [p.id, p]));


  // Helper: assign an item to a package if distance constraint satisfied
  function canPlaceItemTypeAtPkg(itemType, pkgId) {
    const rules = ITEM_TYPE_RULES[itemType] || { minDistance: 0, maxDistance: 1000 };
    const l = lockerByPkg[pkgId];
    if (!l) return false;
    const d = distFromStart.get(l.id);
    return d >= rules.minDistance && d <= rules.maxDistance;
  }

  // First, create packageInfo items for each infoType for the winning package
  const winInfoObj = packageInfos[winningPackageId];
  const infoTypes = Object.keys(winInfoObj);
  for (const infoType of infoTypes) {
    const itmId = idFactory();
    const item = {
      id: itmId,
      type: "packageInfo",
      props: { packageId: winningPackageId, infoType },
      slotId: "ZTMStrefaI", 
    };
    items.push(item);
    // DO NOT add to winning package lootIds
  }

  // Place requested itemsInput across packages except winning package, respecting distance constraints
  for (const req of itemsInput || []) {
    const type = req.type;
    const slotId = req.slotId || "default";
    // pick a candidate package that is not winning one, and meets constraints
    const candidates = packages
      .filter(p => p.id !== winningPackageId)
      .filter(p => canPlaceItemTypeAtPkg(type, p.id));

    if (candidates.length > 0) {
      const chosen = prng.pick(candidates);
      const itmId = idFactory();
      const baseProps = ITEM_TYPE_RULES[type]?.props || {};
      const item = {
        id: itmId,
        type,
        props: { ...baseProps }, // could add seed-based variant props here
        slotId,
      };
      items.push(item);
      chosen.lootIds.push(itmId);
    }
    // If no candidates match, we silently skip (distance constraints prevail)
  }

  // For packages without items yet (excluding winning), add fillerItem with variant 0..4 via seed
  for (const p of packages) {
    if (p.id === winningPackageId) continue;
    if (p.lootIds.length === 0) {
      const variantIndex = prng.int(0, 4);
      const itmId = idFactory();
      const item = {
        id: itmId,
        type: "fillerItem",
        props: { type: FILLER_VARIANTS[variantIndex].name },
        slotId: "ZTMStrefaI",
      };
      items.push(item);
      p.lootIds.push(itmId);
    }
  }

  return items;
}

/* ------------------------------------------------------------
 * Main generator
 * ------------------------------------------------------------ */

function generateGameRound({
  seed,
  layout,
  fillPercent,
  bombPercent,
  itemsInput = [],
  minWinningDistance = 3, // default minimal distance from start
}) {
  const prng = makePRNG(seed);

  // 1) Parse layout and create lockers
  const lockers = parseLayoutToLockers(layout);

  // 2) Assign locker types (full / bomb / empty)
  assignLockerTypes(prng, lockers, fillPercent, bombPercent);

  // Ensure non-FULL lockers are clean (no packageID, no puzzleIDs, no openCodes)
for (const l of lockers) {
  if (l.type !== LOCKER_TYPES.FULL) {
    l.packageID = null;
    l.puzzleIDs = [];
    l.openCodes = [];
    // Graph fields will be ignored for non-FULL later; keep them but they won't be used.
  }
}


  // 3) Create closed loop graph among FULL lockers; choose start node
const { lockers: fullGraphLockers, startNodeId, loopOrder } = buildGraph(prng, lockers);

// 4) Generate puzzles per connection; only FULL graph lockers are affected
const puzzles = generatePuzzlesForGraph(prng, fullGraphLockers, startNodeId);

// 5) Generate packages for FULL lockers; assign packageID
const packages = generatePackages(prng, lockers); // function internally filters FULL

// 6) Pick winning package with min distance from FULL graph
const winningPackageId = pickWinningPackage(prng, lockers, loopOrder, startNodeId, minWinningDistance);

// 7) Build packageInfos only for winning package
const packageInfos = winningPackageId
  ? buildPackageInfos(prng, lockers, packages, winningPackageId, loopOrder, startNodeId)
  : {};

// 8) Generate items; distribute according to distance constraints; attach lootIds
const items = generateItems(prng, lockers, packages, itemsInput, startNodeId, loopOrder, winningPackageId, packageInfos);


  // Cleanup: remove internal graph helper fields from lockers for final output
  const finalLockers = lockers.map(({ edgeOut, edgeInCount, loopIndex, ...rest }) => ({ ...rest }));


  return {
    lockers: finalLockers,
    puzzles,
    packages,
    items,
    winningPackageId,
    packageInfos,
  };
}

/* ------------------------------------------------------------
 * Example usage
 * ------------------------------------------------------------ */

// Example layout from the prompt (mixed numbers & 'controlColumnNew' row)
const exampleLayout = [
  [4, 2, 2, 2, 2, 2, 4],
  [4, 2, 2, 2, 2, 2, 4],
  [4, 1, 1, 1, 1, 1, 1, 1, 1, 2, 4],
  [4, 1, 1, 1, 1, 1, 1, 1, 1, 2, 4],
  "controlColumnNew",
  [4, 1, 1, 1, 1, 1, 1, 1, 1, 2, 4],
  [4, 1, 1, 1, 1, 1, 1, 1, 1, 2, 4],
  [4, 2, 2, 2, 2, 2, 4],
  [4, 2, 2, 2, 2, 2, 4],
  [4, 2, 2, 2, 2, 2, 4],
];

// Input items with slotIds; duplicates allowed
const inputItems = [
  { type: "crowbar", slotId: "ZTMStrefaI" },
  { type: "screwdriver", slotId: "ZTMStrefaI" },
  { type: "tapeCutter", slotId: "ZTMStrefaI" },
  { type: "magnetKey", slotId: "ZTMStrefaI" },
];

// Run generator
const result = generateGameRound({
  seed: "Bartosz-Seed-001",
  layout: exampleLayout,
  fillPercent: 65,
  bombPercent: 12,
  itemsInput: inputItems,
  minWinningDistance: 4,
});

// For demonstration (you can remove or adapt this)
// console.log(JSON.stringify(result, null, 2));

/* ------------------------------------------------------------
 * Export for module usage
 * ------------------------------------------------------------ */

// if (typeof module !== "undefined" && module.exports) {
//   module.exports = {
//     generateGameRound,
//     makePRNG,
//     result
//   };
// }
export { generateGameRound, makePRNG, result };
