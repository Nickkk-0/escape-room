/**
 * Space Station: Helios-9 Escape Room Plugin Entry Point (3D Walkable Edition).
 */

import { registerRoom } from '../../core/registry.js';
import { generateHeliosMission } from './generator.js';
import { bindSpaceStationPanelEvents, renderSpaceStationPanel } from './panels.js';
import { renderSpaceStationDossier, SPACE_STATION_ROLES } from './roles.js';
import {
  areAllFourWingsSolved,
  canAccessSector,
  createInitialSpaceStationState,
  getSpaceStationHints,
  isAirRoomSolved,
  isLaunchBayUnlocked,
  isPowerRoomSolved,
  isRadioRoomSolved,
  isStarRoomSolved,
  onSpaceStationTick,
  reduceSpaceStationAction,
  SPACE_STATION_SECTORS,
} from './state.js';

export const spaceStationRoom = {
  id: 'space-station',
  metadata: {
    title: 'Space Station: Helios-9',
    subtitle: '3D Walkable Co-op Space Adventure',
    playersLabel: '1–12+ Players (6 Crew Suits)',
    durationLabel: '40 Min Default',
    difficultyLabel: 'Fun & Accessible',
    description:
      'Walk and jump around a 3D Space Station as blocky astronauts! Team up across 6 colorful crew suits, read clues painted on walls and Clue Cards, fix 4 station rooms, unlock the Main Computer, and blast off in the Escape Pod.',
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
        <text x="26" y="34" fill="#e8a435" font-family="IBM Plex Mono, monospace" font-size="12" font-weight="700">3D WALKABLE STATION // HELIOS-9</text>
        <text x="26" y="334" fill="#899bad" font-family="IBM Plex Mono, monospace" font-size="11">WALKABLE 3D ASTRONAUTS · 4 ROOMS · ESCAPE POD LAUNCH</text>
      </svg>
    `,
  },
  roles: SPACE_STATION_ROLES,
  sectors: SPACE_STATION_SECTORS,
  generateMission: generateHeliosMission,
  createInitialState: createInitialSpaceStationState,
  reduceAction: reduceSpaceStationAction,
  onTick: onSpaceStationTick,
  canAccessSector,
  getHints: getSpaceStationHints,
  renderPanel: renderSpaceStationPanel,
  bindPanelEvents: bindSpaceStationPanelEvents,
  renderDossier: renderSpaceStationDossier,
  getProgressPips(roomState) {
    return [
      { code: 'PWR', title: 'Power Room', state: isPowerRoomSolved(roomState) ? 'solved' : 'unlocked' },
      { code: 'RAD', title: 'Radio Room', state: isRadioRoomSolved(roomState) ? 'solved' : 'unlocked' },
      { code: 'AIR', title: 'Air & Garden', state: isAirRoomSolved(roomState) ? 'solved' : 'unlocked' },
      { code: 'STR', title: 'Star Room', state: isStarRoomSolved(roomState) ? 'solved' : 'unlocked' },
      {
        code: 'CPU',
        title: 'Main Computer',
        state: roomState.computer.solved ? 'solved' : areAllFourWingsSolved(roomState) ? 'unlocked' : 'locked',
      },
      {
        code: 'POD',
        title: 'Escape Pod',
        state: roomState.launchBay.launched ? 'solved' : isLaunchBayUnlocked(roomState) ? 'unlocked' : 'locked',
      },
    ];
  },
  getSummaryBreakdown(roomState) {
    return [
      { label: 'Power Room', done: isPowerRoomSolved(roomState) },
      { label: 'Radio Room', done: isRadioRoomSolved(roomState) },
      { label: 'Air & Garden Room', done: isAirRoomSolved(roomState) },
      { label: 'Star Room', done: isStarRoomSolved(roomState) },
      { label: 'Main Computer', done: Boolean(roomState.computer.solved) },
      { label: 'Escape Pod Blast Off', done: Boolean(roomState.launchBay.launched) },
    ];
  },
};

registerRoom(spaceStationRoom);
