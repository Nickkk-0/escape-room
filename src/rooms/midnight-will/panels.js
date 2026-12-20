/**
 * Interactive Victorian Mystery Puzzle Modals & Event Bindings for "The Midnight Will" (12 Puzzles).
 */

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

function renderPortraitSilhouette(id, accent) {
  const hair =
    id === 'evelyn'
      ? '<path d="M26 24 C26 10, 54 10, 54 24 L56 42 C50 38, 30 38, 24 42 Z" fill="#1d1815"/>'
      : id === 'clara'
        ? '<path d="M27 25 C27 12, 53 12, 53 25 C53 28, 27 28, 27 25 Z" fill="#2c2a29"/><circle cx="40" cy="11" r="6" fill="#2c2a29"/>'
        : '<path d="M27 23 C27 11, 53 11, 53 23 C49 18, 31 18, 27 23 Z" fill="#201a17"/>';
  const collar =
    id === 'croft'
      ? '<path d="M26 52 L40 66 L54 52" fill="none" stroke="#e8e2d2" stroke-width="3"/><circle cx="40" cy="60" r="3" fill="#e8a435"/>'
      : id === 'marcus'
        ? '<path d="M24 52 L40 70 L56 52" fill="none" stroke="#d4c7b0" stroke-width="2.5"/><path d="M36 52 L44 52 L40 64 Z" fill="#8f2d36"/>'
        : '<path d="M28 52 Q40 60 52 52" fill="none" stroke="#efe9dc" stroke-width="3"/>';

  return `
    <svg viewBox="0 0 80 78" class="mw-portrait-svg" aria-hidden="true">
      <rect width="80" height="78" rx="4" fill="#1a1715"/>
      <ellipse cx="40" cy="36" rx="32" ry="30" fill="${accent}" fill-opacity="0.26"/>
      <path d="M16 78 C16 56, 26 48, 40 48 C54 48, 64 56, 64 78 Z" fill="#1f1e22" stroke="${accent}" stroke-opacity="0.65" stroke-width="1.5"/>
      ${collar}
      <circle cx="40" cy="30" r="12.5" fill="#d8bfa3"/>
      ${hair}
      <circle cx="35.5" cy="30" r="1.5" fill="#1b1512"/>
      <circle cx="44.5" cy="30" r="1.5" fill="#1b1512"/>
      <path d="M36 36 Q40 38.5 44 36" fill="none" stroke="#5b3d2e" stroke-width="1.5" stroke-linecap="round"/>
    </svg>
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
    case 'foyer-seating': {
      const f = roomState.foyer;
      return {
        title: 'Room 1A — Coat-Check Box & Guestbook',
        html: `
          <div class="panel-stack">
            <div class="panel-split">
              <div class="mw-parchment">
                <div class="mw-kicker">FOYER GUESTBOOK</div>
                <table class="mw-paper-table">
                  <thead><tr><th>Role</th><th>Guest</th><th>Seat</th></tr></thead>
                  <tbody>
                    ${mission.foyer.guestbook
                      .map(
                        (g) => `
                      <tr>
                        <td><strong>${escapeHtml(g.role)}</strong></td>
                        <td>${escapeHtml(g.name)}</td>
                        <td class="mono"><strong>${escapeHtml(String(g.seat))}</strong></td>
                      </tr>`,
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>

              <div class="panel-box" style="margin:0; justify-content:center;">
                <span class="chip chip-amber">Brass Box Plaque</span>
                <p style="font-family:var(--font-serif); font-size:19px; color:#f2e2be; margin-top:4px;">
                  "${escapeHtml(mission.foyer.seatingPlaque)}"
                </p>
                <p class="dossier-note">Enter the 3-digit seat code to unlock the Coat-Check Box.</p>
                ${
                  f.seatingSolved
                    ? `<div class="well" style="padding:10px; border-color:var(--teal);">
                        <strong style="color:var(--teal);">Recovered:</strong><br/>
                        • <strong>UV Flashlight</strong> (keep for Room 4)<br/>
                        • <strong>Hour Clue:</strong> "${escapeHtml(mission.foyer.hourClue)}"
                      </div>`
                    : ''
                }
              </div>
            </div>

            <div class="panel-box" style="margin:0;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <h3>3-Digit Coat-Check Padlock</h3>
                <span class="chip ${f.seatingSolved ? 'chip-teal' : 'chip-amber'}">${f.seatingSolved ? 'UNLOCKED' : 'LOCKED'}</span>
              </div>
              ${renderBrassDialBank({
                values: f.seatingDials,
                stepAction: 'FOYER_SEATING_STEP',
                formId: 'mw-seating-form',
                inputId: 'mw-seating-input',
                placeholder: 'Type 3 digits (or use dials)',
                maxLen: 3,
                solved: f.seatingSolved,
                submitLabel: 'Unlock Box',
                solvedLabel: 'Box Opened',
              })}
            </div>
          </div>
        `,
      };
    }

    case 'foyer-portraits': {
      const f = roomState.foyer;
      return {
        title: 'Room 1B — Suspect Portraits & Parlor Cryptex',
        html: `
          <div class="panel-stack">
            <p class="dossier-note">
              Each gilded frame bears a Roman numeral (<strong>I – IV</strong>) and one <strong>underlined letter</strong> on its brass nameplate. Order <strong>I → II → III → IV</strong> to unlock the Parlor Cryptex.
            </p>
            <div class="mw-portrait-grid">
              ${mission.foyer.portraits
                .map(
                  (p) => `
                <article class="mw-portrait-frame">
                  <div class="mw-roman-badge">${escapeHtml(p.roman)}</div>
                  ${renderPortraitSilhouette(p.id, p.accent)}
                  <div class="mw-nameplate">
                    <span>${escapeHtml(p.nameplatePrefix)}<u class="mw-underlined-letter">${escapeHtml(p.underlined)}</u>${escapeHtml(p.nameplateSuffix)}</span>
                  </div>
                  <div class="mw-portrait-sub">${escapeHtml(p.subtitle)}</div>
                </article>`,
                )
                .join('')}
            </div>

            ${
              f.portraitsSolved
                ? `<div class="well" style="padding:10px 14px;">
                    <strong style="color:var(--teal);">Recovered from Parlor Cryptex:</strong>
                    <strong>Pendulum Key</strong> + <strong>Minute Clue:</strong> "${escapeHtml(mission.foyer.minuteClue)}"
                  </div>`
                : ''
            }

            <div class="panel-box" style="margin:0;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <h3>4-Letter Parlor Cryptex</h3>
                <span class="chip ${f.portraitsSolved ? 'chip-teal' : 'chip-amber'}">${f.portraitsSolved ? 'UNLOCKED' : 'LOCKED'}</span>
              </div>
              ${renderBrassDialBank({
                values: f.cryptexDials,
                stepAction: 'FOYER_CRYPTEX_STEP',
                formId: 'mw-cryptex-form',
                inputId: 'mw-cryptex-input',
                placeholder: 'Type 4 letters',
                maxLen: 4,
                solved: f.portraitsSolved,
                submitLabel: 'Open Cryptex',
                solvedLabel: 'Cryptex Opened',
              })}
            </div>
          </div>
        `,
      };
    }

    case 'foyer-clock': {
      const f = roomState.foyer;
      const canUnlockDoor = f.portraitsSolved && !f.pendulumUnlocked;
      return {
        title: 'Room 1C — The Grandfather Clock',
        html: `
          <div class="panel-stack">
            <div class="panel-split">
              <div class="mw-clock-wrap">
                ${renderAnalogClockSvg(f.clockHour, f.clockMinute, '#e8a435', 'Grandfather Clock')}
                <div class="mw-clock-readout mono">${formatClock(f.clockHour, f.clockMinute)}</div>
              </div>

              <div class="panel-box" style="margin:0; justify-content:space-between;">
                <div>
                  <h3>Combine Team Clues</h3>
                  <ul class="clue-bullet-list" style="margin-top:8px;">
                    <li>
                      <strong>Pendulum Key (1B):</strong>
                      ${
                        f.pendulumUnlocked
                          ? `<span style="color:var(--teal);">Unlocked!</span>`
                          : f.portraitsSolved
                            ? `<span style="color:var(--amber);">Ready — insert key below!</span>`
                            : `<span style="color:var(--text-muted);">Solve Suspect Portraits (1B)</span>`
                      }
                    </li>
                    <li>
                      <strong>Hour Clue (1A):</strong>
                      ${f.seatingSolved ? escapeHtml(mission.foyer.hourClue) : '<span style="color:var(--text-muted);">Pending Team 1</span>'}
                    </li>
                    <li>
                      <strong>Minute Clue (1B):</strong>
                      ${f.portraitsSolved ? escapeHtml(mission.foyer.minuteClue) : '<span style="color:var(--text-muted);">Pending Team 2</span>'}
                    </li>
                  </ul>
                </div>

                ${
                  !f.pendulumUnlocked
                    ? `<button type="button" class="btn ${canUnlockDoor ? 'btn-teal' : ''}" id="mw-unlock-pendulum-btn" ${!f.portraitsSolved ? 'disabled' : ''}>
                        ${f.portraitsSolved ? 'Insert Pendulum Key' : 'Locked (Need Pendulum Key)'}
                      </button>`
                    : `<span class="chip chip-teal">Pendulum Door Open</span>`
                }

                <div class="mw-clock-controls">
                  <div class="mw-ctrl-pair">
                    <span class="config-label">Hour</span>
                    <div class="mw-btn-row">
                      <button type="button" class="btn btn-sm" data-mw-clock="FOYER_CLOCK_ADJUST" data-mw-field="hour" data-mw-delta="-1" ${f.clockSolved ? 'disabled' : ''}>−1h</button>
                      <button type="button" class="btn btn-sm" data-mw-clock="FOYER_CLOCK_ADJUST" data-mw-field="hour" data-mw-delta="1" ${f.clockSolved ? 'disabled' : ''}>+1h</button>
                    </div>
                  </div>
                  <div class="mw-ctrl-pair">
                    <span class="config-label">Minutes</span>
                    <div class="mw-btn-row">
                      <button type="button" class="btn btn-sm" data-mw-clock="FOYER_CLOCK_ADJUST" data-mw-field="minute" data-mw-delta="-5" ${f.clockSolved ? 'disabled' : ''}>−5m</button>
                      <button type="button" class="btn btn-sm" data-mw-clock="FOYER_CLOCK_ADJUST" data-mw-field="minute" data-mw-delta="5" ${f.clockSolved ? 'disabled' : ''}>+5m</button>
                    </div>
                  </div>
                </div>

                <button type="button" class="btn btn-primary" id="mw-foyer-clock-submit" ${f.clockSolved ? 'disabled' : ''}>
                  ${f.clockSolved ? 'Latch Released — Enter Room 2!' : 'Set Clock Hands'}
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
    case 'cons-scale': {
      const c = roomState.conservatory;
      const weighed = mission.conservatory.jars.find((j) => j.id === c.weighedJar) || null;
      return {
        title: 'Room 2A — The Missing Grams Scale',
        html: `
          <div class="panel-stack">
            <div class="panel-split">
              <div class="mw-parchment">
                <div class="mw-kicker">INVENTORY TAG (EXPECTED − ACTUAL)</div>
                <table class="mw-paper-table">
                  <thead><tr><th>Poison Jar</th><th>Expected</th></tr></thead>
                  <tbody>
                    ${mission.conservatory.jars
                      .map(
                        (j) => `
                      <tr>
                        <td><strong>${escapeHtml(j.name)}</strong></td>
                        <td class="mono"><strong>${j.expected}g</strong></td>
                      </tr>`,
                      )
                      .join('')}
                  </tbody>
                </table>
                <p style="font-size:12px; color:#5a4630; margin-top:8px;">
                  Click each jar to place it on the digital scale and compare its actual weight.
                </p>
              </div>

              <div class="panel-box" style="margin:0;">
                <h3>Brass Balance Scale</h3>
                <div class="mw-scale-readout">
                  <span class="readout-cell-label">${weighed ? escapeHtml(weighed.name.toUpperCase()) : 'PLACE A JAR'}</span>
                  <div class="mw-scale-digits">${weighed ? `${weighed.actual} g` : '--- g'}</div>
                </div>
                <div class="mw-jar-row">
                  ${mission.conservatory.jars
                    .map(
                      (j) => `
                    <button type="button" class="mw-jar-btn ${c.weighedJar === j.id ? 'active' : ''}" data-mw-jar="${j.id}">
                      <span class="mw-jar-swatch" style="background:${j.color};"></span>
                      <span>${escapeHtml(j.name)}</span>
                    </button>`,
                    )
                    .join('')}
                </div>
                ${
                  c.scaleSolved
                    ? `<div class="well" style="padding:8px 10px;">
                        <strong style="color:var(--teal);">Recovered:</strong><br/>
                        • Valve Chart Left: <strong>${escapeHtml(mission.conservatory.valveChartLeft)}</strong><br/>
                        • <strong>Torn Audit Fragment #1</strong> (carry to Room 4!)
                      </div>`
                    : ''
                }
              </div>
            </div>

            <div class="panel-box" style="margin:0;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <h3>Greenhouse Tool Box (3-Digit Padlock)</h3>
                <span class="chip ${c.scaleSolved ? 'chip-teal' : 'chip-amber'}">${c.scaleSolved ? 'UNLOCKED' : 'LOCKED'}</span>
              </div>
              ${renderBrassDialBank({
                values: c.scaleDials,
                stepAction: 'CONS_SCALE_STEP',
                formId: 'mw-scale-form',
                inputId: 'mw-scale-input',
                placeholder: 'Enter 3 missing-gram digits',
                maxLen: 3,
                solved: c.scaleSolved,
                submitLabel: 'Unlock Tool Box',
                solvedLabel: 'Tool Box Opened',
              })}
            </div>
          </div>
        `,
      };
    }

    case 'cons-blueprint': {
      const c = roomState.conservatory;
      const noiseOpacity = c.redFilterOn ? 0.05 : 0.94;
      const lettersOpacity = c.redFilterOn ? 1 : 0.34;
      return {
        title: 'Room 2B — The Red-Filter Blueprint',
        html: `
          <div class="panel-stack">
            <p class="dossier-note">
              Hold the <strong>red cellophane viewer</strong> over the scrambled greenhouse blueprint (or drag the lens directly across it) to hide the red noise and reveal 4 bold blue letters.
            </p>

            <div class="mw-blueprint-wrap" id="mw-blueprint-stage" data-filter-on="${c.redFilterOn ? '1' : '0'}">
              <svg viewBox="0 0 420 150" class="mw-blueprint-svg" id="mw-blueprint-svg" xmlns="http://www.w3.org/2000/svg">
                <rect width="420" height="150" fill="${c.redFilterOn ? '#4a1114' : '#f4efe2'}"/>
                <!-- Blueprint grid lines -->
                <path d="M0 30 H420 M0 60 H420 M0 90 H420 M0 120 H420 M60 0 V150 M120 0 V150 M180 0 V150 M240 0 V150 M300 0 V150 M360 0 V150" stroke="${c.redFilterOn ? 'rgba(255,120,120,0.16)' : 'rgba(40,90,150,0.12)'}" stroke-width="1"/>
                <!-- Target blue letters revealed under red filter -->
                <g opacity="${lettersOpacity}" style="transition:opacity 0.2s ease;">
                  <text x="68" y="96" text-anchor="middle" fill="${c.redFilterOn ? '#7dd3fc' : '#2563eb'}" font-family="Space Grotesk, sans-serif" font-size="68" font-weight="700">L</text>
                  <text x="164" y="96" text-anchor="middle" fill="${c.redFilterOn ? '#7dd3fc' : '#2563eb'}" font-family="Space Grotesk, sans-serif" font-size="68" font-weight="700">E</text>
                  <text x="260" y="96" text-anchor="middle" fill="${c.redFilterOn ? '#7dd3fc' : '#2563eb'}" font-family="Space Grotesk, sans-serif" font-size="68" font-weight="700">A</text>
                  <text x="356" y="96" text-anchor="middle" fill="${c.redFilterOn ? '#7dd3fc' : '#2563eb'}" font-family="Space Grotesk, sans-serif" font-size="68" font-weight="700">F</text>
                </g>
                <!-- Dense red distractor noise lines & decoy glyphs -->
                <g opacity="${noiseOpacity}" style="transition:opacity 0.2s ease;" pointer-events="none">
                  <path d="M12 22 L110 132 M40 135 L155 18 M98 14 L220 138 M152 135 L292 18 M210 12 L345 140 M270 138 L405 16 M20 74 Q120 18 210 78 T408 66 M14 106 Q130 148 248 92 T408 118" stroke="#d93b3b" stroke-width="6" fill="none" stroke-linecap="round"/>
                  <text x="34" y="88" fill="#d93b3b" font-family="Space Grotesk, sans-serif" font-size="56" font-weight="700" transform="rotate(-18 34 88)">X</text>
                  <text x="116" y="102" fill="#e04848" font-family="Space Grotesk, sans-serif" font-size="64" font-weight="700" transform="rotate(14 116 102)">M</text>
                  <text x="212" y="90" fill="#d93b3b" font-family="Space Grotesk, sans-serif" font-size="62" font-weight="700" transform="rotate(-12 212 90)">K</text>
                  <text x="308" y="102" fill="#e04848" font-family="Space Grotesk, sans-serif" font-size="58" font-weight="700" transform="rotate(16 308 102)">R</text>
                  <text x="378" y="94" fill="#d93b3b" font-family="Space Grotesk, sans-serif" font-size="52" font-weight="700" transform="rotate(-10 378 94)">Z</text>
                </g>
              </svg>
              <div class="mw-ruby-lens" id="mw-ruby-lens" ${c.redFilterOn ? 'hidden' : ''}></div>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <button type="button" class="btn ${c.redFilterOn ? 'btn-teal' : 'btn-primary'}" id="mw-toggle-red-filter">
                ${c.redFilterOn ? 'Remove Red Cellophane' : 'Hold Red Cellophane Over Blueprint'}
              </button>
              <span class="dossier-note">Tip: Drag the lens circle or click the button!</span>
            </div>

            ${
              c.blueprintSolved
                ? `<div class="well" style="padding:10px 14px;">
                    <strong style="color:var(--teal);">Recovered:</strong> ${escapeHtml(mission.conservatory.gardenerNote)}<br/>
                    • Valve Chart Right: <strong>${escapeHtml(mission.conservatory.valveChartRight)}</strong>
                  </div>`
                : ''
            }

            <div class="panel-box" style="margin:0;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <h3>Gardener's Lockbox (4-Letter Padlock)</h3>
                <span class="chip ${c.blueprintSolved ? 'chip-teal' : 'chip-amber'}">${c.blueprintSolved ? 'UNLOCKED' : 'LOCKED'}</span>
              </div>
              ${renderBrassDialBank({
                values: c.blueprintDials,
                stepAction: 'CONS_BLUEPRINT_STEP',
                formId: 'mw-blueprint-form',
                inputId: 'mw-blueprint-input',
                placeholder: 'Type 4 letters',
                maxLen: 4,
                solved: c.blueprintSolved,
                submitLabel: 'Unlock Lockbox',
                solvedLabel: 'Lockbox Opened',
              })}
            </div>
          </div>
        `,
      };
    }

    case 'cons-valves': {
      const c = roomState.conservatory;
      const dirs = [
        { key: 'north', label: 'North' },
        { key: 'east', label: 'East' },
        { key: 'south', label: 'South' },
        { key: 'west', label: 'West' },
      ];
      return {
        title: 'Room 2C — The 4-Valve Terrarium',
        html: `
          <div class="panel-stack">
            <div class="panel-split">
              <div class="well" style="padding:10px 12px;">
                <span class="readout-cell-label">Valve Chart Left (Team 1 · 2A)</span>
                <strong>${c.scaleSolved ? escapeHtml(mission.conservatory.valveChartLeft) : 'Solve Poison Scale (2A)'}</strong>
              </div>
              <div class="well" style="padding:10px 12px;">
                <span class="readout-cell-label">Valve Chart Right (Team 2 · 2B)</span>
                <strong>${c.blueprintSolved ? escapeHtml(mission.conservatory.valveChartRight) : 'Solve Red-Filter Blueprint (2B)'}</strong>
              </div>
            </div>

            <div class="mw-valve-grid">
              ${dirs
                .map((d) => {
                  const val = c.valves[d.key];
                  const rot = (val - 1) * 72;
                  return `
                    <div class="mw-valve-card">
                      <span class="config-label">${d.label}</span>
                      <svg viewBox="0 0 80 80" width="66" height="66" aria-hidden="true">
                        <g transform="rotate(${rot} 40 40)">
                          <circle cx="40" cy="40" r="28" fill="none" stroke="${c.valvesSolved ? '#34b876' : '#e8a435'}" stroke-width="6"/>
                          <line x1="40" y1="12" x2="40" y2="68" stroke="#c8b08a" stroke-width="4"/>
                          <line x1="12" y1="40" x2="68" y2="40" stroke="#c8b08a" stroke-width="4"/>
                          <circle cx="40" cy="40" r="8" fill="#1a1714" stroke="#e8a435" stroke-width="2"/>
                          <circle cx="40" cy="12" r="4" fill="#d9534f"/>
                        </g>
                      </svg>
                      <div class="mw-valve-controls">
                        <button type="button" class="btn btn-sm" data-mw-valve="${d.key}" data-mw-delta="-1" ${c.valvesSolved ? 'disabled' : ''}>−</button>
                        <strong class="mono mw-valve-val">${val}</strong>
                        <button type="button" class="btn btn-sm" data-mw-valve="${d.key}" data-mw-delta="1" ${c.valvesSolved ? 'disabled' : ''}>+</button>
                      </div>
                    </div>`;
                })
                .join('')}
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <span class="chip ${c.valvesSolved ? 'chip-teal' : 'chip-amber'}">
                ${c.valvesSolved ? 'Library Key Dropped!' : `Current: ${c.valves.north} – ${c.valves.east} – ${c.valves.south} – ${c.valves.west}`}
              </span>
              <button type="button" class="btn btn-primary" id="mw-valves-submit" ${c.valvesSolved ? 'disabled' : ''}>
                ${c.valvesSolved ? 'Terrarium Open — Enter Room 3!' : 'Release Terrarium Valves'}
              </button>
            </div>
          </div>
        `,
      };
    }

    // =====================================================
    // ROOM 3: THE LIBRARY & APOTHECARY
    // =====================================================
    case 'lib-alibi': {
      const l = roomState.library;
      return {
        title: 'Room 3A — The Quick Alibi Board',
        html: `
          <div class="panel-stack">
            <div class="panel-split">
              <div class="panel-box" style="margin:0;">
                <h3>Manor Floor Plan</h3>
                <svg viewBox="0 0 260 150" class="mw-floorplan-svg" role="img" aria-label="Vance Manor Floor Plan">
                  <rect x="8" y="8" width="116" height="62" rx="4" fill="#2c1d18" stroke="#d9534f" stroke-width="1.5"/>
                  <text x="66" y="34" text-anchor="middle" fill="#e8a435" font-family="IBM Plex Mono" font-size="11" font-weight="700">ROOM 0</text>
                  <text x="66" y="52" text-anchor="middle" fill="#f3e8d2" font-family="IBM Plex Sans" font-size="13" font-weight="700">Study</text>

                  <rect x="136" y="8" width="116" height="62" rx="4" fill="#182433" stroke="#6b8cae" stroke-width="1.5"/>
                  <text x="194" y="34" text-anchor="middle" fill="#e8a435" font-family="IBM Plex Mono" font-size="11" font-weight="700">ROOM 2</text>
                  <text x="194" y="52" text-anchor="middle" fill="#f3e8d2" font-family="IBM Plex Sans" font-size="13" font-weight="700">Terrace</text>

                  <rect x="8" y="80" width="116" height="62" rx="4" fill="#242018" stroke="#c89d4c" stroke-width="1.5"/>
                  <text x="66" y="106" text-anchor="middle" fill="#e8a435" font-family="IBM Plex Mono" font-size="11" font-weight="700">ROOM 6</text>
                  <text x="66" y="124" text-anchor="middle" fill="#f3e8d2" font-family="IBM Plex Sans" font-size="13" font-weight="700">Kitchen</text>

                  <rect x="136" y="80" width="116" height="62" rx="4" fill="#142921" stroke="#34b876" stroke-width="1.5"/>
                  <text x="194" y="106" text-anchor="middle" fill="#e8a435" font-family="IBM Plex Mono" font-size="11" font-weight="700">ROOM 9</text>
                  <text x="194" y="124" text-anchor="middle" fill="#f3e8d2" font-family="IBM Plex Sans" font-size="13" font-weight="700">Conservatory</text>
                </svg>
                <div class="well" style="padding:8px 10px; text-align:center;">
                  <span class="readout-cell-label">Cabinet Plaque Order</span>
                  <strong>${escapeHtml(mission.library.alibiPlaque)}</strong>
                </div>
              </div>

              <div class="mw-slips-stack">
                ${mission.library.witnessSlips
                  .map(
                    (s) => `
                  <div class="mw-witness-slip ${s.status === 'Contradiction' ? 'alert' : ''}">
                    <span class="chip ${s.status === 'Contradiction' ? 'chip-crimson' : 'chip-teal'}" style="align-self:flex-start;">${escapeHtml(s.status)}</span>
                    <p>${escapeHtml(s.text)}</p>
                  </div>`,
                  )
                  .join('')}
              </div>
            </div>

            ${
              l.alibiSolved
                ? `<div class="well" style="padding:10px 14px;">
                    <strong style="color:var(--teal);">Recovered:</strong><br/>
                    • <strong>Book Sequence Part 1:</strong> ${escapeHtml(mission.library.bookPart1)}<br/>
                    • <strong>Coroner's Slip:</strong> "${escapeHtml(mission.library.coronerNote)}"<br/>
                    • <strong>Butler's Log:</strong> ${escapeHtml(mission.library.butlerLog)}
                  </div>`
                : ''
            }

            <div class="panel-box" style="margin:0;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <h3>Apothecary Cabinet (4-Digit Padlock)</h3>
                <span class="chip ${l.alibiSolved ? 'chip-teal' : 'chip-amber'}">${l.alibiSolved ? 'UNLOCKED' : 'LOCKED'}</span>
              </div>
              ${renderBrassDialBank({
                values: l.alibiDials,
                stepAction: 'LIB_ALIBI_STEP',
                formId: 'mw-alibi-form',
                inputId: 'mw-alibi-input',
                placeholder: 'Enter 4 room digits',
                maxLen: 4,
                solved: l.alibiSolved,
                submitLabel: 'Unlock Cabinet',
                solvedLabel: 'Cabinet Opened',
              })}
            </div>
          </div>
        `,
      };
    }

    case 'lib-toxicology': {
      const l = roomState.library;
      const inspected = mission.library.vials.find((v) => v.id === l.inspectedVial) || null;
      return {
        title: 'Room 3B — The 4-Vial Toxicology Check',
        html: `
          <div class="panel-stack">
            <div class="well" style="padding:10px 14px;">
              <span class="readout-cell-label">Toxicology Card &amp; Coroner's Slip</span>
              <strong style="color:var(--amber);">"Clear, odorless, mimicked cardiac arrest"</strong>
              ${!l.alibiSolved ? '<div class="dossier-note" style="margin-top:4px;">(Also confirmed on Team 1’s Coroner’s Slip inside the Apothecary Cabinet.)</div>' : ''}
            </div>

            <div class="mw-vial-rack">
              ${mission.library.vials
                .map(
                  (v) => `
                <button type="button" class="mw-vial-card ${l.inspectedVial === v.id ? 'selected' : ''}" data-mw-vial="${v.id}">
                  <div class="mw-vial-glass">
                    <div class="mw-vial-cork"></div>
                    <div class="mw-vial-liquid" style="background:${v.color};"></div>
                  </div>
                  <strong>#${v.num} ${escapeHtml(v.name)}</strong>
                  <span class="dossier-note">${escapeHtml(v.appearance)}</span>
                </button>`,
                )
                .join('')}
            </div>

            <div class="well mw-vial-inspector">
              ${
                inspected
                  ? `<span>Engraved under <strong>#${inspected.num} ${escapeHtml(inspected.name)}</strong>:</span> <strong class="mono mw-base-code">${escapeHtml(inspected.baseCode)}</strong>`
                  : `<span class="dossier-note">Click any vial above to lift it and read the 4-letter code printed on its base.</span>`
              }
            </div>

            ${
              l.toxicologySolved
                ? `<div class="well" style="padding:10px 14px;">
                    <strong style="color:var(--teal);">Confirmed Poison:</strong> Foxglove / Digitalis<br/>
                    • <strong>Book Sequence Part 2:</strong> ${escapeHtml(mission.library.bookPart2)}
                  </div>`
                : ''
            }

            <div class="panel-box" style="margin:0;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <h3>Desk Drawer (4-Letter Padlock)</h3>
                <span class="chip ${l.toxicologySolved ? 'chip-teal' : 'chip-amber'}">${l.toxicologySolved ? 'UNLOCKED' : 'LOCKED'}</span>
              </div>
              ${renderBrassDialBank({
                values: l.toxDials,
                stepAction: 'LIB_TOX_STEP',
                formId: 'mw-tox-form',
                inputId: 'mw-tox-input',
                placeholder: 'Enter 4-letter vial code',
                maxLen: 4,
                solved: l.toxicologySolved,
                submitLabel: 'Unlock Drawer',
                solvedLabel: 'Drawer Opened',
              })}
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
            <div class="panel-split">
              <div class="well" style="padding:10px 12px;">
                <span class="readout-cell-label">Book Sequence Part 1 (3A)</span>
                <strong>${l.alibiSolved ? escapeHtml(mission.library.bookPart1) : 'Solve Alibi Board (3A)'}</strong>
              </div>
              <div class="well" style="padding:10px 12px;">
                <span class="readout-cell-label">Book Sequence Part 2 (3B)</span>
                <strong>${l.toxicologySolved ? escapeHtml(mission.library.bookPart2) : 'Solve Toxicology Check (3B)'}</strong>
              </div>
            </div>

            <div class="mw-bookshelf">
              ${mission.library.books
                .map((b) => {
                  const orderIdx = l.pulledBooks.indexOf(b.id);
                  const pulled = orderIdx !== -1;
                  return `
                    <button type="button" class="mw-book-spine ${pulled ? 'pulled' : ''}" data-mw-book="${b.id}" style="background:${b.hex};" ${l.bookcaseSolved ? 'disabled' : ''}>
                      <span class="mw-book-order">${pulled ? `#${orderIdx + 1}` : 'PULL'}</span>
                      <span class="mw-book-label">${escapeHtml(b.label)}</span>
                      <span class="mw-book-sub">${escapeHtml(b.title)}</span>
                    </button>`;
                })
                .join('')}
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <button type="button" class="btn btn-sm" id="mw-books-reset" ${l.bookcaseSolved ? 'disabled' : ''}>Reset Books</button>
              <span class="chip ${l.bookcaseSolved ? 'chip-teal' : 'chip-amber'}">
                ${
                  l.bookcaseSolved
                    ? 'Passage to Study Open!'
                    : l.pulledBooks.length
                      ? `Order: ${l.pulledBooks.map((id) => mission.library.books.find((b) => b.id === id)?.label || id).join(' → ')}`
                      : 'Pull all 4 books in order'
                }
              </span>
              <button type="button" class="btn btn-primary" id="mw-books-submit" ${l.bookcaseSolved ? 'disabled' : ''}>
                ${l.bookcaseSolved ? 'Revolved — Enter Room 4!' : 'Open Secret Bookcase'}
              </button>
            </div>
          </div>
        `,
      };
    }

    // =====================================================
    // ROOM 4: LORD VANCE'S STUDY
    // =====================================================
    case 'study-ledger': {
      const s = roomState.study;
      const hasUv = Boolean(roomState.foyer.seatingSolved);
      const hasFrag1 = Boolean(roomState.conservatory.scaleSolved);
      return {
        title: 'Room 4A — Two-Piece Embezzlement Ledger',
        html: `
          <div class="panel-stack">
            <div class="panel-split">
              <div class="mw-parchment ${s.uvActive ? 'uv-lit' : ''}">
                <div class="mw-kicker">TORN AUDIT FRAGMENT #1 (ROOM 2A)</div>
                ${
                  hasFrag1
                    ? `<p class="mw-ledger-text">${escapeHtml(mission.study.fragment1)}</p>`
                    : `<p class="dossier-note">Missing Fragment #1 — use the South Return Door to solve Room 2A’s Poison Scale!</p>`
                }
                <div class="mw-uv-ink ${s.uvActive ? 'revealed' : ''}">
                  ${s.uvActive ? `UV: "${escapeHtml(mission.study.uvText)}"` : '••••••••••••••'}
                </div>
              </div>

              <div class="mw-parchment ${s.uvActive ? 'uv-lit' : ''}">
                <div class="mw-kicker">TORN AUDIT FRAGMENT #2 (FIREPLACE TRAY)</div>
                <p class="mw-ledger-text">${escapeHtml(mission.study.fragment2)}</p>
                <div class="mw-uv-ink ${s.uvActive ? 'revealed' : ''}">
                  ${s.uvActive ? 'UV: MATCH ACCOUNT #8841' : '••••••••••••••'}
                </div>
              </div>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <button type="button" class="btn ${s.uvActive ? 'btn-teal' : 'btn-primary'}" id="mw-toggle-uv" ${!hasUv ? 'disabled' : ''}>
                ${!hasUv ? 'Need UV Flashlight (Room 1A)' : s.uvActive ? 'Turn Off UV Flashlight' : 'Shine UV Flashlight'}
              </button>
              <span class="dossier-note">Brought from Room 1A Coat-Check Box</span>
            </div>

            ${
              s.ledgerSolved
                ? `<div class="well" style="padding:10px 14px;">
                    <strong style="color:var(--teal);">Recovered from Mantel Clock Box:</strong><br/>
                    • <strong>Empty Foxglove Vial</strong> engraved <strong>"J.C."</strong> <em>(proves Dr. Croft &amp; Mantel Clock!)</em><br/>
                    • <strong>Clock Tag:</strong> <strong style="color:var(--amber);">"${escapeHtml(mission.study.clockTag)}"</strong>
                  </div>`
                : ''
            }

            <div class="panel-box" style="margin:0;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <h3>Mantel Clock Box (4-Digit Padlock)</h3>
                <span class="chip ${s.ledgerSolved ? 'chip-teal' : 'chip-amber'}">${s.ledgerSolved ? 'UNLOCKED' : 'LOCKED'}</span>
              </div>
              ${renderBrassDialBank({
                values: s.ledgerDials,
                stepAction: 'STUDY_LEDGER_STEP',
                formId: 'mw-ledger-form',
                inputId: 'mw-ledger-input',
                placeholder: 'Enter 4-digit account #',
                maxLen: 4,
                solved: s.ledgerSolved,
                submitLabel: 'Unlock Mantel Box',
                solvedLabel: 'Mantel Box Opened',
              })}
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
              <div class="mw-clock-wrap">
                ${renderAnalogClockSvg(s.mantelHour, s.mantelMinute, '#2ec4b6', 'Study Mantel Clock')}
                <div class="mw-clock-readout mono">${formatClock(s.mantelHour, s.mantelMinute)}</div>
              </div>

              <div class="panel-box" style="margin:0; justify-content:space-between;">
                <div>
                  <h3>Calculate the Mantel Clock Face</h3>
                  <ul class="clue-bullet-list" style="margin-top:8px;">
                    <li><strong>Butler's Log (Room 3):</strong> Killer left the Study at <strong>${escapeHtml(mission.study.butlerTime)}</strong> (accurate hallway clock).</li>
                    <li>
                      <strong>Clock Tag (Room 4A):</strong>
                      ${
                        s.ledgerSolved
                          ? `<strong style="color:var(--amber);">"${escapeHtml(mission.study.clockTag)}"</strong>`
                          : '<span style="color:var(--text-muted);">Open the Mantel Clock Box (4A) first</span>'
                      }
                    </li>
                  </ul>
                  <p class="dossier-note" style="margin-top:8px;">
                    If a clock runs 5 minutes <strong>FAST</strong>, what time does its face show at 11:15 PM?
                  </p>
                </div>

                <div class="mw-clock-controls">
                  <div class="mw-ctrl-pair">
                    <span class="config-label">Hour</span>
                    <div class="mw-btn-row">
                      <button type="button" class="btn btn-sm" data-mw-clock="STUDY_CLOCK_ADJUST" data-mw-field="hour" data-mw-delta="-1" ${s.clockSolved ? 'disabled' : ''}>−1h</button>
                      <button type="button" class="btn btn-sm" data-mw-clock="STUDY_CLOCK_ADJUST" data-mw-field="hour" data-mw-delta="1" ${s.clockSolved ? 'disabled' : ''}>+1h</button>
                    </div>
                  </div>
                  <div class="mw-ctrl-pair">
                    <span class="config-label">Minutes</span>
                    <div class="mw-btn-row">
                      <button type="button" class="btn btn-sm" data-mw-clock="STUDY_CLOCK_ADJUST" data-mw-field="minute" data-mw-delta="-5" ${s.clockSolved ? 'disabled' : ''}>−5m</button>
                      <button type="button" class="btn btn-sm" data-mw-clock="STUDY_CLOCK_ADJUST" data-mw-field="minute" data-mw-delta="5" ${s.clockSolved ? 'disabled' : ''}>+5m</button>
                    </div>
                  </div>
                </div>

                <button type="button" class="btn btn-primary" id="mw-study-clock-submit" ${s.clockSolved ? 'disabled' : ''}>
                  ${s.clockSolved ? 'Hidden Safe Revealed!' : 'Set Mantel Clock'}
                </button>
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
          title: 'Room 4C — Concealed Wall Panel',
          html: `
            <div class="panel-stack">
              <div class="well" style="padding:18px; text-align:center;">
                <h3 style="margin-bottom:8px;">The Final Testament Safe is Hidden</h3>
                <p class="dossier-note">
                  Solve <strong>Team 2’s Fast Mantel Clock (4B)</strong> on the East desk to pop open the hidden mahogany wall panel and reveal the safe &amp; Decoder Card!
                </p>
              </div>
            </div>
          `,
        };
      }

      return {
        title: 'Room 4C — Final Testament Safe',
        html: `
          <div class="panel-stack">
            <div class="well panel-telemetry-readout">
              <div><span class="readout-cell-label">Entered Safe Code</span><span class="readout-cell-val mono" style="color:var(--amber); letter-spacing:0.2em;">${s.safeDigits.join(' ')}</span></div>
              <div><span class="readout-cell-label">Status</span><span class="readout-cell-val">${s.safeSolved ? 'ESCAPED!' : 'SEALED'}</span></div>
            </div>

            <div class="mw-safe-grid">
              ${mission.study.safeColumns
                .map(
                  (col) => `
                <div class="mw-safe-col">
                  <div class="mw-safe-col-title">${escapeHtml(col.label)}</div>
                  ${col.options
                    .map((opt) => {
                      const active = s.safeDigits[col.index] === opt.digit;
                      return `
                        <button type="button" class="mw-safe-opt ${active ? 'active' : ''}" data-mw-safe-col="${col.index}" data-mw-safe-digit="${opt.digit}" ${s.safeSolved ? 'disabled' : ''}>
                          <span class="mono">${opt.digit}</span>
                          <span>${escapeHtml(opt.label)}</span>
                        </button>`;
                    })
                    .join('')}
                </div>`,
                )
                .join('')}
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
              <span class="dossier-note">Enter the 4 proven answers from your investigation to recover the Signed Will &amp; Exit Key.</span>
              <button type="button" class="btn btn-primary" id="mw-safe-submit" ${s.safeSolved ? 'disabled' : ''}>
                ${s.safeSolved ? 'Will Recovered!' : 'Unlock Final Testament Safe'}
              </button>
            </div>
          </div>
        `,
      };
    }

    default:
      return { title: 'Vance Manor', html: '<p class="dossier-note">Nothing unusual here.</p>' };
  }
}

export function bindMidnightWillPanelEvents(root, { dispatchRoomAction }) {
  // Brass dial up/down buttons
  root.querySelectorAll('[data-mw-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({
        type: btn.getAttribute('data-mw-step'),
        index: Number(btn.getAttribute('data-mw-idx')),
        delta: Number(btn.getAttribute('data-mw-delta')),
      });
    });
  });

  // Quick-entry code forms
  const forms = [
    { id: '#mw-seating-form', input: '#mw-seating-input', type: 'FOYER_SEATING_SUBMIT' },
    { id: '#mw-cryptex-form', input: '#mw-cryptex-input', type: 'FOYER_CRYPTEX_SUBMIT' },
    { id: '#mw-scale-form', input: '#mw-scale-input', type: 'CONS_SCALE_SUBMIT' },
    { id: '#mw-blueprint-form', input: '#mw-blueprint-input', type: 'CONS_BLUEPRINT_SUBMIT' },
    { id: '#mw-alibi-form', input: '#mw-alibi-input', type: 'LIB_ALIBI_SUBMIT' },
    { id: '#mw-tox-form', input: '#mw-tox-input', type: 'LIB_TOX_SUBMIT' },
    { id: '#mw-ledger-form', input: '#mw-ledger-input', type: 'STUDY_LEDGER_SUBMIT' },
  ];

  for (const cfg of forms) {
    root.querySelector(cfg.id)?.addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = root.querySelector(cfg.input)?.value?.trim();
      dispatchRoomAction({ type: cfg.type, ...(raw ? { code: raw } : {}) });
    });
  }

  // Room 1C Clock
  root.querySelector('#mw-unlock-pendulum-btn')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'FOYER_UNLOCK_PENDULUM' });
  });
  root.querySelectorAll('[data-mw-clock]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({
        type: btn.getAttribute('data-mw-clock'),
        field: btn.getAttribute('data-mw-field'),
        delta: Number(btn.getAttribute('data-mw-delta')),
      });
    });
  });
  root.querySelector('#mw-foyer-clock-submit')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'FOYER_CLOCK_SUBMIT' });
  });

  // Room 2A Scale Jars
  root.querySelectorAll('[data-mw-jar]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({ type: 'CONS_WEIGH_JAR', jarId: btn.getAttribute('data-mw-jar') });
    });
  });

  // Room 2B Red-Filter Blueprint + Draggable Ruby Lens
  root.querySelector('#mw-toggle-red-filter')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'CONS_TOGGLE_RED_FILTER' });
  });
  const bpStage = root.querySelector('#mw-blueprint-stage');
  const rubyLens = root.querySelector('#mw-ruby-lens');
  if (bpStage && rubyLens) {
    const moveLens = (clientX, clientY) => {
      const rect = bpStage.getBoundingClientRect();
      const x = Math.max(20, Math.min(rect.width - 20, clientX - rect.left));
      const y = Math.max(20, Math.min(rect.height - 20, clientY - rect.top));
      rubyLens.style.left = `${x}px`;
      rubyLens.style.top = `${y}px`;
      rubyLens.classList.add('active');
    };
    bpStage.addEventListener('pointerdown', (e) => {
      if (bpStage.getAttribute('data-filter-on') === '1') return;
      moveLens(e.clientX, e.clientY);
    });
    bpStage.addEventListener('pointermove', (e) => {
      if (bpStage.getAttribute('data-filter-on') === '1') return;
      if (e.buttons === 1 || e.pointerType === 'mouse') {
        moveLens(e.clientX, e.clientY);
      }
    });
    bpStage.addEventListener('pointerleave', () => {
      rubyLens.classList.remove('active');
    });
  }

  // Room 2C Valves
  root.querySelectorAll('[data-mw-valve]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({
        type: 'CONS_VALVE_STEP',
        dir: btn.getAttribute('data-mw-valve'),
        delta: Number(btn.getAttribute('data-mw-delta')),
      });
    });
  });
  root.querySelector('#mw-valves-submit')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'CONS_VALVE_SUBMIT' });
  });

  // Room 3B Vials
  root.querySelectorAll('[data-mw-vial]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({ type: 'LIB_INSPECT_VIAL', vialId: btn.getAttribute('data-mw-vial') });
    });
  });

  // Room 3C Books
  root.querySelectorAll('[data-mw-book]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({ type: 'LIB_BOOK_PULL', bookId: btn.getAttribute('data-mw-book') });
    });
  });
  root.querySelector('#mw-books-reset')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'LIB_BOOK_RESET' });
  });
  root.querySelector('#mw-books-submit')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'LIB_BOOK_SUBMIT' });
  });

  // Room 4A UV Flashlight
  root.querySelector('#mw-toggle-uv')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'STUDY_TOGGLE_UV' });
  });

  // Room 4B Study Mantel Clock
  root.querySelector('#mw-study-clock-submit')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'STUDY_CLOCK_SUBMIT' });
  });

  // Room 4C Final Testament Safe
  root.querySelectorAll('[data-mw-safe-col]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({
        type: 'STUDY_SAFE_SET',
        colIndex: Number(btn.getAttribute('data-mw-safe-col')),
        digit: Number(btn.getAttribute('data-mw-safe-digit')),
      });
    });
  });
  root.querySelector('#mw-safe-submit')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'STUDY_SAFE_SUBMIT' });
  });
}
