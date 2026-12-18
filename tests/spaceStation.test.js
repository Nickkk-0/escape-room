import assert from 'node:assert/strict';
import test from 'node:test';
import {
  countLatinSolutions,
  generateHeliosMission,
} from '../src/rooms/space-station/generator.js';
import { renderSpaceStationPanel } from '../src/rooms/space-station/panels.js';
import { renderSpaceStationDossier, SPACE_STATION_ROLES } from '../src/rooms/space-station/roles.js';
import {
  canAccessSector,
  createInitialSpaceStationState,
  getSpaceStationHints,
  onSpaceStationTick,
  POD_PAD_WINDOW_MS,
  reduceSpaceStationAction,
} from '../src/rooms/space-station/state.js';

function dispatchRoom(state, action, mission, now = 1000) {
  return reduceSpaceStationAction(state, action, mission, { playerId: 'p1', playerName: 'AstroTest', now });
}

test('Chained 6-room Space Station generates unique puzzles and completes full playthrough across 20 seeds', () => {
  const hotspotIds = [
    'power-poster',
    'power-grid',
    'power-breakers',
    'radio-tuner',
    'radio-decoder',
    'radio-map',
    'garden-journal',
    'garden-recipe',
    'garden-bloom',
    'star-myth',
    'star-constellation',
    'star-mirror',
    'comp-logs',
    'comp-timeline',
    'comp-password',
    'pod-checklist',
    'pod-launch',
  ];

  for (let i = 0; i < 20; i++) {
    const seed = `HELIOS-${i}-${i * 17}`;
    const mission = generateHeliosMission(seed);
    let state = createInitialSpaceStationState(mission);

    // 1. Only Room 1 ('power') is unlocked initially
    assert.equal(canAccessSector(state, 'power'), true);
    assert.equal(canAccessSector(state, 'radio'), false);
    assert.equal(canAccessSector(state, 'air'), false);
    assert.equal(canAccessSector(state, 'stars'), false);
    assert.equal(canAccessSector(state, 'computer'), false);
    assert.equal(canAccessSector(state, 'launchbay'), false);

    // 2. Verify Latin square uniqueness once Row 0 is fixed
    const testGrid = [mission.power.row1Order, ...mission.power.prefilledGrid.slice(1)];
    assert.equal(countLatinSolutions(testGrid, 2), 1);

    // 3. All 6 Crew Clue Cards render without error
    for (const role of SPACE_STATION_ROLES) {
      const html = renderSpaceStationDossier(role.id, mission);
      assert.ok(html.includes('dossier-card'));
    }

    // 4. All 17 puzzle modals render cleanly
    for (const hid of hotspotIds) {
      const modal = renderSpaceStationPanel(hid, state, mission);
      assert.ok(modal.title && modal.html);
    }

    // --- ROOM 1: POWER ROOM ---
    for (let slot = 0; slot < 4; slot++) {
      state = dispatchRoom(
        state,
        { type: 'POWER_LOG_SET', slotIndex: slot, colorId: mission.power.row1Order[slot] },
        mission,
      ).roomState;
    }
    state = dispatchRoom(state, { type: 'POWER_LOG_SUBMIT' }, mission).roomState;
    assert.equal(state.power.logSolved, true);

    for (let r = 1; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (!state.power.lockedCells[r][c]) {
          state = dispatchRoom(
            state,
            { type: 'POWER_GRID_SET', row: r, col: c, colorId: mission.power.solutionGrid[r][c] },
            mission,
          ).roomState;
        }
      }
    }
    state = dispatchRoom(state, { type: 'POWER_GRID_SUBMIT' }, mission).roomState;
    assert.equal(state.power.gridSolved, true);

    for (const digit of mission.power.breakerSequence) {
      state = dispatchRoom(state, { type: 'POWER_BREAKER_PRESS', digit }, mission).roomState;
    }
    if (state.power.masterSwitch !== mission.power.masterSwitch) {
      state = dispatchRoom(state, { type: 'POWER_MASTER_TOGGLE' }, mission).roomState;
    }
    state = dispatchRoom(state, { type: 'POWER_BREAKER_SUBMIT' }, mission).roomState;
    assert.equal(state.power.breakersSolved, true);
    assert.equal(canAccessSector(state, 'radio'), true);
    assert.equal(canAccessSector(state, 'air'), false);

    // --- ROOM 2: RADIO ROOM ---
    state = dispatchRoom(state, { type: 'RADIO_SET_FREQ', freq: mission.radio.targetFreq }, mission).roomState;
    state = dispatchRoom(state, { type: 'RADIO_LOCK_FREQ' }, mission).roomState;
    assert.equal(state.radio.tunerSolved, true);

    state = dispatchRoom(
      state,
      { type: 'RADIO_SUBMIT_DECODE', text: mission.radio.landmark.toLowerCase() },
      mission,
    ).roomState;
    assert.equal(state.radio.decoderSolved, true);

    state = dispatchRoom(
      state,
      { type: 'RADIO_SUBMIT_CELL', col: mission.radio.targetCoord.col, row: mission.radio.targetCoord.row },
      mission,
    ).roomState;
    assert.equal(state.radio.mapSolved, true);
    assert.equal(canAccessSector(state, 'air'), true);

    // --- ROOM 3: AIR & GARDEN ---
    for (const plantId of ['FERN', 'ORCHID', 'CACTUS']) {
      for (const field of ['light', 'water', 'warmth']) {
        state = dispatchRoom(
          state,
          { type: 'AIR_SET_RECIPE', plantId, field, value: mission.air.targetRecipe[plantId][field] },
          mission,
        ).roomState;
      }
    }
    state = dispatchRoom(state, { type: 'AIR_SUBMIT_RECIPE' }, mission).roomState;
    assert.equal(state.air.recipeSolved, true);

    state = dispatchRoom(state, { type: 'AIR_SUBMIT_BLOOM', colorId: mission.air.accessColor }, mission).roomState;
    assert.equal(state.air.bloomSolved, true);
    assert.equal(canAccessSector(state, 'stars'), true);

    // --- ROOM 4: STAR ROOM ---
    for (const starId of mission.stars.targetPathIds) {
      state = dispatchRoom(state, { type: 'STAR_CLICK_NODE', starId }, mission).roomState;
    }
    state = dispatchRoom(state, { type: 'STAR_SUBMIT_CONSTELLATION' }, mission).roomState;
    assert.equal(state.stars.constellationSolved, true);

    state = dispatchRoom(
      state,
      {
        type: 'STAR_SUBMIT_MIRROR',
        col: mission.stars.mirroredTarget.col,
        row: mission.stars.mirroredTarget.row,
      },
      mission,
    ).roomState;
    assert.equal(state.stars.mirrorSolved, true);
    assert.equal(canAccessSector(state, 'computer'), true);

    // --- ROOM 5: MAIN COMPUTER ---
    state = dispatchRoom(
      state,
      { type: 'COMP_SUBMIT_LOGS', mascot: mission.computer.mascot, launchDay: mission.computer.launchDay },
      mission,
    ).roomState;
    assert.equal(state.computer.logsSolved, true);

    // Sort timeline using COMP_MOVE_TIMELINE
    for (let pos = 0; pos < 4; pos++) {
      const targetId = mission.computer.timelineOrder[pos];
      while (state.computer.timelineOrder.indexOf(targetId) > pos) {
        const curIdx = state.computer.timelineOrder.indexOf(targetId);
        state = dispatchRoom(state, { type: 'COMP_MOVE_TIMELINE', index: curIdx, dir: -1 }, mission).roomState;
      }
    }
    state = dispatchRoom(state, { type: 'COMP_SUBMIT_TIMELINE' }, mission).roomState;
    assert.equal(state.computer.timelineSolved, true);

    const badPw = dispatchRoom(
      state,
      { type: 'COMP_SUBMIT_PASSWORD', starPasscode: '99', password: 'WRONG' },
      mission,
    );
    assert.equal(badPw.wrongAttempt, true);

    state = dispatchRoom(
      state,
      {
        type: 'COMP_SUBMIT_PASSWORD',
        starPasscode: mission.stars.passcode,
        password: mission.computer.expectedPassword,
      },
      mission,
    ).roomState;
    assert.equal(state.computer.passwordSolved, true);
    assert.equal(canAccessSector(state, 'launchbay'), true);

    // --- ROOM 6: ESCAPE POD BAY ---
    const qAnswers = {};
    for (const q of mission.launchBay.checklistQuestions) {
      qAnswers[q.id] = q.answer;
    }
    state = dispatchRoom(state, { type: 'POD_SUBMIT_CHECKLIST', ...qAnswers }, mission).roomState;
    assert.equal(state.launchBay.checklistSolved, true);

    // Stepping on wrong pad order is rejected without resetting progress
    const wrongFirstPad = mission.launchBay.padOrder[1];
    const wrongStepRes = dispatchRoom(state, { type: 'POD_ACTIVATE_PAD', padId: wrongFirstPad }, mission, 5000);
    assert.equal(wrongStepRes.wrongAttempt, true);
    assert.equal(wrongStepRes.roomState.launchBay.activatedOrder.length, 0);

    // Verify 20-second timeout resets active pads
    state = dispatchRoom(
      state,
      { type: 'POD_ACTIVATE_PAD', padId: mission.launchBay.padOrder[0] },
      mission,
      5000,
    ).roomState;
    const expired = onSpaceStationTick(state, mission, 5000 + POD_PAD_WINDOW_MS + 500);
    assert.equal(expired.changed, true);
    state = expired.roomState;
    assert.equal(state.launchBay.activatedOrder.length, 0);

    // Step on all 4 pads in exact order within 20s
    mission.launchBay.padOrder.forEach((padId, idx) => {
      state = dispatchRoom(state, { type: 'POD_ACTIVATE_PAD', padId }, mission, 30000 + idx * 1000).roomState;
    });

    const launchRes = dispatchRoom(state, { type: 'POD_LAUNCH' }, mission, 35000);
    assert.equal(launchRes.victory, true);

    // Verify auto-populated Mission Notebook & all 17 3-tier hints
    assert.ok(launchRes.roomState.notebook.length >= 6);
    const hints = getSpaceStationHints(mission, launchRes.roomState);
    assert.equal(hints.length, 17);
    assert.ok(hints.every((h) => h.tiers.length === 3 && h.solved === true));
  }
});
