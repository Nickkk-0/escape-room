/**
 * State Machine, Held 3D Item System, Moonlight Mirror Raycaster,
 * Auto-Updating Case File Notebook, and 12 Progressive 3-Tier Hints for "The Midnight Will".
 */

import {
  computeMoonlightBeam,
  isRoomUnlocked,
  MANOR_ROOMS,
  MIRROR_DIR_LABELS,
  MIRROR_NORMALS,
} from '../../engine3d/manorMap.js';

export { computeMoonlightBeam, MIRROR_DIR_LABELS, MIRROR_NORMALS };

export const MIDNIGHT_WILL_SECTORS = MANOR_ROOMS.map((r) => ({
  id: r.id,
  code: String(r.index),
  title: r.name,
  act: r.index <= 2 ? 1 : r.index === 3 ? 2 : 3,
}));

export const HELD_ITEM_LABELS = {
  'uv-flashlight': 'UV Flashlight',
  'pendulum-key': 'Pendulum Key & Weight',
  'jar-foxglove': 'Foxglove Poison Jar',
  'jar-hemlock': 'Hemlock Poison Jar',
  'jar-belladonna': 'Belladonna Poison Jar',
  'library-key': 'Brass Library Key',
  'vial-1': 'Unlabeled Vial #1',
  'vial-2': 'Unlabeled Vial #2',
  'vial-3': 'Unlabeled Vial #3',
  'vial-4': 'Unlabeled Vial #4',
  'book-gold': 'Gold Book (Vance Horology)',
  'book-emerald': 'Emerald Book (Conservatory Ledger)',
  'fireplace-tongs': 'Brass Fireplace Tongs',
  'audit-frag-2': 'Charred Audit Fragment #2',
  'signed-will': 'Signed Will & Exit Key',
};

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function upsertById(list, entry) {
  const idx = list.findIndex((item) => item.id === entry.id);
  if (idx !== -1) list[idx] = entry;
  else list.push(entry);
}

function stepDigit(cur, delta, min = 0, max = 9) {
  const span = max - min + 1;
  return (((cur - min + delta) % span) + span) % span + min;
}

function stepLetter(cur, delta) {
  const idx = Math.max(0, ALPHABET.indexOf(String(cur || 'A').toUpperCase()));
  return ALPHABET[(idx + delta + 26) % 26];
}

function normalizeCode(val) {
  return String(val || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

function wrapClockHour(h) {
  return ((h - 1) % 12 + 12) % 12 + 1;
}

function wrapClockMinute(m) {
  return ((m % 60) + 60) % 60;
}

export function createInitialMidnightWillState(mission = null) {
  const mList = mission?.conservatory?.mirrors || [
    { id: 'm1', initDir: 1 },
    { id: 'm2', initDir: 4 },
    { id: 'm3', initDir: 7 },
  ];
  const mirrors = {};
  for (const m of mList) mirrors[m.id] = m.initDir;

  return {
    heldItems: {},
    uvOnByPlayer: {},
    uvFlashlightFound: false,
    droppedItems: [],
    foyer: {
      seatingDials: [0, 0, 0],
      seatingSolved: false,
      cryptexDials: ['A', 'A', 'A', 'A'],
      portraitsSolved: false,
      pendulumUnlocked: false,
      clockHour: 12,
      clockMinute: 0,
      clockSolved: false,
    },
    conservatory: {
      jarsWeighed: [],
      weighedJar: null,
      scaleDials: [0, 0, 0],
      scaleSolved: false,
      mirrors,
      moonflowerBloomed: false,
      blueprintSolved: false,
      valves: { north: 1, east: 1, south: 1, west: 1 },
      terrariumOpened: false,
      libraryKeyPickedUp: false,
      valvesSolved: false,
    },
    library: {
      discoveredSlips: [],
      pawnPlacements: { clara: null, marcus: null, croft: null, evelyn: null },
      alibiDials: [0, 0, 0, 0],
      alibiSolved: false,
      testedVials: [],
      activeBurnerVial: null,
      inspectedVial: null,
      toxDials: ['A', 'A', 'A', 'A'],
      toxicologySolved: false,
      shelvedBooks: ['crimson', 'navy'],
      pulledBooks: [],
      bookcaseSolved: false,
    },
    study: {
      frag2Rescued: false,
      ledgerAssembled: false,
      uvActive: false,
      ledgerDials: [0, 0, 0, 0],
      ledgerSolved: false,
      mantelHour: 12,
      mantelMinute: 0,
      mantelClockSet: false,
      sconcePulled: false,
      clockSolved: false,
      safeDigits: [1, 1, 1, 1],
      safeDoorOpen: false,
      safeSolved: false,
    },
    inventory: [],
    notebook: [
      {
        id: 'lockdown-briefing',
        roomId: 'foyer',
        roomLabel: '11:30 PM Lockdown',
        title: 'Murder of Lord Arthur Vance',
        facts: [
          mission?.story ||
            'Lord Arthur Vance was found poisoned in his locked study at 11:30 PM. Vance Manor is locked for 20 minutes.',
          'Explore the 3D rooms, pick up physical tools & clues, and prove Killer, Poison, Motive, and Hiding Place.',
        ],
      },
    ],
  };
}

export function canAccessSector(roomState, sectorId) {
  return isRoomUnlocked(roomState, sectorId);
}

function awardMoonflowerSolved(next, mission, actor) {
  next.conservatory.moonflowerBloomed = true;
  next.conservatory.blueprintSolved = true;
  upsertById(next.inventory, { id: 'gardener-note', name: "Gardener's Note", room: 'Room 2B', note: 'Clears Lady Evelyn' });
  upsertById(next.inventory, {
    id: 'valve-right',
    name: 'Valve Chart (Right)',
    room: 'Room 2B',
    note: mission.conservatory.valveChartRight,
  });
  upsertById(next.notebook, {
    id: 'cons-b',
    roomId: 'conservatory',
    roomLabel: 'Room 2B · Conservatory',
    title: 'Moonflower Bloomed — Lockbox Opened',
    facts: [
      'Bounced the 3D moonlight beam onto the Moonflower bud to pop open the Gardener’s Lockbox.',
      mission.conservatory.gardenerNote,
      `Valve Chart Right Half: ${mission.conservatory.valveChartRight}`,
    ],
  });
  return {
    roomState: next,
    sound: 'success',
    sectorId: 'conservatory',
    logs: [`${actor} bounced moonlight onto the Moonflower! It bloomed open — Gardener's Note & Valve Chart Right (S=4, W=2) found!`],
    toast: { tone: 'teal', text: "Moonflower bloomed! Gardener's Note & Valve Chart Right (S=4, W=2) recovered." },
  };
}

function awardAlibiSolved(next, mission, actor) {
  next.library.alibiSolved = true;
  next.library.alibiDials = mission.library.alibiCode.split('').map(Number);
  next.library.pawnPlacements = { ...mission.library.pawnTargets };
  upsertById(next.inventory, {
    id: 'book-part-1',
    name: 'Book Sequence Part 1',
    room: 'Room 3A',
    note: mission.library.bookPart1,
  });
  upsertById(next.inventory, {
    id: 'coroner-slip',
    name: "Coroner's Slip",
    room: 'Room 3A',
    note: mission.library.coronerNote,
  });
  upsertById(next.inventory, {
    id: 'butler-log',
    name: "Butler's Log (11:15 PM)",
    room: 'Room 3A',
    note: 'Shadow left Study at 11:15',
  });
  upsertById(next.notebook, {
    id: 'lib-a',
    roomId: 'library',
    roomLabel: 'Room 3A · Library',
    title: 'Manor Map Solved — Apothecary Cabinet Opened',
    facts: [
      'Placed all 4 suspect pawns: Clara → Kitchen, Marcus → Terrace, Dr. Croft → Study, Evelyn → Conservatory.',
      'Dr. Croft lied about the Library! A shadow left the Study at 11:15 PM.',
      `Coroner's Slip: "${mission.library.coronerNote}"`,
      `Book Sequence Part 1: ${mission.library.bookPart1}`,
    ],
  });
  return {
    roomState: next,
    sound: 'success',
    sectorId: 'library',
    logs: [`${actor} matched all 4 suspect pawns on the Manor Map! Apothecary Cabinet opened: Book Part 1, Coroner’s Slip & Butler’s Log.`],
    toast: { tone: 'teal', text: 'Apothecary Cabinet unlocked! Book Part 1, Coroner’s Slip & Butler’s Log saved.' },
  };
}

function awardToxicologySolved(next, mission, actor) {
  next.library.toxicologySolved = true;
  next.library.toxDials = mission.library.toxicologyCode.split('');
  upsertById(next.inventory, {
    id: 'book-part-2',
    name: 'Book Sequence Part 2',
    room: 'Room 3B',
    note: mission.library.bookPart2,
  });
  upsertById(next.notebook, {
    id: 'lib-b',
    roomId: 'library',
    roomLabel: 'Room 3B · Library',
    title: 'Desk Drawer Opened (Foxglove / DIGI)',
    facts: [
      'Vial #4 stayed crystal clear & odorless on the Spirit Burner — matching the Coroner’s Slip!',
      'Poison confirmed: Foxglove / Digitalis.',
      `Book Sequence Part 2: ${mission.library.bookPart2}`,
    ],
  });
  return {
    roomState: next,
    sound: 'success',
    sectorId: 'library',
    logs: [`${actor} identified Vial #4 (Foxglove / DIGI) and unlocked the Desk Drawer! Found Book Part 2.`],
    toast: { tone: 'teal', text: 'Desk Drawer opened! Foxglove confirmed & Book Part 2 (3. Navy, 4. Emerald) saved.' },
  };
}

function checkTerrariumValves(next, mission, actor) {
  const v = next.conservatory.valves;
  const t = mission.conservatory.valveTarget;
  if (v.north === t.north && v.east === t.east && v.south === t.south && v.west === t.west) {
    next.conservatory.terrariumOpened = true;
    upsertById(next.notebook, {
      id: 'cons-terrarium-open',
      roomId: 'conservatory',
      roomLabel: 'Room 2C · Conservatory',
      title: 'Terrarium Dome Opened (N=3, E=1, S=4, W=2)',
      facts: [
        'All 4 compass valves pressurized! The central Glass Terrarium opened and dropped the brass Library Key.',
        'Pick up the Library Key and carry it to the North Door to unlock Room 3.',
      ],
    });
    return {
      roomState: next,
      sound: 'success',
      sectorId: 'conservatory',
      logs: [`${actor} set the 4 compass valves (N=3, E=1, S=4, W=2)! The Glass Terrarium opened and dropped the brass Library Key!`],
      toast: { tone: 'teal', text: 'Terrarium opened! Pick up the dropped brass Library Key and carry it to the North Door.' },
    };
  }
  return null;
}

export function reduceMidnightWillAction(roomState, action, mission, context = {}) {
  const next = structuredClone(roomState);
  const playerId = context?.playerId || 'p1';
  const actor = context?.playerName || 'A player';

  if (!next.heldItems) next.heldItems = {};
  if (!next.uvOnByPlayer) next.uvOnByPlayer = {};
  if (!Array.isArray(next.droppedItems)) next.droppedItems = [];

  const validRooms = new Set(MANOR_ROOMS.map((r) => r.id));
  const autoDropHeldUv = (fallbackRoomId = 'foyer', fallbackX = 0, fallbackZ = 0) => {
    if (next.heldItems[playerId] !== 'uv-flashlight') return false;
    const loc = action.dropLoc || action;
    const roomId = validRooms.has(loc.roomId) ? loc.roomId : fallbackRoomId;
    const rawX = Number.isFinite(Number(loc.x)) ? Number(loc.x) : fallbackX;
    const rawZ = Number.isFinite(Number(loc.z)) ? Number(loc.z) : fallbackZ;
    const x = Number(Math.max(-8.4, Math.min(8.4, rawX)).toFixed(2));
    const z = Number(Math.max(-6.4, Math.min(6.4, rawZ)).toFixed(2));
    next.heldItems[playerId] = null;
    next.uvOnByPlayer[playerId] = false;
    next.droppedItems = next.droppedItems.filter((d) => d.itemId !== 'uv-flashlight');
    next.droppedItems.push({ itemId: 'uv-flashlight', roomId, x, z, droppedBy: actor });
    return true;
  };

  switch (action.type) {
    // =====================================================
    // SHARED 3D HELD ITEMS & UV FLASHLIGHT
    // =====================================================
    case 'PICKUP_ITEM': {
      const itemId = String(action.itemId || '');
      if (!HELD_ITEM_LABELS[itemId]) return { roomState };

      if (itemId === 'uv-flashlight') {
        const otherHolder = Object.entries(next.heldItems).find(
          ([pid, held]) => pid !== playerId && held === 'uv-flashlight',
        );
        if (otherHolder) {
          return {
            roomState: next,
            sound: 'error',
            toast: { tone: 'amber', text: 'Another player is already holding the UV Flashlight!' },
          };
        }

        // Remove from floor if it was dropped there
        next.droppedItems = next.droppedItems.filter((d) => d.itemId !== 'uv-flashlight');

        const firstFind = !next.uvFlashlightFound;
        next.uvFlashlightFound = true;
        next.heldItems[playerId] = 'uv-flashlight';
        next.uvOnByPlayer[playerId] = true;
        upsertById(next.inventory, {
          id: 'uv-flashlight',
          name: 'UV Flashlight',
          room: 'Room 1',
          note: 'Press [U] to shine violet light on portraits & ledgers',
        });
        if (firstFind) {
          upsertById(next.notebook, {
            id: 'uv-found',
            roomId: 'foyer',
            roomLabel: 'Room 1 · Foyer',
            title: 'Found UV Flashlight',
            facts: [
              'Equipped the loose UV Flashlight! Press [U] to toggle the live 3D violet beam.',
              'Shine it on the 4 East Wall Portraits in Room 1, and keep it for Lord Vance’s Study in Room 4.',
            ],
          });
        }
        return {
          roomState: next,
          sound: firstFind ? 'success' : 'click',
          sectorId: firstFind ? 'foyer' : undefined,
          logs: [`${actor} picked up the UV Flashlight! Press [U] to toggle the violet beam.`],
          toast: {
            tone: 'teal',
            text: firstFind
              ? 'UV Flashlight equipped & ON! Shine it on the 4 East Wall Portraits.'
              : 'Picked up UV Flashlight (beam ON).',
          },
        };
      }

      // Remove picked item from floor if it was dropped there
      next.droppedItems = next.droppedItems.filter((d) => d.itemId !== itemId);

      // Auto-drop the single UV Flashlight at the player's feet when picking up another item
      const droppedUv = autoDropHeldUv();
      next.heldItems[playerId] = itemId;
      next.uvOnByPlayer[playerId] = false;
      return {
        roomState: next,
        sound: 'click',
        ...(droppedUv ? { logs: [`${actor} set down the UV Flashlight to pick up ${HELD_ITEM_LABELS[itemId]}.`] } : {}),
        toast: {
          tone: 'amber',
          text: droppedUv
            ? `Picked up ${HELD_ITEM_LABELS[itemId]} (UV Flashlight dropped at your feet).`
            : `Picked up ${HELD_ITEM_LABELS[itemId]}.`,
        },
      };
    }

    case 'DROP_ITEM': {
      const cur = next.heldItems[playerId];
      if (!cur) return { roomState };
      const roomId = validRooms.has(action.roomId) ? action.roomId : 'foyer';
      const rawX = Number.isFinite(Number(action.x)) ? Number(action.x) : 0;
      const rawZ = Number.isFinite(Number(action.z)) ? Number(action.z) : 0;
      const x = Number(Math.max(-8.4, Math.min(8.4, rawX)).toFixed(2));
      const z = Number(Math.max(-6.4, Math.min(6.4, rawZ)).toFixed(2));

      next.heldItems[playerId] = null;
      next.uvOnByPlayer[playerId] = false;
      next.droppedItems = next.droppedItems.filter((d) => d.itemId !== cur);
      next.droppedItems.push({ itemId: cur, roomId, x, z, droppedBy: actor });

      const label = HELD_ITEM_LABELS[cur] || cur;
      return {
        roomState: next,
        sound: 'click',
        logs: [`${actor} dropped ${label} on the floor.`],
        toast: { tone: 'amber', text: `Dropped ${label} — anyone can pick it up with [E].` },
      };
    }

    case 'TOGGLE_UV': {
      if (!next.uvFlashlightFound) {
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'crimson', text: 'Find the loose UV Flashlight in Room 1 (The Grand Foyer) first!' },
        };
      }
      if (next.heldItems[playerId] !== 'uv-flashlight') {
        const droppedUv = next.droppedItems.find((d) => d.itemId === 'uv-flashlight');
        if (droppedUv) {
          return {
            roomState: next,
            sound: 'error',
            toast: { tone: 'amber', text: 'The UV Flashlight is on the floor — walk over and press [E] to pick it up!' },
          };
        }
        const otherHolder = Object.entries(next.heldItems).find(
          ([pid, held]) => pid !== playerId && held === 'uv-flashlight',
        );
        if (otherHolder) {
          return {
            roomState: next,
            sound: 'error',
            toast: { tone: 'amber', text: 'Another player is holding the UV Flashlight — ask them to drop it with [G]!' },
          };
        }
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'amber', text: 'You must be holding the UV Flashlight to toggle it!' },
        };
      }
      next.uvOnByPlayer[playerId] = !next.uvOnByPlayer[playerId];
      const isOn = next.uvOnByPlayer[playerId];
      if (isOn && next.study?.ledgerAssembled) {
        next.study.uvActive = true;
      }
      return {
        roomState: next,
        sound: 'click',
        toast: { tone: 'teal', text: isOn ? 'UV Flashlight beam ON.' : 'UV Flashlight beam OFF.' },
      };
    }

    // =====================================================
    // ROOM 1: THE GRAND FOYER
    // =====================================================
    case 'FOYER_SEATING_STEP': {
      if (next.foyer.seatingSolved) return { roomState };
      const idx = Number(action.index);
      const delta = Number(action.delta || 0);
      if (idx < 0 || idx > 2) return { roomState };
      next.foyer.seatingDials[idx] = stepDigit(next.foyer.seatingDials[idx], delta, 0, 9);
      return { roomState: next, sound: 'click' };
    }

    case 'FOYER_SEATING_SUBMIT': {
      if (next.foyer.seatingSolved) return { roomState };
      const entered =
        action.code !== undefined ? normalizeCode(action.code) : next.foyer.seatingDials.join('');
      if (entered === mission.foyer.seatingCode) {
        next.foyer.seatingSolved = true;
        next.foyer.seatingDials = mission.foyer.seatingCode.split('').map(Number);
        upsertById(next.inventory, {
          id: 'hour-clue',
          name: 'Hour Clue: 11',
          room: 'Room 1A',
          note: mission.foyer.hourClue,
        });
        upsertById(next.notebook, {
          id: 'foyer-a',
          roomId: 'foyer',
          roomLabel: 'Room 1A · Foyer',
          title: 'Coat-Check Box Opened (372)',
          facts: [
            'Matched Guestbook roles to West Coat Rack tags: Physician (#3), Partner (#7), Niece (#2).',
            `Hour Clue: "${mission.foyer.hourClue}"`,
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'foyer',
          logs: [`${actor} unlocked the Coat-Check Box (372)! Found Hour Clue (11).`],
          toast: { tone: 'teal', text: 'Coat-Check Box opened! Hour Clue (11) recovered.' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Padlock did not open. Match Physician – Partner – Niece coat-check tags!' },
      };
    }

    case 'FOYER_CRYPTEX_STEP': {
      if (next.foyer.portraitsSolved) return { roomState };
      const idx = Number(action.index);
      const delta = Number(action.delta || 0);
      if (idx < 0 || idx > 3) return { roomState };
      next.foyer.cryptexDials[idx] = stepLetter(next.foyer.cryptexDials[idx], delta);
      return { roomState: next, sound: 'click' };
    }

    case 'FOYER_CRYPTEX_SUBMIT': {
      if (next.foyer.portraitsSolved) return { roomState };
      const entered =
        action.code !== undefined ? normalizeCode(action.code) : next.foyer.cryptexDials.join('');
      if (entered === mission.foyer.cryptexCode) {
        next.foyer.portraitsSolved = true;
        next.foyer.cryptexDials = mission.foyer.cryptexCode.split('');
        autoDropHeldUv('foyer', 5.2, -2.2);
        next.heldItems[playerId] = 'pendulum-key';
        next.uvOnByPlayer[playerId] = false;
        upsertById(next.inventory, {
          id: 'pendulum-key',
          name: 'Pendulum Key & Weight',
          room: 'Room 1B',
          note: 'Carry to the Grandfather Clock to start the pendulum',
        });
        upsertById(next.inventory, {
          id: 'minute-clue',
          name: 'Minute Clue: 30',
          room: 'Room 1B',
          note: mission.foyer.minuteClue,
        });
        upsertById(next.notebook, {
          id: 'foyer-b',
          roomId: 'foyer',
          roomLabel: 'Room 1B · Foyer',
          title: 'Parlor Cryptex Opened (TIME)',
          facts: [
            'UV light on the 4 East Wall Portraits revealed I=T, II=I, III=M, IV=E.',
            'Recovered: Pendulum Key & Clock Weight (carry to Grandfather Clock).',
            `Minute Clue: "${mission.foyer.minuteClue}"`,
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'foyer',
          logs: [`${actor} solved the Parlor Cryptex (TIME)! Picked up Pendulum Key & Weight + Minute Clue (30).`],
          toast: { tone: 'teal', text: 'Cryptex unlocked! Carrying Pendulum Key & Weight + Minute Clue (30).' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Cryptex jammed. Shine the UV Flashlight on the 4 East Wall Portraits (I → IV)!' },
      };
    }

    case 'FOYER_UNLOCK_PENDULUM': {
      if (next.foyer.pendulumUnlocked) return { roomState };
      if (!next.foyer.portraitsSolved) {
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'crimson', text: 'Need the Pendulum Key & Weight from the Parlor Cryptex (1B)!' },
        };
      }
      next.foyer.pendulumUnlocked = true;
      if (next.heldItems[playerId] === 'pendulum-key') {
        next.heldItems[playerId] = null;
      }
      return {
        roomState: next,
        sound: 'success',
        sectorId: 'foyer',
        logs: [`${actor} inserted the Pendulum Key & Weight — the brass pendulum starts swinging!`],
        toast: { tone: 'teal', text: 'Pendulum swinging! Now set the clock hands and pull the chime latch.' },
      };
    }

    case 'FOYER_CLOCK_ADJUST': {
      if (next.foyer.clockSolved) return { roomState };
      if (action.field === 'hour') {
        next.foyer.clockHour = wrapClockHour(next.foyer.clockHour + Number(action.delta || 0));
      } else if (action.field === 'minute') {
        next.foyer.clockMinute = wrapClockMinute(next.foyer.clockMinute + Number(action.delta || 0));
      }
      return { roomState: next, sound: 'click' };
    }

    case 'FOYER_CLOCK_SUBMIT': {
      if (next.foyer.clockSolved) return { roomState };
      if (!next.foyer.pendulumUnlocked) {
        if (!next.foyer.portraitsSolved) {
          return {
            roomState: next,
            sound: 'error',
            toast: { tone: 'crimson', text: 'Insert the Pendulum Key & Weight from Puzzle 1B first!' },
          };
        }
        next.foyer.pendulumUnlocked = true;
        if (next.heldItems[playerId] === 'pendulum-key') next.heldItems[playerId] = null;
      }
      const { hour, minute } = mission.foyer.clockTarget;
      if (next.foyer.clockHour === hour && next.foyer.clockMinute === minute) {
        next.foyer.clockSolved = true;
        upsertById(next.notebook, {
          id: 'foyer-complete',
          roomId: 'foyer',
          roomLabel: 'Room 1 · Foyer',
          title: 'Grandfather Clock Chimed (11:30)',
          facts: ['Combined Hour (11) + Minute (30) chimed the clock and opened the North mahogany double doors to Room 2!'],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'foyer',
          solvedSubsystem: 'The Grand Foyer',
          logs: ['The Grandfather Clock chimes 11:30! The North doors to Room 2: The Glass Conservatory slide OPEN!'],
          toast: { tone: 'teal', text: 'Room 1 cleared! Walk through the North Door to the Glass Conservatory.' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'The chime latch holds fast. Combine the Hour Clue (1A) and Minute Clue (1B)!' },
      };
    }

    // =====================================================
    // ROOM 2: THE GLASS CONSERVATORY
    // =====================================================
    case 'CONS_WEIGH_JAR': {
      const jarId = String(action.jarId || '');
      const jar = mission.conservatory.jars.find((j) => j.id === jarId);
      if (!jar) return { roomState };
      next.conservatory.weighedJar = jarId;
      if (!next.conservatory.jarsWeighed.includes(jarId)) {
        next.conservatory.jarsWeighed.push(jarId);
      }
      if (next.heldItems[playerId] === jar.itemId) {
        next.heldItems[playerId] = null;
      }
      return {
        roomState: next,
        sound: 'click',
        sectorId: 'conservatory',
        logs: [`${actor} weighed the ${jar.name} Jar on the Brass Balance Scale: ${jar.actual}g.`],
        toast: { tone: 'amber', text: `${jar.name} Jar weighs ${jar.actual}g! Compare with the Inventory Clipboard.` },
      };
    }

    case 'CONS_SCALE_STEP': {
      if (next.conservatory.scaleSolved) return { roomState };
      const idx = Number(action.index);
      const delta = Number(action.delta || 0);
      if (idx < 0 || idx > 2) return { roomState };
      next.conservatory.scaleDials[idx] = stepDigit(next.conservatory.scaleDials[idx], delta, 0, 9);
      return { roomState: next, sound: 'click' };
    }

    case 'CONS_SCALE_SUBMIT': {
      if (next.conservatory.scaleSolved) return { roomState };
      const entered =
        action.code !== undefined ? normalizeCode(action.code) : next.conservatory.scaleDials.join('');
      if (entered === mission.conservatory.scaleCode) {
        next.conservatory.scaleSolved = true;
        next.conservatory.scaleDials = mission.conservatory.scaleCode.split('').map(Number);
        upsertById(next.inventory, {
          id: 'valve-left',
          name: 'Valve Chart (Left)',
          room: 'Room 2A',
          note: mission.conservatory.valveChartLeft,
        });
        upsertById(next.inventory, {
          id: 'audit-frag-1',
          name: 'Torn Audit Fragment #1',
          room: 'Room 2A',
          note: mission.study.fragment1,
        });
        upsertById(next.notebook, {
          id: 'cons-a',
          roomId: 'conservatory',
          roomLabel: 'Room 2A · Conservatory',
          title: 'Greenhouse Tool Box Opened (485)',
          facts: [
            'Foxglove missing 4g (150−146), Hemlock 8g (200−192), Belladonna 5g (110−105).',
            `Valve Chart Left Half: ${mission.conservatory.valveChartLeft}`,
            `Recovered Torn Audit Fragment #1 (carry to Room 4): "${mission.study.fragment1}"`,
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'conservatory',
          logs: [`${actor} opened the Greenhouse Tool Box (485)! Found Valve Chart Left (N=3, E=1) & Audit Fragment #1.`],
          toast: { tone: 'teal', text: 'Tool Box opened! Valve Chart Left & Torn Audit Fragment #1 saved.' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Wrong code! Subtract Actual scale weight from Expected clipboard weight.' },
      };
    }

    case 'CONS_MIRROR_ROTATE': {
      if (next.conservatory.blueprintSolved) return { roomState };
      const mirrorId = String(action.mirrorId || '');
      if (next.conservatory.mirrors[mirrorId] === undefined) return { roomState };
      const delta = Number(action.delta || 1);
      next.conservatory.mirrors[mirrorId] = (((next.conservatory.mirrors[mirrorId] + delta) % 8) + 8) % 8;
      const beam = computeMoonlightBeam(next.conservatory.mirrors, mission);
      if (beam.hitMoonflower) {
        return awardMoonflowerSolved(next, mission, actor);
      }
      const dirLbl = MIRROR_DIR_LABELS[next.conservatory.mirrors[mirrorId]];
      return {
        roomState: next,
        sound: 'click',
        toast: { tone: 'amber', text: `Rotated mirror to face ${dirLbl} (${next.conservatory.mirrors[mirrorId] * 45}°).` },
      };
    }

    case 'CONS_VALVE_STEP': {
      if (next.conservatory.terrariumOpened || next.conservatory.valvesSolved) return { roomState };
      const dir = String(action.dir || '');
      if (!['north', 'east', 'south', 'west'].includes(dir)) return { roomState };
      next.conservatory.valves[dir] = stepDigit(next.conservatory.valves[dir], Number(action.delta || 1), 1, 5);
      const openedRes = checkTerrariumValves(next, mission, actor);
      if (openedRes) return openedRes;
      return {
        roomState: next,
        sound: 'click',
        toast: { tone: 'amber', text: `${dir.toUpperCase()} Valve pressure set to ${next.conservatory.valves[dir]}.` },
      };
    }

    case 'CONS_VALVE_SUBMIT': {
      if (next.conservatory.terrariumOpened || next.conservatory.valvesSolved) return { roomState };
      const openedRes = checkTerrariumValves(next, mission, actor);
      if (openedRes) return openedRes;
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Pressure mismatch! Combine North/East (2A) & South/West (2B).' },
      };
    }

    case 'CONS_PICKUP_LIBRARY_KEY': {
      if (!next.conservatory.terrariumOpened) {
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'crimson', text: 'Set all 4 compass valves first to open the Glass Terrarium!' },
        };
      }
      next.conservatory.libraryKeyPickedUp = true;
      autoDropHeldUv('conservatory', 0, -2.5);
      next.heldItems[playerId] = 'library-key';
      next.uvOnByPlayer[playerId] = false;
      upsertById(next.inventory, { id: 'library-key', name: 'Brass Library Key', room: 'Room 2C', note: 'Carry to North Door' });
      return {
        roomState: next,
        sound: 'success',
        sectorId: 'conservatory',
        logs: [`${actor} picked up the brass Library Key from the Terrarium!`],
        toast: { tone: 'teal', text: 'Picked up Library Key! Carry it to the North Door to unlock Room 3.' },
      };
    }

    case 'CONS_UNLOCK_LIBRARY_DOOR': {
      if (next.conservatory.valvesSolved) return { roomState };
      if (!next.conservatory.terrariumOpened || !next.conservatory.libraryKeyPickedUp) {
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'crimson', text: 'Pick up the brass Library Key from the open Terrarium first!' },
        };
      }
      next.conservatory.valvesSolved = true;
      if (next.heldItems[playerId] === 'library-key') {
        next.heldItems[playerId] = null;
      }
      upsertById(next.notebook, {
        id: 'cons-complete',
        roomId: 'conservatory',
        roomLabel: 'Room 2 · Conservatory',
        title: 'Library Door Unlocked',
        facts: ['Unlocked the North Door with the brass Library Key. Room 3: The Library & Apothecary is now OPEN!'],
      });
      return {
        roomState: next,
        sound: 'success',
        sectorId: 'conservatory',
        solvedSubsystem: 'The Glass Conservatory',
        logs: [`${actor} unlocked the North Door with the Library Key! Room 3: The Library & Apothecary is OPEN!`],
        toast: { tone: 'teal', text: 'Room 2 cleared! Enter Room 3: The Library & Apothecary.' },
      };
    }

    // =====================================================
    // ROOM 3: THE LIBRARY & APOTHECARY
    // =====================================================
    case 'LIB_READ_SLIP': {
      const slipId = String(action.slipId || '');
      const slip = mission.library.witnessSlips.find((s) => s.id === slipId);
      if (!slip) return { roomState };
      if (!next.library.discoveredSlips.includes(slipId)) {
        next.library.discoveredSlips.push(slipId);
        upsertById(next.notebook, {
          id: `lib-${slipId}`,
          roomId: 'library',
          roomLabel: `Room 3A · ${slip.spot}`,
          title: `Witness Slip (${next.library.discoveredSlips.length}/4)`,
          facts: [slip.text],
        });
      }
      return {
        roomState: next,
        sound: 'click',
        toast: { tone: slip.status === 'Contradiction' ? 'crimson' : 'teal', text: slip.text },
      };
    }

    case 'LIB_PLACE_PAWN': {
      if (next.library.alibiSolved) return { roomState };
      const suspectId = String(action.suspectId || '');
      const targetRoom = String(action.roomId || '');
      if (!['clara', 'marcus', 'croft', 'evelyn'].includes(suspectId)) return { roomState };
      if (!['study', 'terrace', 'kitchen', 'conservatory'].includes(targetRoom)) return { roomState };
      next.library.pawnPlacements[suspectId] = targetRoom;

      const targets = mission.library.pawnTargets;
      const allCorrect = Object.keys(targets).every((k) => next.library.pawnPlacements[k] === targets[k]);
      if (allCorrect) {
        return awardAlibiSolved(next, mission, actor);
      }
      return { roomState: next, sound: 'click' };
    }

    case 'LIB_ALIBI_SUBMIT': {
      if (next.library.alibiSolved) return { roomState };
      const targets = mission.library.pawnTargets;
      const pawnsOk = Object.keys(targets).every((k) => next.library.pawnPlacements[k] === targets[k]);
      const codeOk = action.code !== undefined && normalizeCode(action.code) === mission.library.alibiCode;
      if (pawnsOk || codeOk) {
        return awardAlibiSolved(next, mission, actor);
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Suspect pawns don’t match the 11:15 PM witness slips! Check all 4 slips around the Library.' },
      };
    }

    case 'LIB_TEST_VIAL': {
      const vialId = String(action.vialId || '');
      const vial = mission.library.vials.find((v) => v.id === vialId || v.itemId === vialId);
      if (!vial) return { roomState };
      next.library.activeBurnerVial = vial.id;
      next.library.inspectedVial = vial.id;
      if (!next.library.testedVials.includes(vial.id)) {
        next.library.testedVials.push(vial.id);
      }
      return {
        roomState: next,
        sound: 'click',
        sectorId: 'library',
        logs: [`${actor} tested ${vial.label} on the Spirit Burner: ${vial.appearance}.`],
        toast: {
          tone: vial.isPoison ? 'teal' : 'amber',
          text: `${vial.label}: ${vial.reaction}`,
        },
      };
    }

    case 'LIB_SLOT_VIAL': {
      if (next.library.toxicologySolved) return { roomState };
      const vialId = String(action.vialId || '');
      const vial = mission.library.vials.find((v) => v.id === vialId || v.itemId === vialId);
      if (!vial) return { roomState };
      if (vial.isPoison) {
        if (next.heldItems[playerId] === vial.itemId) next.heldItems[playerId] = null;
        return awardToxicologySolved(next, mission, actor);
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: `${vial.label} didn’t match! Test vials on the Spirit Burner to find the clear, odorless poison.` },
      };
    }

    case 'LIB_TOX_STEP': {
      if (next.library.toxicologySolved) return { roomState };
      const idx = Number(action.index);
      const delta = Number(action.delta || 0);
      if (idx < 0 || idx > 3) return { roomState };
      next.library.toxDials[idx] = stepLetter(next.library.toxDials[idx], delta);
      return { roomState: next, sound: 'click' };
    }

    case 'LIB_TOX_SUBMIT': {
      if (next.library.toxicologySolved) return { roomState };
      const entered =
        action.code !== undefined ? normalizeCode(action.code) : next.library.toxDials.join('');
      if (entered === mission.library.toxicologyCode) {
        return awardToxicologySolved(next, mission, actor);
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Drawer stayed locked. Test the 4 unlabeled vials on the Spirit Burner!' },
      };
    }

    case 'LIB_SHELVE_BOOK': {
      if (next.library.bookcaseSolved) return { roomState };
      const bookId = String(action.bookId || '');
      const book = mission.library.books.find((b) => b.id === bookId || b.itemId === bookId);
      if (!book) return { roomState };
      if (!next.library.shelvedBooks.includes(book.id)) {
        next.library.shelvedBooks.push(book.id);
      }
      if (next.heldItems[playerId] === book.itemId) {
        next.heldItems[playerId] = null;
      }
      return {
        roomState: next,
        sound: 'success',
        sectorId: 'library',
        logs: [`${actor} shelved the missing ${book.label} Book (${book.title}) into the Secret Bookcase!`],
        toast: { tone: 'teal', text: `Shelved ${book.label} Book! (${next.library.shelvedBooks.length}/4 switch-books in place)` },
      };
    }

    case 'LIB_BOOK_PULL': {
      if (next.library.bookcaseSolved) return { roomState };
      const bid = String(action.bookId || '');
      if (!mission.library.books.some((b) => b.id === bid)) return { roomState };
      if (!next.library.shelvedBooks.includes(bid)) {
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'crimson', text: 'That book is missing from the shelf! Find it in the Library and shelve it first.' },
        };
      }
      if (next.library.shelvedBooks.length < 4) {
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'crimson', text: `Shelve all 4 colored switch-books first (${next.library.shelvedBooks.length}/4 in place).` },
        };
      }
      if (next.library.pulledBooks.includes(bid)) {
        return { roomState };
      }
      next.library.pulledBooks.push(bid);
      if (next.library.pulledBooks.length === 4) {
        const target = mission.library.bookSequence;
        const ok = next.library.pulledBooks.every((id, i) => id === target[i]);
        if (ok) {
          next.library.bookcaseSolved = true;
          upsertById(next.notebook, {
            id: 'lib-complete',
            roomId: 'library',
            roomLabel: 'Room 3 · Library',
            title: 'Secret Bookcase Revolved',
            facts: [
              'Shelved the missing Gold & Emerald books and pulled Crimson → Gold → Navy → Emerald.',
              "Hidden passage to Room 4: Lord Vance's Study is now OPEN!",
            ],
          });
          return {
            roomState: next,
            sound: 'success',
            sectorId: 'library',
            solvedSubsystem: 'The Library & Apothecary',
            logs: ["The Secret Bookcase revolves open! Enter Room 4: Lord Vance's Study through the North Passage!"],
            toast: { tone: 'teal', text: "Secret Bookcase open! Enter Lord Vance's Study." },
          };
        }
        next.library.pulledBooks = [];
        return {
          roomState: next,
          sound: 'error',
          wrongAttempt: true,
          toast: { tone: 'crimson', text: 'CLUNK! Wrong order — all 4 books snapped back! Combine Part 1 + Part 2.' },
        };
      }
      return {
        roomState: next,
        sound: 'click',
        toast: { tone: 'amber', text: `Pulled ${bid.toUpperCase()} book (${next.library.pulledBooks.length}/4).` },
      };
    }

    case 'LIB_BOOK_RESET': {
      if (next.library.bookcaseSolved) return { roomState };
      next.library.pulledBooks = [];
      return { roomState: next, sound: 'click' };
    }

    // =====================================================
    // ROOM 4: LORD VANCE'S STUDY
    // =====================================================
    case 'STUDY_RESCUE_FRAG2': {
      if (next.study.frag2Rescued) return { roomState };
      if (next.heldItems[playerId] !== 'fireplace-tongs') {
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'crimson', text: 'Too hot! Pick up the Brass Fireplace Tongs beside the hearth first.' },
        };
      }
      next.study.frag2Rescued = true;
      next.heldItems[playerId] = 'audit-frag-2';
      upsertById(next.inventory, {
        id: 'audit-frag-2',
        name: 'Charred Audit Fragment #2',
        room: 'Room 4A',
        note: 'Carry to Lord Vance’s Study Desk to reassemble the ledger',
      });
      return {
        roomState: next,
        sound: 'success',
        sectorId: 'study',
        logs: [`${actor} used the Brass Fireplace Tongs to rescue Torn Audit Fragment #2 from the embers!`],
        toast: { tone: 'teal', text: 'Rescued Audit Fragment #2! Carry it to Lord Vance’s Study Desk.' },
      };
    }

    case 'STUDY_ASSEMBLE_LEDGER': {
      if (next.study.ledgerAssembled) return { roomState };
      if (!next.study.frag2Rescued) {
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'crimson', text: 'Rescue Torn Audit Fragment #2 from the West Stone Fireplace using the Tongs first!' },
        };
      }
      next.study.ledgerAssembled = true;
      if (next.heldItems[playerId] === 'audit-frag-2') {
        next.heldItems[playerId] = null;
      }
      return {
        roomState: next,
        sound: 'success',
        sectorId: 'study',
        logs: [`${actor} laid Fragment #2 beside Fragment #1 on the Study Desk! Shine the UV Flashlight [U] across it!`],
        toast: { tone: 'teal', text: 'Ledger reassembled! Press [U] to shine your UV Flashlight across the desk.' },
      };
    }

    case 'STUDY_TOGGLE_UV': {
      if (!next.uvFlashlightFound) {
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'crimson', text: 'You need the UV Flashlight from Room 1 (The Grand Foyer)!' },
        };
      }
      if (next.heldItems[playerId] !== 'uv-flashlight') {
        const droppedUv = next.droppedItems.find((d) => d.itemId === 'uv-flashlight');
        return {
          roomState: next,
          sound: 'error',
          toast: {
            tone: 'amber',
            text: droppedUv
              ? 'The UV Flashlight is on the floor — pick it up with [E] first!'
              : 'You must be holding the UV Flashlight to shine it on the ledger!',
          },
        };
      }
      next.study.uvActive = !next.study.uvActive;
      next.uvOnByPlayer[playerId] = next.study.uvActive;
      return { roomState: next, sound: 'click' };
    }

    case 'STUDY_LEDGER_STEP': {
      if (next.study.ledgerSolved) return { roomState };
      const idx = Number(action.index);
      const delta = Number(action.delta || 0);
      if (idx < 0 || idx > 3) return { roomState };
      next.study.ledgerDials[idx] = stepDigit(next.study.ledgerDials[idx], delta, 0, 9);
      return { roomState: next, sound: 'click' };
    }

    case 'STUDY_LEDGER_SUBMIT': {
      if (next.study.ledgerSolved) return { roomState };
      const entered =
        action.code !== undefined ? normalizeCode(action.code) : next.study.ledgerDials.join('');
      if (entered === mission.study.ledgerCode) {
        next.study.ledgerSolved = true;
        next.study.ledgerDials = mission.study.ledgerCode.split('').map(Number);
        upsertById(next.inventory, {
          id: 'empty-vial',
          name: 'Empty Foxglove Vial (J.C.)',
          room: 'Room 4A',
          note: 'Proves Dr. Croft & Mantel Clock',
        });
        upsertById(next.inventory, {
          id: 'clock-tag',
          name: 'Clock Tag: 5 min FAST',
          room: 'Room 4A',
          note: mission.study.clockTag,
        });
        upsertById(next.notebook, {
          id: 'study-a',
          roomId: 'study',
          roomLabel: 'Room 4A · Study',
          title: 'Mantel Box Opened (8841)',
          facts: [
            'Motive proven: $250,000 Embezzlement from the Vance Foundation (Cayman #8841).',
            'Recovered Empty Foxglove Vial engraved "J.C." — confirms Killer (Dr. Croft) & Hiding Place (Mantel Clock).',
            `Clock Tag: "${mission.study.clockTag}"`,
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'study',
          logs: [`${actor} opened the Mantel Box (8841)! Found Empty Foxglove Vial (J.C.) & Clock Tag ("Runs 5 min FAST").`],
          toast: { tone: 'teal', text: 'Mantel Box opened! Vial (J.C.) & Clock Tag ("5 min FAST") found.' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Wrong account #! Reassemble the ledger and shine the UV Flashlight [U] across it.' },
      };
    }

    case 'STUDY_CLOCK_ADJUST': {
      if (next.study.mantelClockSet || next.study.clockSolved) return { roomState };
      if (action.field === 'hour') {
        next.study.mantelHour = wrapClockHour(next.study.mantelHour + Number(action.delta || 0));
      } else if (action.field === 'minute') {
        next.study.mantelMinute = wrapClockMinute(next.study.mantelMinute + Number(action.delta || 0));
      }
      return { roomState: next, sound: 'click' };
    }

    case 'STUDY_CLOCK_SUBMIT': {
      if (next.study.mantelClockSet || next.study.clockSolved) return { roomState };
      const { hour, minute } = mission.study.mantelTarget;
      if (next.study.mantelHour === hour && next.study.mantelMinute === minute) {
        next.study.mantelClockSet = true;
        upsertById(next.notebook, {
          id: 'study-b-clock',
          roomId: 'study',
          roomLabel: 'Room 4B · Study',
          title: 'Fast Mantel Clock Set (11:20)',
          facts: [
            '11:15 PM (Butler’s Log) + 5 min FAST = 11:20.',
            'A brass catch clicked loose on the North Wall Sconce! Pull the sconce down like a lever.',
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'study',
          logs: [`${actor} set the Fast Mantel Clock to 11:20! A brass catch clicked loose on the North Wall Sconce!`],
          toast: { tone: 'teal', text: '11:20 set! Walk to the glowing North Wall Sconce and pull it down!' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Nothing clicked. Add the 5-minute FAST offset to the 11:15 PM Butler’s Log time!' },
      };
    }

    case 'STUDY_PULL_SCONCE': {
      if (next.study.clockSolved) return { roomState };
      if (!next.study.mantelClockSet) {
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'crimson', text: 'The sconce is locked stiff! Set the Fast Mantel Clock (4B) first.' },
        };
      }
      next.study.sconcePulled = true;
      next.study.clockSolved = true;
      upsertById(next.notebook, {
        id: 'study-b',
        roomId: 'study',
        roomLabel: 'Room 4B · Study',
        title: 'Secret Wall Sconce Pulled — Safe Revealed!',
        facts: ['Pulled down the hidden wall sconce lever! The mahogany panel slid away, spotlighting the Final Testament Safe.'],
      });
      return {
        roomState: next,
        sound: 'success',
        sectorId: 'study',
        logs: [`${actor} pulled the hidden Wall Sconce lever! The mahogany panel slides open to reveal the Final Testament Safe!`],
        toast: { tone: 'teal', text: 'Secret panel opened! Head to the Final Testament Safe!' },
      };
    }

    case 'STUDY_SAFE_SET': {
      if (next.study.safeDoorOpen || next.study.safeSolved) return { roomState };
      const col = Number(action.colIndex);
      const digit = Number(action.digit);
      if (col < 0 || col > 3 || digit < 1 || digit > 4) return { roomState };
      next.study.safeDigits[col] = digit;
      return { roomState: next, sound: 'click' };
    }

    case 'STUDY_SAFE_SUBMIT': {
      if (next.study.safeDoorOpen || next.study.safeSolved) return { roomState };
      if (!next.study.clockSolved) {
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'crimson', text: 'Set the Fast Mantel Clock (11:20) and pull the Wall Sconce lever first!' },
        };
      }
      const entered =
        action.code !== undefined ? normalizeCode(action.code) : next.study.safeDigits.join('');
      if (entered === mission.study.safeCode) {
        next.study.safeDoorOpen = true;
        next.study.safeDigits = mission.study.safeCode.split('').map(Number);
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'study',
          logs: [`${actor} spun the heavy brass safe wheel (2314)! The steel door swings open — grab the Signed Will inside!`],
          toast: { tone: 'teal', text: 'Safe door swung open! Close this panel and grab the glowing Signed Will in 3D!' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Safe bolts held fast! Recheck Killer, Poison, Motive, and Hiding Place.' },
      };
    }

    case 'STUDY_GRAB_WILL': {
      if (next.study.safeSolved) return { roomState };
      if (!next.study.safeDoorOpen) {
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'crimson', text: 'Unlock the Final Testament Safe (2314) first!' },
        };
      }
      next.study.safeSolved = true;
      next.heldItems[playerId] = 'signed-will';
      upsertById(next.inventory, {
        id: 'signed-will',
        name: 'Signed Will & Exit Key',
        room: 'Room 4C',
        note: 'Case Closed!',
      });
      upsertById(next.notebook, {
        id: 'case-closed',
        roomId: 'study',
        roomLabel: 'Case Closed',
        title: 'Signed Will Recovered (2314)',
        facts: [
          `Killer: ${mission.objective.killer} (2)`,
          `Poison: ${mission.objective.poison} (3)`,
          `Motive: ${mission.objective.motive} (1)`,
          `Hiding Place: ${mission.objective.hidingPlace} (4)`,
        ],
      });
      return {
        roomState: next,
        sound: 'launch',
        sectorId: 'study',
        solvedSubsystem: "Lord Vance's Study",
        victory: true,
        logs: [`${actor} grabbed Lord Vance’s Signed Will & Exit Key! CASE CLOSED — YOU ESCAPED VANCE MANOR!`],
        toast: { tone: 'teal', text: 'Signed Will recovered — CASE CLOSED!' },
      };
    }

    default:
      return { roomState };
  }
}

export function getMidnightWillHints(_mission, roomState) {
  return [
    {
      id: 'foyer-seating',
      roomId: 'foyer',
      roomTitle: 'Room 1 · The Grand Foyer',
      title: '1A — Coat-Check Box & Guestbook',
      solved: Boolean(roomState?.foyer?.seatingSolved),
      tiers: [
        'Inspect the Guestbook Lectern (South-West) for roles, then check the Victorian Coat Rack (West wall) for numbered coat tags.',
        'Order them by the brass plaque: Physician (#3), Partner (#7), Niece (#2).',
        'Enter 372 on the Coat-Check Box to recover the Hour Clue (11).',
      ],
    },
    {
      id: 'foyer-portraits',
      roomId: 'foyer',
      roomTitle: 'Room 1 · The Grand Foyer',
      title: '1B — UV Portraits & Parlor Cryptex',
      solved: Boolean(roomState?.foyer?.portraitsSolved),
      tiers: [
        'Pick up the loose UV Flashlight on the South-East table, press [U] to turn it on, and shine it on the 4 East Wall Portraits.',
        'Order the glowing violet Roman numerals: I = T (Marcus), II = I (Evelyn), III = M (Croft), IV = E (Clara).',
        'Enter TIME on the Parlor Cryptex to get the Pendulum Key & Minute Clue (30).',
      ],
    },
    {
      id: 'foyer-clock',
      roomId: 'foyer',
      roomTitle: 'Room 1 · The Grand Foyer',
      title: '1C — Grandfather Clock',
      solved: Boolean(roomState?.foyer?.clockSolved),
      tiers: [
        'Carry the Pendulum Key & Weight from 1B to the Grandfather Clock and insert it so the pendulum starts swinging.',
        'Combine the Hour Clue (11) from 1A with the Minute Clue (30) from 1B.',
        'Set the clock hands to 11:30 and pull the chime latch to open the North Doors.',
      ],
    },
    {
      id: 'cons-scale',
      roomId: 'conservatory',
      roomTitle: 'Room 2 · The Glass Conservatory',
      title: '2A — Scattered Poison Jars & Scale',
      solved: Boolean(roomState?.conservatory?.scaleSolved),
      tiers: [
        'Find the 3 glowing poison jars scattered around the Conservatory and carry each one to the Brass Balance Scale.',
        'Compare scale weights against the Botanical Inventory Clipboard: Foxglove (150−146=4), Hemlock (200−192=8), Belladonna (110−105=5).',
        'Enter 485 on the Greenhouse Tool Box to get Valve Chart Left & Audit Fragment #1.',
      ],
    },
    {
      id: 'cons-blueprint',
      roomId: 'conservatory',
      roomTitle: 'Room 2 · The Glass Conservatory',
      title: '2B — Moonlight Mirror Redirect',
      solved: Boolean(roomState?.conservatory?.blueprintSolved),
      tiers: [
        'Walk up to the 3 standing brass mirrors in the East Conservatory and press [E] to rotate them in 45° clicks.',
        'Bounce the moonlight beam: Mirror #1 faces NW (North), Mirror #2 faces SW (West), Mirror #3 faces NE (North).',
        'When the moonlight beam strikes the Moonflower bud, it blooms open and unlocks the Gardener’s Lockbox.',
      ],
    },
    {
      id: 'cons-valves',
      roomId: 'conservatory',
      roomTitle: 'Room 2 · The Glass Conservatory',
      title: '2C — 4 Compass Valves & Library Key',
      solved: Boolean(roomState?.conservatory?.valvesSolved),
      tiers: [
        'Spin the 4 brass wheel valves mounted at the North, East, South, and West sides of the Terrarium.',
        'Set North=3, East=1 (from 2A) and South=4, West=2 (from 2B) to open the Glass Terrarium.',
        'Pick up the dropped brass Library Key from the Terrarium and carry it to the North Door.',
      ],
    },
    {
      id: 'lib-alibi',
      roomId: 'library',
      roomTitle: 'Room 3 · The Library & Apothecary',
      title: '3A — Witness Slips & Manor Map Pawns',
      solved: Boolean(roomState?.library?.alibiSolved),
      tiers: [
        'Read the 4 Witness Alibi Slips tucked around the Library (Corkboard, Lectern, Bookshelf Nook, East Side Table).',
        'At the 3D Manor Map table, place each suspect pawn on their true 11:15 PM location.',
        'Place Clara → Kitchen, Marcus → Terrace, Dr. Croft → Study, Evelyn → Conservatory.',
      ],
    },
    {
      id: 'lib-toxicology',
      roomId: 'library',
      roomTitle: 'Room 3 · The Library & Apothecary',
      title: '3B — Spirit Burner Toxicology Lab',
      solved: Boolean(roomState?.library?.toxicologySolved),
      tiers: [
        'Pick up each of the 4 unlabeled vials on the Apothecary shelf and test them at the 3D Spirit Burner.',
        'Match the Coroner’s Slip ("Clear & Odorless"): Vial #1 burns blue, #2 smokes white, #3 turns amber, #4 stays crystal clear!',
        'Slot Vial #4 (Foxglove / DIGI) into the Desk Drawer receptacle to unlock Book Part 2.',
      ],
    },
    {
      id: 'lib-bookcase',
      roomId: 'library',
      roomTitle: 'Room 3 · The Library & Apothecary',
      title: '3C — Missing Books & Secret Bookcase',
      solved: Boolean(roomState?.library?.bookcaseSolved),
      tiers: [
        'Find the 2 missing colored books (Gold on SW table, Emerald on SE stool) and shelve them into the North Bookcase.',
        'Combine Part 1 (1. Crimson, 2. Gold) and Part 2 (3. Navy, 4. Emerald).',
        'Pull the 4 switch-books in order: Crimson → Gold → Navy → Emerald.',
      ],
    },
    {
      id: 'study-ledger',
      roomId: 'study',
      roomTitle: "Room 4 · Lord Vance's Study",
      title: '4A — Fireplace Tongs & UV Ledger Callback',
      solved: Boolean(roomState?.study?.ledgerSolved),
      tiers: [
        'Pick up the Brass Fireplace Tongs beside the West hearth, rescue Fragment #2 from the fire, and place it on the Study Desk.',
        'Press [U] to shine your UV Flashlight from Room 1 across the assembled ledger on the desk.',
        'UV ink reveals "Mantel Box = Account #8841". Enter 8841 on the Mantel Box.',
      ],
    },
    {
      id: 'study-clock',
      roomId: 'study',
      roomTitle: "Room 4 · Lord Vance's Study",
      title: '4B — Fast Mantel Clock & Wall Sconce',
      solved: Boolean(roomState?.study?.clockSolved),
      tiers: [
        'Combine Butler’s Log (11:15 PM) + Clock Tag (Runs 5 min FAST) → set the Mantel Clock to 11:20.',
        'Setting 11:20 releases a brass catch on the North Wall Sconce beside the concealed panel.',
        'Walk to the glowing North Wall Sconce and press [E] to pull it down like a lever.',
      ],
    },
    {
      id: 'study-safe',
      roomId: 'study',
      roomTitle: "Room 4 · Lord Vance's Study",
      title: '4C — Final Testament Safe & Signed Will',
      solved: Boolean(roomState?.study?.safeSolved),
      tiers: [
        'Set the 4 brass Verdict Tumblers: Killer, Poison, Motive, Hiding Place.',
        'Set 2 (Dr. Croft) · 3 (Foxglove) · 1 (Embezzlement) · 4 (Mantel Clock) and spin the safe wheel.',
        'Walk up to the open safe and physically grab the glowing Signed Will to escape!',
      ],
    },
  ];
}
