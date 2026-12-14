/**
 * Connected 7-room walkable Space Station map, AABB collision resolver,
 * interactable pedestals, floor launch pads, wall signs, and 3D geometry builder.
 */

export const STATION_ROOMS = [
  { id: 'main-hall', name: 'Main Hall', color: '#e8a435', minX: -8, maxX: 8, minZ: -6, maxZ: 6 },
  { id: 'power', name: 'Power Room', color: '#f0b232', minX: -20, maxX: -10, minZ: -5, maxZ: 5 },
  { id: 'radio', name: 'Radio Room', color: '#3b9eff', minX: 10, maxX: 20, minZ: -5, maxZ: 5 },
  { id: 'air', name: 'Air & Garden', color: '#2ec47a', minX: -14, maxX: -1.5, minZ: 8, maxZ: 17 },
  { id: 'stars', name: 'Star Room', color: '#26c6da', minX: 1.5, maxX: 14, minZ: 8, maxZ: 17 },
  { id: 'computer', name: 'Main Computer', color: '#ef5350', minX: -7, maxX: 7, minZ: -17, maxZ: -8 },
  { id: 'launchbay', name: 'Escape Pod Bay', color: '#ffffff', minX: -8, maxX: 8, minZ: -30, maxZ: -19 },
];

export const LAUNCH_PADS = [
  { id: 'PAD_1', label: 'Pad 1', x: -4.5, z: -22.2, radius: 1.15 },
  { id: 'PAD_2', label: 'Pad 2', x: -1.5, z: -22.2, radius: 1.15 },
  { id: 'PAD_3', label: 'Pad 3', x: 1.5, z: -22.2, radius: 1.15 },
  { id: 'PAD_4', label: 'Pad 4', x: 4.5, z: -22.2, radius: 1.15 },
];

export const INTERACTABLES = [
  { id: 'power-box', roomId: 'power', label: 'Power Box', x: -16.5, y: 1.1, z: -2.8, radius: 2.7 },
  { id: 'radio-console', roomId: 'radio', label: 'Radio Desk', x: 16.5, y: 1.1, z: -2.8, radius: 2.7 },
  { id: 'air-pump', roomId: 'air', label: 'Air Pump', x: -9.5, y: 1.1, z: 14.3, radius: 2.8 },
  { id: 'star-table', roomId: 'stars', label: 'Star Table', x: 8.5, y: 1.1, z: 12.8, radius: 2.8 },
  { id: 'main-computer', roomId: 'computer', label: 'Main Computer', x: 0, y: 1.4, z: -12.5, radius: 3.1 },
  { id: 'launch-console', roomId: 'launchbay', label: 'Launch Console', x: 0, y: 1.2, z: -24.8, radius: 2.9 },
];

export function isComputerUnlocked(roomState) {
  if (!roomState) return false;
  return Boolean(
    roomState.power?.solved &&
      roomState.radio?.waveSolved &&
      roomState.radio?.wordSolved &&
      roomState.air?.solved &&
      roomState.stars?.starsSolved,
  );
}

export function isPodBayUnlocked(roomState) {
  return Boolean(roomState?.computer?.solved);
}

function getWalkZones(roomState) {
  const zones = [
    // Main Hall + 4 Open Wing Corridors + 4 Wing Rooms
    { minX: -8, maxX: 8, minZ: -6, maxZ: 6 },
    { minX: -10, maxX: -8, minZ: -2.2, maxZ: 2.2 },
    { minX: -20, maxX: -10, minZ: -5, maxZ: 5 },
    { minX: 8, maxX: 10, minZ: -2.2, maxZ: 2.2 },
    { minX: 10, maxX: 20, minZ: -5, maxZ: 5 },
    { minX: -6.5, maxX: -2.5, minZ: 6, maxZ: 8 },
    { minX: -14, maxX: -1.5, minZ: 8, maxZ: 17 },
    { minX: 2.5, maxX: 6.5, minZ: 6, maxZ: 8 },
    { minX: 1.5, maxX: 14, minZ: 8, maxZ: 17 },
  ];

  if (isComputerUnlocked(roomState)) {
    zones.push({ minX: -2.4, maxX: 2.4, minZ: -8, maxZ: -6 });
    zones.push({ minX: -7, maxX: 7, minZ: -17, maxZ: -8 });
  }

  if (isPodBayUnlocked(roomState)) {
    zones.push({ minX: -2.4, maxX: 2.4, minZ: -19, maxZ: -17 });
    zones.push({ minX: -8, maxX: 8, minZ: -30, maxZ: -19 });
  }

  return zones;
}

const SOLID_PROPS = [
  { minX: -1.15, maxX: 1.15, minZ: -13.6, maxZ: -11.4 }, // Mainframe core island
  { minX: -1.65, maxX: 1.65, minZ: -29.2, maxZ: -26.0 }, // Rocket escape pod body
];

function isPointWalkable(px, pz, zones) {
  for (const prop of SOLID_PROPS) {
    if (px >= prop.minX && px <= prop.maxX && pz >= prop.minZ && pz <= prop.maxZ) {
      return false;
    }
  }
  for (const z of zones) {
    if (px >= z.minX && px <= z.maxX && pz >= z.minZ && pz <= z.maxZ) {
      return true;
    }
  }
  return false;
}

function canStandAt(x, z, zones, radius = 0.42) {
  return (
    isPointWalkable(x - radius, z - radius, zones) &&
    isPointWalkable(x + radius, z - radius, zones) &&
    isPointWalkable(x - radius, z + radius, zones) &&
    isPointWalkable(x + radius, z + radius, zones)
  );
}

export function resolvePlayerMovement(curX, curZ, nextX, nextZ, roomState) {
  const zones = getWalkZones(roomState);
  if (canStandAt(nextX, nextZ, zones)) {
    return { x: nextX, z: nextZ };
  }
  if (canStandAt(nextX, curZ, zones)) {
    return { x: nextX, z: curZ };
  }
  if (canStandAt(curX, nextZ, zones)) {
    return { x: curX, z: nextZ };
  }
  return { x: curX, z: curZ };
}

export function getRoomAtPosition(x, z) {
  for (const room of STATION_ROOMS) {
    if (x >= room.minX && x <= room.maxX && z >= room.minZ && z <= room.maxZ) {
      return room;
    }
  }
  // Check corridor proximity fallback
  if (z < -6 && z >= -8) return STATION_ROOMS[0];
  if (z < -17 && z >= -19) return STATION_ROOMS[5];
  if (x < -8 && x > -10) return STATION_ROOMS[1];
  if (x > 8 && x < 10) return STATION_ROOMS[2];
  if (z > 6 && z < 8 && x < 0) return STATION_ROOMS[3];
  if (z > 6 && z < 8 && x > 0) return STATION_ROOMS[4];
  return STATION_ROOMS[0];
}

export function getNearbyInteractable(x, z, roomState) {
  let closest = null;
  let bestDist = Infinity;
  for (const item of INTERACTABLES) {
    if (item.roomId === 'computer' && !isComputerUnlocked(roomState)) continue;
    if (item.roomId === 'launchbay' && !isPodBayUnlocked(roomState)) continue;
    const d = Math.hypot(x - item.x, z - item.z);
    if (d <= item.radius && d < bestDist) {
      bestDist = d;
      closest = item;
    }
  }
  return closest;
}

export function getStandingLaunchPad(x, z, roomState) {
  if (!isPodBayUnlocked(roomState) || !roomState?.launchBay?.codeSolved) return null;
  for (const pad of LAUNCH_PADS) {
    if (Math.hypot(x - pad.x, z - pad.z) <= pad.radius) {
      return pad.id;
    }
  }
  return null;
}

export function getWallSigns(mission) {
  if (!mission) return [];
  return [
    { x: -15, y: 2.8, z: -4.7, title: 'POWER SIGN', text: mission.power.patternName, color: '#f0b232' },
    {
      x: 15,
      y: 2.8,
      z: -4.7,
      title: 'RADIO SIGN',
      text: `${mission.radio.channelName}  ${mission.radio.iconBurst}`,
      color: '#3b9eff',
    },
    { x: -8, y: 2.8, z: 16.7, title: 'AIR SIGN', text: `Sign: ${mission.air.plantIcon}`, color: '#2ec47a' },
    { x: 8.5, y: 2.8, z: 16.7, title: 'STAR SIGN', text: mission.stars.mapColor, color: '#26c6da' },
  ];
}

/**
 * Generates static + dynamic 3D box/cylinder draw descriptors for WebGL renderer.
 */
export function buildStationGeometryList(roomState, mission, timeSec = 0) {
  const items = [];
  const wallH = 4.0;
  const wallColor = [0.16, 0.21, 0.27];
  const wallTrim = [0.24, 0.30, 0.38];
  const floorColor = [0.22, 0.27, 0.33];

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

  // --- FLOOR SLABS ---
  const floors = [
    [-8, 8, -6, 6],
    [-10, -8, -2.2, 2.2],
    [-20, -10, -5, 5],
    [8, 10, -2.2, 2.2],
    [10, 20, -5, 5],
    [-6.5, -2.5, 6, 8],
    [-14, -1.5, 8, 17],
    [2.5, 6.5, 6, 8],
    [1.5, 14, 8, 17],
    [-2.4, 2.4, -8, -6],
    [-7, 7, -17, -8],
    [-2.4, 2.4, -19, -17],
    [-8, 8, -30, -19],
  ];
  for (const [x1, x2, z1, z2] of floors) {
    addBox((x1 + x2) / 2, -0.1, (z1 + z2) / 2, x2 - x1, 0.2, z2 - z1, floorColor, { texture: 'tile' });
  }

  // Colored floor path stripes in Main Hall guiding players to each wing!
  addBox(-4.6, 0.015, 0, 6.8, 0.03, 0.6, [0.94, 0.70, 0.20], { emissive: 0.25 }); // West -> Power
  addBox(4.6, 0.015, 0, 6.8, 0.03, 0.6, [0.23, 0.62, 1.00], { emissive: 0.25 });  // East -> Radio
  addBox(-4.5, 0.015, 3.2, 0.6, 0.03, 5.6, [0.18, 0.77, 0.48], { emissive: 0.25 }); // SW -> Air
  addBox(4.5, 0.015, 3.2, 0.6, 0.03, 5.6, [0.15, 0.78, 0.85], { emissive: 0.25 });  // SE -> Star
  addBox(0, 0.015, -3.2, 0.7, 0.03, 5.6, [0.94, 0.33, 0.31], { emissive: 0.25 });   // North -> Main Computer

  // --- PERIMETER WALLS (with doorways cleanly open!) ---
  // Main Hall
  addWallSeg(-8, -2.4, -6.15, -5.85);
  addWallSeg(2.4, 8, -6.15, -5.85);
  addWallSeg(-8.15, -7.85, -6, -2.2);
  addWallSeg(-8.15, -7.85, 2.2, 6);
  addWallSeg(7.85, 8.15, -6, -2.2);
  addWallSeg(7.85, 8.15, 2.2, 6);
  addWallSeg(-8, -6.5, 5.85, 6.15);
  addWallSeg(6.5, 8, 5.85, 6.15);
  // Main Hall South Space Window Sill (y=0..0.95)
  addWallSeg(-2.5, 2.5, 5.85, 6.15, 0.95, 0, wallTrim);

  // West Corridor & Power Room
  addWallSeg(-10, -8, -2.35, -2.05);
  addWallSeg(-10, -8, 2.05, 2.35);
  addWallSeg(-10.15, -9.85, -5, -2.2);
  addWallSeg(-10.15, -9.85, 2.2, 5);
  addWallSeg(-20, -10, -5.15, -4.85);
  addWallSeg(-20, -10, 4.85, 5.15);
  addWallSeg(-20.15, -19.85, -5, 5);

  // East Corridor & Radio Room
  addWallSeg(8, 10, -2.35, -2.05);
  addWallSeg(8, 10, 2.05, 2.35);
  addWallSeg(9.85, 10.15, -5, -2.2);
  addWallSeg(9.85, 10.15, 2.2, 5);
  addWallSeg(10, 20, -5.15, -4.85);
  addWallSeg(10, 20, 4.85, 5.15);
  addWallSeg(19.85, 20.15, -5, 5);

  // SW Corridor & Air Room
  addWallSeg(-6.65, -6.35, 6, 8);
  addWallSeg(-2.65, -2.35, 6, 8);
  addWallSeg(-14, -6.5, 7.85, 8.15);
  addWallSeg(-2.5, -1.5, 7.85, 8.15);
  addWallSeg(-14.15, -13.85, 8, 17);
  addWallSeg(-1.65, -1.35, 8, 17);
  addWallSeg(-14, -1.5, 16.85, 17.15);

  // SE Corridor & Star Room
  addWallSeg(2.35, 2.65, 6, 8);
  addWallSeg(6.35, 6.65, 6, 8);
  addWallSeg(1.5, 2.5, 7.85, 8.15);
  addWallSeg(6.5, 14, 7.85, 8.15);
  addWallSeg(1.35, 1.65, 8, 17);
  addWallSeg(13.85, 14.15, 8, 17);
  // Star Room South Space Window Sill
  addWallSeg(1.5, 14, 16.85, 17.15, 0.95, 0, wallTrim);

  // North Corridor & Main Computer Room
  addWallSeg(-2.55, -2.25, -8, -6);
  addWallSeg(2.25, 2.55, -8, -6);
  addWallSeg(-7, -2.4, -8.15, -7.85);
  addWallSeg(2.4, 7, -8.15, -7.85);
  addWallSeg(-7.15, -6.85, -17, -8);
  addWallSeg(6.85, 7.15, -17, -8);
  addWallSeg(-7, -2.4, -17.15, -16.85);
  addWallSeg(2.4, 7, -17.15, -16.85);

  // Far North Corridor & Escape Pod Bay
  addWallSeg(-2.55, -2.25, -19, -17);
  addWallSeg(2.25, 2.55, -19, -17);
  addWallSeg(-8, -2.4, -19.15, -18.85);
  addWallSeg(2.4, 8, -19.15, -18.85);
  addWallSeg(-8.15, -7.85, -30, -19);
  addWallSeg(7.85, 8.15, -30, -19);
  // Escape Pod Bay North Hangar View Sill
  addWallSeg(-8, 8, -30.15, -29.85, 0.95, 0, wallTrim);

  // --- SLIDING BULKHEAD DOORS ---
  const compOpen = isComputerUnlocked(roomState);
  const compDoorX = compOpen ? -4.4 : 0;
  addBox(compDoorX, 1.9, -6.0, 4.7, 3.8, 0.25, [0.22, 0.28, 0.35], {
    emissive: 0.08,
  });
  addBox(compDoorX, 2.2, -5.85, 3.2, 0.22, 0.08, compOpen ? [0.18, 0.85, 0.62] : [0.92, 0.26, 0.26], {
    emissive: 0.8,
  });

  const podOpen = isPodBayUnlocked(roomState);
  const podDoorX = podOpen ? -4.4 : 0;
  addBox(podDoorX, 1.9, -17.0, 4.7, 3.8, 0.25, [0.22, 0.28, 0.35]);
  addBox(podDoorX, 2.2, -16.85, 3.2, 0.22, 0.08, podOpen ? [0.18, 0.85, 0.62] : [0.92, 0.26, 0.26], {
    emissive: 0.8,
  });

  // --- MAIN HALL STATUS BOARD (4 ROOM LAMPS ABOVE NORTH WALL) ---
  const greenLamp = [0.18, 0.88, 0.64];
  const redLamp = [0.92, 0.28, 0.28];
  const pOk = Boolean(roomState?.power?.solved);
  const rOk = Boolean(roomState?.radio?.waveSolved && roomState?.radio?.wordSolved);
  const aOk = Boolean(roomState?.air?.solved);
  const sOk = Boolean(roomState?.stars?.starsSolved);

  addBox(-4.6, 2.5, -5.75, 2.8, 1.1, 0.16, [0.09, 0.12, 0.16]);
  addBox(-5.3, 2.5, -5.64, 0.7, 0.55, 0.08, pOk ? greenLamp : redLamp, { emissive: 0.85 });
  addBox(-3.9, 2.5, -5.64, 0.7, 0.55, 0.08, rOk ? greenLamp : redLamp, { emissive: 0.85 });

  addBox(4.6, 2.5, -5.75, 2.8, 1.1, 0.16, [0.09, 0.12, 0.16]);
  addBox(3.9, 2.5, -5.64, 0.7, 0.55, 0.08, aOk ? greenLamp : redLamp, { emissive: 0.85 });
  addBox(5.3, 2.5, -5.64, 0.7, 0.55, 0.08, sOk ? greenLamp : redLamp, { emissive: 0.85 });

  // --- POWER ROOM PROPS ---
  addBox(-16.5, 0.65, -2.8, 1.9, 1.3, 1.1, [0.22, 0.25, 0.30]);
  addBox(-16.5, 1.45, -2.8, 1.5, 0.28, 0.7, pOk ? greenLamp : [0.94, 0.70, 0.20], { emissive: 0.75 });
  // Spinning/glowing generator coils
  addCyl(-18.2, 1.4, 2.4, 1.3, 2.8, 1.3, [0.28, 0.34, 0.42]);
  addCyl(-18.2, 2.9, 2.4, 1.45, 0.3, 1.45, pOk ? greenLamp : [0.94, 0.70, 0.20], { emissive: 0.75 });
  addCyl(-12.5, 1.4, -3.5, 1.2, 2.8, 1.2, [0.28, 0.34, 0.42]);

  // --- RADIO ROOM PROPS ---
  addBox(16.5, 0.65, -2.8, 2.1, 1.3, 1.1, [0.20, 0.24, 0.32]);
  addBox(16.5, 1.45, -2.8, 1.6, 0.28, 0.7, rOk ? greenLamp : [0.23, 0.62, 1.00], { emissive: 0.75 });
  // Dish pedestal
  addCyl(18.0, 1.1, 2.8, 1.0, 2.2, 1.0, [0.35, 0.40, 0.48]);
  addBox(18.0, 2.6, 2.8, 1.8, 0.22, 1.8, [0.75, 0.82, 0.90], { rotX: 0.45, rotY: timeSec * 0.6 });
  addBox(18.0, 3.2, 2.8, 0.14, 0.9, 0.14, rOk ? greenLamp : [0.23, 0.62, 1.00], { emissive: 0.9 });

  // --- AIR & GARDEN ROOM PROPS ---
  addBox(-9.5, 0.65, 14.3, 1.8, 1.3, 1.1, [0.18, 0.26, 0.22]);
  addBox(-9.5, 1.45, 14.3, 1.4, 0.28, 0.7, aOk ? greenLamp : [0.18, 0.77, 0.48], { emissive: 0.75 });
  // 3 Colored Air Tanks (Fresh Blue, Mist Teal, Warm Amber)
  addCyl(-12.5, 1.5, 14.5, 1.0, 3.0, 1.0, [0.30, 0.75, 0.98]);
  addCyl(-12.5, 1.5, 12.6, 1.0, 3.0, 1.0, [0.18, 0.82, 0.56]);
  addCyl(-12.5, 1.5, 10.7, 1.0, 3.0, 1.0, [0.95, 0.70, 0.22]);
  // Space Planter Boxes
  addBox(-5.2, 0.45, 14.8, 3.2, 0.9, 1.4, [0.28, 0.34, 0.38]);
  addBox(-5.2, 1.05, 14.8, 2.8, 0.45, 1.0, [0.14, 0.66, 0.38], { emissive: 0.18 });

  // --- STAR ROOM PROPS ---
  addCyl(8.5, 0.65, 12.8, 2.3, 1.3, 2.3, [0.18, 0.25, 0.32]);
  addCyl(8.5, 1.38, 12.8, 2.0, 0.14, 2.0, sOk ? greenLamp : [0.15, 0.78, 0.85], { emissive: 0.8 });

  // --- MAIN COMPUTER ROOM ---
  const compColor = podOpen ? greenLamp : [0.94, 0.33, 0.31];
  addBox(0, 1.2, -12.5, 2.1, 2.4, 2.1, [0.14, 0.18, 0.24]);
  addBox(0, 2.9 + Math.sin(timeSec * 2.2) * 0.14, -12.5, 1.3, 1.3, 1.3, compColor, {
    rotY: timeSec * 0.8,
    emissive: 0.75,
  });

  // --- ESCAPE POD BAY ---
  // Launch Console
  addBox(0, 0.65, -24.8, 1.8, 1.3, 0.9, [0.22, 0.26, 0.32]);
  addBox(0, 1.42, -24.8, 1.4, 0.22, 0.55, roomState?.launchBay?.codeSolved ? greenLamp : [0.96, 0.68, 0.18], {
    emissive: 0.85,
  });

  // 4 Glowing Floor Launch Pads
  for (const pad of LAUNCH_PADS) {
    const armed = Boolean(roomState?.launchBay?.pads?.[pad.id]);
    addCyl(
      pad.x,
      0.06,
      pad.z,
      2.0,
      0.12,
      2.0,
      armed ? [0.16, 0.92, 0.58] : roomState?.launchBay?.codeSolved ? [0.94, 0.70, 0.20] : [0.35, 0.40, 0.46],
      { emissive: armed ? 0.85 : 0.35 },
    );
  }

  // Rocket Escape Pod Prop
  addCyl(0, 1.9, -27.6, 2.8, 3.8, 2.8, [0.92, 0.94, 0.97]);
  addCyl(0, 4.3, -27.6, 2.0, 1.2, 2.0, [0.94, 0.44, 0.18]);
  addBox(-1.6, 1.2, -27.6, 0.8, 1.8, 0.3, [0.94, 0.44, 0.18]);
  addBox(1.6, 1.2, -27.6, 0.8, 1.8, 0.3, [0.94, 0.44, 0.18]);
  addBox(0, 2.1, -26.1, 0.9, 1.2, 0.2, [0.18, 0.78, 0.92], { emissive: 0.65 });

  return items;
}
