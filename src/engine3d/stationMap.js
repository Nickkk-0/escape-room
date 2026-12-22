/**
 * Isolated 6-Room Space Station Map, AABB Collision, Spawn Formations,
 * Airlock Transitions, Wall Signs, and Single-Room 3D Geometry Builder.
 */

export const STATION_ROOMS = [
  {
    id: 'power',
    index: 1,
    code: 'R1',
    name: 'Power Room',
    color: '#f0b232',
    rgb: [0.94, 0.70, 0.20],
    solCue: 'Piece together the torn maintenance log, fill the fuse grid, and flip the breakers in sequence.',
    minX: -9,
    maxX: 9,
    minZ: -7,
    maxZ: 7,
  },
  {
    id: 'radio',
    index: 2,
    code: 'R2',
    name: 'Radio Room',
    color: '#3b9eff',
    rgb: [0.23, 0.62, 1.00],
    solCue: 'Tune out the solar static, decode the landmark, and triangulate the rescue channel.',
    minX: -9,
    maxX: 9,
    minZ: -7,
    maxZ: 7,
  },
  {
    id: 'air',
    index: 3,
    code: 'R3',
    name: 'Air & Garden',
    color: '#2ec47a',
    rgb: [0.18, 0.77, 0.48],
    solCue: 'Match each plant habitat to bloom the garden, then predict the next colour in the sequence.',
    minX: -9,
    maxX: 9,
    minZ: -7,
    maxZ: 7,
  },
  {
    id: 'stars',
    index: 4,
    code: 'R4',
    name: 'Star Room',
    color: '#26c6da',
    rgb: [0.15, 0.78, 0.85],
    solCue: 'Read the constellation myth, chart the stars, and mirror the target across the dome lens.',
    minX: -9,
    maxX: 9,
    minZ: -7,
    maxZ: 7,
  },
  {
    id: 'computer',
    index: 5,
    code: 'R5',
    name: 'Main Computer',
    color: '#ef5350',
    rgb: [0.94, 0.33, 0.31],
    solCue: 'Check crew logs, sort the 4 storm incidents in time order, and assemble the master password.',
    minX: -9,
    maxX: 9,
    minZ: -7,
    maxZ: 7,
  },
  {
    id: 'launchbay',
    index: 6,
    code: 'R6',
    name: 'Escape Pod Bay',
    color: '#e8eef4',
    rgb: [0.91, 0.93, 0.96],
    solCue: 'Complete the pre-flight checklist and step across all 4 glowing launch pads in order!',
    minX: -9,
    maxX: 9,
    minZ: -7,
    maxZ: 7,
  },
];

export const LAUNCH_PADS = [
  { id: 'PAD_1', label: 'Pad 1', x: -4.8, z: 0.5, radius: 1.15 },
  { id: 'PAD_2', label: 'Pad 2', x: -1.6, z: 0.5, radius: 1.15 },
  { id: 'PAD_3', label: 'Pad 3', x: 1.6, z: 0.5, radius: 1.15 },
  { id: 'PAD_4', label: 'Pad 4', x: 4.8, z: 0.5, radius: 1.15 },
];

export const INTERACTABLES = [
  // Room 1: Power Room
  { id: 'power-poster', roomId: 'power', label: 'Torn Log Poster', x: -6.2, y: 1.2, z: -1.8, radius: 2.5 },
  { id: 'power-grid', roomId: 'power', label: 'Fuse Grid', x: 0, y: 1.2, z: -2.5, radius: 2.6 },
  { id: 'power-breakers', roomId: 'power', label: 'Breaker Panel', x: 6.2, y: 1.2, z: -1.8, radius: 2.5 },

  // Room 2: Radio Room
  { id: 'radio-tuner', roomId: 'radio', label: 'Static Receiver', x: -6.0, y: 1.2, z: -1.8, radius: 2.5 },
  { id: 'radio-decoder', roomId: 'radio', label: 'Message Decoder', x: 0, y: 1.2, z: -2.5, radius: 2.6 },
  { id: 'radio-map', roomId: 'radio', label: 'Triangulation Map', x: 6.0, y: 1.2, z: -1.8, radius: 2.5 },

  // Room 3: Air & Garden
  { id: 'garden-journal', roomId: 'air', label: 'Plant Journal', x: -6.0, y: 1.2, z: -1.8, radius: 2.5 },
  { id: 'garden-recipe', roomId: 'air', label: 'Habitat Controls', x: 0, y: 1.2, z: -2.5, radius: 2.6 },
  { id: 'garden-bloom', roomId: 'air', label: 'Bloom Analyzer', x: 6.0, y: 1.2, z: -1.8, radius: 2.5 },

  // Room 4: Star Room
  { id: 'star-myth', roomId: 'stars', label: 'Myth Mural', x: -6.2, y: 1.2, z: -1.2, radius: 2.5 },
  { id: 'star-constellation', roomId: 'stars', label: 'Star Table', x: 0, y: 1.3, z: 0, radius: 2.8 },
  { id: 'star-mirror', roomId: 'stars', label: 'Mirror Lens', x: 6.2, y: 1.2, z: -1.2, radius: 2.5 },

  // Room 5: Main Computer
  { id: 'comp-logs', roomId: 'computer', label: 'Crew Logs', x: -6.0, y: 1.2, z: -1.6, radius: 2.5 },
  { id: 'comp-timeline', roomId: 'computer', label: 'Storm Timeline', x: 6.0, y: 1.2, z: -1.6, radius: 2.5 },
  { id: 'comp-password', roomId: 'computer', label: 'Mainframe Core', x: 0, y: 1.4, z: -1.2, radius: 3.0 },

  // Room 6: Escape Pod Bay
  { id: 'pod-checklist', roomId: 'launchbay', label: 'Pre-Flight Checklist', x: -5.5, y: 1.2, z: -2.0, radius: 2.6 },
  { id: 'pod-launch', roomId: 'launchbay', label: 'Launch Console', x: 5.5, y: 1.2, z: -2.0, radius: 2.6 },
];

const ROOM_SOLID_PROPS = {
  power: [{ minX: -7.5, maxX: -5.3, minZ: 1.8, maxZ: 3.6 }], // Generator coil pillar
  radio: [{ minX: 5.5, maxX: 7.5, minZ: 1.8, maxZ: 3.6 }], // Dish pedestal
  air: [],
  stars: [{ minX: -1.25, maxX: 1.25, minZ: -1.25, maxZ: 1.25 }], // Circular holographic Star Table
  computer: [{ minX: -1.15, maxX: 1.15, minZ: -2.35, maxZ: -0.05 }], // Mainframe core island
  launchbay: [{ minX: -1.75, maxX: 1.75, minZ: -6.4, maxZ: -4.1 }], // Rocket Escape Pod
};

const BLOOM_HEX_RGB = {
  CORAL: [1.0, 0.42, 0.42],
  GOLD: [0.94, 0.70, 0.20],
  VIOLET: [0.66, 0.50, 0.98],
  CYAN: [0.15, 0.78, 0.85],
};

export function getRoomMeta(roomId) {
  return STATION_ROOMS.find((r) => r.id === roomId) || STATION_ROOMS[0];
}

export function getNextRoomId(roomId) {
  const idx = STATION_ROOMS.findIndex((r) => r.id === roomId);
  if (idx < 0 || idx >= STATION_ROOMS.length - 1) return null;
  return STATION_ROOMS[idx + 1].id;
}

export function getPrevRoomId(roomId) {
  const idx = STATION_ROOMS.findIndex((r) => r.id === roomId);
  if (idx <= 0) return null;
  return STATION_ROOMS[idx - 1].id;
}

export function isRoomSolved(roomState, roomId) {
  if (!roomState) return false;
  switch (roomId) {
    case 'power':
      return Boolean(roomState.power?.breakersSolved);
    case 'radio':
      return Boolean(roomState.radio?.mapSolved);
    case 'air':
      return Boolean(roomState.air?.bloomSolved);
    case 'stars':
      return Boolean(roomState.stars?.mirrorSolved);
    case 'computer':
      return Boolean(roomState.computer?.passwordSolved);
    case 'launchbay':
      return Boolean(roomState.launchBay?.launched);
    default:
      return false;
  }
}

export function isRoomUnlocked(roomState, roomId) {
  const idx = STATION_ROOMS.findIndex((r) => r.id === roomId);
  if (idx <= 0) return idx === 0;
  return isRoomSolved(roomState, STATION_ROOMS[idx - 1].id);
}

export function isComputerUnlocked(roomState) {
  return isRoomUnlocked(roomState, 'computer');
}

export function isPodBayUnlocked(roomState) {
  return isRoomUnlocked(roomState, 'launchbay');
}

export function getSpawnPositionForPlayer(_roomId, playerIndex = 0, totalPlayers = 1, fromSide = 'south') {
  const idx = Math.max(0, Number(playerIndex) || 0);
  const total = Math.max(1, Number(totalPlayers) || 1);
  const row = Math.floor(idx / 6);
  const col = idx % 6;
  const colsInRow = Math.min(6, Math.max(1, total - row * 6));
  const x = Math.max(-6.2, Math.min(6.2, (col - (colsInRow - 1) / 2) * 1.45));

  if (fromSide === 'north') {
    return {
      x: Number(x.toFixed(2)),
      z: Number(Math.min(-3.0, -4.5 + row * 1.1).toFixed(2)),
      yaw: Math.PI,
    };
  }
  return {
    x: Number(x.toFixed(2)),
    z: Number(Math.min(4.8, 2.4 + row * 1.2).toFixed(2)),
    yaw: 0,
  };
}

export function clampCameraToRoom(roomId, target, eye, margin = 0.55) {
  const meta = getRoomMeta(roomId);
  const minX = meta.minX + margin;
  const maxX = meta.maxX - margin;
  const minZ = meta.minZ + margin;
  const maxZ = meta.maxZ - margin;
  const maxY = (meta.id === 'launchbay' ? 5.2 : 4.0) - 0.35;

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
    Math.max(meta.minX + 0.4, Math.min(meta.maxX - 0.4, target[0] + dx * t)),
    Math.min(maxY, Math.max(0.9, target[1] + dy * t)),
    Math.max(meta.minZ + 0.4, Math.min(meta.maxZ - 0.4, target[2] + dz * t)),
  ];
}

function isPointWalkable(px, pz, roomId) {
  const meta = getRoomMeta(roomId);
  if (px < meta.minX || px > meta.maxX || pz < meta.minZ || pz > meta.maxZ) {
    return false;
  }
  const props = ROOM_SOLID_PROPS[meta.id] || [];
  for (const prop of props) {
    if (px >= prop.minX && px <= prop.maxX && pz >= prop.minZ && pz <= prop.maxZ) {
      return false;
    }
  }
  return true;
}

function canStandAt(x, z, roomId, radius = 0.42) {
  return (
    isPointWalkable(x - radius, z - radius, roomId) &&
    isPointWalkable(x + radius, z - radius, roomId) &&
    isPointWalkable(x - radius, z + radius, roomId) &&
    isPointWalkable(x + radius, z + radius, roomId)
  );
}

export function resolvePlayerMovement(roomId, curX, curZ, nextX, nextZ, _roomState) {
  const id = getRoomMeta(roomId).id;
  if (canStandAt(nextX, nextZ, id)) {
    return { x: nextX, z: nextZ };
  }
  if (canStandAt(nextX, curZ, id)) {
    return { x: nextX, z: curZ };
  }
  if (canStandAt(curX, nextZ, id)) {
    return { x: curX, z: nextZ };
  }
  return { x: curX, z: curZ };
}

export function getRoomAtPosition() {
  return STATION_ROOMS[0];
}

export function getNearbyInteractable(roomId, x, z, roomState) {
  let closest = null;
  let bestDist = Infinity;

  for (const item of INTERACTABLES) {
    if (item.roomId !== roomId) continue;
    const d = Math.hypot(x - item.x, z - item.z);
    if (d <= item.radius && d < bestDist) {
      bestDist = d;
      closest = item;
    }
  }

  const nextId = getNextRoomId(roomId);
  if (nextId && isRoomSolved(roomState, roomId)) {
    const d = Math.hypot(x - 0, z - -6.3);
    if (d <= 2.2 && d < bestDist) {
      bestDist = d;
      closest = { id: 'airlock-next', roomId, label: 'Enter Next Room', x: 0, y: 1.4, z: -6.3 };
    }
  }

  const prevId = getPrevRoomId(roomId);
  if (prevId) {
    const d = Math.hypot(x - 0, z - 6.3);
    if (d <= 2.1 && d < bestDist) {
      bestDist = d;
      closest = { id: 'airlock-prev', roomId, label: 'Return to Previous Room', x: 0, y: 1.4, z: 6.3 };
    }
  }

  return closest;
}

export function getExitAirlockTrigger(roomId, x, z, roomState) {
  const nextId = getNextRoomId(roomId);
  if (!nextId || !isRoomSolved(roomState, roomId)) return null;
  if (Math.abs(x) <= 1.55 && z <= -6.15) {
    return nextId;
  }
  return null;
}

export function getStandingLaunchPad(roomId, x, z, roomState) {
  if (roomId !== 'launchbay') return null;
  if (!roomState?.launchBay?.checklistSolved || roomState?.launchBay?.launched) return null;
  for (const pad of LAUNCH_PADS) {
    if (Math.hypot(x - pad.x, z - pad.z) <= pad.radius) {
      return pad.id;
    }
  }
  return null;
}

export function getWallSigns(roomId, mission, roomState) {
  const meta = getRoomMeta(roomId);
  const solved = isRoomSolved(roomState, meta.id);
  const nextId = getNextRoomId(meta.id);
  const signs = [];

  if (nextId) {
    signs.push({
      x: 0,
      y: 3.1,
      z: -6.65,
      title: 'EXIT AIRLOCK',
      text: solved ? 'OPEN — WALK THROUGH' : 'LOCKED',
      color: solved ? '#2ec47a' : '#ef5350',
    });
  }

  if (getPrevRoomId(meta.id)) {
    signs.push({
      x: 0,
      y: 2.9,
      z: 6.65,
      title: 'RETURN AIRLOCK',
      text: '[E] GO BACK',
      color: '#98a8b8',
    });
  }

  if (!mission) return signs;

  switch (meta.id) {
    case 'power':
      signs.push({
        x: -6.0,
        y: 2.6,
        z: -6.6,
        title: 'TORN LOG SIGN',
        text: mission.power?.wallClues?.[0] || 'Inspect Torn Poster',
        color: '#f0b232',
      });
      break;

    case 'radio':
      signs.push({
        x: -5.4,
        y: 2.6,
        z: -6.6,
        title: 'POST ALPHA BEARING',
        text: mission.radio?.posts?.alpha
          ? `Row ${mission.radio.posts.alpha.row} → ${mission.radio.posts.alpha.dirLabel}`
          : 'Due East',
        color: '#3b9eff',
      });
      break;

    case 'air':
      signs.push({
        x: -5.2,
        y: 2.6,
        z: -6.6,
        title: 'GREENHOUSE PLAQUE',
        text: mission.air?.wallClue || 'Inspect Plant Journal',
        color: '#2ec47a',
      });
      break;

    case 'stars':
      signs.push({
        x: -5.4,
        y: 2.6,
        z: -6.6,
        title: 'CONSTELLATION MYTH',
        text: mission.stars?.mythLines?.[0] || 'Read Myth Mural',
        color: '#26c6da',
      });
      break;

    case 'computer':
      signs.push({
        x: 0,
        y: 3.3,
        z: -1.2,
        title: 'HELIOS-9 CORE',
        text: solved ? 'AUTHORIZED' : 'PASSCODE REQUIRED',
        color: solved ? '#2ec47a' : '#ef5350',
      });
      break;

    case 'launchbay':
      for (const pad of LAUNCH_PADS) {
        const lit = roomState?.launchBay?.pads?.[pad.id];
        signs.push({
          x: pad.x,
          y: 1.25,
          z: pad.z,
          title: pad.label.toUpperCase(),
          text: lit ? 'ARMED' : roomState?.launchBay?.checklistSolved ? 'STEP IN ORDER' : 'CHECKLIST FIRST',
          color: lit ? '#2ec47a' : '#f0b232',
        });
      }
      signs.push({
        x: 0,
        y: 3.3,
        z: -5.2,
        title: 'ESCAPE POD',
        text: 'HELIOS-9 RESCUE',
        color: '#ffffff',
      });
      break;
  }

  return signs;
}

/**
 * Generates 3D geometry ONLY for the player's current isolated room (no upcoming rooms visible!).
 */
export function buildStationGeometryList(roomId, roomState, mission, timeSec = 0) {
  const meta = getRoomMeta(roomId);
  const id = meta.id;
  const items = [];
  const wallH = id === 'launchbay' ? 5.2 : 4.0;
  const wallColor = [0.22, 0.28, 0.36];
  const wallTrim = [0.28, 0.35, 0.44];
  const floorColor = [0.30, 0.36, 0.44];
  const accent = meta.rgb;
  const greenLamp = [0.18, 0.88, 0.64];
  const redLamp = [0.92, 0.28, 0.28];
  const solved = isRoomSolved(roomState, id);

  const addBox = (cx, cy, cz, sx, sy, sz, color, extra = {}) => {
    items.push({ shape: 'box', pos: [cx, cy, cz], scale: [sx, sy, sz], color, ...extra });
  };
  const addCyl = (cx, cy, cz, sx, sy, sz, color, extra = {}) => {
    items.push({ shape: 'cyl', pos: [cx, cy, cz], scale: [sx, sy, sz], color, ...extra });
  };
  const addWallSeg = (x1, x2, z1, z2, h = wallH, yBase = 0, color = wallColor) => {
    const sx = Math.max(0.28, Math.abs(x2 - x1));
    const sz = Math.max(0.28, Math.abs(z2 - z1));
    addBox((x1 + x2) / 2, yBase + h / 2, (z1 + z2) / 2, sx, h, sz, color, { texture: 'hull' });
  };
  const addConsolePedestal = (x, z, lit = false) => {
    addBox(x, 0.65, z, 1.85, 1.3, 1.0, [0.18, 0.22, 0.28]);
    addBox(x, 1.38, z, 1.45, 0.22, 0.68, lit ? greenLamp : accent, { emissive: 0.78 });
  };

  // Floor slab for this single room (-9..9, -7..7)
  addBox(0, -0.1, 0, 18.0, 0.2, 14.0, floorColor, { texture: 'tile' });
  // Colored room accent border stripe on floor
  addBox(0, 0.015, -6.5, 16.8, 0.03, 0.28, accent, { emissive: 0.28 });
  addBox(0, 0.015, 6.5, 16.8, 0.03, 0.28, accent, { emissive: 0.2 });

  // Perimeter walls (West, East, North, South)
  addWallSeg(-9.15, -8.85, -7, 7);
  addWallSeg(8.85, 9.15, -7, 7);

  // North wall: doorway gap [-2.2, 2.2] if there is a next room, otherwise space window in launchbay
  if (getNextRoomId(id)) {
    addWallSeg(-9, -2.2, -7.15, -6.85);
    addWallSeg(2.2, 9, -7.15, -6.85);
    addWallSeg(-2.2, 2.2, -7.15, -6.85, wallH - 3.4, 3.4, wallTrim); // Header above door

    // Sliding Exit Airlock door
    const exitDoorX = solved ? -4.4 : 0;
    addBox(exitDoorX, 1.75, -7.0, 4.3, 3.5, 0.24, [0.22, 0.28, 0.35]);
    addBox(exitDoorX, 2.2, -6.85, 3.0, 0.22, 0.08, solved ? greenLamp : redLamp, { emissive: 0.85 });
  } else {
    // Launch Bay North Hangar View Window Sill
    addWallSeg(-9, 9, -7.15, -6.85, 1.05, 0, wallTrim);
  }

  // South wall: return doorway gap in Rooms 2-6, solid wall in Room 1
  if (getPrevRoomId(id)) {
    addWallSeg(-9, -2.2, 6.85, 7.15);
    addWallSeg(2.2, 9, 6.85, 7.15);
    addWallSeg(-2.2, 2.2, 6.85, 7.15, wallH - 3.4, 3.4, wallTrim);
    addBox(0, 1.75, 7.0, 4.3, 3.5, 0.24, [0.20, 0.25, 0.32]);
    addBox(0, 2.2, 6.85, 2.8, 0.18, 0.08, [0.58, 0.68, 0.78], { emissive: 0.5 });
  } else {
    addWallSeg(-9, 9, 6.85, 7.15);
  }

  // Solid ceiling / roof slab + overhead lighting strips
  addBox(0, wallH + 0.12, 0, 18.6, 0.24, 14.6, [0.24, 0.30, 0.38], { texture: 'hull', emissive: 0.18 });
  addBox(-4.5, wallH - 0.04, 0, 0.32, 0.08, 11.2, [0.78, 0.88, 0.96], { emissive: 0.68 });
  addBox(4.5, wallH - 0.04, 0, 0.32, 0.08, 11.2, [0.78, 0.88, 0.96], { emissive: 0.68 });

  // Console pedestals in current room
  for (const item of INTERACTABLES) {
    if (item.roomId !== id) continue;
    let itemLit = false;
    if (item.id === 'power-poster') itemLit = Boolean(roomState?.power?.logSolved);
    if (item.id === 'power-grid') itemLit = Boolean(roomState?.power?.gridSolved);
    if (item.id === 'power-breakers') itemLit = Boolean(roomState?.power?.breakersSolved);
    if (item.id === 'radio-tuner') itemLit = Boolean(roomState?.radio?.tunerSolved);
    if (item.id === 'radio-decoder') itemLit = Boolean(roomState?.radio?.decoderSolved);
    if (item.id === 'radio-map') itemLit = Boolean(roomState?.radio?.mapSolved);
    if (item.id === 'garden-journal') itemLit = Boolean(roomState?.air?.recipeSolved);
    if (item.id === 'garden-recipe') itemLit = Boolean(roomState?.air?.recipeSolved);
    if (item.id === 'garden-bloom') itemLit = Boolean(roomState?.air?.bloomSolved);
    if (item.id === 'star-myth') itemLit = Boolean(roomState?.stars?.constellationSolved);
    if (item.id === 'star-constellation') itemLit = Boolean(roomState?.stars?.constellationSolved);
    if (item.id === 'star-mirror') itemLit = Boolean(roomState?.stars?.mirrorSolved);
    if (item.id === 'comp-logs') itemLit = Boolean(roomState?.computer?.logsSolved);
    if (item.id === 'comp-timeline') itemLit = Boolean(roomState?.computer?.timelineSolved);
    if (item.id === 'comp-password') itemLit = Boolean(roomState?.computer?.passwordSolved);
    if (item.id === 'pod-checklist') itemLit = Boolean(roomState?.launchBay?.checklistSolved);
    if (item.id === 'pod-launch') itemLit = Boolean(roomState?.launchBay?.launched);

    if (item.id !== 'star-constellation' && item.id !== 'comp-password') {
      addConsolePedestal(item.x, item.z, itemLit);
    }
  }

  // Room-specific 3D props & visual feedback
  if (id === 'power') {
    // Wall Torn Poster board + Generator Coils
    addBox(-6.2, 2.35, -6.82, 2.8, 1.7, 0.14, [0.92, 0.85, 0.68], { emissive: 0.12 });
    addCyl(-6.4, 1.4, 2.7, 1.4, 2.8, 1.4, [0.28, 0.34, 0.42]);
    addCyl(-6.4, 2.95, 2.7, 1.55, 0.32, 1.55, solved ? greenLamp : accent, { emissive: 0.78 });
    addCyl(7.6, 1.4, 2.7, 1.1, 2.8, 1.1, [0.28, 0.34, 0.42]);
  } else if (id === 'radio') {
    // Rotating Radar Dish & Post Alpha wall placard
    addBox(-5.6, 2.4, -6.82, 3.0, 1.3, 0.14, [0.12, 0.22, 0.34]);
    addCyl(6.5, 1.1, 2.7, 1.1, 2.2, 1.1, [0.35, 0.40, 0.48]);
    addBox(6.5, 2.6, 2.7, 2.0, 0.22, 2.0, [0.76, 0.84, 0.92], { rotX: 0.45, rotY: timeSec * 0.6 });
    addBox(6.5, 3.25, 2.7, 0.14, 0.9, 0.14, solved ? greenLamp : accent, { emissive: 0.9 });
  } else if (id === 'air') {
    // 3 Planter Boxes that visually bloom in mission.air.bloomColors when recipeSolved!
    const bloomed = Boolean(roomState?.air?.recipeSolved);
    const bloomIds = mission?.air?.bloomColors || ['CORAL', 'GOLD', 'VIOLET'];
    [-5.2, 0, 5.2].forEach((px, idx) => {
      addBox(px, 0.45, -5.3, 3.0, 0.9, 1.3, [0.25, 0.32, 0.34]);
      const col = bloomed ? BLOOM_HEX_RGB[bloomIds[idx]] || greenLamp : [0.14, 0.45, 0.26];
      addBox(px, 1.08, -5.3, 2.5, 0.45, 0.9, col, { emissive: bloomed ? 0.65 : 0.12 });
    });
  } else if (id === 'stars') {
    // Star Room: wide panoramic space window on West/East upper walls + circular Star Table
    addBox(-8.9, 2.3, 0, 0.2, 2.0, 6.2, [0.08, 0.16, 0.24], { emissive: 0.2 });
    addCyl(0, 0.65, 0, 2.4, 1.3, 2.4, [0.18, 0.25, 0.32]);
    addCyl(
      0,
      1.38,
      0,
      2.1,
      0.14,
      2.1,
      roomState?.stars?.constellationSolved ? greenLamp : accent,
      { emissive: 0.85 },
    );
  } else if (id === 'computer') {
    // Rotating Mainframe Core
    addBox(0, 1.2, -1.2, 2.1, 2.4, 2.1, [0.14, 0.18, 0.24]);
    addBox(0, 2.9 + Math.sin(timeSec * 2.2) * 0.14, -1.2, 1.3, 1.3, 1.3, solved ? greenLamp : accent, {
      rotY: timeSec * 0.8,
      emissive: 0.78,
    });
  } else if (id === 'launchbay') {
    // 4 Glowing Floor Launch Pads
    for (const pad of LAUNCH_PADS) {
      const armed = Boolean(roomState?.launchBay?.pads?.[pad.id]);
      addCyl(
        pad.x,
        0.06,
        pad.z,
        2.1,
        0.12,
        2.1,
        armed ? [0.16, 0.92, 0.58] : roomState?.launchBay?.checklistSolved ? [0.94, 0.70, 0.20] : [0.35, 0.40, 0.46],
        { emissive: armed ? 0.85 : 0.35 },
      );
    }

    // Rocket Escape Pod at North Hangar
    addCyl(0, 1.9, -5.2, 2.8, 3.8, 2.8, [0.92, 0.94, 0.97]);
    addCyl(0, 4.3, -5.2, 2.0, 1.2, 2.0, [0.94, 0.44, 0.18]);
    addBox(-1.6, 1.2, -5.2, 0.8, 1.8, 0.3, [0.94, 0.44, 0.18]);
    addBox(1.6, 1.2, -5.2, 0.8, 1.8, 0.3, [0.94, 0.44, 0.18]);
    addBox(0, 2.1, -3.7, 0.9, 1.2, 0.2, [0.18, 0.78, 0.92], { emissive: 0.65 });
  }

  return items;
}

export const SPACE_STATION_WORLD_MAP = {
  theme: 'space',
  rooms: STATION_ROOMS,
  interactables: INTERACTABLES,
  launchPads: LAUNCH_PADS,
  getRoomMeta,
  getNextRoomId,
  getPrevRoomId,
  isRoomSolved,
  isRoomUnlocked,
  getSpawnPositionForPlayer,
  clampCameraToRoom,
  resolvePlayerMovement,
  getNearbyInteractable,
  getExitTrigger: getExitAirlockTrigger,
  getStandingFloorTrigger: getStandingLaunchPad,
  getWallSigns,
  buildGeometryList: buildStationGeometryList,
};

