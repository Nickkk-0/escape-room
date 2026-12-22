import assert from 'node:assert/strict';
import test from 'node:test';

import { createInitialSession, reduceSessionAction } from '../src/core/engine.js';
import { getRoomById as getRoom } from '../src/core/registry.js';
import {
  buildManorGeometryList,
  clampCameraToRoom,
  getNearbyInteractable,
  getSpawnPositionForPlayer,
  getWallSigns,
  getZoneAt,
  isPointLitByUv,
  isRoomSolved,
  isRoomUnlocked,
  MANOR_DIVIDERS,
  MANOR_INTERACTABLES,
  MANOR_ROOMS,
  MANOR_WORLD_MAP,
  MANOR_ZONES,
  resolvePlayerMovement,
  WAITING_ROOM_WORLD_MAP,
} from '../src/engine3d/manorMap.js';
import '../src/rooms/midnight-will/index.js';
import { generateMidnightWillMission } from '../src/rooms/midnight-will/generator.js';
import { renderMidnightWillPanel } from '../src/rooms/midnight-will/panels.js';
import {
  canAccessMidnightWillSector,
  createInitialMidnightWillState,
  getMidnightWillHints,
  HELD_ITEM_LABELS,
  MIDNIGHT_WILL_SECTORS,
  reduceMidnightWillAction,
} from '../src/rooms/midnight-will/state.js';

function dispatch(state, mission, action) {
  return reduceMidnightWillAction(state, mission, action);
}

test('Midnight Will room plugin is registered as a single-room 4-area Detective Case', () => {
  const room = getRoom('midnight-will');
  assert.ok(room);
  assert.equal(room.available, true);
  assert.equal(room.isScripted, true);
  assert.equal(room.defaultDurationMinutes, 20);
  assert.equal(room.worldMap.rooms.length, 1);
  assert.equal(room.worldMap.rooms[0].id, 'manor-hall');
  assert.equal(room.sectors.length, 4);
  assert.equal(room.roles.length, 1);
  assert.equal(room.roles[0].name, 'Player');
});

test('Full interconnected single-room playthrough from UV pickup to Final Will Safe (2314)', () => {
  const room = getRoom('midnight-will');
  const mission = generateMidnightWillMission('TEST-MANOR');
  let state = createInitialMidnightWillState(mission);

  // All 4 areas are open from the start
  for (const s of MIDNIGHT_WILL_SECTORS) {
    assert.equal(canAccessMidnightWillSector(state, s.id), true);
    assert.equal(isRoomUnlocked(state, s.id), true);
  }
  assert.equal(isRoomSolved(state, 'manor-hall'), false);
  assert.deepEqual(state.clearedSuspects, ['marcus']);

  // All 6 hints are available immediately, grouped by area
  const initialHints = getMidnightWillHints(state, mission);
  assert.equal(initialHints.length, 6);
  assert.equal(initialHints.every((h) => !h.solved), true);

  // Progress pips start as WHO / HOW / WHY / WHERE unlocked
  const initPips = room.getProgressPips(state);
  assert.deepEqual(initPips.map((p) => p.code), ['WHO', 'HOW', 'WHY', 'WHERE']);
  assert.equal(initPips.every((p) => p.state === 'unlocked'), true);

  // Panels render cleanly before solving
  for (const id of ['det-crime-scene', 'det-case-board', 'det-safe', 'gh-clipboard', 'gh-scale', 'kit-counter', 'kit-stove', 'kit-pantry', 'study-desk', 'study-clock']) {
    const p = renderMidnightWillPanel(id, state, mission);
    assert.ok(p.title && p.html.length > 40, `Panel ${id} should render`);
  }

  // ── AREA 1 (SW): Coroner's Report & UV Flashlight ──
  let res = dispatch(state, mission, { type: 'DET_READ_CORONER', playerId: 'p1' });
  assert.equal(res.ok, true);
  state = res.state;
  assert.equal(state.detective.coronerRead, true);

  // TOGGLE_UV fails before picking up UV Flashlight
  res = dispatch(state, mission, { type: 'TOGGLE_UV', playerId: 'p1' });
  assert.equal(res.ok, false);

  res = dispatch(state, mission, { type: 'PICKUP_ITEM', itemId: 'uv-flashlight', playerId: 'p1' });
  assert.equal(res.ok, true);
  state = res.state;
  assert.equal(state.uvFlashlightFound, true);
  assert.equal(state.heldItems.p1, 'uv-flashlight');

  // ── AREA 2 (NW): Greenhouse Jars + Balance Scale + Experiment Cabinet (485) ──
  for (const jarItem of ['jar-foxglove', 'jar-hemlock', 'jar-belladonna']) {
    res = dispatch(state, mission, { type: 'PICKUP_ITEM', itemId: jarItem, playerId: 'p2' });
    assert.equal(res.ok, true);
    state = res.state;
    res = dispatch(state, mission, { type: 'GH_WEIGH_JAR', playerId: 'p2' });
    assert.equal(res.ok, true);
    state = res.state;
    assert.equal(state.heldItems.p2, undefined); // dropped back neatly
  }
  assert.equal(state.greenhouse.jarsWeighed.length, 3);

  // Wrong cabinet code fails
  res = dispatch(state, mission, { type: 'GH_CABINET_SUBMIT', code: '123', playerId: 'p2' });
  assert.equal(res.ok, false);

  // Step dials to 485 and submit
  for (let i = 0; i < 4; i++) state = dispatch(state, mission, { type: 'GH_CABINET_STEP', index: 0, delta: 1, playerId: 'p2' }).state;
  for (let i = 0; i < 8; i++) state = dispatch(state, mission, { type: 'GH_CABINET_STEP', index: 1, delta: 1, playerId: 'p2' }).state;
  for (let i = 0; i < 5; i++) state = dispatch(state, mission, { type: 'GH_CABINET_STEP', index: 2, delta: 1, playerId: 'p2' }).state;
  res = dispatch(state, mission, { type: 'GH_CABINET_SUBMIT', playerId: 'p2' });
  assert.equal(res.ok, true);
  state = res.state;
  assert.equal(state.greenhouse.cabinetSolved, true);
  assert.equal(state.clearedSuspects.includes('evelyn'), true);
  assert.ok(state.inventory.some((i) => i.id === 'letter-half-1'));

  // ── AREA 3 (NE): Kitchen UV Counter Scan, Stove Brew Test, Pantry Lockbox (DIGI) ──
  // Counter scan fails while UV beam is OFF
  res = dispatch(state, mission, { type: 'KIT_SCAN_COUNTER', playerId: 'p1' });
  assert.equal(res.ok, false);

  // Turn UV ON and scan counter
  res = dispatch(state, mission, { type: 'TOGGLE_UV', playerId: 'p1', x: 6.2, z: -11.4 });
  assert.equal(res.ok, true);
  state = res.state;
  assert.equal(state.uvOnByPlayer.p1, true);

  res = dispatch(state, mission, { type: 'KIT_SCAN_COUNTER', playerId: 'p1' });
  assert.equal(res.ok, true);
  state = res.state;
  assert.equal(state.kitchen.counterScanned, true);

  // Test all 4 unmarked bottles on the stove
  for (const bottleId of ['bottle-1', 'bottle-2', 'bottle-3', 'bottle-4']) {
    res = dispatch(state, mission, { type: 'PICKUP_ITEM', itemId: bottleId, playerId: 'p2' });
    assert.equal(res.ok, true);
    state = res.state;
    res = dispatch(state, mission, { type: 'KIT_TEST_BOTTLE', playerId: 'p2' });
    assert.equal(res.ok, true);
    state = res.state;
    // Bottle #4 reaction text must remain neutral (no spoiler mentioning Coroner)
    if (bottleId === 'bottle-4') {
      assert.equal(res.message.toLowerCase().includes('coroner'), false);
    }
  }
  assert.equal(state.kitchen.testedBottles.length, 4);

  // Wrong bottle slot fails
  res = dispatch(state, mission, { type: 'KIT_SLOT_BOTTLE', bottleId: 'bottle-1', playerId: 'p2' });
  assert.equal(res.ok, false);
  // Wrong pantry code fails
  res = dispatch(state, mission, { type: 'KIT_PANTRY_SUBMIT', code: 'HEML', playerId: 'p2' });
  assert.equal(res.ok, false);

  // Slot Bottle #4 (still in p2's hand) → unlocks Pantry Lockbox!
  res = dispatch(state, mission, { type: 'KIT_SLOT_BOTTLE', playerId: 'p2' });
  assert.equal(res.ok, true);
  state = res.state;
  assert.equal(state.kitchen.pantrySolved, true);
  assert.equal(state.pillars.poison, true);
  assert.equal(state.clearedSuspects.includes('clara'), true);
  assert.ok(state.inventory.some((i) => i.id === 'tea-log'));

  // ── AREA 4 (SE): Study Fireplace Tongs, Letter Assembly, UV Ink, Strongbox (8841), Fast Clock (11:20), Vial ──
  // Rescue fails without tongs
  res = dispatch(state, mission, { type: 'STUDY_RESCUE_LETTER2', playerId: 'p2' });
  assert.equal(res.ok, false);

  // Pick up tongs and rescue Charred Letter Half #2
  res = dispatch(state, mission, { type: 'PICKUP_ITEM', itemId: 'fireplace-tongs', playerId: 'p2' });
  assert.equal(res.ok, true);
  state = res.state;
  res = dispatch(state, mission, { type: 'STUDY_RESCUE_LETTER2', playerId: 'p2' });
  assert.equal(res.ok, true);
  state = res.state;
  assert.equal(state.study.letter2Rescued, true);
  assert.equal(state.heldItems.p2, 'letter-half-2');

  // Lay on Study Desk
  res = dispatch(state, mission, { type: 'STUDY_ASSEMBLE_LETTER', playerId: 'p2' });
  assert.equal(res.ok, true);
  state = res.state;
  assert.equal(state.study.letterAssembled, true);

  // Reveal UV ink on Study Desk
  res = dispatch(state, mission, { type: 'STUDY_TOGGLE_UV', playerId: 'p1' });
  assert.equal(res.ok, true);
  state = res.state;
  assert.equal(state.study.uvActive, true);

  // Unlock Study Strongbox with 8841
  res = dispatch(state, mission, { type: 'STUDY_STRONGBOX_SUBMIT', code: '1111', playerId: 'p2' });
  assert.equal(res.ok, false);
  res = dispatch(state, mission, { type: 'STUDY_STRONGBOX_SUBMIT', code: '8841', playerId: 'p2' });
  assert.equal(res.ok, true);
  state = res.state;
  assert.equal(state.study.strongboxSolved, true);
  assert.equal(state.pillars.motive, true);

  // Final Will Safe is gated until the Mantel Clock vial is taken
  res = dispatch(state, mission, { type: 'CASE_SAFE_SUBMIT', code: '2314', playerId: 'p1' });
  assert.equal(res.ok, false);

  // Set Fast Mantel Clock to 11:20 (starts at 12:00 → -1 hr, +20 min)
  state = dispatch(state, mission, { type: 'STUDY_CLOCK_ADJUST', field: 'hour', delta: -1, playerId: 'p2' }).state;
  for (let i = 0; i < 4; i++) {
    state = dispatch(state, mission, { type: 'STUDY_CLOCK_ADJUST', field: 'minute', delta: 5, playerId: 'p2' }).state;
  }
  assert.equal(state.study.mantelHour, 11);
  assert.equal(state.study.mantelMinute, 20);
  res = dispatch(state, mission, { type: 'STUDY_CLOCK_SUBMIT', playerId: 'p2' });
  assert.equal(res.ok, true);
  state = res.state;
  assert.equal(state.study.clockSolved, true);

  // Take Empty Foxglove Vial ("J.C.")
  res = dispatch(state, mission, { type: 'STUDY_TAKE_VIAL', playerId: 'p2' });
  assert.equal(res.ok, true);
  state = res.state;
  assert.equal(state.study.vialTaken, true);
  assert.equal(state.pillars.killer, true);
  assert.equal(state.pillars.hidingPlace, true);
  assert.equal(state.heldItems.p2, 'jc-vial');

  // All 4 progress pips are now solved
  assert.equal(room.getProgressPips(state).every((p) => p.state === 'solved'), true);

  // ── AREA 1 (SW) FINALE: Final Will Safe (2314) & Signed Will ──
  state = dispatch(state, mission, { type: 'CASE_SAFE_SET', index: 0, digit: 2, playerId: 'p1' }).state;
  state = dispatch(state, mission, { type: 'CASE_SAFE_SET', index: 1, digit: 3, playerId: 'p1' }).state;
  state = dispatch(state, mission, { type: 'CASE_SAFE_SET', index: 2, digit: 1, playerId: 'p1' }).state;
  state = dispatch(state, mission, { type: 'CASE_SAFE_SET', index: 3, digit: 4, playerId: 'p1' }).state;
  res = dispatch(state, mission, { type: 'CASE_SAFE_SUBMIT', playerId: 'p1' });
  assert.equal(res.ok, true);
  state = res.state;
  assert.equal(state.detective.safeDoorOpen, true);

  res = dispatch(state, mission, { type: 'CASE_GRAB_WILL', playerId: 'p1' });
  assert.equal(res.ok, true);
  assert.equal(res.victory, true);
  state = res.state;
  assert.equal(state.detective.safeSolved, true);
  assert.equal(isRoomSolved(state, 'manor-hall'), true);

  // All 6 hints are now marked solved
  const finalHints = getMidnightWillHints(state, mission);
  assert.equal(finalHints.every((h) => h.solved), true);

  // Debrief extra renders proven verdict
  const debrief = room.renderDebriefExtra(state, mission);
  assert.ok(debrief.includes('Dr. Julian Croft'));
  assert.ok(debrief.includes('Foxglove'));
});

test('Quadrant zone detection (getZoneAt) maps all 4 areas accurately', () => {
  assert.equal(MANOR_ZONES.length, 4);
  assert.equal(getZoneAt(-9, 9.5).id, 'detective');
  assert.equal(getZoneAt(-12, -7).id, 'greenhouse');
  assert.equal(getZoneAt(10, -8).id, 'kitchen');
  assert.equal(getZoneAt(12, 8).id, 'study');
});

test('Unified 36m×28m hall: spawns, dividers, 5m walkways, roof slab, camera clamp, and interactables', () => {
  // 12 player spawns in Detective Area are distinct and walkable
  const spawns = [];
  for (let i = 0; i < 12; i++) {
    const sp = getSpawnPositionForPlayer('manor-hall', i, 12);
    assert.equal(getZoneAt(sp.x, sp.z).id, 'detective');
    assert.equal(sp.yaw, 0);
    // Confirm spawn position is walkable (trying tiny move succeeds)
    const moved = resolvePlayerMovement('manor-hall', sp.x, sp.z, sp.x, sp.z);
    assert.equal(moved.x, sp.x);
    assert.equal(moved.z, sp.z);
    spawns.push(`${sp.x},${sp.z}`);
  }
  assert.equal(new Set(spawns).size, 12);

  // Low dividers block direct crossing, while 5m walkways allow passage
  assert.equal(MANOR_DIVIDERS.length, 6);
  const blockedHoriz = resolvePlayerMovement('manor-hall', -14, 0.75, -14, 0.2);
  assert.equal(blockedHoriz.z, 0.75);
  const openHoriz = resolvePlayerMovement('manor-hall', -9.0, 0.5, -9.0, -0.5);
  assert.equal(openHoriz.z, -0.5);

  const blockedVert = resolvePlayerMovement('manor-hall', -0.75, -12.0, -0.2, -12.0);
  assert.equal(blockedVert.x, -0.75);
  const openVert = resolvePlayerMovement('manor-hall', -0.5, -7.0, 0.5, -7.0);
  assert.equal(openVert.x, 0.5);

  // Camera stays inside 36×28 bounds and below 4.6m ceiling
  const clamped = clampCameraToRoom('manor-hall', [0, 1.6, 0], [30, 8, -30]);
  assert.ok(clamped[0] <= 17.6 && clamped[0] >= -17.6);
  assert.ok(clamped[1] <= 4.3);
  assert.ok(clamped[2] <= 13.6 && clamped[2] >= -13.6);

  // Full roof slab covers entire 36m×28m hall
  const mission = generateMidnightWillMission('GEO');
  const state = createInitialMidnightWillState(mission);
  const geo = buildManorGeometryList('manor-hall', state, mission, 0, []);
  const roof = geo.find((g) => g.pos[1] >= 4.5 && g.scale[0] >= 36 && g.scale[2] >= 28);
  assert.ok(roof, 'Full roof slab >= 36x28 must exist');

  // UV beam helper detects live player shining UV on Kitchen Counter
  const uvChar = [{ x: 6.2, z: -10.0, yaw: 0, heldItem: 'uv-flashlight', uvOn: true }];
  assert.equal(isPointLitByUv(6.2, -11.4, uvChar, 5.4), true);

  // Nearby interactables and wall signs work cleanly
  assert.equal(MANOR_INTERACTABLES.length, 22);
  const nearUv = getNearbyInteractable('manor-hall', -6.8, 5.4, state, 'p1');
  assert.equal(nearUv?.id, 'det-uv-pickup');
  assert.ok(getWallSigns('manor-hall', state, mission, []).length >= 8);
  assert.equal(MANOR_WORLD_MAP.getExitTrigger(), null);
});

test('Single UV Flashlight ownership, auto-drop on second pickup, and disconnect drop in manor-hall', () => {
  const room = getRoom('midnight-will');
  const mission = generateMidnightWillMission('UV-TEST');
  let state = createInitialMidnightWillState(mission);

  // p1 picks up UV
  state = dispatch(state, mission, { type: 'PICKUP_ITEM', itemId: 'uv-flashlight', playerId: 'p1' }).state;
  assert.equal(state.heldItems.p1, 'uv-flashlight');

  // p2 cannot pick up UV while p1 holds it
  const blocked = dispatch(state, mission, { type: 'PICKUP_ITEM', itemId: 'uv-flashlight', playerId: 'p2' });
  assert.equal(blocked.ok, false);

  // p1 picks up Foxglove jar → auto-drops UV at dropLoc
  state = dispatch(state, mission, {
    type: 'PICKUP_ITEM',
    itemId: 'jar-foxglove',
    playerId: 'p1',
    dropLoc: { roomId: 'manor-hall', x: -12.0, z: -8.0 },
  }).state;
  assert.equal(state.heldItems.p1, 'jar-foxglove');
  assert.equal(state.droppedItems.some((d) => d.itemId === 'uv-flashlight' && d.x === -12 && d.z === -8), true);

  // p2 picks up dropped UV
  state = dispatch(state, mission, { type: 'PICKUP_ITEM', itemId: 'uv-flashlight', playerId: 'p2' }).state;
  assert.equal(state.heldItems.p2, 'uv-flashlight');
  assert.equal(state.droppedItems.some((d) => d.itemId === 'uv-flashlight'), false);

  // p2 disconnects in Kitchen → UV drops in manor-hall at Kitchen center
  const afterDc = room.onPlayerDisconnect(state, { id: 'p2', name: 'Sam', sectorId: 'kitchen' });
  assert.equal(afterDc.heldItems.p2, undefined);
  const droppedUv = afterDc.droppedItems.find((d) => d.itemId === 'uv-flashlight');
  assert.ok(droppedUv);
  assert.equal(droppedUv.roomId, 'manor-hall');
  assert.equal(getZoneAt(droppedUv.x, droppedUv.z).id, 'kitchen');
});

test('Waiting room world map and 20-minute engine session work cleanly', () => {
  assert.equal(WAITING_ROOM_WORLD_MAP.rooms.length, 1);
  const waitSpawn = WAITING_ROOM_WORLD_MAP.getSpawnPositionForPlayer('waiting', 0, 4);
  assert.ok(waitSpawn.x >= -9 && waitSpawn.x <= 9 && waitSpawn.z >= -7 && waitSpawn.z <= 7);

  const room = getRoom('midnight-will');
  let session = createInitialSession({
    roomPlugin: room,
    hostId: 'host-1',
    hostName: 'Alex',
    roomCode: 'MW20',
  });
  assert.equal(session.config.durationMinutes, 20);
  session = reduceSessionAction(session, { type: 'START_MISSION', playerId: 'host-1' }, room).session;
  assert.equal(session.phase, 'playing');

  // Engine SET_SECTOR works for all 4 area IDs
  for (const areaId of ['detective', 'greenhouse', 'kitchen', 'study']) {
    session = reduceSessionAction(session, { type: 'SET_SECTOR', playerId: 'host-1', sectorId: areaId }, room).session;
    assert.equal(session.players[0].sectorId, areaId);
  }

  // HELD_ITEM_LABELS has all 12 items
  assert.equal(Object.keys(HELD_ITEM_LABELS).length, 12);
});
