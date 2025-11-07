/**
 * Paczkomat game round generator (seeded, deterministic) - ESM
 * 
 * Inputs:
 * - seed: string | number (seed for deterministic PRNG)
 * - layout: columns-first layout: each top-level entry is a column; entry array contains sizes per row
 * - fillPercent: number (0..100) percentage of lockers that are FULL
 * - bombPercent: number (0..100) percentage of lockers that are BOMB
 * - itemsInput: array of { type: string, slotId: string } requested items to place in packages
 * - minWinningDistance: number (minimum loop distance from start node for winning package)
 *
 * Output:
 * {
 *   lockers: [...],
 *   puzzles: [...],
 *   packages: [...],
 *   items: [...],
 *   winningPackageId: string | null,
 *   packageInfos: { [packageId]: { ... } }
 * }
 *
 * Notes:
 * - Graph uses only FULL lockers (EMPTY and BOMB are excluded). They have no openCodes, no packageID, no puzzleIDs.
 * - Every locker has a 'number'. For non-FULL lockers, we generate one "hard puzzle" code via seed and assign it to number, but do not keep the puzzle object.
 * - Booleans are represented as true/false (not strings).
 * - Items constant with rules: {} and restriction system applied post-generation (e.g., envelope cannot have fragile/thisSideUp/keepDry true).
 */

/* ------------------------------------------------------------
 * Utilities: Seeded PRNG, helpers
 * ------------------------------------------------------------ */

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
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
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
  const float = (min, max) => min + (max - min) * next();
  const floatFixed = (min, max, decimals = 1) => Number(float(min, max).toFixed(decimals));
  return { next, int, pick, shuffle, chance, float, floatFixed };
}

/* ------------------------------------------------------------
 * Constants (data source) - placed at top
 * ------------------------------------------------------------ */

// Size normalization map
const SIZE_MAP = {
  1: "S",
  2: "M",
  4: "L",
  s: "S", m: "M", l: "L",
  S: "S", M: "M", L: "L",
};

// Locker types (extensible)
const LOCKER_TYPES = {
  EMPTY: "empty",
  FULL: "full",
  BOMB: "bomb",
};

// Shapes (including envelope for restrictions)
const SHAPES = ["box", "tube", "bag", "envelope"];

// Materials
const MATERIALS = ["cardboard-grey", "stretchfilm", "cardboard-brown", "plastic", "bubblewrap"];

// Tape colors
const TAPE_COLORS = ["transparent", "white", "brown", "yellow"];

// Regions/destinations
const COURIER_REGIONS = ["G09", "G12", "G18", "G23", "G27"];
const DEST_POINTS = ["PL/WAW1", "PL/GD3", "PL/KRK4", "PL/POZ2", "PL/LOD5"];

// Senders/recipients pools
const SENDERS = [
  "Firma Żydzik-Gas", "Trans-Pol", "Apex Logistics", "EuroPack S.A.", "Baltic Freight"
];
const RECIPIENT_CODES = ["GDY68M", "HGH923", "WAW333", "KRK118", "POZ571", "LOD449"];

// Address components
const STREET_POOL = ["Cwertyka", "Łączna", "Północna", "Leśna", "Zakole", "Klonowa", "Letnia"];
const CITY_POOL = ["Gdynia", "Warszawa", "Kraków", "Poznań", "Łódź", "Lublin"];

// Remarks (nullable or simple tags)
const REMARKS_POOL = [null, "fragile", "priority", null, "oversize", null];

// Items constant with empty rules objects (extensible)
const Items = {
  crowbar: { rules: {} },
  screwdriver: { rules: {} },
  tapeCutter: { rules: {} },
  magnetKey: { rules: {} },
  packageInfo: { rules: {} },
  fillerItem: { rules: {} },
};

// Filler item variants 0..4
const FILLER_VARIANTS = [
  { name: "scrapPaper" },
  { name: "foamPiece" },
  { name: "plasticSeal" },
  { name: "zipTie" },
  { name: "labelStub" },
];

// Package info strings templates
const PACKAGE_INFO_STRINGS = {
  size: {
    S: "twoja paczka jest gabarytu A",
    M: "twoja paczka jest gabarytu B",
    L: "twoja paczka jest gabarytu C",
  },
  shape: {
    box: "twoja paczka jest pudełkiem",
    tube: "twoja paczka jest tubą",
    bag: "twoja paczka jest miękką przesyłką",
    envelope: "twoja paczka jest kopertą",
  },
  weight: {
    S: "twoja paczka waży od 3 do 7 kg",
    M: "twoja paczka waży od 7 do 15 kg",
    L: "twoja paczka waży od 10 do 25 kg",
  },
  material: {
    "cardboard-grey": "szare tekturowe opakowanie",
    stretchfilm: "paczka owinięta folią stretch",
    "cardboard-brown": "brązowa tektura falista",
    plastic: "plastikowe opakowanie",
    bubblewrap: "owinięta folią bąbelkową",
  },
  tapeColor: {
    transparent: "przezroczysta taśma",
    white: "biała taśma",
    brown: "brązowa taśma",
    yellow: "żółta taśma",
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
  squareCodePart: "fragment kodu kwadratowego: ",
  remarks: "uwagi: ",
  locationVertical: "lokalizacja pionowa: ",
  locationHorizontal: "lokalizacja pozioma: ",
};

/* ------------------------------------------------------------
 * Layout parsing (columns-first coords)
 * ------------------------------------------------------------ */

function parseLayoutToLockers(layout) {
  // Each entry is a column; strings like "controlColumnNew" are columns without lockers
  const lockers = [];
  let idCounter = 1;

  for (let col = 0; col < layout.length; col++) {
    const colEntry = layout[col];
    if (typeof colEntry === "string") continue;
    if (!Array.isArray(colEntry)) continue;

    for (let row = 0; row < colEntry.length; row++) {
      const token = colEntry[row];
      const size = SIZE_MAP[token];
      if (!size) continue;

      lockers.push({
        id: String(idCounter++),
        number: null,
        openCodes: [],
        type: LOCKER_TYPES.EMPTY,
        coords: { col, row },
        size,
        packageID: null,
        puzzleIDs: [],
        edgeOut: [],
        edgeInCount: 0,
        loopIndex: -1,
      });
    }
  }

  return lockers;
}

/* ------------------------------------------------------------
 * Assign locker types
 * ------------------------------------------------------------ */

function assignLockerTypes(prng, lockers, fillPercent, bombPercent) {
  const total = lockers.length;
  const bombCount = Math.min(total, Math.floor((bombPercent / 100) * total));
  const fullCount = Math.min(total - bombCount, Math.floor((fillPercent / 100) * total));

  const indices = [...lockers.keys()];
  prng.shuffle(indices);

  for (let i = 0; i < bombCount && i < indices.length; i++) {
    lockers[indices[i]].type = LOCKER_TYPES.BOMB;
  }
  let assignedFull = 0;
  for (let i = bombCount; i < indices.length && assignedFull < fullCount; i++) {
    const idx = indices[i];
    if (lockers[idx].type === LOCKER_TYPES.EMPTY) {
      lockers[idx].type = LOCKER_TYPES.FULL;
      assignedFull++;
    }
  }
  return lockers;
}

/* ------------------------------------------------------------
 * Graph generation: only FULL lockers
 * ------------------------------------------------------------ */

function buildGraph(prng, lockers) {
  const fullLockers = lockers.filter(l => l.type === LOCKER_TYPES.FULL);
  if (fullLockers.length === 0) return { lockers: fullLockers, startNodeId: null, loopOrder: [] };

  const ordered = [...fullLockers].sort((a, b) => {
    if (a.coords.col !== b.coords.col) return a.coords.col - b.coords.col;
    return a.coords.row - b.coords.row;
  });
  prng.shuffle(ordered);

  for (let i = 0; i < ordered.length; i++) {
    const from = ordered[i];
    const to = ordered[(i + 1) % ordered.length];
    from.edgeOut.push(to.id);
    to.edgeInCount += 1;
    from.loopIndex = i;
  }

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
 * Puzzle generation
 * ------------------------------------------------------------ */

function makePuzzleIdFactory() {
  let counter = 1;
  return () => String(counter++);
}

function generateEasyCode(prng) {
  const len = prng.int(4, 8);
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let s = "";
  for (let i = 0; i < len; i++) s += alphabet[prng.int(0, alphabet.length - 1)];
  return s;
}

function generateHardCode(prng) {
  let num = "";
  for (let i = 0; i < 6; i++) num += String(prng.int(0, 9));
  return num;
}

const EASY_PROMPTS = [
  { prompt: "TEST PUZZLE EASY 1", hint: "easy puzzle 1 hint" },
  { prompt: "TEST PUZZLE EASY 2", hint: "easy puzzle 2 hint" },
];
const HARD_PROMPTS = [
  { prompt: "TEST PUZZLE HARD 1", hint: "hard puzzle 1 hint" },
  { prompt: "TEST PUZZLE HARD 2", hint: "hard puzzle 2 hint" },
];

function generatePuzzlesForGraph(prng, graphLockers) {
  const puzzles = [];
  const idFactory = makePuzzleIdFactory();
  const idToLocker = Object.fromEntries(graphLockers.map(l => [l.id, l]));

  for (const from of graphLockers) {
    for (const targetId of from.edgeOut) {
      const target = idToLocker[targetId];
      if (!target) continue;

      if (!target.number) {
        const easyMeta = prng.pick(EASY_PROMPTS);
        const easySolution = generateEasyCode(prng);
        const easyPuzzle = {
          id: idFactory(),
          difficulty: "easy",
          prompt: `${easyMeta.prompt} ${easySolution}`,
          hint: easyMeta.hint,
          solution: easySolution,
        };
        puzzles.push(easyPuzzle);
        from.puzzleIDs.push(easyPuzzle.id);
        target.number = easySolution;
      }

      const hardMeta = prng.pick(HARD_PROMPTS);
      const hardSolution = generateHardCode(prng);
      const hardPuzzle = {
        id: idFactory(),
        difficulty: "hard",
        prompt: `${hardMeta.prompt} ${hardSolution}`,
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
 * Number series with shared similarity, uniqueness
 * ------------------------------------------------------------ */

function makeNumberSeries(prng, count, totalDigits, sharedPrefixDigits = 4, sharedSuffixDigits = 3) {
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
    let middle = "";
    for (let j = 0; j < middleLen; j++) {
      middle += digits[prng.int(0, 9)];
    }
    let code = prefix + middle + suffix;
    let safety = 0;
    while (series.has(code) && safety < 100) {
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

/* ------------------------------------------------------------
 * Value restriction system (post-generation normalization)
 * ------------------------------------------------------------ */

function applyRestrictionsToPackage(pkg) {
  // Example: envelope cannot have fragile, thisSideUp, keepDry equal to true
  if (pkg.shape === "envelope") {
    pkg.fragile = false;
    pkg.thisSideUp = false;
    pkg.keepDry = false;
  }
  return pkg;
}

/* ------------------------------------------------------------
 * Package generation for FULL lockers
 * ------------------------------------------------------------ */

function maybeReduceSize(prng, lockerSize) {
  if (!prng.chance(10)) return lockerSize;
  if (lockerSize === "L") return "M";
  if (lockerSize === "M") return "S";
  return "S";
}

function generatePackages(prng, lockers) {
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
    const fragile = prng.chance(30);
    const thisSideUp = prng.chance(55);
    const keepDry = prng.chance(40);
    const courierRegion = prng.pick(COURIER_REGIONS);
    const destination = prng.pick(DEST_POINTS);
    const COD = prng.chance(25) ? Number(prng.floatFixed(50, 1200, 2).toFixed(2)) : 0.00;
    const PWW = prng.chance(10);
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

    let pkg = {
      id: pkgId,
      size: pkgSize,
      shape,
      weight: Number(weight.toFixed(1)),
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

    pkg = applyRestrictionsToPackage(pkg);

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
 * Package info generation (partial fragments)
 * ------------------------------------------------------------ */

function buildPackageInfos(prng, lockers, packages, winningPackageId, loopOrder, startNodeId) {
  const pkgMap = Object.fromEntries(packages.map(p => [p.id, p]));
  const winPkg = pkgMap[winningPackageId];
  if (!winPkg) return {};

  const rows = lockers.map(l => l.coords.row);
  const cols = lockers.map(l => l.coords.col);
  const minRow = Math.min(...rows), maxRow = Math.max(...rows);
  const minCol = Math.min(...cols), maxCol = Math.max(...cols);

  const winLocker = lockers.find(l => l.packageID === winningPackageId);
  const vratio = (winLocker.coords.row - minRow) / Math.max(1, (maxRow - minRow));
  const hratio = (winLocker.coords.col - minCol) / Math.max(1, (maxCol - minCol));
  const locV = vratio < 0.33 ? "w górnej części" : vratio < 0.66 ? "w środkowej części" : "w dolnej części";
  const locH = hratio < 0.33 ? "w lewej części" : hratio < 0.66 ? "w środkowej części" : "w prawej części";

  function randomPartOf(str, length) {
    if (!str || str.length <= length) return str;
    const start = prng.int(0, str.length - length);
    return str.slice(start, start + length);
  }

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
 * Items generation (includes packageInfo items; winningPackage items excluded from lootIds)
 * ------------------------------------------------------------ */

function generateItems(prng, lockers, packages, itemsInput, startNodeId, loopOrder, winningPackageId, packageInfos) {
  const items = [];
  const idFactory = (() => {
    let c = 1;
    return () => String(30000 + c++);
  })();

  const { distFromStart } = computeLoopDistances(loopOrder, startNodeId);
  const lockerByPkg = Object.fromEntries(lockers.filter(l => l.packageID).map(l => [l.packageID, l]));
  const pkgMap = Object.fromEntries(packages.map(p => [p.id, p]));

  function canPlaceAt(pkgId) {
    const l = lockerByPkg[pkgId];
    if (!l) return false;
    const d = distFromStart.get(l.id);
    // No specific min/max constraints provided now; always true if exists
    return typeof d === "number";
  }

  // Create packageInfo items for each infoType for the winning package (items exist, but not added to lootIds)
  if (winningPackageId && packageInfos[winningPackageId]) {
    const infoTypes = Object.keys(packageInfos[winningPackageId]);
    for (const infoType of infoTypes) {
      const itmId = idFactory();
      const item = {
        id: itmId,
        type: "packageInfo",
        props: { packageId: winningPackageId, infoType },
        slotId: "info",
      };
      items.push(item);
    }
  }

  // Place requested items across packages except winning package
  for (const req of itemsInput || []) {
    const type = req.type;
    const slotId = req.slotId || "default";

    const candidates = packages
      .filter(p => p.id !== winningPackageId)
      .filter(p => canPlaceAt(p.id));

    if (candidates.length > 0) {
      const chosen = prng.pick(candidates);
      const itmId = idFactory();
      const item = {
        id: itmId,
        type,
        props: {}, // rules currently empty
        slotId,
      };
      items.push(item);
      chosen.lootIds.push(itmId);
    }
  }

  // Filler items for packages with no items yet (excluding winning)
  for (const p of packages) {
    if (p.id === winningPackageId) continue;
    if (p.lootIds.length === 0) {
      const variantIndex = prng.int(0, FILLER_VARIANTS.length - 1);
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

export function generateGameRound({
  seed,
  layout,
  fillPercent,
  bombPercent,
  itemsInput = [],
  minWinningDistance = 3,
}) {
  const prng = makePRNG(seed);

  // 1) Parse layout and create lockers
  const lockers = parseLayoutToLockers(layout);

  // 2) Assign locker types (full / bomb / empty)
  assignLockerTypes(prng, lockers, fillPercent, bombPercent);

  // 2a) Ensure non-FULL lockers have no package/puzzle/openCodes
  for (const l of lockers) {
    if (l.type !== LOCKER_TYPES.FULL) {
      l.packageID = null;
      l.puzzleIDs = [];
      l.openCodes = [];
    }
  }

  // 2b) Ensure EVERY locker has a number:
  // - For FULL lockers, numbers will be assigned by easy puzzles during graph generation.
  // - For non-FULL lockers, assign a hard-code-derived number (discard puzzle object).
  for (const l of lockers) {
    if (l.type !== LOCKER_TYPES.FULL && !l.number) {
      const hardCodeNumber = generateHardCode(prng);
      l.number = hardCodeNumber; // looks like puzzle output, but puzzle is trashed
    }
  }

  // 3) Build graph among FULL lockers
  const { lockers: fullGraphLockers, startNodeId, loopOrder } = buildGraph(prng, lockers);

  // 4) Generate puzzles (only for FULL graph)
  const puzzles = generatePuzzlesForGraph(prng, fullGraphLockers);

  // 5) Generate packages for FULL lockers
  const packages = generatePackages(prng, lockers);

  // 6) Pick winning package
  const winningPackageId = pickWinningPackage(prng, lockers, loopOrder, startNodeId, minWinningDistance);

  // 7) Build packageInfos for winning package
  const packageInfos = winningPackageId
    ? buildPackageInfos(prng, lockers, packages, winningPackageId, loopOrder, startNodeId)
    : {};

  // 8) Generate items and attach lootIds
  const items = generateItems(prng, lockers, packages, itemsInput, startNodeId, loopOrder, winningPackageId, packageInfos);

  // Final cleanup: remove internal graph helper fields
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
