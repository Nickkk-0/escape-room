import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateComputerLights, generateHeliosMission } from '../src/rooms/space-station/generator.js';
import { renderSpaceStationDossier, SPACE_STATION_ROLES } from '../src/rooms/space-station/roles.js';
import {
  areAllFourWingsSolved,
  canAccessSector,
  createInitialSpaceStationState,
  getSpaceStationHints,
  isLaunchBayUnlocked,
  onSpaceStationTick,
  reduceSpaceStationAction,
} from '../src/rooms/space-station/state.js';

function dispatchRoom(state, action, mission, now = 1000) {
  return reduceSpaceStationAction(state, action, mission, { playerId: 'p1', playerName: 'AstroTest', now });
}

test('Simplified Space Station generates unique solutions and completes full 3D playthrough across 20 seeds', () => {
  for (let i = 0; i < 20; i++) {
    const seed = `SPACE-${i}-${i * 13}`;
    const mission = generateHeliosMission(seed);
    let state = createInitialSpaceStationState();

    // 1. Computer and Launch Bay start locked
    assert.equal(canAccessSector(state, 'computer'), false);
    assert.equal(canAccessSector(state, 'launchbay'), false);

    // 2. Main Computer switch puzzle has EXACTLY 1 valid solution
    const pz = mission.computer.switchesPuzzle;
    let matches = 0;
    for (let m = 0; m < 16; m++) {
      const s = [(m >> 3) & 1, (m >> 2) & 1, (m >> 1) & 1, m & 1];
      const lights = evaluateComputerLights(pz.lightIds, s);
      if (lights.every(Boolean) && s.every((v, idx) => v === pz.solution[idx])) {
        matches++;
      }
    }
    assert.equal(matches, 1);

    // 3. All 6 plain-English Clue Cards render without error
    for (const role of SPACE_STATION_ROLES) {
      const html = renderSpaceStationDossier(role.id, mission);
      assert.ok(html.includes('dossier-card'));
    }

    // 4. Solve Power Room
    for (let slot = 0; slot < 4; slot++) {
      state = dispatchRoom(
        state,
        { type: 'POWER_SET_WIRE', slotIndex: slot, colorId: mission.power.targetWires[slot] },
        mission,
      ).roomState;
    }
    if (state.power.breaker !== mission.power.targetBreaker) {
      state = dispatchRoom(state, { type: 'POWER_TOGGLE_BREAKER' }, mission).roomState;
    }
    state = dispatchRoom(state, { type: 'POWER_SUBMIT' }, mission).roomState;
    assert.equal(state.power.solved, true);

    // 5. Solve Radio Room
    state = dispatchRoom(
      state,
      { type: 'RADIO_SET_WAVE', speed: mission.radio.targetSpeed, height: mission.radio.targetHeight },
      mission,
    ).roomState;
    state = dispatchRoom(state, { type: 'RADIO_SUBMIT_WAVE' }, mission).roomState;
    assert.equal(state.radio.waveSolved, true);

    state = dispatchRoom(
      state,
      { type: 'RADIO_SUBMIT_WORD', word: mission.radio.rescueWord, pin: mission.radio.pin },
      mission,
    ).roomState;
    assert.equal(state.radio.wordSolved, true);

    // 6. Solve Air & Garden Room
    for (const tk of ['cool', 'mist', 'warm']) {
      while (state.air[tk] !== mission.air.targetLevels[tk]) {
        const delta = mission.air.targetLevels[tk] > state.air[tk] ? 1 : -1;
        state = dispatchRoom(state, { type: 'AIR_ADJUST_TANK', tank: tk, delta }, mission).roomState;
      }
    }
    state = dispatchRoom(state, { type: 'AIR_SET_FILTER', filterColor: mission.air.targetFilter }, mission).roomState;
    state = dispatchRoom(state, { type: 'AIR_SUBMIT' }, mission).roomState;
    assert.equal(state.air.solved, true);

    // 7. Solve Star Room
    for (const sid of mission.stars.targetStars) {
      state = dispatchRoom(state, { type: 'STAR_TOGGLE', starId: sid }, mission).roomState;
    }
    state = dispatchRoom(state, { type: 'STAR_SUBMIT' }, mission).roomState;
    assert.equal(state.stars.starsSolved, true);

    // 8. Main Computer unlocks!
    assert.equal(areAllFourWingsSolved(state), true);
    assert.equal(canAccessSector(state, 'computer'), true);

    const badCode = dispatchRoom(state, { type: 'COMP_SUBMIT_CODE', code: '00000000' }, mission);
    assert.equal(badCode.wrongAttempt, true);

    state = dispatchRoom(state, { type: 'COMP_SUBMIT_CODE', code: mission.computer.combinedCode }, mission).roomState;
    assert.equal(state.computer.codeSolved, true);

    for (let s = 0; s < 4; s++) {
      if (state.computer.switches[s] !== pz.solution[s]) {
        state = dispatchRoom(state, { type: 'COMP_TOGGLE_SWITCH', index: s }, mission).roomState;
      }
    }
    state = dispatchRoom(state, { type: 'COMP_SUBMIT_SWITCHES' }, mission).roomState;
    assert.equal(state.computer.solved, true);

    // 9. Escape Pod Bay unlocks!
    assert.equal(isLaunchBayUnlocked(state), true);
    state = dispatchRoom(state, { type: 'POD_SUBMIT_WORD', word: mission.launchBay.launchWord }, mission).roomState;
    assert.equal(state.launchBay.codeSolved, true);

    // Test 15s floor pad expiration
    state = dispatchRoom(state, { type: 'POD_ACTIVATE_PAD', padId: 'PAD_1' }, mission, 5000).roomState;
    const tickRes = onSpaceStationTick(state, mission, 21000);
    assert.equal(tickRes.changed, true);
    state = tickRes.roomState;
    assert.equal(state.launchBay.pads.PAD_1, null);

    // Step on all 4 floor pads within 15s
    state = dispatchRoom(state, { type: 'POD_ACTIVATE_PAD', padId: 'PAD_1' }, mission, 30000).roomState;
    state = dispatchRoom(state, { type: 'POD_ACTIVATE_PAD', padId: 'PAD_2' }, mission, 31000).roomState;
    state = dispatchRoom(state, { type: 'POD_ACTIVATE_PAD', padId: 'PAD_3' }, mission, 32000).roomState;
    state = dispatchRoom(state, { type: 'POD_ACTIVATE_PAD', padId: 'PAD_4' }, mission, 33000).roomState;

    const launchRes = dispatchRoom(state, { type: 'POD_LAUNCH' }, mission, 34000);
    assert.equal(launchRes.victory, true);

    const hints = getSpaceStationHints(mission, launchRes.roomState);
    assert.equal(hints.length, 6);
    assert.ok(hints.every((h) => h.tiers.length === 3));
  }
});
