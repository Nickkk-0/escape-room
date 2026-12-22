/**
 * Isolated 4-Room Victorian Manor Map for "The Midnight Will" (Vance Manor).
 * Mirrors the worldMap plugin interface consumed by WorldController.
 * Features room-scale 3D interactive props, live UV flashlight reveals,
 * dynamic 3D moonlight mirror beam raycasting, spirit burner reactions,
 * compass pipe valves, pullable switch-books, wall sconce lever, and safe door.
 */

export const MANOR_ROOMS = [
  {
    id: 'foyer',
    index: 1,
    code: 'R1',
    name: 'The Grand Foyer',
    color: '#e8a435',
    rgb: [0.91, 0.64, 0.21],
    cue: 'Find the loose UV Flashlight, inspect the Coat Rack & Guestbook, shine UV on the 4 East Wall Portraits, and set the Grandfather Clock.',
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
    cue: 'Weigh the 3 scattered poison jars, bounce the 3D moonlight beam onto the Moonflower, spin the 4 compass valves, and carry the Library Key to the North Door.',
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
    cue: 'Read all 4 witness slips, place suspect pawns on the 3D Manor Map, test unlabeled vials at the Spirit Burner, and shelve & pull the 4 switch-books.',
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
    cue: 'Rescue Fragment #2 with Fireplace Tongs, shine UV light across the Study Desk, set the Fast Mantel Clock, pull the Wall Sconce lever, and grab the Signed Will!',
    minX: -9,
    maxX: 9,
    minZ: -7,
    maxZ: 7,
  },
];

// 8 compass normal vectors for 45-degree rotatable standing brass mirrors
// 0=E, 1=NE, 2=N, 3=NW, 4=W, 5=SW, 6=S, 7=SE
const INV_SQRT2 = Math.SQRT1_2;
export const MIRROR_NORMALS = [
  [1, 0],
  [INV_SQRT2, -INV_SQRT2],
  [0, -1],
  [-INV_SQRT2, -INV_SQRT2],
  [-1, 0],
  [-INV_SQRT2, INV_SQRT2],
  [0, 1],
  [INV_SQRT2, INV_SQRT2],
];

export const MIRROR_DIR_LABELS = ['E', 'NE', 'N', 'NW', 'W', 'SW', 'S', 'SE'];

/**
 * Traces the live 3D Moonlight Beam in Room 2B from the glass-roof source pedestal
 * across rotatable standing brass mirrors until it hits the Moonflower bud or a room wall.
 */
export function computeMoonlightBeam(mirrorDirs = {}, mission = null) {
  const src = mission?.conservatory?.moonlightSource || { x: 2.4, z: 4.4, dx: 1, dz: 0 };
  const target = mission?.conservatory?.moonflowerTarget || { x: 3.2, z: -4.6 };
  const mirrors = mission?.conservatory?.mirrors || [
    { id: 'm1', x: 6.8, z: 4.4, initDir: 1, targetDir: 3 },
    { id: 'm2', x: 6.8, z: -0.4, initDir: 4, targetDir: 5 },
    { id: 'm3', x: 3.2, z: -0.4, initDir: 7, targetDir: 1 },
  ];

  const segments = [];
  let ox = src.x;
  let oz = src.z;
  let dx = src.dx;
  let dz = src.dz;
  let hitMoonflower = false;
  const hitMirrors = new Set();

  for (let bounce = 0; bounce < 5; bounce++) {
    const len = Math.hypot(dx, dz);
    if (len < 0.001) break;
    dx /= len;
    dz /= len;

    let bestT = Infinity;
    let bestHit = null;

    if (dx > 0.001) bestT = Math.min(bestT, (8.75 - ox) / dx);
    if (dx < -0.001) bestT = Math.min(bestT, (-8.75 - ox) / dx);
    if (dz > 0.001) bestT = Math.min(bestT, (6.75 - oz) / dz);
    if (dz < -0.001) bestT = Math.min(bestT, (-6.75 - oz) / dz);

    {
      const vx = target.x - ox;
      const vz = target.z - oz;
      const proj = vx * dx + vz * dz;
      if (proj > 0.2 && proj < bestT) {
        const perp = Math.hypot(vx - proj * dx, vz - proj * dz);
        if (perp <= 0.55) {
          bestT = proj;
          bestHit = { type: 'moonflower', x: target.x, z: target.z };
        }
      }
    }

    for (const m of mirrors) {
      if (hitMirrors.has(m.id)) continue;
      const vx = m.x - ox;
      const vz = m.z - oz;
      const proj = vx * dx + vz * dz;
      if (proj > 0.25 && proj < bestT) {
        const perp = Math.hypot(vx - proj * dx, vz - proj * dz);
        if (perp <= 0.55) {
          bestT = proj;
          bestHit = { type: 'mirror', mirror: m, x: m.x, z: m.z };
        }
      }
    }

    if (!Number.isFinite(bestT) || bestT <= 0.05) break;

    const ex = bestHit ? bestHit.x : ox + dx * bestT;
    const ez = bestHit ? bestHit.z : oz + dz * bestT;
    segments.push({ x1: ox, z1: oz, x2: ex, z2: ez });

    if (!bestHit) break;
    if (bestHit.type === 'moonflower') {
      hitMoonflower = true;
      break;
    }

    const m = bestHit.mirror;
    hitMirrors.add(m.id);
    const dirIdx = ((mirrorDirs[m.id] ?? m.initDir) % 8 + 8) % 8;
    const [nx, nz] = MIRROR_NORMALS[dirIdx];
    const dot = dx * nx + dz * nz;
    if (dot >= -0.1) break;
    ox = m.x;
    oz = m.z;
    dx = dx - 2 * dot * nx;
    dz = dz - 2 * dot * nz;
  }

  return { segments, hitMoonflower };
}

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
  // Room 1: The Grand Foyer
  { id: 'foyer-guestbook', roomId: 'foyer', label: 'Guestbook Lectern', x: -4.4, y: 1.2, z: 3.8, radius: 2.0 },
  { id: 'foyer-coatrack', roomId: 'foyer', label: 'Victorian Coat Rack', x: -7.6, y: 1.4, z: 1.4, radius: 2.1 },
  { id: 'foyer-seating', roomId: 'foyer', label: 'Coat-Check Box', x: -6.0, y: 1.2, z: -1.8, radius: 2.3 },
  { id: 'foyer-uv-pickup', roomId: 'foyer', label: 'UV Flashlight', x: 4.6, y: 1.1, z: 4.2, radius: 2.0 },
  { id: 'foyer-poem', roomId: 'foyer', label: 'Parchment Poem', x: 5.0, y: 1.2, z: 1.4, radius: 2.0 },
  { id: 'foyer-portraits', roomId: 'foyer', label: 'Parlor Cryptex', x: 5.8, y: 1.2, z: -2.2, radius: 2.3 },
  { id: 'foyer-clock', roomId: 'foyer', label: 'Grandfather Clock', x: 0, y: 1.5, z: -4.2, radius: 2.7 },

  // Room 2: The Glass Conservatory
  { id: 'cons-jar-foxglove', roomId: 'conservatory', label: 'Foxglove Poison Jar', x: -6.2, y: 1.1, z: -5.0, radius: 1.9 },
  { id: 'cons-jar-hemlock', roomId: 'conservatory', label: 'Hemlock Poison Jar', x: -7.4, y: 1.1, z: 3.2, radius: 1.9 },
  { id: 'cons-jar-belladonna', roomId: 'conservatory', label: 'Belladonna Poison Jar', x: -2.2, y: 1.1, z: 4.6, radius: 1.9 },
  { id: 'cons-clipboard', roomId: 'conservatory', label: 'Botanical Inventory Clipboard', x: -7.6, y: 1.4, z: -2.4, radius: 1.9 },
  { id: 'cons-scale', roomId: 'conservatory', label: 'Brass Balance Scale & Tool Box', x: -5.6, y: 1.2, z: -0.4, radius: 2.2 },
  { id: 'cons-mirror-m1', roomId: 'conservatory', label: 'Brass Mirror #1', x: 6.8, y: 1.3, z: 4.4, radius: 2.0 },
  { id: 'cons-mirror-m2', roomId: 'conservatory', label: 'Brass Mirror #2', x: 6.8, y: 1.3, z: -0.4, radius: 2.0 },
  { id: 'cons-mirror-m3', roomId: 'conservatory', label: 'Brass Mirror #3', x: 3.2, y: 1.3, z: -0.4, radius: 2.0 },
  { id: 'cons-blueprint', roomId: 'conservatory', label: "Moonflower & Gardener's Lockbox", x: 3.2, y: 1.2, z: -4.6, radius: 2.1 },
  { id: 'cons-valve-north', roomId: 'conservatory', label: 'North Compass Valve', x: 0, y: 1.1, z: -5.5, radius: 1.45 },
  { id: 'cons-valve-east', roomId: 'conservatory', label: 'East Compass Valve', x: 2.0, y: 1.1, z: -3.8, radius: 1.45 },
  { id: 'cons-valve-south', roomId: 'conservatory', label: 'South Compass Valve', x: 0, y: 1.1, z: -2.1, radius: 1.45 },
  { id: 'cons-valve-west', roomId: 'conservatory', label: 'West Compass Valve', x: -2.0, y: 1.1, z: -3.8, radius: 1.45 },
  { id: 'cons-valves', roomId: 'conservatory', label: '4-Valve Terrarium', x: 0, y: 1.3, z: -3.8, radius: 1.65 },

  // Room 3: The Library & Apothecary
  { id: 'lib-slip-1', roomId: 'library', label: 'Witness Slip (Corkboard)', x: -7.8, y: 1.5, z: -3.4, radius: 1.9 },
  { id: 'lib-slip-2', roomId: 'library', label: 'Witness Slip (Reading Lectern)', x: -4.8, y: 1.2, z: 3.8, radius: 1.9 },
  { id: 'lib-slip-3', roomId: 'library', label: 'Witness Slip (Bookshelf Nook)', x: 2.8, y: 1.3, z: 4.2, radius: 1.9 },
  { id: 'lib-slip-4', roomId: 'library', label: 'Witness Slip (Side Table)', x: 7.6, y: 1.2, z: 2.8, radius: 1.9 },
  { id: 'lib-alibi', roomId: 'library', label: '3D Manor Map & Suspect Pawns', x: -5.6, y: 1.2, z: -0.6, radius: 2.3 },
  { id: 'lib-vial-1', roomId: 'library', label: 'Unlabeled Vial #1', x: 7.8, y: 1.2, z: -3.0, radius: 1.35 },
  { id: 'lib-vial-2', roomId: 'library', label: 'Unlabeled Vial #2', x: 7.8, y: 1.2, z: -1.8, radius: 1.35 },
  { id: 'lib-vial-3', roomId: 'library', label: 'Unlabeled Vial #3', x: 7.8, y: 1.2, z: -0.6, radius: 1.35 },
  { id: 'lib-vial-4', roomId: 'library', label: 'Unlabeled Vial #4', x: 7.8, y: 1.2, z: 0.6, radius: 1.35 },
  { id: 'lib-burner', roomId: 'library', label: '3D Spirit Burner & Reagent Dish', x: 5.0, y: 1.2, z: -1.4, radius: 1.95 },
  { id: 'lib-toxicology', roomId: 'library', label: 'Apothecary Desk Drawer', x: 5.0, y: 1.2, z: -3.8, radius: 1.95 },
  { id: 'lib-book-pickup-gold', roomId: 'library', label: 'Missing Gold Book', x: -2.0, y: 1.1, z: 4.2, radius: 1.85 },
  { id: 'lib-book-pickup-emerald', roomId: 'library', label: 'Missing Emerald Book', x: 5.4, y: 1.1, z: 4.4, radius: 1.85 },
  { id: 'lib-switch-crimson', roomId: 'library', label: 'Crimson Switch-Book', x: -1.35, y: 1.4, z: -3.9, radius: 1.25 },
  { id: 'lib-switch-gold', roomId: 'library', label: 'Gold Switch-Book Slot', x: -0.45, y: 1.4, z: -3.9, radius: 1.25 },
  { id: 'lib-switch-navy', roomId: 'library', label: 'Navy Switch-Book', x: 0.45, y: 1.4, z: -3.9, radius: 1.25 },
  { id: 'lib-switch-emerald', roomId: 'library', label: 'Emerald Switch-Book Slot', x: 1.35, y: 1.4, z: -3.9, radius: 1.25 },
  { id: 'lib-bookcase', roomId: 'library', label: 'Secret Bookcase', x: 0, y: 1.4, z: -4.6, radius: 1.6 },

  // Room 4: Lord Vance's Study
  { id: 'study-tongs', roomId: 'study', label: 'Brass Fireplace Tongs', x: -7.2, y: 1.1, z: 1.4, radius: 1.9 },
  { id: 'study-fireplace', roomId: 'study', label: 'Stone Fireplace Embers', x: -7.2, y: 1.1, z: -1.4, radius: 2.0 },
  { id: 'study-ledger', roomId: 'study', label: "Study Desk & Mantel Box", x: -4.4, y: 1.2, z: -1.4, radius: 2.2 },
  { id: 'study-clock', roomId: 'study', label: 'Fast Mantel Clock', x: 6.0, y: 1.2, z: -1.4, radius: 2.4 },
  { id: 'study-sconce', roomId: 'study', label: 'North Wall Sconce', x: 2.8, y: 1.8, z: -5.8, radius: 2.2 },
  { id: 'study-safe', roomId: 'study', label: 'Final Testament Safe', x: 0, y: 1.4, z: -4.6, radius: 2.6 },
];

const ROOM_SOLID_PROPS = {
  foyer: [{ minX: -1.0, maxX: 1.0, minZ: -5.0, maxZ: -3.5 }], // Grandfather Clock base
  conservatory: [{ minX: -1.0, maxX: 1.0, minZ: -4.5, maxZ: -3.1 }], // Central terrarium pedestal
  library: [],
  study: [{ minX: -8.8, maxX: -7.4, minZ: -2.5, maxZ: -0.3 }], // Fireplace hearth box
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

export function resolvePlayerMovement(roomId, curX, curZ, nextX, nextZ) {
  const id = getRoomMeta(roomId).id;
  if (canStandAt(nextX, nextZ, id)) return { x: nextX, z: nextZ };
  if (canStandAt(nextX, curZ, id)) return { x: nextX, z: curZ };
  if (canStandAt(curX, nextZ, id)) return { x: curX, z: nextZ };
  return { x: curX, z: curZ };
}

const DROPPED_ITEM_LABELS = {
  'uv-flashlight': 'UV Flashlight',
  'pendulum-key': 'Pendulum Key & Weight',
  'jar-foxglove': 'Foxglove Poison Jar',
  'jar-hemlock': 'Hemlock Poison Jar',
  'jar-belladonna': 'Belladonna Poison Jar',
  'library-key': 'Brass Library Key',
  'vial-1': 'Unlabeled Vial #1',
  'vial-2': 'Unlabeled Vial #2',
  'vial-3': 'Unlabeled Vial #3',
  'vial-4': 'Unlabeled Vial #4',
  'book-gold': 'Gold Book',
  'book-emerald': 'Emerald Book',
  'fireplace-tongs': 'Brass Fireplace Tongs',
  'audit-frag-2': 'Charred Fragment #2',
  'signed-will': 'Signed Will & Exit Key',
};

export function getActiveInteractables(roomId, roomState, playerId = null) {
  const held = playerId ? roomState?.heldItems?.[playerId] || null : null;
  const droppedList = Array.isArray(roomState?.droppedItems) ? roomState.droppedItems : [];
  const droppedSet = new Set(droppedList.map((d) => d.itemId));
  const active = [];

  for (const item of MANOR_INTERACTABLES) {
    if (item.roomId !== roomId) continue;

    // Skip loose pickups already picked up, dropped elsewhere, or no longer needed
    if (item.id === 'foyer-uv-pickup' && roomState?.uvFlashlightFound) continue;
    if (item.id === 'cons-jar-foxglove' && (held === 'jar-foxglove' || droppedSet.has('jar-foxglove') || roomState?.conservatory?.scaleSolved)) continue;
    if (item.id === 'cons-jar-hemlock' && (held === 'jar-hemlock' || droppedSet.has('jar-hemlock') || roomState?.conservatory?.scaleSolved)) continue;
    if (item.id === 'cons-jar-belladonna' && (held === 'jar-belladonna' || droppedSet.has('jar-belladonna') || roomState?.conservatory?.scaleSolved)) continue;
    // Once the 4 compass valves are solved and the Terrarium opens, disable the valves (and terrarium panel while key is still inside) so the Library Key is never blocked
    if (item.id.startsWith('cons-valve-') && roomState?.conservatory?.terrariumOpened) continue;
    if (item.id === 'cons-valves' && roomState?.conservatory?.terrariumOpened && !roomState?.conservatory?.libraryKeyPickedUp) continue;
    if (item.id.startsWith('lib-vial-') && droppedSet.has(item.id.replace('lib-', ''))) continue;
    if (item.id === 'lib-book-pickup-gold' && (held === 'book-gold' || droppedSet.has('book-gold') || roomState?.library?.shelvedBooks?.includes('gold'))) continue;
    if (item.id === 'lib-book-pickup-emerald' && (held === 'book-emerald' || droppedSet.has('book-emerald') || roomState?.library?.shelvedBooks?.includes('emerald'))) continue;
    if (item.id === 'study-tongs' && (held === 'fireplace-tongs' || droppedSet.has('fireplace-tongs') || roomState?.study?.frag2Rescued)) continue;
    if (item.id === 'study-fireplace' && roomState?.study?.frag2Rescued) continue;

    active.push(item);
  }

  // Player-dropped items resting on the floor in this room
  for (const dropped of droppedList) {
    if (dropped.roomId !== roomId) continue;
    const label = DROPPED_ITEM_LABELS[dropped.itemId] || dropped.itemId;
    active.push({
      id: `dropped-${dropped.itemId}`,
      roomId,
      label,
      promptText: `[E] Pick Up ${label}`,
      mobileLabel: 'Pick Up',
      x: dropped.x,
      y: 0.4,
      z: dropped.z,
      radius: 2.1,
    });
  }

  // Room 2C: Dropped Library Key at Terrarium & Unlock North Door with Key
  if (roomId === 'conservatory' && roomState?.conservatory?.terrariumOpened && !roomState?.conservatory?.valvesSolved) {
    if (!roomState?.conservatory?.libraryKeyPickedUp) {
      active.push({
        id: 'cons-library-key',
        roomId,
        label: 'Brass Library Key',
        promptText: '[E] Pick Up Brass Library Key',
        mobileLabel: 'Take Key',
        x: 0,
        y: 1.3,
        z: -3.8,
        radius: 2.4,
      });
    } else {
      active.push({
        id: 'cons-north-door',
        roomId,
        label: 'Unlock Library Door',
        promptText: '[E] Unlock North Door with Library Key',
        mobileLabel: 'Unlock Door',
        x: 0,
        y: 1.4,
        z: -6.2,
        radius: 2.3,
      });
    }
  }

  // Room 4C: Grab Signed Will directly from the open Final Testament Safe
  if (roomId === 'study' && roomState?.study?.safeDoorOpen && !roomState?.study?.safeSolved) {
    active.push({
      id: 'study-will',
      roomId,
      label: 'Signed Will & Exit Key',
      promptText: '[E] Grab Signed Will & Escape!',
      mobileLabel: 'Grab Will',
      x: 0,
      y: 1.4,
      z: -4.5,
      radius: 2.6,
      priority: true,
    });
  }

  const nextId = getNextRoomId(roomId);
  if (nextId && isRoomSolved(roomState, roomId)) {
    const nextMeta = getRoomMeta(nextId);
    active.push({ id: 'airlock-next', roomId, label: `Enter ${nextMeta.name}`, x: 0, y: 1.4, z: -6.3, radius: 2.2 });
  }

  const prevId = getPrevRoomId(roomId);
  if (prevId) {
    const prevMeta = getRoomMeta(prevId);
    active.push({ id: 'airlock-prev', roomId, label: `Return to ${prevMeta.name}`, x: 0, y: 1.4, z: 6.3, radius: 2.1 });
  }

  return active;
}

export function getNearbyInteractable(roomId, x, z, roomState, playerId = null) {
  const held = playerId ? roomState?.heldItems?.[playerId] || null : null;
  const active = getActiveInteractables(roomId, roomState, playerId);
  let closest = null;
  let bestDist = Infinity;

  for (const item of active) {
    const d = Math.hypot(x - item.x, z - item.z);
    if (item.priority && d <= item.radius) {
      return item;
    }
    if (d <= item.radius && d < bestDist) {
      bestDist = d;
      closest = item;
    }
  }

  if (!closest) return null;

  // Context-aware direct 3D action prompts
  if (closest.id === 'foyer-uv-pickup') {
    return { ...closest, promptText: '[E] Pick Up UV Flashlight', mobileLabel: 'Take UV' };
  }
  if (closest.id === 'foyer-clock' && held === 'pendulum-key' && !roomState?.foyer?.pendulumUnlocked) {
    return { ...closest, promptText: '[E] Insert Pendulum Key & Weight', mobileLabel: 'Insert Key' };
  }
  if (closest.id.startsWith('cons-jar-')) {
    return { ...closest, promptText: `[E] Pick Up ${closest.label}`, mobileLabel: 'Pick Up' };
  }
  if (closest.id === 'cons-scale' && held?.startsWith('jar-')) {
    return { ...closest, promptText: '[E] Place Held Jar on Brass Scale', mobileLabel: 'Weigh Jar' };
  }
  if (closest.id.startsWith('cons-mirror-')) {
    const mid = closest.id.replace('cons-mirror-', '');
    const dirIdx = roomState?.conservatory?.mirrors?.[mid] ?? 0;
    const dirLbl = MIRROR_DIR_LABELS[dirIdx] || 'E';
    return {
      ...closest,
      promptText: roomState?.conservatory?.blueprintSolved
        ? `${closest.label} (Aligned)`
        : `[E] Rotate ${closest.label} (+45° · Facing ${dirLbl})`,
      mobileLabel: 'Rotate 45°',
    };
  }
  if (closest.id.startsWith('cons-valve-')) {
    const dir = closest.id.replace('cons-valve-', '');
    const val = roomState?.conservatory?.valves?.[dir] ?? 1;
    return {
      ...closest,
      promptText: `[E] Spin ${dir.toUpperCase()} Valve (Gauge: ${val}/5)`,
      mobileLabel: `Spin (${val})`,
    };
  }
  if (closest.id.startsWith('lib-slip-')) {
    return { ...closest, promptText: `[E] Read ${closest.label}`, mobileLabel: 'Read Slip' };
  }
  if (closest.id.startsWith('lib-vial-')) {
    return { ...closest, promptText: `[E] Pick Up ${closest.label}`, mobileLabel: 'Take Vial' };
  }
  if (closest.id === 'lib-burner' && held?.startsWith('vial-')) {
    return { ...closest, promptText: '[E] Test Held Vial on Spirit Burner', mobileLabel: 'Test Vial' };
  }
  if (closest.id === 'lib-toxicology' && held?.startsWith('vial-') && !roomState?.library?.toxicologySolved) {
    return { ...closest, promptText: '[E] Slot Held Vial into Desk Drawer', mobileLabel: 'Slot Vial' };
  }
  if (closest.id.startsWith('lib-book-pickup-')) {
    return { ...closest, promptText: `[E] Pick Up ${closest.label}`, mobileLabel: 'Take Book' };
  }
  if (closest.id.startsWith('lib-switch-')) {
    const bid = closest.id.replace('lib-switch-', '');
    const shelved = roomState?.library?.shelvedBooks?.includes(bid);
    if (!shelved && held === `book-${bid}`) {
      return { ...closest, promptText: `[E] Shelve ${bid.toUpperCase()} Book`, mobileLabel: 'Shelve' };
    }
    if (!shelved) {
      return { ...closest, promptText: `Empty Gap — Find Missing ${bid.toUpperCase()} Book`, mobileLabel: 'Missing' };
    }
    return { ...closest, promptText: `[E] Pull ${bid.toUpperCase()} Switch-Book`, mobileLabel: `Pull ${bid}` };
  }
  if (closest.id === 'lib-bookcase' && (held === 'book-gold' || held === 'book-emerald')) {
    return { ...closest, promptText: '[E] Shelve Missing Book into Bookcase', mobileLabel: 'Shelve Book' };
  }
  if (closest.id === 'study-tongs') {
    return { ...closest, promptText: '[E] Pick Up Brass Fireplace Tongs', mobileLabel: 'Take Tongs' };
  }
  if (closest.id === 'study-fireplace') {
    return {
      ...closest,
      promptText:
        held === 'fireplace-tongs'
          ? '[E] Rescue Audit Fragment #2 with Tongs'
          : '[E] Too Hot! Need Brass Fireplace Tongs',
      mobileLabel: 'Rescue Frag',
    };
  }
  if (closest.id === 'study-ledger' && held === 'audit-frag-2' && !roomState?.study?.ledgerAssembled) {
    return { ...closest, promptText: '[E] Lay Fragment #2 on Study Desk', mobileLabel: 'Place Frag' };
  }
  if (closest.id === 'study-sconce') {
    return {
      ...closest,
      promptText: roomState?.study?.clockSolved
        ? 'Wall Sconce Lever (Pulled)'
        : roomState?.study?.mantelClockSet
          ? '[E] Pull Glowing Wall Sconce Lever!'
          : '[E] Wall Sconce (Locked — Set Mantel Clock)',
      mobileLabel: 'Pull Sconce',
    };
  }
  if (closest.id === 'study-safe' && !roomState?.study?.clockSolved) {
    return { ...closest, label: 'Concealed Wall Panel', promptText: '[E] Inspect Concealed Wall Panel' };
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

export function getWallSigns(roomId, mission, roomState, characters = []) {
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
    case 'foyer': {
      signs.push(
        {
          x: -4.4,
          y: 1.9,
          z: 3.8,
          title: 'GUESTBOOK',
          text: 'Roles & Names',
          color: '#e8a435',
        },
        {
          x: -7.6,
          y: 2.35,
          z: 1.4,
          title: 'COAT RACK',
          text: 'Brass Tags (#3, #7, #2)',
          color: '#e8a435',
        },
        {
          x: -6.0,
          y: 2.0,
          z: -1.8,
          title: 'PUZZLE 1A',
          text: roomState?.foyer?.seatingSolved ? 'SOLVED (372)' : 'Coat-Check Box',
          color: roomState?.foyer?.seatingSolved ? '#34b876' : '#e8a435',
        },
        {
          x: 5.8,
          y: 2.0,
          z: -2.2,
          title: 'PUZZLE 1B',
          text: roomState?.foyer?.portraitsSolved ? 'SOLVED (TIME)' : 'Parlor Cryptex',
          color: roomState?.foyer?.portraitsSolved ? '#34b876' : '#2ec4b6',
        },
        {
          x: 0,
          y: 2.15,
          z: -4.2,
          title: 'PUZZLE 1C',
          text: roomState?.foyer?.clockSolved ? 'UNLOCKED (11:30)' : 'Grandfather Clock',
          color: roomState?.foyer?.clockSolved ? '#34b876' : '#e8a435',
        },
      );
      if (!roomState?.uvFlashlightFound) {
        signs.push({
          x: 4.6,
          y: 1.8,
          z: 4.2,
          title: 'LOOSE TOOL',
          text: '[E] UV Flashlight',
          color: '#b37ce6',
        });
      }
      // Live 3D UV Portrait Reveal Signs on East Wall!
      const portraits = mission?.foyer?.portraits || [
        { id: 'croft', roman: 'III', underlined: 'M', wallZ: -3.6, name: 'Dr. Croft' },
        { id: 'marcus', roman: 'I', underlined: 'T', wallZ: -1.2, name: 'Marcus' },
        { id: 'clara', roman: 'IV', underlined: 'E', wallZ: 1.2, name: 'Clara' },
        { id: 'evelyn', roman: 'II', underlined: 'I', wallZ: 3.6, name: 'Evelyn' },
      ];
      for (const p of portraits) {
        const lit = isPointLitByUv(8.6, p.wallZ, characters, 5.4);
        if (lit) {
          signs.push({
            x: 8.5,
            y: 2.35,
            z: p.wallZ,
            title: `UV INK · ${p.name.toUpperCase()}`,
            text: `Seal ${p.roman}  →  "${p.underlined}"`,
            color: '#c084fc',
          });
        }
      }
      break;
    }

    case 'conservatory': {
      signs.push(
        {
          x: -5.6,
          y: 2.0,
          z: -0.4,
          title: 'PUZZLE 2A',
          text: roomState?.conservatory?.scaleSolved ? 'SOLVED (485)' : 'Brass Balance Scale',
          color: roomState?.conservatory?.scaleSolved ? '#34b876' : '#e8a435',
        },
        {
          x: 3.2,
          y: 2.05,
          z: -4.6,
          title: 'PUZZLE 2B',
          text: roomState?.conservatory?.blueprintSolved ? 'MOONFLOWER BLOOMED!' : 'Moonflower Bud (Aim Beam)',
          color: roomState?.conservatory?.blueprintSolved ? '#34b876' : '#7dd3fc',
        },
        {
          x: 0,
          y: 2.45,
          z: -3.8,
          title: 'PUZZLE 2C',
          text: roomState?.conservatory?.valvesSolved
            ? 'LIBRARY DOOR OPEN'
            : roomState?.conservatory?.terrariumOpened
              ? 'TAKE LIBRARY KEY!'
              : `Valves N:${roomState?.conservatory?.valves?.north || 1} E:${roomState?.conservatory?.valves?.east || 1} S:${roomState?.conservatory?.valves?.south || 1} W:${roomState?.conservatory?.valves?.west || 1}`,
          color: roomState?.conservatory?.terrariumOpened ? '#34b876' : '#e8a435',
        },
      );
      break;
    }

    case 'library': {
      const burnerVialId = roomState?.library?.activeBurnerVial;
      const burnerVial = mission?.library?.vials?.find((v) => v.id === burnerVialId);
      signs.push(
        {
          x: -5.6,
          y: 2.0,
          z: -0.6,
          title: 'PUZZLE 3A',
          text: roomState?.library?.alibiSolved
            ? 'PAWNS SOLVED!'
            : `3D Manor Map (${roomState?.library?.discoveredSlips?.length || 0}/4 Slips)`,
          color: roomState?.library?.alibiSolved ? '#34b876' : '#e8a435',
        },
        {
          x: 5.0,
          y: 2.0,
          z: -1.4,
          title: 'SPIRIT BURNER (3B)',
          text: burnerVial ? `#${burnerVial.num}: ${burnerVial.appearance}` : 'Carry Unlabeled Vial Here',
          color: burnerVial?.isPoison ? '#34b876' : '#60a5fa',
        },
        {
          x: 5.0,
          y: 2.0,
          z: -3.8,
          title: 'DESK DRAWER (3B)',
          text: roomState?.library?.toxicologySolved ? 'SOLVED (FOXGLOVE)' : 'Slot Matching Vial / DIGI',
          color: roomState?.library?.toxicologySolved ? '#34b876' : '#2ec4b6',
        },
        {
          x: 0,
          y: 2.55,
          z: -4.4,
          title: 'PUZZLE 3C',
          text: roomState?.library?.bookcaseSolved
            ? 'PASSAGE OPEN'
            : `Secret Bookcase (${roomState?.library?.shelvedBooks?.length || 2}/4 Books)`,
          color: roomState?.library?.bookcaseSolved ? '#34b876' : '#4f8ff0',
        },
      );
      break;
    }

    case 'study': {
      const deskLit =
        roomState?.study?.ledgerAssembled &&
        (roomState?.study?.uvActive || isPointLitByUv(-4.4, -1.4, characters, 4.8));
      signs.push(
        {
          x: -4.4,
          y: 2.05,
          z: -1.4,
          title: deskLit ? 'UV INK REVEALED!' : 'PUZZLE 4A',
          text: roomState?.study?.ledgerSolved
            ? 'SOLVED (8841)'
            : deskLit
              ? 'Mantel Box = Account #8841'
              : roomState?.study?.ledgerAssembled
                ? 'Shine UV Flashlight [U]!'
                : 'Study Desk (Need Frag #2)',
          color: roomState?.study?.ledgerSolved ? '#34b876' : deskLit ? '#c084fc' : '#e8a435',
        },
        {
          x: 6.0,
          y: 2.0,
          z: -1.4,
          title: 'PUZZLE 4B',
          text: roomState?.study?.mantelClockSet ? 'CLOCK SET (11:20)' : 'Fast Mantel Clock',
          color: roomState?.study?.mantelClockSet ? '#34b876' : '#2ec4b6',
        },
        {
          x: 2.8,
          y: 2.55,
          z: -6.2,
          title: 'WALL SCONCE',
          text: roomState?.study?.clockSolved
            ? 'LEVER PULLED'
            : roomState?.study?.mantelClockSet
              ? '[E] PULL LEVER!'
              : 'Locked Sconce',
          color: roomState?.study?.clockSolved ? '#34b876' : roomState?.study?.mantelClockSet ? '#e8a435' : '#8892a0',
        },
        {
          x: 0,
          y: 2.25,
          z: -4.6,
          title: 'FINALE · 4C',
          text: roomState?.study?.safeSolved
            ? 'WILL RECOVERED!'
            : roomState?.study?.safeDoorOpen
              ? '[E] GRAB SIGNED WILL!'
              : roomState?.study?.clockSolved
                ? 'FINAL TESTAMENT SAFE'
                : 'Hidden Panel (Solve 4B)',
          color: roomState?.study?.safeSolved || roomState?.study?.safeDoorOpen ? '#34b876' : roomState?.study?.clockSolved ? '#e8a435' : '#d9534f',
        },
      );
      break;
    }
  }

  // Floating labels for player-dropped items resting on the floor in this room
  for (const dropped of roomState?.droppedItems || []) {
    if (dropped.roomId !== meta.id) continue;
    const label = DROPPED_ITEM_LABELS[dropped.itemId] || dropped.itemId;
    signs.push({
      x: dropped.x,
      y: 0.92,
      z: dropped.z,
      title: 'DROPPED ITEM',
      text: `[E] ${label}`,
      color: dropped.itemId === 'uv-flashlight' ? '#c084fc' : '#e8a435',
    });
  }

  return signs;
}

/**
 * Generates atmospheric 3D geometry strictly for the active isolated Vance Manor room.
 */
export function buildManorGeometryList(roomId, roomState, mission, timeSec = 0, characters = []) {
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
  const uvGlow = [0.68, 0.34, 1.0];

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
  const addSconce = (x, y, z, col = amberGlow) => {
    addBox(x, y, z, 0.16, 0.28, 0.16, brass);
    addBox(x, y + 0.18, z, 0.18, 0.20, 0.18, col, { emissive: 0.78 });
  };
  const addDesk = (x, z, lit = false, accentCol = brass, w = 2.0, d = 1.1) => {
    addBox(x, 0.58, z, w, 1.16, d, walnut);
    addBox(x, 1.18, z, w + 0.15, 0.08, d + 0.12, darkWood);
    addBox(x, 1.26, z, w * 0.65, 0.10, d * 0.55, lit ? greenLamp : accentCol, { emissive: lit ? 0.58 : 0.28 });
  };

  // Floor & perimeter walls per room theme
  if (id === 'foyer') {
    addBox(0, -0.1, 0, 18.0, 0.2, 14.0, [0.92, 0.89, 0.84], { texture: 'marble' });
    addBox(0, 0.015, 0.8, 3.6, 0.03, 11.4, burgundy);
    addBox(-1.72, 0.02, 0.8, 0.12, 0.03, 11.4, brass);
    addBox(1.72, 0.02, 0.8, 0.12, 0.03, 11.4, brass);

    addWallSeg(-9.15, -8.85, -7, 7);
    addWallSeg(8.85, 9.15, -7, 7);
    addWallSeg(-9, 9, 6.85, 7.15);
    addSconce(-8.7, 2.5, -3.5);
    addSconce(-8.7, 2.5, 3.5);
    addSconce(8.7, 2.5, -5.2);
    addSconce(8.7, 2.5, 5.2);
  } else if (id === 'conservatory') {
    addBox(0, -0.1, 0, 18.0, 0.2, 14.0, [0.24, 0.30, 0.28], { texture: 'tile' });
    addWallSeg(-9.15, -8.85, -7, 7, 1.1, 0, [0.18, 0.24, 0.22], 'tile');
    addWallSeg(-9.15, -8.85, -7, 7, 3.1, 1.1, [0.65, 0.82, 0.88], 'glass');
    addWallSeg(8.85, 9.15, -7, 7, 1.1, 0, [0.18, 0.24, 0.22], 'tile');
    addWallSeg(8.85, 9.15, -7, 7, 3.1, 1.1, [0.65, 0.82, 0.88], 'glass');
    addWallSeg(-9, -2.2, 6.85, 7.15, 4.2, 0, [0.22, 0.29, 0.26], 'tile');
    addWallSeg(2.2, 9, 6.85, 7.15, 4.2, 0, [0.22, 0.29, 0.26], 'tile');
    addWallSeg(-2.2, 2.2, 6.85, 7.15, 0.7, 3.5, [0.20, 0.26, 0.24], 'tile');
  } else if (id === 'library') {
    addBox(0, -0.1, 0, 18.0, 0.2, 14.0, [0.88, 0.78, 0.64], { texture: 'parquet' });
    addBox(0, 0.015, 0.4, 11.2, 0.03, 6.8, [0.16, 0.29, 0.25]);
    addWallSeg(-9.15, -8.85, -7, 7, wallH, 0, [0.95, 0.90, 0.84], 'bookshelf');
    addWallSeg(8.85, 9.15, -7, 7, wallH, 0, [0.95, 0.90, 0.84], 'bookshelf');
    addWallSeg(-9, -2.2, 6.85, 7.15, wallH, 0, [0.95, 0.90, 0.84], 'bookshelf');
    addWallSeg(2.2, 9, 6.85, 7.15, wallH, 0, [0.95, 0.90, 0.84], 'bookshelf');
    addWallSeg(-2.2, 2.2, 6.85, 7.15, 0.7, 3.5, darkWood, 'tile');
    addSconce(-8.7, 2.6, 0);
    addSconce(8.7, 2.6, 0);
  } else {
    addBox(0, -0.1, 0, 18.0, 0.2, 14.0, [0.84, 0.74, 0.60], { texture: 'parquet' });
    addBox(0, 0.015, 0.3, 10.0, 0.03, 6.5, burgundy);
    addWallSeg(-9.15, -8.85, -7, 7, wallH, 0, [0.68, 0.56, 0.46], 'wainscot');
    addWallSeg(8.85, 9.15, -7, 7, wallH, 0, [0.68, 0.56, 0.46], 'wainscot');
    addWallSeg(-9, -2.2, 6.85, 7.15, wallH, 0, [0.68, 0.56, 0.46], 'wainscot');
    addWallSeg(2.2, 9, 6.85, 7.15, wallH, 0, [0.68, 0.56, 0.46], 'wainscot');
    addWallSeg(-2.2, 2.2, 6.85, 7.15, 0.7, 3.5, darkWood, 'tile');
    addSconce(-4.4, 2.6, -6.7);
  }

  // North wall & doorway/exit
  if (getNextRoomId(id)) {
    const northTex = id === 'conservatory' ? 'glass' : id === 'library' ? 'bookshelf' : 'wainscot';
    const northCol = id === 'conservatory' ? [0.65, 0.82, 0.88] : [0.80, 0.74, 0.64];
    addWallSeg(-9, -2.2, -7.15, -6.85, wallH, 0, northCol, northTex);
    addWallSeg(2.2, 9, -7.15, -6.85, wallH, 0, northCol, northTex);
    addWallSeg(-2.2, 2.2, -7.15, -6.85, 0.75, 3.45, darkWood, 'tile');

    const exitDoorX = solved ? -4.4 : 0;
    addBox(exitDoorX, 1.72, -7.0, 4.3, 3.44, 0.28, id === 'library' ? [0.40, 0.25, 0.15] : darkWood, {
      texture: id === 'library' ? 'bookshelf' : 'wainscot',
    });
    addBox(exitDoorX, 2.15, -6.82, 2.6, 0.20, 0.08, solved ? greenLamp : redLamp, { emissive: 0.75 });
  } else {
    addWallSeg(-9, 9, -7.15, -6.85, wallH, 0, [0.65, 0.54, 0.44], 'wainscot');
  }

  if (getPrevRoomId(id)) {
    addBox(0, 1.72, 7.0, 4.3, 3.44, 0.24, darkWood);
    addBox(0, 2.15, 6.84, 2.4, 0.16, 0.08, brass, { emissive: 0.32 });
  }

  // Solid roof / ceiling slab enclosing the room so the sky & moon stay outside
  const addChandelier = (cx, cz) => {
    addCyl(cx, wallH - 0.22, cz, 0.08, 0.44, 0.08, brass);
    addCyl(cx, wallH - 0.46, cz, 1.05, 0.10, 1.05, brass, { emissive: 0.25 });
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      addBox(cx + Math.cos(a) * 0.46, wallH - 0.38, cz + Math.sin(a) * 0.46, 0.12, 0.16, 0.12, amberGlow, {
        emissive: 0.85,
      });
    }
  };

  if (id === 'foyer') {
    addBox(0, wallH + 0.12, 0, 18.6, 0.24, 14.6, [0.74, 0.68, 0.58], { emissive: 0.20 });
    [-3.5, 0, 3.5].forEach((bz) => addBox(0, wallH - 0.08, bz, 18.0, 0.18, 0.32, walnut));
    [-4.5, 4.5].forEach((bx) => addBox(bx, wallH - 0.08, 0, 0.32, 0.18, 14.0, walnut));
    addChandelier(0, 0.4);
  } else if (id === 'conservatory') {
    // Opaque Victorian conservatory roof canopy with dark wrought-iron mullions
    addBox(0, wallH + 0.12, 0, 18.6, 0.24, 14.6, [0.28, 0.40, 0.44], { emissive: 0.22 });
    [-4.6, -2.3, 0, 2.3, 4.6].forEach((bz) => addBox(0, wallH - 0.06, bz, 18.0, 0.14, 0.20, [0.16, 0.22, 0.20]));
    [-6.0, -3.0, 0, 3.0, 6.0].forEach((bx) => addBox(bx, wallH - 0.06, 0, 0.20, 0.14, 14.0, [0.16, 0.22, 0.20]));
  } else if (id === 'library') {
    addBox(0, wallH + 0.12, 0, 18.6, 0.24, 14.6, [0.56, 0.46, 0.36], { texture: 'parquet', emissive: 0.20 });
    [-3.5, 0, 3.5].forEach((bz) => addBox(0, wallH - 0.08, bz, 18.0, 0.20, 0.34, darkWood));
    addChandelier(-3.6, 0);
    addChandelier(3.6, 0);
  } else {
    addBox(0, wallH + 0.12, 0, 18.6, 0.24, 14.6, [0.58, 0.48, 0.38], { texture: 'parquet', emissive: 0.20 });
    [-3.5, 0, 3.5].forEach((bz) => addBox(0, wallH - 0.08, bz, 18.0, 0.20, 0.34, darkWood));
    addChandelier(0, 0);
  }

  // =========================================================
  // ROOM-SPECIFIC INTERACTIVE 3D PROPS
  // =========================================================
  if (id === 'foyer') {
    // 1A Split: Guestbook Lectern (SW)
    addBox(-4.4, 0.55, 3.8, 0.55, 1.1, 0.55, walnut);
    addBox(-4.4, 1.16, 3.8, 0.82, 0.12, 0.66, darkWood);
    addBox(-4.4, 1.26, 3.8, 0.62, 0.06, 0.48, cream, { emissive: 0.22 });

    // 1A Split: Victorian Coat Rack along West wall with 4 suspect coats/hats
    addCyl(-7.8, 1.15, 1.4, 0.14, 2.3, 0.14, darkWood);
    addBox(-7.8, 0.12, 1.4, 0.85, 0.14, 0.85, darkWood);
    addBox(-7.8, 2.1, 1.4, 0.16, 0.12, 1.9, brass, { emissive: 0.28 });
    [-0.7, -0.25, 0.25, 0.7].forEach((dz, i) => {
      const coatCols = [
        [0.16, 0.16, 0.20],
        [0.48, 0.14, 0.18],
        [0.18, 0.52, 0.36],
        [0.34, 0.34, 0.38],
      ][i];
      addBox(-7.65, 1.45, 1.4 + dz, 0.24, 0.95, 0.34, coatCols);
      addBox(-7.48, 1.92, 1.4 + dz, 0.10, 0.16, 0.14, brass, { emissive: 0.55 });
    });

    // 1A: Coat-Check Box Desk
    addDesk(-6.0, -1.8, Boolean(roomState?.foyer?.seatingSolved), brass);
    addBox(-6.0, 1.48, -1.8, 0.65, 0.42, 0.48, [0.45, 0.26, 0.14]);
    addBox(-6.0, 1.46, -1.54, 0.16, 0.18, 0.06, roomState?.foyer?.seatingSolved ? greenLamp : brass, { emissive: 0.65 });

    // 1B: Loose UV Flashlight on SE side table
    addCyl(4.6, 0.52, 4.2, 0.82, 1.04, 0.82, walnut);
    if (!roomState?.uvFlashlightFound) {
      addCyl(4.6, 1.16 + Math.sin(timeSec * 3.0) * 0.04, 4.2, 0.16, 0.52, 0.16, [0.22, 0.18, 0.32], {
        rotZ: Math.PI / 2,
        emissive: 0.55,
      });
      addCyl(4.88, 1.16 + Math.sin(timeSec * 3.0) * 0.04, 4.2, 0.20, 0.08, 0.20, uvGlow, {
        rotZ: Math.PI / 2,
        emissive: 0.9,
      });
    }

    // 1B: Parchment Poem side table
    addBox(5.0, 0.54, 1.4, 0.95, 1.08, 0.72, walnut);
    addBox(5.0, 1.14, 1.4, 0.68, 0.05, 0.50, cream, { emissive: 0.32 });

    // 1B: Parlor Cryptex Table + 4 Individual 3D Wall Portraits along East wall
    addDesk(5.8, -2.2, Boolean(roomState?.foyer?.portraitsSolved), [0.18, 0.76, 0.72]);
    [-3.6, -1.2, 1.2, 3.6].forEach((pz, i) => {
      const litByUv = isPointLitByUv(8.6, pz, characters, 5.4);
      addBox(8.78, 2.25, pz, 0.12, 1.5, 1.25, litByUv ? uvGlow : brass, { emissive: litByUv ? 0.75 : 0.15 });
      const tone = [
        [0.42, 0.28, 0.24],
        [0.24, 0.36, 0.32],
        [0.28, 0.24, 0.38],
        [0.34, 0.30, 0.26],
      ][i];
      addBox(8.70, 2.25, pz, 0.08, 1.22, 0.98, litByUv ? [0.48, 0.24, 0.88] : tone, {
        emissive: litByUv ? 0.68 : 0,
      });
    });

    // 1C: Tall Grandfather Clock Tower (North-Center)
    addBox(0, 1.65, -4.25, 1.7, 3.3, 1.2, darkWood);
    addBox(0, 3.38, -4.25, 1.95, 0.24, 1.4, walnut);
    addCyl(0, 2.65, -3.62, 1.05, 0.12, 1.05, cream, { rotX: Math.PI / 2, emissive: 0.15 });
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
    // Planter Troughs
    addBox(-6.2, 0.45, -5.2, 3.0, 0.9, 1.2, [0.22, 0.28, 0.24]);
    addBox(-6.2, 0.98, -5.2, 2.6, 0.28, 0.9, [0.16, 0.52, 0.30]);
    addBox(-7.4, 0.45, 3.2, 1.4, 0.9, 2.2, walnut);
    addBox(-2.2, 0.35, 4.6, 2.2, 0.7, 0.9, [0.36, 0.40, 0.38]);

    // 2A: 3 Scattered Glowing Poison Jars (unless currently held)
    const heldSet = new Set([
      ...Object.values(roomState?.heldItems || {}),
      ...(roomState?.droppedItems || []).map((d) => d.itemId),
    ]);
    if (!heldSet.has('jar-foxglove') && !roomState?.conservatory?.scaleSolved) {
      addCyl(-6.2, 1.38 + Math.sin(timeSec * 2.6) * 0.04, -5.0, 0.30, 0.48, 0.30, [0.62, 0.42, 0.94], { emissive: 0.62 });
    }
    if (!heldSet.has('jar-hemlock') && !roomState?.conservatory?.scaleSolved) {
      addCyl(-7.4, 1.18 + Math.sin(timeSec * 2.8) * 0.04, 3.2, 0.30, 0.48, 0.30, [0.20, 0.78, 0.48], { emissive: 0.62 });
    }
    if (!heldSet.has('jar-belladonna') && !roomState?.conservatory?.scaleSolved) {
      addCyl(-2.2, 0.98 + Math.sin(timeSec * 2.4) * 0.04, 4.6, 0.30, 0.48, 0.30, [0.92, 0.30, 0.30], { emissive: 0.62 });
    }

    // 2A: Inventory Clipboard Post + Brass Balance Scale Bench
    addCyl(-7.6, 0.9, -2.4, 0.16, 1.8, 0.16, darkWood);
    addBox(-7.6, 1.55, -2.28, 0.52, 0.68, 0.08, cream, { emissive: 0.28 });
    addDesk(-5.6, -0.4, Boolean(roomState?.conservatory?.scaleSolved), brass);
    // Brass balance scale beam & pans
    addCyl(-5.6, 1.48, -0.4, 0.12, 0.56, 0.12, brass, { emissive: 0.35 });
    addBox(-5.6, 1.72, -0.4, 0.96, 0.08, 0.08, brass, {
      rotZ: roomState?.conservatory?.weighedJar ? 0.14 : 0,
      emissive: 0.42,
    });

    // 2B: Live 3D Moonlight Source Pedestal + 3 Rotatable Standing Brass Mirrors + Moonflower Bud
    const src = mission?.conservatory?.moonlightSource || { x: 2.4, z: 4.4 };
    addCyl(src.x, 0.65, src.z, 0.62, 1.3, 0.62, [0.28, 0.34, 0.40]);
    // Shaft of moonlight streaming from glass roof onto pedestal
    addCyl(src.x, 2.75, src.z, 0.42, 3.0, 0.42, [0.75, 0.90, 1.0], { emissive: 0.72, unlit: true });

    const mirrors = mission?.conservatory?.mirrors || [
      { id: 'm1', x: 6.8, z: 4.4, initDir: 1 },
      { id: 'm2', x: 6.8, z: -0.4, initDir: 4 },
      { id: 'm3', x: 3.2, z: -0.4, initDir: 7 },
    ];
    for (const m of mirrors) {
      const dirIdx = roomState?.conservatory?.mirrors?.[m.id] ?? m.initDir;
      const [nx, nz] = MIRROR_NORMALS[((dirIdx % 8) + 8) % 8];
      const yaw = Math.atan2(nx, nz);
      addCyl(m.x, 0.55, m.z, 0.52, 1.1, 0.52, brass, { emissive: 0.25 });
      // Mirror frame & reflective glass plate facing normal direction
      addBox(m.x, 1.55, m.z, 1.05, 1.15, 0.14, brass, { rotY: yaw, emissive: 0.32 });
      addBox(m.x + nx * 0.08, 1.55, m.z + nz * 0.08, 0.88, 0.98, 0.04, [0.76, 0.92, 1.0], {
        rotY: yaw,
        emissive: 0.65,
      });
    }

    // Live 3D Moonlight Beam Segments!
    const beam = computeMoonlightBeam(roomState?.conservatory?.mirrors, mission);
    for (const seg of beam.segments) {
      const mx = (seg.x1 + seg.x2) / 2;
      const mz = (seg.z1 + seg.z2) / 2;
      const len = Math.hypot(seg.x2 - seg.x1, seg.z2 - seg.z1);
      const ang = Math.atan2(seg.x2 - seg.x1, seg.z2 - seg.z1);
      addBox(mx, 1.48, mz, 0.16, 0.16, len, [0.78, 0.94, 1.0], {
        rotY: ang,
        emissive: 0.95,
        unlit: true,
      });
    }

    // Moonflower Bud atop Gardener's Lockbox (physically blooms open when struck!)
    const bloomed = Boolean(roomState?.conservatory?.moonflowerBloomed || roomState?.conservatory?.blueprintSolved);
    addBox(3.2, 0.52, -4.6, 1.25, 1.04, 0.95, walnut);
    addBox(3.2, 1.12, -4.6, 1.05, 0.28, 0.78, bloomed ? greenLamp : [0.24, 0.38, 0.34], { emissive: bloomed ? 0.55 : 0.2 });
    if (bloomed) {
      // Open glowing Moonflower petals
      [0, 1, 2, 3, 4, 5].forEach((k) => {
        const a = (k / 6) * Math.PI * 2 + timeSec * 0.5;
        addBox(3.2 + Math.cos(a) * 0.36, 1.48, -4.6 + Math.sin(a) * 0.36, 0.24, 0.12, 0.38, [0.80, 0.94, 1.0], {
          rotY: -a,
          emissive: 0.9,
        });
      });
      addCyl(3.2, 1.54, -4.6, 0.32, 0.22, 0.32, amberGlow, { emissive: 0.95 });
    } else {
      // Closed bud
      addCyl(3.2, 1.48, -4.6, 0.32, 0.44, 0.32, [0.42, 0.54, 0.72], { emissive: 0.35 });
    }

    // 2C: Central 4-Valve Glass Terrarium + 4 Compass Brass Wheel Valves & Pipes
    const terrOpen = Boolean(roomState?.conservatory?.terrariumOpened);
    addBox(0, 0.62, -3.8, 1.9, 1.24, 1.35, [0.20, 0.28, 0.26]);
    // Glass dome lifts up when opened!
    addBox(0, terrOpen ? 2.85 : 1.85, -3.8, 1.65, 1.15, 1.15, [0.72, 0.90, 0.94], { texture: 'glass' });
    if (!roomState?.conservatory?.libraryKeyPickedUp) {
      addBox(0, (terrOpen ? 1.45 : 1.85) + Math.sin(timeSec * 2.5) * 0.08, -3.8, 0.55, 0.16, 0.22, brass, {
        rotY: timeSec * 1.4,
        emissive: terrOpen ? 0.95 : 0.62,
      });
    }
    const valveCoords = [
      { dir: 'north', x: 0, z: -5.5, px: 0, pz: -4.65, sx: 0.16, sz: 1.5 },
      { dir: 'east', x: 2.0, z: -3.8, px: 1.0, pz: -3.8, sx: 1.8, sz: 0.16 },
      { dir: 'south', x: 0, z: -2.1, px: 0, pz: -2.95, sx: 0.16, sz: 1.5 },
      { dir: 'west', x: -2.0, z: -3.8, px: -1.0, pz: -3.8, sx: 1.8, sz: 0.16 },
    ];
    for (const vc of valveCoords) {
      const val = roomState?.conservatory?.valves?.[vc.dir] ?? 1;
      addBox(vc.px, 0.28, vc.pz, vc.sx, 0.14, vc.sz, brass);
      addCyl(vc.x, 0.55, vc.z, 0.24, 1.1, 0.24, [0.24, 0.30, 0.28]);
      // Spinning 3D brass wheel
      addCyl(vc.x, 1.15, vc.z, 0.46, 0.10, 0.46, terrOpen ? greenLamp : brass, {
        rotY: val * 0.9,
        emissive: 0.52,
      });
      // 3D pressure gauge column (height scales 1..5!)
      const gh = 0.14 * val;
      addBox(vc.x, 1.25 + gh / 2, vc.z, 0.14, gh, 0.14, terrOpen ? greenLamp : [0.30, 0.82, 0.96], {
        emissive: 0.72,
      });
    }
  } else if (id === 'library') {
    const heldSet = new Set([
      ...Object.values(roomState?.heldItems || {}),
      ...(roomState?.droppedItems || []).map((d) => d.itemId),
    ]);

    // 3A: 4 Scattered Witness Slips
    const slipSpots = [
      { id: 'slip-1', x: -8.6, y: 2.1, z: -3.4 },
      { id: 'slip-2', x: -4.8, y: 1.22, z: 3.8 },
      { id: 'slip-3', x: 2.8, y: 1.18, z: 4.2 },
      { id: 'slip-4', x: 7.6, y: 1.18, z: 2.8 },
    ];
    addBox(-8.76, 2.2, -3.4, 0.12, 1.4, 2.0, [0.64, 0.48, 0.28]); // Corkboard
    addBox(-4.8, 0.56, 3.8, 0.72, 1.12, 0.64, walnut); // Reading lectern
    addBox(2.8, 0.54, 4.2, 0.95, 1.08, 0.75, walnut); // Nook table
    addBox(7.6, 0.54, 2.8, 0.95, 1.08, 0.85, walnut); // East side table
    for (const sp of slipSpots) {
      const read = roomState?.library?.discoveredSlips?.includes(sp.id);
      addBox(sp.x, sp.y, sp.z, 0.36, 0.06, 0.46, read ? greenLamp : cream, { emissive: read ? 0.52 : 0.45 });
    }

    // 3A: 3D Tabletop Manor Floor Plan with 4 Colored Suspect Pawns
    addDesk(-5.6, -0.6, Boolean(roomState?.library?.alibiSolved), brass, 2.4, 1.5);
    addBox(-5.6, 1.32, -0.6, 1.9, 0.06, 1.15, [0.84, 0.78, 0.64]);
    const pawnCols = [
      [0.42, 0.46, 0.54],
      [0.62, 0.36, 0.24],
      [0.48, 0.30, 0.68],
      [0.20, 0.62, 0.44],
    ];
    [-0.6, -0.2, 0.2, 0.6].forEach((dx, i) => {
      addCyl(-5.6 + dx, 1.52, -0.6, 0.16, 0.36, 0.16, pawnCols[i], { emissive: 0.42 });
    });

    // 3B: Apothecary Shelf with 4 Unlabeled Vials + 3D Spirit Burner with Live Reactions + Desk Drawer
    addBox(8.0, 0.56, -1.2, 1.1, 1.12, 4.4, walnut);
    [-3.0, -1.8, -0.6, 0.6].forEach((vz, i) => {
      const itemId = `vial-${i + 1}`;
      if (!heldSet.has(itemId)) {
        addCyl(7.8, 1.38, vz, 0.18, 0.44, 0.18, [0.80, 0.90, 0.96], { emissive: 0.45 });
      }
    });

    // 3D Spirit Burner & Reagent Dish
    addDesk(5.0, -1.4, Boolean(roomState?.library?.toxicologySolved), [0.31, 0.56, 0.94], 1.6, 1.1);
    addCyl(5.0, 1.40, -1.4, 0.34, 0.26, 0.34, brass, { emissive: 0.3 });
    const activeVial = roomState?.library?.activeBurnerVial;
    if (activeVial === 'aconite') {
      // Bright blue flame
      const h = 0.55 + Math.sin(timeSec * 12) * 0.12;
      addCyl(5.0, 1.55 + h / 2, -1.4, 0.28, h, 0.28, [0.20, 0.56, 1.0], { emissive: 0.95, unlit: true });
    } else if (activeVial === 'arsenic') {
      // Puffs of cloudy white smoke
      [0, 1, 2].forEach((k) => {
        const rise = ((timeSec * 0.9 + k * 0.33) % 1.0);
        addBox(5.0 + Math.sin(timeSec * 3 + k) * 0.14, 1.65 + rise * 0.85, -1.4, 0.34, 0.28, 0.34, [0.88, 0.90, 0.94], {
          emissive: 0.55,
        });
      });
    } else if (activeVial === 'belladonna') {
      // Vivid amber-orange glow
      addCyl(5.0, 1.68, -1.4, 0.36, 0.42, 0.36, [0.98, 0.56, 0.10], { emissive: 0.92, unlit: true });
    } else if (activeVial === 'foxglove') {
      // Crystal clear shimmer
      addCyl(5.0, 1.66, -1.4, 0.24, 0.36, 0.24, [0.86, 0.96, 1.0], { emissive: 0.72, unlit: true });
    } else {
      // Idle small pilot flame
      addCyl(5.0, 1.60, -1.4, 0.12, 0.18, 0.12, amberGlow, { emissive: 0.85, unlit: true });
    }

    // Apothecary Desk Drawer
    addDesk(5.0, -3.8, Boolean(roomState?.library?.toxicologySolved), [0.18, 0.76, 0.72], 1.6, 1.0);

    // 3C: 2 Missing Colored Books on reading tables/stools (Gold & Emerald)
    addBox(-2.0, 0.48, 4.2, 1.0, 0.96, 0.8, walnut);
    if (!heldSet.has('book-gold') && !roomState?.library?.shelvedBooks?.includes('gold')) {
      addBox(-2.0, 1.08 + Math.sin(timeSec * 2.5) * 0.03, 4.2, 0.42, 0.14, 0.52, [0.91, 0.64, 0.21], { emissive: 0.58 });
    }
    addBox(5.4, 0.38, 4.4, 0.8, 0.76, 0.8, walnut);
    if (!heldSet.has('book-emerald') && !roomState?.library?.shelvedBooks?.includes('emerald')) {
      addBox(5.4, 0.88 + Math.sin(timeSec * 2.7) * 0.03, 4.4, 0.42, 0.14, 0.52, [0.16, 0.62, 0.44], { emissive: 0.58 });
    }

    // 3C: Revolving North Secret Bookcase with 4 individual 3D tilting Switch-Books
    const shelfOffset = roomState?.library?.bookcaseSolved ? -3.4 : 0;
    addBox(shelfOffset, 1.15, -4.4, 3.4, 2.3, 0.9, walnut);
    const switchBooks = [
      { id: 'crimson', dx: -1.35, col: [0.78, 0.24, 0.30] },
      { id: 'gold', dx: -0.45, col: [0.91, 0.64, 0.21] },
      { id: 'navy', dx: 0.45, col: [0.18, 0.35, 0.66] },
      { id: 'emerald', dx: 1.35, col: [0.16, 0.62, 0.44] },
    ];
    for (const b of switchBooks) {
      const shelved = roomState?.library?.shelvedBooks?.includes(b.id);
      const pulled = roomState?.library?.pulledBooks?.includes(b.id);
      if (shelved) {
        addBox(shelfOffset + b.dx, 1.55, -3.9 + (pulled ? 0.22 : 0), 0.36, 0.82, 0.26, b.col, {
          rotX: pulled ? 0.42 : 0,
          emissive: pulled ? 0.75 : 0.38,
        });
      } else {
        // Empty dark gap waiting for missing book
        addBox(shelfOffset + b.dx, 1.55, -3.95, 0.36, 0.82, 0.20, [0.10, 0.08, 0.07]);
      }
    }
  } else if (id === 'study') {
    const heldSet = new Set([
      ...Object.values(roomState?.heldItems || {}),
      ...(roomState?.droppedItems || []).map((d) => d.itemId),
    ]);

    // 4A: Stone Fireplace Hearth (West) with Flickering Embers + Charred Fragment #2 + Brass Tongs
    addBox(-8.0, 1.25, -1.4, 1.4, 2.5, 2.4, [0.32, 0.30, 0.30]);
    const flicker = 0.65 + Math.sin(timeSec * 8.5) * 0.22;
    addBox(-7.4, 0.55, -1.4, 0.45, 0.72, 1.3, [0.98, 0.46, 0.14], { emissive: flicker });
    if (!roomState?.study?.frag2Rescued) {
      addBox(-7.15, 0.45, -1.4, 0.32, 0.06, 0.44, [0.92, 0.84, 0.66], { emissive: 0.65 });
    }
    // Brass Fireplace Tongs leaning beside the hearth
    if (!heldSet.has('fireplace-tongs') && !roomState?.study?.frag2Rescued) {
      addBox(-7.2, 0.65, 1.4, 0.14, 1.2, 0.14, brass, { rotZ: 0.22, emissive: 0.58 });
    }

    // 4A: Lord Vance's Study Desk (assembled ledger + live 3D UV beam glow!)
    const deskLit =
      roomState?.study?.ledgerAssembled &&
      (roomState?.study?.uvActive || isPointLitByUv(-4.4, -1.4, characters, 4.8));
    addDesk(-4.4, -1.4, Boolean(roomState?.study?.ledgerSolved), deskLit ? uvGlow : brass, 2.2, 1.2);
    if (roomState?.study?.ledgerAssembled) {
      addBox(-4.4, 1.34, -1.4, 1.05, 0.05, 0.62, deskLit ? uvGlow : cream, { emissive: deskLit ? 0.88 : 0.3 });
    }

    // 4B: Study Mantel Clock Table (East)
    addDesk(6.0, -1.4, Boolean(roomState?.study?.mantelClockSet), [0.18, 0.76, 0.72]);
    addBox(6.0, 1.65, -1.4, 0.95, 0.78, 0.45, walnut);
    addCyl(6.0, 1.68, -1.14, 0.56, 0.10, 0.56, cream, { rotX: Math.PI / 2, emissive: 0.25 });

    // 4B: Hidden Pullable 3D Wall Sconce Lever beside the North Panel
    const sconceUnlocked = Boolean(roomState?.study?.mantelClockSet);
    const sconcePulled = Boolean(roomState?.study?.sconcePulled || roomState?.study?.clockSolved);
    addBox(2.8, 2.15, -6.75, 0.22, 0.42, 0.14, brass);
    addBox(2.8, 2.10, -6.52, 0.14, 0.52, 0.14, sconcePulled ? greenLamp : sconceUnlocked ? amberGlow : brass, {
      rotX: sconcePulled ? 0.85 : -0.25,
      emissive: sconceUnlocked ? 0.85 : 0.25,
    });

    // 4C: North Sliding Wall Panel concealing the Steel Final Testament Safe + Swinging Safe Door + Glowing Signed Will
    const safeRevealed = Boolean(roomState?.study?.clockSolved);
    const safeOpen = Boolean(roomState?.study?.safeDoorOpen || roomState?.study?.safeSolved);
    addBox(0, 1.4, -5.05, 2.1, 2.3, 1.0, [0.18, 0.21, 0.24]);
    // Steel Safe Door (swings open on left hinge when 2314 wheel is spun!)
    if (safeOpen) {
      addBox(-1.35, 1.4, -4.15, 0.20, 2.1, 1.65, [0.24, 0.28, 0.32]);
      // Glowing Signed Will & Exit Key inside the open safe!
      if (!roomState?.study?.safeSolved) {
        addCyl(0, 1.42 + Math.sin(timeSec * 3.0) * 0.08, -4.8, 0.24, 0.56, 0.24, [0.98, 0.90, 0.62], {
          rotZ: Math.PI / 2,
          emissive: 0.95,
        });
      }
    } else {
      addCyl(0, 1.45, -4.48, 0.72, 0.12, 0.72, brass, {
        rotX: Math.PI / 2,
        emissive: 0.55,
      });
    }
    // Concealing wood panel slides away when Wall Sconce Lever is pulled
    const panelOffset = safeRevealed ? 3.4 : 0;
    addBox(panelOffset, 1.5, -4.18, 2.4, 2.8, 0.24, darkWood, { texture: 'wainscot' });
  }

  // =========================================================
  // PLAYER-DROPPED 3D ITEMS RESTING ON THE FLOOR
  // =========================================================
  for (const dropped of roomState?.droppedItems || []) {
    if (dropped.roomId !== id) continue;
    const dx = dropped.x;
    const dz = dropped.z;
    const pulse = 0.45 + Math.sin(timeSec * 3.0) * 0.14;
    const ringCol = dropped.itemId === 'uv-flashlight' ? uvGlow : amberGlow;

    // Subtle glowing floor ring so dropped items stand out clearly on carpets & marble
    addCyl(dx, 0.025, dz, 0.78, 0.02, 0.78, ringCol, { emissive: pulse });

    if (dropped.itemId === 'uv-flashlight') {
      // Metallic UV flashlight lying on the floor with glowing violet lens
      addCyl(dx - 0.04, 0.11, dz, 0.14, 0.54, 0.14, [0.22, 0.18, 0.34], {
        rotZ: Math.PI / 2,
        rotY: 0.35,
        emissive: 0.35,
      });
      addCyl(dx + 0.22, 0.11, dz - 0.08, 0.18, 0.09, 0.18, uvGlow, {
        rotZ: Math.PI / 2,
        rotY: 0.35,
        emissive: 0.95,
      });
    } else if (dropped.itemId === 'pendulum-key' || dropped.itemId === 'library-key') {
      addBox(dx, 0.08, dz, 0.52, 0.07, 0.16, brass, { rotY: 0.4, emissive: 0.72 });
      addCyl(dx - 0.22, 0.09, dz + 0.08, 0.22, 0.08, 0.22, brass, { emissive: 0.72 });
    } else if (dropped.itemId.startsWith('jar-')) {
      const jarCol =
        dropped.itemId === 'jar-foxglove'
          ? [0.62, 0.42, 0.94]
          : dropped.itemId === 'jar-hemlock'
            ? [0.20, 0.78, 0.48]
            : [0.92, 0.30, 0.30];
      addCyl(dx, 0.24, dz, 0.28, 0.44, 0.28, jarCol, { emissive: 0.62 });
      addCyl(dx, 0.48, dz, 0.20, 0.08, 0.20, brass, { emissive: 0.3 });
    } else if (dropped.itemId.startsWith('vial-')) {
      addCyl(dx, 0.22, dz, 0.18, 0.40, 0.18, [0.80, 0.90, 0.96], { emissive: 0.55 });
      addCyl(dx, 0.44, dz, 0.14, 0.07, 0.14, walnut);
    } else if (dropped.itemId === 'book-gold' || dropped.itemId === 'book-emerald') {
      const bookCol = dropped.itemId === 'book-gold' ? [0.91, 0.64, 0.21] : [0.16, 0.62, 0.44];
      addBox(dx, 0.08, dz, 0.42, 0.12, 0.52, bookCol, { rotY: 0.3, emissive: 0.55 });
    } else if (dropped.itemId === 'fireplace-tongs') {
      addBox(dx, 0.07, dz, 0.14, 0.08, 0.92, brass, { rotY: 0.5, emissive: 0.58 });
    } else {
      // Charred audit fragment or signed will parchment
      addBox(dx, 0.06, dz, 0.38, 0.06, 0.48, cream, { rotY: 0.25, emissive: 0.62 });
    }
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
  getActiveInteractables,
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
