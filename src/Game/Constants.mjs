// Size normalization
const SIZE_MAP = { 1: "S", 2: "M", 4: "L", s: "S", m: "M", l: "L", S: "S", M: "M", L: "L" };
const LOCKER_TYPES = { EMPTY: "empty", FULL: "full", BOMB: "bomb" };

// Provided pools that must not change (materials/tapes/shapes)
const MATERIALS_POOL = [
  { value: "cardboard-grey", weight: 4 },
  { value: "cardboard-white", weight: 3 },
  { value: "paper-grey", weight: 3 },
  { value: "paper-white", weight: 2 },
  { value: "stretchfilm", weight: 3 },
  { value: "bubblewrap", weight: 2 },
];

const TAPE_COLORS_POOL = [
  { value: "transparent", weight: 5 },
  { value: "white", weight: 3 },
  { value: "brown", weight: 3 },
];

const SHAPES_POOL = [
  { value: "box", weight: 5 },
  { value: "wrapped", weight: 3 },
  { value: "envelope", weight: 3 },
];

// Other pools with interesting data
const SENDERS_POOL = [
  { value: "EuroPack", weight: 3 },
  { value: "Baltic Freight", weight: 3 },
  { value: "TransPol", weight: 3 },
  { value: "Apex Logistics", weight: 2 },
  { value: "GlobalTrade", weight: 2 },
];

const RECIPIENT_CODES_POOL = [
  { value: "WAW333", weight: 3 },
  { value: "KRK118", weight: 3 },
  { value: "POZ571", weight: 3 },
  { value: "LOD449", weight: 2 },
  { value: "GDA777", weight: 2 },
];

const COURIER_REGIONS_POOL = [
  { value: "G09", weight: 3 },
  { value: "G12", weight: 3 },
  { value: "G18", weight: 4 },
  { value: "G23", weight: 2 },
  { value: "G27", weight: 2 },
];

const DEST_COUNTRIES_POOL = [
  { value: "PL", weight: 4 },
  { value: "DE", weight: 3 },
  { value: "FR", weight: 3 },
  { value: "ES", weight: 2 },
  { value: "IT", weight: 2 },
  { value: "CZ", weight: 2 },
];

const DEST_POINTS_POOL = [
  { value: "WAW1", weight: 4 },
  { value: "GD3", weight: 4 },
  { value: "KRK4", weight: 3 },
  { value: "POZ2", weight: 3 },
  { value: "LOD5", weight: 2 },
];

const POSTAL_CODES_POOL = [
  { value: "00-001", weight: 3 },
  { value: "30-002", weight: 3 },
  { value: "50-123", weight: 3 },
  { value: "80-456", weight: 3 },
  { value: "90-789", weight: 2 },
];

const CITIES_POOL = [
  { value: "Warszawa", weight: 4 },
  { value: "Kraków", weight: 3 },
  { value: "Poznań", weight: 3 },
  { value: "Gdańsk", weight: 3 },
  { value: "Łódź", weight: 2 },
  { value: "Berlin", weight: 2 },
  { value: "Praga", weight: 2 },
  { value: "Paryż", weight: 2 },
];

const STREETS_POOL = [
  { value: "Leśna", weight: 3 },
  { value: "Klonowa", weight: 3 },
  { value: "Letnia", weight: 3 },
  { value: "Północna", weight: 3 },
  { value: "Zakole", weight: 2 },
  { value: "Aleje Jerozolimskie", weight: 2 },
]; 

const REMARKS_POOL = [
  { value: null, weight: 6 },
  { value: "fragile", weight: 2 },
  { value: "priority", weight: 2 },
  { value: "oversize", weight: 2 },
];

const FILLER_VARIANTS_POOL = [
  { value: "0", weight: 3 },
  { value: "1", weight: 3 },
  { value: "2", weight: 2 },
  { value: "3", weight: 2 },
  { value: "4", weight: 2 },
];

// Items available
const ITEMS_TYPES = ["crowbar", "barcodeReader", "squareCodeReader", "weightScale", "packageInfo", "fillerItem", "lockersMap"];

// Item rules: distances as percent of loop length
const ItemsRules = {
  crowbar: { minDistancePercent: 0.2, maxDistancePercent: 0.7 },
  barcodeReader: { minDistancePercent: 0.1, maxDistancePercent: 0.6 },
  squareCodeReader: { minDistancePercent: 0.1, maxDistancePercent: 0.6 },
  weightScale: { minDistancePercent: 0.3, maxDistancePercent: 0.8 },
  packageInfo: { minDistancePercent: 0.0, maxDistancePercent: 1.0 },
  fillerItem: { minDistancePercent: 0.0, maxDistancePercent: 1.0 },
  lockersMap: { minDistancePercent: 0.0, maxDistancePercent: 0.5 },
};

// Weighted restrictions: undefined => multiplier 1
const RESTRICTIONS = {
  shape: {
    envelope: {
      booleans: { fragile: 0, thisSideUp: 0, keepDry: 0 },
      materialWeights: { stretchfilm: 0.5, bubblewrap: 0.8 },
      tapeWeights: { transparent: 1.2 },
    },
    box: { booleans: { fragile: 1.1, thisSideUp: 1.0, keepDry: 1.0 } },
    wrapped: { materialWeights: { stretchfilm: 1.3, bubblewrap: 1.2 } },
  },
  size: {
    L: { materialWeights: { "cardboard-grey": 1.1, "cardboard-white": 1.1, bubblewrap: 1.1 } },
    S: { materialWeights: { "paper-grey": 1.2, "paper-white": 1.2, stretchfilm: 1.1 } },
  },
};

// Info catalog (30 possible infos)
const INFO_TYPES = [
  "size","shape","weightBand","material","tapeColor","fragile","thisSideUp","keepDry",
  "courierRegion","destinationCountry","destinationPoint","sender","recipient",
  "postalCode","city","street",
  "phoneNumberPart1","phoneNumberPart2","phoneNumberPart3",
  "numberPart1","numberPart2","numberPart3",
  "suffixPart","barcodePart1","barcodePart2","squareCodePart1","squareCodePart2",
  "remarks","locationVertical","locationHorizontal",
];

const PACZKOMAT_VARIANTS = [
    {
      layout: [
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
      ],
      textures: ["/paczkomat/paczkomattexture-1.png", "/paczkomat/paczkomattexture-2.png"],
      detailDesign: 1
    },
    {
      layout: [
        [4, 2, 2, 2, 2, 2, 2, 2],
        [4, 2, 2, 2, 2, 2, 2, 2],
        [4, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2],
        [4, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 4],
        [4, 1, 1, "controlPanel", 1, 1, 1, 4],
        [4, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2],
        [4, 2, 2, 2, 2, 2, 2, 2],
        [4, 2, 2, 2, 2, 2, 2, 2]
      ],
      textures: ["/paczkomat/paczkomattexture-2.png"],
      detailDesign: 2
    }
  ];

export { 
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
    // PACKAGE_INFO_STRINGS,
    INFO_TYPES,
    DEST_COUNTRIES_POOL,
    STREETS_POOL,
    CITIES_POOL,
    POSTAL_CODES_POOL
};