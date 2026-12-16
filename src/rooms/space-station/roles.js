/**
 * 6 Friendly Crew Roles and cooperative Clue Cards for Space Station: Helios-9.
 * Zero traitors, zero lies — every Clue Card holds true puzzle pieces across multiple rooms.
 */

import { escapeHtml } from '../../ui/dom.js';

export const SPACE_STATION_ROLES = [
  {
    id: 'mechanic',
    name: 'Mechanic',
    code: 'YELLOW',
    suitHex: '#f0b232',
    specialty: 'Power Torn Scrap · Garden Heater Note · Crew Pet Note',
    summary:
      'Carries the missing torn scrap from the Power Room poster, a Garden climate note, and a Main Computer mascot clue.',
  },
  {
    id: 'radio',
    name: 'Radio Helper',
    code: 'BLUE',
    suitHex: '#3b9eff',
    specialty: 'Radio Scramble Rules · Storm Timeline Check #1',
    summary:
      'Knows how to unscramble radio messages on each frequency band and confirms the earliest storm event.',
  },
  {
    id: 'plants',
    name: 'Plant Keeper',
    code: 'GREEN',
    suitHex: '#2ec47a',
    specialty: 'Post Beta Bearing · Plant Journal Notes · Crew Pet Note',
    summary:
      'Holds Listening Post Beta’s true bearing for Radio Room, two greenhouse care notes, and a mascot clue.',
  },
  {
    id: 'stars',
    name: 'Star Watcher',
    code: 'TEAL',
    suitHex: '#26c6da',
    specialty: 'Post Gamma Bearing · Star Myth Chart · Launch Almanac',
    summary:
      'Holds Listening Post Gamma’s bearing, translates mythic star names on the dome, and knows the launch date offset.',
  },
  {
    id: 'keys',
    name: 'Key Master',
    code: 'RED',
    suitHex: '#ef5350',
    specialty: 'Master Breaker Switch · Password Format · Pad Badge Order',
    summary:
      'Knows the Power Room override switch, the Main Computer password template, and the Escape Pod pad step order.',
  },
  {
    id: 'tech',
    name: 'Tech Helper',
    code: 'ORANGE',
    suitHex: '#ff8a3d',
    specialty: 'Bloom Pattern Guide · Mirror Lens Flip · Storm Check #2',
    summary:
      'Knows the greenhouse bloom pattern families, the active Star Room mirror lens flip axis, and a timeline check.',
  },
];

function renderMirrorDiagramSvg(axisId) {
  const arrow =
    axisId === 'HORIZONTAL'
      ? '<line x1="60" y1="8" x2="60" y2="72" stroke="#26c6da" stroke-width="2" stroke-dasharray="4 3"/><path d="M26 40 H94 M86 34 L94 40 L86 46 M34 34 L26 40 L34 46" stroke="#f0b232" stroke-width="2.5" fill="none"/>'
      : axisId === 'VERTICAL'
        ? '<line x1="10" y1="40" x2="110" y2="40" stroke="#26c6da" stroke-width="2" stroke-dasharray="4 3"/><path d="M60 12 V68 M54 20 L60 12 L66 20 M54 60 L60 68 L66 60" stroke="#f0b232" stroke-width="2.5" fill="none"/>'
        : '<line x1="60" y1="8" x2="60" y2="72" stroke="#26c6da" stroke-width="1.5" stroke-dasharray="3 3"/><line x1="10" y1="40" x2="110" y2="40" stroke="#26c6da" stroke-width="1.5" stroke-dasharray="3 3"/><path d="M24 18 L96 62 M87 62 L96 62 L93 53" stroke="#f0b232" stroke-width="2.5" fill="none"/>';

  return `
    <svg viewBox="0 0 120 80" width="120" height="80" style="background:#070c12; border:1px solid var(--seam-subtle); border-radius:6px;">
      <rect x="8" y="6" width="104" height="68" fill="none" stroke="#2b3d4f" stroke-width="1"/>
      ${arrow}
    </svg>
  `;
}

export function renderSpaceStationDossier(roleId, mission) {
  if (!mission) {
    return `<p class="dossier-note">Clue cards appear as soon as the mission begins.</p>`;
  }

  switch (roleId) {
    case 'mechanic': {
      const scrapList = mission.power.mechanicClues
        .map((line) => `<li>${escapeHtml(line)}</li>`)
        .join('');
      return `
        <div class="dossier-card">
          <div class="dossier-section">
            <h3>Room 1 (Power) — Torn Maintenance Scrap</h3>
            <p class="dossier-note">Share these two missing clues with anyone reading the Power Room wall poster:</p>
            <ul class="clue-bullet-list">${scrapList}</ul>
          </div>
          <div class="dossier-section">
            <h3>Room 3 (Air &amp; Garden) — Climate Check</h3>
            <p class="dossier-note">${escapeHtml(mission.air.mechanicClue)}</p>
          </div>
          <div class="dossier-section">
            <h3>Room 5 (Main Computer) — Mascot Note</h3>
            <p class="dossier-note">${escapeHtml(mission.computer.mascotClues.mechanic)}</p>
          </div>
        </div>
      `;
    }

    case 'radio': {
      const bandRows = mission.radio.bandRules
        .map(
          (b) => `
            <tr>
              <td><strong>${escapeHtml(b.label)}</strong></td>
              <td><strong>${escapeHtml(b.ruleTitle)}</strong><br/><span class="dossier-note">${escapeHtml(b.ruleHint)}</span></td>
            </tr>`,
        )
        .join('');
      return `
        <div class="dossier-card">
          <div class="dossier-section">
            <h3>Room 2 (Radio) — Scramble Decoder Guide</h3>
            <p class="dossier-note">Ask what MHz frequency locked cleanly, then read them the rule for that band:</p>
            <table class="dossier-table">
              <thead><tr><th>Tuned Band</th><th>How to Decode</th></tr></thead>
              <tbody>${bandRows}</tbody>
            </table>
            <div class="well" style="margin-top:8px; padding:8px 10px; font-family:var(--font-mono); font-size:11px; letter-spacing:1.2px; text-align:center;">
              A B C D E F G H I J K L M N O P Q R S T U V W X Y Z
            </div>
          </div>
          <div class="dossier-section">
            <h3>Room 5 (Main Computer) — Storm Log Check</h3>
            <p class="dossier-note">${escapeHtml(mission.computer.radioTimelineClue)}</p>
          </div>
        </div>
      `;
    }

    case 'plants': {
      const beta = mission.radio.posts.beta;
      const notes = mission.air.plantKeeperClues
        .map((line) => `<li>${escapeHtml(line)}</li>`)
        .join('');
      return `
        <div class="dossier-card">
          <div class="dossier-section">
            <h3>Room 2 (Radio) — Listening Post Beta</h3>
            <p class="dossier-note">
              <strong>True Bearing:</strong> Post Beta sits at <strong>Col ${beta.col}, Row ${beta.row}</strong> and points
              <strong style="color:var(--teal);">${escapeHtml(beta.dirLabel)}</strong>.
            </p>
          </div>
          <div class="dossier-section">
            <h3>Room 3 (Air &amp; Garden) — Plant Care Notes</h3>
            <p class="dossier-note">Share these two true observations with the Greenhouse crew:</p>
            <ul class="clue-bullet-list">${notes}</ul>
          </div>
          <div class="dossier-section">
            <h3>Room 5 (Main Computer) — Mascot Note</h3>
            <p class="dossier-note">${escapeHtml(mission.computer.mascotClues.plant)}</p>
          </div>
        </div>
      `;
    }

    case 'stars': {
      const gamma = mission.radio.posts.gamma;
      const mythRows = mission.stars.mythMap
        .map(
          (entry) => `
            <tr>
              <td><strong>${escapeHtml(entry.symbol)}</strong></td>
              <td><strong style="color:var(--teal);">${escapeHtml(entry.starName)}</strong></td>
            </tr>`,
        )
        .join('');
      return `
        <div class="dossier-card">
          <div class="dossier-section">
            <h3>Room 2 (Radio) — Listening Post Gamma</h3>
            <p class="dossier-note">
              <strong>True Bearing:</strong> Post Gamma sits at <strong>Col ${gamma.col}, Row ${gamma.row}</strong> and points
              <strong style="color:var(--teal);">${escapeHtml(gamma.dirLabel)}</strong>.
            </p>
          </div>
          <div class="dossier-section">
            <h3>Room 4 (Star Room) — Mythic Star Chart</h3>
            <p class="dossier-note">Translate the 4 mythic names from the wall story into real star names:</p>
            <table class="dossier-table">
              <thead><tr><th>Wall Myth Symbol</th><th>Real Star</th></tr></thead>
              <tbody>${mythRows}</tbody>
            </table>
          </div>
          <div class="dossier-section">
            <h3>Room 5 (Main Computer) — Launch Almanac</h3>
            <p class="dossier-note">${escapeHtml(mission.computer.starDayClue)}</p>
          </div>
        </div>
      `;
    }

    case 'keys': {
      const badges = mission.launchBay.badgeOrder
        .map((b, i) => `<span class="chip chip-amber">${i + 1}. ${escapeHtml(b)}</span>`)
        .join(' ');
      return `
        <div class="dossier-card">
          <div class="dossier-section">
            <h3>Room 1 (Power) — Master Override Switch</h3>
            <p class="dossier-note">
              After pressing the 3 breaker digits in order, set the Master Switch to:
              <strong class="mono" style="font-size:15px; color:var(--amber);">${escapeHtml(mission.power.masterSwitch)}</strong>
            </p>
          </div>
          <div class="dossier-section">
            <h3>Room 5 (Main Computer) — Password Format</h3>
            <p class="dossier-note">
              Combine your Room 5 discoveries in this exact template:<br />
              <strong class="mono" style="font-size:13.5px; color:var(--teal);">${escapeHtml(mission.computer.templateLabel)}</strong>
            </p>
          </div>
          <div class="dossier-section">
            <h3>Room 6 (Escape Pod Bay) — Pad Ignition Sequence</h3>
            <p class="dossier-note">
              Once the Pre-Flight Checklist reveals each pad’s symbol badge, step onto the 4 floor pads in this exact badge order:
            </p>
            <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:8px;">${badges}</div>
          </div>
        </div>
      `;
    }

    case 'tech': {
      return `
        <div class="dossier-card">
          <div class="dossier-section">
            <h3>Room 3 (Air &amp; Garden) — Bloom Pattern Guide</h3>
            <p class="dossier-note">
              Greenhouse sequences always follow one of three visual rhythms:<br />
              • <strong>Alternating Anchor:</strong> A · B · A · C · A · B · A → <em>C</em><br />
              • <strong>Mirror Reflection:</strong> A · B · C · D · C · B → <em>A</em><br />
              • <strong>Double-Beat Cycle:</strong> A A · B B · C C · A A · B → <em>B</em>
            </p>
          </div>
          <div class="dossier-section">
            <h3>Room 4 (Star Room) — Mirror Sky Lens Flip</h3>
            <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap; margin-top:6px;">
              ${renderMirrorDiagramSvg(mission.stars.mirrorAxis)}
              <div style="flex:1; min-width:160px;">
                <strong style="color:var(--amber);">${escapeHtml(mission.stars.mirrorAxisLabel)}</strong>
                <p class="dossier-note" style="margin-top:4px;">${escapeHtml(mission.stars.mirrorDiagram)}</p>
              </div>
            </div>
          </div>
          <div class="dossier-section">
            <h3>Room 5 (Main Computer) — Storm Log Check</h3>
            <p class="dossier-note">${escapeHtml(mission.computer.techTimelineClue)}</p>
          </div>
        </div>
      `;
    }

    default:
      return `<p class="dossier-note">Clue card ready.</p>`;
  }
}
