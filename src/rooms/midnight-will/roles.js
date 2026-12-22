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
    summary: 'Every player shares equal access to the Case Brief, suspect list, and all 4 open areas of Vance Manor Hall.',
  },
];

export function renderMidnightWillDossier(_roleId, mission) {
  const suspects = mission?.suspects || [
    { name: 'Lady Evelyn Vance', role: 'Niece & Gardener' },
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
          Explore all <strong>4 open areas</strong> of Vance Manor Hall (<strong>Detective Area</strong>, <strong>Greenhouse</strong>, <strong>Kitchen</strong>, and <strong>Study &amp; Fireplace</strong>) within <strong>20 minutes</strong> to unlock Lord Arthur Vance’s Final Will Safe by proving <strong>WHO</strong>, <strong>HOW</strong>, <strong>WHY</strong>, and <strong>WHERE</strong>.
        </p>
        <p class="dossier-note" style="margin-top:6px;">
          All areas are open from the start—split up across the hall, share clues you uncover, and reconvene at the Final Will Safe in the Detective Area.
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
          <li><strong>3D Controls:</strong> Press <code>[E]</code> to pick up, weigh, test, rescue, or inspect objects; <code>[U]</code> to toggle UV Flashlight; <code>[G]</code> to drop held item.</li>
          <li><strong>Greenhouse Weights:</strong> Missing Grams = Expected Weight − Actual Scale Weight.</li>
          <li><strong>UV Inspection:</strong> Shine the UV Flashlight on the scrubbed Kitchen Counter and on the reassembled letter at the Study Desk.</li>
          <li><strong>Fast-Clock Rule:</strong> A clock running <em>5 min FAST</em> displays <code>True Time + 5 minutes</code>.</li>
          <li><strong>Case Pillars:</strong> Collect proof of <em>WHO</em> (Killer), <em>HOW</em> (Poison), <em>WHY</em> (Motive), and <em>WHERE</em> (Hiding Place) to dial the 4-digit Final Will Safe.</li>
        </ul>
      </div>
    </div>
  `;
}
