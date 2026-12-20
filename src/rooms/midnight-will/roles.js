/**
 * 6 Investigator Roles (alternating Team 1 / Team 2 for balanced parallel splits)
 * and Field Dossier cards for "The Midnight Will".
 */

import { escapeHtml } from '../../ui/dom.js';

export const MIDNIGHT_WILL_ROLES = [
  {
    id: 't1-inspector',
    name: 'Chief Inspector',
    code: 'TEAM 1',
    team: 'Team 1 · Puzzle A',
    suitHex: '#c94c4c',
    specialty: 'Lead Investigator · Seating, Scale, Alibis & Audit',
    summary:
      'Leads Team 1 on Puzzle A in every room: Coat-Check Box, Poison Scale, Alibi Board, and the Embezzlement Ledger.',
  },
  {
    id: 't2-curator',
    name: 'Portrait Curator',
    code: 'TEAM 2',
    team: 'Team 2 · Puzzle B',
    suitHex: '#2ec4b6',
    specialty: 'Gallery Expert · Portraits, Blueprint, Vials & Mantel Clock',
    summary:
      'Leads Team 2 on Puzzle B in every room: Suspect Portraits, Red-Filter Blueprint, Toxicology Vials, and Mantel Clock.',
  },
  {
    id: 't1-archivist',
    name: 'Estate Archivist',
    code: 'TEAM 1',
    team: 'Team 1 · Puzzle A',
    suitHex: '#e0a33a',
    specialty: 'Guestbooks, Inventory Tags & Floor Plans',
    summary:
      'Tracks Vance Manor guestbooks, missing poison gram tags, floor plan numbers, and torn audit fragments.',
  },
  {
    id: 't2-botanist',
    name: 'Botanical Scout',
    code: 'TEAM 2',
    team: 'Team 2 · Puzzle B',
    suitHex: '#34b876',
    specialty: 'Greenhouse Blueprints & Plant Extracts',
    summary:
      'Spotlights botanical toxins (Foxglove, Hemlock, Belladonna), greenhouse blueprints, and Lady Evelyn’s alibi.',
  },
  {
    id: 't1-forensics',
    name: 'Forensic Chemist',
    code: 'TEAM 1',
    team: 'Team 1 · Puzzle A',
    suitHex: '#d97742',
    specialty: 'Weights, UV Evidence & Witness Contradictions',
    summary:
      'Checks expected-vs-actual weights, carries UV light tools to Room 4, and flags conflicting witness timelines.',
  },
  {
    id: 't2-horologist',
    name: 'Master Horologist',
    code: 'TEAM 2',
    team: 'Team 2 · Puzzle B',
    suitHex: '#4f8ff0',
    specialty: 'Clockwork Locks, Valves & Fast-Running Clocks',
    summary:
      'Handles brass cryptexes, Grandfather Clock hands, compass valves, and Lord Vance’s fast Mantel Clock.',
  },
];

export function renderMidnightWillDossier(roleId, mission) {
  const role = MIDNIGHT_WILL_ROLES.find((r) => r.id === roleId) || MIDNIGHT_WILL_ROLES[0];
  const isTeam1 = role.code === 'TEAM 1';
  const suspects = mission?.suspects || [
    { name: 'Lady Evelyn Vance', role: 'Niece & Botanist' },
    { name: 'Dr. Julian Croft', role: 'Family Physician & Foundation Treasurer' },
    { name: 'Marcus Thorne', role: 'Business Partner' },
    { name: 'Clara Sterling', role: 'Head Housekeeper' },
  ];

  const assignments = isTeam1
    ? [
        'Room 1 (Foyer) — Puzzle A: Coat-Check Box & Guestbook → find UV Flashlight + Hour Clue',
        'Room 2 (Conservatory) — Puzzle A: Missing Grams Scale → find Valve Chart Left Half + Audit Fragment #1',
        'Room 3 (Library) — Puzzle A: Quick Alibi Board → find Book Sequence Part 1 + Coroner’s Slip',
        'Room 4 (Study) — Puzzle A: Two-Piece Embezzlement Ledger (shine Room 1 UV Flashlight!)',
      ]
    : [
        'Room 1 (Foyer) — Puzzle B: Suspect Portraits & Cryptex → find Pendulum Key + Minute Clue',
        'Room 2 (Conservatory) — Puzzle B: Red-Filter Blueprint → find Gardener’s Note + Valve Chart Right Half',
        'Room 3 (Library) — Puzzle B: 4-Vial Toxicology Check → find Book Sequence Part 2',
        'Room 4 (Study) — Puzzle B: Fast Mantel Clock → open hidden wall panel to the Final Testament Safe',
      ];

  const fieldRef = isTeam1
    ? `
      <ul class="clue-bullet-list">
        <li><strong>Inventory Formula:</strong> Missing Grams = Expected Weight − Actual Scale Weight.</li>
        <li><strong>Alibi Protocol:</strong> Match each suspect role on the plaque to their room number on the Floor Plan.</li>
        <li><strong>Evidence Chain:</strong> Keep the <em>UV Flashlight</em> (Room 1) and <em>Audit Fragment #1</em> (Room 2) for Room 4!</li>
      </ul>`
    : `
      <ul class="clue-bullet-list">
        <li><strong>Roman Numerals:</strong> <code>I = 1</code>, <code>II = 2</code>, <code>III = 3</code>, <code>IV = 4</code>.</li>
        <li><strong>Optical Filter:</strong> Red cellophane hides red distractor ink so blue letters pop cleanly.</li>
        <li><strong>Fast-Clock Rule:</strong> A clock running <em>5 min FAST</em> displays <code>True Time + 5 minutes</code>.</li>
      </ul>`;

  return `
    <div class="dossier-card">
      <div class="dossier-section">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
          <h3 style="margin:0;">${escapeHtml(role.team)} Assignment</h3>
          <span class="chip ${isTeam1 ? 'chip-amber' : 'chip-teal'}">${escapeHtml(role.code)}</span>
        </div>
        <p class="dossier-note" style="margin-bottom:8px;">
          Split into two teams (~2 min parallel), then reunite for <strong>Puzzle C</strong> in every room (~1–2 min).
        </p>
        <ul class="clue-bullet-list">
          ${assignments.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}
        </ul>
      </div>

      <div class="dossier-section">
        <h3>Suspect Reference List</h3>
        <table class="dossier-table">
          <thead><tr><th>Suspect</th><th>Household Role</th></tr></thead>
          <tbody>
            ${suspects
              .map(
                (s) => `
              <tr>
                <td><strong>${escapeHtml(s.name)}</strong></td>
                <td>${escapeHtml(s.role)}</td>
              </tr>`,
              )
              .join('')}
          </tbody>
        </table>
      </div>

      <div class="dossier-section">
        <h3>${isTeam1 ? 'Team 1 Field Guide' : 'Team 2 Field Guide'}</h3>
        ${fieldRef}
      </div>
    </div>
  `;
}
