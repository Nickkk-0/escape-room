/**
 * Deterministic seeded puzzle generator for Space Station: Helios-9 (Simplified Edition).
 * Plain-English labels, colors, shapes, and guaranteed unique switch combinations.
 */

import { createRng, pick, randInt, shuffle } from '../../core/prng.js';

export const WIRE_COLORS = [
  { id: 'RED', label: 'Red', cls: 'wire-red' },
  { id: 'BLUE', label: 'Blue', cls: 'wire-blue' },
  { id: 'GREEN', label: 'Green', cls: 'wire-green' },
  { id: 'YELLOW', label: 'Yellow', cls: 'wire-yellow' },
];

export const FILTER_COLORS = ['Blue', 'Green', 'Orange', 'White'];

const PATTERNS = ['Pattern A', 'Pattern B', 'Pattern C', 'Pattern D'];
const CHANNELS = ['SUN', 'MOON', 'MARS', 'EARTH'];
const RESCUE_WORDS = ['STAR', 'MOON', 'HOME', 'SHIP', 'CREW', 'SAFE'];
const LAUNCH_WORDS = ['LIFT', 'SOAR', 'JUMP', 'ZOOM', 'DASH', 'ROCK'];

const ICON_BURSTS = [
  '★ ☀ ☾',
  '☀ ★ ★',
  '☾ ☀ ★',
  '★ ☾ ☀',
  '☾ ☾ ★',
  '☀ ☾ ★',
];

const PLANT_ICONS = ['Leaf', 'Drop', 'Sun', 'Snow'];
const MAP_COLORS = ['Gold Map', 'Blue Map', 'Red Map', 'Green Map'];

export const STAR_LIST = [
  { id: 'N1', name: 'North Star', x: 85, y: 65 },
  { id: 'N2', name: 'Big Dipper', x: 175, y: 55 },
  { id: 'N3', name: 'Red Giant', x: 270, y: 78 },
  { id: 'N4', name: 'Twin Star', x: 365, y: 60 },
  { id: 'N5', name: 'Comet', x: 110, y: 145 },
  { id: 'N6', name: 'Halo', x: 210, y: 132 },
  { id: 'N7', name: 'Crown', x: 318, y: 142 },
  { id: 'N8', name: 'Arrow', x: 96, y: 222 },
  { id: 'N9', name: 'Ring', x: 222, y: 215 },
  { id: 'N10', name: 'Spark', x: 356, y: 218 },
];

const LIGHT_RULES = [
  { id: 'A_NEQ_B', label: 'A and B are DIFFERENT', fn: (s) => s[0] !== s[1] },
  { id: 'B_EQ_C', label: 'B and C are THE SAME', fn: (s) => s[1] === s[2] },
  { id: 'C_NEQ_D', label: 'C and D are DIFFERENT', fn: (s) => s[2] !== s[3] },
  { id: 'A_AND_C', label: 'A and C are BOTH ON', fn: (s) => s[0] === 1 && s[2] === 1 },
  { id: 'B_OR_D', label: 'At least one of B or D is ON', fn: (s) => s[1] === 1 || s[3] === 1 },
  { id: 'A_EQ_D', label: 'A and D are THE SAME', fn: (s) => s[0] === s[3] },
  { id: 'NOT_BOTH_CD', label: 'C and D are NOT both ON', fn: (s) => !(s[2] === 1 && s[3] === 1) },
  { id: 'B_OFF_OR_A_ON', label: 'A is ON or B is OFF', fn: (s) => s[0] === 1 || s[1] === 0 },
];

const EXTRA_RULES = [
  { id: 'A_ON', label: 'Switch A must be ON', fn: (s) => s[0] === 1 },
  { id: 'A_OFF', label: 'Switch A must be OFF', fn: (s) => s[0] === 0 },
  { id: 'B_ON', label: 'Switch B must be ON', fn: (s) => s[1] === 1 },
  { id: 'D_OFF', label: 'Switch D must be OFF', fn: (s) => s[3] === 0 },
  { id: 'SUM_2', label: 'Exactly 2 switches must be ON', fn: (s) => s[0] + s[1] + s[2] + s[3] === 2 },
  { id: 'SUM_3', label: 'Exactly 3 switches must be ON', fn: (s) => s[0] + s[1] + s[2] + s[3] === 3 },
];

export function evaluateComputerLights(lightIds, switches) {
  const s = switches.map((v) => (v ? 1 : 0));
  return lightIds.map((id) => {
    const rule = LIGHT_RULES.find((r) => r.id === id);
    return rule ? rule.fn(s) : false;
  });
}

function generateUniqueSwitchPuzzle(rng) {
  const triples = [];
  for (let i = 0; i < LIGHT_RULES.length; i++) {
    for (let j = i + 1; j < LIGHT_RULES.length; j++) {
      for (let k = j + 1; k < LIGHT_RULES.length; k++) {
        triples.push([LIGHT_RULES[i], LIGHT_RULES[j], LIGHT_RULES[k]]);
      }
    }
  }

  for (const [r1, r2, r3] of shuffle(rng, triples)) {
    for (const extra of shuffle(rng, EXTRA_RULES)) {
      const validVectors = [];
      for (let m = 0; m < 16; m++) {
        const s = [(m >> 3) & 1, (m >> 2) & 1, (m >> 1) & 1, m & 1];
        if (r1.fn(s) && r2.fn(s) && r3.fn(s) && extra.fn(s)) {
          validVectors.push(s);
        }
      }
      if (validVectors.length === 1) {
        return {
          lightIds: [r1.id, r2.id, r3.id],
          lightLabels: [r1.label, r2.label, r3.label],
          extraRuleLabel: extra.label,
          solution: validVectors[0],
        };
      }
    }
  }

  throw new Error('Failed to generate unique computer switch puzzle');
}

export function generateHeliosMission(seed) {
  const cleanSeed = String(seed || 'SPACE1').toUpperCase();
  const rng = createRng(cleanSeed);

  // 1. POWER ROOM
  const patternName = pick(rng, PATTERNS);
  const wireTable = {};
  const breakerTable = {};
  for (const p of PATTERNS) {
    wireTable[p] = shuffle(rng, WIRE_COLORS.map((w) => w.id));
    breakerTable[p] = randInt(rng, 0, 1) === 0 ? 'UP' : 'DOWN';
  }
  const powerCode = String(randInt(rng, 12, 96));

  // 2. RADIO ROOM
  const channelName = pick(rng, CHANNELS);
  const channelTable = {};
  for (const ch of CHANNELS) {
    channelTable[ch] = {
      speed: randInt(rng, 1, 5),
      height: randInt(rng, 1, 5),
    };
  }
  const wordShuffle = shuffle(rng, RESCUE_WORDS);
  const iconToWordTable = {};
  ICON_BURSTS.forEach((burst, idx) => {
    iconToWordTable[burst] = wordShuffle[idx];
  });
  const iconBurst = pick(rng, ICON_BURSTS);
  const rescueWord = iconToWordTable[iconBurst];

  const wordToPinTable = {};
  for (const w of RESCUE_WORDS) {
    wordToPinTable[w] = String(randInt(rng, 11, 98));
  }
  const radioPin = wordToPinTable[rescueWord];
  const radioCode = String(randInt(rng, 12, 96));

  // 3. AIR & GARDEN ROOM
  const plantIcon = pick(rng, PLANT_ICONS);
  const airTable = {};
  const shuffledFilters = shuffle(rng, FILTER_COLORS);
  PLANT_ICONS.forEach((icon, idx) => {
    airTable[icon] = {
      cool: randInt(rng, 1, 5),
      mist: randInt(rng, 1, 5),
      warm: randInt(rng, 1, 5),
      filterColor: shuffledFilters[idx],
    };
  });
  const airCode = String(randInt(rng, 12, 96));

  // 4. STAR ROOM
  const mapColor = pick(rng, MAP_COLORS);
  const mapTable = {};
  for (const mc of MAP_COLORS) {
    const picked = shuffle(rng, STAR_LIST).slice(0, 3);
    mapTable[mc] = {
      mainStars: [picked[0].id, picked[1].id],
      bonusStar: picked[2].id,
    };
  }
  const targetStars = [...mapTable[mapColor].mainStars, mapTable[mapColor].bonusStar].sort();
  const starCode = String(randInt(rng, 12, 96));

  // 5. MAIN COMPUTER ROOM
  const roomCodes = {
    Power: powerCode,
    Radio: radioCode,
    Air: airCode,
    Star: starCode,
  };
  const codeOrder = shuffle(rng, ['Power', 'Radio', 'Air', 'Star']);
  const combinedCode = codeOrder.map((name) => roomCodes[name]).join('-');
  const switchesPuzzle = generateUniqueSwitchPuzzle(rng);

  // 6. ESCAPE POD BAY
  const launchWord = pick(rng, LAUNCH_WORDS);

  return {
    seed: cleanSeed,
    stationName: 'Space Station Helios-9',
    power: {
      patternName,
      targetWires: wireTable[patternName],
      targetBreaker: breakerTable[patternName],
      wireTable,
      breakerTable,
      rewardCode: powerCode,
    },
    radio: {
      channelName,
      targetSpeed: channelTable[channelName].speed,
      targetHeight: channelTable[channelName].height,
      channelTable,
      iconBurst,
      rescueWord,
      pin: radioPin,
      iconToWordTable,
      wordToPinTable,
      rewardCode: radioCode,
    },
    air: {
      plantIcon,
      targetLevels: {
        cool: airTable[plantIcon].cool,
        mist: airTable[plantIcon].mist,
        warm: airTable[plantIcon].warm,
      },
      targetFilter: airTable[plantIcon].filterColor,
      airTable,
      rewardCode: airCode,
    },
    stars: {
      mapColor,
      starList: STAR_LIST,
      targetStars,
      mapTable,
      rewardCode: starCode,
    },
    computer: {
      roomCodes,
      codeOrder,
      combinedCode,
      switchesPuzzle,
    },
    launchBay: {
      launchWord,
    },
  };
}
