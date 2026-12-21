/**
 * Minimal, Tactile Victorian Mystery Inspection & Lock Panels for "The Midnight Will".
 * Complements direct 3D room-scale interactions without spoiling clues across stations.
 */

import { computeMoonlightBeam, MIRROR_DIR_LABELS } from '../../engine3d/manorMap.js';
import { escapeHtml } from '../../ui/dom.js';

function renderBrassDialBank({ values, stepAction, formId, inputId, placeholder, maxLen, solved, submitLabel, solvedLabel }) {
  return `
    <div class="mw-dial-row">
      ${values
        .map(
          (val, idx) => `
        <div class="mw-dial">
          <button type="button" class="mw-dial-btn" data-mw-step="${stepAction}" data-mw-idx="${idx}" data-mw-delta="1" ${solved ? 'disabled' : ''} aria-label="Dial ${idx + 1} Up">▲</button>
          <div class="mw-dial-val">${escapeHtml(String(val))}</div>
          <button type="button" class="mw-dial-btn" data-mw-step="${stepAction}" data-mw-idx="${idx}" data-mw-delta="-1" ${solved ? 'disabled' : ''} aria-label="Dial ${idx + 1} Down">▼</button>
        </div>`,
        )
        .join('')}
    </div>
    <form id="${formId}" class="mw-quick-form">
      <input id="${inputId}" class="input mono mw-code-input" maxlength="${maxLen}" placeholder="${escapeHtml(placeholder)}" value="${solved ? escapeHtml(values.join('')) : ''}" ${solved ? 'disabled' : ''} />
      <button type="submit" class="btn btn-primary" ${solved ? 'disabled' : ''}>
        ${escapeHtml(solved ? solvedLabel : submitLabel)}
      </button>
    </form>
  `;
}

function renderAnalogClockSvg(hour, minute, accent = '#e8a435', label = 'Clock') {
  const hourAngle = ((hour % 12) + minute / 60) * 30;
  const minuteAngle = minute * 6;
  const ticks = [];
  for (let i = 0; i < 12; i++) {
    const a = ((i * 30 - 90) * Math.PI) / 180;
    const major = i % 3 === 0;
    const r1 = major ? 72 : 76;
    const r2 = 84;
    ticks.push(
      `<line x1="${(100 + Math.cos(a) * r1).toFixed(1)}" y1="${(100 + Math.sin(a) * r1).toFixed(1)}" x2="${(100 + Math.cos(a) * r2).toFixed(1)}" y2="${(100 + Math.sin(a) * r2).toFixed(1)}" stroke="#3b2c1e" stroke-width="${major ? 3.5 : 1.8}"/>`,
    );
  }
  const numerals = [
    [12, 100, 34],
    [3, 166, 105],
    [6, 100, 174],
    [9, 34, 105],
  ]
    .map(
      ([n, x, y]) =>
        `<text x="${x}" y="${y}" text-anchor="middle" fill="#2c2116" font-family="Playfair Display, Georgia, serif" font-size="16" font-weight="700">${n}</text>`,
    )
    .join('');

  return `
    <svg viewBox="0 0 200 200" class="mw-clock-svg" role="img" aria-label="${escapeHtml(label)} set to ${hour}:${String(minute).padStart(2, '0')}">
      <circle cx="100" cy="100" r="95" fill="#2b1e12" stroke="${accent}" stroke-width="5"/>
      <circle cx="100" cy="100" r="87" fill="#f1e6cf" stroke="#8a6c3c" stroke-width="2"/>
      ${ticks.join('')}
      ${numerals}
      <line x1="100" y1="100" x2="100" y2="54" stroke="#1e1712" stroke-width="6" stroke-linecap="round" transform="rotate(${hourAngle} 100 100)"/>
      <line x1="100" y1="100" x2="100" y2="32" stroke="#8f2d36" stroke-width="3.5" stroke-linecap="round" transform="rotate(${minuteAngle} 100 100)"/>
      <circle cx="100" cy="100" r="6" fill="${accent}" stroke="#1e1712" stroke-width="2"/>
    </svg>
  `;
}

function formatClock(hour, minute) {
  return `${hour}:${String(minute).padStart(2, '0')}`;
}

export function renderMidnightWillPanel(hotspotId, roomState, mission) {
  switch (hotspotId) {
    // =====================================================
    // ROOM 1: THE GRAND FOYER
    // =====================================================
    case 'foyer-guestbook': {
      return {
        title: 'Room 1A — Foyer Guestbook Lectern',
        html: `
          <div class="panel-stack">
            <div class="mw-parchment">
              <div class="mw-kicker">VANCE MANOR · 70TH BIRTHDAY GUESTBOOK</div>
              <table class="mw-paper-table">
                <thead><tr><th>Household Role</th><th>Guest Name</th></tr></thead>
                <tbody>
                  ${mission.foyer.guestbook
                    .map(
                      (g) => `
                    <tr>
                      <td><strong>${escapeHtml(g.role)}</strong></td>
                      <td>${escapeHtml(g.name)}</td>
                    </tr>`,
                    )
                    .join('')}
                </tbody>
              </table>
              <p class="mw-paper-note">Check the <strong>Victorian Coat Rack</strong> along the West wall to find each guest’s numbered brass coat-check tag!</p>
            </div>
          </div>
        `,
      };
    }

    case 'foyer-coatrack': {
      return {
        title: 'Room 1A — Victorian Coat Rack',
        html: `
          <div class="panel-stack">
            <div class="mw-parchment">
              <div class="mw-kicker">NUMBERED BRASS COAT-CHECK TAGS</div>
              <table class="mw-paper-table">
                <thead><tr><th>Garment</th><th>Owner</th><th>Brass Tag</th></tr></thead>
                <tbody>
                  ${mission.foyer.coatRack
                    .map(
                      (c) => `
                    <tr>
                      <td>${escapeHtml(c.item)}</td>
                      <td><strong>${escapeHtml(c.name)}</strong></td>
                      <td class="mono"><strong>${escapeHtml(c.tag)}</strong></td>
                    </tr>`,
                    )
                    .join('')}
                </tbody>
              </table>
              <p class="mw-paper-note">Match each guest’s role from the <strong>Guestbook Lectern</strong> to the brass plaque on the <strong>Coat-Check Box</strong>.</p>
            </div>
          </div>
        `,
      };
    }

    case 'foyer-seating': {
      const f = roomState.foyer;
      return {
        title: 'Room 1A — Coat-Check Box',
        html: `
          <div class="panel-stack">
            <div class="well mw-lock-well">
              <div class="mw-brass-plaque">${escapeHtml(mission.foyer.seatingPlaque)}</div>
              <p class="dossier-note" style="text-align:center;">
                Roam the West &amp; South Foyer (Guestbook Lectern + Victorian Coat Rack) to match each role to its brass coat-check tag.
              </p>
              ${renderBrassDialBank({
                values: f.seatingDials,
                stepAction: 'FOYER_SEATING_STEP',
                formId: 'mw-foyer-seating-form',
                inputId: 'mw-foyer-seating-input',
                placeholder: '3-digit code',
                maxLen: 3,
                solved: f.seatingSolved,
                submitLabel: 'Unlock Box',
                solvedLabel: 'Box Opened',
              })}
              ${
                f.seatingSolved
                  ? `<div class="mw-reward-banner">
                      <strong>Recovered:</strong> Hour Clue — <em>"${escapeHtml(mission.foyer.hourClue)}"</em>
                    </div>`
                  : ''
              }
            </div>
          </div>
        `,
      };
    }

    case 'foyer-poem': {
      return {
        title: 'Room 1B — Parchment Poem',
        html: `
          <div class="panel-stack">
            <div class="mw-parchment">
              <div class="mw-kicker">HANDWRITTEN VERSE</div>
              <p style="white-space:pre-line; font-style:italic; line-height:1.6; font-size:15px; margin:8px 0;">
                ${escapeHtml(mission.foyer.poem)}
              </p>
              <p class="mw-paper-note">
                ${
                  roomState.uvFlashlightFound
                    ? 'You found the UV Flashlight! Press <strong>[U]</strong> to switch on the violet 3D beam and walk along the 4 East Wall Portraits.'
                    : 'Search the South-East Foyer for the loose <strong>UV Flashlight</strong>, then press <strong>[U]</strong> to shine it on the 4 East Wall Portraits!'
                }
              </p>
            </div>
          </div>
        `,
      };
    }

    case 'foyer-portraits': {
      const f = roomState.foyer;
      return {
        title: 'Room 1B — Parlor Cryptex',
        html: `
          <div class="panel-stack">
            <div class="well mw-lock-well">
              <div class="mw-brass-plaque">PARLOR CRYPTEX · ORDER ROMAN SEALS I → IV</div>
              <p class="dossier-note" style="text-align:center;">
                Equip the loose <strong>UV Flashlight</strong>, press <strong>[U]</strong>, and shine the live violet 3D beam across the <strong>4 portraits along the East wall</strong> to reveal their fluorescent Roman numerals and hidden letters.
              </p>
              ${renderBrassDialBank({
                values: f.cryptexDials,
                stepAction: 'FOYER_CRYPTEX_STEP',
                formId: 'mw-foyer-cryptex-form',
                inputId: 'mw-foyer-cryptex-input',
                placeholder: '4-letter word',
                maxLen: 4,
                solved: f.portraitsSolved,
                submitLabel: 'Twist Cryptex',
                solvedLabel: 'Cryptex Opened',
              })}
              ${
                f.portraitsSolved
                  ? `<div class="mw-reward-banner">
                      <strong>Recovered:</strong> Brass Pendulum Key &amp; Clock Weight + Minute Clue — <em>"${escapeHtml(mission.foyer.minuteClue)}"</em>
                    </div>`
                  : ''
              }
            </div>
          </div>
        `,
      };
    }

    case 'foyer-clock': {
      const f = roomState.foyer;
      return {
        title: 'Room 1C — The Grandfather Clock',
        html: `
          <div class="panel-stack">
            <div class="panel-split">
              <div class="well" style="display:flex; flex-direction:column; align-items:center; gap:10px;">
                ${renderAnalogClockSvg(f.clockHour, f.clockMinute, '#e8a435', 'Grandfather Clock')}
                <div class="mono" style="font-size:24px; font-weight:700; color:var(--amber);">${formatClock(f.clockHour, f.clockMinute)}</div>
              </div>

              <div class="well mw-lock-well">
                <div class="mw-brass-plaque">STEP 1 · BRASS PENDULUM WEIGHT</div>
                <button type="button" class="btn ${f.pendulumUnlocked ? 'btn-teal' : 'btn-primary'}" id="mw-unlock-pendulum" ${f.pendulumUnlocked ? 'disabled' : ''}>
                  ${f.pendulumUnlocked ? 'Pendulum Swinging' : 'Insert Pendulum Key & Weight'}
                </button>

                <div class="mw-brass-plaque" style="margin-top:8px;">STEP 2 · SET HANDS &amp; PULL CHIME LATCH</div>
                <p class="dossier-note">
                  Combine the Hour Clue from 1A and the Minute Clue from 1B, then set the hands and pull the brass chime latch.
                </p>
                <div class="mw-clock-controls">
                  <button type="button" class="btn btn-sm" data-mw-clock="foyer" data-field="hour" data-delta="-1" ${f.clockSolved ? 'disabled' : ''}>−1 Hr</button>
                  <button type="button" class="btn btn-sm" data-mw-clock="foyer" data-field="hour" data-delta="1" ${f.clockSolved ? 'disabled' : ''}>+1 Hr</button>
                  <button type="button" class="btn btn-sm" data-mw-clock="foyer" data-field="minute" data-delta="-5" ${f.clockSolved ? 'disabled' : ''}>−5 Min</button>
                  <button type="button" class="btn btn-sm" data-mw-clock="foyer" data-field="minute" data-delta="5" ${f.clockSolved ? 'disabled' : ''}>+5 Min</button>
                </div>
                <button type="button" class="btn btn-primary" id="mw-foyer-clock-submit" ${f.clockSolved ? 'disabled' : ''}>
                  ${f.clockSolved ? 'Chime Latch Released — North Doors Open' : 'Pull Chime Latch'}
                </button>
              </div>
            </div>
          </div>
        `,
      };
    }

    // =====================================================
    // ROOM 2: THE GLASS CONSERVATORY
    // =====================================================
    case 'cons-clipboard': {
      return {
        title: 'Room 2A — Botanical Inventory Clipboard',
        html: `
          <div class="panel-stack">
            <div class="mw-parchment">
              <div class="mw-kicker">CONSERVATORY EXPECTED WEIGHTS</div>
              <table class="mw-paper-table">
                <thead><tr><th>Botanical Poison Jar</th><th>Expected Weight</th><th>Where Found</th></tr></thead>
                <tbody>
                  ${mission.conservatory.jars
                    .map(
                      (j) => `
                    <tr>
                      <td><strong>${escapeHtml(j.name)}</strong></td>
                      <td class="mono"><strong>${j.expected}g</strong></td>
                      <td>${escapeHtml(j.spot)}</td>
                    </tr>`,
                    )
                    .join('')}
                </tbody>
              </table>
              <p class="mw-paper-note">Pick up each glowing poison jar in the Conservatory and carry it to the <strong>Brass Balance Scale</strong> to measure its actual weight!</p>
            </div>
          </div>
        `,
      };
    }

    case 'cons-scale': {
      const c = roomState.conservatory;
      const weighedSet = new Set(c.jarsWeighed || []);
      return {
        title: 'Room 2A — Brass Balance Scale & Greenhouse Tool Box',
        html: `
          <div class="panel-stack">
            <div class="panel-split">
              <div class="mw-parchment">
                <div class="mw-kicker">WEIGHED JARS (${weighedSet.size} / 3)</div>
                <table class="mw-paper-table">
                  <thead><tr><th>Jar</th><th>Expected</th><th>Actual (Scale)</th></tr></thead>
                  <tbody>
                    ${mission.conservatory.jars
                      .map((j) => {
                        const weighed = weighedSet.has(j.id) || c.scaleSolved;
                        return `
                        <tr>
                          <td><strong>${escapeHtml(j.name)}</strong></td>
                          <td class="mono">${j.expected}g</td>
                          <td class="mono">${weighed ? `<strong>${j.actual}g</strong>` : '<em>Not weighed yet</em>'}</td>
                        </tr>`;
                      })
                      .join('')}
                  </tbody>
                </table>
                <p class="mw-paper-note">Pick up the 3 scattered glowing jars in the room and press <strong>[E]</strong> at this scale while holding each jar.</p>
              </div>

              <div class="well mw-lock-well">
                <div class="mw-brass-plaque">GREENHOUSE TOOL BOX · MISSING GRAMS</div>
                <p class="dossier-note" style="text-align:center;">
                  Subtract Actual from Expected in order: Foxglove – Hemlock – Belladonna.
                </p>
                ${renderBrassDialBank({
                  values: c.scaleDials,
                  stepAction: 'CONS_SCALE_STEP',
                  formId: 'mw-cons-scale-form',
                  inputId: 'mw-cons-scale-input',
                  placeholder: '3-digit code',
                  maxLen: 3,
                  solved: c.scaleSolved,
                  submitLabel: 'Unlock Tool Box',
                  solvedLabel: 'Tool Box Opened',
                })}
                ${
                  c.scaleSolved
                    ? `<div class="mw-reward-banner">
                        <strong>Recovered:</strong> Valve Chart Left (<em>${escapeHtml(mission.conservatory.valveChartLeft)}</em>) + <strong>Torn Audit Fragment #1</strong> (keep for Room 4!).
                      </div>`
                    : ''
                }
              </div>
            </div>
          </div>
        `,
      };
    }

    case 'cons-blueprint': {
      const c = roomState.conservatory;
      const beam = computeMoonlightBeam(c.mirrors, mission);
      const mirrors = mission.conservatory.mirrors;
      return {
        title: "Room 2B — Moonflower & Gardener's Lockbox",
        html: `
          <div class="panel-stack">
            <div class="well mw-lock-well">
              <div class="mw-brass-plaque">MOONLIGHT MIRROR REDIRECT</div>
              <p class="dossier-note" style="text-align:center;">
                Walk up to the <strong>3 standing brass mirrors</strong> on the Conservatory floor and press <strong>[E]</strong> to rotate each in 45° clicks until the live 3D moonlight beam strikes the Moonflower bud!
              </p>
              <div class="mw-valve-grid">
                ${mirrors
                  .map((m) => {
                    const dirIdx = c.mirrors?.[m.id] ?? m.initDir;
                    return `
                    <div class="mw-valve-card">
                      <strong>${escapeHtml(m.label)}</strong>
                      <div class="mono" style="font-size:18px; color:var(--amber); margin:4px 0;">${MIRROR_DIR_LABELS[dirIdx]} (${dirIdx * 45}°)</div>
                      <button type="button" class="btn btn-sm" data-mw-mirror="${escapeHtml(m.id)}" ${c.blueprintSolved ? 'disabled' : ''}>Rotate +45°</button>
                    </div>`;
                  })
                  .join('')}
              </div>
              <div class="dossier-note" style="text-align:center; margin-top:6px;">
                Active Beam Bounces: <strong>${beam.segments.length}</strong> · Status: <strong>${c.blueprintSolved ? 'Moonflower Bloomed!' : 'Closed Bud'}</strong>
              </div>
              ${
                c.blueprintSolved
                  ? `<div class="mw-reward-banner">
                      <strong>Lockbox Popped Open:</strong> ${escapeHtml(mission.conservatory.gardenerNote)}<br/>
                      <strong>Valve Chart Right:</strong> <em>${escapeHtml(mission.conservatory.valveChartRight)}</em>
                    </div>`
                  : ''
              }
            </div>
          </div>
        `,
      };
    }

    case 'cons-valves': {
      const c = roomState.conservatory;
      const dirs = [
        { id: 'north', label: 'North' },
        { id: 'east', label: 'East' },
        { id: 'south', label: 'South' },
        { id: 'west', label: 'West' },
      ];
      return {
        title: 'Room 2C — 4-Valve Glass Terrarium',
        html: `
          <div class="panel-stack">
            <p class="dossier-note">
              Spin the 4 brass wheel valves mounted at the <strong>North, East, South, and West</strong> sides of this Terrarium in 3D (or fine-tune them below). Once open, pick up the dropped <strong>brass Library Key</strong> and carry it to the North Door!
            </p>
            <div class="mw-valve-grid">
              ${dirs
                .map(
                  (d) => `
                <div class="mw-valve-card">
                  <strong>${d.label} Pipe Valve</strong>
                  <div class="mono" style="font-size:22px; color:var(--amber); margin:4px 0;">${c.valves[d.id]}</div>
                  <div style="display:flex; gap:6px; justify-content:center;">
                    <button type="button" class="btn btn-sm" data-mw-valve="${d.id}" data-delta="-1" ${c.terrariumOpened ? 'disabled' : ''}>−</button>
                    <button type="button" class="btn btn-sm" data-mw-valve="${d.id}" data-delta="1" ${c.terrariumOpened ? 'disabled' : ''}>+</button>
                  </div>
                </div>`,
                )
                .join('')}
            </div>
            ${
              c.terrariumOpened
                ? `<div class="mw-reward-banner">
                    ${
                      c.valvesSolved
                        ? '<strong>Library Door Unlocked!</strong> Walk through the North Door to Room 3: The Library &amp; Apothecary.'
                        : c.libraryKeyPickedUp
                          ? '<strong>Library Key Held!</strong> Carry it to the North Door and press <strong>[E]</strong> to unlock Room 3.'
                          : '<strong>Terrarium Dome Opened!</strong> Close this panel and press <strong>[E]</strong> to pick up the brass Library Key!'
                    }
                  </div>`
                : `<button type="button" class="btn btn-primary" id="mw-cons-valve-submit">Test Terrarium Pressure</button>`
            }
          </div>
        `,
      };
    }

    // =====================================================
    // ROOM 3: THE LIBRARY & APOTHECARY
    // =====================================================
    case 'lib-alibi': {
      const l = roomState.library;
      const foundSlips = new Set(l.discoveredSlips || []);
      const suspects = [
        { id: 'clara', label: 'Clara Sterling (Housekeeper)' },
        { id: 'marcus', label: 'Marcus Thorne (Partner)' },
        { id: 'croft', label: 'Dr. Julian Croft (Physician)' },
        { id: 'evelyn', label: 'Lady Evelyn Vance (Niece)' },
      ];
      return {
        title: 'Room 3A — 3D Manor Map Table & Suspect Pawns',
        html: `
          <div class="panel-stack">
            <div class="panel-split">
              <div class="mw-parchment">
                <div class="mw-kicker">WITNESS ALIBI SLIPS FOUND (${foundSlips.size} / 4)</div>
                <ul class="clue-bullet-list">
                  ${mission.library.witnessSlips
                    .map((s) =>
                      foundSlips.has(s.id) || l.alibiSolved
                        ? `<li><strong>${escapeHtml(s.spot)}:</strong> ${escapeHtml(s.text)}</li>`
                        : `<li><strong>${escapeHtml(s.spot)}:</strong> <em>Not yet inspected — walk there in the Library and press [E].</em></li>`,
                    )
                    .join('')}
                </ul>
              </div>

              <div class="well mw-lock-well">
                <div class="mw-brass-plaque">PLACE EACH SUSPECT PAWN AT THEIR 11:15 PM LOCATION</div>
                <div style="display:flex; flex-direction:column; gap:8px; width:100%;">
                  ${suspects
                    .map((s) => {
                      const cur = l.pawnPlacements?.[s.id] || '';
                      return `
                      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                        <span style="font-size:13px;"><strong>${escapeHtml(s.label)}</strong></span>
                        <select class="input" style="max-width:160px;" data-mw-pawn="${s.id}" ${l.alibiSolved ? 'disabled' : ''}>
                          <option value="">-- Place Pawn --</option>
                          ${mission.library.floorPlan
                            .map(
                              (rm) =>
                                `<option value="${rm.id}" ${cur === rm.id ? 'selected' : ''}>${escapeHtml(rm.name)}</option>`,
                            )
                            .join('')}
                        </select>
                      </div>`;
                    })
                    .join('')}
                </div>
                ${
                  l.alibiSolved
                    ? `<div class="mw-reward-banner">
                        <strong>Apothecary Cabinet Popped Open!</strong><br/>
                        <strong>Book Part 1:</strong> ${escapeHtml(mission.library.bookPart1)}<br/>
                        <strong>Coroner’s Slip:</strong> "${escapeHtml(mission.library.coronerNote)}"<br/>
                        <strong>Butler’s Log:</strong> ${escapeHtml(mission.library.butlerLog)}
                      </div>`
                    : `<p class="dossier-note" style="text-align:center;">When all 4 pawns click onto their true 11:15 PM rooms, the Apothecary Cabinet latch pops open!</p>`
                }
              </div>
            </div>
          </div>
        `,
      };
    }

    case 'lib-burner': {
      const l = roomState.library;
      const tested = new Set(l.testedVials || []);
      return {
        title: 'Room 3B — 3D Spirit Burner & Reagent Bench',
        html: `
          <div class="panel-stack">
            <p class="dossier-note">
              Pick up each of the 4 unlabeled glass vials on the East Apothecary shelf and press <strong>[E]</strong> at this Spirit Burner to watch its live 3D flame/smoke/color reaction!
            </p>
            <div class="mw-parchment">
              <div class="mw-kicker">LAB REACTION LOG (${tested.size} / 4 TESTED)</div>
              <ul class="clue-bullet-list">
                ${mission.library.vials
                  .map((v) =>
                    tested.has(v.id)
                      ? `<li><strong>${escapeHtml(v.label)} (${escapeHtml(v.name)}):</strong> ${escapeHtml(v.reaction)}</li>`
                      : `<li><strong>${escapeHtml(v.label)}:</strong> <em>Untested — carry from East shelf to burner.</em></li>`,
                  )
                  .join('')}
              </ul>
            </div>
          </div>
        `,
      };
    }

    case 'lib-toxicology': {
      const l = roomState.library;
      return {
        title: 'Room 3B — Apothecary Desk Drawer Receptacle',
        html: `
          <div class="panel-stack">
            <div class="well mw-lock-well">
              <div class="mw-brass-plaque">SLOT MATCHING VIAL OR ENTER BASE CODE</div>
              <p class="dossier-note" style="text-align:center;">
                Carry the unlabeled vial that stayed <strong>crystal clear &amp; odorless</strong> over the Spirit Burner and press <strong>[E]</strong> here to slot it in — or dial its 4-letter base code below.
              </p>
              ${renderBrassDialBank({
                values: l.toxDials,
                stepAction: 'LIB_TOX_STEP',
                formId: 'mw-lib-tox-form',
                inputId: 'mw-lib-tox-input',
                placeholder: '4-letter base code',
                maxLen: 4,
                solved: l.toxicologySolved,
                submitLabel: 'Unlock Drawer',
                solvedLabel: 'Drawer Opened',
              })}
              ${
                l.toxicologySolved
                  ? `<div class="mw-reward-banner">
                      <strong>Poison Confirmed:</strong> Foxglove / Digitalis!<br/>
                      <strong>Book Sequence Part 2:</strong> <em>${escapeHtml(mission.library.bookPart2)}</em>
                    </div>`
                  : ''
              }
            </div>
          </div>
        `,
      };
    }

    case 'lib-bookcase': {
      const l = roomState.library;
      return {
        title: 'Room 3C — The Secret Bookcase',
        html: `
          <div class="panel-stack">
            <p class="dossier-note">
              First find the <strong>2 missing colored books</strong> (Gold &amp; Emerald) on the Library tables and shelve them into the empty gaps. Then pull all <strong>4 protruding 3D switch-books</strong> in order right on the bookcase (or click below)!
            </p>
            <div class="mw-book-row">
              ${mission.library.books
                .map((b) => {
                  const shelved = l.shelvedBooks?.includes(b.id);
                  const pullIdx = l.pulledBooks.indexOf(b.id);
                  return `
                  <button
                    type="button"
                    class="mw-book-btn ${pullIdx !== -1 ? 'pulled' : ''}"
                    style="--book-col:${b.hex}; opacity:${shelved ? 1 : 0.45};"
                    data-mw-book="${b.id}"
                    ${l.bookcaseSolved || !shelved ? 'disabled' : ''}
                  >
                    <span class="mw-book-spine">${escapeHtml(b.label)}</span>
                    <span class="mw-book-title">${shelved ? escapeHtml(b.title) : `Missing (${escapeHtml(b.spot || 'Library')})`}</span>
                    ${pullIdx !== -1 ? `<span class="mw-book-order">#${pullIdx + 1}</span>` : ''}
                  </button>`;
                })
                .join('')}
            </div>
            <div style="display:flex; gap:10px; justify-content:center;">
              <button type="button" class="btn btn-ghost" id="mw-lib-book-reset" ${l.bookcaseSolved ? 'disabled' : ''}>Reset Books</button>
            </div>
            ${
              l.bookcaseSolved
                ? `<div class="mw-reward-banner"><strong>Secret Bookcase Revolved!</strong> Walk through the North passage into Room 4: Lord Vance’s Study!</div>`
                : ''
            }
          </div>
        `,
      };
    }

    // =====================================================
    // ROOM 4: LORD VANCE'S STUDY (GRAND FINALE)
    // =====================================================
    case 'study-ledger': {
      const s = roomState.study;
      const uvFound = Boolean(roomState.uvFlashlightFound);
      const anyUv = Boolean(s.uvActive || Object.values(roomState.uvOnByPlayer || {}).some(Boolean));
      return {
        title: 'Room 4A — Study Desk Ledger & Mantel Box',
        html: `
          <div class="panel-stack">
            <div class="panel-split">
              <div class="mw-parchment ${anyUv && s.ledgerAssembled ? 'mw-uv-lit' : ''}">
                <div class="mw-kicker">REASSEMBLED VANCE AUDIT LEDGER</div>
                <p><strong>Fragment #1 (Room 2A):</strong> ${escapeHtml(mission.study.fragment1)}</p>
                ${
                  s.ledgerAssembled
                    ? `<p><strong>Fragment #2 (Fireplace):</strong> ${escapeHtml(mission.study.fragment2)}</p>`
                    : `<p class="dossier-note"><em>Fragment #2 is still burning in the West Stone Fireplace! Grab the Brass Fireplace Tongs beside the hearth to rescue it and lay it on this desk.</em></p>`
                }
                ${
                  s.ledgerAssembled && anyUv
                    ? `<div class="mw-uv-reveal">UV INK GLOWING: "${escapeHtml(mission.study.uvText)}"</div>`
                    : s.ledgerAssembled
                      ? `<button type="button" class="btn btn-teal btn-sm" id="mw-study-uv-btn" ${uvFound ? '' : 'disabled'}>Shine UV Flashlight [U]</button>`
                      : ''
                }
              </div>

              <div class="well mw-lock-well">
                <div class="mw-brass-plaque">MANTEL BOX · 4-DIGIT ACCOUNT #</div>
                ${renderBrassDialBank({
                  values: s.ledgerDials,
                  stepAction: 'STUDY_LEDGER_STEP',
                  formId: 'mw-study-ledger-form',
                  inputId: 'mw-study-ledger-input',
                  placeholder: '4-digit code',
                  maxLen: 4,
                  solved: s.ledgerSolved,
                  submitLabel: 'Unlock Mantel Box',
                  solvedLabel: 'Mantel Box Opened',
                })}
                ${
                  s.ledgerSolved
                    ? `<div class="mw-reward-banner">
                        <strong>Motive Proven:</strong> $250k Embezzlement!<br/>
                        <strong>Empty Foxglove Vial ("J.C.")</strong> + <strong>Clock Tag:</strong> <em>"${escapeHtml(mission.study.clockTag)}"</em>
                      </div>`
                    : ''
                }
              </div>
            </div>
          </div>
        `,
      };
    }

    case 'study-clock': {
      const s = roomState.study;
      return {
        title: 'Room 4B — The Fast Mantel Clock',
        html: `
          <div class="panel-stack">
            <div class="panel-split">
              <div class="well" style="display:flex; flex-direction:column; align-items:center; gap:10px;">
                ${renderAnalogClockSvg(s.mantelHour, s.mantelMinute, '#2ec4b6', 'Study Mantel Clock')}
                <div class="mono" style="font-size:24px; font-weight:700; color:var(--teal);">${formatClock(s.mantelHour, s.mantelMinute)}</div>
              </div>
              <div class="well mw-lock-well">
                <div class="mw-brass-plaque">FAST MANTEL CLOCK</div>
                <p class="dossier-note">
                  Combine the <strong>Butler’s Log (${escapeHtml(mission.study.butlerTime)})</strong> and the <strong>Clock Tag (${escapeHtml(mission.study.clockTag)})</strong> to set the hands.
                </p>
                <div class="mw-clock-controls">
                  <button type="button" class="btn btn-sm" data-mw-clock="study" data-field="hour" data-delta="-1" ${s.mantelClockSet ? 'disabled' : ''}>−1 Hr</button>
                  <button type="button" class="btn btn-sm" data-mw-clock="study" data-field="hour" data-delta="1" ${s.mantelClockSet ? 'disabled' : ''}>+1 Hr</button>
                  <button type="button" class="btn btn-sm" data-mw-clock="study" data-field="minute" data-delta="-5" ${s.mantelClockSet ? 'disabled' : ''}>−5 Min</button>
                  <button type="button" class="btn btn-sm" data-mw-clock="study" data-field="minute" data-delta="5" ${s.mantelClockSet ? 'disabled' : ''}>+5 Min</button>
                </div>
                <button type="button" class="btn btn-primary" id="mw-study-clock-submit" ${s.mantelClockSet ? 'disabled' : ''}>
                  ${s.mantelClockSet ? '11:20 Set — Catch Released!' : 'Set Mantel Clock'}
                </button>
                ${
                  s.mantelClockSet
                    ? `<div class="mw-reward-banner">
                        ${
                          s.clockSolved
                            ? '<strong>Wall Sconce Lever Pulled!</strong> The concealed mahogany panel slid open — head to the Final Testament Safe!'
                            : '<strong>Click!</strong> A brass catch released on the <strong>North Wall Sconce</strong>! Walk over and press <strong>[E]</strong> to pull it down like a lever.'
                        }
                      </div>`
                    : ''
                }
              </div>
            </div>
          </div>
        `,
      };
    }

    case 'study-safe': {
      const s = roomState.study;
      if (!s.clockSolved) {
        return {
          title: 'Room 4C — Concealed Mahogany Wall Panel',
          html: `
            <div class="panel-stack">
              <div class="well">
                <p>A heavy mahogany wall panel conceals something metallic behind it. Set the <strong>Fast Mantel Clock (4B)</strong> and pull the <strong>North Wall Sconce lever</strong> to slide this panel open!</p>
              </div>
            </div>
          `,
        };
      }
      return {
        title: 'Room 4C — The Final Testament Safe',
        html: `
          <div class="panel-stack">
            <p class="dossier-note">
              Set the 4 brass <strong>Verdict Tumblers</strong> to prove the case, then spin the heavy brass safe wheel to swing open the 3D steel door and grab the Signed Will!
            </p>
            <div class="mw-safe-grid">
              ${mission.study.safeColumns
                .map(
                  (col) => `
                <div class="mw-safe-col">
                  <div class="mw-safe-col-head">${escapeHtml(col.label)}</div>
                  ${col.options
                    .map((opt) => {
                      const active = s.safeDigits[col.index] === opt.digit;
                      return `
                      <button
                        type="button"
                        class="mw-safe-opt ${active ? 'active' : ''}"
                        data-mw-safe-col="${col.index}"
                        data-mw-safe-digit="${opt.digit}"
                        ${s.safeDoorOpen ? 'disabled' : ''}
                      >
                        <span class="mono">${opt.digit}</span> ${escapeHtml(opt.label)}
                      </button>`;
                    })
                    .join('')}
                </div>`,
                )
                .join('')}
            </div>
            <div style="display:flex; gap:10px; justify-content:center; margin-top:8px;">
              ${
                s.safeDoorOpen && !s.safeSolved
                  ? `<button type="button" class="btn btn-teal" id="mw-study-grab-will">Grab Signed Will &amp; Exit Key (Escape!)</button>`
                  : `<button type="button" class="btn btn-primary" id="mw-study-safe-submit" ${s.safeSolved ? 'disabled' : ''}>
                      ${s.safeSolved ? 'Signed Will Recovered — Case Closed!' : `Spin Brass Safe Wheel (${s.safeDigits.join('')})`}
                    </button>`
              }
            </div>
          </div>
        `,
      };
    }

    default:
      return {
        title: 'Vance Manor Inspection',
        html: `<p class="dossier-note">Inspecting ${escapeHtml(hotspotId)}.</p>`,
      };
  }
}

export function bindMidnightWillPanelEvents(container, { dispatchRoomAction }) {
  container.querySelectorAll('[data-mw-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({
        type: btn.getAttribute('data-mw-step'),
        index: Number(btn.getAttribute('data-mw-idx')),
        delta: Number(btn.getAttribute('data-mw-delta')),
      });
    });
  });

  const bindCodeForm = (formId, inputId, actionType) => {
    container.querySelector(`#${formId}`)?.addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = container.querySelector(`#${inputId}`)?.value?.trim();
      dispatchRoomAction(raw ? { type: actionType, code: raw } : { type: actionType });
    });
  };

  bindCodeForm('mw-foyer-seating-form', 'mw-foyer-seating-input', 'FOYER_SEATING_SUBMIT');
  bindCodeForm('mw-foyer-cryptex-form', 'mw-foyer-cryptex-input', 'FOYER_CRYPTEX_SUBMIT');
  bindCodeForm('mw-cons-scale-form', 'mw-cons-scale-input', 'CONS_SCALE_SUBMIT');
  bindCodeForm('mw-lib-tox-form', 'mw-lib-tox-input', 'LIB_TOX_SUBMIT');
  bindCodeForm('mw-study-ledger-form', 'mw-study-ledger-input', 'STUDY_LEDGER_SUBMIT');

  container.querySelector('#mw-unlock-pendulum')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'FOYER_UNLOCK_PENDULUM' });
  });

  container.querySelectorAll('[data-mw-clock]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const which = btn.getAttribute('data-mw-clock');
      dispatchRoomAction({
        type: which === 'study' ? 'STUDY_CLOCK_ADJUST' : 'FOYER_CLOCK_ADJUST',
        field: btn.getAttribute('data-field'),
        delta: Number(btn.getAttribute('data-delta')),
      });
    });
  });

  container.querySelector('#mw-foyer-clock-submit')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'FOYER_CLOCK_SUBMIT' });
  });

  container.querySelectorAll('[data-mw-mirror]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({
        type: 'CONS_MIRROR_ROTATE',
        mirrorId: btn.getAttribute('data-mw-mirror'),
        delta: 1,
      });
    });
  });

  container.querySelectorAll('[data-mw-valve]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({
        type: 'CONS_VALVE_STEP',
        dir: btn.getAttribute('data-mw-valve'),
        delta: Number(btn.getAttribute('data-delta')),
      });
    });
  });

  container.querySelector('#mw-cons-valve-submit')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'CONS_VALVE_SUBMIT' });
  });

  container.querySelectorAll('[data-mw-pawn]').forEach((sel) => {
    sel.addEventListener('change', () => {
      const roomId = sel.value;
      if (!roomId) return;
      dispatchRoomAction({
        type: 'LIB_PLACE_PAWN',
        suspectId: sel.getAttribute('data-mw-pawn'),
        roomId,
      });
    });
  });

  container.querySelectorAll('[data-mw-book]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({
        type: 'LIB_BOOK_PULL',
        bookId: btn.getAttribute('data-mw-book'),
      });
    });
  });

  container.querySelector('#mw-lib-book-reset')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'LIB_BOOK_RESET' });
  });

  container.querySelector('#mw-study-uv-btn')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'STUDY_TOGGLE_UV' });
  });

  container.querySelector('#mw-study-clock-submit')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'STUDY_CLOCK_SUBMIT' });
  });

  container.querySelectorAll('[data-mw-safe-col]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({
        type: 'STUDY_SAFE_SET',
        colIndex: Number(btn.getAttribute('data-mw-safe-col')),
        digit: Number(btn.getAttribute('data-mw-safe-digit')),
      });
    });
  });

  container.querySelector('#mw-study-safe-submit')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'STUDY_SAFE_SUBMIT' });
  });

  container.querySelector('#mw-study-grab-will')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'STUDY_GRAB_WILL' });
  });
}
