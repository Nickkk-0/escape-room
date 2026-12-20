/**
 * Space Station: Helios-9 Escape Room Plugin Entry Point (Isolated Rooms & Chained Puzzles Edition).
 */

import { registerRoom } from '../../core/registry.js';
import {
  getRoomMeta,
  isRoomSolved,
  isRoomUnlocked,
  SPACE_STATION_WORLD_MAP,
  STATION_ROOMS,
} from '../../engine3d/stationMap.js';
import { generateHeliosMission } from './generator.js';
import { bindSpaceStationPanelEvents, renderSpaceStationPanel } from './panels.js';
import { renderSpaceStationDossier, SPACE_STATION_ROLES } from './roles.js';
import {
  canAccessSector,
  createInitialSpaceStationState,
  getSpaceStationHints,
  onSpaceStationTick,
  POD_PAD_WINDOW_MS,
  reduceSpaceStationAction,
  SPACE_STATION_SECTORS,
} from './state.js';

export const spaceStationRoom = {
  id: 'space-station',
  available: false,
  defaultDurationMinutes: 40,
  durationOptions: [30, 40, 45, 60, 0],
  worldMap: SPACE_STATION_WORLD_MAP,
  metadata: {
    title: 'Space Station: Helios-9',
    subtitle: '3D Walkable Co-op Space Adventure',
    playersLabel: '1–12+ Players (6 Crew Suits)',
    durationLabel: '40 Min Default',
    difficultyLabel: 'Deduction & Teamwork',
    description:
      'Explore 6 isolated 3D station rooms as blocky astronauts! Team up across 6 crew suits with true cooperative clues, chain together puzzles to unlock each airlock, log discoveries in your Mission Notebook, and launch the Escape Pod.',
    bannerSvg: `
      <svg viewBox="0 0 640 360" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="ssHeroSky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#060c14"/>
            <stop offset="100%" stop-color="#102133"/>
          </linearGradient>
          <radialGradient id="ssPlanet" cx="72%" cy="85%" r="65%">
            <stop offset="0%" stop-color="#e8a435" stop-opacity="0.32"/>
            <stop offset="55%" stop-color="#224e73" stop-opacity="0.38"/>
            <stop offset="100%" stop-color="#060c14" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="640" height="360" fill="url(#ssHeroSky)"/>
        <rect width="640" height="360" fill="url(#ssPlanet)"/>
        <circle cx="90" cy="70" r="1.5" fill="#dce8f5"/>
        <circle cx="170" cy="110" r="1.2" fill="#dce8f5"/>
        <circle cx="280" cy="52" r="2" fill="#e8a435"/>
        <circle cx="460" cy="84" r="1.6" fill="#dce8f5"/>
        <!-- Blocky Astronaut Trio Silhouette -->
        <g transform="translate(230,130)">
          <rect x="0" y="16" width="38" height="36" rx="5" fill="#f0b232"/>
          <rect x="4" y="22" width="30" height="18" rx="3" fill="#102438"/>
          <circle cx="13" cy="30" r="2.5" fill="#6df3ff"/>
          <circle cx="25" cy="30" r="2.5" fill="#6df3ff"/>
          <rect x="-4" y="54" width="46" height="44" rx="4" fill="#f0b232"/>
        </g>
        <g transform="translate(300,118)">
          <rect x="0" y="16" width="38" height="36" rx="5" fill="#3b9eff"/>
          <rect x="4" y="22" width="30" height="18" rx="3" fill="#102438"/>
          <circle cx="13" cy="30" r="2.5" fill="#6df3ff"/>
          <circle cx="25" cy="30" r="2.5" fill="#6df3ff"/>
          <rect x="-4" y="54" width="46" height="44" rx="4" fill="#3b9eff"/>
        </g>
        <g transform="translate(370,130)">
          <rect x="0" y="16" width="38" height="36" rx="5" fill="#2ec47a"/>
          <rect x="4" y="22" width="30" height="18" rx="3" fill="#102438"/>
          <circle cx="13" cy="30" r="2.5" fill="#6df3ff"/>
          <circle cx="25" cy="30" r="2.5" fill="#6df3ff"/>
          <rect x="-4" y="54" width="46" height="44" rx="4" fill="#2ec47a"/>
        </g>
        <text x="26" y="34" fill="#e8a435" font-family="IBM Plex Mono, monospace" font-size="12" font-weight="700">6 ISOLATED 3D ROOMS // HELIOS-9</text>
        <text x="26" y="334" fill="#899bad" font-family="IBM Plex Mono, monospace" font-size="11">CHAINED PUZZLES · MISSION NOTEBOOK · ESCAPE POD LAUNCH</text>
      </svg>
    `,
  },
  roles: SPACE_STATION_ROLES,
  sectors: SPACE_STATION_SECTORS,
  generateMission: generateHeliosMission,
  createInitialState: createInitialSpaceStationState,
  reduceAction: reduceSpaceStationAction,
  onTick: onSpaceStationTick,
  shouldTick(roomState, now = Date.now()) {
    return Boolean(
      roomState?.launchBay?.windowStartedAt &&
        !roomState?.launchBay?.launched &&
        now - roomState.launchBay.windowStartedAt >= POD_PAD_WINDOW_MS,
    );
  },
  getIntroMessage(mission) {
    return `SOL: ${mission?.stormSummary || 'Solar storm alert! Restore Room 1 (Power) to unlock the first airlock.'}`;
  },
  canAccessSector,
  getRoomMeta,
  isRoomUnlocked,
  getHints: getSpaceStationHints,
  renderPanel: renderSpaceStationPanel,
  bindPanelEvents: bindSpaceStationPanelEvents,
  renderDossier: renderSpaceStationDossier,
  getProgressPips(roomState) {
    return STATION_ROOMS.map((rm) => {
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
      { label: 'Power Room', done: isRoomSolved(roomState, 'power') },
      { label: 'Radio Room', done: isRoomSolved(roomState, 'radio') },
      { label: 'Air & Garden', done: isRoomSolved(roomState, 'air') },
      { label: 'Star Room', done: isRoomSolved(roomState, 'stars') },
      { label: 'Main Computer', done: isRoomSolved(roomState, 'computer') },
      { label: 'Escape Pod Blast Off', done: Boolean(roomState?.launchBay?.launched) },
    ];
  },
};

registerRoom(spaceStationRoom);
