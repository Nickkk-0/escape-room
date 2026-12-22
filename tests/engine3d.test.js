import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAstronautParts } from '../src/engine3d/avatarRig.js';
import { mat4LookAt, mat4Multiply, mat4Perspective, projectToScreen } from '../src/engine3d/math3d.js';
import {
  buildStationGeometryList,
  clampCameraToRoom,
  getExitAirlockTrigger,
  getNearbyInteractable,
  getSpawnPositionForPlayer,
  getStandingLaunchPad,
  getWallSigns,
  isRoomUnlocked,
  resolvePlayerMovement,
  STATION_ROOMS,
} from '../src/engine3d/stationMap.js';
import { CAMERA_MODES, computeCameraPose, pickInteractableAtScreenPoint } from '../src/engine3d/worldController.js';
import { generateHeliosMission } from '../src/rooms/space-station/generator.js';
import { createInitialSpaceStationState } from '../src/rooms/space-station/state.js';

test('3D math3d projection maps world coordinates inside screen bounds', () => {
  const proj = mat4Perspective((56 * Math.PI) / 180, 1280 / 720, 0.2, 160);
  const view = mat4LookAt([0, 4, 8], [0, 1.4, 0]);
  const vp = mat4Multiply(proj, view);
  const pt = projectToScreen([0, 1.4, 0], vp, 1280, 720);
  assert.ok(pt !== null);
  assert.ok(Math.abs(pt.x - 640) < 2);
  assert.ok(Math.abs(pt.y - 360) < 2);
});

test('3D avatarRig builds complete blocky Roblox astronaut with waving animation', () => {
  const partsIdle = buildAstronautParts({ x: 0, y: 0, z: 0, yaw: 0, speed: 0, waving: false, roleId: 'mechanic' }, 1.0);
  const partsWave = buildAstronautParts({ x: 0, y: 0, z: 0, yaw: 0, speed: 3, walkCycle: 1.2, waving: true, roleId: 'radio' }, 1.0);
  assert.ok(partsIdle.length >= 12);
  assert.ok(partsWave.some((p) => p.texture === 'visor'));
});

test('stationMap isolates rooms, spawns 12+ players without overlap, clamps camera inside walls, and gates airlocks cleanly', () => {
  const mission = generateHeliosMission('MAPTEST');
  const state = createInitialSpaceStationState(mission);

  // 1. Spawn slots for 12 players are distinct and inside walkable bounds
  const seenCoords = new Set();
  for (let i = 0; i < 12; i++) {
    const pos = getSpawnPositionForPlayer('power', i, 12, 'south');
    const key = `${pos.x},${pos.z}`;
    assert.equal(seenCoords.has(key), false, `Overlapping spawn at ${key}`);
    seenCoords.add(key);
    const resolved = resolvePlayerMovement('power', pos.x, pos.z, pos.x, pos.z, state);
    assert.equal(resolved.x, pos.x);
    assert.equal(resolved.z, pos.z);
  }

  // 2. Camera clamping keeps third-person camera strictly inside room walls
  const clampedCam = clampCameraToRoom('power', [0, 1.35, 2.4], [0, 4.5, 11.0]);
  assert.ok(clampedCam[0] >= -8.6 && clampedCam[0] <= 8.6);
  assert.ok(clampedCam[2] >= -6.6 && clampedCam[2] <= 6.6);

  // 3. Room bounds clamp player inside isolated room (-9..9, -7..7)
  const clamped = resolvePlayerMovement('power', 0, 0, 0, -10.5, state);
  assert.ok(clamped.z > -7.0);

  // 4. Nearby interactable detects Room 1 Torn Log Poster only inside Power Room
  const nearPower = getNearbyInteractable('power', -6.0, -1.6, state);
  assert.equal(nearPower?.id, 'power-poster');
  const nearRadioInPower = getNearbyInteractable('radio', -6.0, -1.6, state);
  assert.equal(nearRadioInPower?.id, 'radio-tuner');

  // 5. Exit Airlock stays locked until Room 1 is solved
  assert.equal(isRoomUnlocked(state, 'radio'), false);
  assert.equal(getExitAirlockTrigger('power', 0, -6.5, state), null);

  state.power.breakersSolved = true;
  assert.equal(isRoomUnlocked(state, 'radio'), true);
  assert.equal(getExitAirlockTrigger('power', 0, -6.4, state), 'radio');
  assert.equal(getNearbyInteractable('power', 0, -6.1, state)?.id, 'airlock-next');

  // 6. Return Airlock exists in Room 2+ (radio)
  assert.equal(getNearbyInteractable('radio', 0, 6.0, state)?.id, 'airlock-prev');
  assert.equal(getNearbyInteractable('power', 0, 6.0, state), null);

  // 7. Isolated geometry & wall signs belong strictly to the active room
  const powerGeom = buildStationGeometryList('power', state, mission, 1.0);
  const radioGeom = buildStationGeometryList('radio', state, mission, 1.0);
  assert.ok(powerGeom.length >= 12);
  assert.notDeepEqual(powerGeom, radioGeom);

  const radioSigns = getWallSigns('radio', mission, state);
  assert.ok(radioSigns.some((s) => s.title === 'POST ALPHA BEARING'));
  assert.equal(radioSigns.some((s) => s.title === 'TORN LOG SIGN'), false);

  // 8. Launch Pads only detect standing inside Escape Pod Bay after Checklist solved
  state.power.breakersSolved = true;
  state.radio.mapSolved = true;
  state.air.bloomSolved = true;
  state.stars.mirrorSolved = true;
  state.computer.passwordSolved = true;
  assert.equal(STATION_ROOMS.length, 6);
  assert.equal(getStandingLaunchPad('launchbay', -4.8, 0.5, state), null);
  state.launchBay.checklistSolved = true;
  assert.equal(getStandingLaunchPad('launchbay', -4.8, 0.5, state), 'PAD_1');
  assert.equal(getStandingLaunchPad('launchbay', 4.8, 0.5, state), 'PAD_4');
  assert.equal(getStandingLaunchPad('power', -4.8, 0.5, state), null);

  // 9. Every Space Station room includes a full roof slab and clamps camera below ceiling
  for (const rm of STATION_ROOMS) {
    const geom = buildStationGeometryList(rm.id, state, mission, 1.0);
    const hasRoof = geom.some(
      (g) => g.shape === 'box' && g.pos[1] >= 4.0 && g.scale[0] >= 18 && g.scale[2] >= 14,
    );
    assert.equal(hasRoof, true, `Station room ${rm.id} is missing a full roof slab`);

    const cam = clampCameraToRoom(rm.id, [0, 1.35, 0], [0, 7.0, 2.0]);
    const expectedMaxY = rm.id === 'launchbay' ? 4.86 : 3.66;
    assert.ok(cam[1] <= expectedMaxY, `Station camera Y (${cam[1]}) exceeded ceiling in ${rm.id}`);
  }
});

test('computeCameraPose supports first, second, and third person POVs', () => {
  assert.deepEqual(CAMERA_MODES, ['first', 'second', 'third']);
  const local = { x: 0, y: 0, z: 2 };
  const cam = { yaw: 0, pitch: 0.25, distance: 5.0 };

  const first = computeCameraPose('first', local, { yaw: 0, pitch: 0, distance: 5.0 }, clampCameraToRoom, 'power');
  assert.equal(first.hideLocalAvatar, true);
  assert.equal(first.eye[0], 0);
  assert.ok(Math.abs(first.eye[1] - 1.88) < 0.01);
  assert.equal(first.eye[2], 2);
  assert.ok(first.target[2] < first.eye[2], 'First-person target should be in front (-Z) when yaw=0');

  const second = computeCameraPose('second', local, cam, clampCameraToRoom, 'power');
  assert.equal(second.hideLocalAvatar, false);
  assert.ok(second.eye[2] < local.z, 'Second-person camera should sit in front of player looking back');

  const third = computeCameraPose('third', local, cam, clampCameraToRoom, 'power');
  assert.equal(third.hideLocalAvatar, false);
  assert.ok(third.eye[2] > local.z, 'Third-person camera should sit behind player looking forward');
});

test('pickInteractableAtScreenPoint selects the aimed in-range 3D interactable and ignores out-of-range items', () => {
  const local = { x: 0, y: 0, z: 2 };
  const proj = mat4Perspective((56 * Math.PI) / 180, 1280 / 720, 0.12, 160);
  const view = mat4LookAt([0, 1.88, 2], [0, 1.88, -2]);
  const viewProj = mat4Multiply(proj, view);

  const interactables = [
    { id: 'near-item', x: 0, y: 1.4, z: 0, radius: 2.0 },
    { id: 'far-item', x: 0, y: 1.4, z: -8, radius: 2.0 },
  ];

  const ptNear = projectToScreen([0, 1.4, 0], viewProj, 1280, 720);
  assert.ok(ptNear);
  const picked = pickInteractableAtScreenPoint({
    interactables,
    local,
    viewProj,
    viewW: 1280,
    viewH: 720,
    screenX: ptNear.x,
    screenY: ptNear.y,
  });
  assert.equal(picked?.id, 'near-item');

  const missed = pickInteractableAtScreenPoint({
    interactables: [interactables[1]],
    local,
    viewProj,
    viewW: 1280,
    viewH: 720,
    screenX: ptNear.x,
    screenY: ptNear.y,
  });
  assert.equal(missed, null);
});
