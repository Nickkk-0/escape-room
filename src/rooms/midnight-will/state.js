/**
 * State Machine, Inventory Evidence Chain, Auto-Updating Case File Notebook,
 * and 12 Progressive 3-Tier Hints for "The Midnight Will".
 */

import { isRoomUnlocked, MANOR_ROOMS } from '../../engine3d/manorMap.js';

export const MIDNIGHT_WILL_SECTORS = MANOR_ROOMS.map((r) => ({
  id: r.id,
  code: String(r.index),
  title: r.name,
  act: r.index <= 2 ? 1 : r.index === 3 ? 2 : 3,
}));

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
  const val = ((h - 1) % 12 + 12) % 12 + 1;
  return val;
}

function wrapClockMinute(m) {
  const val = ((m % 60) + 60) % 60;
  return val;
}

export function createInitialMidnightWillState(mission = null) {
  return {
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
      weighedJar: null,
      scaleDials: [0, 0, 0],
      scaleSolved: false,
      redFilterOn: false,
      blueprintDials: ['A', 'A', 'A', 'A'],
      blueprintSolved: false,
      valves: { north: 1, east: 1, south: 1, west: 1 },
      valvesSolved: false,
    },
    library: {
      alibiDials: [0, 0, 0, 0],
      alibiSolved: false,
      inspectedVial: null,
      toxDials: ['A', 'A', 'A', 'A'],
      toxicologySolved: false,
      pulledBooks: [],
      bookcaseSolved: false,
    },
    study: {
      uvActive: false,
      ledgerDials: [0, 0, 0, 0],
      ledgerSolved: false,
      mantelHour: 12,
      mantelMinute: 0,
      clockSolved: false,
      safeDigits: [1, 1, 1, 1],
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
          'Prove 4 facts to open the Final Testament Safe: Killer, Poison, Motive, and Hiding Place.',
        ],
      },
    ],
  };
}

export function canAccessSector(roomState, sectorId) {
  return isRoomUnlocked(roomState, sectorId);
}

export function reduceMidnightWillAction(roomState, action, mission, context = {}) {
  const next = structuredClone(roomState);
  const actor = context?.playerName || 'A player';

  switch (action.type) {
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
        upsertById(next.inventory, { id: 'uv-flashlight', name: 'UV Flashlight', room: 'Room 1A', note: 'Keep for Room 4' });
        upsertById(next.inventory, { id: 'hour-clue', name: 'Hour Clue: 11', room: 'Room 1A', note: mission.foyer.hourClue });
        upsertById(next.notebook, {
          id: 'foyer-a',
          roomId: 'foyer',
          roomLabel: 'Room 1A · Foyer',
          title: 'Coat-Check Box Opened (372)',
          facts: [
            'Recovered: UV Flashlight (save for Room 4).',
            `Hour Clue: "${mission.foyer.hourClue}"`,
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'foyer',
          logs: [`${actor} unlocked the Coat-Check Box (372)! Found UV Flashlight + Hour Clue (11).`],
          toast: { tone: 'teal', text: 'Coat-Check Box opened! UV Flashlight & Hour Clue (11) recovered.' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Padlock did not open. Match Physician – Partner – Niece seat numbers!' },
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
        upsertById(next.inventory, { id: 'pendulum-key', name: 'Pendulum Key', room: 'Room 1B', note: 'Unlocks Grandfather Clock door' });
        upsertById(next.inventory, { id: 'minute-clue', name: 'Minute Clue: 30', room: 'Room 1B', note: mission.foyer.minuteClue });
        upsertById(next.notebook, {
          id: 'foyer-b',
          roomId: 'foyer',
          roomLabel: 'Room 1B · Foyer',
          title: 'Parlor Cryptex Opened (TIME)',
          facts: [
            'Recovered: Pendulum Key (unlocks Grandfather Clock).',
            `Minute Clue: "${mission.foyer.minuteClue}"`,
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'foyer',
          logs: [`${actor} solved the Parlor Cryptex (TIME)! Found Pendulum Key + Minute Clue (30).`],
          toast: { tone: 'teal', text: 'Cryptex unlocked! Pendulum Key & Minute Clue (30) recovered.' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Cryptex jammed. Order the underlined portrait letters I → II → III → IV!' },
      };
    }

    case 'FOYER_UNLOCK_PENDULUM': {
      if (next.foyer.pendulumUnlocked) return { roomState };
      if (!next.foyer.portraitsSolved) {
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'crimson', text: 'Need the Pendulum Key from the Parlor Cryptex (Suspect Portraits)!' },
        };
      }
      next.foyer.pendulumUnlocked = true;
      return {
        roomState: next,
        sound: 'click',
        sectorId: 'foyer',
        toast: { tone: 'teal', text: 'Pendulum door unlocked! Now set the hands to the time of death.' },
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
            toast: { tone: 'crimson', text: 'Unlock the pendulum door with the Pendulum Key from Puzzle 1B first!' },
          };
        }
        next.foyer.pendulumUnlocked = true;
      }
      const { hour, minute } = mission.foyer.clockTarget;
      if (next.foyer.clockHour === hour && next.foyer.clockMinute === minute) {
        next.foyer.clockSolved = true;
        upsertById(next.notebook, {
          id: 'foyer-complete',
          roomId: 'foyer',
          roomLabel: 'Room 1 · Foyer',
          title: 'Grandfather Clock Set (11:30)',
          facts: [
            'Combined Hour (11) + Minute (30) unlocked the latch to Room 2: The Glass Conservatory.',
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'foyer',
          solvedSubsystem: 'The Grand Foyer',
          logs: ['The Grandfather Clock chimes 11:30! The door to Room 2: The Glass Conservatory is OPEN!'],
          toast: { tone: 'teal', text: 'Room 1 cleared! Walk through the North Door to the Glass Conservatory.' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'The latch holds fast. Combine the Hour Clue (1A) and Minute Clue (1B)!' },
      };
    }

    // =====================================================
    // ROOM 2: THE GLASS CONSERVATORY
    // =====================================================
    case 'CONS_WEIGH_JAR': {
      const jarId = String(action.jarId || '');
      if (!mission.conservatory.jars.some((j) => j.id === jarId)) return { roomState };
      next.conservatory.weighedJar = jarId;
      return { roomState: next, sound: 'click' };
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
        upsertById(next.inventory, { id: 'valve-left', name: 'Valve Chart (Left)', room: 'Room 2A', note: mission.conservatory.valveChartLeft });
        upsertById(next.inventory, { id: 'audit-frag-1', name: 'Torn Audit Fragment #1', room: 'Room 2A', note: mission.study.fragment1 });
        upsertById(next.notebook, {
          id: 'cons-a',
          roomId: 'conservatory',
          roomLabel: 'Room 2A · Conservatory',
          title: 'Tool Box Opened (485)',
          facts: [
            'Foxglove is missing 4g (150−146), Hemlock 8g (200−192), Belladonna 5g (110−105).',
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
        toast: { tone: 'crimson', text: 'Wrong code! Subtract Actual weight from Expected weight for each jar.' },
      };
    }

    case 'CONS_TOGGLE_RED_FILTER': {
      next.conservatory.redFilterOn = !next.conservatory.redFilterOn;
      return { roomState: next, sound: 'click' };
    }

    case 'CONS_BLUEPRINT_STEP': {
      if (next.conservatory.blueprintSolved) return { roomState };
      const idx = Number(action.index);
      const delta = Number(action.delta || 0);
      if (idx < 0 || idx > 3) return { roomState };
      next.conservatory.blueprintDials[idx] = stepLetter(next.conservatory.blueprintDials[idx], delta);
      return { roomState: next, sound: 'click' };
    }

    case 'CONS_BLUEPRINT_SUBMIT': {
      if (next.conservatory.blueprintSolved) return { roomState };
      const entered =
        action.code !== undefined ? normalizeCode(action.code) : next.conservatory.blueprintDials.join('');
      if (entered === mission.conservatory.blueprintCode) {
        next.conservatory.blueprintSolved = true;
        next.conservatory.blueprintDials = mission.conservatory.blueprintCode.split('');
        upsertById(next.inventory, { id: 'gardener-note', name: "Gardener's Note", room: 'Room 2B', note: 'Clears Lady Evelyn' });
        upsertById(next.inventory, { id: 'valve-right', name: 'Valve Chart (Right)', room: 'Room 2B', note: mission.conservatory.valveChartRight });
        upsertById(next.notebook, {
          id: 'cons-b',
          roomId: 'conservatory',
          roomLabel: 'Room 2B · Conservatory',
          title: "Gardener's Lockbox Opened (LEAF)",
          facts: [
            mission.conservatory.gardenerNote,
            `Valve Chart Right Half: ${mission.conservatory.valveChartRight}`,
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'conservatory',
          logs: [`${actor} unlocked Gardener's Lockbox (LEAF)! Lady Evelyn cleared + Valve Chart Right (S=4, W=2).`],
          toast: { tone: 'teal', text: "Lockbox opened! Gardener's Note & Valve Chart Right recovered." },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Lockbox stayed shut. Use the red cellophane viewer to read the blue letters!' },
      };
    }

    case 'CONS_VALVE_STEP': {
      if (next.conservatory.valvesSolved) return { roomState };
      const dir = String(action.dir || '');
      if (!['north', 'east', 'south', 'west'].includes(dir)) return { roomState };
      next.conservatory.valves[dir] = stepDigit(next.conservatory.valves[dir], Number(action.delta || 0), 1, 5);
      return { roomState: next, sound: 'click' };
    }

    case 'CONS_VALVE_SUBMIT': {
      if (next.conservatory.valvesSolved) return { roomState };
      const v = next.conservatory.valves;
      const t = mission.conservatory.valveTarget;
      if (v.north === t.north && v.east === t.east && v.south === t.south && v.west === t.west) {
        next.conservatory.valvesSolved = true;
        upsertById(next.inventory, { id: 'library-key', name: 'Library Key', room: 'Room 2C', note: 'Opens Room 3' });
        upsertById(next.notebook, {
          id: 'cons-complete',
          roomId: 'conservatory',
          roomLabel: 'Room 2 · Conservatory',
          title: 'Terrarium Opened (3 – 1 – 4 – 2)',
          facts: [
            'Combined compass valves (North 3, East 1, South 4, West 2) dropped the Library Key.',
            'Room 3: The Library & Apothecary is now unlocked.',
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'conservatory',
          solvedSubsystem: 'The Glass Conservatory',
          logs: ['The brass Library Key drops from the Terrarium! Room 3: The Library & Apothecary is OPEN!'],
          toast: { tone: 'teal', text: 'Library Key dropped! Walk through the North Door to Room 3.' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Water pressure mismatch! Combine North/East (2A) & South/West (2B).' },
      };
    }

    // =====================================================
    // ROOM 3: THE LIBRARY & APOTHECARY
    // =====================================================
    case 'LIB_ALIBI_STEP': {
      if (next.library.alibiSolved) return { roomState };
      const idx = Number(action.index);
      const delta = Number(action.delta || 0);
      if (idx < 0 || idx > 3) return { roomState };
      next.library.alibiDials[idx] = stepDigit(next.library.alibiDials[idx], delta, 0, 9);
      return { roomState: next, sound: 'click' };
    }

    case 'LIB_ALIBI_SUBMIT': {
      if (next.library.alibiSolved) return { roomState };
      const entered =
        action.code !== undefined ? normalizeCode(action.code) : next.library.alibiDials.join('');
      if (entered === mission.library.alibiCode) {
        next.library.alibiSolved = true;
        next.library.alibiDials = mission.library.alibiCode.split('').map(Number);
        upsertById(next.inventory, { id: 'book-part-1', name: 'Book Sequence Part 1', room: 'Room 3A', note: mission.library.bookPart1 });
        upsertById(next.inventory, { id: 'coroner-slip', name: "Coroner's Slip", room: 'Room 3A', note: mission.library.coronerNote });
        upsertById(next.inventory, { id: 'butler-log', name: "Butler's Log (11:15 PM)", room: 'Room 3A', note: 'Shadow left Study at 11:15' });
        upsertById(next.notebook, {
          id: 'lib-a',
          roomId: 'library',
          roomLabel: 'Room 3A · Library',
          title: 'Apothecary Cabinet Opened (6209)',
          facts: [
            'Dr. Croft lied about the Library! A shadow left the Study (0) at 11:15 PM.',
            `Coroner's Slip: "${mission.library.coronerNote}"`,
            `Book Sequence Part 1: ${mission.library.bookPart1}`,
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'library',
          logs: [`${actor} opened the Apothecary Cabinet (6209)! Found Book Sequence Part 1 & Coroner’s Slip.`],
          toast: { tone: 'teal', text: 'Apothecary Cabinet unlocked! Book Part 1 & Coroner’s Slip saved.' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Wrong code! Use Housekeeper – Partner – Physician – Niece room numbers.' },
      };
    }

    case 'LIB_INSPECT_VIAL': {
      const vialId = String(action.vialId || '');
      if (!mission.library.vials.some((v) => v.id === vialId)) return { roomState };
      next.library.inspectedVial = vialId;
      return { roomState: next, sound: 'click' };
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
        next.library.toxicologySolved = true;
        next.library.toxDials = mission.library.toxicologyCode.split('');
        upsertById(next.inventory, { id: 'book-part-2', name: 'Book Sequence Part 2', room: 'Room 3B', note: mission.library.bookPart2 });
        upsertById(next.notebook, {
          id: 'lib-b',
          roomId: 'library',
          roomLabel: 'Room 3B · Library',
          title: 'Desk Drawer Opened (DIGI)',
          facts: [
            'Poison confirmed: Foxglove / Digitalis (clear, odorless, mimicked cardiac arrest).',
            `Book Sequence Part 2: ${mission.library.bookPart2}`,
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'library',
          logs: [`${actor} unlocked the Desk Drawer (DIGI)! Poison confirmed: Foxglove. Found Book Part 2.`],
          toast: { tone: 'teal', text: 'Desk Drawer opened! Foxglove confirmed & Book Part 2 saved.' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Drawer stayed locked. Match the Coroner’s description to a vial base code!' },
      };
    }

    case 'LIB_BOOK_PULL': {
      if (next.library.bookcaseSolved) return { roomState };
      const bid = String(action.bookId || '');
      if (!mission.library.books.some((b) => b.id === bid)) return { roomState };
      const existing = next.library.pulledBooks.indexOf(bid);
      if (existing !== -1) {
        next.library.pulledBooks = next.library.pulledBooks.slice(0, existing);
      } else if (next.library.pulledBooks.length < 4) {
        next.library.pulledBooks.push(bid);
      }
      return { roomState: next, sound: 'click' };
    }

    case 'LIB_BOOK_RESET': {
      if (next.library.bookcaseSolved) return { roomState };
      next.library.pulledBooks = [];
      return { roomState: next, sound: 'click' };
    }

    case 'LIB_BOOK_SUBMIT': {
      if (next.library.bookcaseSolved) return { roomState };
      const seq = next.library.pulledBooks;
      const target = mission.library.bookSequence;
      const ok = seq.length === 4 && seq.every((id, i) => id === target[i]);
      if (ok) {
        next.library.bookcaseSolved = true;
        upsertById(next.notebook, {
          id: 'lib-complete',
          roomId: 'library',
          roomLabel: 'Room 3 · Library',
          title: 'Secret Bookcase Revolved',
          facts: [
            'Pulled Crimson → Gold → Navy → Emerald.',
            "Hidden passage to Room 4: Lord Vance's Study is now OPEN!",
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'library',
          solvedSubsystem: 'The Library & Apothecary',
          logs: ["The bookcase swings open! Enter Room 4: Lord Vance's Study through the North Passage!"],
          toast: { tone: 'teal', text: "Secret Bookcase open! Enter Lord Vance's Study." },
        };
      }
      next.library.pulledBooks = [];
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Books snapped back! Combine Part 1 (Crimson, Gold) + Part 2 (Navy, Emerald).' },
      };
    }

    // =====================================================
    // ROOM 4: LORD VANCE'S STUDY
    // =====================================================
    case 'STUDY_TOGGLE_UV': {
      if (!next.foyer.seatingSolved) {
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'crimson', text: 'You need the UV Flashlight from Room 1A’s Coat-Check Box!' },
        };
      }
      next.study.uvActive = !next.study.uvActive;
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
        upsertById(next.inventory, { id: 'empty-vial', name: 'Empty Foxglove Vial (J.C.)', room: 'Room 4A', note: 'Proves Dr. Croft & Mantel Clock' });
        upsertById(next.inventory, { id: 'clock-tag', name: 'Clock Tag: 5 min FAST', room: 'Room 4A', note: mission.study.clockTag });
        upsertById(next.notebook, {
          id: 'study-a',
          roomId: 'study',
          roomLabel: 'Room 4A · Study',
          title: 'Mantel Clock Box Opened (8841)',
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
          logs: [`${actor} opened the Mantel Clock Box (8841)! Found Empty Foxglove Vial (J.C.) & Clock Tag ("Runs 5 min FAST").`],
          toast: { tone: 'teal', text: 'Mantel Box opened! Vial (J.C.) & Clock Tag ("5 min FAST") found.' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Wrong number! Shine the UV Flashlight and check Fragment #2’s account #.' },
      };
    }

    case 'STUDY_CLOCK_ADJUST': {
      if (next.study.clockSolved) return { roomState };
      if (action.field === 'hour') {
        next.study.mantelHour = wrapClockHour(next.study.mantelHour + Number(action.delta || 0));
      } else if (action.field === 'minute') {
        next.study.mantelMinute = wrapClockMinute(next.study.mantelMinute + Number(action.delta || 0));
      }
      return { roomState: next, sound: 'click' };
    }

    case 'STUDY_CLOCK_SUBMIT': {
      if (next.study.clockSolved) return { roomState };
      const { hour, minute } = mission.study.mantelTarget;
      if (next.study.mantelHour === hour && next.study.mantelMinute === minute) {
        next.study.clockSolved = true;
        upsertById(next.notebook, {
          id: 'study-b',
          roomId: 'study',
          roomLabel: 'Room 4B · Study',
          title: 'Hidden Safe Revealed (11:20)',
          facts: [
            '11:15 PM (accurate hallway time) + 5 min FAST = 11:20.',
            'The wall panel popped open, revealing the Final Testament Safe & Decoder Card!',
          ],
        });
        return {
          roomState: next,
          sound: 'success',
          sectorId: 'study',
          logs: ['The wall panel slides away! The Final Testament Safe & Decoder Card are now revealed!'],
          toast: { tone: 'teal', text: 'Hidden panel opened! Head to the Final Testament Safe!' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Nothing clicked. Add the 5-minute FAST offset to the 11:15 PM Butler’s Log time!' },
      };
    }

    case 'STUDY_SAFE_SET': {
      if (next.study.safeSolved) return { roomState };
      const col = Number(action.colIndex);
      const digit = Number(action.digit);
      if (col < 0 || col > 3 || digit < 1 || digit > 4) return { roomState };
      next.study.safeDigits[col] = digit;
      return { roomState: next, sound: 'click' };
    }

    case 'STUDY_SAFE_SUBMIT': {
      if (next.study.safeSolved) return { roomState };
      if (!next.study.clockSolved) {
        return {
          roomState: next,
          sound: 'error',
          toast: { tone: 'crimson', text: 'Set the Study Mantel Clock (Puzzle 4B) to reveal the Final Testament Safe first!' },
        };
      }
      const entered =
        action.code !== undefined ? normalizeCode(action.code) : next.study.safeDigits.join('');
      if (entered === mission.study.safeCode) {
        next.study.safeSolved = true;
        next.study.safeDigits = mission.study.safeCode.split('').map(Number);
        upsertById(next.inventory, { id: 'signed-will', name: 'Signed Will & Exit Key', room: 'Room 4C', note: 'Case Closed!' });
        upsertById(next.notebook, {
          id: 'case-closed',
          roomId: 'study',
          roomLabel: 'Case Closed',
          title: 'Final Testament Safe Unlocked (2314)',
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
          logs: ['CASE CLOSED! You recovered the Signed Will & Exit Key and escaped Vance Manor!'],
          toast: { tone: 'teal', text: 'Final Testament Safe unlocked! Signed Will recovered — ESCAPE!' },
        };
      }
      return {
        roomState: next,
        sound: 'error',
        wrongAttempt: true,
        toast: { tone: 'crimson', text: 'Safe stays bolted! Recheck Killer, Poison, Motive, and Hiding Place.' },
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
        'Check the seat number for each title listed on the plaque.',
        'Order them Physician, then Partner, then Niece (Seats 3, 7, 2).',
        'Enter 372 to open the Coat-Check Box.',
      ],
    },
    {
      id: 'foyer-portraits',
      roomId: 'foyer',
      roomTitle: 'Room 1 · The Grand Foyer',
      title: '1B — Suspect Portraits & Cryptex',
      solved: Boolean(roomState?.foyer?.portraitsSolved),
      tiers: [
        'Look at the Roman numeral (I–IV) on each portrait frame and its underlined letter.',
        'Sort by numeral: I = T (Marcus), II = I (Evelyn), III = M (Croft), IV = E (Clara).',
        'Spell TIME on the Parlor Cryptex.',
      ],
    },
    {
      id: 'foyer-clock',
      roomId: 'foyer',
      roomTitle: 'Room 1 · The Grand Foyer',
      title: '1C — Grandfather Clock',
      solved: Boolean(roomState?.foyer?.clockSolved),
      tiers: [
        'Unlock the pendulum door using the Pendulum Key from Puzzle 1B first.',
        'Combine the Hour Clue (11) from 1A with the Minute Clue (30) from 1B.',
        'Set the clock hands to 11:30 and press Set Clock.',
      ],
    },
    {
      id: 'cons-scale',
      roomId: 'conservatory',
      roomTitle: 'Room 2 · The Glass Conservatory',
      title: '2A — Missing Grams Scale',
      solved: Boolean(roomState?.conservatory?.scaleSolved),
      tiers: [
        'Click each jar to weigh it on the digital scale, then compare against Expected weights.',
        'Subtract Actual from Expected: Foxglove (150−146), Hemlock (200−192), Belladonna (110−105).',
        'Enter 485 to unlock the Greenhouse Tool Box.',
      ],
    },
    {
      id: 'cons-blueprint',
      roomId: 'conservatory',
      roomTitle: 'Room 2 · The Glass Conservatory',
      title: '2B — Red-Filter Blueprint',
      solved: Boolean(roomState?.conservatory?.blueprintSolved),
      tiers: [
        'Toggle or drag the red cellophane viewer over the scrambled blueprint.',
        'The red filter hides red noise lines, exposing four bold blue letters.',
        'Enter LEAF to unlock the Gardener’s Lockbox.',
      ],
    },
    {
      id: 'cons-valves',
      roomId: 'conservatory',
      roomTitle: 'Room 2 · The Glass Conservatory',
      title: '2C — 4-Valve Terrarium',
      solved: Boolean(roomState?.conservatory?.valvesSolved),
      tiers: [
        'Combine the left chart half (North, East from 2A) with the right chart half (South, West from 2B).',
        'Set North to 3, East to 1, South to 4, and West to 2.',
        'Enter 3 – 1 – 4 – 2 to drop the Library Key.',
      ],
    },
    {
      id: 'lib-alibi',
      roomId: 'library',
      roomTitle: 'Room 3 · The Library & Apothecary',
      title: '3A — Quick Alibi Board',
      solved: Boolean(roomState?.library?.alibiSolved),
      tiers: [
        'Match each witness slip to the room numbers on the Manor Floor Plan.',
        'Plaque order is Housekeeper (Kitchen=6), Partner (Terrace=2), Physician (Study=0!), Niece (Conservatory=9).',
        'Enter 6209 to unlock the Apothecary Cabinet.',
      ],
    },
    {
      id: 'lib-toxicology',
      roomId: 'library',
      roomTitle: 'Room 3 · The Library & Apothecary',
      title: '3B — 4-Vial Toxicology Check',
      solved: Boolean(roomState?.library?.toxicologySolved),
      tiers: [
        'Look for the vial that is "Clear & Odorless" to match the Coroner’s Slip.',
        'Click Vial #4 (Foxglove / Digitalis) to inspect the engraved code underneath.',
        'Enter DIGI to unlock the Desk Drawer.',
      ],
    },
    {
      id: 'lib-bookcase',
      roomId: 'library',
      roomTitle: 'Room 3 · The Library & Apothecary',
      title: '3C — Secret Bookcase',
      solved: Boolean(roomState?.library?.bookcaseSolved),
      tiers: [
        'Combine Book Sequence Part 1 (from 3A) with Part 2 (from 3B).',
        'Part 1 gives 1. Crimson, 2. Gold. Part 2 gives 3. Navy, 4. Emerald.',
        'Pull Crimson → Gold → Navy → Emerald and engage the latch.',
      ],
    },
    {
      id: 'study-ledger',
      roomId: 'study',
      roomTitle: "Room 4 · Lord Vance's Study",
      title: '4A — Two-Piece Embezzlement Ledger',
      solved: Boolean(roomState?.study?.ledgerSolved),
      tiers: [
        'Shine the UV Flashlight brought from Room 1A onto the torn audit fragments.',
        'UV reveals "Mantel Box = Account #". Check Cayman Account # on Fragment #2.',
        'Enter 8841 to unlock the Mantel Clock Box.',
      ],
    },
    {
      id: 'study-clock',
      roomId: 'study',
      roomTitle: "Room 4 · Lord Vance's Study",
      title: '4B — Fast Mantel Clock',
      solved: Boolean(roomState?.study?.clockSolved),
      tiers: [
        'Recall the Butler’s Log: the killer left the Study at 11:15 PM (accurate hallway time).',
        'The Clock Tag says the Study Mantel Clock runs 5 minutes FAST (add 5 minutes).',
        'Set the clock hands to 11:20 to reveal the Final Testament Safe.',
      ],
    },
    {
      id: 'study-safe',
      roomId: 'study',
      roomTitle: "Room 4 · Lord Vance's Study",
      title: '4C — Final Testament Safe',
      solved: Boolean(roomState?.study?.safeSolved),
      tiers: [
        'Answer Killer, Poison, Motive, and Hiding Place using the 1–4 Decoder Card.',
        'Dr. Croft (2), Foxglove (3), Embezzlement (1), Mantel Clock (4).',
        'Enter 2314 to unlock the Final Testament Safe and escape!',
      ],
    },
  ];
}
