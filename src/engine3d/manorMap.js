/**
 * 3D World Map for "The Midnight Will" — Unified Victorian Manor Hall (36m × 28m).
 * Single walkable space ('manor-hall', X: -18..18, Z: -14..14, ceiling Y = 4.6)
 * divided into 4 open detective areas separated by low half-walls and 5m archways.
 *
 * Also exports WAITING_ROOM_WORLD_MAP for the pre-game 3D Waiting Parlor.
 */

export const MANOR_ZONES = [
  { id: 'detective', name: 'Detective Area', short: 'SW', color: '#e8a435', minX: -18, maxX: 0, minZ: 0, maxZ: 14 },
  { id: 'greenhouse', name: 'Greenhouse', short: 'NW', color: '#34b876', minX: -18, maxX: 0, minZ: -14, maxZ: 0 },
  { id: 'kitchen', name: 'Kitchen', short: 'NE', color: '#4f8ff0', minX: 0, maxX: 18, minZ: -14, maxZ: 0 },
  { id: 'study', name: 'Study & Fireplace', short: 'SE', color: '#d9534f', minX: 0, maxX: 18, minZ: 0, maxZ: 14 },
];

export function getZoneAt(x, z) {
  if (x < 0 && z >= 0) return MANOR_ZONES[0]; // Detective Area (SW)
  if (x < 0 && z < 0) return MANOR_ZONES[1];  // Greenhouse (NW)
  if (x >= 0 && z < 0) return MANOR_ZONES[2]; // Kitchen (NE)
  return MANOR_ZONES[3];                      // Study & Fireplace (SE)
}

export const MANOR_ROOMS = [
  {
    id: 'manor-hall',
    code: 'HALL',
    name: 'Vance Manor Hall',
    subtitle: '4 Interconnected Detective Areas',
    color: '#e8a435',
    rgb: [0.91, 0.64, 0.21],
    cue: 'All 4 areas are open — inspect Detective Area (SW), Greenhouse (NW), Kitchen (NE), and Study & Fireplace (SE).',
    minX: -18,
    maxX: 18,
    minZ: -14,
    maxZ: 14,
    ceilingY: 4.6,
  },
];

// Low Victorian half-walls (h = 1.25m) leaving 5m open walkways between every pair of quadrants
export const MANOR_DIVIDERS = [
  // Horizontal divider (Z = 0): walkways at X: -11.5..-6.5 and X: 6.5..11.5
  { minX: -18.0, maxX: -11.5, minZ: -0.22, maxZ: 0.22 },
  { minX: -6.5, maxX: 6.5, minZ: -0.22, maxZ: 0.22 },
  { minX: 11.5, maxX: 18.0, minZ: -0.22, maxZ: 0.22 },
  // Vertical divider (X = 0): walkways at Z: -9.5..-4.5 and Z: 4.5..9.5
  { minX: -0.22, maxX: 0.22, minZ: -14.0, maxZ: -9.5 },
  { minX: -0.22, maxX: 0.22, minZ: -4.5, maxZ: 4.5 },
  { minX: -0.22, maxX: 0.22, minZ: 9.5, maxZ: 14.0 },
];

const MANOR_SOLID_PROPS = [
  ...MANOR_DIVIDERS,
  // Area 1 (SW) — Detective Area
  { minX: -10.1, maxX: -7.9, minZ: 3.8, maxZ: 4.9 },   // Crime scene table
  { minX: -17.9, maxX: -16.1, minZ: 8.2, maxZ: 10.2 }, // Final Will Safe
  // Area 2 (NW) — Greenhouse
  { minX: -17.8, maxX: -15.8, minZ: -13.6, maxZ: -10.6 }, // NW planter bed
  { minX: -17.8, maxX: -16.0, minZ: -4.6, maxZ: -2.2 },   // SW potting shelf
  { minX: -5.8, maxX: -3.2, minZ: -13.7, maxZ: -12.3 },   // NE greenhouse planter
  { minX: -10.2, maxX: -8.2, minZ: -7.7, maxZ: -6.7 },    // Balance scale & cabinet bench
  // Area 3 (NE) — Kitchen
  { minX: 3.4, maxX: 8.8, minZ: -13.7, maxZ: -12.3 },     // Butcher-block counter & sink
  { minX: 10.6, maxX: 13.2, minZ: -13.7, maxZ: -12.5 },   // Pantry lockbox cabinet
  { minX: 16.4, maxX: 17.8, minZ: -11.6, maxZ: -4.6 },    // East bottle rack
  { minX: 8.9, maxX: 10.3, minZ: -8.4, maxZ: -7.2 },      // Cast-iron kitchen stove
  // Area 4 (SE) — Study & Fireplace
  { minX: 16.4, maxX: 17.9, minZ: 5.6, maxZ: 8.8 },       // Stone fireplace hearth
  { minX: 8.2, maxX: 10.2, minZ: 6.2, maxZ: 7.4 },        // Mahogany study desk
  { minX: 11.1, maxX: 13.3, minZ: 12.6, maxZ: 13.8 },     // Mantel clock console
];

/**
 * Returns true if any visible player with an active UV Flashlight beam is illuminating (tx, tz).
 */
export function isPointLitByUv(tx, tz, characters = [], maxDist = 5.4) {
  if (!Array.isArray(characters)) return false;
  for (const ch of characters) {
    if (!ch || !ch.uvOn || ch.heldItem !== 'uv-flashlight') continue;
    const dx = tx - ch.x;
    const dz = tz - ch.z;
    const dist = Math.hypot(dx, dz);
    if (dist > maxDist) continue;
    if (dist < 2.2) return true;
    const fx = -Math.sin(ch.yaw || 0);
    const fz = -Math.cos(ch.yaw || 0);
    const dot = (dx / dist) * fx + (dz / dist) * fz;
    if (dot > 0.35) return true;
  }
  return false;
}

export const MANOR_INTERACTABLES = [
  // Area 1 (SW) — Detective Area
  { id: 'det-crime-scene', roomId: 'manor-hall', zoneId: 'detective', label: "Crime Scene Tea Tray & Coroner's Report", x: -9.0, y: 1.1, z: 5.2, radius: 2.2 },
  { id: 'det-uv-pickup', roomId: 'manor-hall', zoneId: 'detective', label: 'UV Flashlight', x: -6.8, y: 1.1, z: 5.4, radius: 2.0 },
  { id: 'det-case-board', roomId: 'manor-hall', zoneId: 'detective', label: 'Detective Case Board & Suspects', x: -14.6, y: 1.6, z: 4.2, radius: 2.5 },
  { id: 'det-safe', roomId: 'manor-hall', zoneId: 'detective', label: 'Final Will Safe', x: -14.6, y: 1.4, z: 9.2, radius: 2.5 },
  { id: 'det-will', roomId: 'manor-hall', zoneId: 'detective', label: 'Signed Will & Exit Key', x: -14.2, y: 1.3, z: 9.2, radius: 2.2, priority: true },

  // Area 2 (NW) — Greenhouse
  { id: 'gh-jar-foxglove', roomId: 'manor-hall', zoneId: 'greenhouse', label: 'Foxglove Plant Jar', x: -15.2, y: 1.1, z: -11.4, radius: 1.9 },
  { id: 'gh-jar-hemlock', roomId: 'manor-hall', zoneId: 'greenhouse', label: 'Hemlock Plant Jar', x: -15.4, y: 1.1, z: -3.4, radius: 1.9 },
  { id: 'gh-jar-belladonna', roomId: 'manor-hall', zoneId: 'greenhouse', label: 'Belladonna Plant Jar', x: -4.8, y: 1.1, z: -11.6, radius: 1.9 },
  { id: 'gh-clipboard', roomId: 'manor-hall', zoneId: 'greenhouse', label: "Vance's Experiment Clipboard", x: -12.6, y: 1.3, z: -8.4, radius: 2.0 },
  { id: 'gh-scale', roomId: 'manor-hall', zoneId: 'greenhouse', label: 'Brass Balance Scale & Experiment Cabinet', x: -9.2, y: 1.2, z: -7.2, radius: 2.4 },

  // Area 3 (NE) — Kitchen
  { id: 'kit-counter', roomId: 'manor-hall', zoneId: 'kitchen', label: 'Scrubbed Kitchen Counter & Sink', x: 6.2, y: 1.2, z: -11.4, radius: 2.4 },
  { id: 'kit-bottle-1', roomId: 'manor-hall', zoneId: 'kitchen', label: 'Unmarked Bottle #1', x: 15.2, y: 1.2, z: -10.8, radius: 1.5 },
  { id: 'kit-bottle-2', roomId: 'manor-hall', zoneId: 'kitchen', label: 'Unmarked Bottle #2', x: 15.2, y: 1.2, z: -9.0, radius: 1.5 },
  { id: 'kit-bottle-3', roomId: 'manor-hall', zoneId: 'kitchen', label: 'Unmarked Bottle #3', x: 15.2, y: 1.2, z: -7.2, radius: 1.5 },
  { id: 'kit-bottle-4', roomId: 'manor-hall', zoneId: 'kitchen', label: 'Unmarked Bottle #4', x: 15.2, y: 1.2, z: -5.4, radius: 1.5 },
  { id: 'kit-stove', roomId: 'manor-hall', zoneId: 'kitchen', label: 'Kitchen Stove & Testing Pan', x: 9.6, y: 1.2, z: -7.8, radius: 2.3 },
  { id: 'kit-pantry', roomId: 'manor-hall', zoneId: 'kitchen', label: 'Kitchen Pantry Lockbox', x: 11.8, y: 1.2, z: -11.6, radius: 2.3 },

  // Area 4 (SE) — Study & Fireplace
  { id: 'study-tongs', roomId: 'manor-hall', zoneId: 'study', label: 'Brass Fireplace Tongs', x: 15.0, y: 1.1, z: 4.4, radius: 1.9 },
  { id: 'study-fireplace', roomId: 'manor-hall', zoneId: 'study', label: 'Stone Fireplace Embers', x: 15.4, y: 1.1, z: 7.2, radius: 2.2 },
  { id: 'study-desk', roomId: 'manor-hall', zoneId: 'study', label: 'Study Desk & Strongbox', x: 9.2, y: 1.2, z: 6.8, radius: 2.4 },
  { id: 'study-clock', roomId: 'manor-hall', zoneId: 'study', label: 'Fast Mantel Clock', x: 12.2, y: 1.3, z: 11.4, radius: 2.4 },
  { id: 'study-vial-pickup', roomId: 'manor-hall', zoneId: 'study', label: 'Empty Foxglove Vial ("J.C.")', x: 12.2, y: 1.3, z: 10.6, radius: 2.0, priority: true },
];

export function getRoomMeta(roomId) {
  if (roomId && MANOR_ZONES.some((z) => z.id === roomId)) {
    const z = MANOR_ZONES.find((zone) => zone.id === roomId);
    return { ...MANOR_ROOMS[0], zoneId: z.id, name: z.name, code: z.short, color: z.color };
  }
  return MANOR_ROOMS[0];
}

export function isRoomSolved(roomState, _roomId) {
  return Boolean(roomState?.detective?.safeSolved);
}

export function isRoomUnlocked(_roomState, _roomId) {
  return true;
}

export function getNextRoomId() {
  return null;
}

export function getPrevRoomId() {
  return null;
}

export function getSpawnPositionForPlayer(_roomId, playerIndex = 0, _totalPlayers = 1, _fromSide = 'south') {
  const idx = Math.max(0, Number(playerIndex) || 0);
  const cols = 6;
  const row = Math.floor(idx / cols);
  const col = idx % cols;
  const x = Number((-12.5 + col * 1.4).toFixed(2));
  const z = row === 0 ? 9.5 : row === 1 ? 11.2 : 12.6;
  return { x, z, yaw: 0 };
}

function isPointWalkable(px, pz) {
  const room = MANOR_ROOMS[0];
  if (px < room.minX + 0.1 || px > room.maxX - 0.1 || pz < room.minZ + 0.1 || pz > room.maxZ - 0.1) {
    return false;
  }
  for (const prop of MANOR_SOLID_PROPS) {
    if (px >= prop.minX && px <= prop.maxX && pz >= prop.minZ && pz <= prop.maxZ) {
      return false;
    }
  }
  return true;
}

function canStandAt(x, z, radius = 0.42) {
  return (
    isPointWalkable(x - radius, z - radius) &&
    isPointWalkable(x + radius, z - radius) &&
    isPointWalkable(x - radius, z + radius) &&
    isPointWalkable(x + radius, z + radius)
  );
}

export function resolvePlayerMovement(_roomId, curX, curZ, nextX, nextZ) {
  if (canStandAt(nextX, nextZ)) return { x: nextX, z: nextZ };
  if (canStandAt(nextX, curZ)) return { x: nextX, z: curZ };
  if (canStandAt(curX, nextZ)) return { x: curX, z: nextZ };
  return { x: curX, z: curZ };
}

export function clampCameraToRoom(_roomId, target, eye, margin = 0.55) {
  const room = MANOR_ROOMS[0];
  const minX = room.minX + margin;
  const maxX = room.maxX - margin;
  const minZ = room.minZ + margin;
  const maxZ = room.maxZ - margin;
  const maxY = room.ceilingY - 0.35;

  const dx = eye[0] - target[0];
  const dy = eye[1] - target[1];
  const dz = eye[2] - target[2];

  let t = 1.0;
  if (dx > 0.0001 && eye[0] > maxX) t = Math.min(t, (maxX - target[0]) / dx);
  if (dx < -0.0001 && eye[0] < minX) t = Math.min(t, (minX - target[0]) / dx);
  if (dy > 0.0001 && eye[1] > maxY) t = Math.min(t, (maxY - target[1]) / dy);
  if (dz > 0.0001 && eye[2] > maxZ) t = Math.min(t, (maxZ - target[2]) / dz);
  if (dz < -0.0001 && eye[2] < minZ) t = Math.min(t, (minZ - target[2]) / dz);

  t = Math.max(0.18, Math.min(1.0, t));

  return [
    Math.max(room.minX + 0.4, Math.min(room.maxX - 0.4, target[0] + dx * t)),
    Math.min(maxY, Math.max(0.9, target[1] + dy * t)),
    Math.max(room.minZ + 0.4, Math.min(room.maxZ - 0.4, target[2] + dz * t)),
  ];
}

function getAllHeldItems(roomState) {
  return new Set(Object.values(roomState?.heldItems || {}).filter(Boolean));
}

function getDroppedItemLabel(itemId) {
  if (itemId === 'uv-flashlight') return 'UV Flashlight';
  if (itemId === 'jar-foxglove') return 'Foxglove Plant Jar';
  if (itemId === 'jar-hemlock') return 'Hemlock Plant Jar';
  if (itemId === 'jar-belladonna') return 'Belladonna Plant Jar';
  if (itemId === 'bottle-1') return 'Unmarked Bottle #1';
  if (itemId === 'bottle-2') return 'Unmarked Bottle #2';
  if (itemId === 'bottle-3') return 'Unmarked Bottle #3';
  if (itemId === 'bottle-4') return 'Unmarked Bottle #4';
  if (itemId === 'fireplace-tongs') return 'Brass Fireplace Tongs';
  if (itemId === 'letter-half-2') return 'Charred Letter Half #2';
  if (itemId === 'jc-vial') return 'Empty Foxglove Vial ("J.C.")';
  return itemId;
}

export function getActiveInteractables(_roomId, roomState) {
  const heldSet = getAllHeldItems(roomState);
  const dropped = Array.isArray(roomState?.droppedItems) ? roomState.droppedItems : [];
  const uvDropped = dropped.some((d) => d.itemId === 'uv-flashlight');

  const list = MANOR_INTERACTABLES.filter((item) => {
    if (item.id === 'det-uv-pickup') {
      return !heldSet.has('uv-flashlight') && !uvDropped;
    }
    if (item.id === 'det-will') {
      return Boolean(roomState?.detective?.safeDoorOpen && !roomState?.detective?.safeSolved);
    }
    if (item.id === 'study-vial-pickup') {
      return Boolean(roomState?.study?.clockSolved && !roomState?.study?.vialTaken);
    }
    if (item.id === 'gh-jar-foxglove') return !heldSet.has('jar-foxglove');
    if (item.id === 'gh-jar-hemlock') return !heldSet.has('jar-hemlock');
    if (item.id === 'gh-jar-belladonna') return !heldSet.has('jar-belladonna');
    if (item.id === 'kit-bottle-1') return !heldSet.has('bottle-1');
    if (item.id === 'kit-bottle-2') return !heldSet.has('bottle-2');
    if (item.id === 'kit-bottle-3') return !heldSet.has('bottle-3');
    if (item.id === 'kit-bottle-4') return !heldSet.has('bottle-4') && !roomState?.kitchen?.pantrySolved;
    if (item.id === 'study-tongs') return !heldSet.has('fireplace-tongs');
    return true;
  });

  // Add dropped floor items as interactables
  for (const d of dropped) {
    if (!d?.itemId) continue;
    list.push({
      id: `dropped-${d.itemId}`,
      roomId: 'manor-hall',
      zoneId: getZoneAt(d.x, d.z).id,
      label: getDroppedItemLabel(d.itemId),
      x: d.x,
      y: 0.7,
      z: d.z,
      radius: 1.9,
      priority: d.itemId === 'uv-flashlight',
    });
  }

  return list;
}

export function getNearbyInteractable(roomId, x, z, roomState = null, playerId = null) {
  const items = getActiveInteractables(roomId, roomState);
  const held = playerId ? roomState?.heldItems?.[playerId] || null : null;
  const uvOn = Boolean(playerId && held === 'uv-flashlight' && roomState?.uvOnByPlayer?.[playerId]);

  let closest = null;
  let bestScore = Infinity;

  for (const item of items) {
    const d = Math.hypot(x - item.x, z - item.z);
    if (d <= item.radius) {
      const score = item.priority ? d - 0.65 : d;
      if (score < bestScore) {
        bestScore = score;
        closest = item;
      }
    }
  }
  if (!closest) return null;

  let promptText = `[E] Inspect ${closest.label}`;
  let mobileLabel = 'Inspect';

  if (closest.id.startsWith('dropped-')) {
    promptText = `[E] Pick up ${closest.label}`;
    mobileLabel = 'Pick Up';
  } else if (
    closest.id === 'det-uv-pickup' ||
    closest.id.startsWith('gh-jar-') ||
    closest.id.startsWith('kit-bottle-') ||
    closest.id === 'study-tongs'
  ) {
    promptText = `[E] Pick up ${closest.label}`;
    mobileLabel = 'Pick Up';
  } else if (closest.id === 'det-will') {
    promptText = '[E] Grab Signed Will & Exit Key';
    mobileLabel = 'Grab Will';
  } else if (closest.id === 'gh-scale' && held && held.startsWith('jar-')) {
    promptText = '[E] Weigh Plant Jar on Brass Scale';
    mobileLabel = 'Weigh Jar';
  } else if (closest.id === 'kit-counter') {
    promptText = uvOn ? '[E] Scan Counter with UV Beam' : '[E] Inspect Scrubbed Counter';
    mobileLabel = uvOn ? 'UV Scan' : 'Inspect';
  } else if (closest.id === 'kit-stove' && held && held.startsWith('bottle-')) {
    promptText = '[E] Heat Bottle on Kitchen Stove';
    mobileLabel = 'Test Bottle';
  } else if (closest.id === 'kit-pantry' && held && held.startsWith('bottle-') && !roomState?.kitchen?.pantrySolved) {
    promptText = '[E] Slot Bottle into Pantry Lockbox';
    mobileLabel = 'Slot Bottle';
  } else if (closest.id === 'study-fireplace') {
    promptText =
      held === 'fireplace-tongs'
        ? '[E] Rescue Charred Letter Half #2 with Tongs'
        : '[E] Check Stone Fireplace Embers (Need Tongs)';
    mobileLabel = 'Rescue';
  } else if (closest.id === 'study-desk' && held === 'letter-half-2' && !roomState?.study?.letterAssembled) {
    promptText = '[E] Lay Letter Half #2 on Study Desk';
    mobileLabel = 'Assemble';
  } else if (closest.id === 'study-vial-pickup') {
    promptText = '[E] Take Empty Foxglove Vial ("J.C.")';
    mobileLabel = 'Take Vial';
  }

  return { ...closest, promptText, mobileLabel };
}

export function getExitTrigger() {
  return null;
}

export function getWallSigns(_roomId, roomState, _mission, characters = []) {
  const signs = [
    // Archway & area header signs (visible across hall)
    { x: -9.0, y: 3.3, z: 0.15, title: 'DETECTIVE AREA (SW)', text: 'Crime Scene · Case Board · Final Safe', color: '#e8a435', range: 22 },
    { x: -9.0, y: 3.3, z: -0.15, title: 'GREENHOUSE (NW)', text: 'Plant Jars · Balance Scale · Cabinet', color: '#34b876', range: 22 },
    { x: 9.0, y: 3.3, z: -0.15, title: 'KITCHEN (NE)', text: 'UV Counter · Stove · Pantry Lockbox', color: '#4f8ff0', range: 22 },
    { x: 9.0, y: 3.3, z: 0.15, title: 'STUDY & FIREPLACE (SE)', text: 'Hearth · Desk · Strongbox · Mantel Clock', color: '#d9534f', range: 22 },

    // Detective Area station signs
    { x: -17.3, y: 2.7, z: 4.2, title: 'CASE BOARD', text: 'Suspects & 4 Pillars', color: '#e8a435', range: 14 },
    {
      x: -16.8,
      y: 2.55,
      z: 9.2,
      title: 'FINAL WILL SAFE',
      text: roomState?.detective?.safeDoorOpen
        ? 'OPEN — GRAB SIGNED WILL'
        : roomState?.study?.vialTaken
          ? 'DIAL 4-DIGIT VERDICT'
          : 'COVER LATCHED (NEED VIAL)',
      color: roomState?.detective?.safeDoorOpen ? '#34b876' : '#e8a435',
      range: 14,
    },

    // Greenhouse station signs
    { x: -9.2, y: 2.2, z: -7.2, title: 'BALANCE SCALE', text: roomState?.greenhouse?.cabinetSolved ? 'CABINET OPEN (485)' : 'WEIGH 3 JARS · 3-DIGIT LOCK', color: '#34b876', range: 13 },

    // Kitchen station signs
    {
      x: 6.2,
      y: 2.3,
      z: -12.6,
      title: 'KITCHEN COUNTER',
      text:
        roomState?.kitchen?.counterScanned || isPointLitByUv(6.2, -11.4, characters, 5.4)
          ? 'UV TRACE: GLOVE & RESIDUE → EAST'
          : 'SCRUBBED CLEAN (TRY UV)',
      color: roomState?.kitchen?.counterScanned ? '#b57cff' : '#4f8ff0',
      range: 14,
    },
    { x: 11.8, y: 2.3, z: -12.8, title: 'PANTRY LOCKBOX', text: roomState?.kitchen?.pantrySolved ? 'UNLOCKED (DIGI)' : 'SLOT BOTTLE OR 4-LETTER CODE', color: '#4f8ff0', range: 13 },

    // Study station signs
    { x: 16.8, y: 2.6, z: 7.2, title: 'STONE FIREPLACE', text: roomState?.study?.letter2Rescued ? 'LETTER RESCUED' : 'USE BRASS TONGS', color: '#d9534f', range: 14 },
    {
      x: 9.2,
      y: 2.1,
      z: 6.8,
      title: 'STUDY DESK',
      text: roomState?.study?.strongboxSolved
        ? 'STRONGBOX OPEN (8841)'
        : roomState?.study?.uvActive || isPointLitByUv(9.2, 6.8, characters, 4.8)
          ? 'UV INK: ACCOUNT #8841'
          : 'LETTER & STRONGBOX',
      color: roomState?.study?.uvActive ? '#b57cff' : '#d9534f',
      range: 13,
    },
    {
      x: 12.2,
      y: 2.6,
      z: 12.9,
      title: 'FAST MANTEL CLOCK',
      text: roomState?.study?.vialTaken
        ? 'VIAL RECOVERED ("J.C.")'
        : roomState?.study?.clockSolved
          ? 'DRAWER OPEN — TAKE VIAL!'
          : 'SET NIGHTLY TEA TIME',
      color: roomState?.study?.clockSolved ? '#34b876' : '#d9534f',
      range: 14,
    },
  ];

  return signs;
}

export function buildManorGeometryList(_roomId, roomState, mission, timeSec = 0, characters = []) {
  const items = [];
  const wallH = 4.6;
  const heldSet = getAllHeldItems(roomState);

  const brass = [0.85, 0.65, 0.28];
  const darkWood = [0.24, 0.15, 0.10];
  const walnut = [0.36, 0.22, 0.13];
  const mahogany = [0.42, 0.18, 0.14];
  const crimson = [0.54, 0.12, 0.16];
  const steel = [0.30, 0.34, 0.40];
  const cream = [0.90, 0.85, 0.74];
  const amberGlow = [0.96, 0.72, 0.30];
  const greenGlow = [0.22, 0.82, 0.48];
  const uvGlow = [0.70, 0.36, 0.98];

  const addBox = (cx, cy, cz, sx, sy, sz, color, extra = {}) => {
    items.push({ shape: 'box', pos: [cx, cy, cz], scale: [sx, sy, sz], color, ...extra });
  };
  const addCyl = (cx, cy, cz, sx, sy, sz, color, extra = {}) => {
    items.push({ shape: 'cyl', pos: [cx, cy, cz], scale: [sx, sy, sz], color, ...extra });
  };
  const addWallSeg = (x1, x2, z1, z2, h = wallH, yBase = 0, color = [0.74, 0.68, 0.58], tex = 'wainscot') => {
    const sx = Math.max(0.28, Math.abs(x2 - x1));
    const sz = Math.max(0.28, Math.abs(z2 - z1));
    addBox((x1 + x2) / 2, yBase + h / 2, (z1 + z2) / 2, sx, h, sz, color, { texture: tex });
  };

  /* ── 1. QUADRANT FLOORS ─────────────────────────────────────────────────── */
  // Area 1 (SW) Detective: dark marble + crimson velvet rug
  addBox(-9, -0.1, 7, 18, 0.2, 14, [0.26, 0.24, 0.28], { texture: 'marble' });
  addBox(-9.0, 0.015, 5.2, 6.2, 0.03, 4.6, crimson);
  addBox(-9.0, 0.02, 5.2, 5.8, 0.03, 0.12, brass);

  // Area 2 (NW) Greenhouse: green-tiled stone floor
  addBox(-9, -0.1, -7, 18, 0.2, 14, [0.22, 0.40, 0.30], { texture: 'tile' });

  // Area 3 (NE) Kitchen: white tile base + black checkered tiles
  addBox(9, -0.1, -7, 18, 0.2, 14, [0.88, 0.88, 0.86], { texture: 'tile' });
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 8; col++) {
      if ((row + col) % 2 === 0) {
        addBox(1.25 + col * 2.2, 0.012, -12.75 + row * 2.2, 2.05, 0.024, 2.05, [0.14, 0.15, 0.18]);
      }
    }
  }

  // Area 4 (SE) Study & Fireplace: warm oak parquet floor + study rug
  addBox(9, -0.1, 7, 18, 0.2, 14, [0.54, 0.36, 0.22], { texture: 'parquet' });
  addBox(9.2, 0.015, 6.8, 5.4, 0.03, 4.0, [0.36, 0.12, 0.14]);

  /* ── 2. PERIMETER WALLS & FULL ROOF SLAB + GREENHOUSE SKYLIGHT ──────────── */
  addWallSeg(-18.15, -17.85, -14, 14);
  addWallSeg(17.85, 18.15, -14, 14);
  addWallSeg(-18, 18, -14.15, -13.85);
  addWallSeg(-18, 18, 13.85, 14.15);

  // Full solid ceiling/roof slab (≥ 36×28)
  addBox(0, wallH + 0.12, 0, 36.6, 0.24, 28.6, [0.68, 0.62, 0.54], { emissive: 0.18 });
  // Greenhouse skylight glass panel & iron beams below ceiling
  addBox(-9, wallH - 0.04, -7, 15.6, 0.08, 11.6, [0.36, 0.58, 0.72], { texture: 'glass', emissive: 0.35 });
  [-13.5, -9, -4.5].forEach((bx) => addBox(bx, wallH - 0.12, -7, 0.22, 0.18, 12.2, [0.18, 0.24, 0.22]));
  [-10.5, -7, -3.5].forEach((bz) => addBox(-9, wallH - 0.12, bz, 16.0, 0.18, 0.22, [0.18, 0.24, 0.22]));

  // Warm wall sconces around perimeter
  [
    [-17.7, 2.7, -7], [-17.7, 2.7, 7], [17.7, 2.7, -7], [17.7, 2.7, 7],
    [-9, 2.7, -13.7], [9, 2.7, -13.7], [-9, 2.7, 13.7], [9, 2.7, 13.7],
  ].forEach(([sx, sy, sz]) => {
    addBox(sx, sy, sz, 0.18, 0.30, 0.18, brass);
    addBox(sx, sy + 0.20, sz, 0.20, 0.22, 0.20, amberGlow, { emissive: 0.78 });
  });

  /* ── 3. LOW QUADRANT DIVIDERS (h = 1.25m) & TALL BRASS PILLARS (h = 4.6m) ── */
  for (const div of MANOR_DIVIDERS) {
    const cx = (div.minX + div.maxX) / 2;
    const cz = (div.minZ + div.maxZ) / 2;
    const sx = div.maxX - div.minX;
    const sz = div.maxZ - div.minZ;
    addBox(cx, 0.625, cz, sx, 1.25, sz, walnut, { texture: 'wainscot' });
    addBox(cx, 1.28, cz, sx + 0.08, 0.08, sz + 0.08, brass);
  }
  // Tall brass-trimmed pillars flanking the four 5m open archways & center hub
  [
    [0, 0],
    [-11.5, 0], [-6.5, 0], [6.5, 0], [11.5, 0],
    [0, -9.5], [0, -4.5], [0, 4.5], [0, 9.5],
  ].forEach(([px, pz]) => {
    addBox(px, wallH / 2, pz, 0.52, wallH, 0.52, darkWood);
    addBox(px, 0.18, pz, 0.66, 0.36, 0.66, brass);
    addBox(px, wallH - 0.18, pz, 0.66, 0.36, 0.66, brass);
    addBox(px, 2.85, pz, 0.58, 0.16, 0.58, amberGlow, { emissive: 0.45 });
  });

  /* ── 4. AREA 1 (SW) — DETECTIVE AREA PROPS ──────────────────────────────── */
  // Crime Scene Tea Tray table (-9.0, 4.35)
  addBox(-9.0, 0.55, 4.35, 2.1, 1.1, 1.0, walnut);
  addBox(-9.0, 1.12, 4.35, 2.25, 0.08, 1.12, darkWood);
  // Overturned teacup & saucer + Coroner's Report parchment
  addCyl(-9.35, 1.22, 4.35, 0.28, 0.05, 0.28, cream);
  addCyl(-9.25, 1.30, 4.40, 0.18, 0.16, 0.18, cream, { rotZ: 1.2 });
  addBox(-8.55, 1.18, 4.35, 0.58, 0.03, 0.44, cream, { emissive: 0.22 });

  // UV Flashlight on small pedestal (-6.8, 5.4) if not held or dropped
  const uvDropped = (roomState?.droppedItems || []).some((d) => d.itemId === 'uv-flashlight');
  addCyl(-6.8, 0.48, 5.4, 0.42, 0.96, 0.42, walnut);
  if (!heldSet.has('uv-flashlight') && !uvDropped) {
    addCyl(-6.8, 1.04, 5.4, 0.12, 0.42, 0.12, [0.22, 0.24, 0.32], { rotZ: Math.PI / 2 });
    addBox(-6.58, 1.04, 5.4, 0.10, 0.14, 0.14, uvGlow, { emissive: 0.9 });
  }

  // Detective Case Board on West wall (-17.7, 4.2)
  addBox(-17.72, 1.85, 4.2, 0.16, 1.75, 2.8, darkWood);
  addBox(-17.64, 1.85, 4.2, 0.08, 1.50, 2.55, [0.64, 0.48, 0.32]);
  [-0.8, -0.25, 0.3, 0.85].forEach((dz, i) => {
    const cleared = (roomState?.clearedSuspects || []).length > i;
    addBox(-17.58, 2.05, 4.2 + dz, 0.05, 0.48, 0.38, cleared ? [0.76, 0.92, 0.78] : cream);
  });

  // Heavy Steel & Brass Final Will Safe on West wall (-17.0, 9.2)
  const safeOpen = Boolean(roomState?.detective?.safeDoorOpen);
  addBox(-17.0, 1.05, 9.2, 1.6, 2.1, 1.8, steel);
  addBox(-17.0, 2.14, 9.2, 1.72, 0.12, 1.92, brass);
  if (safeOpen) {
    // Swung-open door + glowing Signed Will inside
    addBox(-15.5, 1.05, 10.1, 1.4, 1.9, 0.16, [0.24, 0.28, 0.34]);
    addBox(-16.18, 1.05, 9.2, 0.25, 1.65, 1.4, [0.10, 0.10, 0.12]);
    if (!roomState?.detective?.safeSolved) {
      addBox(-16.25, 1.02, 9.2, 0.44, 0.06, 0.56, cream, { emissive: 0.55 });
      addCyl(-16.15, 1.08, 9.2, 0.16, 0.06, 0.16, amberGlow, { emissive: 0.9 });
    }
  } else {
    addBox(-16.15, 1.05, 9.2, 0.12, 1.85, 1.55, [0.24, 0.28, 0.34]);
    addCyl(-16.04, 1.12, 9.2, 0.42, 0.12, 0.42, roomState?.study?.vialTaken ? brass : [0.46, 0.36, 0.22], {
      rotZ: Math.PI / 2,
      emissive: roomState?.study?.vialTaken ? 0.45 : 0.12,
    });
  }

  /* ── 5. AREA 2 (NW) — GREENHOUSE PROPS ──────────────────────────────────── */
  // Planter beds & foliage
  const planters = [
    { x: -16.8, z: -12.1, sx: 1.8, sz: 2.8 },
    { x: -16.9, z: -3.4, sx: 1.6, sz: 2.2 },
    { x: -4.5, z: -13.0, sx: 2.4, sz: 1.3 },
  ];
  planters.forEach((p) => {
    addBox(p.x, 0.45, p.z, p.sx, 0.9, p.sz, walnut);
    addBox(p.x, 0.92, p.z, p.sx - 0.2, 0.14, p.sz - 0.2, [0.24, 0.18, 0.12]);
    addBox(p.x, 1.22, p.z, p.sx - 0.45, 0.55, p.sz - 0.45, [0.16, 0.48, 0.24]);
  });

  // 3 Glowing Poison Plant Jars
  const jarConfigs = [
    { itemId: 'jar-foxglove', x: -15.2, z: -11.4, color: [0.62, 0.42, 0.98] },
    { itemId: 'jar-hemlock', x: -15.4, z: -3.4, color: [0.22, 0.78, 0.48] },
    { itemId: 'jar-belladonna', x: -4.8, z: -11.6, color: [0.90, 0.30, 0.32] },
  ];
  jarConfigs.forEach((j) => {
    addCyl(j.x, 0.45, j.z, 0.44, 0.90, 0.44, walnut);
    if (!heldSet.has(j.itemId)) {
      addCyl(j.x, 1.12, j.z, 0.26, 0.44, 0.26, j.color, { emissive: 0.65 });
      addCyl(j.x, 1.38, j.z, 0.28, 0.08, 0.28, brass);
    }
  });

  // Vance's Experiment Clipboard stand (-12.6, -8.4)
  addBox(-12.6, 0.58, -8.4, 0.56, 1.16, 0.46, walnut);
  addBox(-12.6, 1.22, -8.4, 0.50, 0.06, 0.40, cream, { emissive: 0.22 });

  // Brass Balance Scale & Experiment Cabinet (-9.2, -7.2)
  addBox(-9.2, 0.55, -7.2, 1.9, 1.1, 0.95, walnut);
  addBox(-9.2, 1.12, -7.2, 2.0, 0.08, 1.05, darkWood);
  // Animated scale beam & pans
  const tilt = roomState?.greenhouse?.weighedJar ? Math.sin(timeSec * 3.5) * 0.06 + 0.14 : 0;
  addCyl(-9.5, 1.55, -7.2, 0.08, 0.78, 0.08, brass);
  addBox(-9.5, 1.92, -7.2, 0.84, 0.06, 0.08, brass, { rotZ: tilt });
  addCyl(-9.86, 1.62 - tilt * 0.4, -7.2, 0.28, 0.06, 0.28, brass);
  addCyl(-9.14, 1.62 + tilt * 0.4, -7.2, 0.28, 0.06, 0.28, brass);
  // Experiment Cabinet box next to scale
  addBox(-8.6, 1.44, -7.2, 0.68, 0.58, 0.58, roomState?.greenhouse?.cabinetSolved ? [0.22, 0.44, 0.28] : steel);
  addBox(-8.6, 1.44, -6.90, 0.24, 0.16, 0.06, roomState?.greenhouse?.cabinetSolved ? greenGlow : amberGlow, { emissive: 0.75 });

  /* ── 6. AREA 3 (NE) — KITCHEN PROPS ─────────────────────────────────────── */
  // Butcher-block counter & porcelain sink (6.2, -13.0)
  addBox(6.1, 0.55, -13.0, 5.2, 1.1, 1.25, walnut);
  addBox(6.1, 1.14, -13.0, 5.3, 0.10, 1.32, [0.76, 0.60, 0.42]);
  // Porcelain sink basin
  addBox(5.2, 1.18, -13.0, 1.35, 0.16, 0.86, [0.94, 0.96, 0.98]);
  addCyl(5.2, 1.42, -13.42, 0.08, 0.36, 0.08, brass);
  // UV-reactive glowing green/violet residue trail when scanned or lit by live UV beam
  const kitUvLit = Boolean(roomState?.kitchen?.counterScanned || isPointLitByUv(6.2, -11.4, characters, 5.4));
  if (kitUvLit) {
    const pulse = 0.68 + Math.sin(timeSec * 5.0) * 0.22;
    addBox(5.5, 1.22, -12.9, 1.1, 0.03, 0.45, [0.30, 0.96, 0.56], { emissive: pulse });
    addBox(7.2, 1.22, -12.8, 1.8, 0.03, 0.28, uvGlow, { emissive: pulse });
    addBox(8.4, 1.22, -12.6, 0.45, 0.03, 0.35, [0.30, 0.96, 0.56], { emissive: pulse });
  }

  // East Rack & 4 Unmarked Bottles (x = 17.0, z = -10.8..-5.4)
  addBox(17.1, 0.95, -8.1, 1.1, 1.9, 6.8, walnut);
  const bottleSpecs = [
    { itemId: 'bottle-1', z: -10.8, color: [0.80, 0.84, 0.88] },
    { itemId: 'bottle-2', z: -9.0, color: [0.24, 0.52, 0.96] },
    { itemId: 'bottle-3', z: -7.2, color: [0.96, 0.62, 0.12] },
    { itemId: 'bottle-4', z: -5.4, color: [0.86, 0.95, 1.0] },
  ];
  bottleSpecs.forEach((b) => {
    const consumed = b.itemId === 'bottle-4' && roomState?.kitchen?.pantrySolved;
    if (!heldSet.has(b.itemId) && !consumed) {
      addCyl(16.75, 1.26, b.z, 0.22, 0.46, 0.22, b.color, { emissive: 0.45 });
      addCyl(16.75, 1.54, b.z, 0.10, 0.14, 0.10, cream);
    }
  });

  // Cast-iron Kitchen Stove & Testing Pan (9.6, -7.8)
  addBox(9.6, 0.55, -7.8, 1.35, 1.1, 1.15, [0.16, 0.17, 0.20]);
  addCyl(9.6, 1.15, -7.8, 0.62, 0.08, 0.62, [0.28, 0.28, 0.32]);
  const stoveBottle = roomState?.kitchen?.activeStoveBottle;
  const flameColor =
    stoveBottle === 'hemlock'
      ? [0.86, 0.90, 0.95]
      : stoveBottle === 'aconite'
        ? [0.25, 0.55, 1.0]
        : stoveBottle === 'belladonna'
          ? [0.98, 0.56, 0.12]
          : stoveBottle === 'foxglove'
            ? [0.82, 0.96, 1.0]
            : [0.96, 0.46, 0.14];
  const flameH = 0.24 + Math.sin(timeSec * 9.0) * 0.06;
  addCyl(9.6, 1.24 + flameH / 2, -7.8, 0.28, flameH, 0.28, flameColor, { emissive: 0.92 });

  // Kitchen Pantry Lockbox (11.8, -13.1)
  addBox(11.9, 0.95, -13.1, 2.4, 1.9, 1.1, steel);
  addBox(11.9, 1.25, -12.52, 0.85, 0.55, 0.08, roomState?.kitchen?.pantrySolved ? greenGlow : amberGlow, {
    emissive: 0.65,
  });

  /* ── 7. AREA 4 (SE) — STUDY & FIREPLACE PROPS ───────────────────────────── */
  // Stone Fireplace on East wall (17.1, 7.2)
  addBox(17.15, 1.35, 7.2, 1.45, 2.7, 3.0, [0.34, 0.32, 0.32]);
  addBox(17.0, 2.78, 7.2, 1.70, 0.22, 3.3, mahogany);
  const emberFlicker = 0.65 + Math.sin(timeSec * 8.0) * 0.24;
  addBox(16.45, 0.52, 7.2, 0.38, 0.68, 1.45, [0.98, 0.42, 0.12], { emissive: emberFlicker });
  if (!roomState?.study?.letter2Rescued) {
    // Glinting charred paper edge in embers
    addBox(16.25, 0.36, 7.2, 0.28, 0.06, 0.34, cream, { emissive: 0.72 });
  }

  // Brass Fireplace Tongs stand (15.0, 4.4)
  addCyl(15.0, 0.08, 4.4, 0.44, 0.16, 0.44, brass);
  if (!heldSet.has('fireplace-tongs')) {
    addCyl(15.0, 0.66, 4.4, 0.08, 1.15, 0.08, brass, { emissive: 0.45 });
  }

  // Mahogany Study Desk & Brass Strongbox (9.2, 6.8)
  addBox(9.2, 0.55, 6.8, 1.95, 1.1, 1.15, mahogany);
  addBox(9.2, 1.12, 6.8, 2.1, 0.08, 1.25, darkWood);
  // Torn letter halves on desk
  if (roomState?.greenhouse?.cabinetSolved) {
    addBox(8.75, 1.18, 6.8, 0.46, 0.03, 0.42, cream, { emissive: 0.25 });
  }
  if (roomState?.study?.letterAssembled) {
    addBox(9.25, 1.18, 6.8, 0.46, 0.03, 0.42, [0.82, 0.75, 0.62], { emissive: 0.25 });
  }
  const deskUvLit = Boolean(roomState?.study?.uvActive || isPointLitByUv(9.2, 6.8, characters, 4.8));
  if (deskUvLit) {
    addBox(9.0, 1.20, 6.8, 0.96, 0.03, 0.24, uvGlow, { emissive: 0.92 });
  }
  // Brass strongbox on right edge of desk
  addBox(9.85, 1.32, 6.8, 0.52, 0.36, 0.46, roomState?.study?.strongboxSolved ? [0.24, 0.56, 0.34] : brass, {
    emissive: roomState?.study?.strongboxSolved ? 0.5 : 0.25,
  });

  // Ornate Fast Mantel Clock on South wall (12.2, 13.2)
  addBox(12.2, 0.72, 13.2, 2.1, 1.44, 1.05, mahogany);
  addBox(12.2, 1.88, 13.2, 1.15, 1.05, 0.65, darkWood);
  addCyl(12.2, 1.92, 12.84, 0.74, 0.10, 0.74, cream, { rotX: Math.PI / 2, emissive: 0.28 });
  addCyl(12.2, 1.92, 12.78, 0.10, 0.10, 0.10, brass, { rotX: Math.PI / 2 });
  // Hidden drawer pops outward when clockSolved (11:20)
  if (roomState?.study?.clockSolved) {
    addBox(12.2, 1.24, 12.35, 0.72, 0.22, 0.65, brass, { emissive: 0.35 });
    if (!roomState?.study?.vialTaken) {
      addCyl(12.2, 1.46, 12.22, 0.16, 0.34, 0.16, [0.76, 0.95, 1.0], { emissive: 0.88 });
    }
  }

  /* ── 8. DROPPED FLOOR ITEMS ─────────────────────────────────────────────── */
  for (const d of roomState?.droppedItems || []) {
    if (!d?.itemId) continue;
    const isUv = d.itemId === 'uv-flashlight';
    addBox(d.x, 0.14, d.z, 0.32, 0.18, 0.32, isUv ? uvGlow : amberGlow, { emissive: 0.85 });
  }

  return items;
}

export const MANOR_WORLD_MAP = {
  theme: 'manor',
  rooms: MANOR_ROOMS,
  zones: MANOR_ZONES,
  dividers: MANOR_DIVIDERS,
  interactables: MANOR_INTERACTABLES,
  launchPads: [],
  getZoneAt,
  getRoomMeta,
  getNextRoomId,
  getPrevRoomId,
  isRoomSolved,
  isRoomUnlocked,
  getSpawnPositionForPlayer,
  clampCameraToRoom,
  resolvePlayerMovement,
  getNearbyInteractable,
  getExitTrigger,
  getStandingFloorTrigger: () => null,
  getWallSigns,
  buildGeometryList: buildManorGeometryList,
};

/* ════════════════════════════════════════════════════════════════════════════
 * PRE-GAME 3D WAITING PARLOR (UNCHANGED)
 * ════════════════════════════════════════════════════════════════════════════ */

export const WAITING_ROOM_META = {
  id: 'waiting',
  code: 'WAIT',
  name: 'Manor Waiting Parlor',
  subtitle: 'Pre-Game Gathering Hall',
  color: '#e8a435',
  rgb: [0.91, 0.64, 0.21],
  cue: 'Wait for friends to arrive, walk around, wave, or begin the investigation.',
  minX: -9,
  maxX: 9,
  minZ: -7,
  maxZ: 7,
};

export const WAITING_ROOM_INTERACTABLES = [
  {
    id: 'waiting-start',
    roomId: 'waiting',
    label: 'Begin Investigation',
    promptText: '[E] Begin Investigation',
    mobileLabel: 'Start',
    x: 0,
    y: 1.5,
    z: -5.4,
    radius: 2.8,
  },
];

const WAITING_ROOM_SOLID_PROPS = [
  { minX: -8.8, maxX: -7.1, minZ: -2.6, maxZ: 0.2 }, // West fireplace hearth
  { minX: 6.5, maxX: 8.8, minZ: -2.6, maxZ: 1.0 },   // East refreshment table
];

function getWaitingSpawnPositionForPlayer(_roomId, playerIndex = 0, totalPlayers = 1, fromSide = 'south') {
  const idx = Math.max(0, Number(playerIndex) || 0);
  const total = Math.max(1, Number(totalPlayers) || 1);
  const maxCols = 6;
  const row = Math.floor(idx / maxCols);
  const col = idx % maxCols;
  const colsInRow = Math.min(maxCols, Math.max(1, total - row * maxCols));
  const rawX = (col - (colsInRow - 1) / 2) * 1.45;
  const x = Math.max(-6.2, Math.min(6.2, Number(rawX.toFixed(2))));
  if (fromSide === 'north') {
    const z = Math.min(-1.8, -2.5 + row * 1.1);
    return { x, z, yaw: Math.PI };
  }
  const z = Math.min(4.8, 2.4 + row * 1.2);
  return { x, z, yaw: 0 };
}

function isWaitingPointWalkable(px, pz) {
  if (
    px < WAITING_ROOM_META.minX ||
    px > WAITING_ROOM_META.maxX ||
    pz < WAITING_ROOM_META.minZ ||
    pz > WAITING_ROOM_META.maxZ
  ) {
    return false;
  }
  for (const prop of WAITING_ROOM_SOLID_PROPS) {
    if (px >= prop.minX && px <= prop.maxX && pz >= prop.minZ && pz <= prop.maxZ) {
      return false;
    }
  }
  return true;
}

function canStandInWaiting(x, z, radius = 0.42) {
  return (
    isWaitingPointWalkable(x - radius, z - radius) &&
    isWaitingPointWalkable(x + radius, z - radius) &&
    isWaitingPointWalkable(x - radius, z + radius) &&
    isWaitingPointWalkable(x + radius, z + radius)
  );
}

function resolveWaitingMovement(_roomId, curX, curZ, nextX, nextZ) {
  if (canStandInWaiting(nextX, nextZ)) return { x: nextX, z: nextZ };
  if (canStandInWaiting(nextX, curZ)) return { x: nextX, z: curZ };
  if (canStandInWaiting(curX, nextZ)) return { x: curX, z: nextZ };
  return { x: curX, z: curZ };
}

function clampCameraToWaiting(_roomId, target, eye, margin = 0.55) {
  const minX = WAITING_ROOM_META.minX + margin;
  const maxX = WAITING_ROOM_META.maxX - margin;
  const minZ = WAITING_ROOM_META.minZ + margin;
  const maxZ = WAITING_ROOM_META.maxZ - margin;
  const maxY = 4.2 - 0.35;

  const dx = eye[0] - target[0];
  const dy = eye[1] - target[1];
  const dz = eye[2] - target[2];

  let t = 1.0;
  if (dx > 0.0001 && eye[0] > maxX) t = Math.min(t, (maxX - target[0]) / dx);
  if (dx < -0.0001 && eye[0] < minX) t = Math.min(t, (minX - target[0]) / dx);
  if (dy > 0.0001 && eye[1] > maxY) t = Math.min(t, (maxY - target[1]) / dy);
  if (dz > 0.0001 && eye[2] > maxZ) t = Math.min(t, (maxZ - target[2]) / dz);
  if (dz < -0.0001 && eye[2] < minZ) t = Math.min(t, (minZ - target[2]) / dz);

  t = Math.max(0.18, Math.min(1.0, t));

  return [
    Math.max(WAITING_ROOM_META.minX + 0.4, Math.min(WAITING_ROOM_META.maxX - 0.4, target[0] + dx * t)),
    Math.min(maxY, Math.max(0.9, target[1] + dy * t)),
    Math.max(WAITING_ROOM_META.minZ + 0.4, Math.min(WAITING_ROOM_META.maxZ - 0.4, target[2] + dz * t)),
  ];
}

function getWaitingNearbyInteractable(_roomId, x, z) {
  let closest = null;
  let bestDist = Infinity;
  for (const item of WAITING_ROOM_INTERACTABLES) {
    const d = Math.hypot(x - item.x, z - item.z);
    if (d <= item.radius && d < bestDist) {
      bestDist = d;
      closest = item;
    }
  }
  return closest;
}

export function getWaitingRoomWallSigns() {
  return [
    {
      x: 0,
      y: 2.85,
      z: -6.55,
      title: 'VANCE MANOR ENTRANCE',
      text: 'GATHER HERE TO BEGIN',
      color: '#e8a435',
    },
    {
      x: -7.0,
      y: 2.25,
      z: -1.2,
      title: 'THE MIDNIGHT WILL',
      text: '1 Hall · 4 Open Areas',
      color: '#e8a435',
    },
    {
      x: 7.0,
      y: 2.25,
      z: -0.8,
      title: 'WAITING PARLOR',
      text: 'WASD Walk · Space Jump · F Wave',
      color: '#2ec4b6',
    },
  ];
}

export function buildWaitingRoomGeometryList(_roomId, _roomState, _mission, timeSec = 0) {
  const items = [];
  const wallH = 4.2;

  const brass = [0.85, 0.65, 0.28];
  const darkWood = [0.26, 0.16, 0.10];
  const walnut = [0.36, 0.22, 0.13];
  const burgundy = [0.46, 0.12, 0.15];
  const cream = [0.88, 0.83, 0.72];
  const amberGlow = [0.96, 0.72, 0.30];

  const addBox = (cx, cy, cz, sx, sy, sz, color, extra = {}) => {
    items.push({ shape: 'box', pos: [cx, cy, cz], scale: [sx, sy, sz], color, ...extra });
  };
  const addCyl = (cx, cy, cz, sx, sy, sz, color, extra = {}) => {
    items.push({ shape: 'cyl', pos: [cx, cy, cz], scale: [sx, sy, sz], color, ...extra });
  };
  const addWallSeg = (x1, x2, z1, z2, h = wallH, yBase = 0, color = [0.76, 0.70, 0.60], tex = 'wainscot') => {
    const sx = Math.max(0.28, Math.abs(x2 - x1));
    const sz = Math.max(0.28, Math.abs(z2 - z1));
    addBox((x1 + x2) / 2, yBase + h / 2, (z1 + z2) / 2, sx, h, sz, color, { texture: tex });
  };
  const addSconce = (x, y, z) => {
    addBox(x, y, z, 0.16, 0.28, 0.16, brass);
    addBox(x, y + 0.18, z, 0.18, 0.20, 0.18, amberGlow, { emissive: 0.78 });
  };

  // Checkered marble floor & burgundy/brass central runner leading to the Manor Entrance
  addBox(0, -0.1, 0, 18.0, 0.2, 14.0, [0.92, 0.89, 0.84], { texture: 'marble' });
  addBox(0, 0.015, -0.2, 3.8, 0.03, 12.6, burgundy);
  addBox(-1.82, 0.02, -0.2, 0.12, 0.03, 12.6, brass);
  addBox(1.82, 0.02, -0.2, 0.12, 0.03, 12.6, brass);

  // Walnut-wainscoted perimeter walls + warm sconces
  addWallSeg(-9.15, -8.85, -7, 7);
  addWallSeg(8.85, 9.15, -7, 7);
  addWallSeg(-9, 9, 6.85, 7.15);
  addWallSeg(-9, -2.2, -7.15, -6.85);
  addWallSeg(2.2, 9, -7.15, -6.85);
  addWallSeg(-2.2, 2.2, -7.15, -6.85, 0.75, 3.45, darkWood, 'tile');

  addSconce(-8.7, 2.5, -3.5);
  addSconce(-8.7, 2.5, 2.8);
  addSconce(8.7, 2.5, -3.5);
  addSconce(8.7, 2.5, 2.8);
  addSconce(-4.4, 2.5, -6.7);
  addSconce(4.4, 2.5, -6.7);

  // Solid coffered roof / ceiling slab + central chandelier
  addBox(0, wallH + 0.12, 0, 18.6, 0.24, 14.6, [0.74, 0.68, 0.58], { emissive: 0.20 });
  [-3.5, 0, 3.5].forEach((bz) => addBox(0, wallH - 0.08, bz, 18.0, 0.18, 0.32, walnut));
  [-4.5, 4.5].forEach((bx) => addBox(bx, wallH - 0.08, 0, 0.32, 0.18, 14.0, walnut));
  addCyl(0, wallH - 0.22, 0, 0.08, 0.44, 0.08, brass);
  addCyl(0, wallH - 0.46, 0, 1.05, 0.10, 1.05, brass, { emissive: 0.25 });
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    addBox(Math.cos(a) * 0.46, wallH - 0.38, Math.sin(a) * 0.46, 0.12, 0.16, 0.12, amberGlow, {
      emissive: 0.85,
    });
  }

  // North Grand Manor Entrance double doors + flanking pilasters + amber transom + welcome mat
  addBox(-1.05, 1.72, -6.96, 2.02, 3.44, 0.26, darkWood, { texture: 'wainscot' });
  addBox(1.05, 1.72, -6.96, 2.02, 3.44, 0.26, darkWood, { texture: 'wainscot' });
  addBox(-0.18, 1.45, -6.78, 0.12, 0.28, 0.10, brass, { emissive: 0.45 });
  addBox(0.18, 1.45, -6.78, 0.12, 0.28, 0.10, brass, { emissive: 0.45 });
  addBox(-2.55, 2.0, -6.65, 0.56, 4.0, 0.52, walnut);
  addBox(2.55, 2.0, -6.65, 0.56, 4.0, 0.52, walnut);
  addBox(0, 3.32, -6.72, 3.6, 0.34, 0.18, amberGlow, { emissive: 0.65 });
  addBox(0, 0.03, -5.4, 3.2, 0.04, 1.4, [0.22, 0.15, 0.11]);
  addBox(0, 0.05, -5.4, 2.8, 0.03, 0.12, amberGlow, { emissive: 0.55 });
  addCyl(-1.55, 0.55, -5.4, 0.26, 1.1, 0.26, brass);
  addCyl(-1.55, 1.18, -5.4, 0.24, 0.22, 0.24, amberGlow, { emissive: 0.72 });
  addCyl(1.55, 0.55, -5.4, 0.26, 1.1, 0.26, brass);
  addCyl(1.55, 1.18, -5.4, 0.24, 0.22, 0.24, amberGlow, { emissive: 0.72 });

  // West Fireplace Lounge with flickering embers & flanking velvet benches
  addBox(-8.0, 1.25, -1.2, 1.5, 2.5, 2.6, [0.32, 0.30, 0.30]);
  addBox(-7.85, 2.58, -1.2, 1.72, 0.22, 2.9, walnut);
  const flicker = 0.65 + Math.sin(timeSec * 8.5) * 0.22;
  addBox(-7.22, 0.58, -1.2, 0.42, 0.74, 1.35, [0.98, 0.46, 0.14], { emissive: flicker });
  [-4.2, 2.0].forEach((bz) => {
    addBox(-7.2, 0.32, bz, 0.9, 0.24, 2.0, walnut);
    addBox(-7.2, 0.52, bz, 0.86, 0.18, 1.92, burgundy);
    addBox(-7.58, 0.78, bz, 0.18, 0.56, 1.92, burgundy);
  });

  // East Refreshment Sideboard + Brass Candelabra + 3 Framed Estate Paintings
  addBox(7.65, 0.58, -0.8, 1.65, 1.16, 3.2, walnut);
  addBox(7.65, 1.20, -0.8, 1.82, 0.10, 3.4, darkWood);
  addCyl(7.65, 1.48, -0.8, 0.18, 0.52, 0.18, brass);
  addBox(7.65, 1.72, -0.8, 0.14, 0.08, 0.86, brass);
  [-0.36, 0, 0.36].forEach((dz) => {
    addCyl(7.65, 1.92, -0.8 + dz, 0.09, 0.30, 0.09, cream);
    addBox(7.65, 2.12, -0.8 + dz, 0.11, 0.14, 0.11, amberGlow, { emissive: 0.82 });
  });
  [-3.4, -0.8, 1.8].forEach((pz, i) => {
    addBox(8.78, 2.45, pz, 0.12, 1.45, 1.22, brass);
    const tone = [
      [0.36, 0.24, 0.20],
      [0.20, 0.34, 0.32],
      [0.28, 0.22, 0.36],
    ][i];
    addBox(8.70, 2.45, pz, 0.08, 1.18, 0.96, tone);
  });

  return items;
}

export const WAITING_ROOM_WORLD_MAP = {
  theme: 'manor',
  rooms: [WAITING_ROOM_META],
  interactables: WAITING_ROOM_INTERACTABLES,
  launchPads: [],
  getRoomMeta: () => WAITING_ROOM_META,
  getNextRoomId: () => null,
  getPrevRoomId: () => null,
  isRoomSolved: () => false,
  isRoomUnlocked: (_roomState, roomId) => roomId === 'waiting',
  getSpawnPositionForPlayer: getWaitingSpawnPositionForPlayer,
  clampCameraToRoom: clampCameraToWaiting,
  resolvePlayerMovement: resolveWaitingMovement,
  getNearbyInteractable: getWaitingNearbyInteractable,
  getExitTrigger: () => null,
  getStandingFloorTrigger: () => null,
  getWallSigns: getWaitingRoomWallSigns,
  buildGeometryList: buildWaitingRoomGeometryList,
};
