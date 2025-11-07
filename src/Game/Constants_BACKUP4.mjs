// Size normalization
const SIZE_MAP = { 1: "S", 2: "M", 4: "L", s: "S", m: "M", l: "L", S: "S", M: "M", L: "L" };
const LOCKER_TYPES = { EMPTY: "empty", FULL: "full", BOMB: "bomb" };

// Weighted pools (wages)
const SHAPES_POOL = [
  { value: "box", weight: 5 },
  { value: "wrapped", weight: 2 },
  { value: "envelope", weight: 3 },
];

const MATERIALS_POOL = [
  { value: "cardboard-grey", weight: 4 },
  { value: "cardboard-white", weight: 4 },
  { value: "paper-grey", weight: 1 },
  { value: "paper-white", weight: 1 },
  { value: "stretchfilm", weight: 3 },
  { value: "bubblewrap", weight: 2 },
];

const TAPE_COLORS_POOL = [
  { value: "transparent", weight: 5 },
  { value: "white", weight: 1 },
  { value: "brown", weight: 3 },
];

const COURIER_REGIONS_POOL = [
  { value: "G09", weight: 3 },
  { value: "F12", weight: 3 },
  { value: "H18", weight: 4 },
  { value: "C23", weight: 2 },
  { value: "G27", weight: 2 },
];

const DEST_POINTS_POOL = [
  { value: "PL/WAW1", weight: 4 },
  { value: "PL/GD3", weight: 4 },
  { value: "PL/KRK4", weight: 3 },
  { value: "PL/POZ2", weight: 3 },
  { value: "PL/LOD5", weight: 2 },
];

const SENDERS_POOL = [
  { value: "Firma Żydzik-Gas", weight: 3 },
  { value: "Pol-Miedź Trans", weight: 3 },
  { value: "Kantor Logistics", weight: 2 },
  { value: "Jaruzel IT", weight: 2 },
  { value: "CPK", weight: 2 },
];

const RECIPIENT_CODES_POOL = [
  { value: "GDY68M", weight: 3 },
  { value: "HGH923", weight: 3 },
  { value: "WAW333", weight: 3 },
  { value: "KRK118", weight: 2 },
  { value: "POZ571", weight: 2 },
  { value: "LOD449", weight: 2 },
];

const STREET_POOL = ["Cwertyka", "Łączna", "Północna", "Wiśniowa", "Zakole", "Klonowa", "Letnia"];
const CITY_POOL = ["Gdynia", "Warszawa", "Kraków", "Poznań", "Uć", "Lublin"];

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

// Item rules: minDistancePercent/maxDistancePercent of loop length
const Items = {
  crowbar: { rules: { minDistancePercent: 0.1, maxDistancePercent: 0.3 } },
  barcodeReader: { rules: { minDistancePercent: 0.1, maxDistancePercent: 0.9 } },
  squareCodeReader: { rules: { minDistancePercent: 0.1, maxDistancePercent: 1 } },
  weightScale: { rules: { minDistancePercent: 0.3, maxDistancePercent: 0.8 } },
  packageInfo: { rules: { minDistancePercent: 0.0, maxDistancePercent: 1.0 } },
  fillerItem: { rules: { minDistancePercent: 0.0, maxDistancePercent: 1.0 } },
  lockersMap: { rules: { minDistancePercent: 0.3, maxDistancePercent: 0.6 } },
};

const ITEM_TYPES = Object.keys(Items);

// Weighted restrictions: undefined => multiplier 1
const RESTRICTIONS = {
  shape: {
    envelope: {
      booleans: {
        fragile: 0,       // disallow being fragile
        thisSideUp: 0,    // disallow orientation
        keepDry: 0,       // disallow keep-dry
      },
      materialWeights: { stretchfilm: 0.5, plastic: 0.8 }, // others default to 1
      tapeWeights: { transparent: 1.2 },
    },
    box: {
      booleans: { fragile: 1.1, thisSideUp: 1.0, keepDry: 1.0 },
    },
    wrapped: {
      materialWeights: { bubblewrap: 1.3, stretchfilm: 1.2 },
    },
  },
  size: {
    L: { materialWeights: { "cardboard-brown": 1.2, bubblewrap: 1.1 } },
    S: { materialWeights: { "cardboard-grey": 1.1, stretchfilm: 1.2 } },
  },
};

// Package info strings
const PACKAGE_INFO_STRINGS = {
  size: { S: "twoja paczka jest gabarytu A", M: "twoja paczka jest gabarytu B", L: "twoja paczka jest gabarytu C" },
  shape: { box: "twoja paczka jest pudełkiem", wrapped: "twoja paczka jest zawinięta", envelope: "twoja paczka jest kopertą" },
  weight: { S: "twoja paczka waży od 3 do 7 kg", M: "twoja paczka waży od 7 do 15 kg", L: "twoja paczka waży od 10 do 25 kg" },
  material: { "cardboard-grey":"szary karton", stretchfilm:"paczka owinięta folią stretch", "cardboard-white":"jasna tektura falista", "paper-white":"biały papier", "cardboard-grey":"szary papier", bubblewrap:"owinięta folią bąbelkową" },
  tapeColor: { transparent:"przezroczysta taśma", white:"biała taśma", brown:"brązowa taśma" },
  fragile: { true:"ostrożnie, delikatna zawartość", false:"bez oznaczeń delikatności" },
  thisSideUp: { true:"transportuj pionowo", false:"brak oznaczenia orientacji" },
  keepDry: { true:"chronić przed wilgocią", false:"brak wskazania ochrony przed wilgocią" },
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

const PACKAGE_INFO_TYPES = [
    "size",
    "shape",
    "weight",
    "material",
    "tapeColor",
    "fragile",
    "thisSideUp",
    "keepDry",
    "courierRegion",
    "destinationCountry",
    "destinationPoint",
    "senderName",
    "senderSurname",
    "recipient",
    "recipientAddressLine1",
    "recipientAddressLine2",
    "phoneNumberPart1",
    "phoneNumberPart2",
    "phoneNumberPart3",
    "numberPart1",
    "numberPart2",
    "numberPart3",
    "suffixPart",
    "barcodePart1",
    "barcodePart2",
    "squareCode1",
    "squarecode2",
    "remarks",
    "locationVertical",
    "locationHorizontal"
]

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
    STREET_POOL,
    CITY_POOL,
    REMARKS_POOL,
    FILLER_VARIANTS_POOL,
    Items,
    ITEM_TYPES,
    RESTRICTIONS,
    PACKAGE_INFO_STRINGS,
    PACKAGE_INFO_TYPES
};