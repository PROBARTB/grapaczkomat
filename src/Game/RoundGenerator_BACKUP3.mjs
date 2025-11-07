/**
 * Paczkomat game round generator (ESM)
 * 
 * Export: generateGameRound(options) -> { success: boolean, reason?: string, data?: {...} }
 * 
 * Options:
 * - seed: string | number
 * - layout: array (columns-first; "controlColumnNew" column has no lockers)
 * - fillPercent: number (0..100) desired FULL percentage
 * - bombPercent: number (0..100) desired BOMB percentage
 * - itemsInput: array of { type: string, slotId?: string } (each entry placed once if constraints are satisfied)
 * - minWinningDistance: number (minimum loop distance from graph start for winning package selection)
 * - requestedPackageInfoTypes: array of info type strings to include for the winning package (e.g., ["size","shape","phoneNumberPart1",...])
 *
 * Returns data on success:
 * {
 *   lockers, puzzles, packages, items, winningPackageId, packageInfos, graphStartLockerId
 * }
 * 
 * Notes:
 * - Global locker.number uniqueness across ALL lockers.
 * - Graph only over FULL lockers; EMPTY/BOMB have no puzzles/openCodes/packageID.
 * - No-singleton rule for certain package attributes (material, shape, tapeColor, sender, recipient, destination): if an attribute occurs, it should occur >= 2 times if possible.
 * - Weighted restrictions: undefined parameters are treated as weight multiplier 1 (normal weight).
 * - packageInfo items generated only for requested types; they exist as items but are NOT added to any package's lootIds (per spec).
 * - Booleans are true booleans (not strings).
 * - Collision safety with explicit failure reasons.
 */

/* ------------------------------------------------------------
 * PRNG: deterministic seeded
 * ------------------------------------------------------------ */
function makePRNG(seedInput) {
  let seedStr = String(seedInput);
  let h = 2166136261 >>> 0;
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
  const shuffle = (arr) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = int(0, i);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };
  const chance = (percent) => next() < percent / 100;
  const floatFixed = (min, max, decimals = 1) => Number((min + (max - min) * next()).toFixed(decimals));
  const weightedPick = (entries) => {
    // entries: [{ value, weight }]
    const total = entries.reduce((s, e) => s + (e.weight || 0), 0);
    if (total <= 0) return entries.length ? entries[entries.length - 1].value : null;
    let r = next() * total;
    for (const e of entries) {
      r -= (e.weight || 0);
      if (r <= 0) return e.value;
    }
    return entries[entries.length - 1].value;
  };
  return { next, int, shuffle, chance, floatFixed, weightedPick };
}

/* ------------------------------------------------------------
 * Constants (data source)
 * ------------------------------------------------------------ */

import { SIZE_MAP, LOCKER_TYPES, SHAPES_POOL, MATERIALS_POOL, TAPE_COLORS_POOL, COURIER_REGIONS_POOL, DEST_POINTS_POOL, SENDERS_POOL, RECIPIENT_CODES_POOL, STREET_POOL, CITY_POOL, REMARKS_POOL, FILLER_VARIANTS_POOL, Items, RESTRICTIONS, PACKAGE_INFO_STRINGS } from "./Constants.mjs";

/* ------------------------------------------------------------
 * ID factory and unique series generators (collision-safe)
 * ------------------------------------------------------------ */
function makeIdFactory(prefix = "") {
  let c = 1;
  return () => prefix + String(c++);
}

function makeNumberSeries(prng, count, totalDigits, sharedPrefixDigits = 4, sharedSuffixDigits = 3) {
  const digits = "0123456789";
  const randDigit = () => digits[prng.int(0, 9)];
  const strOf = (n) => { let s=""; for (let i=0;i<n;i++) s+=randDigit(); return s; };

  const prefix = strOf(sharedPrefixDigits);
  const suffix = strOf(sharedSuffixDigits);
  const middleLen = totalDigits - sharedPrefixDigits - sharedSuffixDigits;
  if (middleLen <= 0) throw new Error("totalDigits too small");

  const set = new Set();
  const arr = [];

  for (let i=0; i<count; i++) {
    let middle = "";
    for (let j=0; j<middleLen; j++) middle += randDigit();
    let code = prefix + middle + suffix;
    let safety = 0;
    while (set.has(code) && safety < 100) {
      const pos = prng.int(sharedPrefixDigits, sharedPrefixDigits + middleLen - 1);
      const chars = code.split("");
      chars[pos] = randDigit();
      code = chars.join("");
      safety++;
    }
    if (set.has(code)) throw new Error("Failed to ensure uniqueness for number series");
    set.add(code);
    arr.push({ code, prefix, suffix });
  }
  return arr;
}

/* ------------------------------------------------------------
 * Layout parsing (columns-first)
 * ------------------------------------------------------------ */
function parseLayoutToLockers(layout) {
  const lockers = [];
  const makeId = makeIdFactory("");
  for (let col = 0; col < layout.length; col++) {
    const colEntry = layout[col];
    if (typeof colEntry === "string") continue; // control column, no lockers
    if (!Array.isArray(colEntry)) continue;
    for (let row = 0; row < colEntry.length; row++) {
      const token = colEntry[row];
      const size = SIZE_MAP[token];
      if (!size) continue;
      lockers.push({
        id: makeId(),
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
 * Locker types assignment + enforce minimum FULL packages
 * ------------------------------------------------------------ */
function assignLockerTypes(prng, lockers, fillPercent, bombPercent, minFullNeeded = 2) {
  const total = lockers.length;
  const bombCount = Math.floor((bombPercent / 100) * total);
  const fullCountDesired = Math.floor((fillPercent / 100) * total);
  const idx = lockers.map((_, i) => i);
  prng.shuffle(idx);

  for (let i=0; i<bombCount && i<idx.length; i++) lockers[idx[i]].type = LOCKER_TYPES.BOMB;

  let assigned = 0;
  for (let i=bombCount; i<idx.length && assigned<fullCountDesired; i++) {
    const l = lockers[idx[i]];
    if (l.type === LOCKER_TYPES.EMPTY) { l.type = LOCKER_TYPES.FULL; assigned++; }
  }

  // Enforce minimum FULL count if possible
  const fullNow = lockers.filter(l => l.type === LOCKER_TYPES.FULL).length;
  if (fullNow < minFullNeeded) {
    const empties = lockers.filter(l => l.type === LOCKER_TYPES.EMPTY);
    const promoteCount = Math.min(minFullNeeded - fullNow, empties.length);
    for (let i=0; i<promoteCount; i++) empties[i].type = LOCKER_TYPES.FULL;
  }
}

/* ------------------------------------------------------------
 * Graph over FULL lockers
 * ------------------------------------------------------------ */
function buildGraph(prng, lockers) {
  const full = lockers.filter(l => l.type === LOCKER_TYPES.FULL);
  if (full.length === 0) return { graphLockers: [], startNodeId: null, loopOrder: [] };

  full.sort((a,b)=> a.coords.col - b.coords.col || a.coords.row - b.coords.row);
  prng.shuffle(full);

  for (let i=0;i<full.length;i++) {
    const from = full[i];
    const to = full[(i+1)%full.length];
    from.edgeOut.push(to.id);
    to.edgeInCount++;
    from.loopIndex = i;
  }

  const idMap = Object.fromEntries(full.map(l=>[l.id,l]));
  const maxIncoming = 2;
  const N = full.length;

  for (const l of full) {
    const extraAllowed = (l.size === "M" || l.size === "L") && l.edgeOut.length < 2;
    if (!extraAllowed) continue;
    const radius = prng.int(2, Math.min(6, Math.floor(N/3)));
    const candidates = [];
    for (let offset=2; offset<=radius; offset++) {
      candidates.push(full[(l.loopIndex + offset) % N], full[(l.loopIndex - offset + N) % N]);
    }
    for (let k=0;k<3;k++) candidates.push(full[prng.int(0, full.length-1)]);
    const filtered = prng.shuffle(candidates.filter(c => c.id !== l.id && !l.edgeOut.includes(c.id) && idMap[c.id].edgeInCount < maxIncoming));
    if (filtered.length) {
      const t = filtered[0];
      l.edgeOut.push(t.id);
      idMap[t.id].edgeInCount++;
    }
  }

  return { graphLockers: full, startNodeId: full[0].id, loopOrder: full.map(l=>l.id) };
}

/* ------------------------------------------------------------
 * Puzzles (test placeholders)
 * ------------------------------------------------------------ */
function makePuzzleIdFactory() { let c=1; return () => String(c++); }

function generateEasyCode(prng) {
  const len = prng.int(4,8);
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let s = "";
  for (let i=0;i<len;i++) s += chars[prng.int(0,chars.length-1)];
  return s;
}
function generateHardCode(prng) {
  let s = "";
  for (let i=0;i<6;i++) s += String(prng.int(0,9));
  return s;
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
  const idGen = makePuzzleIdFactory();
  const idToLocker = Object.fromEntries(graphLockers.map(l=>[l.id,l]));
  for (const from of graphLockers) {
    for (const targetId of from.edgeOut) {
      const target = idToLocker[targetId];
      if (!target) continue;

      if (!target.number) {
        const meta = EASY_PROMPTS[prng.int(0, EASY_PROMPTS.length-1)];
        const sol = generateEasyCode(prng);
        const p = { id: idGen(), difficulty: "easy", prompt: meta.prompt, hint: meta.hint, solution: sol };
        puzzles.push(p);
        from.puzzleIDs.push(p.id);
        target.number = sol;
      }

      const metaH = HARD_PROMPTS[prng.int(0, HARD_PROMPTS.length-1)];
      const solH = generateHardCode(prng);
      const ph = { id: idGen(), difficulty: "hard", prompt: metaH.prompt, hint: metaH.hint, solution: solH };
      puzzles.push(ph);
      from.puzzleIDs.push(ph.id);
      target.openCodes.push(solH);
    }
  }
  return puzzles;
}

/* ------------------------------------------------------------
 * Locker number assignment (global uniqueness)
 * ------------------------------------------------------------ */
function ensureGlobalUniqueLockerNumbers(prng, lockers) {
  const used = new Set();
  // Assign to non-FULL first (they won't be touched by puzzles)
  for (const l of lockers) {
    if (l.type !== LOCKER_TYPES.FULL) {
      let num;
      let tries = 0;
      do {
        num = generateHardCode(prng);
        tries++;
        if (tries > 200) return { ok: false, reason: "Failed to generate unique locker numbers for non-FULL lockers." };
      } while (used.has(num));
      l.number = num;
      used.add(num);
    }
  }
  // FULL lockers: if number set by puzzles later, we'll validate uniqueness then; for now initialize if missing
  for (const l of lockers) {
    if (l.type === LOCKER_TYPES.FULL && !l.number) {
      // placeholder; puzzles will overwrite
      let num;
      let tries = 0;
      do {
        num = generateHardCode(prng);
        tries++;
        if (tries > 200) return { ok: false, reason: "Failed to seed placeholder unique numbers for FULL lockers." };
      } while (used.has(num));
      l.number = num;
      used.add(num);
    }
  }
  return { ok: true };
}

function revalidateFullLockerNumbersUniqueness(lockers) {
  const used = new Set();
  for (const l of lockers) {
    if (!l.number) return { ok: false, reason: "Locker without number after puzzle assignment." };
    if (used.has(l.number)) return { ok: false, reason: "Duplicate locker numbers detected after puzzle assignment." };
    used.add(l.number);
  }
  return { ok: true };
}

/* ------------------------------------------------------------
 * Restrictions helpers (apply multipliers at selection time)
 * ------------------------------------------------------------ */
function booleanWithMultiplier(prng, baseTruePercent, multiplier) {
  const eff = Math.max(0, baseTruePercent * (multiplier ?? 1));
  return prng.chance(Math.min(100, eff));
}
function weightedPickWithMultipliers(prng, basePool, multipliers = {}) {
  const entries = basePool.map(e => {
    const m = multipliers[e.value];
    return { value: e.value, weight: (e.weight || 1) * (m === undefined ? 1 : m) };
  });
  return prng.weightedPick(entries);
}

/* ------------------------------------------------------------
 * Packages generation (unique codes, weighted restrictions, no-singleton attributes)
 * ------------------------------------------------------------ */
function maybeReduceSize(prng, lockerSize) {
  if (!prng.chance(10)) return lockerSize;
  if (lockerSize === "L") return "M";
  if (lockerSize === "M") return "S";
  return "S";
}

function generatePackages(prng, lockers) {
  const full = lockers.filter(l => l.type === LOCKER_TYPES.FULL);
  const count = full.length;
  const packages = [];

  try {
    const numberSeries = makeNumberSeries(prng, count, 20, 5, 4);
    const barcodeSeries = makeNumberSeries(prng, count, 10, 3, 2);
    const squareSeries = makeNumberSeries(prng, count, 10, 3, 2);
    const suffixSeries = makeNumberSeries(prng, count, 4, 1, 1);
    const phoneSeries = makeNumberSeries(prng, count, 9, 3, 2);

    for (let i=0;i<full.length;i++) {
      const l = full[i];
      const pkgId = String(i+1);

      const pkgSize = maybeReduceSize(prng, l.size);

      // Shape first to read shape-based restrictions
      const shape = weightedPickWithMultipliers(prng, SHAPES_POOL, (RESTRICTIONS.shape[undefined]?.shapeWeights) || {});
      const shapeRule = RESTRICTIONS.shape[shape] || {};
      const sizeRule = RESTRICTIONS.size[pkgSize] || {};

      // Booleans under shape multipliers (undefined => 1)
      const fragile = booleanWithMultiplier(prng, 30, shapeRule.booleans?.fragile ?? 1);
      const thisSideUp = booleanWithMultiplier(prng, 55, shapeRule.booleans?.thisSideUp ?? 1);
      const keepDry = booleanWithMultiplier(prng, 40, shapeRule.booleans?.keepDry ?? 1);

      const material = weightedPickWithMultipliers(prng, MATERIALS_POOL, {
        ...(shapeRule.materialWeights || {}),
        ...(sizeRule.materialWeights || {}),
      });
      const tapeColor = weightedPickWithMultipliers(prng, TAPE_COLORS_POOL, (shapeRule.tapeWeights || {}));
      const courierRegion = prng.weightedPick(COURIER_REGIONS_POOL);
      const destination = prng.weightedPick(DEST_POINTS_POOL);
      const COD = prng.chance(25) ? Number(prng.floatFixed(50, 1200, 2)) : 0.00;
      const PWW = prng.chance(10);
      const sender = prng.weightedPick(SENDERS_POOL);
      const recipient = prng.weightedPick(RECIPIENT_CODES_POOL);
      const street = STREET_POOL[prng.int(0, STREET_POOL.length-1)] + " " + prng.int(1, 120);
      const city = CITY_POOL[prng.int(0, CITY_POOL.length-1)];
      const postal = String(prng.int(10,99)).padStart(2,"0") + "-" + String(prng.int(100,999)).padStart(3,"0");
      const phone = phoneSeries[i].code;

      const number = numberSeries[i].code;
      const suffix = suffixSeries[i].code;
      const barcode = barcodeSeries[i].code;
      const squareCode = squareSeries[i].code;

      const remarks = prng.weightedPick(REMARKS_POOL);
      const refNumber = String(prng.int(10000, 99999));

      const weight = l.size === "S" ? prng.floatFixed(1.5,7.5,1)
                   : l.size === "M" ? prng.floatFixed(7,15,1)
                   : prng.floatFixed(10,30,1);

      const pkg = {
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

      packages.push(pkg);
      l.packageID = pkgId;
    }
  } catch (err) {
    return { ok: false, reason: `Numeric series generation failed: ${String(err && err.message || err)}`, packages: [] };
  }

  // Enforce no-singleton rule for selected categorical attributes:
  // For each attribute in list, if count of a value is exactly 1, try to merge it by reassigning to a heavier neighbor.
  const attrs = ["material", "shape", "tapeColor", "sender", "recipient", "destination"];
  for (const attr of attrs) {
    const counts = new Map();
    for (const p of packages) {
      const v = p[attr];
      counts.set(v, (counts.get(v) || 0) + 1);
    }
    const singletons = [...counts.entries()].filter(([_, c]) => c === 1).map(([v]) => v);
    if (singletons.length > 0) {
      // For each singleton, find the single package and reassign to another existing value (prefer most frequent)
      const sortedValues = [...counts.entries()].sort((a,b)=> b[1] - a[1]).map(([v]) => v);
      const targetValue = sortedValues[0]; // most common
      for (const sVal of singletons) {
        const pkg = packages.find(p => p[attr] === sVal);
        if (pkg && targetValue && targetValue !== sVal) {
          pkg[attr] = targetValue;
        }
      }
      // Optional: recalc counts and repeat if needed; for simplicity, single pass generally suffices
    }
  }

  return { ok: true, packages };
}

/* ------------------------------------------------------------
 * Distances and winning package
 * ------------------------------------------------------------ */
function computeLoopDistances(loopOrder, startNodeId) {
  const indexMap = new Map();
  for (let i=0;i<loopOrder.length;i++) indexMap.set(loopOrder[i], i);
  const startIdx = indexMap.get(startNodeId);
  const distFromStart = new Map();
  for (let i=0;i<loopOrder.length;i++) {
    const id = loopOrder[i];
    distFromStart.set(id, (i - startIdx + loopOrder.length) % loopOrder.length);
  }
  return { distFromStart };
}

function pickWinningPackage(prng, lockers, loopOrder, startNodeId, minWinningDistance) {
  if (!startNodeId || !loopOrder.length) {
    const full = lockers.filter(l => l.type === LOCKER_TYPES.FULL);
    return full.length ? full[prng.int(0, full.length-1)].packageID : null;
  }
  const { distFromStart } = computeLoopDistances(loopOrder, startNodeId);
  const candidates = lockers.filter(l => l.type === LOCKER_TYPES.FULL && distFromStart.get(l.id) >= minWinningDistance);
  const chosen = candidates.length ? candidates[prng.int(0, candidates.length-1)] : lockers.filter(l => l.type === LOCKER_TYPES.FULL)[0];
  return chosen ? chosen.packageID : null;
}

/* ------------------------------------------------------------
 * PackageInfos for requested types only
 * ------------------------------------------------------------ */
function buildPackageInfos(prng, lockers, packages, winningPackageId, requestedTypes) {
  const pkgMap = Object.fromEntries(packages.map(p => [p.id, p]));
  const winPkg = pkgMap[winningPackageId];
  if (!winPkg) return {};

  const rows = lockers.map(l=>l.coords.row);
  const cols = lockers.map(l=>l.coords.col);
  const minRow = Math.min(...rows), maxRow = Math.max(...rows);
  const minCol = Math.min(...cols), maxCol = Math.max(...cols);

  const winLocker = lockers.find(l => l.packageID === winningPackageId);
  const vratio = (winLocker.coords.row - minRow) / Math.max(1, (maxRow - minRow));
  const hratio = (winLocker.coords.col - minCol) / Math.max(1, (maxCol - minCol));
  const locV = vratio < 0.33 ? "w górnej części" : vratio < 0.66 ? "w środkowej części" : "w dolnej części";
  const locH = hratio < 0.33 ? "w lewej części" : hratio < 0.66 ? "w środkowej części" : "w prawej części";

  const part = (str,len) => {
    if (!str || str.length <= len) return str;
    const start = prng.int(0, str.length - len);
    return str.slice(start, start + len);
  };

  const possible = {
    size: PACKAGE_INFO_STRINGS.size[winPkg.size],
    shape: PACKAGE_INFO_STRINGS.shape[winPkg.shape],
    weight: PACKAGE_INFO_STRINGS.weight[winPkg.size],
    material: PACKAGE_INFO_STRINGS.material[winPkg.material],
    tapeColor: PACKAGE_INFO_STRINGS.tapeColor[winPkg.tapeColor],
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
    phoneNumberPart1: PACKAGE_INFO_STRINGS.phoneNumberPart + part(winPkg.phoneNumber,3),
    phoneNumberPart2: PACKAGE_INFO_STRINGS.phoneNumberPart + part(winPkg.phoneNumber,3),
    phoneNumberPart3: PACKAGE_INFO_STRINGS.phoneNumberPart + part(winPkg.phoneNumber,3),
    numberPart1: PACKAGE_INFO_STRINGS.numberPart + part(winPkg.number,6),
    numberPart2: PACKAGE_INFO_STRINGS.numberPart + part(winPkg.number,6),
    numberPart3: PACKAGE_INFO_STRINGS.numberPart + part(winPkg.number,6),
    suffixPart: PACKAGE_INFO_STRINGS.suffixPart + part(winPkg.suffix,2),
    barcodePart1: PACKAGE_INFO_STRINGS.barcodePart + part(winPkg.barcode,4),
    barcodePart2: PACKAGE_INFO_STRINGS.barcodePart + part(winPkg.barcode,4),
    squareCode1: PACKAGE_INFO_STRINGS.squareCodePart + part(winPkg.squareCode,4),
    squarecode2: PACKAGE_INFO_STRINGS.squareCodePart + part(winPkg.squareCode,4),
    remarks: PACKAGE_INFO_STRINGS.remarks + (winPkg.remarks ? "obecne" : "brak"),
    locationVertical: PACKAGE_INFO_STRINGS.locationVertical + locV,
    locationHorizontal: PACKAGE_INFO_STRINGS.locationHorizontal + locH,
  };

  const infoObj = {};
  for (const t of requestedTypes || []) {
    if (possible[t] !== undefined) infoObj[t] = possible[t];
  }

  return { [winningPackageId]: infoObj };
}

/* ------------------------------------------------------------
 * Items generation (distance rules; counts per itemsInput)
 * ------------------------------------------------------------ */
function generateItems(prng, lockers, packages, itemsInput, startNodeId, loopOrder, winningPackageId, packageInfos) {
  const items = [];
  const makeItemId = makeIdFactory("I");

  const lockerByPkg = Object.fromEntries(lockers.filter(l => l.packageID).map(l => [l.packageID, l]));
  const { distFromStart } = (!startNodeId || !loopOrder.length) ? { distFromStart: new Map() } : computeLoopDistances(loopOrder, startNodeId);

  const distanceOf = (pkgId) => {
    const l = lockerByPkg[pkgId];
    if (!l) return undefined;
    return distFromStart.get(l.id);
  };
  const canPlaceItemAt = (type, pkgId) => {
    const d = distanceOf(pkgId);
    const rules = Items[type]?.rules || { minDistance: 0, maxDistance: 1000 };
    return typeof d === "number" ? (d >= rules.minDistance && d <= rules.maxDistance) : true;
  };

  // Create packageInfo items only for requested types (if any)
  if (winningPackageId && packageInfos[winningPackageId]) {
    for (const infoType of Object.keys(packageInfos[winningPackageId])) {
      const id = makeItemId();
      items.push({ id, type: "packageInfo", props: { packageId: winningPackageId, infoType }, slotId: "info" });
    }
  }

  // Place requested items (counts) across non-winning packages; respect distance rules
  for (const req of itemsInput || []) {
    const candidates = packages.filter(p => p.id !== winningPackageId && canPlaceItemAt(req.type, p.id));
    if (!candidates.length) {
      return { ok: false, items: [], reason: `Not enough eligible packages for requested item '${req.type}'.` };
    }
    const chosen = candidates[prng.int(0, candidates.length - 1)];
    const id = makeItemId();
    const item = { id, type: req.type, props: {}, slotId: req.slotId || "default" };
    items.push(item);
    chosen.lootIds.push(id);
  }

  // Filler items for packages with no items yet (excluding winning)
  for (const p of packages) {
    if (p.id === winningPackageId) continue;
    if (p.lootIds.length === 0) {
      const variant = prng.weightedPick(FILLER_VARIANTS_POOL);
      const id = makeItemId();
      const item = { id, type: "fillerItem", props: { variant }, slotId: "filler" };
      items.push(item);
      p.lootIds.push(id);
    }
  }

  return { ok: true, items };
}

/* ------------------------------------------------------------
 * Main generator
 * ------------------------------------------------------------ */
export function generateGameRound({
  seed,
  layout,
  fillPercent = 60,
  bombPercent = 10,
  itemsInput = [],
  minWinningDistance = 3,
  requestedPackageInfoTypes = [], // only these info types will be generated for winning package
}) {
  const prng = makePRNG(seed);

  // 1) Layout -> lockers
  const lockers = parseLayoutToLockers(layout);
  if (!lockers.length) return { success: false, reason: "No lockers parsed from layout." };

  // 2) Assign types and enforce minimum FULL
  assignLockerTypes(prng, lockers, fillPercent, bombPercent, 2);
  const fullCount = lockers.filter(l => l.type === LOCKER_TYPES.FULL).length;
  if (fullCount < 1) return { success: false, reason: "No FULL lockers available after assignment." };

  // 3) Global unique locker numbers (initial assignment for non-FULL and placeholders for FULL)
  const resInitNumbers = ensureGlobalUniqueLockerNumbers(prng, lockers);
  if (!resInitNumbers.ok) return { success: false, reason: resInitNumbers.reason };

  // 4) Graph on FULL lockers
  const { graphLockers, startNodeId, loopOrder } = buildGraph(prng, lockers);
  const graphStartLockerId = startNodeId;

  // 5) Puzzles for graph (sets numbers/openCodes on FULL targets)
  const puzzles = generatePuzzlesForGraph(prng, graphLockers);

  // 6) Revalidate global uniqueness of locker numbers (FULL numbers may have changed)
  const resValidateNumbers = revalidateFullLockerNumbersUniqueness(lockers);
  if (!resValidateNumbers.ok) return { success: false, reason: resValidateNumbers.reason };

  // 7) Generate packages for FULL lockers with collision safety and no-singleton attributes
  const pkgRes = generatePackages(prng, lockers);
  if (!pkgRes.ok) return { success: false, reason: pkgRes.reason };
  const packages = pkgRes.packages;

  // 8) Pick winning package (distance-aware)
  const winningPackageId = pickWinningPackage(prng, lockers, loopOrder, startNodeId, minWinningDistance);
  if (!winningPackageId) return { success: false, reason: "Failed to select a winning package." };

  // 9) Build packageInfos only for requested types
  const packageInfos = buildPackageInfos(prng, lockers, packages, winningPackageId, requestedPackageInfoTypes);

  // 10) Generate items, respecting distance and requested counts
  const itemRes = generateItems(prng, lockers, packages, itemsInput, startNodeId, loopOrder, winningPackageId, packageInfos);
  if (!itemRes.ok) return { success: false, reason: itemRes.reason };
  const items = itemRes.items;

  // Finalize lockers: strip graph fields for output; ensure non-FULL have no packageID/puzzles/openCodes
  for (const l of lockers) {
    if (l.type !== LOCKER_TYPES.FULL) {
      l.packageID = null;
      l.openCodes = [];
      l.puzzleIDs = [];
    }
  }
  const finalLockers = lockers.map(({ edgeOut, edgeInCount, loopIndex, ...rest }) => ({ ...rest }));

  return {
    success: true,
    data: {
      lockers: finalLockers,
      puzzles,
      packages,
      items,
      winningPackageId,
      packageInfos,
      graphStartLockerId,
    },
  };
}
