/**
 * 6 Friendly Crew Roles and plain-English visual Clue Cards for Space Station: Helios-9.
 */

import { escapeHtml } from '../../ui/dom.js';
import { WIRE_COLORS } from './generator.js';

export const SPACE_STATION_ROLES = [
  {
    id: 'mechanic',
    name: 'Mechanic',
    code: 'YELLOW',
    suitHex: '#f0b232',
    specialty: 'Power Room Wires & Air Filter Color',
    summary: 'Knows the wire color order for the Power Box and the matching filter color for the Air Room.',
  },
  {
    id: 'radio',
    name: 'Radio Helper',
    code: 'BLUE',
    suitHex: '#3b9eff',
    specialty: 'Radio Wave Numbers & Rescue Words',
    summary: 'Knows the radio wave speed/height for each channel and how to read the 3-icon burst.',
  },
  {
    id: 'plants',
    name: 'Plant Keeper',
    code: 'GREEN',
    suitHex: '#2ec47a',
    specialty: 'Air Tank Levels & Radio 2-Digit PINs',
    summary: 'Knows the fresh air tank bars for the Air & Garden Room and the 2-digit PIN for each rescue word.',
  },
  {
    id: 'stars',
    name: 'Star Watcher',
    code: 'TEAL',
    suitHex: '#26c6da',
    specialty: '2 Main Stars & Power Breaker Switch',
    summary: 'Knows the 2 main stars on each Star Map and whether the Power Room big breaker goes UP or DOWN.',
  },
  {
    id: 'keys',
    name: 'Key Master',
    code: 'RED',
    suitHex: '#ef5350',
    specialty: 'Computer Code Order, Extra Switch Rule & Launch Word',
    summary: 'Knows the order to type the 4 room codes, the extra switch rule, and the Escape Pod launch word.',
  },
  {
    id: 'tech',
    name: 'Tech Helper',
    code: 'ORANGE',
    suitHex: '#ff8a3d',
    specialty: '3rd Bonus Star & Computer Tip Sheet',
    summary: 'Knows the 3rd star needed in the Star Room and tips for the Main Computer lights.',
  },
];

function wirePill(wireId) {
  const found = WIRE_COLORS.find((w) => w.id === wireId);
  const label = found ? found.label : wireId;
  const cls = found ? found.cls : '';
  return `<span class="clue-pill ${cls}">${escapeHtml(label)}</span>`;
}

function starName(list, id) {
  const s = list.find((item) => item.id === id);
  return s ? s.name : id;
}

export function renderSpaceStationDossier(roleId, mission) {
  if (!mission) {
    return `<p class="dossier-note">Clue cards appear as soon as the mission begins.</p>`;
  }

  switch (roleId) {
    case 'mechanic': {
      const powerRows = Object.entries(mission.power.wireTable)
        .map(
          ([pat, wires]) => `
            <tr>
              <td><strong>${escapeHtml(pat)}</strong></td>
              <td><div class="clue-pill-row">${wires.map(wirePill).join('')}</div></td>
            </tr>`,
        )
        .join('');

      const filterRows = Object.entries(mission.air.airTable)
        .map(
          ([icon, info]) => `
            <tr>
              <td><strong>${escapeHtml(icon)}</strong></td>
              <td><strong>${escapeHtml(info.filterColor)} Filter</strong></td>
            </tr>`,
        )
        .join('');

      return `
        <div class="dossier-card">
          <div class="dossier-section">
            <h3>Power Room — Wire Order</h3>
            <p class="dossier-note">Ask what Pattern sign is on the Power Room wall, then tell them these 4 wire colors from Slot 1 to 4:</p>
            <table class="dossier-table">
              <thead><tr><th>Wall Sign</th><th>Wires (1 → 4)</th></tr></thead>
              <tbody>${powerRows}</tbody>
            </table>
          </div>
          <div class="dossier-section">
            <h3>Air Room — Filter Color</h3>
            <p class="dossier-note">Match the Plant Sign on the Air &amp; Garden wall:</p>
            <table class="dossier-table">
              <thead><tr><th>Plant Sign</th><th>Filter Color</th></tr></thead>
              <tbody>${filterRows}</tbody>
            </table>
          </div>
        </div>
      `;
    }

    case 'radio': {
      const chRows = Object.entries(mission.radio.channelTable)
        .map(
          ([ch, info]) => `
            <tr>
              <td><strong>${escapeHtml(ch)}</strong></td>
              <td>Speed <strong>${info.speed}</strong></td>
              <td>Height <strong>${info.height}</strong></td>
            </tr>`,
        )
        .join('');

      const wordRows = Object.entries(mission.radio.iconToWordTable)
        .map(
          ([burst, word]) => `
            <tr>
              <td><strong>${escapeHtml(burst)}</strong></td>
              <td><strong>${escapeHtml(word)}</strong></td>
            </tr>`,
        )
        .join('');

      return `
        <div class="dossier-card">
          <div class="dossier-section">
            <h3>Radio Room — Wave Settings</h3>
            <p class="dossier-note">Match the Channel Sign on the Radio Room wall:</p>
            <table class="dossier-table">
              <thead><tr><th>Channel</th><th>Speed</th><th>Height</th></tr></thead>
              <tbody>${chRows}</tbody>
            </table>
          </div>
          <div class="dossier-section">
            <h3>Radio Room — Icon to Rescue Word</h3>
            <p class="dossier-note">Match the 3 icons on the Radio wall sign, then ask Plant Keeper for that word's PIN:</p>
            <table class="dossier-table">
              <thead><tr><th>Icons</th><th>Rescue Word</th></tr></thead>
              <tbody>${wordRows}</tbody>
            </table>
          </div>
        </div>
      `;
    }

    case 'plants': {
      const tankRows = Object.entries(mission.air.airTable)
        .map(
          ([icon, info]) => `
            <tr>
              <td><strong>${escapeHtml(icon)}</strong></td>
              <td>Cool <strong>${info.cool}</strong> · Mist <strong>${info.mist}</strong> · Warm <strong>${info.warm}</strong></td>
            </tr>`,
        )
        .join('');

      const pinRows = Object.entries(mission.radio.wordToPinTable)
        .map(
          ([word, pin]) => `
            <tr>
              <td><strong>${escapeHtml(word)}</strong></td>
              <td>PIN <strong>${escapeHtml(pin)}</strong></td>
            </tr>`,
        )
        .join('');

      return `
        <div class="dossier-card">
          <div class="dossier-section">
            <h3>Air Room — Tank Levels (1–5)</h3>
            <p class="dossier-note">Match the Plant Sign on the Air &amp; Garden wall:</p>
            <table class="dossier-table">
              <thead><tr><th>Plant Sign</th><th>Tank Bars</th></tr></thead>
              <tbody>${tankRows}</tbody>
            </table>
          </div>
          <div class="dossier-section">
            <h3>Radio Room — Word PINs</h3>
            <p class="dossier-note">When Radio Helper tells you the Rescue Word, give them this 2-digit PIN:</p>
            <table class="dossier-table">
              <thead><tr><th>Rescue Word</th><th>PIN</th></tr></thead>
              <tbody>${pinRows}</tbody>
            </table>
          </div>
        </div>
      `;
    }

    case 'stars': {
      const starRows = Object.entries(mission.stars.mapTable)
        .map(
          ([mapName, info]) => `
            <tr>
              <td><strong>${escapeHtml(mapName)}</strong></td>
              <td>${escapeHtml(starName(mission.stars.starList, info.mainStars[0]))}, ${escapeHtml(starName(mission.stars.starList, info.mainStars[1]))}</td>
            </tr>`,
        )
        .join('');

      const breakerRows = Object.entries(mission.power.breakerTable)
        .map(
          ([pat, dir]) => `
            <tr>
              <td><strong>${escapeHtml(pat)}</strong></td>
              <td><strong>${escapeHtml(dir)}</strong></td>
            </tr>`,
        )
        .join('');

      return `
        <div class="dossier-card">
          <div class="dossier-section">
            <h3>Star Room — 2 Main Stars</h3>
            <p class="dossier-note">Combine these 2 stars with Tech Helper's 3rd Bonus Star:</p>
            <table class="dossier-table">
              <thead><tr><th>Wall Map</th><th>2 Main Stars</th></tr></thead>
              <tbody>${starRows}</tbody>
            </table>
          </div>
          <div class="dossier-section">
            <h3>Power Room — Big Breaker Switch</h3>
            <table class="dossier-table">
              <thead><tr><th>Pattern</th><th>Breaker</th></tr></thead>
              <tbody>${breakerRows}</tbody>
            </table>
          </div>
        </div>
      `;
    }

    case 'keys':
      return `
        <div class="dossier-card">
          <div class="dossier-section">
            <h3>Main Computer — 4-Room Code Order</h3>
            <p class="dossier-note">
              Once all 4 wings are green, enter their 2-digit codes in this exact order:<br />
              <strong class="mono" style="font-size:14px; color:var(--amber);">${mission.computer.codeOrder.join(' → ')}</strong>
            </p>
          </div>
          <div class="dossier-section">
            <h3>Main Computer — Extra Switch Rule</h3>
            <p class="dossier-note">
              In addition to making all 3 computer lights GREEN:<br />
              <strong style="font-size:14px; color:var(--teal);">${escapeHtml(mission.computer.switchesPuzzle.extraRuleLabel)}</strong>
            </p>
          </div>
          <div class="dossier-section">
            <h3>Escape Pod Bay — Launch Word</h3>
            <p class="dossier-note">
              Type this Launch Word into the Escape Pod Console to activate the 4 green floor pads:<br />
              <strong class="mono" style="font-size:18px; color:var(--amber);">${escapeHtml(mission.launchBay.launchWord)}</strong>
            </p>
          </div>
        </div>
      `;

    case 'tech': {
      const bonusRows = Object.entries(mission.stars.mapTable)
        .map(
          ([mapName, info]) => `
            <tr>
              <td><strong>${escapeHtml(mapName)}</strong></td>
              <td><strong>${escapeHtml(starName(mission.stars.starList, info.bonusStar))}</strong></td>
            </tr>`,
        )
        .join('');

      return `
        <div class="dossier-card">
          <div class="dossier-section">
            <h3>Star Room — 3rd Bonus Star</h3>
            <p class="dossier-note">Give this 3rd star to the Star Watcher so they can connect all 3 stars:</p>
            <table class="dossier-table">
              <thead><tr><th>Wall Map</th><th>3rd Bonus Star</th></tr></thead>
              <tbody>${bonusRows}</tbody>
            </table>
          </div>
          <div class="dossier-section">
            <h3>Main Computer — Switch Check Tip</h3>
            <p class="dossier-note">
              Flip switches <strong>A, B, C, D</strong> until all 3 Light bars show <strong>GREEN</strong> AND Key Master's extra rule is true!<br/><br/>
              <strong>Goal for all 3 lights:</strong><br/>
              • ${escapeHtml(mission.computer.switchesPuzzle.lightLabels[0])}<br/>
              • ${escapeHtml(mission.computer.switchesPuzzle.lightLabels[1])}<br/>
              • ${escapeHtml(mission.computer.switchesPuzzle.lightLabels[2])}
            </p>
          </div>
        </div>
      `;
    }

    default:
      return `<p class="dossier-note">Clue card ready.</p>`;
  }
}
