/**
 * Authoritative state machine & reducer for "The Midnight Will" — Single-Room Detective Case.
 * Unified 36m × 28m Victorian Manor Hall with 4 open areas and 4 Case Pillars (WHO / HOW / WHY / WHERE).
 */

export const HELD_ITEM_LABELS = {
  'uv-flashlight': 'UV Flashlight',
  'jar-foxglove': 'Foxglove Plant Jar',
  'jar-hemlock': 'Hemlock Plant Jar',
  'jar-belladonna': 'Belladonna Plant Jar',
  'bottle-1': 'Unmarked Bottle #1',
  'bottle-2': 'Unmarked Bottle #2',
  'bottle-3': 'Unmarked Bottle #3',
  'bottle-4': 'Unmarked Bottle #4',
  'fireplace-tongs': 'Brass Fireplace Tongs',
  'letter-half-2': 'Charred Letter Half #2',
  'jc-vial': 'Empty Foxglove Vial ("J.C.")',
  'signed-will': 'Signed Will & Exit Key',
};

export const MIDNIGHT_WILL_SECTORS = [
  { id: 'detective', code: 'SW', title: 'Detective Area', act: 1 },
  { id: 'greenhouse', code: 'NW', title: 'Greenhouse', act: 1 },
  { id: 'kitchen', code: 'NE', title: 'Kitchen', act: 1 },
  { id: 'study', code: 'SE', title: 'Study & Fireplace', act: 1 },
];

const VALID_SECTOR_IDS = new Set(['manor-hall', ...MIDNIGHT_WILL_SECTORS.map((s) => s.id)]);

function upsertById(list, entry) {
  const idx = list.findIndex((item) => item.id === entry.id);
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...entry };
  } else {
    list.push(entry);
  }
}

function addClearedSuspect(state, suspectId) {
  if (!state.clearedSuspects.includes(suspectId)) {
    state.clearedSuspects.push(suspectId);
  }
}

function stepDigit(value, delta) {
  return (Number(value || 0) + Number(delta || 0) + 10) % 10;
}

function stepLetter(value, delta) {
  const code = String(value || 'A').toUpperCase().charCodeAt(0) - 65;
  const next = ((code >= 0 && code < 26 ? code : 0) + Number(delta || 0) + 26) % 26;
  return String.fromCharCode(65 + next);
}

function normalizeCode(val) {
  return String(val || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
}

function wrapClockHour(h) {
  let next = Number(h || 12);
  while (next > 12) next -= 12;
  while (next < 1) next += 12;
  return next;
}

function wrapClockMinute(m) {
  let next = Number(m || 0) % 60;
  if (next < 0) next += 60;
  return next;
}

function zoneForItem(itemId) {
  if (!itemId) return 'detective';
  if (itemId.startsWith('jar-')) return 'greenhouse';
  if (itemId.startsWith('bottle-')) return 'kitchen';
  if (itemId === 'fireplace-tongs' || itemId === 'letter-half-2' || itemId === 'jc-vial') return 'study';
  return 'detective';
}

function autoDropHeldUv(next, playerId, dropLoc) {
  if (next.heldItems[playerId] !== 'uv-flashlight') return;
  delete next.heldItems[playerId];
  delete next.uvOnByPlayer[playerId];
  next.droppedItems = (next.droppedItems || []).filter((d) => d.itemId !== 'uv-flashlight');
  const loc =
    dropLoc && typeof dropLoc.x === 'number' && typeof dropLoc.z === 'number'
      ? { roomId: 'manor-hall', x: Number(dropLoc.x.toFixed(2)), z: Number(dropLoc.z.toFixed(2)) }
      : { roomId: 'manor-hall', x: -6.8, z: 5.4 };
  next.droppedItems.push({
    id: `drop-uv-${Date.now().toString(36)}`,
    itemId: 'uv-flashlight',
    ...loc,
  });
}

function solveKitchenPantry(next, mission) {
  next.kitchen.pantrySolved = true;
  next.kitchen.pantryDials = mission.kitchen.pantryCode.split('');
  next.pillars.poison = true;
  addClearedSuspect(next, 'clara');
  upsertById(next.inventory, {
    id: 'tea-log',
    name: 'Kitchen & Tea Log',
    detail: mission.kitchen.teaLog,
  });
  upsertById(next.inventory, {
    id: 'study-matchbook',
    name: 'Study Matchbook & Ash',
    detail: mission.kitchen.matchbook,
  });
  upsertById(next.notebook, {
    id: 'tea-log',
    title: 'Kitchen & Tea Log (Clears Clara)',
    text: mission.kitchen.teaLog,
  });
  upsertById(next.notebook, {
    id: 'study-matchbook',
    title: 'Study Matchbook & Ash',
    text: mission.kitchen.matchbook,
  });
}

export function getPlayerHeldItem(state, playerId) {
  return state?.heldItems?.[playerId] || null;
}

export function isUvActiveForPlayer(state, playerId) {
  return Boolean(state?.heldItems?.[playerId] === 'uv-flashlight' && state?.uvOnByPlayer?.[playerId]);
}

export function getUvHolderId(state) {
  const entries = Object.entries(state?.heldItems || {});
  const found = entries.find(([, itemId]) => itemId === 'uv-flashlight');
  return found ? found[0] : null;
}

export function createInitialMidnightWillState(_mission) {
  return {
    heldItems: {},
    uvOnByPlayer: {},
    uvFlashlightFound: false,
    droppedItems: [],
    pillars: {
      killer: false,
      poison: false,
      motive: false,
      hidingPlace: false,
    },
    clearedSuspects: ['marcus'],
    detective: {
      coronerRead: false,
      safeDigits: [1, 1, 1, 1],
      safeDoorOpen: false,
      safeSolved: false,
    },
    greenhouse: {
      jarsWeighed: [],
      weighedJar: null,
      cabinetDials: [0, 0, 0],
      cabinetSolved: false,
    },
    kitchen: {
      counterScanned: false,
      testedBottles: [],
      activeStoveBottle: null,
      pantryDials: ['A', 'A', 'A', 'A'],
      pantrySolved: false,
    },
    study: {
      letter2Rescued: false,
      letterAssembled: false,
      uvActive: false,
      strongboxDials: [0, 0, 0, 0],
      strongboxSolved: false,
      mantelHour: 12,
      mantelMinute: 0,
      clockSolved: false,
      vialTaken: false,
    },
    inventory: [],
    notebook: [
      {
        id: 'opening-brief',
        title: 'Crime Scene Briefing',
        text: 'Lord Arthur Vance was poisoned around 11:30 PM. All 4 areas of Vance Manor Hall are open from the start: Detective Area (SW), Greenhouse (NW), Kitchen (NE), and Study & Fireplace (SE).',
      },
      {
        id: 'footman-alibi',
        title: "Footman's Statement (Case Board)",
        text: 'Marcus Thorne was locked out on the rain-soaked Terrace during the storm (clears Marcus).',
      },
    ],
  };
}

export function canAccessMidnightWillSector(_state, sectorId) {
  return VALID_SECTOR_IDS.has(sectorId);
}

export const canAccessSector = canAccessMidnightWillSector;

export function reduceMidnightWillAction(state, mission, action) {
  if (!action || typeof action.type !== 'string') {
    return { ok: false, error: 'Invalid action.' };
  }

  const next = structuredClone(state);
  const playerId = action.playerId || 'local';

  switch (action.type) {
    /* ── SHARED ITEM & UV ACTIONS ─────────────────────────────────────────── */
    case 'PICKUP_ITEM': {
      const itemId = String(action.itemId || '');
      if (!HELD_ITEM_LABELS[itemId]) {
        return { ok: false, error: 'Unknown item.' };
      }
      if (itemId === 'uv-flashlight') {
        const currentHolder = getUvHolderId(next);
        if (currentHolder && currentHolder !== playerId) {
          return { ok: false, error: 'A teammate is already carrying the UV Flashlight.' };
        }
        if (currentHolder === playerId) {
          return { ok: true, state: next, sectorId: 'detective', message: 'You are already holding the UV Flashlight.' };
        }
      }
      if (itemId === 'letter-half-2' && !next.study.letter2Rescued) {
        return {
          ok: false,
          error: 'Use the Brass Fireplace Tongs at the Stone Fireplace to rescue Charred Letter Half #2 first.',
        };
      }
      if (itemId === 'jc-vial' && !next.study.clockSolved) {
        return { ok: false, error: 'The Mantel Clock hidden compartment is not open yet.' };
      }

      if (next.heldItems[playerId] === 'uv-flashlight' && itemId !== 'uv-flashlight') {
        autoDropHeldUv(next, playerId, action.dropLoc);
      }

      next.droppedItems = (next.droppedItems || []).filter((d) => {
        if (action.dropId && d.id === action.dropId) return false;
        if (d.itemId === itemId) return false;
        return true;
      });

      next.heldItems[playerId] = itemId;
      if (itemId !== 'uv-flashlight') {
        delete next.uvOnByPlayer[playerId];
      } else {
        next.uvFlashlightFound = true;
        upsertById(next.inventory, {
          id: 'uv-flashlight',
          name: 'UV Flashlight',
          detail: 'Press [U] to toggle the UV beam. Reveals hidden residue on the Kitchen Counter and invisible ink on the Study Desk.',
        });
      }

      return {
        ok: true,
        state: next,
        sectorId: zoneForItem(itemId),
        message: `Picked up ${HELD_ITEM_LABELS[itemId]}.`,
      };
    }

    case 'DROP_ITEM': {
      const held = next.heldItems[playerId];
      if (!held) {
        return { ok: false, error: 'You are not holding an item.' };
      }
      delete next.heldItems[playerId];
      delete next.uvOnByPlayer[playerId];

      const hasValidLoc =
        action.dropLoc &&
        typeof action.dropLoc.x === 'number' &&
        typeof action.dropLoc.z === 'number';

      if (held === 'uv-flashlight' || hasValidLoc) {
        next.droppedItems = (next.droppedItems || []).filter((d) => d.itemId !== held);
        const loc = hasValidLoc
          ? {
              roomId: 'manor-hall',
              x: Number(action.dropLoc.x.toFixed(2)),
              z: Number(action.dropLoc.z.toFixed(2)),
            }
          : { roomId: 'manor-hall', x: -6.8, z: 5.4 };
        next.droppedItems.push({
          id: `drop-${held}-${Date.now().toString(36)}`,
          itemId: held,
          ...loc,
        });
      }

      return {
        ok: true,
        state: next,
        sectorId: zoneForItem(held),
        message: `Dropped ${HELD_ITEM_LABELS[held] || held}.`,
      };
    }

    case 'TOGGLE_UV': {
      if (next.heldItems[playerId] !== 'uv-flashlight') {
        return { ok: false, error: 'Pick up the UV Flashlight in the Detective Area first.' };
      }
      const nextOn = !next.uvOnByPlayer[playerId];
      next.uvOnByPlayer[playerId] = nextOn;

      let extraMsg = '';
      if (nextOn && next.study.letterAssembled && !next.study.uvActive) {
        const hasCoords = typeof action.x === 'number' && typeof action.z === 'number';
        const nearDesk = !hasCoords || Math.hypot(action.x - 9.2, action.z - 6.8) <= 4.8;
        if (nearDesk) {
          next.study.uvActive = true;
          upsertById(next.notebook, {
            id: 'study-uv-clue',
            title: 'Study Desk UV Ink',
            text: mission.study.uvText,
          });
          extraMsg = ` UV ink glows on the Study Desk: "${mission.study.uvText}"`;
        }
      }

      return {
        ok: true,
        state: next,
        sectorId: 'detective',
        message: (nextOn ? 'UV Flashlight beam ON.' : 'UV Flashlight beam OFF.') + extraMsg,
      };
    }

    /* ── AREA 1 (SW): DETECTIVE AREA ──────────────────────────────────────── */
    case 'DET_READ_CORONER': {
      next.detective.coronerRead = true;
      upsertById(next.notebook, {
        id: 'coroner-report',
        title: "Coroner's Report",
        text: mission.detective.coronerReport,
      });
      upsertById(next.inventory, {
        id: 'coroner-report',
        name: "Coroner's Report",
        detail: mission.detective.coronerReport,
      });
      return {
        ok: true,
        state: next,
        sectorId: 'detective',
        message: `Coroner's Report logged: "${mission.detective.coronerReport}"`,
      };
    }

    /* ── AREA 2 (NW): GREENHOUSE ──────────────────────────────────────────── */
    case 'GH_WEIGH_JAR': {
      const held = next.heldItems[playerId];
      const jar =
        mission.greenhouse.jars.find((j) => j.itemId === held) ||
        mission.greenhouse.jars.find((j) => j.id === action.jarId || j.itemId === action.jarId);
      if (!jar) {
        return { ok: false, error: 'Pick up a plant jar from the Greenhouse planters before using the Brass Balance Scale.' };
      }
      if (!next.greenhouse.jarsWeighed.includes(jar.id)) {
        next.greenhouse.jarsWeighed.push(jar.id);
      }
      next.greenhouse.weighedJar = jar.id;
      if (next.heldItems[playerId] === jar.itemId) {
        delete next.heldItems[playerId];
      }
      upsertById(next.notebook, {
        id: `gh-weight-${jar.id}`,
        title: `${jar.name} Scale Weight`,
        text: `Expected ${jar.expected}g − Actual ${jar.actual}g = ${jar.diff}g missing.`,
      });
      return {
        ok: true,
        state: next,
        sectorId: 'greenhouse',
        message: `Weighed ${jar.name} Jar: ${jar.actual}g actual vs ${jar.expected}g expected (${jar.diff}g missing). Jar returned neatly.`,
      };
    }

    case 'GH_CABINET_STEP': {
      if (next.greenhouse.cabinetSolved) {
        return { ok: true, state: next, sectorId: 'greenhouse', message: 'Experiment Cabinet is already open.' };
      }
      const idx = Number(action.index);
      if (idx < 0 || idx > 2) return { ok: false, error: 'Invalid dial index.' };
      next.greenhouse.cabinetDials[idx] = stepDigit(next.greenhouse.cabinetDials[idx], action.delta);
      return { ok: true, state: next, sectorId: 'greenhouse' };
    }

    case 'GH_CABINET_SUBMIT': {
      if (next.greenhouse.cabinetSolved) {
        return { ok: true, state: next, sectorId: 'greenhouse', message: 'Experiment Cabinet is already open.' };
      }
      const code =
        action.code != null ? normalizeCode(action.code) : next.greenhouse.cabinetDials.join('');
      if (code !== mission.greenhouse.cabinetCode) {
        return {
          ok: false,
          error: 'The Experiment Cabinet lock clicks shut. Compute Missing Grams (Expected − Actual) for Foxglove, Hemlock, and Belladonna.',
        };
      }
      next.greenhouse.cabinetSolved = true;
      next.greenhouse.cabinetDials = mission.greenhouse.cabinetCode.split('').map(Number);
      addClearedSuspect(next, 'evelyn');

      upsertById(next.inventory, {
        id: 'gh-twist-note',
        name: 'Greenhouse Twist Note',
        detail: mission.greenhouse.twistNote,
      });
      upsertById(next.inventory, {
        id: 'gardener-log',
        name: "Gardener's Log",
        detail: mission.greenhouse.gardenerLog,
      });
      upsertById(next.inventory, {
        id: 'letter-half-1',
        name: 'Torn Letter Half #1',
        detail: mission.greenhouse.letterHalf1,
      });
      upsertById(next.notebook, {
        id: 'gh-twist-note',
        title: 'Greenhouse Twist Note',
        text: mission.greenhouse.twistNote,
      });
      upsertById(next.notebook, {
        id: 'gardener-log',
        title: "Gardener's Log (Clears Evelyn)",
        text: mission.greenhouse.gardenerLog,
      });
      upsertById(next.notebook, {
        id: 'letter-half-1',
        title: 'Torn Letter Half #1',
        text: `"${mission.greenhouse.letterHalf1}"`,
      });

      return {
        ok: true,
        state: next,
        sectorId: 'greenhouse',
        message: "Experiment Cabinet unlocked (485)! Found Twist Note, Gardener's Log (clears Evelyn), and Torn Letter Half #1.",
      };
    }

    /* ── AREA 3 (NE): KITCHEN ─────────────────────────────────────────────── */
    case 'KIT_SCAN_COUNTER': {
      if (!isUvActiveForPlayer(next, playerId)) {
        return {
          ok: false,
          error: 'The counter looks scrubbed clean under normal light. Hold the UV Flashlight and press [U] to turn the beam ON, then scan.',
        };
      }
      next.kitchen.counterScanned = true;
      upsertById(next.notebook, {
        id: 'kit-uv-trace',
        title: 'Kitchen UV Counter Trace',
        text: mission.kitchen.residueTrail,
      });
      return {
        ok: true,
        state: next,
        sectorId: 'kitchen',
        message: 'UV beam reveals glowing botanical residue and medical glove smudges leading east to the 4 unmarked bottles!',
      };
    }

    case 'KIT_TEST_BOTTLE': {
      const held = next.heldItems[playerId];
      const bottle =
        mission.kitchen.bottles.find((b) => b.itemId === held) ||
        mission.kitchen.bottles.find((b) => b.id === action.bottleId || b.itemId === action.bottleId);
      if (!bottle) {
        return { ok: false, error: 'Pick up one of the 4 unmarked bottles from the Kitchen rack before using the Stove.' };
      }
      if (!next.kitchen.testedBottles.includes(bottle.id)) {
        next.kitchen.testedBottles.push(bottle.id);
      }
      next.kitchen.activeStoveBottle = bottle.id;
      upsertById(next.notebook, {
        id: `kit-test-${bottle.id}`,
        title: `${bottle.label} (${bottle.name})`,
        text: bottle.reaction,
      });
      return {
        ok: true,
        state: next,
        sectorId: 'kitchen',
        message: `Stove Test — ${bottle.label}: ${bottle.reaction}`,
      };
    }

    case 'KIT_SLOT_BOTTLE': {
      if (next.kitchen.pantrySolved) {
        return { ok: true, state: next, sectorId: 'kitchen', message: 'Kitchen Pantry Lockbox is already open.' };
      }
      const held = next.heldItems[playerId];
      const bottle =
        (action.bottleId &&
          mission.kitchen.bottles.find((b) => b.id === action.bottleId || b.itemId === action.bottleId)) ||
        mission.kitchen.bottles.find((b) => b.itemId === held);
      if (!bottle) {
        return { ok: false, error: 'Hold an unmarked bottle to test in the Pantry Lockbox slot, or enter its 4-letter base code.' };
      }
      if (!bottle.isPoison) {
        return {
          ok: false,
          error: `${bottle.label} (${bottle.name}) does not unlock the Pantry Lockbox. Compare the stove test reactions with the Coroner's Report.`,
        };
      }
      if (next.heldItems[playerId] === bottle.itemId) {
        delete next.heldItems[playerId];
      }
      solveKitchenPantry(next, mission);
      return {
        ok: true,
        state: next,
        sectorId: 'kitchen',
        message: 'Bottle #4 (Foxglove / DIGI) unlocked the Kitchen Pantry Lockbox! Poison proven, Clara cleared, and Tea Log (11:15 PM) & Study Matchbook recovered.',
      };
    }

    case 'KIT_PANTRY_STEP': {
      if (next.kitchen.pantrySolved) {
        return { ok: true, state: next, sectorId: 'kitchen', message: 'Kitchen Pantry Lockbox is already open.' };
      }
      const idx = Number(action.index);
      if (idx < 0 || idx > 3) return { ok: false, error: 'Invalid dial index.' };
      next.kitchen.pantryDials[idx] = stepLetter(next.kitchen.pantryDials[idx], action.delta);
      return { ok: true, state: next, sectorId: 'kitchen' };
    }

    case 'KIT_PANTRY_SUBMIT': {
      if (next.kitchen.pantrySolved) {
        return { ok: true, state: next, sectorId: 'kitchen', message: 'Kitchen Pantry Lockbox is already open.' };
      }
      const code =
        action.code != null ? normalizeCode(action.code) : next.kitchen.pantryDials.join('');
      if (code !== mission.kitchen.pantryCode) {
        return {
          ok: false,
          error: "The Kitchen Pantry Lockbox stays shut. Enter the 4-letter base stamp of the bottle matching the Coroner's Report.",
        };
      }
      solveKitchenPantry(next, mission);
      return {
        ok: true,
        state: next,
        sectorId: 'kitchen',
        message: 'Kitchen Pantry Lockbox unlocked (DIGI)! Poison proven (Foxglove), Clara cleared, and Tea Log (11:15 PM) & Study Matchbook recovered.',
      };
    }

    /* ── AREA 4 (SE): STUDY & FIREPLACE ───────────────────────────────────── */
    case 'STUDY_RESCUE_LETTER2': {
      if (next.study.letter2Rescued) {
        if (!next.study.letterAssembled && next.heldItems[playerId] !== 'letter-half-2') {
          if (next.heldItems[playerId] === 'uv-flashlight') {
            autoDropHeldUv(next, playerId, action.dropLoc);
          }
          next.heldItems[playerId] = 'letter-half-2';
          return {
            ok: true,
            state: next,
            sectorId: 'study',
            message: 'Picked up Charred Letter Half #2. Carry it to the Study Desk.',
          };
        }
        return { ok: true, state: next, sectorId: 'study', message: 'Charred Letter Half #2 has already been rescued from the fireplace.' };
      }
      if (next.heldItems[playerId] !== 'fireplace-tongs') {
        return {
          ok: false,
          error: 'The fireplace embers are glowing hot! Pick up the Brass Fireplace Tongs beside the hearth first.',
        };
      }
      next.study.letter2Rescued = true;
      next.heldItems[playerId] = 'letter-half-2';
      upsertById(next.inventory, {
        id: 'letter-half-2',
        name: 'Charred Letter Half #2',
        detail: mission.study.letterHalf2,
      });
      upsertById(next.notebook, {
        id: 'letter-half-2',
        title: 'Charred Letter Half #2',
        text: `"${mission.study.letterHalf2}"`,
      });
      return {
        ok: true,
        state: next,
        sectorId: 'study',
        message: 'Used Brass Tongs to rescue Charred Letter Half #2 from the embers! Lay it on the Study Desk.',
      };
    }

    case 'STUDY_ASSEMBLE_LETTER': {
      if (next.study.letterAssembled) {
        return { ok: true, state: next, sectorId: 'study', message: 'The torn letter is already assembled on the Study Desk.' };
      }
      if (next.heldItems[playerId] !== 'letter-half-2' && !next.study.letter2Rescued) {
        return {
          ok: false,
          error: 'Rescue Charred Letter Half #2 from the Study Fireplace embers first.',
        };
      }
      next.study.letter2Rescued = true;
      next.study.letterAssembled = true;
      if (next.heldItems[playerId] === 'letter-half-2') {
        delete next.heldItems[playerId];
      }
      next.droppedItems = (next.droppedItems || []).filter((d) => d.itemId !== 'letter-half-2');
      upsertById(next.notebook, {
        id: 'assembled-letter',
        title: 'Reassembled Motive Letter',
        text: `"${mission.greenhouse.letterHalf1} ${mission.study.letterHalf2}"`,
      });
      return {
        ok: true,
        state: next,
        sectorId: 'study',
        message: 'Charred Letter Half #2 laid beside Letter Half #1 on the Study Desk! Shine the UV Flashlight ([U]) to reveal hidden ink.',
      };
    }

    case 'STUDY_TOGGLE_UV': {
      if (!next.uvFlashlightFound && next.heldItems[playerId] !== 'uv-flashlight') {
        return { ok: false, error: 'Find the UV Flashlight in the Detective Area first.' };
      }
      next.study.uvActive = !next.study.uvActive;
      if (next.study.uvActive) {
        upsertById(next.notebook, {
          id: 'study-uv-clue',
          title: 'Study Desk UV Ink',
          text: mission.study.uvText,
        });
      }
      return {
        ok: true,
        state: next,
        sectorId: 'study',
        message: next.study.uvActive
          ? `UV light reveals hidden ink on the Study Desk: "${mission.study.uvText}"`
          : 'UV inspection lowered at the Study Desk.',
      };
    }

    case 'STUDY_STRONGBOX_STEP': {
      if (next.study.strongboxSolved) {
        return { ok: true, state: next, sectorId: 'study', message: 'Study Strongbox is already open.' };
      }
      const idx = Number(action.index);
      if (idx < 0 || idx > 3) return { ok: false, error: 'Invalid dial index.' };
      next.study.strongboxDials[idx] = stepDigit(next.study.strongboxDials[idx], action.delta);
      return { ok: true, state: next, sectorId: 'study' };
    }

    case 'STUDY_STRONGBOX_SUBMIT': {
      if (next.study.strongboxSolved) {
        return { ok: true, state: next, sectorId: 'study', message: 'Study Strongbox is already open.' };
      }
      const code =
        action.code != null ? normalizeCode(action.code) : next.study.strongboxDials.join('');
      if (code !== mission.study.strongboxCode) {
        return {
          ok: false,
          error: 'The Study Strongbox stays locked. Check the Cayman Account number on the reassembled letter.',
        };
      }
      next.study.strongboxSolved = true;
      next.study.strongboxDials = mission.study.strongboxCode.split('').map(Number);
      next.pillars.motive = true;
      upsertById(next.inventory, {
        id: 'clockmaker-tag',
        name: "Clockmaker's Tag",
        detail: mission.study.clockTag,
      });
      upsertById(next.notebook, {
        id: 'clockmaker-tag',
        title: "Clockmaker's Tag",
        text: mission.study.clockTag,
      });
      return {
        ok: true,
        state: next,
        sectorId: 'study',
        message: `Study Strongbox unlocked (8841)! Motive proven (Embezzlement) and Clockmaker's Tag recovered.`,
      };
    }

    case 'STUDY_CLOCK_ADJUST': {
      if (next.study.clockSolved) {
        return { ok: true, state: next, sectorId: 'study', message: 'Mantel Clock hidden compartment is already open.' };
      }
      if (action.field === 'hour') {
        next.study.mantelHour = wrapClockHour(next.study.mantelHour + Number(action.delta || 0));
      } else if (action.field === 'minute') {
        next.study.mantelMinute = wrapClockMinute(next.study.mantelMinute + Number(action.delta || 0));
      }
      if (action.hourDelta) {
        next.study.mantelHour = wrapClockHour(next.study.mantelHour + Number(action.hourDelta));
      }
      if (action.minuteDelta) {
        next.study.mantelMinute = wrapClockMinute(next.study.mantelMinute + Number(action.minuteDelta));
      }
      return { ok: true, state: next, sectorId: 'study' };
    }

    case 'STUDY_CLOCK_SUBMIT': {
      if (next.study.clockSolved) {
        return { ok: true, state: next, sectorId: 'study', message: 'Mantel Clock hidden compartment is already open.' };
      }
      if (action.hour != null) next.study.mantelHour = wrapClockHour(action.hour);
      if (action.minute != null) next.study.mantelMinute = wrapClockMinute(action.minute);
      const target = mission.study.mantelTarget;
      if (next.study.mantelHour !== target.hour || next.study.mantelMinute !== target.minute) {
        return {
          ok: false,
          error: "The Mantel Clock chimes, but the hidden drawer stays shut. Combine the Kitchen's 11:15 PM tea time with the Clockmaker's Tag (5 min FAST).",
        };
      }
      next.study.clockSolved = true;
      upsertById(next.notebook, {
        id: 'mantel-clock-open',
        title: 'Mantel Clock Compartment Opened (11:20)',
        text: 'A hidden brass drawer popped open inside the Study Mantel Clock, revealing an empty glass vial!',
      });
      return {
        ok: true,
        state: next,
        sectorId: 'study',
        message: 'CLICK! At 11:20 the Mantel Clock hidden compartment pops open—press [E] to pick up the Empty Foxglove Vial!',
      };
    }

    case 'STUDY_TAKE_VIAL': {
      if (!next.study.clockSolved) {
        return { ok: false, error: 'Set the Fast Mantel Clock to the right time to open its hidden compartment first.' };
      }
      if (next.study.vialTaken) {
        return { ok: true, state: next, sectorId: 'study', message: 'Empty Foxglove Vial ("J.C.") is already logged in the Case File.' };
      }
      if (next.heldItems[playerId] === 'uv-flashlight') {
        autoDropHeldUv(next, playerId, action.dropLoc);
      }
      next.study.vialTaken = true;
      next.pillars.killer = true;
      next.pillars.hidingPlace = true;
      next.heldItems[playerId] = 'jc-vial';
      upsertById(next.inventory, {
        id: 'jc-vial',
        name: 'Empty Foxglove Vial ("J.C.")',
        detail: mission.study.vialEngraving,
      });
      upsertById(next.notebook, {
        id: 'jc-vial',
        title: 'Empty Foxglove Vial ("J.C.")',
        text: `${mission.study.vialEngraving} The brass cover on the Final Will Safe in the Detective Area has released!`,
      });
      return {
        ok: true,
        state: next,
        sectorId: 'study',
        message: 'Recovered Empty Foxglove Vial ("J.C.")! Killer (Dr. Croft) & Hiding Place (Mantel Clock) proven—the Final Will Safe in the Detective Area is ready!',
      };
    }

    /* ── AREA 1 (SW): FINAL WILL SAFE FINALE ──────────────────────────────── */
    case 'CASE_SAFE_SET': {
      if (next.detective.safeDoorOpen || next.detective.safeSolved) {
        return { ok: true, state: next, sectorId: 'detective', message: 'The Final Will Safe is already open.' };
      }
      const idx = Number(action.index);
      const digit = Number(action.digit);
      if (idx < 0 || idx > 3 || digit < 1 || digit > 4) {
        return { ok: false, error: 'Invalid safe dial selection.' };
      }
      next.detective.safeDigits[idx] = digit;
      return { ok: true, state: next, sectorId: 'detective' };
    }

    case 'CASE_SAFE_SUBMIT': {
      if (next.detective.safeDoorOpen) {
        return { ok: true, state: next, sectorId: 'detective', message: 'The Final Will Safe is already open.' };
      }
      if (!next.study.vialTaken) {
        return {
          ok: false,
          error: 'The brass security cover over the Final Will Safe is still latched. Recover the hidden vial from the Study Mantel Clock first.',
        };
      }
      const code =
        action.code != null ? normalizeCode(action.code) : next.detective.safeDigits.join('');
      if (code !== mission.detective.safeCode) {
        return {
          ok: false,
          error: 'The safe wheel refuses to turn. Check all 4 Case Pillars: WHO (Killer), HOW (Poison), WHY (Motive), WHERE (Hiding Place).',
        };
      }
      next.detective.safeDoorOpen = true;
      next.detective.safeDigits = mission.detective.safeCode.split('').map(Number);
      upsertById(next.notebook, {
        id: 'safe-opened',
        title: 'Final Will Safe Opened (2314)',
        text: 'Verdict confirmed: Dr. Julian Croft (2) · Foxglove (3) · Embezzlement (1) · Mantel Clock (4). Grab the Signed Will & Exit Key!',
      });
      return {
        ok: true,
        state: next,
        sectorId: 'detective',
        message: 'CLANK! Verdict 2314 confirmed—the Final Will Safe swings open! Grab the Signed Will & Exit Key to close the case.',
      };
    }

    case 'CASE_GRAB_WILL': {
      if (!next.detective.safeDoorOpen) {
        return { ok: false, error: 'Unlock the Final Will Safe (2314) before taking the Signed Will.' };
      }
      if (next.detective.safeSolved) {
        return { ok: true, state: next, sectorId: 'detective', victory: true, message: 'Case already closed!' };
      }
      next.detective.safeSolved = true;
      next.heldItems[playerId] = 'signed-will';
      upsertById(next.inventory, {
        id: 'signed-will',
        name: 'Signed Will & Exit Key',
        detail: 'Lord Arthur Vance’s true will—Dr. Julian Croft exposed!',
      });
      return {
        ok: true,
        state: next,
        sectorId: 'detective',
        victory: true,
        message: 'Signed Will & Exit Key secured! Case closed — Dr. Julian Croft is exposed!',
      };
    }

    default:
      return { ok: false, error: `Unknown Midnight Will action: ${action.type}` };
  }
}

export function getMidnightWillHints(state, mission) {
  return [
    {
      id: 'gh-scale',
      roomId: 'greenhouse',
      roomTitle: 'Area 2 · Greenhouse',
      title: 'Missing Plant Weights (Experiment Cabinet)',
      solved: Boolean(state.greenhouse.cabinetSolved),
      tiers: [
        'Pick up the 3 glowing plant jars around the Greenhouse planters (Foxglove, Hemlock, Belladonna) and weigh each on the Brass Balance Scale.',
        'Compare each jar’s actual scale weight against the expected weights on Vance’s Experiment Clipboard: Missing = Expected − Actual.',
        `Foxglove (150−146=4), Hemlock (200−192=8), Belladonna (110−105=5) → enter ${mission.greenhouse.cabinetCode} on the Experiment Cabinet.`,
      ],
    },
    {
      id: 'kit-counter',
      roomId: 'kitchen',
      roomTitle: 'Area 3 · Kitchen',
      title: 'UV Counter Cleanup Trace',
      solved: Boolean(state.kitchen.counterScanned),
      tiers: [
        'The Kitchen Counter was scrubbed clean—ordinary light hides what was spilled near the sink.',
        'Pick up the UV Flashlight from the Detective Area, press [U] to switch the beam ON, then press [E] at the Scrubbed Kitchen Counter.',
        'With the UV beam ON, scan the Kitchen Counter to reveal the botanical residue trail and medical glove smudges leading to the 4 unmarked bottles.',
      ],
    },
    {
      id: 'kit-pantry',
      roomId: 'kitchen',
      roomTitle: 'Area 3 · Kitchen',
      title: 'Stove Brew Test & Pantry Lockbox',
      solved: Boolean(state.kitchen.pantrySolved),
      tiers: [
        'Pick up each of the 4 unmarked bottles on the East Kitchen rack and heat them on the Kitchen Stove to record their reactions.',
        'Match the stove reaction to the Coroner’s Report from the Detective Area ("clear, odorless poison").',
        `Unmarked Bottle #4 (Foxglove / Digitalis) stays crystal clear & odorless. Slot Bottle #4 at the Pantry Lockbox or enter ${mission.kitchen.pantryCode}.`,
      ],
    },
    {
      id: 'study-desk',
      roomId: 'study',
      roomTitle: 'Area 4 · Study & Fireplace',
      title: 'Fireplace Tongs & Burned Motive Letter',
      solved: Boolean(state.study.strongboxSolved),
      tiers: [
        'Grab the Brass Fireplace Tongs beside the Study hearth to rescue Charred Letter Half #2 from the embers, then lay it on the Study Desk.',
        'Shine the UV Flashlight ([U]) over the assembled letter on the Study Desk to reveal the Study Strongbox account number.',
        `Enter ${mission.study.strongboxCode} (Cayman Account #8841) on the Study Strongbox to prove Motive and get the Clockmaker’s Tag.`,
      ],
    },
    {
      id: 'study-clock',
      roomId: 'study',
      roomTitle: 'Area 4 · Study & Fireplace',
      title: 'Fast Mantel Clock & Hidden Vial',
      solved: Boolean(state.study.vialTaken),
      tiers: [
        'You need two clues: Vance’s nightly tea time from the Kitchen & Tea Log, and the offset on the Clockmaker’s Tag from the Study Strongbox.',
        'The tea tray was carried to the Study at 11:15 PM, and the Mantel Clock runs 5 minutes FAST (Displayed = True Time + 5 min).',
        'Set the Study Mantel Clock to 11:20 and press Check Time, then press [E] to take the Empty Foxglove Vial ("J.C.") from the open drawer.',
      ],
    },
    {
      id: 'det-safe',
      roomId: 'detective',
      roomTitle: 'Area 1 · Detective Area',
      title: 'Final Will Safe Verdict',
      solved: Boolean(state.detective.safeSolved),
      tiers: [
        'First recover the Empty "J.C." Vial from the Study Mantel Clock to release the safe’s brass cover, then review all 4 Case Pillars (WHO, HOW, WHY, WHERE).',
        'Match each proven pillar to its option number on the Final Will Safe: Killer = Dr. Croft (2), Poison = Foxglove (3), Motive = Embezzlement (1), Hiding Place = Mantel Clock (4).',
        `Dial ${mission.detective.safeCode} on the Final Will Safe, spin the wheel, and press [E] on the Signed Will & Exit Key to win!`,
      ],
    },
  ];
}
