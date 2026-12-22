/**
 * The Midnight Will — Single-Room Detective Case Escape Room Plugin Entry Point.
 */

import { registerRoom } from '../../core/registry.js';
import {
  getRoomMeta,
  isRoomUnlocked,
  MANOR_WORLD_MAP,
  MANOR_ZONES,
  WAITING_ROOM_WORLD_MAP,
} from '../../engine3d/manorMap.js';
import { escapeHtml } from '../../ui/dom.js';
import { generateMidnightWillMission } from './generator.js';
import { bindMidnightWillPanelEvents, renderMidnightWillPanel } from './panels.js';
import { MIDNIGHT_WILL_ROLES, renderMidnightWillDossier } from './roles.js';
import {
  canAccessMidnightWillSector,
  createInitialMidnightWillState,
  getMidnightWillHints,
  isUvActiveForPlayer,
  MIDNIGHT_WILL_SECTORS,
  reduceMidnightWillAction,
} from './state.js';

function getZoneCenter(zoneId) {
  const z = MANOR_ZONES.find((zone) => zone.id === zoneId) || MANOR_ZONES[0];
  return {
    x: Number(((z.minX + z.maxX) / 2).toFixed(2)),
    z: Number(((z.minZ + z.maxZ) / 2).toFixed(2)),
  };
}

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
    subtitle: 'Vance Manor Hall · Single-Room Detective Case',
    playersLabel: '1–6+ Players',
    durationLabel: '20 Min Case',
    difficultyLabel: 'Murder Mystery',
    description:
      'At 11:30 PM, Lord Arthur Vance is found poisoned in his study. Explore all 4 open areas of Vance Manor Hall together (Detective Area, Greenhouse, Kitchen, and Study & Fireplace) and crack the Final Will Safe (WHO · HOW · WHY · WHERE) in 20 minutes.',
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
        <!-- Glowing Clock Emblem at 11:30 -->
        <g transform="translate(320,218)">
          <circle cx="0" cy="0" r="44" fill="#17120e" stroke="#e8a435" stroke-width="3.5"/>
          <circle cx="0" cy="0" r="36" fill="#f1e6cf"/>
          <line x1="0" y1="0" x2="0" y2="-20" stroke="#1e1712" stroke-width="3.5" stroke-linecap="round" transform="rotate(345)"/>
          <line x1="0" y1="0" x2="0" y2="-28" stroke="#9e2a34" stroke-width="2.5" stroke-linecap="round" transform="rotate(180)"/>
          <circle cx="0" cy="0" r="3.5" fill="#e8a435"/>
        </g>
        <!-- Ground Mist -->
        <rect x="0" y="300" width="640" height="60" fill="#07080d" opacity="0.9"/>
        <text x="26" y="34" fill="#e8a435" font-family="IBM Plex Mono, monospace" font-size="12" font-weight="700">UNIFIED MANOR HALL · 4 OPEN AREAS // VANCE MANOR</text>
        <text x="26" y="334" fill="#b7a78e" font-family="IBM Plex Mono, monospace" font-size="11">11:30 PM CASE · WHO · HOW · WHY · WHERE</text>
      </svg>
    `,
  },
  ui: {
    defaultPlayerName: 'Player',
    systemName: 'VANCE MANOR',
    heroKicker: '3D MURDER MYSTERY ESCAPE ROOM',
    heroTitle: 'Unmask the Killer. Beat Midnight. Escape Vance Manor.',
    heroLead:
      'Lord Arthur Vance was poisoned at 11:30 PM. Host a room straight from your browser, share the code or QR invite, explore all 4 open areas of Vance Manor Hall together, and unlock the Final Will Safe in 20 minutes.',
    hostBtnLabel: 'Host The Midnight Will',
    soloBtnLabel: 'Play Solo Investigation',
    joinNameLabel: 'Your Name',
    joinNamePlaceholder: 'e.g. Alex',
    joinBtnLabel: 'Join Room',
    lobbySubtitle: 'Gather your players, check the settings, and enter Vance Manor Hall!',
    rosterHeading: 'Players',
    readyHeading: 'Ready to Enter Vance Manor Hall (11:30 PM)',
    launchBtnLabel: 'Begin Investigation',
    chatTitle: 'Manor Chat',
    chatPlaceholder: 'Share clues (shows bubble)...',
    callHelpLabel: 'Call Players Here',
    drawerTitle: 'Case File Drawer',
    clueTabLabel: 'Case Brief',
    notebookTabLabel: 'Case File',
    notesTabLabel: 'Notes',
    drawerToggleLabel: 'Case File',
    hintsModalTitle: 'Investigation Hints (All 4 Areas)',
    yourRoleLabel: 'Player',
    notebookIntro: 'Physical evidence and key deductions discovered across all 4 areas appear here automatically.',
    lockedSectorMsg: 'That area is open—walk through the 5-meter archways to explore!',
    timeoutMsg: '20 minutes elapsed — Vance Manor security lockdown sealed permanently.',
    joinedMsg: (name) => `${name} entered Vance Manor Hall.`,
    rejoinedMsg: (name) => `${name} returned to the investigation.`,
    playAgainMsg: () => 'Resetting Vance Manor Hall for a fresh 20-minute investigation.',
    victoryTitle: 'Case Closed — You Escaped Vance Manor!',
    victoryDesc: 'You proved WHO, HOW, WHY, and WHERE across Vance Manor Hall, unlocked the Final Will Safe, and secured Lord Vance’s Signed Will in time!',
    timeoutTitle: 'Out of Time — Manor Lockdown Sealed',
    timeoutDesc: 'The 20-minute security lockdown expired before the Final Will Safe was opened. Regroup and try again!',
    replayNote: 'Playing again resets all 4 areas and timers to 20:00 for a fresh run.',
    scriptedBadge: 'Single-Room Detective Case',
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
    const center = getZoneCenter(player.sectorId);
    delete next.heldItems[player.id];
    if (next.uvOnByPlayer) delete next.uvOnByPlayer[player.id];
    next.droppedItems = (Array.isArray(next.droppedItems) ? next.droppedItems : []).filter(
      (d) => d.itemId !== 'uv-flashlight',
    );
    next.droppedItems.push({
      id: `drop-uv-${Date.now().toString(36)}`,
      itemId: 'uv-flashlight',
      roomId: 'manor-hall',
      x: center.x,
      z: center.z,
      droppedBy: player.name || 'Player',
    });
    return next;
  },
  shouldTick: () => false,
  getIntroMessage() {
    return 'Welcome to Vance Manor Hall! All 4 areas are open from the start: inspect the Crime Scene & UV Flashlight (SW), Greenhouse (NW), Kitchen (NE), and Study & Fireplace (SE) to prove WHO, HOW, WHY, and WHERE!';
  },
  handleDirectInteract(hotspotId, roomState, _mission, playerId) {
    const held = roomState?.heldItems?.[playerId] || null;
    const uvOn = isUvActiveForPlayer(roomState, playerId);

    // Pick up any item dropped on the floor by a player
    if (hotspotId.startsWith('dropped-')) {
      return { type: 'PICKUP_ITEM', itemId: hotspotId.slice('dropped-'.length) };
    }

    // Area 1 (SW) — Detective Area
    if (hotspotId === 'det-uv-pickup') {
      return { type: 'PICKUP_ITEM', itemId: 'uv-flashlight' };
    }
    if (hotspotId === 'det-will') {
      return { type: 'CASE_GRAB_WILL' };
    }

    // Area 2 (NW) — Greenhouse
    if (hotspotId === 'gh-jar-foxglove') return { type: 'PICKUP_ITEM', itemId: 'jar-foxglove' };
    if (hotspotId === 'gh-jar-hemlock') return { type: 'PICKUP_ITEM', itemId: 'jar-hemlock' };
    if (hotspotId === 'gh-jar-belladonna') return { type: 'PICKUP_ITEM', itemId: 'jar-belladonna' };
    if (hotspotId === 'gh-scale' && held && held.startsWith('jar-')) {
      return { type: 'GH_WEIGH_JAR', jarId: held.replace('jar-', '') };
    }

    // Area 3 (NE) — Kitchen
    if (hotspotId === 'kit-counter' && uvOn) {
      return { type: 'KIT_SCAN_COUNTER' };
    }
    if (hotspotId === 'kit-bottle-1') return { type: 'PICKUP_ITEM', itemId: 'bottle-1' };
    if (hotspotId === 'kit-bottle-2') return { type: 'PICKUP_ITEM', itemId: 'bottle-2' };
    if (hotspotId === 'kit-bottle-3') return { type: 'PICKUP_ITEM', itemId: 'bottle-3' };
    if (hotspotId === 'kit-bottle-4') return { type: 'PICKUP_ITEM', itemId: 'bottle-4' };
    if (hotspotId === 'kit-stove' && held && held.startsWith('bottle-')) {
      return { type: 'KIT_TEST_BOTTLE', bottleId: held };
    }
    if (hotspotId === 'kit-pantry' && held && held.startsWith('bottle-') && !roomState?.kitchen?.pantrySolved) {
      return { type: 'KIT_SLOT_BOTTLE', bottleId: held };
    }

    // Area 4 (SE) — Study & Fireplace
    if (hotspotId === 'study-tongs') return { type: 'PICKUP_ITEM', itemId: 'fireplace-tongs' };
    if (hotspotId === 'study-fireplace') return { type: 'STUDY_RESCUE_LETTER2' };
    if (hotspotId === 'study-desk' && held === 'letter-half-2' && !roomState?.study?.letterAssembled) {
      return { type: 'STUDY_ASSEMBLE_LETTER' };
    }
    if (hotspotId === 'study-vial-pickup') return { type: 'STUDY_TAKE_VIAL' };

    return null;
  },
  canAccessSector: canAccessMidnightWillSector,
  getRoomMeta,
  isRoomUnlocked,
  getHints: getMidnightWillHints,
  renderPanel: renderMidnightWillPanel,
  bindPanelEvents: bindMidnightWillPanelEvents,
  renderDossier: renderMidnightWillDossier,
  renderDebriefExtra(roomState, mission) {
    if (!roomState?.detective?.safeSolved || !mission?.objective) return '';
    const obj = mission.objective;
    return `
      <section class="plate" style="padding:20px;">
        <h2 style="font-size:18px; margin-bottom:12px; color:var(--amber);">Proven Verdict — Final Will Safe (2314)</h2>
        <div class="mw-verdict-grid">
          <div class="well mw-verdict-card">
            <span class="readout-cell-label">WHO · Killer (2)</span>
            <strong>${escapeHtml(obj.killer)}</strong>
          </div>
          <div class="well mw-verdict-card">
            <span class="readout-cell-label">HOW · Poison (3)</span>
            <strong>${escapeHtml(obj.poison)}</strong>
          </div>
          <div class="well mw-verdict-card">
            <span class="readout-cell-label">WHY · Motive (1)</span>
            <strong>${escapeHtml(obj.motive)}</strong>
          </div>
          <div class="well mw-verdict-card">
            <span class="readout-cell-label">WHERE · Hiding Place (4)</span>
            <strong>${escapeHtml(obj.hidingPlace)}</strong>
          </div>
        </div>
      </section>
    `;
  },
  getProgressPips(roomState) {
    const pillars = roomState?.pillars || {};
    return [
      {
        code: 'WHO',
        title: pillars.killer ? 'Killer Proven: Dr. Julian Croft' : 'WHO — Prove the Killer',
        state: pillars.killer ? 'solved' : 'unlocked',
      },
      {
        code: 'HOW',
        title: pillars.poison ? 'Poison Proven: Foxglove Extract' : 'HOW — Prove the Poison',
        state: pillars.poison ? 'solved' : 'unlocked',
      },
      {
        code: 'WHY',
        title: pillars.motive ? 'Motive Proven: $250,000 Embezzlement' : 'WHY — Prove the Motive',
        state: pillars.motive ? 'solved' : 'unlocked',
      },
      {
        code: 'WHERE',
        title: pillars.hidingPlace ? 'Hiding Place Proven: Study Mantel Clock' : 'WHERE — Prove the Hiding Place',
        state: pillars.hidingPlace ? 'solved' : 'unlocked',
      },
    ];
  },
  getSummaryBreakdown(roomState) {
    const pillars = roomState?.pillars || {};
    return [
      { label: 'WHO — Killer (Dr. Croft)', done: Boolean(pillars.killer) },
      { label: 'HOW — Poison (Foxglove)', done: Boolean(pillars.poison) },
      { label: 'WHY — Motive (Embezzlement)', done: Boolean(pillars.motive) },
      { label: 'WHERE — Hiding Place (Mantel Clock)', done: Boolean(pillars.hidingPlace) },
      { label: 'Final Will Safe (2314)', done: Boolean(roomState?.detective?.safeSolved) },
    ];
  },
};

registerRoom(midnightWillRoom);
