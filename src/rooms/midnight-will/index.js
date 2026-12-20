/**
 * The Midnight Will (20-Minute Express Edition) Escape Room Plugin Entry Point.
 */

import { registerRoom } from '../../core/registry.js';
import { getRoomMeta, isRoomSolved, isRoomUnlocked, MANOR_ROOMS, MANOR_WORLD_MAP } from '../../engine3d/manorMap.js';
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
  defaultDurationMinutes: 20,
  durationOptions: [15, 20, 25, 30, 0],
  worldMap: MANOR_WORLD_MAP,
  metadata: {
    title: 'The Midnight Will',
    subtitle: 'Vance Manor Murder Mystery · 20-Minute Express',
    playersLabel: '1–6+ Players (2 Teams of 3)',
    durationLabel: '20 Min Express',
    difficultyLabel: 'Murder Mystery',
    description:
      'At 11:30 PM, Lord Arthur Vance is found poisoned inside his locked study. Split into two teams across 4 Victorian manor rooms, solve 12 fast-paced puzzles in 20 minutes, and open the Final Testament Safe to prove Killer, Poison, Motive, and Hiding Place.',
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
    defaultPlayerName: 'Detective',
    systemName: 'VANCE MANOR',
    heroKicker: '3D MURDER MYSTERY ESCAPE ROOM',
    heroTitle: 'Unmask the Killer. Beat Midnight. Escape Vance Manor.',
    heroLead:
      'Lord Arthur Vance was poisoned at 11:30 PM. Host a room straight from your browser, share the code or QR invite, split into two teams across 4 Victorian manor rooms, and unlock the Final Testament Safe in 20 minutes.',
    hostBtnLabel: 'Host The Midnight Will',
    soloBtnLabel: 'Play Solo Investigation',
    joinNameLabel: 'Your Investigator Name',
    joinNamePlaceholder: 'e.g. DetectiveAlex',
    joinBtnLabel: 'Join Team',
    lobbySubtitle: 'Choose your Team 1 or Team 2 investigator role, then enter Vance Manor!',
    rolesHeading: 'Choose Your Investigator Role & Team',
    rolesMultiHint: 'With 7+ players, teammates share roles cleanly across Team 1 (Puzzle A) and Team 2 (Puzzle B).',
    rolesSoloHint: 'With fewer than 6 players, unclaimed role dossiers automatically unlock inside your Case File drawer.',
    rosterHeading: 'Investigation Team',
    readyHeading: 'Ready to Enter Vance Manor (11:30 PM Lockdown)',
    launchBtnLabel: 'Begin Investigation',
    chatTitle: 'Team Radio',
    chatPlaceholder: 'Share clues (shows bubble)...',
    callHelpLabel: 'Call Team Here',
    drawerTitle: 'Case File Drawer',
    clueTabLabel: 'Role Brief',
    notebookTabLabel: 'Case File',
    notesTabLabel: 'Notes',
    drawerToggleLabel: 'Case File & Brief',
    hintsModalTitle: 'Investigation Hints (Unlocked Rooms)',
    yourRoleLabel: 'Your Role',
    sharedRoleLabel: 'Shared Role',
    notebookIntro: 'Physical evidence and key deductions discovered across Rooms 1–4 appear here automatically.',
    lockedSectorMsg: 'That door is still locked. Solve this room’s puzzles first!',
    timeoutMsg: '20 minutes elapsed — Vance Manor security lockdown sealed permanently.',
    joinedMsg: (name) => `${name} entered Vance Manor.`,
    rejoinedMsg: (name) => `${name} returned to the investigation.`,
    playAgainMsg: () => 'Resetting Vance Manor for a fresh 20-minute investigation.',
    victoryTitle: 'Case Closed — You Escaped Vance Manor!',
    victoryDesc: 'Your team solved all 4 manor rooms, unlocked the Final Testament Safe, and recovered Lord Vance’s Signed Will in time!',
    timeoutTitle: 'Out of Time — Manor Lockdown Sealed',
    timeoutDesc: 'The 20-minute security lockdown expired before the Final Testament Safe was opened. Gather your team and try again!',
    replayNote: 'Playing again resets all 4 rooms and timers to 20:00 for a fresh run.',
    scriptedBadge: 'Canonical 20-Min Case',
    seedLabel: 'Case Edition',
  },
  roles: MIDNIGHT_WILL_ROLES,
  sectors: MIDNIGHT_WILL_SECTORS,
  generateMission: generateMidnightWillMission,
  createInitialState: createInitialMidnightWillState,
  reduceAction: reduceMidnightWillAction,
  shouldTick: () => false,
  getIntroMessage() {
    return '11:30 PM Lockdown Active! Split into Team 1 (Coat-Check Box) and Team 2 (Suspect Portraits), then reunite at the Grandfather Clock.';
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
