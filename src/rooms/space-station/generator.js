/**
 * Deterministic seeded puzzle generator for Space Station: Helios-9.
 * Features 6 chained rooms with hybrid parallel tracks (A & B -> Finale C -> Key),
 * verified unique solutions, cross-room Notebook continuity, and zero traitors.
 */

import { createRng, pick, randInt, shuffle } from '../../core/prng.js';

export const ROOM_ORDER = ['power', 'radio', 'air', 'stars', 'computer', 'launchbay'];

export const FUSE_COLORS = [
  { id: 'RED', label: 'Red', cls: 'wire-red', hex: '#ef5350' },
  { id: 'BLUE', label: 'Blue', cls: 'wire-blue', hex: '#3b9eff' },
  { id: 'GREEN', label: 'Green', cls: 'wire-green', hex: '#2ec47a' },
  { id: 'YELLOW', label: 'Yellow', cls: 'wire-yellow', hex: '#f0b232' },
];

export const WIRE_COLORS = FUSE_COLORS;

export const PLANTS = [
  { id: 'FERN', name: 'Moon Fern' },
  { id: 'ORCHID', name: 'Star Orchid' },
  { id: 'CACTUS', name: 'Solar Cactus' },
];

export const LIGHT_LEVELS = ['Shade', 'Dappled', 'Bright'];
export const WATER_LEVELS = ['Low', 'Medium', 'High'];
export const WARMTH_LEVELS = ['Cool', 'Mild', 'Warm'];

export const BLOOM_COLORS = [
  { id: 'CORAL', label: 'Coral', hex: '#ff6b6b' },
  { id: 'GOLD', label: 'Gold', hex: '#f0b232' },
  { id: 'VIOLET', label: 'Violet', hex: '#a87ffb' },
  { id: 'CYAN', label: 'Cyan', hex: '#26c6da' },
];

export const STAR_GRID_SIZE = 6;

const LANDMARKS = [
  'NORTH DOME',
  'SOLAR PIER',
  'COMET BAY',
  'CRATER DECK',
  'ORBIT GATE',
  'NOVA RIDGE',
];

const TIMELINE_CODES = ['HALO', 'NOVA', 'SOLA', 'STAR', 'AERO', 'LUNA', 'BOLT', 'ECHO'];

const EVENT_META = {
  power: { id: 'power', title: 'Main Fuse Surge', roomName: 'Power Room' },
  radio: { id: 'radio', title: 'Radar Dish Drift', roomName: 'Radio Room' },
  air: { id: 'air', title: 'Greenhouse Chill', roomName: 'Air & Garden' },
  stars: { id: 'stars', title: 'Dome Lens Flip', roomName: 'Star Room' },
};

const STAR_NAMES = [
  'Vega',
  'Polaris',
  'Sirius',
  'Orion',
  'Lyra',
  'Nova',
  'Draco',
  'Atlas',
  'Comet',
  'Halo',
  'Astra',
  'Solis',
  'Pulse',
  'Beacon',
  'Spark',
  'Prism',
];

const MYTH_SYMBOLS = ['The Lantern', 'The Crown', 'The Wing', 'The Spear'];

const CONSTELLATION_BLUEPRINTS = [
  {
    name: 'Dipper',
    path: [
      [1, 2],
      [2, 2],
      [2, 3],
      [3, 3],
    ],
    target: [5, 3],
    pointerDesc: 'east across the dome',
  },
  {
    name: 'Crown',
    path: [
      [2, 1],
      [3, 2],
      [4, 1],
      [4, 3],
    ],
    target: [4, 5],
    pointerDesc: 'straight south across the dome',
  },
  {
    name: 'Kite',
    path: [
      [6, 2],
      [5, 1],
      [5, 4],
      [4, 4],
    ],
    target: [2, 4],
    pointerDesc: 'west across the dome',
  },
  {
    name: 'Torch',
    path: [
      [2, 6],
      [3, 5],
      [5, 5],
      [5, 4],
    ],
    target: [5, 2],
    pointerDesc: 'straight north across the dome',
  },
];

const MASCOTS = [
  {
    id: 'LUNA',
    name: 'Luna',
    species: 'Cat',
    fur: 'Silver',
    trait: 'naps on warm keyboards',
  },
  {
    id: 'MILO',
    name: 'Milo',
    species: 'Dog',
    fur: 'Golden',
    trait: 'chases floating treats',
  },
  {
    id: 'NOVA',
    name: 'Nova',
    species: 'Hamster',
    fur: 'Snow White',
    trait: 'runs on a zero-G wheel',
  },
  {
    id: 'PIPA',
    name: 'Pipa',
    species: 'Parrot',
    fur: 'Emerald',
    trait: 'echoes SOL status chimes',
  },
];

const PAD_BADGES = ['SUN', 'STAR', 'MOON', 'COMET'];

function colorLabel(id) {
  return FUSE_COLORS.find((c) => c.id === id)?.label || id;
}

function getAllPermutations(items) {
  if (items.length <= 1) return [items];
  const out = [];
  for (let i = 0; i < items.length; i++) {
    const head = items[i];
    const rest = [...items.slice(0, i), ...items.slice(i + 1)];
    for (const tail of getAllPermutations(rest)) {
      out.push([head, ...tail]);
    }
  }
  return out;
}

const COLOR_PERMS_4 = getAllPermutations(FUSE_COLORS.map((c) => c.id));

function generatePowerLogClues(rng, row1Order) {
  const candidates = [];

  // Adjacent right-of clues (strong, intuitive)
  for (let i = 0; i < 3; i++) {
    const left = row1Order[i];
    const right = row1Order[i + 1];
    candidates.push({
      kind: 'adj',
      text: `${colorLabel(right)} sits directly after ${colorLabel(left)}.`,
      test: (p) => p.indexOf(right) === p.indexOf(left) + 1,
    });
  }

  // Relative left-of clues
  for (let i = 0; i < 4; i++) {
    for (let j = i + 2; j < 4; j++) {
      const earlier = row1Order[i];
      const later = row1Order[j];
      candidates.push({
        kind: 'order',
        text: `${colorLabel(earlier)} goes somewhere before ${colorLabel(later)}.`,
        test: (p) => p.indexOf(earlier) < p.indexOf(later),
      });
    }
  }

  // Slot exclusion clues
  for (let i = 0; i < 4; i++) {
    const cid = row1Order[i];
    for (let wrongSlot = 0; wrongSlot < 4; wrongSlot++) {
      if (wrongSlot === i) continue;
      candidates.push({
        kind: 'not',
        text: `${colorLabel(cid)} is NOT in Slot ${wrongSlot + 1}.`,
        test: (p) => p[wrongSlot] !== cid,
      });
    }
  }

  // Direct anchor clues (last resort / single anchor)
  for (let i = 0; i < 4; i++) {
    const cid = row1Order[i];
    candidates.push({
      kind: 'anchor',
      text: `Slot ${i + 1} holds ${colorLabel(cid)}.`,
      test: (p) => p[i] === cid,
    });
  }

  const nonAnchor = shuffle(
    rng,
    candidates.filter((c) => c.kind !== 'anchor'),
  );
  const anchors = shuffle(
    rng,
    candidates.filter((c) => c.kind === 'anchor'),
  );
  const ordered = [...nonAnchor, ...anchors];

  // Try picking 4 clues (2 wall, 2 mechanic) where wall alone >1 match, all 4 === 1 match
  const limit = Math.min(ordered.length, 18);
  for (let a = 0; a < limit; a++) {
    for (let b = a + 1; b < limit; b++) {
      const wall = [ordered[a], ordered[b]];
      const wallMatches = COLOR_PERMS_4.filter((p) => wall.every((c) => c.test(p)));
      if (wallMatches.length <= 1) continue;

      for (let c = 0; c < limit; c++) {
        if (c === a || c === b) continue;
        for (let d = c + 1; d < limit; d++) {
          if (d === a || d === b) continue;
          const allFour = [ordered[a], ordered[b], ordered[c], ordered[d]];
          const matches = wallMatches.filter((p) => ordered[c].test(p) && ordered[d].test(p));
          if (matches.length === 1 && matches[0].every((val, idx) => val === row1Order[idx])) {
            return {
              wallClues: [ordered[a].text, ordered[b].text],
              mechanicClues: [ordered[c].text, ordered[d].text],
            };
          }
        }
      }
    }
  }

  // Guaranteed fallback using 1 anchor + 3 non-anchors
  return {
    wallClues: [
      `Slot 1 holds ${colorLabel(row1Order[0])}.`,
      `${colorLabel(row1Order[1])} sits directly after ${colorLabel(row1Order[0])}.`,
    ],
    mechanicClues: [
      `${colorLabel(row1Order[2])} goes somewhere before ${colorLabel(row1Order[3])}.`,
      `${colorLabel(row1Order[3])} is NOT in Slot 3.`,
    ],
  };
}

/**
 * Counts valid 4x4 Latin-square completions for a grid of FUSE_COLORS IDs / nulls.
 * Caps count at maxSolutions (default 2) for fast uniqueness checking.
 */
export function countLatinSolutions(grid, maxSolutions = 2) {
  const colorIds = FUSE_COLORS.map((c) => c.id);
  const work = grid.map((row) => [...row]);
  const empties = [];

  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (!work[r][c]) empties.push([r, c]);
    }
  }

  let solutions = 0;

  function isValid(r, c, val) {
    for (let k = 0; k < 4; k++) {
      if (work[r][k] === val) return false;
      if (work[k][c] === val) return false;
    }
    return true;
  }

  function backtrack(idx) {
    if (solutions >= maxSolutions) return;
    if (idx >= empties.length) {
      solutions++;
      return;
    }
    const [r, c] = empties[idx];
    for (const val of colorIds) {
      if (isValid(r, c, val)) {
        work[r][c] = val;
        backtrack(idx + 1);
        work[r][c] = null;
        if (solutions >= maxSolutions) return;
      }
    }
  }

  backtrack(0);
  return solutions;
}

function generatePowerPuzzle(rng, timestamp) {
  const row1Order = shuffle(
    rng,
    FUSE_COLORS.map((c) => c.id),
  );
  const { wallClues, mechanicClues } = generatePowerLogClues(rng, row1Order);

  // Diagonal 4x4 Latin square base (every row, col, main diag, and anti-diag has 0,1,2,3)
  const baseIndices = [
    [0, 1, 2, 3],
    [2, 3, 0, 1],
    [3, 2, 1, 0],
    [1, 0, 3, 2],
  ];
  const solutionGrid = baseIndices.map((row) => row.map((idx) => row1Order[idx]));

  const useAntiDiag = randInt(rng, 0, 1) === 1;
  const shiftTail = randInt(rng, 0, 1) === 1;
  const diagCells = useAntiDiag
    ? shiftTail
      ? [
          [1, 2],
          [2, 1],
          [3, 0],
        ]
      : [
          [0, 3],
          [1, 2],
          [2, 1],
        ]
    : shiftTail
      ? [
          [1, 1],
          [2, 2],
          [3, 3],
        ]
      : [
          [0, 0],
          [1, 1],
          [2, 2],
        ];

  // Start with Row 0 fixed + Rows 1..3 filled, then carve out empty cells while keeping unique solution
  const prefilledGrid = solutionGrid.map((row, r) => (r === 0 ? [null, null, null, null] : [...row]));
  const testGrid = solutionGrid.map((row) => [...row]);

  const diagSet = new Set(diagCells.map(([r, c]) => `${r},${c}`));
  const lowerDiag = [];
  const lowerOther = [];
  for (let r = 1; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (diagSet.has(`${r},${c}`)) lowerDiag.push([r, c]);
      else lowerOther.push([r, c]);
    }
  }

  const removalOrder = [...shuffle(rng, lowerDiag), ...shuffle(rng, lowerOther)];
  let remainingGivens = 12;

  for (const [r, c] of removalOrder) {
    if (remainingGivens <= 5) break;
    const saved = testGrid[r][c];
    testGrid[r][c] = null;
    if (countLatinSolutions(testGrid, 2) === 1) {
      prefilledGrid[r][c] = null;
      remainingGivens--;
    } else {
      testGrid[r][c] = saved;
    }
  }

  const digits = shuffle(rng, [1, 2, 3, 4]);
  const colorToDigit = {};
  FUSE_COLORS.forEach((c, i) => {
    colorToDigit[c.id] = digits[i];
  });

  const breakerSequence = diagCells.map(([r, c]) => colorToDigit[solutionGrid[r][c]]);
  const masterSwitch = randInt(rng, 0, 1) === 0 ? 'UP' : 'DOWN';

  return {
    timestamp,
    firstColor: row1Order[0],
    row1Order,
    wallClues,
    mechanicClues,
    solutionGrid,
    prefilledGrid,
    diagCells,
    colorToDigit,
    breakerSequence,
    masterSwitch,
    keyName: 'Radio Room Keycard',
  };
}

/**
 * Computes 0..100 signal clarity for Radio Static Hunt.
 * Forgivingly locks at 100 within +/-0.5 MHz of targetFreq; decoy peaks at ~62%.
 */
export function computeSignalClarity(freq, targetFreq, decoyFreq) {
  const f = Number(freq);
  const dT = Math.abs(f - targetFreq);
  if (dT <= 0.5) return 100;
  const dD = Math.abs(f - decoyFreq);
  const mainPeak = 95 * Math.exp(-(dT * dT) / 4.5);
  const echoPeak = 62 * Math.exp(-(dD * dD) / 5.0);
  return Math.min(99, Math.max(6, Math.round(Math.max(mainPeak, echoPeak))));
}

function scrambleText(text, ruleType) {
  if (ruleType === 'REVERSE') {
    return text
      .split(' ')
      .map((w) => w.split('').reverse().join(''))
      .join(' ');
  }
  if (ruleType === 'STATIC_X') {
    return text
      .split(' ')
      .map((w) => w.split('').join('X'))
      .join(' ');
  }
  // SHIFT_1: shift A-Z forward by +1 (so decoding slides 1 step back)
  return text
    .split('')
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) {
        return String.fromCharCode(((code - 65 + 1) % 26) + 65);
      }
      return ch;
    })
    .join('');
}

function generateRadioPuzzle(rng, timestamp) {
  const freqChoices = [];
  for (let f = 90.0; f <= 106.0; f += 0.5) {
    freqChoices.push(Number(f.toFixed(1)));
  }
  const targetFreq = pick(rng, freqChoices);
  const decoyChoices = [];
  for (let f = 88.5; f <= 107.5; f += 0.5) {
    const val = Number(f.toFixed(1));
    if (Math.abs(val - targetFreq) >= 5.0) decoyChoices.push(val);
  }
  const decoyFreq = pick(rng, decoyChoices);

  const bands = [
    { id: 'LOW', label: '88.0 – 94.0 MHz', min: 88.0, max: 94.0 },
    { id: 'MID', label: '94.5 – 101.0 MHz', min: 94.5, max: 101.0 },
    { id: 'HIGH', label: '101.5 – 108.0 MHz', min: 101.5, max: 108.0 },
  ];
  const ruleDefs = shuffle(rng, [
    {
      type: 'REVERSE',
      title: 'Backwards Words',
      hint: 'Each word is spelled backwards. Read each word right-to-left!',
    },
    {
      type: 'STATIC_X',
      title: 'Static X Filter',
      hint: 'Solar static added the letter X between real letters. Cross out every X!',
    },
    {
      type: 'SHIFT_1',
      title: '1-Step Letter Slide',
      hint: 'Each letter slid 1 step forward (A→B). Slide each letter 1 step BACK (B→A, A→Z)!',
    },
  ]);

  const bandRules = bands.map((b, idx) => ({
    ...b,
    ruleType: ruleDefs[idx].type,
    ruleTitle: ruleDefs[idx].title,
    ruleHint: ruleDefs[idx].hint,
  }));

  const activeBand =
    bandRules.find((b) => targetFreq >= b.min && targetFreq <= b.max) || bandRules[1];

  const shuffledLandmarks = shuffle(rng, LANDMARKS);
  const landmark = shuffledLandmarks[0];
  const garbledText = scrambleText(landmark, activeBand.ruleType);

  // Signal Triangulation on 6x6 grid (col: 1..6, row: 1..6)
  const tx = randInt(rng, 2, 5);
  const ty = randInt(rng, 2, 5);

  const postAlpha = {
    id: 'alpha',
    name: 'Post Alpha',
    col: 1,
    row: ty,
    dx: 1,
    dy: 0,
    dirLabel: 'Due East (→)',
  };

  const postBeta = {
    id: 'beta',
    name: 'Post Beta',
    col: tx,
    row: 6,
    dx: 0,
    dy: -1,
    dirLabel: 'Due North (↑)',
  };

  const diagDirs = shuffle(rng, [
    { dx: 1, dy: 1, dirLabel: 'South-East (↘)' },
    { dx: -1, dy: 1, dirLabel: 'South-West (↙)' },
    { dx: 1, dy: -1, dirLabel: 'North-East (↗)' },
    { dx: -1, dy: -1, dirLabel: 'North-West (↖)' },
  ]);

  let postGamma = null;
  for (const d of diagDirs) {
    for (let k = 2; k <= 4; k++) {
      const gx = tx - k * d.dx;
      const gy = ty - k * d.dy;
      if (
        gx >= 1 &&
        gx <= 6 &&
        gy >= 1 &&
        gy <= 6 &&
        !(gx === postAlpha.col && gy === postAlpha.row) &&
        !(gx === postBeta.col && gy === postBeta.row)
      ) {
        postGamma = {
          id: 'gamma',
          name: 'Post Gamma',
          col: gx,
          row: gy,
          dx: d.dx,
          dy: d.dy,
          dirLabel: d.dirLabel,
        };
        break;
      }
    }
    if (postGamma) break;
  }

  // Fallback for safety if k=1 is needed
  if (!postGamma) {
    for (const d of diagDirs) {
      const gx = tx - d.dx;
      const gy = ty - d.dy;
      if (
        gx >= 1 &&
        gx <= 6 &&
        gy >= 1 &&
        gy <= 6 &&
        !(gx === postAlpha.col && gy === postAlpha.row) &&
        !(gx === postBeta.col && gy === postBeta.row)
      ) {
        postGamma = {
          id: 'gamma',
          name: 'Post Gamma',
          col: gx,
          row: gy,
          dx: d.dx,
          dy: d.dy,
          dirLabel: d.dirLabel,
        };
        break;
      }
    }
  }

  const targetQuad = `${ty <= 3 ? 'N' : 'S'}${tx <= 3 ? 'W' : 'E'}`;
  const quadNames = ['NW', 'NE', 'SW', 'SE'];
  const quadrantLandmarks = {};
  let decoyLmIdx = 1;
  for (const q of quadNames) {
    if (q === targetQuad) {
      quadrantLandmarks[q] = landmark;
    } else {
      quadrantLandmarks[q] = shuffledLandmarks[decoyLmIdx++];
    }
  }

  const usedCh = new Set();
  const cellChannels = {};
  for (let r = 1; r <= 6; r++) {
    for (let c = 1; c <= 6; c++) {
      let code;
      do {
        code = `CH-${randInt(rng, 11, 98)}`;
      } while (usedCh.has(code));
      usedCh.add(code);
      cellChannels[`${c},${r}`] = code;
    }
  }
  const rescueChannel = cellChannels[`${tx},${ty}`];

  return {
    timestamp,
    targetFreq,
    decoyFreq,
    bandRules,
    activeBandLabel: activeBand.label,
    scrambleType: activeBand.ruleType,
    scrambleTitle: activeBand.ruleTitle,
    landmark,
    garbledText,
    targetCoord: { col: tx, row: ty },
    rescueChannel,
    quadrantLandmarks,
    posts: {
      alpha: postAlpha,
      beta: postBeta,
      gamma: postGamma,
    },
    cellChannels,
    keyName: 'Garden Hatch Code',
  };
}

/**
 * Exhaustive solver over all 216 (3!^3) plant attribute assignments.
 * Each clue object can carry `test(assign)` or be compiled from descriptor.
 */
export function solveGardenClues(clues) {
  const lightPerms = getAllPermutations(LIGHT_LEVELS);
  const waterPerms = getAllPermutations(WATER_LEVELS);
  const warmthPerms = getAllPermutations(WARMTH_LEVELS);
  const valid = [];

  for (const lp of lightPerms) {
    for (const wp of waterPerms) {
      for (const tp of warmthPerms) {
        const assign = {
          FERN: { light: lp[0], water: wp[0], warmth: tp[0] },
          ORCHID: { light: lp[1], water: wp[1], warmth: tp[1] },
          CACTUS: { light: lp[2], water: wp[2], warmth: tp[2] },
        };
        if (clues.every((cl) => cl.test(assign))) {
          valid.push(assign);
        }
      }
    }
  }
  return valid;
}

function generateAirPuzzle(rng, timestamp) {
  const lp = shuffle(rng, LIGHT_LEVELS);
  const wp = shuffle(rng, WATER_LEVELS);
  const tp = shuffle(rng, WARMTH_LEVELS);

  const targetRecipe = {
    FERN: { light: lp[0], water: wp[0], warmth: tp[0] },
    ORCHID: { light: lp[1], water: wp[1], warmth: tp[1] },
    CACTUS: { light: lp[2], water: wp[2], warmth: tp[2] },
  };

  const pName = (id) => PLANTS.find((p) => p.id === id).name;
  const lightRank = { Shade: 1, Dappled: 2, Bright: 3 };
  const waterRank = { Low: 1, Medium: 2, High: 3 };
  const warmthRank = { Cool: 1, Mild: 2, Warm: 3 };

  const candidates = [];

  // 1. Cross-attribute link clues (fun deduction, never names the plant directly!)
  for (const p of PLANTS) {
    const t = targetRecipe[p.id];
    candidates.push({
      kind: 'cross',
      text: `The plant that needs ${t.light} light drinks ${t.water} water.`,
      test: (a) => Object.values(a).some((v) => v.light === t.light && v.water === t.water),
    });
    candidates.push({
      kind: 'cross',
      text: `The plant kept in ${t.warmth} warmth loves ${t.light} light.`,
      test: (a) => Object.values(a).some((v) => v.warmth === t.warmth && v.light === t.light),
    });
    candidates.push({
      kind: 'cross',
      text: `The plant needing ${t.water} water prefers ${t.warmth} warmth.`,
      test: (a) => Object.values(a).some((v) => v.water === t.water && v.warmth === t.warmth),
    });
  }

  // 2. Plant comparisons
  for (let i = 0; i < PLANTS.length; i++) {
    for (let j = i + 1; j < PLANTS.length; j++) {
      const aId = PLANTS[i].id;
      const bId = PLANTS[j].id;
      const aT = targetRecipe[aId];
      const bT = targetRecipe[bId];

      if (waterRank[aT.water] > waterRank[bT.water]) {
        candidates.push({
          kind: 'cmp',
          text: `${pName(aId)} drinks MORE water than ${pName(bId)}.`,
          test: (a) => waterRank[a[aId].water] > waterRank[a[bId].water],
        });
      } else {
        candidates.push({
          kind: 'cmp',
          text: `${pName(bId)} drinks MORE water than ${pName(aId)}.`,
          test: (a) => waterRank[a[bId].water] > waterRank[a[aId].water],
        });
      }

      if (warmthRank[aT.warmth] > warmthRank[bT.warmth]) {
        candidates.push({
          kind: 'cmp',
          text: `${pName(aId)} likes WARMER air than ${pName(bId)}.`,
          test: (a) => warmthRank[a[aId].warmth] > warmthRank[a[bId].warmth],
        });
      } else {
        candidates.push({
          kind: 'cmp',
          text: `${pName(bId)} likes WARMER air than ${pName(aId)}.`,
          test: (a) => warmthRank[a[bId].warmth] > warmthRank[a[aId].warmth],
        });
      }

      if (lightRank[aT.light] > lightRank[bT.light]) {
        candidates.push({
          kind: 'cmp',
          text: `${pName(aId)} needs BRIGHTER light than ${pName(bId)}.`,
          test: (a) => lightRank[a[aId].light] > lightRank[a[bId].light],
        });
      } else {
        candidates.push({
          kind: 'cmp',
          text: `${pName(bId)} needs BRIGHTER light than ${pName(aId)}.`,
          test: (a) => lightRank[a[bId].light] > lightRank[a[aId].light],
        });
      }
    }
  }

  // 3. Negative plant clues
  for (const p of PLANTS) {
    const t = targetRecipe[p.id];
    for (const lv of LIGHT_LEVELS) {
      if (lv !== t.light) {
        candidates.push({
          kind: 'neg',
          text: `${pName(p.id)} hates ${lv} light.`,
          test: (a) => a[p.id].light !== lv,
        });
      }
    }
    for (const wv of WARMTH_LEVELS) {
      if (wv !== t.warmth) {
        candidates.push({
          kind: 'neg',
          text: `${pName(p.id)} never grows well in ${wv} warmth.`,
          test: (a) => a[p.id].warmth !== wv,
        });
      }
    }
  }

  // 4. Direct anchors (used sparingly if needed)
  const anchors = [];
  for (const p of PLANTS) {
    const t = targetRecipe[p.id];
    anchors.push({
      kind: 'anchor',
      text: `${pName(p.id)} needs ${t.light} light.`,
      test: (a) => a[p.id].light === t.light,
    });
    anchors.push({
      kind: 'anchor',
      text: `${pName(p.id)} drinks ${t.water} water.`,
      test: (a) => a[p.id].water === t.water,
    });
    anchors.push({
      kind: 'anchor',
      text: `${pName(p.id)} thrives in ${t.warmth} air.`,
      test: (a) => a[p.id].warmth === t.warmth,
    });
  }

  const orderedPool = shuffle(rng, candidates);
  let chosen = null;

  // Iteratively sample 6 clues that yield a unique solution across all 216 assignments
  for (let attempt = 0; attempt < 45; attempt++) {
    const sample = shuffle(rng, orderedPool).slice(0, 6);
    if (solveGardenClues(sample.slice(0, 3)).length <= 1) continue;
    if (solveGardenClues(sample).length === 1) {
      chosen = sample;
      break;
    }
  }

  // Deterministic greedy narrowing fallback if random samples didn't hit exact 1
  if (!chosen) {
    const pool = [...orderedPool, ...shuffle(rng, anchors)];
    const picked = [];
    for (const clue of pool) {
      const before = solveGardenClues(picked).length;
      if (before <= 1) break;
      const after = solveGardenClues([...picked, clue]).length;
      if (after < before) {
        picked.push(clue);
      }
    }
    while (picked.length < 6) {
      const extra = pool.find((c) => !picked.includes(c));
      if (!extra) break;
      picked.push(extra);
    }
    chosen = picked.slice(0, 6);
  }

  // Ensure guaranteed uniqueness even in edge case
  if (solveGardenClues(chosen).length !== 1) {
    const fillAnchors = shuffle(rng, anchors);
    while (solveGardenClues(chosen).length !== 1 && fillAnchors.length > 0) {
      chosen.push(fillAnchors.pop());
    }
  }

  const journalClues = [chosen[0].text, chosen[1].text];
  const wallClue = chosen[2].text;
  const plantKeeperClues = [chosen[3].text, chosen[4].text];
  const mechanicClue = chosen[5].text;
  const extraCardClues = chosen.slice(6).map((c) => c.text);

  const mostWaterPlant = PLANTS.find((p) => targetRecipe[p.id].water === 'High').id;
  const warmestPlant = PLANTS.find((p) => targetRecipe[p.id].warmth === 'Warm').id;

  // Finale C: Bloom Pattern
  const palette = shuffle(rng, BLOOM_COLORS);
  const [A, B, C, D] = palette;
  const bloomColors = [A.id, B.id, C.id];
  const family = pick(rng, ['ALTERNATING', 'MIRROR', 'PAIR_CYCLE']);

  let sequence;
  let nextColor;
  let patternName;
  if (family === 'ALTERNATING') {
    sequence = [A.id, B.id, A.id, C.id, A.id, B.id, A.id];
    nextColor = C.id;
    patternName = 'Alternating Anchor (A · B · A · C · A · B · A · ?)';
  } else if (family === 'MIRROR') {
    sequence = [A.id, B.id, C.id, D.id, C.id, B.id];
    nextColor = A.id;
    patternName = 'Mirror Reflection (A · B · C · D · C · B · ?)';
  } else {
    sequence = [A.id, A.id, B.id, B.id, C.id, C.id, A.id, A.id, B.id];
    nextColor = B.id;
    patternName = 'Double-Beat Cycle (A A · B B · C C · A A · B ?)';
  }

  return {
    timestamp,
    targetRecipe,
    journalClues,
    wallClue,
    plantKeeperClues: [...plantKeeperClues, ...extraCardClues],
    mechanicClue,
    mostWaterPlant,
    warmestPlant,
    bloomColors,
    patternFamily: family,
    patternName,
    sequence,
    accessColor: nextColor,
    keyName: 'Star Room Access Colour',
  };
}

function generateStarsPuzzle(rng, timestamp) {
  const blueprint = pick(rng, CONSTELLATION_BLUEPRINTS);
  const pathCoords = blueprint.path;
  const targetCoord = blueprint.target;

  const occupied = new Set([...pathCoords, targetCoord].map(([c, r]) => `${c},${r}`));

  // Keep intermediate cells between last path star and target empty so pointer ray stays unobstructed
  const last = pathCoords[3];
  const dx = Math.sign(targetCoord[0] - last[0]);
  const dy = Math.sign(targetCoord[1] - last[1]);
  const rayBlockers = new Set();
  let cx = last[0] + dx;
  let cy = last[1] + dy;
  while (cx !== targetCoord[0] || cy !== targetCoord[1]) {
    rayBlockers.add(`${cx},${cy}`);
    cx += dx;
    cy += dy;
  }

  const freeCells = [];
  for (let r = 1; r <= STAR_GRID_SIZE; r++) {
    for (let c = 1; c <= STAR_GRID_SIZE; c++) {
      const k = `${c},${r}`;
      if (!occupied.has(k) && !rayBlockers.has(k)) {
        freeCells.push([c, r]);
      }
    }
  }
  const decoyCoords = shuffle(rng, freeCells).slice(0, 9);
  const allCoords = [...pathCoords, targetCoord, ...decoyCoords];
  const names = shuffle(rng, STAR_NAMES);

  const stars = allCoords.map(([col, row], idx) => ({
    id: `STAR_${idx + 1}`,
    name: names[idx],
    col,
    row,
  }));

  const targetPathIds = stars.slice(0, 4).map((s) => s.id);
  const targetStar = stars[4];

  const symbols = shuffle(rng, MYTH_SYMBOLS);
  const mythMap = symbols.map((sym, idx) => ({
    symbol: sym,
    starId: stars[idx].id,
    starName: stars[idx].name,
  }));

  const mythLines = [
    `1. Begin your voyage at ${mythMap[0].symbol}.`,
    `2. Chart a course to ${mythMap[1].symbol}.`,
    `3. Turn sharply toward ${mythMap[2].symbol}.`,
    `4. Aim ${mythMap[3].symbol} ${blueprint.pointerDesc} to reveal the hidden star!`,
  ];

  const axisChoice = pick(rng, [
    {
      id: 'HORIZONTAL',
      label: 'Horizontal (Left ↔ Right)',
      diagram: 'Flip across the center vertical line (Col becomes 7 − Col, Row stays same).',
    },
    {
      id: 'VERTICAL',
      label: 'Vertical (Top ↔ Bottom)',
      diagram: 'Flip across the center horizontal line (Row becomes 7 − Row, Col stays same).',
    },
    {
      id: 'BOTH',
      label: '180° Full Flip (Left↔Right & Top↔Bottom)',
      diagram: 'Flip across BOTH center lines (Col → 7 − Col AND Row → 7 − Row).',
    },
  ]);

  const mx = axisChoice.id === 'VERTICAL' ? targetStar.col : 7 - targetStar.col;
  const my = axisChoice.id === 'HORIZONTAL' ? targetStar.row : 7 - targetStar.row;
  const passcode = `${mx}${my}`;

  return {
    timestamp,
    shapeName: blueprint.name,
    stars,
    targetPathIds,
    targetStarId: targetStar.id,
    targetStarName: targetStar.name,
    targetStarCoord: { col: targetStar.col, row: targetStar.row },
    mythMap,
    mythLines,
    mirrorAxis: axisChoice.id,
    mirrorAxisLabel: axisChoice.label,
    mirrorDiagram: axisChoice.diagram,
    mirroredTarget: { col: mx, row: my },
    passcode,
    keyName: 'Main Computer Passcode',
  };
}

function generateComputerPuzzle(rng, timeline, starPasscode) {
  const targetMascot = pick(rng, MASCOTS);

  // Build elimination clues verified to narrow 4 mascots down to exactly 1
  const others = shuffle(
    rng,
    MASCOTS.filter((m) => m.id !== targetMascot.id),
  );
  const mascotClues = {
    console: `Crew Log #1: Our station mascot is NOT ${others[0].name} (${others[0].species}).`,
    mechanic: `Mechanic's Pet Note: The mascot does NOT have ${others[1].fur} fur/feathers.`,
    plant: `Plant Keeper's Note: The mascot is NOT the one that ${others[2].trait}.`,
  };

  const launchDay = randInt(rng, 12, 27);
  const dayOffset = randInt(rng, 2, 6);
  const baseDay = launchDay - dayOffset;

  const consoleDayClue = `Launch Plaque: Helios-9 launched in April, shortly after April ${baseDay}.`;
  const starDayClue = `Star Watcher's Almanac: Launch Day was exactly ${dayOffset} days after April ${baseDay}.`;

  const { timelineOrder, initialTimelineOrder, timeMap, timelineCode, timelineShards } = timeline;
  const events = ['power', 'radio', 'air', 'stars'].map((id) => ({
    ...EVENT_META[id],
    time: timeMap[id],
    shard: timelineShards[id],
  }));

  const firstId = timelineOrder[0];
  const thirdId = timelineOrder[2];
  const fourthId = timelineOrder[3];

  const radioTimelineClue = `Radio Timestamp Check: "${EVENT_META[firstId].title}" was the very first storm event (${timeMap[firstId]}).`;
  const techTimelineClue = `Tech Diagnostics Check: "${EVENT_META[thirdId].title}" happened right before "${EVENT_META[fourthId].title}".`;

  const templates = [
    {
      id: 'TIMELINE-MASCOT-DAY',
      label: '[4-Letter Timeline Code]-[Mascot Name]-[Launch Day]',
      build: () => `${timelineCode}-${targetMascot.id}-${launchDay}`,
    },
    {
      id: 'MASCOT-DAY-TIMELINE',
      label: '[Mascot Name]-[Launch Day]-[4-Letter Timeline Code]',
      build: () => `${targetMascot.id}-${launchDay}-${timelineCode}`,
    },
    {
      id: 'DAY-TIMELINE-MASCOT',
      label: '[Launch Day]-[4-Letter Timeline Code]-[Mascot Name]',
      build: () => `${launchDay}-${timelineCode}-${targetMascot.id}`,
    },
  ];
  const chosenTemplate = pick(rng, templates);
  const expectedPassword = chosenTemplate.build();

  return {
    mascots: MASCOTS,
    mascot: targetMascot.id,
    mascotName: targetMascot.name,
    mascotClues,
    launchDay,
    consoleDayClue,
    starDayClue,
    events,
    timelineOrder,
    initialTimelineOrder,
    timelineCode,
    radioTimelineClue,
    techTimelineClue,
    templateId: chosenTemplate.id,
    templateLabel: chosenTemplate.label,
    expectedPassword,
    starPasscode,
    keyName: 'Pod Launch Authorization',
  };
}

function generateLaunchBayPuzzle(rng, { power, radio, air, stars }) {
  const padOrder = shuffle(rng, ['PAD_1', 'PAD_2', 'PAD_3', 'PAD_4']);
  const shuffledBadges = shuffle(rng, PAD_BADGES);
  const padBadges = {
    PAD_1: shuffledBadges[0],
    PAD_2: shuffledBadges[1],
    PAD_3: shuffledBadges[2],
    PAD_4: shuffledBadges[3],
  };
  const badgeOrder = padOrder.map((pid) => padBadges[pid]);

  const landmarkOptions = Object.values(radio.quadrantLandmarks);
  const checklistQuestions = [
    {
      id: 'q1',
      prompt: '1. From Room 1 (Power), what was the FIRST fuse colour in Row 1?',
      options: FUSE_COLORS.map((c) => ({ value: c.id, label: c.label })),
      answer: power.firstColor,
    },
    {
      id: 'q2',
      prompt: '2. From Room 2 (Radio), which station landmark needed rescue?',
      options: landmarkOptions.map((lm) => ({ value: lm, label: lm })),
      answer: radio.landmark,
    },
    {
      id: 'q3',
      prompt: '3. From Room 3 (Air & Garden), which plant needed the MOST water?',
      options: PLANTS.map((p) => ({ value: p.id, label: p.name })),
      answer: air.mostWaterPlant,
    },
    {
      id: 'q4',
      prompt: '4. From Room 4 (Star Room), how was the dome mirror lens flipped?',
      options: [
        { value: 'HORIZONTAL', label: 'Horizontal (Left ↔ Right)' },
        { value: 'VERTICAL', label: 'Vertical (Top ↔ Bottom)' },
        { value: 'BOTH', label: '180° Full Flip (Both Axes)' },
      ],
      answer: stars.mirrorAxis,
    },
  ];

  return {
    checklistQuestions,
    padOrder,
    padBadges,
    badgeOrder,
  };
}

export function generateHeliosMission(seed) {
  const cleanSeed = String(seed || 'SPACE1').toUpperCase();
  const rng = createRng(cleanSeed);

  // Shared Storm Timeline across Rooms 1–5
  const timelineOrder = shuffle(rng, ['power', 'radio', 'air', 'stars']);
  const timeMap = {};
  let minutes = 2;
  for (let i = 0; i < timelineOrder.length; i++) {
    if (i > 0) minutes += randInt(rng, 3, 6);
    timeMap[timelineOrder[i]] = `04:${String(minutes).padStart(2, '0')}`;
  }
  const timelineCode = pick(rng, TIMELINE_CODES);
  const timelineShards = {};
  timelineOrder.forEach((id, idx) => {
    timelineShards[id] = timelineCode[idx];
  });

  let initialTimelineOrder = shuffle(rng, timelineOrder);
  while (initialTimelineOrder.every((id, idx) => id === timelineOrder[idx])) {
    initialTimelineOrder = shuffle(rng, timelineOrder);
  }

  const timeline = {
    timelineOrder,
    initialTimelineOrder,
    timeMap,
    timelineCode,
    timelineShards,
  };

  const power = generatePowerPuzzle(rng, timeMap.power);
  const radio = generateRadioPuzzle(rng, timeMap.radio);
  const air = generateAirPuzzle(rng, timeMap.air);
  const stars = generateStarsPuzzle(rng, timeMap.stars);
  const computer = generateComputerPuzzle(rng, timeline, stars.passcode);
  const launchBay = generateLaunchBayPuzzle(rng, { power, radio, air, stars });

  return {
    seed: cleanSeed,
    stationName: 'Space Station Helios-9',
    aiName: 'SOL',
    stormSummary:
      'At 04:00 a Category-5 solar flare tripped all station safety airlocks. Restore each isolated room in sequence to reach the Escape Pod Bay!',
    power,
    radio,
    air,
    stars,
    computer,
    launchBay,
  };
}
