// prng.mjs — deterministic seeded PRNG and small utilities

export function makePRNG(seedInput) {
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
  const floatFixed = (min, max, decimals = 1) =>
    Number((min + (max - min) * next()).toFixed(decimals));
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

export function makeIdFactory(prefix = "") {
  let c = 1;
  return () => prefix + String(c++);
}

export function percentageToSteps(percent, length) {
  const p = Math.max(0, Math.min(1, percent));
  return Math.floor(p * length);
}

export function makeNumberSeries(prng, count, totalDigits, sharedPrefixDigits = 4, sharedSuffixDigits = 3) {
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
