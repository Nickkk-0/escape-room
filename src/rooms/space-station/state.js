/**
 * Space Station: Helios-9 pure state machine (Simplified Plain-English Edition).
 */

import { isComputerUnlocked, isPodBayUnlocked, LAUNCH_PADS } from '../../engine3d/stationMap.js';

export const SPACE_STATION_SECTORS = [
  { id: 'main-hall', code: 'HUB', title: 'Main Hall', act: 0 },
  { id: 'power', code: '1', title: 'Power Room', act: 1 },
  { id: 'radio', code: '2', title: 'Radio Room', act: 1 },
  { id: 'air', code: '3', title: 'Air & Garden', act: 1 },
  { id: 'stars', code: '4', title: 'Star Room', act: 1 },
  { id: 'computer', code: '5', title: 'Main Computer', act: 2 },
  { id: 'launchbay', code: '6', title: 'Escape Pod Bay', act: 3 },
];

export const POD_PAD_WINDOW_MS = 15000;

export function createInitialSpaceStationState() {
  return {
    power: {
      wires: ['RED', 'BLUE', 'GREEN', 'YELLOW'],
      breaker: 'DOWN',
      solved: false,
    },
    radio: {
      speed: 2,
      height: 2,
      waveSolved: false,
      wordSolved: false,
    },
    air: {
      cool: 2,
      mist: 2,
      warm: 2,
      filterColor: 'Blue',
      solved: false,
    },
    stars: {
      selectedStars: [],
      starsSolved: false,
    },
    computer: {
      codeSolved: false,
      switches: [0, 0, 0, 0],
      solved: false,
    },
    launchBay: {
      codeSolved: false,
      pads: {
        PAD_1: null,
        PAD_2: null,
        PAD_3: null,
        PAD_4: null,
      },
      windowStartedAt: null,
      launched: false,
    },
  };
}

export function isPowerRoomSolved(roomState) {
  return Boolean(roomState.power.solved);
}

export function isRadioRoomSolved(roomState) {
  return Boolean(roomState.radio.waveSolved && roomState.radio.wordSolved);
}

export function isAirRoomSolved(roomState) {
  return Boolean(roomState.air.solved);
}

export function isStarRoomSolved(roomState) {
  return Boolean(roomState.stars.starsSolved);
}

export function areAllFourWingsSolved(roomState) {
  return isComputerUnlocked(roomState);
}

export function isLaunchBayUnlocked(roomState) {
  return isPodBayUnlocked(roomState);
}

export function areAllLaunchPadsLit(roomState) {
  return LAUNCH_PADS.every((p) => Boolean(roomState.launchBay.pads[p.id]));
}

export function canAccessSector(roomState, sectorId) {
  if (sectorId === 'computer') return areAllFourWingsSolved(roomState);
  if (sectorId === 'launchbay') return isLaunchBayUnlocked(roomState);
  return true;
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
          pads: { PAD_1: null, PAD_2: null, PAD_3: null, PAD_4: null },
        },
      },
      log: '15-second Escape Pod timer reset! Step onto all 4 pads again.',
    };
  }
  return { changed: false, roomState };
}

export function reduceSpaceStationAction(roomState, action, mission, context = {}) {
  const now = context.now || Date.now();
  const playerName = context.playerName || 'Crew';
  const next = structuredClone(roomState);

  switch (action.type) {
    // --- ROOM 1: POWER ROOM ---
    case 'POWER_SET_WIRE': {
      if (next.power.solved) return { roomState };
      const idx = Number(action.slotIndex);
      if (idx < 0 || idx > 3) return { roomState };
      const prev = next.power.wires[idx];
      const oldIdx = next.power.wires.indexOf(action.colorId);
      if (oldIdx !== -1 && oldIdx !== idx) {
        next.power.wires[oldIdx] = prev;
      }
      next.power.wires[idx] = action.colorId;
      return { roomState: next, sound: 'click' };
    }

    case 'POWER_TOGGLE_BREAKER': {
      if (next.power.solved) return { roomState };
      next.power.breaker = next.power.breaker === 'UP' ? 'DOWN' : 'UP';
      return { roomState: next, sound: 'click' };
    }

    case 'POWER_SUBMIT': {
      if (next.power.solved) return { roomState };
      const wireOk = next.power.wires.every((w, i) => w === mission.power.targetWires[i]);
      const breakerOk = next.power.breaker === mission.power.targetBreaker;
      if (wireOk && breakerOk) {
        next.power.solved = true;
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'power',
          solvedSubsystem: 'Power Room',
          logs: [`Power Room fixed! Power Code is ${mission.power.rewardCode}.`],
          toast: { tone: 'teal', text: `Power Room fixed! Code: ${mission.power.rewardCode}` },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Wires or breaker switch do not match the clue!' },
      };
    }

    // --- ROOM 2: RADIO ROOM ---
    case 'RADIO_SET_WAVE': {
      if (next.radio.waveSolved) return { roomState };
      if (action.speed !== undefined) next.radio.speed = Math.min(5, Math.max(1, Number(action.speed)));
      if (action.height !== undefined) next.radio.height = Math.min(5, Math.max(1, Number(action.height)));
      return { roomState: next };
    }

    case 'RADIO_SUBMIT_WAVE': {
      if (next.radio.waveSolved) return { roomState };
      if (next.radio.speed === mission.radio.targetSpeed && next.radio.height === mission.radio.targetHeight) {
        next.radio.waveSolved = true;
        const done = isRadioRoomSolved(next);
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'radio',
          solvedSubsystem: done ? 'Radio Room' : undefined,
          logs: [done ? `Radio Room fixed! Radio Code is ${mission.radio.rewardCode}.` : 'Radio wave matched!'],
          toast: { tone: 'teal', text: done ? `Radio Room fixed! Code: ${mission.radio.rewardCode}` : 'Wave locked!' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Wave does not match! Check Speed and Height on Radio Helper card.' },
      };
    }

    case 'RADIO_SUBMIT_WORD': {
      if (next.radio.wordSolved) return { roomState };
      const word = String(action.word || '').trim().toUpperCase();
      const pin = String(action.pin || '').trim();
      if (word === mission.radio.rescueWord && pin === mission.radio.pin) {
        next.radio.wordSolved = true;
        const done = isRadioRoomSolved(next);
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'radio',
          solvedSubsystem: done ? 'Radio Room' : undefined,
          logs: [done ? `Radio Room fixed! Radio Code is ${mission.radio.rewardCode}.` : 'Rescue message sent!'],
          toast: { tone: 'teal', text: done ? `Radio Room fixed! Code: ${mission.radio.rewardCode}` : 'Rescue word sent!' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Wrong rescue word or PIN!' },
      };
    }

    // --- ROOM 3: AIR & GARDEN ---
    case 'AIR_ADJUST_TANK': {
      if (next.air.solved) return { roomState };
      const tank = action.tank;
      if (!['cool', 'mist', 'warm'].includes(tank)) return { roomState };
      next.air[tank] = Math.min(5, Math.max(1, next.air[tank] + Number(action.delta || 0)));
      return { roomState: next, sound: 'click' };
    }

    case 'AIR_SET_FILTER': {
      if (next.air.solved) return { roomState };
      next.air.filterColor = String(action.filterColor || 'Blue');
      return { roomState: next, sound: 'click' };
    }

    case 'AIR_SUBMIT': {
      if (next.air.solved) return { roomState };
      const t = mission.air.targetLevels;
      if (
        next.air.cool === t.cool &&
        next.air.mist === t.mist &&
        next.air.warm === t.warm &&
        next.air.filterColor === mission.air.targetFilter
      ) {
        next.air.solved = true;
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'air',
          solvedSubsystem: 'Air & Garden Room',
          logs: [`Air & Garden fixed! Air Code is ${mission.air.rewardCode}.`],
          toast: { tone: 'teal', text: `Air & Garden fixed! Code: ${mission.air.rewardCode}` },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Air bars or filter color do not match the Plant Sign clues!' },
      };
    }

    // --- ROOM 4: STAR ROOM ---
    case 'STAR_TOGGLE': {
      if (next.stars.starsSolved) return { roomState };
      const sid = String(action.starId || '');
      const idx = next.stars.selectedStars.indexOf(sid);
      if (idx !== -1) {
        next.stars.selectedStars.splice(idx, 1);
      } else if (next.stars.selectedStars.length < 3) {
        next.stars.selectedStars.push(sid);
      }
      return { roomState: next, sound: 'click' };
    }

    case 'STAR_SUBMIT': {
      if (next.stars.starsSolved) return { roomState };
      const picked = [...next.stars.selectedStars].sort();
      const ok = picked.length === 3 && picked.every((s, i) => s === mission.stars.targetStars[i]);
      if (ok) {
        next.stars.starsSolved = true;
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'stars',
          solvedSubsystem: 'Star Room',
          logs: [`Star Room fixed! Star Code is ${mission.stars.rewardCode}.`],
          toast: { tone: 'teal', text: `Star Room fixed! Code: ${mission.stars.rewardCode}` },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Those 3 stars do not match Star Watcher + Tech Helper!' },
      };
    }

    // --- ROOM 5: MAIN COMPUTER ---
    case 'COMP_SUBMIT_CODE': {
      if (!areAllFourWingsSolved(next) || next.computer.codeSolved) return { roomState };
      const entered = String(action.code || '').replace(/[^0-9]/g, '');
      const expected = mission.computer.combinedCode.replace(/[^0-9]/g, '');
      if (entered === expected) {
        next.computer.codeSolved = true;
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'computer',
          logs: ['4-Room Code accepted! Now flip switches A–D to turn all 3 lights green.'],
          toast: { tone: 'teal', text: 'Code accepted! Flip Switches A–D now.' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Wrong order! Check Key Master card for the 4-room order.' },
      };
    }

    case 'COMP_TOGGLE_SWITCH': {
      if (!next.computer.codeSolved || next.computer.solved) return { roomState };
      const idx = Number(action.index);
      if (idx < 0 || idx > 3) return { roomState };
      next.computer.switches[idx] = next.computer.switches[idx] ? 0 : 1;
      return { roomState: next, sound: 'click' };
    }

    case 'COMP_SUBMIT_SWITCHES': {
      if (!next.computer.codeSolved || next.computer.solved) return { roomState };
      const sol = mission.computer.switchesPuzzle.solution;
      if (next.computer.switches.every((v, i) => v === sol[i])) {
        next.computer.solved = true;
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'computer',
          solvedSubsystem: 'Main Computer',
          logs: ['Main Computer unlocked! The North door to the Escape Pod Bay just slid open!'],
          toast: { tone: 'teal', text: 'Escape Pod Bay door is now OPEN!' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Make all 3 lights GREEN AND follow Key Master extra rule!' },
      };
    }

    // --- ROOM 6: ESCAPE POD BAY ---
    case 'POD_SUBMIT_WORD': {
      if (!isLaunchBayUnlocked(next) || next.launchBay.codeSolved) return { roomState };
      const word = String(action.word || '').trim().toUpperCase();
      if (word === mission.launchBay.launchWord) {
        next.launchBay.codeSolved = true;
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'launchbay',
          logs: ['Launch Pads powered up! Step onto all 4 glowing pads within 15 seconds!'],
          toast: { tone: 'teal', text: 'Launch Pads ready! Step on all 4 pads within 15s!' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Wrong Launch Word! Ask Key Master.' },
      };
    }

    case 'POD_ACTIVATE_PAD': {
      if (!next.launchBay.codeSolved || next.launchBay.launched) return { roomState };
      const padId = String(action.padId || '');
      if (!LAUNCH_PADS.some((p) => p.id === padId)) return { roomState };

      if (next.launchBay.windowStartedAt && now - next.launchBay.windowStartedAt >= POD_PAD_WINDOW_MS) {
        next.launchBay.pads = { PAD_1: null, PAD_2: null, PAD_3: null, PAD_4: null };
        next.launchBay.windowStartedAt = null;
      }

      if (next.launchBay.pads[padId]) {
        return { roomState };
      }

      if (!next.launchBay.windowStartedAt) {
        next.launchBay.windowStartedAt = now;
      }
      next.launchBay.pads[padId] = { by: playerName, at: now };

      const allLit = LAUNCH_PADS.every((p) => Boolean(next.launchBay.pads[p.id]));
      return {
        roomState: next,
        sound: allLit ? 'success' : 'key',
        sectorId: 'launchbay',
        logs: allLit
          ? ['All 4 Launch Pads are GREEN! Open Launch Console and press BLAST OFF!']
          : [`${playerName} lit up ${padId.replace('_', ' ')}!`],
        toast: allLit ? { tone: 'teal', text: 'All 4 Pads GREEN! Press BLAST OFF!' } : undefined,
      };
    }

    case 'POD_LAUNCH': {
      if (!next.launchBay.codeSolved || !areAllLaunchPadsLit(next)) {
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'crimson', text: 'Light up all 4 Escape Pod floor pads first!' },
        };
      }
      next.launchBay.launched = true;
      return {
        roomState: next,
        victory: true,
        sound: 'launch',
        sectorId: 'launchbay',
        solvedSubsystem: 'Escape Pod Blast Off',
        logs: ['BLAST OFF! The crew escaped Space Station Helios-9!'],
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
      id: 'Power Room (West)',
      solved: isPowerRoomSolved(roomState),
      tiers: [
        `Look at the yellow wall sign in the Power Room (${m.power.patternName}).`,
        `Mechanic has the 4 wire colors for ${m.power.patternName}, and Star Watcher has the breaker direction (${m.power.targetBreaker}).`,
        `Answer: Wires [${m.power.targetWires.join(', ')}], Breaker ${m.power.targetBreaker}.`,
      ],
    },
    {
      id: 'Radio Room (East)',
      solved: isRadioRoomSolved(roomState),
      tiers: [
        `Look at the blue wall sign in the Radio Room: Channel ${m.radio.channelName}, Icons ${m.radio.iconBurst}.`,
        `Radio Helper knows Speed (${m.radio.targetSpeed}), Height (${m.radio.targetHeight}), and Rescue Word (${m.radio.rescueWord}). Plant Keeper knows the PIN (${m.radio.pin}).`,
        `Answer: Speed ${m.radio.targetSpeed}, Height ${m.radio.targetHeight}, Word ${m.radio.rescueWord}, PIN ${m.radio.pin}.`,
      ],
    },
    {
      id: 'Air & Garden Room (South-West)',
      solved: isAirRoomSolved(roomState),
      tiers: [
        `Look at the green wall sign in the Air & Garden Room: ${m.air.plantIcon}.`,
        `Plant Keeper has the 3 tank numbers for ${m.air.plantIcon}, and Mechanic has the Filter Color (${m.air.targetFilter}).`,
        `Answer: Cool ${m.air.targetLevels.cool}, Mist ${m.air.targetLevels.mist}, Warm ${m.air.targetLevels.warm}, Filter ${m.air.targetFilter}.`,
      ],
    },
    {
      id: 'Star Room (South-East)',
      solved: isStarRoomSolved(roomState),
      tiers: [
        `Look at the teal wall sign in the Star Room: ${m.stars.mapColor}.`,
        `Star Watcher has 2 Main Stars and Tech Helper has 1 Bonus Star for ${m.stars.mapColor}.`,
        `Answer: Click stars ${m.stars.targetStars.join(', ')}.`,
      ],
    },
    {
      id: 'Main Computer Room (North)',
      solved: Boolean(roomState.computer.solved),
      tiers: [
        `Fix all 4 side rooms first so the North door slides open.`,
        `Key Master has the 4-room code order (${m.computer.codeOrder.join(' → ')}) and the extra switch rule (${m.computer.switchesPuzzle.extraRuleLabel}).`,
        `Answer: Code ${m.computer.combinedCode}, Switches [${m.computer.switchesPuzzle.solution.map((v) => (v ? 'ON' : 'OFF')).join(', ')}].`,
      ],
    },
    {
      id: 'Escape Pod Bay (Far North)',
      solved: Boolean(roomState.launchBay.launched),
      tiers: [
        `Walk north after unlocking the Main Computer.`,
        `Enter Key Master's Launch Word (${m.launchBay.launchWord}), then walk across all 4 glowing floor pads in 15 seconds (or tap them in the Launch Console).`,
        `Launch Word: ${m.launchBay.launchWord}.`,
      ],
    },
  ];
}
