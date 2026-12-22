import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialSession, getAccessibleRoleIds, reduceSessionAction } from '../src/core/engine.js';
import { getPlayableRooms, getUnavailableRooms } from '../src/core/registry.js';
import { buildInvestigatorParts, getAvatarAccentHex } from '../src/engine3d/avatarRig.js';
import {
  buildManorGeometryList,
  clampCameraToRoom,
  computeMoonlightBeam,
  getExitTrigger,
  getNearbyInteractable,
  getSpawnPositionForPlayer,
  getWallSigns,
  isPointLitByUv,
  isRoomUnlocked,
  MANOR_ROOMS,
  resolvePlayerMovement,
  WAITING_ROOM_WORLD_MAP,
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

test('The Midnight Will full 4-room 12-puzzle interactive 3D playthrough, held items, beams, gating, and hints', () => {
  const mission = generateMidnightWillMission('MIDNIGHT');
  let state = createInitialMidnightWillState(mission);

  const panelHotspotIds = [
    'foyer-guestbook',
    'foyer-coatrack',
    'foyer-seating',
    'foyer-poem',
    'foyer-portraits',
    'foyer-clock',
    'cons-clipboard',
    'cons-scale',
    'cons-blueprint',
    'cons-valves',
    'lib-alibi',
    'lib-burner',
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

  // 3. All panels render cleanly before solving
  for (const hid of panelHotspotIds) {
    const modal = renderMidnightWillPanel(hid, state, mission);
    assert.ok(modal.title && modal.html);
  }

  // --- ROOM 1: THE GRAND FOYER ---
  // Pick up loose UV Flashlight in Foyer
  assert.equal(state.uvFlashlightFound, false);
  state = dispatchRoom(state, { type: 'PICKUP_ITEM', itemId: 'uv-flashlight' }, mission).roomState;
  assert.equal(state.uvFlashlightFound, true);
  assert.equal(state.heldItems.p1, 'uv-flashlight');
  assert.equal(state.uvOnByPlayer.p1, true);
  assert.ok(state.inventory.some((item) => item.id === 'uv-flashlight'));

  // Live 3D UV beam illuminates East Wall Portraits
  const uvChar = [{ id: 'p1', x: 6.5, z: -1.2, yaw: -Math.PI / 2, heldItem: 'uv-flashlight', uvOn: true }];
  assert.equal(isPointLitByUv(8.6, -1.2, uvChar, 5.4), true);
  const uvSigns = getWallSigns('foyer', mission, state, uvChar);
  assert.ok(uvSigns.some((s) => s.title.includes('UV INK') && s.text.includes('T')));

  // Solve 1A: Coat-Check Box (372)
  assert.equal(dispatchRoom(state, { type: 'FOYER_SEATING_SUBMIT', code: '999' }, mission).wrongAttempt, true);
  for (let i = 0; i < 3; i++) state = dispatchRoom(state, { type: 'FOYER_SEATING_STEP', index: 0, delta: 1 }, mission).roomState;
  for (let i = 0; i < 7; i++) state = dispatchRoom(state, { type: 'FOYER_SEATING_STEP', index: 1, delta: 1 }, mission).roomState;
  for (let i = 0; i < 2; i++) state = dispatchRoom(state, { type: 'FOYER_SEATING_STEP', index: 2, delta: 1 }, mission).roomState;
  state = dispatchRoom(state, { type: 'FOYER_SEATING_SUBMIT' }, mission).roomState;
  assert.equal(state.foyer.seatingSolved, true);

  // Gate check: cannot unlock pendulum before 1B Pendulum Key
  assert.equal(dispatchRoom(state, { type: 'FOYER_UNLOCK_PENDULUM' }, mission).sound, 'error');
  assert.equal(dispatchRoom(state, { type: 'FOYER_CLOCK_SUBMIT' }, mission).sound, 'error');

  // Solve 1B: Parlor Cryptex (TIME) -> awards Pendulum Key in hand!
  assert.equal(dispatchRoom(state, { type: 'FOYER_CRYPTEX_SUBMIT', code: 'MIET' }, mission).wrongAttempt, true);
  state = dispatchRoom(state, { type: 'FOYER_CRYPTEX_SUBMIT', code: 'time' }, mission).roomState;
  assert.equal(state.foyer.portraitsSolved, true);
  assert.equal(state.heldItems.p1, 'pendulum-key');

  // Solve 1C: Insert Pendulum Key & set Grandfather Clock to 11:30
  state = dispatchRoom(state, { type: 'FOYER_UNLOCK_PENDULUM' }, mission).roomState;
  assert.equal(state.foyer.pendulumUnlocked, true);
  assert.equal(state.heldItems.p1, null);
  state = dispatchRoom(state, { type: 'FOYER_CLOCK_ADJUST', field: 'hour', delta: -1 }, mission).roomState;
  for (let i = 0; i < 6; i++) state = dispatchRoom(state, { type: 'FOYER_CLOCK_ADJUST', field: 'minute', delta: 5 }, mission).roomState;
  state = dispatchRoom(state, { type: 'FOYER_CLOCK_SUBMIT' }, mission).roomState;
  assert.equal(state.foyer.clockSolved, true);
  assert.equal(canAccessSector(state, 'conservatory'), true);
  assert.equal(canAccessSector(state, 'library'), false);

  // --- ROOM 2: THE GLASS CONSERVATORY ---
  // 2A: Pick up scattered poison jars & weigh on Brass Balance Scale
  state = dispatchRoom(state, { type: 'PICKUP_ITEM', itemId: 'jar-foxglove' }, mission).roomState;
  assert.equal(state.heldItems.p1, 'jar-foxglove');
  state = dispatchRoom(state, { type: 'CONS_WEIGH_JAR', jarId: 'foxglove' }, mission).roomState;
  assert.ok(state.conservatory.jarsWeighed.includes('foxglove'));
  assert.equal(state.heldItems.p1, null);
  assert.equal(dispatchRoom(state, { type: 'CONS_SCALE_SUBMIT', code: '123' }, mission).wrongAttempt, true);
  state = dispatchRoom(state, { type: 'CONS_SCALE_SUBMIT', code: '485' }, mission).roomState;
  assert.equal(state.conservatory.scaleSolved, true);
  assert.ok(state.inventory.some((item) => item.id === 'audit-frag-1'));

  // 2B: Rotate 3 standing brass mirrors in 45° clicks until live 3D moonlight beam hits Moonflower!
  assert.equal(computeMoonlightBeam(state.conservatory.mirrors, mission).hitMoonflower, false);
  // m1: 1 -> 3 (2 clicks), m2: 4 -> 5 (1 click), m3: 7 -> 1 (2 clicks)
  state = dispatchRoom(state, { type: 'CONS_MIRROR_ROTATE', mirrorId: 'm1', delta: 1 }, mission).roomState;
  state = dispatchRoom(state, { type: 'CONS_MIRROR_ROTATE', mirrorId: 'm1', delta: 1 }, mission).roomState;
  state = dispatchRoom(state, { type: 'CONS_MIRROR_ROTATE', mirrorId: 'm2', delta: 1 }, mission).roomState;
  state = dispatchRoom(state, { type: 'CONS_MIRROR_ROTATE', mirrorId: 'm3', delta: 1 }, mission).roomState;
  state = dispatchRoom(state, { type: 'CONS_MIRROR_ROTATE', mirrorId: 'm3', delta: 1 }, mission).roomState;
  assert.equal(state.conservatory.moonflowerBloomed, true);
  assert.equal(state.conservatory.blueprintSolved, true);
  assert.equal(computeMoonlightBeam(state.conservatory.mirrors, mission).hitMoonflower, true);

  // 2C: Spin 4 compass pipe valves (N=3, E=1, S=4, W=2) -> opens Terrarium -> pick up Library Key -> unlock North Door
  state = dispatchRoom(state, { type: 'CONS_VALVE_STEP', dir: 'north', delta: 2 }, mission).roomState;
  state = dispatchRoom(state, { type: 'CONS_VALVE_STEP', dir: 'south', delta: 3 }, mission).roomState;
  state = dispatchRoom(state, { type: 'CONS_VALVE_STEP', dir: 'west', delta: 1 }, mission).roomState;
  assert.equal(state.conservatory.terrariumOpened, true);
  assert.equal(state.conservatory.valvesSolved, false); // Still must carry Library Key to North Door!
  assert.equal(canAccessSector(state, 'library'), false);

  state = dispatchRoom(state, { type: 'CONS_PICKUP_LIBRARY_KEY' }, mission).roomState;
  assert.equal(state.conservatory.libraryKeyPickedUp, true);
  assert.equal(state.heldItems.p1, 'library-key');
  state = dispatchRoom(state, { type: 'CONS_UNLOCK_LIBRARY_DOOR' }, mission).roomState;
  assert.equal(state.conservatory.valvesSolved, true);
  assert.equal(canAccessSector(state, 'library'), true);

  // --- ROOM 3: THE LIBRARY & APOTHECARY ---
  // 3A: Read scattered witness slips & place 4 suspect pawns on 3D Manor Map
  state = dispatchRoom(state, { type: 'LIB_READ_SLIP', slipId: 'slip-1' }, mission).roomState;
  state = dispatchRoom(state, { type: 'LIB_READ_SLIP', slipId: 'slip-4' }, mission).roomState;
  assert.equal(state.library.discoveredSlips.length, 2);

  state = dispatchRoom(state, { type: 'LIB_PLACE_PAWN', suspectId: 'clara', roomId: 'kitchen' }, mission).roomState;
  state = dispatchRoom(state, { type: 'LIB_PLACE_PAWN', suspectId: 'marcus', roomId: 'terrace' }, mission).roomState;
  state = dispatchRoom(state, { type: 'LIB_PLACE_PAWN', suspectId: 'croft', roomId: 'study' }, mission).roomState;
  assert.equal(state.library.alibiSolved, false);
  state = dispatchRoom(state, { type: 'LIB_PLACE_PAWN', suspectId: 'evelyn', roomId: 'conservatory' }, mission).roomState;
  assert.equal(state.library.alibiSolved, true);

  // 3B: Test unlabeled vials on 3D Spirit Burner & slot Vial #4 (Foxglove)
  state = dispatchRoom(state, { type: 'PICKUP_ITEM', itemId: 'vial-1' }, mission).roomState;
  state = dispatchRoom(state, { type: 'LIB_TEST_VIAL', vialId: 'vial-1' }, mission).roomState;
  assert.equal(state.library.activeBurnerVial, 'aconite');
  assert.equal(dispatchRoom(state, { type: 'LIB_SLOT_VIAL', vialId: 'vial-1' }, mission).wrongAttempt, true);

  state = dispatchRoom(state, { type: 'PICKUP_ITEM', itemId: 'vial-4' }, mission).roomState;
  state = dispatchRoom(state, { type: 'LIB_TEST_VIAL', vialId: 'vial-4' }, mission).roomState;
  assert.equal(state.library.activeBurnerVial, 'foxglove');
  state = dispatchRoom(state, { type: 'LIB_SLOT_VIAL', vialId: 'vial-4' }, mission).roomState;
  assert.equal(state.library.toxicologySolved, true);

  // 3C: Cannot pull missing books before shelving Gold & Emerald!
  assert.equal(dispatchRoom(state, { type: 'LIB_BOOK_PULL', bookId: 'crimson' }, mission).sound, 'error');
  state = dispatchRoom(state, { type: 'PICKUP_ITEM', itemId: 'book-gold' }, mission).roomState;
  state = dispatchRoom(state, { type: 'LIB_SHELVE_BOOK', bookId: 'book-gold' }, mission).roomState;
  state = dispatchRoom(state, { type: 'PICKUP_ITEM', itemId: 'book-emerald' }, mission).roomState;
  state = dispatchRoom(state, { type: 'LIB_SHELVE_BOOK', bookId: 'book-emerald' }, mission).roomState;
  assert.equal(state.library.shelvedBooks.length, 4);

  // Wrong book order snaps all 4 back
  for (const b of ['navy', 'gold', 'crimson']) {
    state = dispatchRoom(state, { type: 'LIB_BOOK_PULL', bookId: b }, mission).roomState;
  }
  const wrongBookRes = dispatchRoom(state, { type: 'LIB_BOOK_PULL', bookId: 'emerald' }, mission);
  assert.equal(wrongBookRes.wrongAttempt, true);
  state = wrongBookRes.roomState;
  assert.equal(state.library.pulledBooks.length, 0);

  // Correct order: Crimson -> Gold -> Navy -> Emerald
  for (const b of ['crimson', 'gold', 'navy', 'emerald']) {
    state = dispatchRoom(state, { type: 'LIB_BOOK_PULL', bookId: b }, mission).roomState;
  }
  assert.equal(state.library.bookcaseSolved, true);
  assert.equal(canAccessSector(state, 'study'), true);

  // --- ROOM 4: LORD VANCE'S STUDY ---
  // Safe is gated before Mantel Clock + Sconce lever
  assert.equal(dispatchRoom(state, { type: 'STUDY_SAFE_SUBMIT', code: '2314' }, mission).sound, 'error');
  assert.equal(dispatchRoom(state, { type: 'STUDY_PULL_SCONCE' }, mission).sound, 'error');

  // 4A: Fireplace Tongs -> Rescue Fragment #2 -> Assemble on Desk -> UV Beam Callback -> Mantel Box 8841
  assert.equal(dispatchRoom(state, { type: 'STUDY_RESCUE_FRAG2' }, mission).sound, 'error'); // Needs tongs!
  state = dispatchRoom(state, { type: 'PICKUP_ITEM', itemId: 'fireplace-tongs' }, mission).roomState;
  state = dispatchRoom(state, { type: 'STUDY_RESCUE_FRAG2' }, mission).roomState;
  assert.equal(state.study.frag2Rescued, true);
  assert.equal(state.heldItems.p1, 'audit-frag-2');

  state = dispatchRoom(state, { type: 'STUDY_ASSEMBLE_LEDGER' }, mission).roomState;
  assert.equal(state.study.ledgerAssembled, true);
  // Pick up the auto-dropped UV Flashlight before shining it on the assembled ledger
  state = dispatchRoom(state, { type: 'PICKUP_ITEM', itemId: 'uv-flashlight' }, mission).roomState;
  state = dispatchRoom(state, { type: 'TOGGLE_UV' }, mission).roomState;
  assert.equal(state.uvOnByPlayer.p1, false);
  state = dispatchRoom(state, { type: 'TOGGLE_UV' }, mission).roomState;
  assert.equal(state.uvOnByPlayer.p1, true);
  assert.equal(state.study.uvActive, true);

  assert.equal(dispatchRoom(state, { type: 'STUDY_LEDGER_SUBMIT', code: '1111' }, mission).wrongAttempt, true);
  state = dispatchRoom(state, { type: 'STUDY_LEDGER_SUBMIT', code: '8841' }, mission).roomState;
  assert.equal(state.study.ledgerSolved, true);

  // 4B: Fast Mantel Clock (11:20) -> Pull Hidden 3D Wall Sconce Lever -> Reveals Safe
  state = dispatchRoom(state, { type: 'STUDY_CLOCK_ADJUST', field: 'hour', delta: -1 }, mission).roomState;
  for (let i = 0; i < 4; i++) state = dispatchRoom(state, { type: 'STUDY_CLOCK_ADJUST', field: 'minute', delta: 5 }, mission).roomState;
  state = dispatchRoom(state, { type: 'STUDY_CLOCK_SUBMIT' }, mission).roomState;
  assert.equal(state.study.mantelClockSet, true);
  assert.equal(state.study.clockSolved, false); // Must pull sconce lever!

  state = dispatchRoom(state, { type: 'STUDY_PULL_SCONCE' }, mission).roomState;
  assert.equal(state.study.sconcePulled, true);
  assert.equal(state.study.clockSolved, true);

  // 4C: Verdict Tumblers (2314) -> Spin Safe Wheel (opens 3D door) -> Grab Signed Will in 3D -> Victory!
  state = dispatchRoom(state, { type: 'STUDY_SAFE_SET', colIndex: 0, digit: 2 }, mission).roomState;
  state = dispatchRoom(state, { type: 'STUDY_SAFE_SET', colIndex: 1, digit: 3 }, mission).roomState;
  state = dispatchRoom(state, { type: 'STUDY_SAFE_SET', colIndex: 2, digit: 1 }, mission).roomState;
  state = dispatchRoom(state, { type: 'STUDY_SAFE_SET', colIndex: 3, digit: 4 }, mission).roomState;
  const openRes = dispatchRoom(state, { type: 'STUDY_SAFE_SUBMIT' }, mission);
  assert.equal(openRes.roomState.study.safeDoorOpen, true);
  assert.equal(Boolean(openRes.victory), false);
  state = openRes.roomState;

  const winRes = dispatchRoom(state, { type: 'STUDY_GRAB_WILL' }, mission);
  assert.equal(winRes.victory, true);
  state = winRes.roomState;
  assert.equal(state.study.safeSolved, true);
  assert.equal(state.heldItems.p1, 'signed-will');

  // Render all panels in solved state + debrief verdict extra
  for (const hid of panelHotspotIds) {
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

test('UV Flashlight toggle blocks before loose UV Flashlight is picked up in Room 1', () => {
  const mission = generateMidnightWillMission('MIDNIGHT');
  const state = createInitialMidnightWillState(mission);
  const res = dispatchRoom(state, { type: 'TOGGLE_UV' }, mission);
  assert.equal(res.sound, 'error');
  assert.equal(Boolean(res.roomState.uvOnByPlayer?.p1), false);
});

test('manorMap isolates rooms, spawns 12 players cleanly, clamps camera, gates doors, and builds investigator avatars with held items', () => {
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

  assert.equal(getNearbyInteractable('foyer', -6.0, -1.8, state, 'p1')?.id, 'foyer-seating');
  assert.equal(getNearbyInteractable('foyer', 4.6, 4.2, state, 'p1')?.id, 'foyer-uv-pickup');
  assert.equal(isRoomUnlocked(state, 'conservatory'), false);
  assert.equal(getExitTrigger('foyer', 0, -6.5, state), null);

  state.foyer.clockSolved = true;
  assert.equal(isRoomUnlocked(state, 'conservatory'), true);
  assert.equal(getExitTrigger('foyer', 0, -6.4, state), 'conservatory');
  assert.equal(getNearbyInteractable('foyer', 0, -6.1, state, 'p1')?.id, 'airlock-next');
  assert.equal(getNearbyInteractable('conservatory', 0, 6.0, state, 'p1')?.id, 'airlock-prev');

  const foyerGeom = buildManorGeometryList('foyer', state, mission, 1.0);
  const consGeom = buildManorGeometryList('conservatory', state, mission, 1.0);
  const studyGeom = buildManorGeometryList('study', state, mission, 1.0);
  assert.ok(foyerGeom.length >= 20);
  assert.ok(consGeom.length >= 20);
  assert.notDeepEqual(foyerGeom, studyGeom);

  const studySigns = getWallSigns('study', mission, state);
  assert.ok(studySigns.some((s) => s.text.includes('Hidden Panel')));
  assert.equal(studySigns.some((s) => s.text.includes('Coat-Check')), false);

  const avatarWithUv = buildInvestigatorParts(
    { x: 0, y: 0, z: 0, yaw: 0, speed: 2, walkCycle: 1, waving: false, roleId: 'player', heldItem: 'uv-flashlight', uvOn: true },
    1.2,
    MIDNIGHT_WILL_ROLES,
  );
  assert.ok(avatarWithUv.length >= 20);
  assert.ok(avatarWithUv.some((p) => p.texture === 'face'));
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

test('The Midnight Will has zero Team 1 / Team 2 / split-team references across cues, signs, hints, modals, and dossier', () => {
  const forbidden = /team 1|team 2|two teams|two groups/i;
  const mission = generateMidnightWillMission('MIDNIGHT');
  const unsolved = createInitialMidnightWillState(mission);
  const solved = structuredClone(unsolved);
  solved.foyer.seatingSolved = true;
  solved.foyer.portraitsSolved = true;
  solved.foyer.pendulumUnlocked = true;
  solved.foyer.clockSolved = true;
  solved.conservatory.scaleSolved = true;
  solved.conservatory.blueprintSolved = true;
  solved.conservatory.valvesSolved = true;
  solved.library.alibiSolved = true;
  solved.library.toxicologySolved = true;
  solved.library.bookcaseSolved = true;
  solved.study.ledgerSolved = true;
  solved.study.clockSolved = true;
  solved.study.safeSolved = true;

  assert.equal(forbidden.test(midnightWillRoom.metadata.description), false);
  assert.equal(forbidden.test(midnightWillRoom.getIntroMessage()), false);
  assert.equal(forbidden.test(renderMidnightWillDossier('player', mission)), false);

  for (const rm of MANOR_ROOMS) {
    assert.equal(forbidden.test(rm.cue), false, `Room cue ${rm.id} mentions teams`);
    for (const s of getWallSigns(rm.id, mission, unsolved)) {
      assert.equal(forbidden.test(`${s.title} ${s.text}`), false, `Unsolved sign in ${rm.id}: ${s.title}`);
    }
    for (const s of getWallSigns(rm.id, mission, solved)) {
      assert.equal(forbidden.test(`${s.title} ${s.text}`), false, `Solved sign in ${rm.id}: ${s.title}`);
    }
  }

  for (const h of getMidnightWillHints(mission, unsolved)) {
    const joined = [h.title, ...h.tiers].join(' ');
    assert.equal(forbidden.test(joined), false, `Hint ${h.id} mentions teams`);
  }
});

test('WAITING_ROOM_WORLD_MAP supports 12 spawns, collision, camera clamp, entrance prompt, and distinct player accents', () => {
  assert.equal(midnightWillRoom.use3DWaitingRoom, true);
  assert.equal(midnightWillRoom.skipLobbyInSolo, true);
  assert.equal(midnightWillRoom.waitingWorldMap, WAITING_ROOM_WORLD_MAP);
  assert.equal(WAITING_ROOM_WORLD_MAP.rooms.length, 1);
  assert.equal(WAITING_ROOM_WORLD_MAP.rooms[0].id, 'waiting');

  const seen = new Set();
  for (let i = 0; i < 12; i++) {
    const pos = WAITING_ROOM_WORLD_MAP.getSpawnPositionForPlayer('waiting', i, 12, 'south');
    const key = `${pos.x},${pos.z}`;
    assert.equal(seen.has(key), false, `Overlapping waiting room spawn at ${key}`);
    seen.add(key);
    const resolved = WAITING_ROOM_WORLD_MAP.resolvePlayerMovement('waiting', pos.x, pos.z, pos.x, pos.z);
    assert.equal(resolved.x, pos.x);
    assert.equal(resolved.z, pos.z);
  }

  const hitWall = WAITING_ROOM_WORLD_MAP.resolvePlayerMovement('waiting', 0, 0, -12, 0);
  assert.equal(hitWall.x, 0);
  const hitHearth = WAITING_ROOM_WORLD_MAP.resolvePlayerMovement('waiting', -6.2, -1.2, -8.0, -1.2);
  assert.equal(hitHearth.x, -6.2);
  const hitTable = WAITING_ROOM_WORLD_MAP.resolvePlayerMovement('waiting', 5.5, -0.8, 7.6, -0.8);
  assert.equal(hitTable.x, 5.5);

  const cam = WAITING_ROOM_WORLD_MAP.clampCameraToRoom('waiting', [0, 1.35, 2.4], [0, 4.5, 11.0]);
  assert.ok(cam[0] >= -8.6 && cam[0] <= 8.6);
  assert.ok(cam[1] <= 3.86);
  assert.ok(cam[2] >= -6.6 && cam[2] <= 6.6);

  assert.equal(WAITING_ROOM_WORLD_MAP.getNearbyInteractable('waiting', 0, -5.4)?.id, 'waiting-start');
  assert.equal(WAITING_ROOM_WORLD_MAP.getExitTrigger('waiting', 0, -6.5), null);
  assert.ok(WAITING_ROOM_WORLD_MAP.getWallSigns('waiting').length >= 2);
  assert.ok(WAITING_ROOM_WORLD_MAP.buildGeometryList('waiting', null, null, 1.0).length >= 15);

  const colors = new Set();
  for (let i = 0; i < 8; i++) {
    const hex = getAvatarAccentHex({ id: `player-${i}`, roleId: 'player' }, MIDNIGHT_WILL_ROLES);
    assert.match(hex, /^#[0-9a-f]{6}$/i);
    colors.add(hex);
  }
  assert.ok(colors.size >= 3, 'Expected distinct coat colors across different player IDs');
});

test('Every Manor room and Waiting Room has a full solid roof and clamps camera below ceiling', () => {
  const mission = generateMidnightWillMission('MIDNIGHT');
  const state = createInitialMidnightWillState(mission);

  for (const rm of MANOR_ROOMS) {
    const geom = buildManorGeometryList(rm.id, state, mission, 1.0, []);
    const hasRoof = geom.some(
      (g) => g.shape === 'box' && g.pos[1] >= 4.2 && g.scale[0] >= 18 && g.scale[2] >= 14,
    );
    assert.equal(hasRoof, true, `Room ${rm.id} is missing a full roof slab`);

    const cam = clampCameraToRoom(rm.id, [0, 1.35, 0], [0, 6.0, 2.0]);
    assert.ok(cam[1] <= 3.86, `Camera Y (${cam[1]}) exceeded ceiling in ${rm.id}`);
  }

  const waitingGeom = WAITING_ROOM_WORLD_MAP.buildGeometryList('waiting', state, mission, 1.0);
  const waitingHasRoof = waitingGeom.some(
    (g) => g.shape === 'box' && g.pos[1] >= 4.2 && g.scale[0] >= 18 && g.scale[2] >= 14,
  );
  assert.equal(waitingHasRoof, true, 'Waiting Room is missing a full roof slab');
});

test('Dropped items appear physically on the floor with labels and can be picked up by another player', () => {
  const mission = generateMidnightWillMission('MIDNIGHT');
  let state = createInitialMidnightWillState(mission);

  // Player 1 picks up UV Flashlight in Foyer
  state = dispatchRoom(state, { type: 'PICKUP_ITEM', itemId: 'uv-flashlight' }, mission).roomState;
  assert.equal(state.heldItems.p1, 'uv-flashlight');

  const geomBeforeDrop = buildManorGeometryList('foyer', state, mission, 1.0, []);

  // Player 1 drops UV Flashlight at (1.5, 2.0) in Foyer
  state = dispatchRoom(state, { type: 'DROP_ITEM', roomId: 'foyer', x: 1.5, z: 2.0 }, mission).roomState;
  assert.equal(state.heldItems.p1, null);
  assert.equal(state.droppedItems.length, 1);
  assert.equal(state.droppedItems[0].itemId, 'uv-flashlight');
  assert.equal(state.droppedItems[0].roomId, 'foyer');
  assert.equal(state.droppedItems[0].x, 1.5);
  assert.equal(state.droppedItems[0].z, 2.0);

  // 3D floor geometry & floating label appear at drop spot
  const geomAfterDrop = buildManorGeometryList('foyer', state, mission, 1.0, []);
  assert.ok(geomAfterDrop.length > geomBeforeDrop.length, 'Expected 3D floor mesh for dropped UV Flashlight');
  const signs = getWallSigns('foyer', mission, state, []);
  assert.ok(signs.some((s) => s.title === 'DROPPED ITEM' && s.text.includes('UV Flashlight')));

  // Player 2 approaches drop spot, sees [E] Pick Up prompt, and picks it up
  const near = getNearbyInteractable('foyer', 1.5, 2.2, state, 'p2');
  assert.equal(near?.id, 'dropped-uv-flashlight');
  const directAction = midnightWillRoom.handleDirectInteract(near.id, state, mission, 'p2');
  assert.deepEqual(directAction, { type: 'PICKUP_ITEM', itemId: 'uv-flashlight' });

  state = reduceMidnightWillAction(state, directAction, mission, { playerId: 'p2', playerName: 'Player2' }).roomState;
  assert.equal(state.heldItems.p2, 'uv-flashlight');
  assert.equal(state.uvOnByPlayer.p2, true);
  assert.equal(state.droppedItems.length, 0);
});

test('Room 2 compass valves disable after opening terrarium so players can pick up the Brass Library Key from any side', () => {
  const mission = generateMidnightWillMission('MIDNIGHT');
  let state = createInitialMidnightWillState(mission);

  // Before solving, standing near South valve targets the South valve
  assert.equal(getNearbyInteractable('conservatory', 0, -2.6, state, 'p1')?.id, 'cons-valve-south');

  // Solve the 4 compass valves (N=3, E=1, S=4, W=2)
  state = dispatchRoom(state, { type: 'CONS_VALVE_STEP', dir: 'north', delta: 2 }, mission).roomState;
  state = dispatchRoom(state, { type: 'CONS_VALVE_STEP', dir: 'south', delta: 3 }, mission).roomState;
  state = dispatchRoom(state, { type: 'CONS_VALVE_STEP', dir: 'west', delta: 1 }, mission).roomState;
  assert.equal(state.conservatory.terrariumOpened, true);

  // Standing on any side of the terrarium pedestal now offers the Brass Library Key instead of the compass valves
  assert.equal(getNearbyInteractable('conservatory', 0, -2.6, state, 'p1')?.id, 'cons-library-key');
  assert.equal(getNearbyInteractable('conservatory', 0, -5.0, state, 'p1')?.id, 'cons-library-key');
  assert.equal(getNearbyInteractable('conservatory', 1.5, -3.8, state, 'p1')?.id, 'cons-library-key');
  assert.equal(getNearbyInteractable('conservatory', -1.5, -3.8, state, 'p1')?.id, 'cons-library-key');
});

test('Only 1 UV Flashlight exists: non-holders cannot spawn one with [U], picking up another item auto-drops it, and disconnecting drops it', () => {
  const mission = generateMidnightWillMission('MIDNIGHT');
  let state = createInitialMidnightWillState(mission);

  // Player 1 picks up the single UV Flashlight
  state = reduceMidnightWillAction(state, { type: 'PICKUP_ITEM', itemId: 'uv-flashlight' }, mission, {
    playerId: 'p1',
    playerName: 'Player1',
  }).roomState;
  assert.equal(state.heldItems.p1, 'uv-flashlight');

  // Player 2 pressing [U] while Player 1 holds it must NOT receive a second UV Flashlight
  const p2Toggle = reduceMidnightWillAction(state, { type: 'TOGGLE_UV' }, mission, {
    playerId: 'p2',
    playerName: 'Player2',
  });
  assert.equal(p2Toggle.sound, 'error');
  assert.equal(p2Toggle.roomState.heldItems.p2, undefined);
  assert.equal(p2Toggle.roomState.heldItems.p1, 'uv-flashlight');

  // Player 1 picking up another item auto-drops the UV Flashlight at their feet
  const swapRes = reduceMidnightWillAction(
    state,
    { type: 'PICKUP_ITEM', itemId: 'jar-foxglove', dropLoc: { roomId: 'conservatory', x: -5.5, z: -4.2 } },
    mission,
    { playerId: 'p1', playerName: 'Player1' },
  );
  state = swapRes.roomState;
  assert.equal(state.heldItems.p1, 'jar-foxglove');
  assert.equal(state.uvOnByPlayer.p1, false);
  assert.ok(
    state.droppedItems.some((d) => d.itemId === 'uv-flashlight' && d.roomId === 'conservatory' && d.x === -5.5 && d.z === -4.2),
    'Expected UV Flashlight to be auto-dropped at player dropLoc',
  );

  // Neither Player 1 nor Player 2 can conjure the UV Flashlight with [U] while it is on the floor
  assert.equal(
    reduceMidnightWillAction(state, { type: 'TOGGLE_UV' }, mission, { playerId: 'p1', playerName: 'Player1' }).sound,
    'error',
  );
  assert.equal(
    reduceMidnightWillAction(state, { type: 'TOGGLE_UV' }, mission, { playerId: 'p2', playerName: 'Player2' }).sound,
    'error',
  );

  // Player 2 picks up the dropped UV Flashlight and can toggle it
  state = reduceMidnightWillAction(state, { type: 'PICKUP_ITEM', itemId: 'uv-flashlight' }, mission, {
    playerId: 'p2',
    playerName: 'Player2',
  }).roomState;
  assert.equal(state.heldItems.p2, 'uv-flashlight');
  assert.equal(state.droppedItems.some((d) => d.itemId === 'uv-flashlight'), false);

  // If Player 2 disconnects while holding the UV Flashlight, it drops on the floor for remaining players
  let session = createInitialSession({
    roomPlugin: midnightWillRoom,
    roomCode: 'UVTEST',
    hostId: 'p1',
    hostName: 'Player1',
    now: 1000,
  });
  session = reduceSessionAction(session, { type: 'JOIN_PLAYER', playerId: 'p2', name: 'Player2' }, midnightWillRoom, 1100).session;
  session = reduceSessionAction(session, { type: 'START_MISSION', playerId: 'p1' }, midnightWillRoom, 1200).session;
  session = reduceSessionAction(
    session,
    { type: 'ROOM_ACTION', playerId: 'p2', payload: { type: 'PICKUP_ITEM', itemId: 'uv-flashlight' } },
    midnightWillRoom,
    1300,
  ).session;
  assert.equal(session.roomState.heldItems.p2, 'uv-flashlight');
  session = reduceSessionAction(session, { type: 'DISCONNECT_PLAYER', playerId: 'p2' }, midnightWillRoom, 1400).session;
  assert.equal(session.players.find((p) => p.id === 'p2')?.connected, false);
  assert.equal(session.roomState.heldItems.p2, null);
  assert.ok(session.roomState.droppedItems.some((d) => d.itemId === 'uv-flashlight'));
});
