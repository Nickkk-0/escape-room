import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialSession, getAccessibleRoleIds, reduceSessionAction } from '../src/core/engine.js';
import { getPlayableRooms, getUnavailableRooms } from '../src/core/registry.js';
import { buildInvestigatorParts } from '../src/engine3d/avatarRig.js';
import {
  buildManorGeometryList,
  clampCameraToRoom,
  getExitTrigger,
  getNearbyInteractable,
  getSpawnPositionForPlayer,
  getWallSigns,
  isRoomUnlocked,
  MANOR_ROOMS,
  resolvePlayerMovement,
} from '../src/engine3d/manorMap.js';
import { generateMidnightWillMission } from '../src/rooms/midnight-will/generator.js';
import { midnightWillRoom } from '../src/rooms/midnight-will/index.js';
import { renderMidnightWillPanel } from '../src/rooms/midnight-will/panels.js';
import { MIDNIGHT_WILL_ROLES, renderMidnightWillDossier } from '../src/rooms/midnight-will/roles.js';
import {
  canAccessSector,
  createInitialMidnightWillState,
  getMidnightWillHints,
  reduceMidnightWillAction,
} from '../src/rooms/midnight-will/state.js';
import '../src/rooms/space-station/index.js';

function dispatchRoom(state, action, mission, now = 1000) {
  return reduceMidnightWillAction(state, action, mission, {
    playerId: 'p1',
    playerName: 'DetectiveTest',
    now,
  });
}

test('Registry lists The Midnight Will as playable and Space Station as unavailable', () => {
  const playableIds = getPlayableRooms().map((r) => r.id);
  const unavailableIds = getUnavailableRooms().map((r) => r.id);
  assert.ok(playableIds.includes('midnight-will'));
  assert.equal(playableIds.includes('space-station'), false);
  assert.ok(unavailableIds.includes('space-station'));
});

test('The Midnight Will full 4-room 12-puzzle playthrough, gating checks, dossiers, modals, and hints', () => {
  const mission = generateMidnightWillMission('MIDNIGHT');
  let state = createInitialMidnightWillState(mission);

  const hotspotIds = [
    'foyer-seating',
    'foyer-portraits',
    'foyer-clock',
    'cons-scale',
    'cons-blueprint',
    'cons-valves',
    'lib-alibi',
    'lib-toxicology',
    'lib-bookcase',
    'study-ledger',
    'study-clock',
    'study-safe',
  ];

  // 1. Only Room 1 ('foyer') is unlocked initially
  assert.equal(canAccessSector(state, 'foyer'), true);
  assert.equal(canAccessSector(state, 'conservatory'), false);
  assert.equal(canAccessSector(state, 'library'), false);
  assert.equal(canAccessSector(state, 'study'), false);

  // 2. Single uniform Player entry and shared Case Brief render cleanly without named roles
  assert.equal(MIDNIGHT_WILL_ROLES.length, 1);
  assert.equal(MIDNIGHT_WILL_ROLES[0].id, 'player');
  assert.equal(MIDNIGHT_WILL_ROLES[0].name, 'Player');
  const dossierHtml = renderMidnightWillDossier('player', mission);
  assert.ok(dossierHtml.includes('dossier-card'));
  for (const removed of [
    'Chief Inspector',
    'Estate Archivist',
    'Forensic Chemist',
    'Portrait Curator',
    'Botanical Scout',
    'Master Horologist',
  ]) {
    assert.equal(dossierHtml.includes(removed), false, `Removed role "${removed}" should not appear`);
  }

  // 3. All 12 modals render cleanly before solving
  for (const hid of hotspotIds) {
    const modal = renderMidnightWillPanel(hid, state, mission);
    assert.ok(modal.title && modal.html);
  }

  // --- ROOM 1: THE GRAND FOYER ---
  // Wrong attempt on 1A rejected
  assert.equal(dispatchRoom(state, { type: 'FOYER_SEATING_SUBMIT', code: '999' }, mission).wrongAttempt, true);
  // Solve 1A using dial steps (372)
  for (let i = 0; i < 3; i++) state = dispatchRoom(state, { type: 'FOYER_SEATING_STEP', index: 0, delta: 1 }, mission).roomState;
  for (let i = 0; i < 7; i++) state = dispatchRoom(state, { type: 'FOYER_SEATING_STEP', index: 1, delta: 1 }, mission).roomState;
  for (let i = 0; i < 2; i++) state = dispatchRoom(state, { type: 'FOYER_SEATING_STEP', index: 2, delta: 1 }, mission).roomState;
  state = dispatchRoom(state, { type: 'FOYER_SEATING_SUBMIT' }, mission).roomState;
  assert.equal(state.foyer.seatingSolved, true);
  assert.ok(state.inventory.some((item) => item.id === 'uv-flashlight'));

  // Gate check: cannot unlock pendulum door before 1B Pendulum Key
  assert.equal(dispatchRoom(state, { type: 'FOYER_UNLOCK_PENDULUM' }, mission).sound, 'error');
  assert.equal(dispatchRoom(state, { type: 'FOYER_CLOCK_SUBMIT' }, mission).sound, 'error');

  // Wrong attempt on 1B rejected, then solve with TIME
  assert.equal(dispatchRoom(state, { type: 'FOYER_CRYPTEX_SUBMIT', code: 'MIET' }, mission).wrongAttempt, true);
  state = dispatchRoom(state, { type: 'FOYER_CRYPTEX_SUBMIT', code: 'time' }, mission).roomState;
  assert.equal(state.foyer.portraitsSolved, true);
  assert.ok(state.inventory.some((item) => item.id === 'pendulum-key'));

  // Unlock pendulum door & set Grandfather Clock to 11:30
  state = dispatchRoom(state, { type: 'FOYER_UNLOCK_PENDULUM' }, mission).roomState;
  assert.equal(state.foyer.pendulumUnlocked, true);
  state = dispatchRoom(state, { type: 'FOYER_CLOCK_ADJUST', field: 'hour', delta: -1 }, mission).roomState; // 12 -> 11
  for (let i = 0; i < 6; i++) state = dispatchRoom(state, { type: 'FOYER_CLOCK_ADJUST', field: 'minute', delta: 5 }, mission).roomState; // 0 -> 30
  assert.equal(state.foyer.clockHour, 11);
  assert.equal(state.foyer.clockMinute, 30);
  state = dispatchRoom(state, { type: 'FOYER_CLOCK_SUBMIT' }, mission).roomState;
  assert.equal(state.foyer.clockSolved, true);
  assert.equal(canAccessSector(state, 'conservatory'), true);
  assert.equal(canAccessSector(state, 'library'), false);

  // --- ROOM 2: THE GLASS CONSERVATORY ---
  state = dispatchRoom(state, { type: 'CONS_WEIGH_JAR', jarId: 'foxglove' }, mission).roomState;
  assert.equal(state.conservatory.weighedJar, 'foxglove');
  assert.equal(dispatchRoom(state, { type: 'CONS_SCALE_SUBMIT', code: '123' }, mission).wrongAttempt, true);
  state = dispatchRoom(state, { type: 'CONS_SCALE_SUBMIT', code: '485' }, mission).roomState;
  assert.equal(state.conservatory.scaleSolved, true);
  assert.ok(state.inventory.some((item) => item.id === 'audit-frag-1'));

  state = dispatchRoom(state, { type: 'CONS_TOGGLE_RED_FILTER' }, mission).roomState;
  assert.equal(state.conservatory.redFilterOn, true);
  assert.equal(dispatchRoom(state, { type: 'CONS_BLUEPRINT_SUBMIT', code: 'TREE' }, mission).wrongAttempt, true);
  state = dispatchRoom(state, { type: 'CONS_BLUEPRINT_SUBMIT', code: 'LEAF' }, mission).roomState;
  assert.equal(state.conservatory.blueprintSolved, true);

  // Valves: 3 - 1 - 4 - 2 (starts at 1,1,1,1)
  state = dispatchRoom(state, { type: 'CONS_VALVE_STEP', dir: 'north', delta: 2 }, mission).roomState;
  state = dispatchRoom(state, { type: 'CONS_VALVE_STEP', dir: 'south', delta: 3 }, mission).roomState;
  state = dispatchRoom(state, { type: 'CONS_VALVE_STEP', dir: 'west', delta: 1 }, mission).roomState;
  assert.deepEqual(state.conservatory.valves, { north: 3, east: 1, south: 4, west: 2 });
  state = dispatchRoom(state, { type: 'CONS_VALVE_SUBMIT' }, mission).roomState;
  assert.equal(state.conservatory.valvesSolved, true);
  assert.equal(canAccessSector(state, 'library'), true);

  // --- ROOM 3: THE LIBRARY & APOTHECARY ---
  assert.equal(dispatchRoom(state, { type: 'LIB_ALIBI_SUBMIT', code: '0000' }, mission).wrongAttempt, true);
  state = dispatchRoom(state, { type: 'LIB_ALIBI_SUBMIT', code: '6209' }, mission).roomState;
  assert.equal(state.library.alibiSolved, true);

  state = dispatchRoom(state, { type: 'LIB_INSPECT_VIAL', vialId: 'foxglove' }, mission).roomState;
  assert.equal(state.library.inspectedVial, 'foxglove');
  assert.equal(dispatchRoom(state, { type: 'LIB_TOX_SUBMIT', code: 'ACON' }, mission).wrongAttempt, true);
  state = dispatchRoom(state, { type: 'LIB_TOX_SUBMIT', code: 'DIGI' }, mission).roomState;
  assert.equal(state.library.toxicologySolved, true);

  // Wrong book order resets cleanly
  for (const b of ['navy', 'gold', 'crimson', 'emerald']) {
    state = dispatchRoom(state, { type: 'LIB_BOOK_PULL', bookId: b }, mission).roomState;
  }
  const wrongBookRes = dispatchRoom(state, { type: 'LIB_BOOK_SUBMIT' }, mission);
  assert.equal(wrongBookRes.wrongAttempt, true);
  state = wrongBookRes.roomState;
  assert.equal(state.library.pulledBooks.length, 0);

  // Correct book order: Crimson -> Gold -> Navy -> Emerald
  for (const b of ['crimson', 'gold', 'navy', 'emerald']) {
    state = dispatchRoom(state, { type: 'LIB_BOOK_PULL', bookId: b }, mission).roomState;
  }
  state = dispatchRoom(state, { type: 'LIB_BOOK_SUBMIT' }, mission).roomState;
  assert.equal(state.library.bookcaseSolved, true);
  assert.equal(canAccessSector(state, 'study'), true);

  // --- ROOM 4: LORD VANCE'S STUDY ---
  // Safe is gated before Mantel Clock is solved
  assert.equal(dispatchRoom(state, { type: 'STUDY_SAFE_SUBMIT', code: '2314' }, mission).sound, 'error');

  // Toggle UV Flashlight (allowed since Room 1A was solved)
  state = dispatchRoom(state, { type: 'STUDY_TOGGLE_UV' }, mission).roomState;
  assert.equal(state.study.uvActive, true);
  assert.equal(dispatchRoom(state, { type: 'STUDY_LEDGER_SUBMIT', code: '1111' }, mission).wrongAttempt, true);
  state = dispatchRoom(state, { type: 'STUDY_LEDGER_SUBMIT', code: '8841' }, mission).roomState;
  assert.equal(state.study.ledgerSolved, true);

  // Fast Mantel Clock: 11:20
  state = dispatchRoom(state, { type: 'STUDY_CLOCK_ADJUST', field: 'hour', delta: -1 }, mission).roomState; // 12 -> 11
  for (let i = 0; i < 4; i++) state = dispatchRoom(state, { type: 'STUDY_CLOCK_ADJUST', field: 'minute', delta: 5 }, mission).roomState; // 0 -> 20
  assert.equal(state.study.mantelHour, 11);
  assert.equal(state.study.mantelMinute, 20);
  state = dispatchRoom(state, { type: 'STUDY_CLOCK_SUBMIT' }, mission).roomState;
  assert.equal(state.study.clockSolved, true);

  // Final Testament Safe: 2314
  state = dispatchRoom(state, { type: 'STUDY_SAFE_SET', colIndex: 0, digit: 2 }, mission).roomState;
  state = dispatchRoom(state, { type: 'STUDY_SAFE_SET', colIndex: 1, digit: 3 }, mission).roomState;
  state = dispatchRoom(state, { type: 'STUDY_SAFE_SET', colIndex: 2, digit: 1 }, mission).roomState;
  state = dispatchRoom(state, { type: 'STUDY_SAFE_SET', colIndex: 3, digit: 4 }, mission).roomState;
  const winRes = dispatchRoom(state, { type: 'STUDY_SAFE_SUBMIT' }, mission);
  assert.equal(winRes.victory, true);
  state = winRes.roomState;

  // Render all 12 modals in solved state + debrief verdict extra
  for (const hid of hotspotIds) {
    const modal = renderMidnightWillPanel(hid, state, mission);
    assert.ok(modal.title && modal.html);
  }
  const verdictHtml = midnightWillRoom.renderDebriefExtra(state, mission);
  assert.ok(verdictHtml.includes('Dr. Julian Croft'));
  assert.ok(verdictHtml.includes('Foxglove'));
  assert.ok(verdictHtml.includes('Embezzlement'));
  assert.ok(verdictHtml.includes('Mantel Clock'));

  // All 12 3-tier hints marked solved
  const hints = getMidnightWillHints(mission, state);
  assert.equal(hints.length, 12);
  assert.ok(hints.every((h) => h.tiers.length === 3 && h.solved === true));
  assert.ok(state.inventory.length >= 10);
  assert.ok(state.notebook.length >= 10);
});

test('UV Flashlight check blocks Room 4A toggle when Room 1A was not solved', () => {
  const mission = generateMidnightWillMission('MIDNIGHT');
  const state = createInitialMidnightWillState(mission);
  const res = dispatchRoom(state, { type: 'STUDY_TOGGLE_UV' }, mission);
  assert.equal(res.sound, 'error');
  assert.equal(res.roomState.study.uvActive, false);
});

test('manorMap isolates rooms, spawns 12 players cleanly, clamps camera, gates doors, and builds investigator avatars', () => {
  const mission = generateMidnightWillMission('MIDNIGHT');
  const state = createInitialMidnightWillState(mission);

  assert.equal(MANOR_ROOMS.length, 4);

  const seenCoords = new Set();
  for (let i = 0; i < 12; i++) {
    const pos = getSpawnPositionForPlayer('foyer', i, 12, 'south');
    const key = `${pos.x},${pos.z}`;
    assert.equal(seenCoords.has(key), false, `Overlapping spawn at ${key}`);
    seenCoords.add(key);
    const resolved = resolvePlayerMovement('foyer', pos.x, pos.z, pos.x, pos.z, state);
    assert.equal(resolved.x, pos.x);
    assert.equal(resolved.z, pos.z);
  }

  const clampedCam = clampCameraToRoom('foyer', [0, 1.35, 2.4], [0, 4.5, 11.0]);
  assert.ok(clampedCam[0] >= -8.6 && clampedCam[0] <= 8.6);
  assert.ok(clampedCam[2] >= -6.6 && clampedCam[2] <= 6.6);

  assert.equal(getNearbyInteractable('foyer', -6.0, -1.4, state)?.id, 'foyer-seating');
  assert.equal(isRoomUnlocked(state, 'conservatory'), false);
  assert.equal(getExitTrigger('foyer', 0, -6.5, state), null);

  state.foyer.clockSolved = true;
  assert.equal(isRoomUnlocked(state, 'conservatory'), true);
  assert.equal(getExitTrigger('foyer', 0, -6.4, state), 'conservatory');
  assert.equal(getNearbyInteractable('foyer', 0, -6.1, state)?.id, 'airlock-next');
  assert.equal(getNearbyInteractable('conservatory', 0, 6.0, state)?.id, 'airlock-prev');

  const foyerGeom = buildManorGeometryList('foyer', state, mission, 1.0);
  const studyGeom = buildManorGeometryList('study', state, mission, 1.0);
  assert.ok(foyerGeom.length >= 12);
  assert.notDeepEqual(foyerGeom, studyGeom);

  const studySigns = getWallSigns('study', mission, state);
  assert.ok(studySigns.some((s) => s.text.includes('Hidden Panel')));
  assert.equal(studySigns.some((s) => s.text.includes('Coat-Check')), false);

  const avatar = buildInvestigatorParts(
    { x: 0, y: 0, z: 0, yaw: 0, speed: 2, walkCycle: 1, waving: true, roleId: 'player' },
    1.2,
    MIDNIGHT_WILL_ROLES,
  );
  assert.ok(avatar.length >= 14);
  assert.ok(avatar.some((p) => p.texture === 'face'));
});

test('Engine defaults Midnight Will to 20 minutes and assigns every player the uniform Player entry', () => {
  let session = createInitialSession({
    roomPlugin: midnightWillRoom,
    roomCode: 'VANCE1',
    hostId: 'p1',
    hostName: 'Player1',
    now: 1000,
  });

  assert.equal(session.config.durationMinutes, 20);
  assert.equal(session.config.seed, 'MIDNIGHT');

  for (let i = 2; i <= 6; i++) {
    session = reduceSessionAction(
      session,
      { type: 'JOIN_PLAYER', playerId: `p${i}`, name: `Player${i}` },
      midnightWillRoom,
      1000 + i * 10,
    ).session;
  }

  for (const p of session.players) {
    assert.equal(p.roleId, 'player');
    assert.deepEqual(getAccessibleRoleIds(session, p.id, midnightWillRoom), ['player']);
  }

  session = reduceSessionAction(session, { type: 'START_MISSION', playerId: 'p1' }, midnightWillRoom, 2000).session;
  assert.equal(session.phase, 'playing');
  assert.equal(session.endsAt - session.startedAt, 20 * 60 * 1000);
});
