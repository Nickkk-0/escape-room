/**
 * The Midnight Will (20-Minute Express Edition) Escape Room Plugin Entry Point.
 */

import { registerRoom } from '../../core/registry.js';
import {
  getRoomMeta,
  isRoomSolved,
  isRoomUnlocked,
  MANOR_ROOMS,
  MANOR_WORLD_MAP,
  WAITING_ROOM_WORLD_MAP,
} from '../../engine3d/manorMap.js';
import { escapeHtml } from '../../ui/dom.js';
import { generateMidnightWillMission } from './generator.js';
import { bindMidnightWillPanelEvents, renderMidnightWillPanel } from './panels.js';
import { MIDNIGHT_WILL_ROLES, renderMidnightWillDossier } from './roles.js';
import {
  canAccessSector,
  createInitialMidnightWillState,
  getMidnightWillHints,
  MIDNIGHT_WILL_SECTORS,
  reduceMidnightWillAction,
} from './state.js';

export const midnightWillRoom = {
  id: 'midnight-will',
  available: true,
  isScripted: true,
  use3DWaitingRoom: true,
  skipLobbyInSolo: true,
  waitingWorldMap: WAITING_ROOM_WORLD_MAP,
  defaultDurationMinutes: 20,
  durationOptions: [15, 20, 25, 30, 0],
  worldMap: MANOR_WORLD_MAP,
  metadata: {
    title: 'The Midnight Will',
    subtitle: 'Vance Manor Murder Mystery · 20-Minute Express',
    playersLabel: '1–6+ Players',
    durationLabel: '20 Min Express',
    difficultyLabel: 'Murder Mystery',
    description:
      'At 11:30 PM, Lord Arthur Vance is found poisoned inside his locked study. Explore 4 Victorian manor rooms together, solve 12 fast-paced puzzles in 20 minutes, and open the Final Testament Safe to prove Killer, Poison, Motive, and Hiding Place.',
    bannerSvg: `
      <svg viewBox="0 0 640 360" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="mwNightSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0b0e18"/>
            <stop offset="100%" stop-color="#1a1418"/>
          </linearGradient>
          <radialGradient id="mwMoonGlow" cx="76%" cy="24%" r="36%">
            <stop offset="0%" stop-color="#f2e6c9" stop-opacity="0.45"/>
            <stop offset="45%" stop-color="#8b99b8" stop-opacity="0.16"/>
            <stop offset="100%" stop-color="#0b0e18" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="640" height="360" fill="url(#mwNightSky)"/>
        <rect width="640" height="360" fill="url(#mwMoonGlow)"/>
        <!-- Full Moon -->
        <circle cx="488" cy="86" r="38" fill="#efe6cf" opacity="0.92"/>
        <circle cx="476" cy="78" r="6" fill="#d9ceb2" opacity="0.5"/>
        <circle cx="502" cy="98" r="4.5" fill="#d9ceb2" opacity="0.4"/>
        <!-- Distant Manor Silhouette -->
        <g fill="#0e0c10" stroke="#e8a435" stroke-opacity="0.28" stroke-width="1">
          <rect x="86" y="170" width="468" height="145"/>
          <polygon points="86,170 156,120 226,170"/>
          <polygon points="414,170 484,120 554,170"/>
          <polygon points="212,170 320,96 428,170"/>
          <rect x="292" y="122" width="56" height="48"/>
        </g>
        <!-- Lit Gothic Windows -->
        <g fill="#e8a435" opacity="0.72">
          <rect x="134" y="198" width="18" height="28" rx="9"/>
          <rect x="170" y="198" width="18" height="28" rx="9"/>
          <rect x="452" y="198" width="18" height="28" rx="9"/>
          <rect x="488" y="198" width="18" height="28" rx="9"/>
          <rect x="134" y="250" width="18" height="30" rx="2"/>
          <rect x="488" y="250" width="18" height="30" rx="2"/>
        </g>
        <!-- Glowing Grandfather Clock Emblem at 11:30 -->
        <g transform="translate(320,218)">
          <circle cx="0" cy="0" r="44" fill="#17120e" stroke="#e8a435" stroke-width="3.5"/>
          <circle cx="0" cy="0" r="36" fill="#f1e6cf"/>
          <line x1="0" y1="0" x2="0" y2="-20" stroke="#1e1712" stroke-width="3.5" stroke-linecap="round" transform="rotate(345)"/>
          <line x1="0" y1="0" x2="0" y2="-28" stroke="#9e2a34" stroke-width="2.5" stroke-linecap="round" transform="rotate(180)"/>
          <circle cx="0" cy="0" r="3.5" fill="#e8a435"/>
        </g>
        <!-- Ground Mist -->
        <rect x="0" y="300" width="640" height="60" fill="#07080d" opacity="0.9"/>
        <text x="26" y="34" fill="#e8a435" font-family="IBM Plex Mono, monospace" font-size="12" font-weight="700">4 MANOR ROOMS · 12 PUZZLES // VANCE MANOR</text>
        <text x="26" y="334" fill="#b7a78e" font-family="IBM Plex Mono, monospace" font-size="11">11:30 PM LOCKDOWN · KILLER · POISON · MOTIVE · HIDING PLACE</text>
      </svg>
    `,
  },
  ui: {
    defaultPlayerName: 'Player',
    systemName: 'VANCE MANOR',
    heroKicker: '3D MURDER MYSTERY ESCAPE ROOM',
    heroTitle: 'Unmask the Killer. Beat Midnight. Escape Vance Manor.',
    heroLead:
      'Lord Arthur Vance was poisoned at 11:30 PM. Host a room straight from your browser, share the code or QR invite, explore 4 Victorian manor rooms together, and unlock the Final Testament Safe in 20 minutes.',
    hostBtnLabel: 'Host The Midnight Will',
    soloBtnLabel: 'Play Solo Investigation',
    joinNameLabel: 'Your Name',
    joinNamePlaceholder: 'e.g. Alex',
    joinBtnLabel: 'Join Room',
    lobbySubtitle: 'Gather your players, check the settings, and enter Vance Manor!',
    rosterHeading: 'Players',
    readyHeading: 'Ready to Enter Vance Manor (11:30 PM Lockdown)',
    launchBtnLabel: 'Begin Investigation',
    chatTitle: 'Manor Chat',
    chatPlaceholder: 'Share clues (shows bubble)...',
    callHelpLabel: 'Call Players Here',
    drawerTitle: 'Case File Drawer',
    clueTabLabel: 'Case Brief',
    notebookTabLabel: 'Case File',
    notesTabLabel: 'Notes',
    drawerToggleLabel: 'Case File',
    hintsModalTitle: 'Investigation Hints (Unlocked Rooms)',
    yourRoleLabel: 'Player',
    notebookIntro: 'Physical evidence and key deductions discovered across Rooms 1–4 appear here automatically.',
    lockedSectorMsg: 'That door is still locked. Solve this room’s puzzles first!',
    timeoutMsg: '20 minutes elapsed — Vance Manor security lockdown sealed permanently.',
    joinedMsg: (name) => `${name} entered Vance Manor.`,
    rejoinedMsg: (name) => `${name} returned to the investigation.`,
    playAgainMsg: () => 'Resetting Vance Manor for a fresh 20-minute investigation.',
    victoryTitle: 'Case Closed — You Escaped Vance Manor!',
    victoryDesc: 'You solved all 4 manor rooms, unlocked the Final Testament Safe, and recovered Lord Vance’s Signed Will in time!',
    timeoutTitle: 'Out of Time — Manor Lockdown Sealed',
    timeoutDesc: 'The 20-minute security lockdown expired before the Final Testament Safe was opened. Regroup and try again!',
    replayNote: 'Playing again resets all 4 rooms and timers to 20:00 for a fresh run.',
    scriptedBadge: 'Canonical 20-Min Case',
    seedLabel: 'Case Edition',
  },
  roles: MIDNIGHT_WILL_ROLES,
  sectors: MIDNIGHT_WILL_SECTORS,
  generateMission: generateMidnightWillMission,
  createInitialState: createInitialMidnightWillState,
  reduceAction: reduceMidnightWillAction,
  onPlayerDisconnect(roomState, player) {
    if (!roomState || !player?.id || roomState.heldItems?.[player.id] !== 'uv-flashlight') {
      return roomState;
    }
    const next = structuredClone(roomState);
    const validRooms = new Set(MANOR_ROOMS.map((r) => r.id));
    const roomId = validRooms.has(player.sectorId) ? player.sectorId : 'foyer';
    next.heldItems[player.id] = null;
    if (next.uvOnByPlayer) next.uvOnByPlayer[player.id] = false;
    next.droppedItems = (Array.isArray(next.droppedItems) ? next.droppedItems : []).filter(
      (d) => d.itemId !== 'uv-flashlight',
    );
    next.droppedItems.push({
      itemId: 'uv-flashlight',
      roomId,
      x: 0,
      z: 1.5,
      droppedBy: player.name || 'Player',
    });
    return next;
  },
  shouldTick: () => false,
  getIntroMessage() {
    return '11:30 PM Lockdown Active! Search the Grand Foyer for the loose UV Flashlight, inspect the Coat Rack & Guestbook, shine UV on the 4 East Wall Portraits, and set the Grandfather Clock!';
  },
  handleDirectInteract(hotspotId, roomState, _mission, playerId) {
    const held = roomState?.heldItems?.[playerId] || null;

    // Pick up any item dropped on the floor by a player
    if (hotspotId.startsWith('dropped-')) {
      return { type: 'PICKUP_ITEM', itemId: hotspotId.slice('dropped-'.length) };
    }

    // Room 1 direct 3D actions
    if (hotspotId === 'foyer-uv-pickup') {
      return { type: 'PICKUP_ITEM', itemId: 'uv-flashlight' };
    }
    if (hotspotId === 'foyer-clock' && held === 'pendulum-key' && !roomState?.foyer?.pendulumUnlocked) {
      return { type: 'FOYER_UNLOCK_PENDULUM' };
    }

    // Room 2 direct 3D actions
    if (hotspotId === 'cons-jar-foxglove') return { type: 'PICKUP_ITEM', itemId: 'jar-foxglove' };
    if (hotspotId === 'cons-jar-hemlock') return { type: 'PICKUP_ITEM', itemId: 'jar-hemlock' };
    if (hotspotId === 'cons-jar-belladonna') return { type: 'PICKUP_ITEM', itemId: 'jar-belladonna' };
    if (hotspotId === 'cons-scale' && held && held.startsWith('jar-')) {
      return { type: 'CONS_WEIGH_JAR', jarId: held.replace('jar-', '') };
    }
    if (hotspotId === 'cons-mirror-m1') return { type: 'CONS_MIRROR_ROTATE', mirrorId: 'm1', delta: 1 };
    if (hotspotId === 'cons-mirror-m2') return { type: 'CONS_MIRROR_ROTATE', mirrorId: 'm2', delta: 1 };
    if (hotspotId === 'cons-mirror-m3') return { type: 'CONS_MIRROR_ROTATE', mirrorId: 'm3', delta: 1 };
    if (hotspotId === 'cons-valve-north') return { type: 'CONS_VALVE_STEP', dir: 'north', delta: 1 };
    if (hotspotId === 'cons-valve-east') return { type: 'CONS_VALVE_STEP', dir: 'east', delta: 1 };
    if (hotspotId === 'cons-valve-south') return { type: 'CONS_VALVE_STEP', dir: 'south', delta: 1 };
    if (hotspotId === 'cons-valve-west') return { type: 'CONS_VALVE_STEP', dir: 'west', delta: 1 };
    if (hotspotId === 'cons-library-key') return { type: 'CONS_PICKUP_LIBRARY_KEY' };
    if (hotspotId === 'cons-north-door') return { type: 'CONS_UNLOCK_LIBRARY_DOOR' };

    // Room 3 direct 3D actions
    if (hotspotId === 'lib-slip-1') return { type: 'LIB_READ_SLIP', slipId: 'slip-1' };
    if (hotspotId === 'lib-slip-2') return { type: 'LIB_READ_SLIP', slipId: 'slip-2' };
    if (hotspotId === 'lib-slip-3') return { type: 'LIB_READ_SLIP', slipId: 'slip-3' };
    if (hotspotId === 'lib-slip-4') return { type: 'LIB_READ_SLIP', slipId: 'slip-4' };
    if (hotspotId === 'lib-vial-1') return { type: 'PICKUP_ITEM', itemId: 'vial-1' };
    if (hotspotId === 'lib-vial-2') return { type: 'PICKUP_ITEM', itemId: 'vial-2' };
    if (hotspotId === 'lib-vial-3') return { type: 'PICKUP_ITEM', itemId: 'vial-3' };
    if (hotspotId === 'lib-vial-4') return { type: 'PICKUP_ITEM', itemId: 'vial-4' };
    if (hotspotId === 'lib-burner' && held && held.startsWith('vial-')) {
      return { type: 'LIB_TEST_VIAL', vialId: held };
    }
    if (hotspotId === 'lib-toxicology' && held && held.startsWith('vial-') && !roomState?.library?.toxicologySolved) {
      return { type: 'LIB_SLOT_VIAL', vialId: held };
    }
    if (hotspotId === 'lib-book-pickup-gold') return { type: 'PICKUP_ITEM', itemId: 'book-gold' };
    if (hotspotId === 'lib-book-pickup-emerald') return { type: 'PICKUP_ITEM', itemId: 'book-emerald' };
    if (hotspotId === 'lib-bookcase' && (held === 'book-gold' || held === 'book-emerald')) {
      return { type: 'LIB_SHELVE_BOOK', bookId: held };
    }
    if (hotspotId === 'lib-switch-crimson') return { type: 'LIB_BOOK_PULL', bookId: 'crimson' };
    if (hotspotId === 'lib-switch-gold') {
      if (held === 'book-gold' && !roomState?.library?.shelvedBooks?.includes('gold')) {
        return { type: 'LIB_SHELVE_BOOK', bookId: 'gold' };
      }
      return { type: 'LIB_BOOK_PULL', bookId: 'gold' };
    }
    if (hotspotId === 'lib-switch-navy') return { type: 'LIB_BOOK_PULL', bookId: 'navy' };
    if (hotspotId === 'lib-switch-emerald') {
      if (held === 'book-emerald' && !roomState?.library?.shelvedBooks?.includes('emerald')) {
        return { type: 'LIB_SHELVE_BOOK', bookId: 'emerald' };
      }
      return { type: 'LIB_BOOK_PULL', bookId: 'emerald' };
    }

    // Room 4 direct 3D actions
    if (hotspotId === 'study-tongs') return { type: 'PICKUP_ITEM', itemId: 'fireplace-tongs' };
    if (hotspotId === 'study-fireplace') return { type: 'STUDY_RESCUE_FRAG2' };
    if (hotspotId === 'study-ledger' && held === 'audit-frag-2' && !roomState?.study?.ledgerAssembled) {
      return { type: 'STUDY_ASSEMBLE_LEDGER' };
    }
    if (hotspotId === 'study-sconce') return { type: 'STUDY_PULL_SCONCE' };
    if (hotspotId === 'study-will') return { type: 'STUDY_GRAB_WILL' };

    return null;
  },
  canAccessSector,
  getRoomMeta,
  isRoomUnlocked,
  getHints: getMidnightWillHints,
  renderPanel: renderMidnightWillPanel,
  bindPanelEvents: bindMidnightWillPanelEvents,
  renderDossier: renderMidnightWillDossier,
  renderDebriefExtra(roomState, mission) {
    if (!roomState?.study?.safeSolved || !mission?.objective) return '';
    const obj = mission.objective;
    return `
      <section class="plate" style="padding:20px;">
        <h2 style="font-size:18px; margin-bottom:12px; color:var(--amber);">Proven Verdict — Final Testament Safe (2314)</h2>
        <div class="mw-verdict-grid">
          <div class="well mw-verdict-card">
            <span class="readout-cell-label">The Killer (2)</span>
            <strong>${escapeHtml(obj.killer)}</strong>
          </div>
          <div class="well mw-verdict-card">
            <span class="readout-cell-label">The Poison (3)</span>
            <strong>${escapeHtml(obj.poison)}</strong>
          </div>
          <div class="well mw-verdict-card">
            <span class="readout-cell-label">The Motive (1)</span>
            <strong>${escapeHtml(obj.motive)}</strong>
          </div>
          <div class="well mw-verdict-card">
            <span class="readout-cell-label">Hiding Place (4)</span>
            <strong>${escapeHtml(obj.hidingPlace)}</strong>
          </div>
        </div>
      </section>
    `;
  },
  getProgressPips(roomState) {
    return MANOR_ROOMS.map((rm) => {
      const solved = isRoomSolved(roomState, rm.id);
      const unlocked = isRoomUnlocked(roomState, rm.id);
      return {
        code: unlocked ? rm.code : '???',
        title: unlocked ? rm.name : 'Locked Room (Solve earlier room to reveal)',
        state: solved ? 'solved' : unlocked ? 'unlocked' : 'locked',
      };
    });
  },
  getSummaryBreakdown(roomState) {
    return [
      { label: 'The Grand Foyer', done: isRoomSolved(roomState, 'foyer') },
      { label: 'The Glass Conservatory', done: isRoomSolved(roomState, 'conservatory') },
      { label: 'The Library & Apothecary', done: isRoomSolved(roomState, 'library') },
      { label: "Lord Vance's Study", done: isRoomSolved(roomState, 'study') },
    ];
  },
};

registerRoom(midnightWillRoom);
