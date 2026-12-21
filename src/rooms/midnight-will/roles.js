/**
 * Uniform Player entry and shared Case Brief card for "The Midnight Will".
 */

import { escapeHtml } from '../../ui/dom.js';

export const MIDNIGHT_WILL_ROLES = [
  {
    id: 'player',
    name: 'Player',
    code: 'PLAYER',
    suitHex: '#e8a435',
    specialty: 'Vance Manor Investigation',
    summary: 'Every player shares equal access to the Case Brief, suspect list, and all 4 manor rooms.',
  },
];

export function renderMidnightWillDossier(_roleId, mission) {
  const suspects = mission?.suspects || [
    { name: 'Lady Evelyn Vance', role: 'Niece & Botanist' },
    { name: 'Dr. Julian Croft', role: 'Family Physician & Foundation Treasurer' },
    { name: 'Marcus Thorne', role: 'Business Partner' },
    { name: 'Clara Sterling', role: 'Head Housekeeper' },
  ];

  return `
    <div class="dossier-card">
      <div class="dossier-section">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
          <h3 style="margin:0;">Investigation Overview</h3>
        </div>
        <p class="dossier-note">
          Clear all <strong>4 rooms (12 puzzles)</strong> within <strong>20 minutes</strong> to unlock Lord Arthur Vance’s Final Testament Safe by proving the <strong>Killer</strong>, <strong>Poison</strong>, <strong>Motive</strong>, and <strong>Hiding Place</strong>.
        </p>
        <p class="dossier-note" style="margin-top:6px;">
          Work together across <strong>Puzzle A</strong> and <strong>Puzzle B</strong> in each room, then solve <strong>Puzzle C</strong> to unlock the next door.
        </p>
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
        <h3>Field Reference</h3>
        <ul class="clue-bullet-list">
          <li><strong>3D Controls:</strong> Press <code>[E]</code> to pick up, rotate, spin, pull, or inspect objects; <code>[U]</code> to toggle UV Flashlight; <code>[G]</code> to drop held item.</li>
          <li><strong>Roman Numerals:</strong> <code>I = 1</code>, <code>II = 2</code>, <code>III = 3</code>, <code>IV = 4</code>.</li>
          <li><strong>Inventory Formula:</strong> Missing Grams = Expected Weight − Actual Scale Weight.</li>
          <li><strong>Moonlight Mirrors:</strong> Rotate standing brass mirrors in 45° clicks to bounce the live 3D beam onto the Moonflower bud.</li>
          <li><strong>Fast-Clock Rule:</strong> A clock running <em>5 min FAST</em> displays <code>True Time + 5 minutes</code>.</li>
          <li><strong>Evidence Chain:</strong> Keep the <em>UV Flashlight</em> (Room 1) and <em>Audit Fragment #1</em> (Room 2) for Room 4!</li>
        </ul>
      </div>
    </div>
  `;
}
