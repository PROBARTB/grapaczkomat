// generator.mjs — main round generator

import { makePRNG, makeIdFactory, percentageToSteps, makeNumberSeries } from "./prng.mjs";
import { makePuzzleIdFactory, generateEasyCode, generateHardCode, makeEasyPuzzle, makeHardPuzzle } from "./puzzles.mjs";

/* ------------------------------------------------------------
 * Pools and constants
 * ------------------------------------------------------------ */

import { 
    PACZKOMAT_VARIANTS,
    SIZE_MAP,
    LOCKER_TYPES,
    SHAPES_POOL,
    MATERIALS_POOL,
    TAPE_COLORS_POOL,
    COURIER_REGIONS_POOL,
    DEST_POINTS_POOL,
    SENDERS_POOL,
    RECIPIENT_CODES_POOL,
    REMARKS_POOL,
    FILLER_VARIANTS_POOL,
    ItemsRules,
    ITEMS_TYPES,
    RESTRICTIONS,
    INFO_TYPES,
    DEST_COUNTRIES_POOL,
    STREETS_POOL,
    CITIES_POOL,
    POSTAL_CODES_POOL
} from "./Constants.mjs" ;

/* ------------------------------------------------------------
 * Helpers
 * ------------------------------------------------------------ */
function weightedPickWithMultipliers(prng, basePool, multipliers = {}) {
  const entries = basePool.map(e => {
    const m = multipliers[e.value];
    return { value: e.value, weight: (e.weight || 1) * (m === undefined ? 1 : m) };
  });
  return prng.weightedPick(entries);
}

function parseLayoutToLockers(layout) {
  const lockers = [];
  const makeId = makeIdFactory("L");
  for (let col = 0; col < layout.length; col++) {
    const colEntry = layout[col];
    if (typeof colEntry === "string") continue;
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

function assignLockerTypes(prng, lockers, fillPercent, bombPercent, minFullNeeded = 2) {
  const total = lockers.length;
  const bombCount = Math.floor((bombPercent / 100) * total);
  const fullDesired = Math.floor((fillPercent / 100) * total);
  const idx = lockers.map((_, i) => i);
  prng.shuffle(idx);

  for (let i=0; i<bombCount && i<idx.length; i++) lockers[idx[i]].type = LOCKER_TYPES.BOMB;

  let assigned = 0;
  for (let i=bombCount; i<idx.length && assigned<fullDesired; i++) {
    const l = lockers[idx[i]];
    if (l.type === LOCKER_TYPES.EMPTY) { l.type = LOCKER_TYPES.FULL; assigned++; }
  }

  const fullNow = lockers.filter(l => l.type === LOCKER_TYPES.FULL).length;
  if (fullNow < minFullNeeded) {
    const empties = lockers.filter(l => l.type === LOCKER_TYPES.EMPTY);
    const promoteCount = Math.min(minFullNeeded - fullNow, empties.length);
    for (let i=0;i<promoteCount;i++) empties[i].type = LOCKER_TYPES.FULL;
  }
}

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

function ensureGlobalUniqueLockerNumbers(prng, lockers) {
  const used = new Set();
  for (const l of lockers) {
    if (l.type !== LOCKER_TYPES.FULL) {
      let num, tries = 0;
      do {
        num = generateHardCode(prng);
        tries++;
        if (tries > 500) return { ok: false, reason: "Failed to generate unique numbers for non-FULL lockers." };
      } while (used.has(num));
      l.number = num;
      used.add(num);
    }
  }
  for (const l of lockers) {
    if (l.type === LOCKER_TYPES.FULL && !l.number) {
      let num, tries = 0;
      do {
        num = generateHardCode(prng);
        tries++;
        if (tries > 500) return { ok: false, reason: "Failed to seed unique numbers for FULL lockers." };
      } while (used.has(num));
      l.number = num;
      used.add(num);
    }
  }
  return { ok: true };
}

function revalidateGlobalLockerNumbers(lockers) {
  const used = new Set();
  for (const l of lockers) {
    if (!l.number) return { ok: false, reason: "Locker without number after puzzle assignment." };
    if (used.has(l.number)) return { ok: false, reason: "Duplicate locker numbers detected after puzzle assignment." };
    used.add(l.number);
  }
  return { ok: true };
}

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

/* ------------------------------------------------------------
 * Packages generation (unique codes, weighted restrictions, ≥10% enforcement)
 * ------------------------------------------------------------ */
function booleanWithMultiplier(prng, baseTruePercent, multiplier) {
  const eff = Math.max(0, baseTruePercent * (multiplier ?? 1));
  return prng.chance(Math.min(100, eff));
}

function maybeReduceSize(prng, lockerSize) {
  if (!prng.chance(10)) return lockerSize;
  if (lockerSize === "L") return "M";
  if (lockerSize === "M") return "S";
  return "S";
}

function enforceMinAttributeShare(packages, attribute, minShare = 0.10) {
  const total = packages.length;
  if (total === 0) return;
  const counts = new Map();
  for (const p of packages) {
    const v = p[attribute];
    counts.set(v, (counts.get(v) || 0) + 1);
  }
  const targetCount = Math.max(2, Math.ceil(total * minShare));
  const sorted = [...counts.entries()].sort((a,b)=> b[1] - a[1]);
  const mostCommon = sorted.length ? sorted[0][0] : null;
  if (!mostCommon) return;
  for (const [val, c] of [...counts.entries()]) {
    if (val === mostCommon) continue;
    if (c < targetCount) {
      let needed = targetCount - c;
      for (const p of packages) {
        if (needed <= 0) break;
        if (p[attribute] === val) {
          p[attribute] = mostCommon;
          needed--;
        }
      }
    }
  }
  const recalc = new Map();
  for (const p of packages) {
    const v = p[attribute];
    recalc.set(v, (recalc.get(v) || 0) + 1);
  }
  for (const [val, c] of recalc.entries()) {
    if (c === 1 && val !== mostCommon) {
      const p = packages.find(pkg => pkg[attribute] === val);
      if (p) p[attribute] = mostCommon;
    }
  }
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

      const shape = weightedPickWithMultipliers(prng, SHAPES_POOL, (RESTRICTIONS.shape[undefined]?.shapeWeights) || {});
      const shapeRule = RESTRICTIONS.shape[shape] || {};
      const sizeRule = RESTRICTIONS.size[pkgSize] || {};

      const fragile = booleanWithMultiplier(prng, 30, shapeRule.booleans?.fragile ?? 1);
      const thisSideUp = booleanWithMultiplier(prng, 55, shapeRule.booleans?.thisSideUp ?? 1);
      const keepDry = booleanWithMultiplier(prng, 40, shapeRule.booleans?.keepDry ?? 1);

      const material = weightedPickWithMultipliers(prng, MATERIALS_POOL, {
        ...(shapeRule.materialWeights || {}),
        ...(sizeRule.materialWeights || {}),
      });
      const tapeColor = weightedPickWithMultipliers(prng, TAPE_COLORS_POOL, (shapeRule.tapeWeights || {}));
      const courierRegion = prng.weightedPick(COURIER_REGIONS_POOL);
      const destinationCountry = prng.weightedPick(DEST_COUNTRIES_POOL);
      const destinationPoint = prng.weightedPick(DEST_POINTS_POOL);
      const COD = prng.chance(25) ? Number(prng.floatFixed(50, 1200, 2)) : 0.00;
      const PWW = prng.chance(10);
      const sender = prng.weightedPick(SENDERS_POOL);
      const recipient = prng.weightedPick(RECIPIENT_CODES_POOL);
      const street = prng.weightedPick(STREETS_POOL) + " " + prng.int(1, 120);
      const city = prng.weightedPick(CITIES_POOL);
      const postalCode = prng.weightedPick(POSTAL_CODES_POOL);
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
        destinationCountry,
        destinationPoint,
        COD,
        PWW,
        sender,
        recipient,
        recipientAddressLine1: street,
        recipientAddressLine2: `${postalCode} ${city}`,
        phoneNumber: phone,
        number,
        suffix,
        barcode,
        squareCode,
        remarks,
        refNumber,
        lootIds: [],
        _meta: { isWinning: false }, // internal metadata allowed
      };

      packages.push(pkg);
      l.packageID = pkgId;
    }
  } catch (err) {
    return { ok: false, reason: `Numeric series generation failed: ${String(err && err.message || err)}`, packages: [] };
  }

  // Enforce share ≥10% and no singletons on categorical attributes
  const attrs = ["material","shape","tapeColor","sender","recipient","destinationCountry","destinationPoint","courierRegion","postalCode","city"];
  for (const attr of attrs) {
    enforceMinAttributeShare(packages, attr, 0.10);
  }

  return { ok: true, packages };
}

/* ------------------------------------------------------------
 * Puzzles on graph (easy on source, hard on target)
 * ------------------------------------------------------------ */
function generateGraphPuzzles(prng, graphLockers) {
  const puzzles = [];
  const idGen = makePuzzleIdFactory();
  const idToLocker = Object.fromEntries(graphLockers.map(l => [l.id, l]));

  for (const from of graphLockers) {
    for (const targetId of from.edgeOut) {
      const target = idToLocker[targetId];
      if (!target) continue;

      // Easy puzzle resides on SOURCE; its solution sets TARGET locker number
      const easySolution = generateEasyCode(prng);
      const easyPuzzle = makeEasyPuzzle(prng, idGen, easySolution);
      puzzles.push(easyPuzzle);
      from.puzzleIDs.push(easyPuzzle.id);
      target.number = easySolution;

      // Hard puzzle ALSO resides on SOURCE; its solution (open code) is ASSIGNED TO TARGET
      const hardSolution = generateHardCode(prng);
      const hardPuzzle = makeHardPuzzle(prng, idGen, hardSolution);
      puzzles.push(hardPuzzle);
      from.puzzleIDs.push(hardPuzzle.id);
      // Assign open code to the OTHER SIDE of the relation (the TARGET locker)
      target.openCodes.push(hardSolution);
    }
  }
  return puzzles;
}


/* ------------------------------------------------------------
 * PackageInfos (build descriptive, non-unique info set for winning)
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

  const weightBand = winPkg.size === "S" ? "3–7 kg"
                    : winPkg.size === "M" ? "7–15 kg"
                    : "10–25 kg";
  const part = (str,len) => {
    if (!str || str.length <= len) return str;
    const start = prng.int(0, str.length - len);
    return str.slice(start, start + len);
  };

  const possible = {
    size: winPkg.size,
    shape: winPkg.shape,
    weightBand,
    material: winPkg.material,
    tapeColor: winPkg.tapeColor,
    fragile: winPkg.fragile ? "tak" : "nie",
    thisSideUp: winPkg.thisSideUp ? "tak" : "nie",
    keepDry: winPkg.keepDry ? "tak" : "nie",
    courierRegion: winPkg.courierRegion,
    destinationCountry: winPkg.destinationCountry,
    destinationPoint: winPkg.destinationPoint,
    sender: winPkg.sender,
    recipient: winPkg.recipient,
    postalCode: winPkg.recipientAddressLine2.split(" ")[0],
    city: winPkg.recipientAddressLine2.split(" ").slice(1).join(" "),
    street: winPkg.recipientAddressLine1,
    phoneNumberPart1: part(winPkg.phoneNumber,3),
    phoneNumberPart2: part(winPkg.phoneNumber,3),
    phoneNumberPart3: part(winPkg.phoneNumber,3),
    numberPart1: part(winPkg.number,6),
    numberPart2: part(winPkg.number,6),
    numberPart3: part(winPkg.number,6),
    suffixPart: part(winPkg.suffix,2),
    barcodePart1: part(winPkg.barcode,4),
    barcodePart2: part(winPkg.barcode,4),
    squareCodePart1: part(winPkg.squareCode,4),
    squareCodePart2: part(winPkg.squareCode,4),
    remarks: winPkg.remarks ? "obecne" : "brak",
    locationVertical: locV,
    locationHorizontal: locH,
  };

  const infoObj = {};
  for (const t of requestedTypes || []) {
    if (possible[t] !== undefined) infoObj[t] = possible[t];
  }

  return { [winningPackageId]: infoObj };
}

/* ------------------------------------------------------------
 * Items distribution and info sprinkling
 * ------------------------------------------------------------ */
function generateItems(prng, lockers, packages, {
  requestedItems,
  requestedPackageInfos,
  packageInfosSlotId,
  fillerItemsSlotId,
  startNodeId,
  loopOrder,
  winningPackageId,
  packageInfos,
  allowFakeInfos,
  minInfosRequiredPercent,
  strict,
}) {
  const items = [];
  const makeItemId = makeIdFactory("I");
  const loopLen = loopOrder.length;
  const { distFromStart } = (!startNodeId || !loopLen) ? { distFromStart: new Map() } : computeLoopDistances(loopOrder, startNodeId);

  const lockerByPkg = Object.fromEntries(lockers.filter(l => l.packageID).map(l => [l.packageID, l]));
  const distanceOf = (pkgId) => {
    const l = lockerByPkg[pkgId];
    if (!l) return undefined;
    return distFromStart.get(l.id);
  };
  const canPlaceItemAt = (type, pkgId) => {
    const d = distanceOf(pkgId);
    if (typeof d !== "number") return true;
    const rules = ItemsRules[type] || { minDistancePercent: 0, maxDistancePercent: 1 };
    const minSteps = percentageToSteps(rules.minDistancePercent ?? 0, loopLen);
    const maxSteps = percentageToSteps(rules.maxDistancePercent ?? 1, loopLen);
    return d >= minSteps && d <= maxSteps;
  };

  // Winning package: no loot
  const availablePackages = packages.filter(p => p.id !== winningPackageId);

  // Capacity enforcement: max 2 pieces per package (1 normal item + 1 info).
  const capacity = new Map(availablePackages.map(p => [p.id, 0]));
  const canAddToPkg = (pkgId, isInfo) => {
    const used = capacity.get(pkgId) || 0;
    if (used >= 2) return false;
    // enforce shape: 1 item + 1 info max — we keep simple count; item types are treated equally
    return true;
  };
  const addToPkg = (pkgId) => capacity.set(pkgId, (capacity.get(pkgId) || 0) + 1);

  // 1) Distribute requested packageInfos as items across eligible packages (round-robin), not on winning.
  // Build list of concrete info items we need to place (only requested types).
  const infoItemsToPlace = [];
  const requestedSet = new Set(requestedPackageInfos || []);
  const winInfos = packageInfos[winningPackageId] || {};
  for (const key of Object.keys(winInfos)) {
    if (requestedSet.has(key)) {
      infoItemsToPlace.push({ infoType: key, value: winInfos[key] });
    }
  }

  // Optional fake infos (1–2), mismatching winning package
  if (allowFakeInfos) {
    const fakeCount = prng.int(1, 2);
    const poolForFake = INFO_TYPES.filter(t => requestedSet.has(t));
    for (let i=0; i<fakeCount && poolForFake.length; i++) {
      const t = poolForFake[prng.int(0, poolForFake.length-1)];
      // pick a random value different from winning
      let fakeValue = null;
      switch (t) {
        case "destinationCountry": fakeValue = "Niemcy"; break;
        case "shape": fakeValue = "wrapped"; break;
        case "material": fakeValue = "paper-white"; break;
        case "postalCode": fakeValue = "50-123"; break;
        case "city": fakeValue = "Berlin"; break;
        default:
          fakeValue = "FAKE";
      }
      infoItemsToPlace.push({ infoType: t, value: fakeValue, fake: true });
    }
  }

  // Place info items (round-robin across eligible packages, respecting distance and capacity)
  if (infoItemsToPlace.length > 0 && availablePackages.length === 0) {
    if (strict) return { ok: false, items: [], reason: "No non-winning packages to place requested infos." };
    // if not strict, drop infos
  } else {
    let rr = 0;
    for (const info of infoItemsToPlace) {
      const eligible = availablePackages.filter(p => canPlaceItemAt("packageInfo", p.id) && canAddToPkg(p.id, true));
      if (!eligible.length) {
        if (strict) return { ok: false, items: [], reason: `No eligible package to place info '${info.infoType}'.` };
        continue;
      }
      const target = eligible[rr % eligible.length];
      const id = makeItemId();
      items.push({
        id, type: "packageInfo",
        props: { packageId: winningPackageId, infoType: info.infoType, value: info.value, fake: !!info.fake },
        slotId: packageInfosSlotId || "info",
      });
      target.lootIds.push(id);
      addToPkg(target.id);
      rr++;
    }
  }

  // 2) Place requested normal items (each entry once), respecting distances and capacity
  for (const req of requestedItems || []) {
    const eligible = availablePackages.filter(p => canPlaceItemAt(req.type, p.id) && canAddToPkg(p.id, false));
    if (!eligible.length) {
      if (strict) return { ok: false, items: [], reason: `No eligible package to place requested item '${req.type}'.` };
      continue;
    }
    const chosen = eligible[prng.int(0, eligible.length - 1)];
    const id = makeItemId();
    const item = { id, type: req.type, props: {}, slotId: req.slotId || "default" };
    items.push(item);
    chosen.lootIds.push(id);
    addToPkg(chosen.id);
  }

  // 3) Add filler to any package that still has 0 content (optional, if you want always at least 1)
  for (const p of availablePackages) {
    if ((p.lootIds || []).length === 0) {
      // We can add one filler if capacity allows
      if (canAddToPkg(p.id, false)) {
        const variant = FILLER_VARIANTS_POOL[prng.int(0, FILLER_VARIANTS_POOL.length-1)].value;
        const id = makeItemId();
        const item = { id, type: "fillerItem", props: { variant }, slotId: fillerItemsSlotId || "filler" };
        items.push(item);
        p.lootIds.push(id);
        addToPkg(p.id);
      }
    }
  }

  // 4) Info threshold meta — number of infos required to identify
  const totalPossibleInfos = INFO_TYPES.length;
  const infosRequired = Math.max(1, Math.ceil((minInfosRequiredPercent || 0.66) * totalPossibleInfos));

  return { ok: true, items, meta: { infosRequired } };
}

/* ------------------------------------------------------------
 * Winning package selection (percent-based)
 * ------------------------------------------------------------ */
function pickWinningPackage(prng, lockers, loopOrder, startNodeId, minWinningDistancePercent) {
  const fullLockers = lockers.filter(l => l.type === LOCKER_TYPES.FULL);
  const loopLen = loopOrder.length;
  if (!startNodeId || loopLen === 0) {
    return fullLockers.length ? fullLockers[prng.int(0, fullLockers.length-1)].packageID : null;
  }
  const minSteps = percentageToSteps(minWinningDistancePercent ?? 0, loopLen);
  const { distFromStart } = computeLoopDistances(loopOrder, startNodeId);
  const candidates = fullLockers.filter(l => (distFromStart.get(l.id) ?? 0) >= minSteps);
  const chosen = candidates.length ? candidates[prng.int(0, candidates.length-1)] : fullLockers[0];
  return chosen ? chosen.packageID : null;
}

/* ------------------------------------------------------------
 * Main generator — API
 * ------------------------------------------------------------ */
export function generateGameRound({
  seed,
  paczkomatData,                 // { layout, texture }
  fillPercent = 60,
  bombPercent = 10,
  requestedItems = [],
  requestedPackageInfos = [],
  packageInfosSlotId = "info",
  fillerItemsSlotId = "filler",
  minWinningDistancePercent = 0.3,
  minInfosRequiredPercent = 0.66, // ~20/30 infos
  allowFakeInfos = false,
  strict = true,
  startingItems
}) {
  const prng = makePRNG(seed);

  // Validate input
  if (!paczkomatData || !Array.isArray(paczkomatData.layout)) {
    return { success: false, reason: "paczkomatData.layout is required." };
  }
  const { layout, texture } = paczkomatData;

  // Layout -> lockers
  const lockers = parseLayoutToLockers(layout);
  if (!lockers.length) return { success: false, reason: "No lockers parsed from layout." };

  // Types assignment and minimum FULL
  assignLockerTypes(prng, lockers, fillPercent, bombPercent, 2);
  const fullCount = lockers.filter(l => l.type === LOCKER_TYPES.FULL).length;
  if (fullCount < 1) return { success: false, reason: "No FULL lockers available after assignment." };

  // Global unique locker numbers
  const resInitNumbers = ensureGlobalUniqueLockerNumbers(prng, lockers);
  if (!resInitNumbers.ok) return { success: false, reason: resInitNumbers.reason };

  // Graph
  const { graphLockers, startNodeId, loopOrder } = buildGraph(prng, lockers);
  const graphStartLockerId = startNodeId;

  // Puzzles (easy on source, hard on target)
  const puzzles = generateGraphPuzzles(prng, graphLockers);

  // Revalidate global uniqueness (after easy puzzle numbers)
  const resValidateNumbers = revalidateGlobalLockerNumbers(lockers);
  if (!resValidateNumbers.ok) return { success: false, reason: resValidateNumbers.reason };

  // Packages
  const pkgRes = generatePackages(prng, lockers);
  if (!pkgRes.ok) return { success: false, reason: pkgRes.reason };
  const packages = pkgRes.packages;

  // Winning selection
  const winningPackageId = pickWinningPackage(prng, lockers, loopOrder, startNodeId, minWinningDistancePercent);
  if (!winningPackageId) return { success: false, reason: "Failed to select a winning package." };

  // Mark internal metadata
  const winPkgObj = packages.find(p => p.id === winningPackageId);
  if (winPkgObj) winPkgObj._meta.isWinning = true;

  // Build packageInfos only for requested types
  const packageInfos = buildPackageInfos(prng, lockers, packages, winningPackageId, requestedPackageInfos);

  // Items distribution with constraints and threshold
  const itemRes = generateItems(prng, lockers, packages, {
    requestedItems,
    requestedPackageInfos,
    packageInfosSlotId,
    fillerItemsSlotId,
    startNodeId,
    loopOrder,
    winningPackageId,
    packageInfos,
    allowFakeInfos,
    minInfosRequiredPercent,
    strict,
  });
  if (!itemRes.ok) return { success: false, reason: itemRes.reason };
  const items = itemRes.items;

  // Strict cap: assert max two pieces per package were respected
  if (strict) {
    for (const p of packages) {
      if (p.id === winningPackageId) continue;
      if ((p.lootIds || []).length > 2) {
        return { success: false, reason: `Package ${p.id} exceeds max content cap (2).` };
      }
    }
  }

  // Finalize lockers: strip graph fields; EMPTY/BOMB cleaned
  for (const l of lockers) {
    if (l.type !== LOCKER_TYPES.FULL) {
      l.packageID = null;
      l.openCodes = [];
      l.puzzleIDs = [];
    }
  }
  const finalLockers = lockers.map(({ edgeOut, edgeInCount, loopIndex, ...rest }) => ({ ...rest }));

  // Unified round
  const round = {
    seed,
    paczkomatData: { layout, texture },
    lockers: finalLockers,
    puzzles,
    packages,
    items,
    startingItems,
    winningPackageId,
    packageInfos,
    graphStartLockerId,
    meta: { infosRequired: itemRes.meta.infosRequired, fakeInfosAdded: !!allowFakeInfos },
  };

  return { success: true, round };
}
