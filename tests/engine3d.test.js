import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAstronautParts } from '../src/engine3d/avatarRig.js';
import { mat4LookAt, mat4Multiply, mat4Perspective, projectToScreen } from '../src/engine3d/math3d.js';
import {
  buildStationGeometryList,
  getNearbyInteractable,
  getRoomAtPosition,
  getStandingLaunchPad,
  resolvePlayerMovement,
} from '../src/engine3d/stationMap.js';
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

test('stationMap resolves walkable corridors, locks doors until solved, and detects launch pads', () => {
  const state = createInitialSpaceStationState();
  const mission = generateHeliosMission('MAPTEST');

  // Walk from Main Hall west through corridor into Power Room
  let pos = { x: 0, z: 0 };
  for (let step = 0; step < 30; step++) {
    pos = resolvePlayerMovement(pos.x, pos.z, pos.x - 0.55, 0, state);
  }
  assert.ok(pos.x < -12, `Expected astronaut in Power Room, got x=${pos.x}`);
  assert.equal(getRoomAtPosition(pos.x, pos.z).id, 'power');

  // Near Power Box interactable
  const near = getNearbyInteractable(-16.0, -2.5, state);
  assert.equal(near?.id, 'power-box');

  // North door to Main Computer is sealed initially
  const blocked = resolvePlayerMovement(0, -5.0, 0, -7.2, state);
  assert.ok(blocked.z > -6.0, `Expected North door locked, got z=${blocked.z}`);

  // Unlock all 4 side rooms -> North door opens!
  state.power.solved = true;
  state.radio.waveSolved = true;
  state.radio.wordSolved = true;
  state.air.solved = true;
  state.stars.starsSolved = true;
  const openWalk = resolvePlayerMovement(0, -5.5, 0, -9.5, state);
  assert.ok(openWalk.z < -8.0, `Expected entry into Main Computer room, got z=${openWalk.z}`);

  // Far North door to Escape Pod Bay is sealed until Main Computer solved
  const podBlocked = resolvePlayerMovement(0, -16.0, 0, -18.5, state);
  assert.ok(podBlocked.z > -17.0);

  state.computer.solved = true;
  const podOpen = resolvePlayerMovement(0, -16.5, 0, -20.5, state);
  assert.ok(podOpen.z < -19.0);
  assert.equal(getRoomAtPosition(0, -22.2).id, 'launchbay');

  // Launch pads activate only after Launch Word solved
  assert.equal(getStandingLaunchPad(-4.5, -22.2, state), null);
  state.launchBay.codeSolved = true;
  assert.equal(getStandingLaunchPad(-4.5, -22.2, state), 'PAD_1');
  assert.equal(getStandingLaunchPad(4.5, -22.2, state), 'PAD_4');

  const geom = buildStationGeometryList(state, mission, 1.5);
  assert.ok(geom.length > 40);
});
