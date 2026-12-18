/**
 * Space Station: Helios-9 State Machine, Auto-Updating Mission Notebook, and Per-Puzzle Hints.
 */

import {
  isRoomSolved,
  isRoomUnlocked,
  LAUNCH_PADS,
  STATION_ROOMS,
} from '../../engine3d/stationMap.js';
import {
  BLOOM_COLORS,
  computeSignalClarity,
  FUSE_COLORS,
  PLANTS,
} from './generator.js';

export const SPACE_STATION_SECTORS = STATION_ROOMS.map((r) => ({
  id: r.id,
  code: String(r.index),
  title: r.name,
  act: r.index <= 4 ? 1 : r.index === 5 ? 2 : 3,
}));

export const POD_PAD_WINDOW_MS = 20000;

function colorName(id) {
  return FUSE_COLORS.find((c) => c.id === id)?.label || id;
}

function bloomName(id) {
  return BLOOM_COLORS.find((c) => c.id === id)?.label || id;
}

function plantName(id) {
  return PLANTS.find((p) => p.id === id)?.name || id;
}

function upsertNotebook(notebook, entry) {
  const idx = notebook.findIndex((item) => item.id === entry.id);
  if (idx !== -1) {
    notebook[idx] = entry;
  } else {
    notebook.push(entry);
  }
}

export function createInitialSpaceStationState(mission = null) {
  const prefilled = mission?.power?.prefilledGrid
    ? mission.power.prefilledGrid.map((row) => [...row])
    : [
        [null, null, null, null],
        [null, null, null, null],
        [null, null, null, null],
        [null, null, null, null],
      ];

  const lockedCells = prefilled.map((row) => row.map((cell) => Boolean(cell)));

  return {
    power: {
      logOrder: ['RED', 'BLUE', 'GREEN', 'YELLOW'],
      logSolved: false,
      grid: prefilled,
      lockedCells,
      gridSolved: false,
      pressedBreakers: [],
      masterSwitch: 'DOWN',
      breakersSolved: false,
    },
    radio: {
      freq: 98.0,
      tunerSolved: false,
      decodedText: '',
      decoderSolved: false,
      activeRays: { alpha: false, beta: false, gamma: false },
      selectedCell: null,
      mapSolved: false,
    },
    air: {
      scratchpad: {},
      recipe: {
        FERN: { light: 'Shade', water: 'Low', warmth: 'Cool' },
        ORCHID: { light: 'Dappled', water: 'Medium', warmth: 'Mild' },
        CACTUS: { light: 'Bright', water: 'High', warmth: 'Warm' },
      },
      recipeSolved: false,
      bloomSolved: false,
    },
    stars: {
      path: [],
      constellationSolved: false,
      selectedMirrorCoord: null,
      mirrorSolved: false,
    },
    computer: {
      mascotGuess: 'LUNA',
      launchDayGuess: '',
      logsSolved: false,
      timelineOrder: mission?.computer?.initialTimelineOrder
        ? [...mission.computer.initialTimelineOrder]
        : ['power', 'radio', 'air', 'stars'],
      timelineSolved: false,
      passwordSolved: false,
    },
    launchBay: {
      checklistAnswers: { q1: '', q2: '', q3: '', q4: '' },
      checklistSolved: false,
      activatedOrder: [],
      pads: {
        PAD_1: null,
        PAD_2: null,
        PAD_3: null,
        PAD_4: null,
      },
      windowStartedAt: null,
      launched: false,
    },
    notebook: [
      {
        id: 'storm-intro',
        roomId: 'power',
        roomLabel: 'SOL Log',
        title: 'Solar Storm Alert (04:00)',
        facts: [
          mission?.stormSummary ||
            'A Category-5 solar flare tripped all station safety airlocks.',
          'All clues across crew suits and room walls are 100% true.',
        ],
      },
    ],
  };
}

export function isPowerRoomSolved(roomState) {
  return isRoomSolved(roomState, 'power');
}

export function isRadioRoomSolved(roomState) {
  return isRoomSolved(roomState, 'radio');
}

export function isAirRoomSolved(roomState) {
  return isRoomSolved(roomState, 'air');
}

export function isStarRoomSolved(roomState) {
  return isRoomSolved(roomState, 'stars');
}

export function areAllFourWingsSolved(roomState) {
  return isRoomUnlocked(roomState, 'computer');
}

export function isLaunchBayUnlocked(roomState) {
  return isRoomUnlocked(roomState, 'launchbay');
}

export function areAllLaunchPadsLit(roomState) {
  return LAUNCH_PADS.every((p) => Boolean(roomState?.launchBay?.pads?.[p.id]));
}

export function canAccessSector(roomState, sectorId) {
  return isRoomUnlocked(roomState, sectorId);
}

export function onSpaceStationTick(roomState, _mission, now = Date.now()) {
  const lb = roomState.launchBay;
  if (!lb.windowStartedAt || lb.launched || areAllLaunchPadsLit(roomState)) {
    return { changed: false, roomState };
  }
  if (now - lb.windowStartedAt >= POD_PAD_WINDOW_MS) {
    return {
      changed: true,
      roomState: {
        ...roomState,
        launchBay: {
          ...lb,
          windowStartedAt: null,
          activatedOrder: [],
          pads: { PAD_1: null, PAD_2: null, PAD_3: null, PAD_4: null },
        },
      },
      log: '20-second Escape Pod launch window reset! Step onto the 4 pads in order again.',
    };
  }
  return { changed: false, roomState };
}

function normalizeText(val) {
  return String(val || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

export function reduceSpaceStationAction(roomState, action, mission, context = {}) {
  const now = context.now || Date.now();
  const playerName = context.playerName || 'Crew';
  const next = structuredClone(roomState);

  switch (action.type) {
    // =====================================================
    // ROOM 1: POWER ROOM
    // =====================================================
    case 'POWER_LOG_SET': {
      if (next.power.logSolved) return { roomState };
      const idx = Number(action.slotIndex);
      if (idx < 0 || idx > 3) return { roomState };
      const cid = String(action.colorId || '');
      if (!FUSE_COLORS.some((c) => c.id === cid)) return { roomState };
      const prev = next.power.logOrder[idx];
      const oldIdx = next.power.logOrder.indexOf(cid);
      if (oldIdx !== -1 && oldIdx !== idx) {
        next.power.logOrder[oldIdx] = prev;
      }
      next.power.logOrder[idx] = cid;
      return { roomState: next, sound: 'click' };
    }

    case 'POWER_LOG_SUBMIT': {
      if (next.power.logSolved) return { roomState };
      const ok = next.power.logOrder.every((c, i) => c === mission.power.row1Order[i]);
      if (ok) {
        next.power.logSolved = true;
        // Fill and lock Row 0 in the 4x4 Fuse Grid
        next.power.grid[0] = [...mission.power.row1Order];
        next.power.lockedCells[0] = [true, true, true, true];
        upsertNotebook(next.notebook, {
          id: 'power-log',
          roomId: 'power',
          roomLabel: 'Room 1 · Power',
          title: 'Torn Log Restored',
          facts: [
            `First Fuse Colour (Slot 1): ${colorName(mission.power.firstColor)}`,
            `Row 1 Order: ${mission.power.row1Order.map(colorName).join(' → ')}`,
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'power',
          logs: ['Torn Maintenance Log restored! Row 1 of the 4×4 Fuse Grid is now locked in.'],
          toast: { tone: 'teal', text: 'Torn Log solved! Row 1 filled on the Fuse Grid.' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Fuse order does not match the wall clues and Mechanic’s torn scrap!' },
      };
    }

    case 'POWER_GRID_SET': {
      if (next.power.gridSolved) return { roomState };
      const r = Number(action.row);
      const c = Number(action.col);
      if (r < 0 || r > 3 || c < 0 || c > 3) return { roomState };
      if (next.power.lockedCells[r][c]) return { roomState };
      const colorIds = FUSE_COLORS.map((fc) => fc.id);
      if (action.colorId !== undefined) {
        next.power.grid[r][c] = action.colorId || null;
      } else {
        const cur = next.power.grid[r][c];
        const curIdx = colorIds.indexOf(cur);
        next.power.grid[r][c] = curIdx === -1 ? colorIds[0] : curIdx === 3 ? null : colorIds[curIdx + 1];
      }
      return { roomState: next, sound: 'click' };
    }

    case 'POWER_GRID_SUBMIT': {
      if (next.power.gridSolved) return { roomState };
      // Verify every cell is filled and forms a valid Latin square matching Row 1 + givens
      const complete = next.power.grid.every((row) => row.every((cell) => Boolean(cell)));
      if (!complete) {
        return {
          roomState: next,
          sound: 'error',
          wrongAttempt: true,
          toast: { tone: 'crimson', text: 'Fill all 16 fuse slots before verifying the grid!' },
        };
      }
      const matchesSolution = next.power.grid.every((row, r) =>
        row.every((cell, c) => cell === mission.power.solutionGrid[r][c]),
      );
      if (matchesSolution) {
        next.power.gridSolved = true;
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'power',
          logs: [`Fuse Grid balanced! Highlighted diagonal reads Breaker Sequence ${mission.power.breakerSequence.join(' → ')}.`],
          toast: { tone: 'teal', text: `Fuse Grid solved! Breaker Order: ${mission.power.breakerSequence.join(' - ')}` },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Each colour can appear only ONCE in every row and column!' },
      };
    }

    case 'POWER_BREAKER_PRESS': {
      if (next.power.breakersSolved) return { roomState };
      const digit = Number(action.digit);
      if (![1, 2, 3, 4].includes(digit)) return { roomState };
      if (next.power.pressedBreakers.length >= 3 || next.power.pressedBreakers.includes(digit)) {
        return { roomState };
      }
      next.power.pressedBreakers.push(digit);
      return { roomState: next, sound: 'click' };
    }

    case 'POWER_BREAKER_RESET': {
      if (next.power.breakersSolved) return { roomState };
      next.power.pressedBreakers = [];
      return { roomState: next, sound: 'click' };
    }

    case 'POWER_MASTER_TOGGLE': {
      if (next.power.breakersSolved) return { roomState };
      next.power.masterSwitch = next.power.masterSwitch === 'UP' ? 'DOWN' : 'UP';
      return { roomState: next, sound: 'click' };
    }

    case 'POWER_BREAKER_SUBMIT': {
      if (next.power.breakersSolved) return { roomState };
      if (!next.power.gridSolved) {
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'crimson', text: 'Solve the 4×4 Fuse Grid first to read the 3-digit breaker sequence!' },
        };
      }
      const seqOk =
        next.power.pressedBreakers.length === 3 &&
        next.power.pressedBreakers.every((d, i) => d === mission.power.breakerSequence[i]);
      const switchOk = next.power.masterSwitch === mission.power.masterSwitch;
      if (seqOk && switchOk) {
        next.power.breakersSolved = true;
        upsertNotebook(next.notebook, {
          id: 'power-complete',
          roomId: 'power',
          roomLabel: 'Room 1 · Power',
          title: `Main Fuse Surge (${mission.power.timestamp})`,
          facts: [
            `Storm Incident Time: ${mission.power.timestamp}`,
            `First Fuse Colour: ${colorName(mission.power.firstColor)}`,
            `Breaker Sequence: ${mission.power.breakerSequence.join(' → ')} (${mission.power.masterSwitch})`,
            `Key Earned: ${mission.power.keyName}`,
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'power',
          solvedSubsystem: 'Power Room',
          logs: [
            `SOL: Power restored (${mission.power.timestamp} surge logged)! Radio Room Keycard granted — walk through the North Airlock!`,
          ],
          toast: { tone: 'teal', text: 'Power Room solved! North Airlock is now OPEN!' },
        };
      }
      next.power.pressedBreakers = [];
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Wrong breaker sequence or Master Switch! Check Fuse Grid diagonal & Key Master.' },
      };
    }

    // =====================================================
    // ROOM 2: RADIO ROOM
    // =====================================================
    case 'RADIO_SET_FREQ': {
      if (next.radio.tunerSolved) return { roomState };
      const f = Math.min(108.0, Math.max(88.0, Math.round(Number(action.freq) * 2) / 2));
      next.radio.freq = f;
      return { roomState: next };
    }

    case 'RADIO_LOCK_FREQ': {
      if (next.radio.tunerSolved) return { roomState };
      if (action.freq !== undefined && Number.isFinite(Number(action.freq))) {
        next.radio.freq = Math.min(108.0, Math.max(88.0, Math.round(Number(action.freq) * 2) / 2));
      }
      const clarity = computeSignalClarity(next.radio.freq, mission.radio.targetFreq, mission.radio.decoyFreq);
      if (clarity === 100) {
        next.radio.tunerSolved = true;
        next.radio.freq = mission.radio.targetFreq;
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'radio',
          logs: [`Signal locked at ${mission.radio.targetFreq.toFixed(1)} MHz! Scrambled transmission captured.`],
          toast: { tone: 'teal', text: `Signal crystal clear at ${mission.radio.targetFreq.toFixed(1)} MHz!` },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: {
          tone: 'crimson',
          text: clarity >= 55 ? 'Almost! That looks like a weak echo or off-center peak — aim for 100% clarity.' : 'Signal still full of static! Slide the dial to find 100% clarity.',
        },
      };
    }

    case 'RADIO_SUBMIT_DECODE': {
      if (next.radio.decoderSolved) return { roomState };
      if (!next.radio.tunerSolved) {
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'crimson', text: 'Lock onto the clear signal at the Static Receiver first!' },
        };
      }
      if (normalizeText(action.text) === normalizeText(mission.radio.landmark)) {
        next.radio.decoderSolved = true;
        next.radio.decodedText = mission.radio.landmark;
        upsertNotebook(next.notebook, {
          id: 'radio-decode',
          roomId: 'radio',
          roomLabel: 'Room 2 · Radio',
          title: 'Rescue Landmark Decoded',
          facts: [
            `Tuned Frequency: ${mission.radio.targetFreq.toFixed(1)} MHz`,
            `Decoded Landmark: ${mission.radio.landmark}`,
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'radio',
          logs: [`Message decoded: "${mission.radio.landmark}"! Now triangulate the 3 listening posts on the map.`],
          toast: { tone: 'teal', text: `Decoded: ${mission.radio.landmark}!` },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Incorrect landmark! Ask Radio Helper for the scramble rule on this frequency band.' },
      };
    }

    case 'RADIO_TOGGLE_RAY': {
      if (next.radio.mapSolved) return { roomState };
      const pid = String(action.postId || '');
      if (!['alpha', 'beta', 'gamma'].includes(pid)) return { roomState };
      next.radio.activeRays[pid] = !next.radio.activeRays[pid];
      return { roomState: next, sound: 'click' };
    }

    case 'RADIO_SUBMIT_CELL': {
      if (next.radio.mapSolved) return { roomState };
      if (!next.radio.decoderSolved) {
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'crimson', text: 'Decode the Rescue Landmark first so you know which sector is safe!' },
        };
      }
      const col = Number(action.col);
      const row = Number(action.row);
      if (col === mission.radio.targetCoord.col && row === mission.radio.targetCoord.row) {
        next.radio.mapSolved = true;
        next.radio.selectedCell = `${col},${row}`;
        next.radio.activeRays = { alpha: true, beta: true, gamma: true };
        upsertNotebook(next.notebook, {
          id: 'radio-complete',
          roomId: 'radio',
          roomLabel: 'Room 2 · Radio',
          title: `Radar Dish Drift (${mission.radio.timestamp})`,
          facts: [
            `Storm Incident Time: ${mission.radio.timestamp}`,
            `Tuned Frequency: ${mission.radio.targetFreq.toFixed(1)} MHz`,
            `Rescue Landmark: ${mission.radio.landmark}`,
            `Rescue Channel: ${mission.radio.rescueChannel} (Col ${col}, Row ${row})`,
            `Key Earned: ${mission.radio.keyName}`,
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'radio',
          solvedSubsystem: 'Radio Room',
          logs: [
            `SOL: Rescue Channel ${mission.radio.rescueChannel} locked at ${mission.radio.landmark}! Garden Hatch Code unlocked — proceed through the North Airlock!`,
          ],
          toast: { tone: 'teal', text: `Channel ${mission.radio.rescueChannel} locked! North Airlock OPEN!` },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'All 3 listening post rays do not cross on that square!' },
      };
    }

    // =====================================================
    // ROOM 3: AIR & GARDEN
    // =====================================================
    case 'AIR_SCRATCH_TOGGLE': {
      const key = String(action.key || '');
      if (!key) return { roomState };
      const cur = next.air.scratchpad[key] || 0;
      next.air.scratchpad[key] = (cur + 1) % 3; // 0 empty, 1 check, 2 cross
      return { roomState: next };
    }

    case 'AIR_SET_RECIPE': {
      if (next.air.recipeSolved) return { roomState };
      const { plantId, field, value } = action;
      if (!['FERN', 'ORCHID', 'CACTUS'].includes(plantId)) return { roomState };
      if (!['light', 'water', 'warmth'].includes(field)) return { roomState };
      next.air.recipe[plantId][field] = String(value);
      return { roomState: next, sound: 'click' };
    }

    case 'AIR_SUBMIT_RECIPE': {
      if (next.air.recipeSolved) return { roomState };
      let happyCount = 0;
      for (const p of PLANTS) {
        const cur = next.air.recipe[p.id];
        const target = mission.air.targetRecipe[p.id];
        if (cur.light === target.light && cur.water === target.water && cur.warmth === target.warmth) {
          happyCount++;
        }
      }
      if (happyCount === 3) {
        next.air.recipeSolved = true;
        const blooms = mission.air.bloomColors.map(bloomName).join(' · ');
        upsertNotebook(next.notebook, {
          id: 'air-recipe',
          roomId: 'air',
          roomLabel: 'Room 3 · Air & Garden',
          title: 'Plants Thriving & Blooming',
          facts: [
            `Plant Needing Most Water: ${plantName(mission.air.mostWaterPlant)}`,
            `Warmest Plant: ${plantName(mission.air.warmestPlant)}`,
            `Garden Bloom Colours: ${blooms}`,
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'air',
          logs: [`All 3 plants bloomed in ${blooms}! Inspect the Bloom Analyzer to predict the next colour.`],
          toast: { tone: 'teal', text: `Garden bloomed: ${blooms}!` },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: {
          tone: 'crimson',
          text: `${happyCount} of 3 plants are happy! Check the Plant Journal, wall plaque, and crew cards.`,
        },
      };
    }

    case 'AIR_SUBMIT_BLOOM': {
      if (next.air.bloomSolved) return { roomState };
      if (!next.air.recipeSolved) {
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'crimson', text: 'Set all 3 plant habitats first so the garden blooms!' },
        };
      }
      if (action.colorId === mission.air.accessColor) {
        next.air.bloomSolved = true;
        upsertNotebook(next.notebook, {
          id: 'air-complete',
          roomId: 'air',
          roomLabel: 'Room 3 · Air & Garden',
          title: `Greenhouse Chill (${mission.air.timestamp})`,
          facts: [
            `Storm Incident Time: ${mission.air.timestamp}`,
            `Plant Needing Most Water: ${plantName(mission.air.mostWaterPlant)}`,
            `Star Room Access Colour: ${bloomName(mission.air.accessColor)}`,
            `Key Earned: ${mission.air.keyName}`,
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'air',
          solvedSubsystem: 'Air & Garden',
          logs: [
            `SOL: Oxygen filters online and Star Room Access Colour (${bloomName(mission.air.accessColor)}) verified! North Airlock OPEN!`,
          ],
          toast: { tone: 'teal', text: `Access Colour ${bloomName(mission.air.accessColor)} accepted! Airlock OPEN!` },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'That colour breaks the bloom pattern! Ask Tech Helper for pattern tips.' },
      };
    }

    // =====================================================
    // ROOM 4: STAR ROOM
    // =====================================================
    case 'STAR_CLICK_NODE': {
      if (next.stars.constellationSolved) return { roomState };
      const sid = String(action.starId || '');
      if (!mission.stars.stars.some((s) => s.id === sid)) return { roomState };
      const idx = next.stars.path.indexOf(sid);
      if (idx !== -1) {
        next.stars.path = next.stars.path.slice(0, idx);
      } else if (next.stars.path.length < 4) {
        next.stars.path.push(sid);
      }
      return { roomState: next, sound: 'click' };
    }

    case 'STAR_CLEAR_PATH': {
      if (next.stars.constellationSolved) return { roomState };
      next.stars.path = [];
      return { roomState: next, sound: 'click' };
    }

    case 'STAR_SUBMIT_CONSTELLATION': {
      if (next.stars.constellationSolved) return { roomState };
      const ok =
        next.stars.path.length === 4 &&
        next.stars.path.every((sid, i) => sid === mission.stars.targetPathIds[i]);
      if (ok) {
        next.stars.constellationSolved = true;
        upsertNotebook(next.notebook, {
          id: 'stars-constellation',
          roomId: 'stars',
          roomLabel: 'Room 4 · Star Room',
          title: 'Constellation Target Sighted',
          facts: [
            `Constellation: ${mission.stars.shapeName}`,
            `Pointer Star: ${mission.stars.targetStarName} (Col ${mission.stars.targetStarCoord.col}, Row ${mission.stars.targetStarCoord.row})`,
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'stars',
          logs: [
            `Constellation locked! The pointer ray reveals ${mission.stars.targetStarName} at (Col ${mission.stars.targetStarCoord.col}, Row ${mission.stars.targetStarCoord.row}).`,
          ],
          toast: { tone: 'teal', text: `Target Star found: ${mission.stars.targetStarName}!` },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Those 4 stars do not match the Myth Mural + Star Watcher’s chart!' },
      };
    }

    case 'STAR_SUBMIT_MIRROR': {
      if (next.stars.mirrorSolved) return { roomState };
      if (!next.stars.constellationSolved) {
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'crimson', text: 'Draw the 4-star constellation on the Star Table first!' },
        };
      }
      const col = Number(action.col);
      const row = Number(action.row);
      if (col === mission.stars.mirroredTarget.col && row === mission.stars.mirroredTarget.row) {
        next.stars.mirrorSolved = true;
        next.stars.selectedMirrorCoord = `${col},${row}`;
        upsertNotebook(next.notebook, {
          id: 'stars-complete',
          roomId: 'stars',
          roomLabel: 'Room 4 · Star Room',
          title: `Dome Lens Flip (${mission.stars.timestamp})`,
          facts: [
            `Storm Incident Time: ${mission.stars.timestamp}`,
            `Target Star: ${mission.stars.targetStarName} (Col ${mission.stars.targetStarCoord.col}, Row ${mission.stars.targetStarCoord.row})`,
            `Mirror Flip Axis: ${mission.stars.mirrorAxisLabel}`,
            `Main Computer Passcode: ${mission.stars.passcode}`,
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'stars',
          solvedSubsystem: 'Star Room',
          logs: [
            `SOL: Mirror sky aligned! Main Computer Passcode is ${mission.stars.passcode}. North Airlock OPEN!`,
          ],
          toast: { tone: 'teal', text: `Passcode ${mission.stars.passcode} unlocked! North Airlock OPEN!` },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Wrong mirror cell! Ask Tech Helper which flip axis is active.' },
      };
    }

    // =====================================================
    // ROOM 5: MAIN COMPUTER
    // =====================================================
    case 'COMP_SUBMIT_LOGS': {
      if (next.computer.logsSolved) return { roomState };
      const mascot = String(action.mascot || '').trim().toUpperCase();
      const day = String(action.launchDay || '').trim();
      if (mascot === mission.computer.mascot && day === String(mission.computer.launchDay)) {
        next.computer.logsSolved = true;
        next.computer.mascotGuess = mascot;
        next.computer.launchDayGuess = day;
        upsertNotebook(next.notebook, {
          id: 'comp-logs',
          roomId: 'computer',
          roomLabel: 'Room 5 · Computer',
          title: 'Crew Logs Verified',
          facts: [
            `Station Mascot: ${mission.computer.mascotName}`,
            `Launch Day: April ${mission.computer.launchDay}`,
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'computer',
          logs: [`Crew logs verified: Mascot ${mission.computer.mascotName}, Launch Day ${mission.computer.launchDay}.`],
          toast: { tone: 'teal', text: `Logs verified: ${mission.computer.mascotName} & Day ${mission.computer.launchDay}!` },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Mascot or Launch Day doesn’t match the crew cards!' },
      };
    }

    case 'COMP_MOVE_TIMELINE': {
      if (next.computer.timelineSolved) return { roomState };
      const idx = Number(action.index);
      const dir = Number(action.dir);
      const targetIdx = idx + dir;
      if (idx < 0 || idx > 3 || targetIdx < 0 || targetIdx > 3) return { roomState };
      const arr = next.computer.timelineOrder;
      const tmp = arr[idx];
      arr[idx] = arr[targetIdx];
      arr[targetIdx] = tmp;
      return { roomState: next, sound: 'click' };
    }

    case 'COMP_SUBMIT_TIMELINE': {
      if (next.computer.timelineSolved) return { roomState };
      const ok = next.computer.timelineOrder.every((id, i) => id === mission.computer.timelineOrder[i]);
      if (ok) {
        next.computer.timelineSolved = true;
        upsertNotebook(next.notebook, {
          id: 'comp-timeline',
          roomId: 'computer',
          roomLabel: 'Room 5 · Computer',
          title: 'Storm Timeline Sorted',
          facts: [
            `Order: ${mission.computer.timelineOrder.map((id) => mission.computer.events.find((e) => e.id === id)?.title).join(' → ')}`,
            `Timeline Code: ${mission.computer.timelineCode}`,
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'computer',
          logs: [`Storm timeline reconstructed! Timeline Code revealed: ${mission.computer.timelineCode}.`],
          toast: { tone: 'teal', text: `Timeline Code: ${mission.computer.timelineCode}!` },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Events are not in chronological time order! Check your Mission Notebook timestamps.' },
      };
    }

    case 'COMP_SUBMIT_PASSWORD': {
      if (next.computer.passwordSolved) return { roomState };
      if (!next.computer.logsSolved || !next.computer.timelineSolved) {
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'crimson', text: 'Complete both Crew Logs and Storm Timeline before assembling the password!' },
        };
      }
      const enteredPasscode = normalizeText(action.starPasscode);
      const expectedPasscode = normalizeText(mission.stars.passcode);
      const enteredPw = normalizeText(action.password);
      const expectedPw = normalizeText(mission.computer.expectedPassword);

      if (enteredPasscode === expectedPasscode && enteredPw === expectedPw) {
        next.computer.passwordSolved = true;
        upsertNotebook(next.notebook, {
          id: 'comp-complete',
          roomId: 'computer',
          roomLabel: 'Room 5 · Computer',
          title: 'Pod Bay Unlocked',
          facts: [
            `Star Room Passcode: ${mission.stars.passcode}`,
            `Master Password: ${mission.computer.expectedPassword}`,
            `Authorization: ${mission.computer.keyName}`,
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'computer',
          solvedSubsystem: 'Main Computer',
          logs: ['SOL: Pod Launch Authorization confirmed! Escape Pod Bay Airlock is OPEN!'],
          toast: { tone: 'teal', text: 'Main Computer unlocked! Escape Pod Bay OPEN!' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Wrong Star Room Passcode or Master Password! Check Key Master’s format.' },
      };
    }

    // =====================================================
    // ROOM 6: ESCAPE POD BAY
    // =====================================================
    case 'POD_SUBMIT_CHECKLIST': {
      if (next.launchBay.checklistSolved) return { roomState };
      const answers = {
        q1: String(action.q1 || ''),
        q2: String(action.q2 || ''),
        q3: String(action.q3 || ''),
        q4: String(action.q4 || ''),
      };
      next.launchBay.checklistAnswers = answers;
      let correct = 0;
      for (const q of mission.launchBay.checklistQuestions) {
        if (normalizeText(answers[q.id]) === normalizeText(q.answer)) {
          correct++;
        }
      }
      if (correct === mission.launchBay.checklistQuestions.length) {
        next.launchBay.checklistSolved = true;
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'launchbay',
          logs: ['Pre-Flight Checklist 4/4 passed! Floor Launch Pads powered — step on all 4 pads in Key Master’s order!'],
          toast: { tone: 'teal', text: 'Checklist complete! Step on the 4 floor pads in order!' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: `${correct}/4 checklist items match! Open your Notebook tab to review.` },
      };
    }

    case 'POD_ACTIVATE_PAD': {
      if (!next.launchBay.checklistSolved || next.launchBay.launched) return { roomState };
      const padId = String(action.padId || '');
      if (!LAUNCH_PADS.some((p) => p.id === padId)) return { roomState };

      if (next.launchBay.windowStartedAt && now - next.launchBay.windowStartedAt >= POD_PAD_WINDOW_MS) {
        next.launchBay.pads = { PAD_1: null, PAD_2: null, PAD_3: null, PAD_4: null };
        next.launchBay.activatedOrder = [];
        next.launchBay.windowStartedAt = null;
      }

      if (next.launchBay.pads[padId]) {
        return { roomState };
      }

      const nextExpectedPad = mission.launchBay.padOrder[next.launchBay.activatedOrder.length];
      if (padId !== nextExpectedPad) {
        return {
          roomState: next,
          sound: 'error',
          wrongAttempt: true,
          toast: {
            tone: 'crimson',
            text: `${padId.replace('_', ' ')} is out of order! Ask Key Master for step #${next.launchBay.activatedOrder.length + 1}.`,
          },
        };
      }

      if (!next.launchBay.windowStartedAt) {
        next.launchBay.windowStartedAt = now;
      }
      next.launchBay.pads[padId] = { by: playerName, at: now };
      next.launchBay.activatedOrder.push(padId);

      const allLit = LAUNCH_PADS.every((p) => Boolean(next.launchBay.pads[p.id]));
      return {
        roomState: next,
        sound: allLit ? 'success' : 'key',
        sectorId: 'launchbay',
        logs: allLit
          ? ['All 4 Launch Pads locked in sequence! Hit BLAST OFF!']
          : [`${playerName} locked ${padId.replace('_', ' ')} (${next.launchBay.activatedOrder.length}/4)!`],
        toast: allLit ? { tone: 'teal', text: 'All 4 Pads GREEN! Press BLAST OFF!' } : undefined,
      };
    }

    case 'POD_LAUNCH': {
      if (!next.launchBay.checklistSolved || !areAllLaunchPadsLit(next)) {
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'crimson', text: 'Step on all 4 Escape Pod floor pads in order first!' },
        };
      }
      next.launchBay.launched = true;
      return {
        roomState: next,
        victory: true,
        sound: 'launch',
        sectorId: 'launchbay',
        solvedSubsystem: 'Escape Pod Blast Off',
        logs: ['SOL: BLAST OFF! The crew escaped Space Station Helios-9!'],
      };
    }

    default:
      return { roomState };
  }
}

export function getSpaceStationHints(mission, roomState) {
  const m = mission;
  return [
    {
      id: 'power-poster',
      roomId: 'power',
      roomTitle: 'Room 1: Power Room',
      title: 'Torn Maintenance Log',
      solved: Boolean(roomState?.power?.logSolved),
      tiers: [
        'Combine the 2 intact wall clues with Mechanic’s 2 torn-scrap clues.',
        `Slot 1 starts with ${colorName(m.power.firstColor)}.`,
        `Answer: ${m.power.row1Order.map(colorName).join(' → ')}.`,
      ],
    },
    {
      id: 'power-grid',
      roomId: 'power',
      roomTitle: 'Room 1: Power Room',
      title: '4×4 Fuse Grid',
      solved: Boolean(roomState?.power?.gridSolved),
      tiers: [
        'Solve the Torn Log first to lock Row 1, then ensure each row & column has Red, Blue, Green, Yellow once.',
        `The highlighted diagonal cells hold colours converting to ${m.power.breakerSequence.join(', ')}.`,
        `Answer Breaker Digits: ${m.power.breakerSequence.join(' → ')}.`,
      ],
    },
    {
      id: 'power-breakers',
      roomId: 'power',
      roomTitle: 'Room 1: Power Room',
      title: 'Breaker Sequence',
      solved: Boolean(roomState?.power?.breakersSolved),
      tiers: [
        'Read the 3 highlighted diagonal cells on the Fuse Grid using the Colour-to-Number key.',
        `Key Master holds the Master Override switch (${m.power.masterSwitch}).`,
        `Answer: Press ${m.power.breakerSequence.join(' → ')} with Master Switch ${m.power.masterSwitch}.`,
      ],
    },
    {
      id: 'radio-tuner',
      roomId: 'radio',
      roomTitle: 'Room 2: Radio Room',
      title: 'Static Hunt',
      solved: Boolean(roomState?.radio?.tunerSolved),
      tiers: [
        'Sweep the dial across 88–108 MHz; ignore the 60% decoy echo and hunt for 100% clarity.',
        `Look inside the ${m.radio.activeBandLabel} band.`,
        `Answer: Tune to ${m.radio.targetFreq.toFixed(1)} MHz.`,
      ],
    },
    {
      id: 'radio-decoder',
      roomId: 'radio',
      roomTitle: 'Room 2: Radio Room',
      title: 'Garbled Message',
      solved: Boolean(roomState?.radio?.decoderSolved),
      tiers: [
        'Check Radio Helper’s card to see which scramble rule applies to your tuned MHz band.',
        `Rule active: ${m.radio.scrambleTitle} on "${m.radio.garbledText}".`,
        `Answer: ${m.radio.landmark}.`,
      ],
    },
    {
      id: 'radio-map',
      roomId: 'radio',
      roomTitle: 'Room 2: Radio Room',
      title: 'Signal Triangulation',
      solved: Boolean(roomState?.radio?.mapSolved),
      tiers: [
        'Post Alpha is on the 3D wall sign, Post Beta is on Plant Keeper’s card, and Post Gamma is on Star Watcher’s card.',
        `Toggle all 3 rays on the map — they cross inside ${m.radio.landmark}.`,
        `Answer: Click Col ${m.radio.targetCoord.col}, Row ${m.radio.targetCoord.row} (${m.radio.rescueChannel}).`,
      ],
    },
    {
      id: 'garden-journal',
      roomId: 'air',
      roomTitle: 'Room 3: Air & Garden',
      title: 'Plant Journal',
      solved: Boolean(roomState?.air?.recipeSolved),
      tiers: [
        'Read the 2 Journal clues, the 3D Greenhouse wall plaque, Plant Keeper’s notes, and Mechanic’s note.',
        `${plantName(m.air.mostWaterPlant)} drinks High water, and ${plantName(m.air.warmestPlant)} wants Warm air.`,
        `Answers: Fern (${m.air.targetRecipe.FERN.light}/${m.air.targetRecipe.FERN.water}/${m.air.targetRecipe.FERN.warmth}), Orchid (${m.air.targetRecipe.ORCHID.light}/${m.air.targetRecipe.ORCHID.water}/${m.air.targetRecipe.ORCHID.warmth}), Cactus (${m.air.targetRecipe.CACTUS.light}/${m.air.targetRecipe.CACTUS.water}/${m.air.targetRecipe.CACTUS.warmth}).`,
      ],
    },
    {
      id: 'garden-recipe',
      roomId: 'air',
      roomTitle: 'Room 3: Air & Garden',
      title: 'Habitat Controls',
      solved: Boolean(roomState?.air?.recipeSolved),
      tiers: [
        'Each of the 3 plants uses one Light, one Water, and one Warmth level with no repeats.',
        `Use the Plant Journal scratchpad and check Plant Keeper + Mechanic’s cards.`,
        `Exact settings — Fern: ${m.air.targetRecipe.FERN.light}/${m.air.targetRecipe.FERN.water}/${m.air.targetRecipe.FERN.warmth}; Orchid: ${m.air.targetRecipe.ORCHID.light}/${m.air.targetRecipe.ORCHID.water}/${m.air.targetRecipe.ORCHID.warmth}; Cactus: ${m.air.targetRecipe.CACTUS.light}/${m.air.targetRecipe.CACTUS.water}/${m.air.targetRecipe.CACTUS.warmth}.`,
      ],
    },
    {
      id: 'garden-bloom',
      roomId: 'air',
      roomTitle: 'Room 3: Air & Garden',
      title: 'Bloom Pattern',
      solved: Boolean(roomState?.air?.bloomSolved),
      tiers: [
        'Spot how the coloured flowers repeat (Alternating, Mirror, or Double-Beat — see Tech Helper’s card).',
        `Pattern rule: ${m.air.patternName}.`,
        `Answer: ${bloomName(m.air.accessColor)}.`,
      ],
    },
    {
      id: 'star-myth',
      roomId: 'stars',
      roomTitle: 'Room 4: Star Room',
      title: 'Constellation Myth',
      solved: Boolean(roomState?.stars?.constellationSolved),
      tiers: [
        'Match the 4 mythic names in the story to real star names using Star Watcher’s translation chart.',
        `Start at ${m.stars.mythMap[0].starName} and follow the 4 steps in order.`,
        `Star Path: ${m.stars.mythMap.map((x) => x.starName).join(' → ')}.`,
      ],
    },
    {
      id: 'star-constellation',
      roomId: 'stars',
      roomTitle: 'Room 4: Star Room',
      title: 'Draw Constellation',
      solved: Boolean(roomState?.stars?.constellationSolved),
      tiers: [
        'Click the 4 stars from the Constellation Myth in exact 1 → 2 → 3 → 4 order.',
        `1st star is ${m.stars.mythMap[0].starName}, 4th star is ${m.stars.mythMap[3].starName}.`,
        `Click in order: ${m.stars.mythMap.map((x) => x.starName).join(' → ')}.`,
      ],
    },
    {
      id: 'star-mirror',
      roomId: 'stars',
      roomTitle: 'Room 4: Star Room',
      title: 'Mirror Sky',
      solved: Boolean(roomState?.stars?.mirrorSolved),
      tiers: [
        'Check Tech Helper’s card to see how the dome lens is flipped.',
        `Flip ${m.stars.targetStarName} (Col ${m.stars.targetStarCoord.col}, Row ${m.stars.targetStarCoord.row}) using ${m.stars.mirrorAxisLabel}.`,
        `Answer: Click Col ${m.stars.mirroredTarget.col}, Row ${m.stars.mirroredTarget.row} (Passcode ${m.stars.passcode}).`,
      ],
    },
    {
      id: 'comp-logs',
      roomId: 'computer',
      roomTitle: 'Room 5: Main Computer',
      title: 'Crew Logs',
      solved: Boolean(roomState?.computer?.logsSolved),
      tiers: [
        'Combine the Crew Log clues with Mechanic’s, Plant Keeper’s, and Star Watcher’s cards.',
        `Mascot is ${m.computer.mascotName}; check Star Watcher’s Almanac offset for the day.`,
        `Answer: Mascot ${m.computer.mascot}, Launch Day ${m.computer.launchDay}.`,
      ],
    },
    {
      id: 'comp-timeline',
      roomId: 'computer',
      roomTitle: 'Room 5: Main Computer',
      title: 'Incident Timeline',
      solved: Boolean(roomState?.computer?.timelineSolved),
      tiers: [
        'Open your Mission Notebook tab to check the exact storm timestamp recorded in Rooms 1–4.',
        `Radio Helper and Tech Helper also confirm the first and last events.`,
        `Earliest → Latest spells Timeline Code: ${m.computer.timelineCode}.`,
      ],
    },
    {
      id: 'comp-password',
      roomId: 'computer',
      roomTitle: 'Room 5: Main Computer',
      title: 'Password Assembly',
      solved: Boolean(roomState?.computer?.passwordSolved),
      tiers: [
        'Use the Room 4 Mirror Sky Passcode and ask Key Master for the password template order.',
        `Template: ${m.computer.templateLabel}.`,
        `Answer: Passcode ${m.stars.passcode}, Password ${m.computer.expectedPassword}.`,
      ],
    },
    {
      id: 'pod-checklist',
      roomId: 'launchbay',
      roomTitle: 'Room 6: Escape Pod Bay',
      title: 'Pre-Flight Checklist',
      solved: Boolean(roomState?.launchBay?.checklistSolved),
      tiers: [
        'Open your Mission Notebook tab — all 4 checklist facts are saved there from Rooms 1–4!',
        `First Fuse: ${colorName(m.power.firstColor)} · Landmark: ${m.radio.landmark}.`,
        `Answers: ${colorName(m.power.firstColor)} | ${m.radio.landmark} | ${plantName(m.air.mostWaterPlant)} | ${m.stars.mirrorAxis}.`,
      ],
    },
    {
      id: 'pod-launch',
      roomId: 'launchbay',
      roomTitle: 'Room 6: Escape Pod Bay',
      title: 'Synchronized Launch',
      solved: Boolean(roomState?.launchBay?.launched),
      tiers: [
        'Complete the Pre-Flight Checklist to see which badge (Sun/Star/Moon/Comet) is on each floor pad.',
        `Ask Key Master for the exact badge sequence (${m.launchBay.badgeOrder.join(' → ')}).`,
        `Step Order: ${m.launchBay.padOrder.map((p) => p.replace('_', ' ')).join(' → ')}, then press BLAST OFF!`,
      ],
    },
  ];
}
