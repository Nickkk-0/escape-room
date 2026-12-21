/**
 * Isolated 4-Room Victorian Manor Map for "The Midnight Will" (Vance Manor).
 * Mirrors the worldMap plugin interface consumed by WorldController.
 */

export const MANOR_ROOMS = [
  {
    id: 'foyer',
    index: 1,
    code: 'R1',
    name: 'The Grand Foyer',
    color: '#e8a435',
    rgb: [0.91, 0.64, 0.21],
    cue: 'Inspect the Coat-Check Box and the Suspect Portraits, then set the Grandfather Clock.',
    minX: -9,
    maxX: 9,
    minZ: -7,
    maxZ: 7,
  },
  {
    id: 'conservatory',
    index: 2,
    code: 'R2',
    name: 'The Glass Conservatory',
    color: '#34b876',
    rgb: [0.20, 0.72, 0.46],
    cue: 'Weigh the 3 poison jars and inspect the blueprint with the Red Filter, then set the 4-Valve Terrarium.',
    minX: -9,
    maxX: 9,
    minZ: -7,
    maxZ: 7,
  },
  {
    id: 'library',
    index: 3,
    code: 'R3',
    name: 'The Library & Apothecary',
    color: '#4f8ff0',
    rgb: [0.31, 0.56, 0.94],
    cue: 'Cross-check suspect alibis and inspect the 4 toxicology vials, then unlock the Secret Bookcase.',
    minX: -9,
    maxX: 9,
    minZ: -7,
    maxZ: 7,
  },
  {
    id: 'study',
    index: 4,
    code: 'R4',
    name: "Lord Vance's Study",
    color: '#d9534f',
    rgb: [0.85, 0.33, 0.31],
    cue: 'Piece together the audit ledger with UV light and set the Fast Mantel Clock, then open the Final Testament Safe!',
    minX: -9,
    maxX: 9,
    minZ: -7,
    maxZ: 7,
  },
];

export const MANOR_INTERACTABLES = [
  // Room 1: The Grand Foyer
  { id: 'foyer-seating', roomId: 'foyer', label: 'Coat-Check Box & Guestbook', x: -6.0, y: 1.2, z: -1.4, radius: 2.6 },
  { id: 'foyer-portraits', roomId: 'foyer', label: 'Suspect Portraits & Cryptex', x: 6.0, y: 1.2, z: -1.4, radius: 2.6 },
  { id: 'foyer-clock', roomId: 'foyer', label: 'Grandfather Clock', x: 0, y: 1.5, z: -4.2, radius: 2.8 },

  // Room 2: The Glass Conservatory
  { id: 'cons-scale', roomId: 'conservatory', label: 'Poison Scale & Tool Box', x: -6.0, y: 1.2, z: -1.4, radius: 2.6 },
  { id: 'cons-blueprint', roomId: 'conservatory', label: 'Red-Filter Blueprint & Lockbox', x: 6.0, y: 1.2, z: -1.4, radius: 2.6 },
  { id: 'cons-valves', roomId: 'conservatory', label: '4-Valve Terrarium', x: 0, y: 1.3, z: -3.8, radius: 2.8 },

  // Room 3: The Library & Apothecary
  { id: 'lib-alibi', roomId: 'library', label: 'Alibi Board & Apothecary Cabinet', x: -6.0, y: 1.2, z: -1.4, radius: 2.6 },
  { id: 'lib-toxicology', roomId: 'library', label: 'Toxicology Vials & Desk Drawer', x: 6.0, y: 1.2, z: -1.4, radius: 2.6 },
  { id: 'lib-bookcase', roomId: 'library', label: 'Secret Bookcase', x: 0, y: 1.4, z: -4.4, radius: 2.8 },

  // Room 4: Lord Vance's Study
  { id: 'study-ledger', roomId: 'study', label: 'Fireplace Tray & Mantel Box', x: -6.0, y: 1.2, z: -1.4, radius: 2.6 },
  { id: 'study-clock', roomId: 'study', label: 'Study Mantel Clock', x: 6.0, y: 1.2, z: -1.4, radius: 2.6 },
  { id: 'study-safe', roomId: 'study', label: 'Final Testament Safe', x: 0, y: 1.4, z: -4.6, radius: 2.8 },
];

const ROOM_SOLID_PROPS = {
  foyer: [{ minX: -1.0, maxX: 1.0, minZ: -5.0, maxZ: -3.5 }], // Grandfather Clock base
  conservatory: [{ minX: -1.1, maxX: 1.1, minZ: -4.6, maxZ: -3.0 }], // Central terrarium pedestal
  library: [],
  study: [{ minX: -8.8, maxX: -7.2, minZ: -2.5, maxZ: -0.3 }], // Fireplace hearth box
};

export function getRoomMeta(roomId) {
  return MANOR_ROOMS.find((r) => r.id === roomId) || MANOR_ROOMS[0];
}

export function getNextRoomId(roomId) {
  const idx = MANOR_ROOMS.findIndex((r) => r.id === roomId);
  if (idx < 0 || idx >= MANOR_ROOMS.length - 1) return null;
  return MANOR_ROOMS[idx + 1].id;
}

export function getPrevRoomId(roomId) {
  const idx = MANOR_ROOMS.findIndex((r) => r.id === roomId);
  if (idx <= 0) return null;
  return MANOR_ROOMS[idx - 1].id;
}

export function isRoomSolved(roomState, roomId) {
  if (!roomState) return false;
  switch (roomId) {
    case 'foyer':
      return Boolean(roomState.foyer?.clockSolved);
    case 'conservatory':
      return Boolean(roomState.conservatory?.valvesSolved);
    case 'library':
      return Boolean(roomState.library?.bookcaseSolved);
    case 'study':
      return Boolean(roomState.study?.safeSolved);
    default:
      return false;
  }
}

export function isRoomUnlocked(roomState, roomId) {
  const idx = MANOR_ROOMS.findIndex((r) => r.id === roomId);
  if (idx <= 0) return idx === 0;
  return isRoomSolved(roomState, MANOR_ROOMS[idx - 1].id);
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
      z: Number(Math.min(-1.8, -2.5 + row * 1.1).toFixed(2)),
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

  const dx = eye[0] - target[0];
  const dy = eye[1] - target[1];
  const dz = eye[2] - target[2];

  let t = 1.0;
  if (dx > 0.0001 && eye[0] > maxX) t = Math.min(t, (maxX - target[0]) / dx);
  if (dx < -0.0001 && eye[0] < minX) t = Math.min(t, (minX - target[0]) / dx);
  if (dz > 0.0001 && eye[2] > maxZ) t = Math.min(t, (maxZ - target[2]) / dz);
  if (dz < -0.0001 && eye[2] < minZ) t = Math.min(t, (minZ - target[2]) / dz);

  t = Math.max(0.18, Math.min(1.0, t));

  return [
    Math.max(meta.minX + 0.4, Math.min(meta.maxX - 0.4, target[0] + dx * t)),
    Math.max(0.9, target[1] + dy * t),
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

export function resolvePlayerMovement(roomId, curX, curZ, nextX, nextZ) {
  const id = getRoomMeta(roomId).id;
  if (canStandAt(nextX, nextZ, id)) return { x: nextX, z: nextZ };
  if (canStandAt(nextX, curZ, id)) return { x: nextX, z: curZ };
  if (canStandAt(curX, nextZ, id)) return { x: curX, z: nextZ };
  return { x: curX, z: curZ };
}

export function getNearbyInteractable(roomId, x, z, roomState) {
  let closest = null;
  let bestDist = Infinity;

  for (const item of MANOR_INTERACTABLES) {
    if (item.roomId !== roomId) continue;
    const d = Math.hypot(x - item.x, z - item.z);
    if (d <= item.radius && d < bestDist) {
      bestDist = d;
      closest = item;
    }
  }

  const nextId = getNextRoomId(roomId);
  if (nextId && isRoomSolved(roomState, roomId)) {
    const nextMeta = getRoomMeta(nextId);
    const d = Math.hypot(x - 0, z - -6.3);
    if (d <= 2.2 && d < bestDist) {
      bestDist = d;
      closest = { id: 'airlock-next', roomId, label: `Enter ${nextMeta.name}`, x: 0, y: 1.4, z: -6.3 };
    }
  }

  const prevId = getPrevRoomId(roomId);
  if (prevId) {
    const prevMeta = getRoomMeta(prevId);
    const d = Math.hypot(x - 0, z - 6.3);
    if (d <= 2.1 && d < bestDist) {
      bestDist = d;
      closest = { id: 'airlock-prev', roomId, label: `Return to ${prevMeta.name}`, x: 0, y: 1.4, z: 6.3 };
    }
  }

  if (closest?.id === 'study-safe' && !roomState?.study?.clockSolved) {
    return { ...closest, label: 'Concealed Wall Panel' };
  }

  return closest;
}

export function getExitTrigger(roomId, x, z, roomState) {
  const nextId = getNextRoomId(roomId);
  if (!nextId || !isRoomSolved(roomState, roomId)) return null;
  if (Math.abs(x) <= 1.55 && z <= -6.15) {
    return nextId;
  }
  return null;
}

export function getWallSigns(roomId, _mission, roomState) {
  const meta = getRoomMeta(roomId);
  const solved = isRoomSolved(roomState, meta.id);
  const nextId = getNextRoomId(meta.id);
  const signs = [];

  if (nextId) {
    const nextMeta = getRoomMeta(nextId);
    signs.push({
      x: 0,
      y: 2.95,
      z: -6.65,
      title: `DOOR TO ${nextMeta.code}`,
      text: solved ? `OPEN — ${nextMeta.name.toUpperCase()}` : 'LOCKED',
      color: solved ? '#34b876' : '#d9534f',
    });
  }

  if (getPrevRoomId(meta.id)) {
    signs.push({
      x: 0,
      y: 2.95,
      z: 6.65,
      title: 'RETURN DOOR',
      text: '[E] PREVIOUS ROOM',
      color: '#c8b89a',
    });
  }

  switch (meta.id) {
    case 'foyer':
      signs.push(
        {
          x: -6.0,
          y: 2.0,
          z: -1.4,
          title: 'PUZZLE 1A',
          text: roomState?.foyer?.seatingSolved ? 'SOLVED (372)' : 'Coat-Check Box',
          color: roomState?.foyer?.seatingSolved ? '#34b876' : '#e8a435',
        },
        {
          x: 6.0,
          y: 2.0,
          z: -1.4,
          title: 'PUZZLE 1B',
          text: roomState?.foyer?.portraitsSolved ? 'SOLVED (TIME)' : 'Suspect Portraits',
          color: roomState?.foyer?.portraitsSolved ? '#34b876' : '#2ec4b6',
        },
        {
          x: 0,
          y: 2.05,
          z: -4.2,
          title: 'PUZZLE 1C',
          text: roomState?.foyer?.clockSolved ? 'UNLOCKED (11:30)' : 'Grandfather Clock',
          color: roomState?.foyer?.clockSolved ? '#34b876' : '#e8a435',
        },
      );
      break;

    case 'conservatory':
      signs.push(
        {
          x: -6.0,
          y: 2.0,
          z: -1.4,
          title: 'PUZZLE 2A',
          text: roomState?.conservatory?.scaleSolved ? 'SOLVED (485)' : 'Poison Scale',
          color: roomState?.conservatory?.scaleSolved ? '#34b876' : '#e8a435',
        },
        {
          x: 6.0,
          y: 2.0,
          z: -1.4,
          title: 'PUZZLE 2B',
          text: roomState?.conservatory?.blueprintSolved ? 'SOLVED (LEAF)' : 'Red-Filter Blueprint',
          color: roomState?.conservatory?.blueprintSolved ? '#34b876' : '#2ec4b6',
        },
        {
          x: 0,
          y: 2.0,
          z: -3.8,
          title: 'PUZZLE 2C',
          text: roomState?.conservatory?.valvesSolved ? 'LIBRARY KEY DROPPED' : '4-Valve Terrarium',
          color: roomState?.conservatory?.valvesSolved ? '#34b876' : '#e8a435',
        },
      );
      break;

    case 'library':
      signs.push(
        {
          x: -6.0,
          y: 2.0,
          z: -1.4,
          title: 'PUZZLE 3A',
          text: roomState?.library?.alibiSolved ? 'SOLVED (6209)' : 'Alibi Board',
          color: roomState?.library?.alibiSolved ? '#34b876' : '#e8a435',
        },
        {
          x: 6.0,
          y: 2.0,
          z: -1.4,
          title: 'PUZZLE 3B',
          text: roomState?.library?.toxicologySolved ? 'SOLVED (DIGI)' : 'Toxicology Vials',
          color: roomState?.library?.toxicologySolved ? '#34b876' : '#2ec4b6',
        },
        {
          x: 0,
          y: 2.0,
          z: -4.4,
          title: 'PUZZLE 3C',
          text: roomState?.library?.bookcaseSolved ? 'PASSAGE OPEN' : 'Secret Bookcase',
          color: roomState?.library?.bookcaseSolved ? '#34b876' : '#4f8ff0',
        },
      );
      break;

    case 'study':
      signs.push(
        {
          x: -6.0,
          y: 2.0,
          z: -1.4,
          title: 'PUZZLE 4A',
          text: roomState?.study?.ledgerSolved ? 'SOLVED (8841)' : 'Audit Ledger & UV Box',
          color: roomState?.study?.ledgerSolved ? '#34b876' : '#e8a435',
        },
        {
          x: 6.0,
          y: 2.0,
          z: -1.4,
          title: 'PUZZLE 4B',
          text: roomState?.study?.clockSolved ? 'SOLVED (11:20)' : 'Fast Mantel Clock',
          color: roomState?.study?.clockSolved ? '#34b876' : '#2ec4b6',
        },
        {
          x: 0,
          y: 2.0,
          z: -4.6,
          title: 'FINALE · 4C',
          text: roomState?.study?.safeSolved
            ? 'WILL RECOVERED!'
            : roomState?.study?.clockSolved
              ? 'FINAL TESTAMENT SAFE'
              : 'Hidden Panel (Solve Clock)',
          color: roomState?.study?.safeSolved ? '#34b876' : roomState?.study?.clockSolved ? '#e8a435' : '#d9534f',
        },
      );
      break;
  }

  return signs;
}

/**
 * Generates atmospheric 3D geometry strictly for the active isolated Vance Manor room.
 */
export function buildManorGeometryList(roomId, roomState, _mission, timeSec = 0) {
  const meta = getRoomMeta(roomId);
  const id = meta.id;
  const items = [];
  const wallH = 4.2;
  const solved = isRoomSolved(roomState, id);

  const brass = [0.85, 0.65, 0.28];
  const darkWood = [0.26, 0.16, 0.10];
  const walnut = [0.36, 0.22, 0.13];
  const burgundy = [0.46, 0.12, 0.15];
  const cream = [0.88, 0.83, 0.72];
  const greenLamp = [0.20, 0.85, 0.56];
  const redLamp = [0.88, 0.26, 0.26];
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
  const addDesk = (x, z, lit = false, accentCol = brass) => {
    addBox(x, 0.58, z, 2.0, 1.16, 1.1, walnut);
    addBox(x, 1.18, z, 2.15, 0.08, 1.22, darkWood);
    addBox(x, 1.28, z, 1.35, 0.12, 0.62, lit ? greenLamp : accentCol, { emissive: lit ? 0.58 : 0.28 });
  };

  // Floor & perimeter walls per room theme
  if (id === 'foyer') {
    addBox(0, -0.1, 0, 18.0, 0.2, 14.0, [0.92, 0.89, 0.84], { texture: 'marble' });
    // Burgundy grand runner rug
    addBox(0, 0.015, 0.8, 3.6, 0.03, 11.4, burgundy);
    addBox(-1.72, 0.02, 0.8, 0.12, 0.03, 11.4, brass);
    addBox(1.72, 0.02, 0.8, 0.12, 0.03, 11.4, brass);

    addWallSeg(-9.15, -8.85, -7, 7);
    addWallSeg(8.85, 9.15, -7, 7);
    addWallSeg(-9, 9, 6.85, 7.15);
    addSconce(-8.7, 2.5, -2.5);
    addSconce(-8.7, 2.5, 2.5);
    addSconce(8.7, 2.5, -2.5);
    addSconce(8.7, 2.5, 2.5);
  } else if (id === 'conservatory') {
    addBox(0, -0.1, 0, 18.0, 0.2, 14.0, [0.24, 0.30, 0.28], { texture: 'tile' });
    // Iron-mullion glass walls so the moonlit night shines through
    addWallSeg(-9.15, -8.85, -7, 7, 1.1, 0, [0.18, 0.24, 0.22], 'tile');
    addWallSeg(-9.15, -8.85, -7, 7, 3.1, 1.1, [0.65, 0.82, 0.88], 'glass');
    addWallSeg(8.85, 9.15, -7, 7, 1.1, 0, [0.18, 0.24, 0.22], 'tile');
    addWallSeg(8.85, 9.15, -7, 7, 3.1, 1.1, [0.65, 0.82, 0.88], 'glass');
    addWallSeg(-9, -2.2, 6.85, 7.15, 4.2, 0, [0.22, 0.29, 0.26], 'tile');
    addWallSeg(2.2, 9, 6.85, 7.15, 4.2, 0, [0.22, 0.29, 0.26], 'tile');
    addWallSeg(-2.2, 2.2, 6.85, 7.15, 0.7, 3.5, [0.20, 0.26, 0.24], 'tile');
  } else if (id === 'library') {
    addBox(0, -0.1, 0, 18.0, 0.2, 14.0, [0.88, 0.78, 0.64], { texture: 'parquet' });
    addBox(0, 0.015, 0.4, 11.2, 0.03, 6.8, [0.16, 0.29, 0.25]); // Library Persian rug base
    addWallSeg(-9.15, -8.85, -7, 7, wallH, 0, [0.95, 0.90, 0.84], 'bookshelf');
    addWallSeg(8.85, 9.15, -7, 7, wallH, 0, [0.95, 0.90, 0.84], 'bookshelf');
    addWallSeg(-9, -2.2, 6.85, 7.15, wallH, 0, [0.95, 0.90, 0.84], 'bookshelf');
    addWallSeg(2.2, 9, 6.85, 7.15, wallH, 0, [0.95, 0.90, 0.84], 'bookshelf');
    addWallSeg(-2.2, 2.2, 6.85, 7.15, 0.7, 3.5, darkWood, 'tile');
    addSconce(-8.7, 2.6, 0);
    addSconce(8.7, 2.6, 0);
  } else {
    // Study
    addBox(0, -0.1, 0, 18.0, 0.2, 14.0, [0.84, 0.74, 0.60], { texture: 'parquet' });
    addBox(0, 0.015, 0.3, 10.0, 0.03, 6.5, burgundy);
    addWallSeg(-9.15, -8.85, -7, 7, wallH, 0, [0.68, 0.56, 0.46], 'wainscot');
    addWallSeg(8.85, 9.15, -7, 7, wallH, 0, [0.68, 0.56, 0.46], 'wainscot');
    addWallSeg(-9, -2.2, 6.85, 7.15, wallH, 0, [0.68, 0.56, 0.46], 'wainscot');
    addWallSeg(2.2, 9, 6.85, 7.15, wallH, 0, [0.68, 0.56, 0.46], 'wainscot');
    addWallSeg(-2.2, 2.2, 6.85, 7.15, 0.7, 3.5, darkWood, 'tile');
    addSconce(-4.4, 2.6, -6.7);
    addSconce(4.4, 2.6, -6.7);
  }

  // North wall & doorway/exit
  if (getNextRoomId(id)) {
    const northTex = id === 'conservatory' ? 'glass' : id === 'library' ? 'bookshelf' : 'wainscot';
    const northCol = id === 'conservatory' ? [0.65, 0.82, 0.88] : [0.80, 0.74, 0.64];
    addWallSeg(-9, -2.2, -7.15, -6.85, wallH, 0, northCol, northTex);
    addWallSeg(2.2, 9, -7.15, -6.85, wallH, 0, northCol, northTex);
    addWallSeg(-2.2, 2.2, -7.15, -6.85, 0.75, 3.45, darkWood, 'tile');

    // Sliding mahogany double door (or revolving bookcase in library)
    const exitDoorX = solved ? -4.4 : 0;
    addBox(exitDoorX, 1.72, -7.0, 4.3, 3.44, 0.28, id === 'library' ? [0.40, 0.25, 0.15] : darkWood, {
      texture: id === 'library' ? 'bookshelf' : 'wainscot',
    });
    addBox(exitDoorX, 2.15, -6.82, 2.6, 0.20, 0.08, solved ? greenLamp : redLamp, { emissive: 0.75 });
  } else {
    // Study North wall behind the Final Testament Safe
    addWallSeg(-9, 9, -7.15, -6.85, wallH, 0, [0.65, 0.54, 0.44], 'wainscot');
  }

  // South return door visual on Rooms 2-4
  if (getPrevRoomId(id)) {
    addBox(0, 1.72, 7.0, 4.3, 3.44, 0.24, darkWood);
    addBox(0, 2.15, 6.84, 2.4, 0.16, 0.08, brass, { emissive: 0.32 });
  }

  // Room-specific focal props & interactive stations
  if (id === 'foyer') {
    // Puzzle 1A: Coat-Check Desk & Padlock Box
    addDesk(-6.0, -1.4, Boolean(roomState?.foyer?.seatingSolved), brass);
    addBox(-6.0, 1.48, -1.4, 0.65, 0.42, 0.48, [0.45, 0.26, 0.14]);
    addBox(-6.0, 1.46, -1.14, 0.16, 0.18, 0.06, roomState?.foyer?.seatingSolved ? greenLamp : brass, { emissive: 0.65 });

    // Puzzle 1B: Parlor Cryptex Table + 4 Suspect Portraits on East Wall
    addDesk(6.0, -1.4, Boolean(roomState?.foyer?.portraitsSolved), [0.18, 0.76, 0.72]);
    [-3.6, -1.2, 1.2, 3.6].forEach((pz, i) => {
      addBox(8.78, 2.25, pz, 0.12, 1.5, 1.25, brass);
      const tone = [
        [0.42, 0.28, 0.24],
        [0.24, 0.36, 0.32],
        [0.28, 0.24, 0.38],
        [0.34, 0.30, 0.26],
      ][i];
      addBox(8.70, 2.25, pz, 0.08, 1.22, 0.98, tone);
    });

    // Converge: Tall Grandfather Clock Tower (North-Center)
    addBox(0, 1.65, -4.25, 1.7, 3.3, 1.2, darkWood);
    addBox(0, 3.38, -4.25, 1.95, 0.24, 1.4, walnut);
    addCyl(0, 2.65, -3.62, 1.05, 0.12, 1.05, cream, { rotX: Math.PI / 2, emissive: 0.15 });
    // Pendulum behind window
    const pendSwing = roomState?.foyer?.pendulumUnlocked ? Math.sin(timeSec * 3.1) * 0.26 : 0;
    addBox(0, 1.25, -3.60, 0.16, 1.05, 0.08, brass, { rotZ: pendSwing, emissive: 0.35 });
    addCyl(
      Math.sin(pendSwing) * 0.5,
      0.72,
      -3.58,
      0.38,
      0.08,
      0.38,
      roomState?.foyer?.clockSolved ? greenLamp : brass,
      { rotX: Math.PI / 2, emissive: 0.65 },
    );
  } else if (id === 'conservatory') {
    // Lush Planter Troughs with Foxglove & Ferns
    [-5.8, 5.8].forEach((px) => {
      addBox(px, 0.45, -5.8, 3.4, 0.9, 1.3, [0.22, 0.28, 0.24]);
      addBox(px, 1.02, -5.8, 2.8, 0.38, 0.9, [0.16, 0.52, 0.30]);
      addCyl(px - 0.8, 1.45, -5.8, 0.25, 0.72, 0.25, [0.58, 0.36, 0.78], { emissive: 0.2 });
      addCyl(px + 0.6, 1.38, -5.8, 0.22, 0.60, 0.22, [0.68, 0.42, 0.86], { emissive: 0.2 });
    });

    // Puzzle 2A: Potting Bench & 3 Poison Jars
    addDesk(-6.0, -1.4, Boolean(roomState?.conservatory?.scaleSolved), brass);
    addCyl(-6.6, 1.55, -1.4, 0.28, 0.48, 0.28, [0.62, 0.42, 0.88], { emissive: 0.3 });
    addCyl(-6.0, 1.55, -1.4, 0.28, 0.48, 0.28, [0.20, 0.72, 0.46], { emissive: 0.3 });
    addCyl(-5.4, 1.55, -1.4, 0.28, 0.48, 0.28, [0.88, 0.32, 0.32], { emissive: 0.3 });

    // Puzzle 2B: Drafting Table & Red-Filter Blueprint
    addDesk(6.0, -1.4, Boolean(roomState?.conservatory?.blueprintSolved), [0.18, 0.76, 0.72]);
    addBox(6.0, 1.32, -1.4, 1.2, 0.06, 0.72, [0.14, 0.34, 0.68], { emissive: 0.25 });

    // Converge: 4-Valve Glass Terrarium with Floating Library Key
    addBox(0, 0.62, -3.8, 2.0, 1.24, 1.4, [0.20, 0.28, 0.26]);
    addBox(0, 1.85, -3.8, 1.75, 1.25, 1.2, [0.72, 0.90, 0.94], { texture: 'glass' });
    if (!roomState?.conservatory?.valvesSolved) {
      addBox(0, 1.85 + Math.sin(timeSec * 2.5) * 0.10, -3.8, 0.55, 0.16, 0.22, brass, {
        rotY: timeSec * 1.4,
        emissive: 0.72,
      });
    }
    [-0.95, -0.32, 0.32, 0.95].forEach((vx) => {
      addCyl(vx, 0.95, -3.05, 0.36, 0.10, 0.36, roomState?.conservatory?.valvesSolved ? greenLamp : brass, {
        rotX: Math.PI / 2,
        emissive: 0.45,
      });
    });
  } else if (id === 'library') {
    // Puzzle 3A: Alibi Corkboard & Apothecary Cabinet
    addDesk(-6.0, -1.4, Boolean(roomState?.library?.alibiSolved), brass);
    addBox(-8.78, 2.35, -1.4, 0.12, 1.6, 2.8, [0.68, 0.50, 0.30]);

    // Puzzle 3B: Toxicology Desk & 4 Colored Vials
    addDesk(6.0, -1.4, Boolean(roomState?.library?.toxicologySolved), [0.31, 0.56, 0.94]);
    [
      { dx: -0.6, col: [0.24, 0.52, 0.95] },
      { dx: -0.2, col: [0.80, 0.84, 0.88] },
      { dx: 0.2, col: [0.95, 0.62, 0.12] },
      { dx: 0.6, col: [0.88, 0.96, 1.0] },
    ].forEach((v) => {
      addCyl(6.0 + v.dx, 1.56, -1.4, 0.18, 0.42, 0.18, v.col, { emissive: 0.48 });
    });

    // Converge: Revolving Secret Bookcase Controls (4 colored switch books)
    addBox(0, 1.15, -4.4, 3.0, 2.3, 0.9, walnut);
    [
      { dx: -0.9, col: [0.78, 0.24, 0.30] },
      { dx: -0.3, col: [0.91, 0.64, 0.21] },
      { dx: 0.3, col: [0.18, 0.35, 0.66] },
      { dx: 0.9, col: [0.16, 0.62, 0.44] },
    ].forEach((b) => {
      addBox(b.dx, 1.55, -3.9, 0.38, 0.82, 0.24, b.col, { emissive: 0.38 });
    });
  } else if (id === 'study') {
    // Stone Fireplace Hearth (West) with Animated Flickering Embers
    addBox(-8.0, 1.25, -1.4, 1.4, 2.5, 2.4, [0.32, 0.30, 0.30]);
    const flicker = 0.65 + Math.sin(timeSec * 8.5) * 0.22;
    addBox(-7.4, 0.55, -1.4, 0.45, 0.72, 1.3, [0.98, 0.46, 0.14], { emissive: flicker });
    addDesk(-6.0, -1.4, Boolean(roomState?.study?.ledgerSolved), brass);

    // Puzzle 4B: Study Mantel Clock Table (East)
    addDesk(6.0, -1.4, Boolean(roomState?.study?.clockSolved), [0.18, 0.76, 0.72]);
    addBox(6.0, 1.65, -1.4, 0.95, 0.78, 0.45, walnut);
    addCyl(6.0, 1.68, -1.14, 0.56, 0.10, 0.56, cream, { rotX: Math.PI / 2, emissive: 0.25 });

    // Converge: North Sliding Wall Panel concealing the Final Testament Safe
    const safeRevealed = Boolean(roomState?.study?.clockSolved);
    addBox(0, 1.4, -4.95, 2.1, 2.3, 1.1, [0.18, 0.21, 0.24]);
    addCyl(0, 1.45, -4.34, 0.72, 0.12, 0.72, roomState?.study?.safeSolved ? greenLamp : brass, {
      rotX: Math.PI / 2,
      emissive: 0.55,
    });
    // Concealing wood panel slides away when Mantel Clock is solved
    const panelOffset = safeRevealed ? 3.2 : 0;
    addBox(panelOffset, 1.5, -4.18, 2.4, 2.8, 0.24, darkWood, { texture: 'wainscot' });
  }

  return items;
}

export const MANOR_WORLD_MAP = {
  theme: 'manor',
  rooms: MANOR_ROOMS,
  interactables: MANOR_INTERACTABLES,
  launchPads: [],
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

// =========================================================
// 3D WALKABLE WAITING ROOM (Separate from 4 playable rooms)
// =========================================================
export const WAITING_ROOM_META = {
  id: 'waiting',
  index: 0,
  code: 'LOBBY',
  name: 'Vance Manor — Waiting Room',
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

  const dx = eye[0] - target[0];
  const dy = eye[1] - target[1];
  const dz = eye[2] - target[2];

  let t = 1.0;
  if (dx > 0.0001 && eye[0] > maxX) t = Math.min(t, (maxX - target[0]) / dx);
  if (dx < -0.0001 && eye[0] < minX) t = Math.min(t, (minX - target[0]) / dx);
  if (dz > 0.0001 && eye[2] > maxZ) t = Math.min(t, (maxZ - target[2]) / dz);
  if (dz < -0.0001 && eye[2] < minZ) t = Math.min(t, (minZ - target[2]) / dz);

  t = Math.max(0.18, Math.min(1.0, t));

  return [
    Math.max(WAITING_ROOM_META.minX + 0.4, Math.min(WAITING_ROOM_META.maxX - 0.4, target[0] + dx * t)),
    Math.max(0.9, target[1] + dy * t),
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
      text: '4 Rooms · 12 Puzzles',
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

  // North Grand Manor Entrance double doors + flanking pilasters + amber transom + welcome mat
  addBox(-1.05, 1.72, -6.96, 2.02, 3.44, 0.26, darkWood, { texture: 'wainscot' });
  addBox(1.05, 1.72, -6.96, 2.02, 3.44, 0.26, darkWood, { texture: 'wainscot' });
  addBox(-0.18, 1.45, -6.78, 0.12, 0.28, 0.10, brass, { emissive: 0.45 });
  addBox(0.18, 1.45, -6.78, 0.12, 0.28, 0.10, brass, { emissive: 0.45 });
  addBox(-2.55, 2.0, -6.65, 0.56, 4.0, 0.52, walnut);
  addBox(2.55, 2.0, -6.65, 0.56, 4.0, 0.52, walnut);
  addBox(0, 3.32, -6.72, 3.6, 0.34, 0.18, amberGlow, { emissive: 0.65 });
  // Brass welcome mat & glowing threshold prompt marker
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
  // Flanking burgundy velvet benches
  [-4.2, 2.0].forEach((bz) => {
    addBox(-7.2, 0.32, bz, 0.9, 0.24, 2.0, walnut);
    addBox(-7.2, 0.52, bz, 0.86, 0.18, 1.92, burgundy);
    addBox(-7.58, 0.78, bz, 0.18, 0.56, 1.92, burgundy);
  });

  // East Refreshment Sideboard + Brass Candelabra + 3 Framed Estate Paintings
  addBox(7.65, 0.58, -0.8, 1.65, 1.16, 3.2, walnut);
  addBox(7.65, 1.20, -0.8, 1.82, 0.10, 3.4, darkWood);
  // Brass candelabra
  addCyl(7.65, 1.48, -0.8, 0.18, 0.52, 0.18, brass);
  addBox(7.65, 1.72, -0.8, 0.14, 0.08, 0.86, brass);
  [-0.36, 0, 0.36].forEach((dz) => {
    addCyl(7.65, 1.92, -0.8 + dz, 0.09, 0.30, 0.09, cream);
    addBox(7.65, 2.12, -0.8 + dz, 0.11, 0.14, 0.11, amberGlow, { emissive: 0.82 });
  });
  // Framed paintings on East wall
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
  getSpawnPositionForPlayer,
  clampCameraToRoom: clampCameraToWaiting,
  resolvePlayerMovement: resolveWaitingMovement,
  getNearbyInteractable: getWaitingNearbyInteractable,
  getExitTrigger: () => null,
  getStandingFloorTrigger: () => null,
  getWallSigns: getWaitingRoomWallSigns,
  buildGeometryList: buildWaitingRoomGeometryList,
};
