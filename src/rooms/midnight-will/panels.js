/**
 * Tactile Victorian Mystery Inspection & Lock Panels for "The Midnight Will" — Single-Room Detective Case.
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
    /* ── AREA 1 (SW): DETECTIVE AREA ─────────────────────────────────────── */
    case 'det-crime-scene': {
      const read = Boolean(roomState.detective?.coronerRead);
      return {
        title: "Detective Area — Crime Scene Tea Tray & Coroner's Report",
        html: `
          <div class="panel-stack">
            <div class="mw-parchment">
              <div class="mw-kicker">CRIME SCENE OBSERVATION · 11:30 PM</div>
              <p class="mw-paper-note">${escapeHtml(mission.detective.crimeScene)}</p>
            </div>
            <div class="mw-parchment">
              <div class="mw-kicker">PRELIMINARY CORONER'S REPORT</div>
              <p style="font-size:15px; font-weight:700; color:#2b1e12; margin:6px 0;">
                “${escapeHtml(mission.detective.coronerReport)}”
              </p>
              <div style="margin-top:10px; display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                <button type="button" id="mw-read-coroner" class="btn btn-primary" ${read ? 'disabled' : ''}>
                  ${read ? "Logged to Case File ✓" : "Log Coroner's Report to Case File"}
                </button>
                <span class="dossier-note">Pick up the <strong>UV Flashlight</strong> right beside this tray (press <code>[U]</code> to toggle beam).</span>
              </div>
            </div>
          </div>
        `,
      };
    }

    case 'det-case-board': {
      const cleared = new Set(roomState.clearedSuspects || []);
      const pillars = roomState.pillars || {};
      const notebook = roomState.notebook || [];
      return {
        title: 'Detective Area — Case Board & Suspects',
        html: `
          <div class="panel-stack">
            <div class="mw-parchment">
              <div class="mw-kicker">4 CASE PILLARS (FINAL WILL SAFE VERDICT)</div>
              <div class="mw-valve-grid">
                <div class="mw-valve-card">
                  <div class="mw-kicker">WHO · KILLER</div>
                  <strong>${pillars.killer ? 'PROVEN ✓ (Dr. Croft)' : 'Unproven'}</strong>
                </div>
                <div class="mw-valve-card">
                  <div class="mw-kicker">HOW · POISON</div>
                  <strong>${pillars.poison ? 'PROVEN ✓ (Foxglove)' : 'Unproven'}</strong>
                </div>
                <div class="mw-valve-card">
                  <div class="mw-kicker">WHY · MOTIVE</div>
                  <strong>${pillars.motive ? 'PROVEN ✓ (Embezzlement)' : 'Unproven'}</strong>
                </div>
                <div class="mw-valve-card">
                  <div class="mw-kicker">WHERE · HIDING PLACE</div>
                  <strong>${pillars.hidingPlace ? 'PROVEN ✓ (Mantel Clock)' : 'Unproven'}</strong>
                </div>
              </div>
            </div>

            <div class="mw-parchment">
              <div class="mw-kicker">SUSPECT ALIBI BOARD</div>
              <table class="mw-paper-table">
                <thead><tr><th>#</th><th>Suspect</th><th>Role</th><th>Status</th></tr></thead>
                <tbody>
                  ${mission.suspects
                    .map((s) => {
                      const isCleared = cleared.has(s.id);
                      const statusText = isCleared
                        ? 'CLEARED ✓'
                        : pillars.killer && s.guilty
                          ? 'GUILTY — EXPOSED'
                          : 'Active Suspect';
                      return `
                        <tr>
                          <td class="mono"><strong>${s.digit}</strong></td>
                          <td><strong>${escapeHtml(s.name)}</strong></td>
                          <td>${escapeHtml(s.role)}</td>
                          <td><strong>${escapeHtml(statusText)}</strong></td>
                        </tr>`;
                    })
                    .join('')}
                </tbody>
              </table>
              <p class="mw-paper-note" style="margin-top:8px;">${escapeHtml(mission.detective.footmanStatement)}</p>
            </div>

            <div class="mw-parchment">
              <div class="mw-kicker">COLLECTED CLUES (${notebook.length})</div>
              <ul class="clue-bullet-list">
                ${notebook
                  .map((n) => `<li><strong>${escapeHtml(n.title)}:</strong> ${escapeHtml(n.text)}</li>`)
                  .join('')}
              </ul>
            </div>
          </div>
        `,
      };
    }

    case 'det-safe': {
      const det = roomState.detective;
      const unlockedCover = Boolean(roomState.study?.vialTaken);
      const safeOpen = Boolean(det.safeDoorOpen);
      const solved = Boolean(det.safeSolved);
      return {
        title: 'Detective Area — Final Will Safe (Verdict Dial)',
        html: `
          <div class="panel-stack">
            ${
              !unlockedCover
                ? `<div class="mw-brass-plaque">
                    <strong>BRASS SECURITY COVER LATCHED:</strong> Recover the hidden vial from the <strong>Study Mantel Clock</strong> first to release the Final Will Safe dial.
                  </div>`
                : `<div class="mw-brass-plaque">
                    <strong>SECURITY COVER RELEASED:</strong> Dial all 4 Case Pillars (WHO · HOW · WHY · WHERE) and spin the wheel to open the safe.
                  </div>`
            }
            <div class="mw-lock-well">
              <div class="mw-safe-grid">
                ${mission.detective.safeColumns
                  .map(
                    (col) => `
                  <div class="mw-safe-col">
                    <div class="mw-kicker">${escapeHtml(col.label)}</div>
                    ${col.options
                      .map((opt) => {
                        const selected = Number(det.safeDigits[col.index]) === opt.digit;
                        return `
                          <button
                            type="button"
                            class="mw-safe-opt ${selected ? 'is-selected' : ''}"
                            data-mw-safe-col="${col.index}"
                            data-mw-safe-digit="${opt.digit}"
                            ${safeOpen ? 'disabled' : ''}
                          >
                            <span class="mono">${opt.digit}</span> ${escapeHtml(opt.label)}
                          </button>`;
                      })
                      .join('')}
                  </div>`,
                  )
                  .join('')}
              </div>

              <div style="margin-top:12px; display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
                <div class="mono" style="font-size:15px;">Selected Code: <strong>${escapeHtml(det.safeDigits.join(''))}</strong></div>
                <button
                  type="button"
                  id="mw-case-safe-submit"
                  class="btn btn-primary"
                  ${safeOpen || !unlockedCover ? 'disabled' : ''}
                >
                  ${safeOpen ? 'Safe Opened (2314) ✓' : 'Spin Safe Wheel'}
                </button>
              </div>
            </div>

            ${
              safeOpen
                ? `<div class="mw-reward-banner">
                    <strong>FINAL WILL SAFE OPEN!</strong> Verdict <code>2314</code> confirmed — Lord Vance’s Signed Will &amp; Exit Key rests inside.
                    <div style="margin-top:10px;">
                      <button type="button" id="mw-case-grab-will" class="btn btn-primary" ${solved ? 'disabled' : ''}>
                        ${solved ? 'Case Closed ✓' : 'Grab Signed Will & Close Case'}
                      </button>
                    </div>
                  </div>`
                : ''
            }
          </div>
        `,
      };
    }

    /* ── AREA 2 (NW): GREENHOUSE ─────────────────────────────────────────── */
    case 'gh-clipboard': {
      return {
        title: "Greenhouse — Vance's Experiment Clipboard",
        html: `
          <div class="panel-stack">
            <div class="mw-parchment">
              <div class="mw-kicker">BOTANICAL SPECIMEN INVENTORY · EXPECTED WEIGHTS</div>
              <table class="mw-paper-table">
                <thead><tr><th>Specimen</th><th>Expected Weight</th><th>Planter Location</th></tr></thead>
                <tbody>
                  ${mission.greenhouse.jars
                    .map(
                      (j) => `
                    <tr>
                      <td><strong>${escapeHtml(j.name)}</strong></td>
                      <td class="mono">${j.expected} g</td>
                      <td>${escapeHtml(j.spot)}</td>
                    </tr>`,
                    )
                    .join('')}
                </tbody>
              </table>
              <p class="mw-paper-note">
                Pick up each glowing jar in the Greenhouse and weigh it on the <strong>Brass Balance Scale</strong>.
                <br/>Cabinet Formula: <code>Missing Grams = Expected Weight − Actual Scale Weight</code> (order: Foxglove, Hemlock, Belladonna).
              </p>
            </div>
          </div>
        `,
      };
    }

    case 'gh-scale': {
      const gh = roomState.greenhouse;
      const weighed = new Set(gh.jarsWeighed || []);
      return {
        title: 'Greenhouse — Brass Balance Scale & Experiment Cabinet',
        html: `
          <div class="panel-stack">
            <div class="mw-parchment">
              <div class="mw-kicker">BALANCE SCALE READINGS</div>
              <table class="mw-paper-table">
                <thead><tr><th>Plant Jar</th><th>Expected</th><th>Actual Scale</th><th>Missing</th></tr></thead>
                <tbody>
                  ${mission.greenhouse.jars
                    .map((j) => {
                      const isWeighed = weighed.has(j.id);
                      return `
                        <tr>
                          <td><strong>${escapeHtml(j.name)}</strong></td>
                          <td class="mono">${j.expected} g</td>
                          <td class="mono">${isWeighed ? `${j.actual} g` : 'Weigh in 3D'}</td>
                          <td class="mono"><strong>${isWeighed ? `${j.diff} g` : '—'}</strong></td>
                        </tr>`;
                    })
                    .join('')}
                </tbody>
              </table>
              <p class="mw-paper-note">Carry a plant jar here and press <code>[E]</code> to weigh it directly on the Brass Balance Scale.</p>
            </div>

            <div class="mw-lock-well">
              <div class="mw-brass-plaque">EXPERIMENT CABINET · 3-DIGIT MISSING GRAMS LOCK</div>
              ${renderBrassDialBank({
                values: gh.cabinetDials,
                stepAction: 'GH_CABINET_STEP',
                formId: 'mw-gh-cabinet-form',
                inputId: 'mw-gh-cabinet-input',
                placeholder: '3 digits (e.g. 485)',
                maxLen: 3,
                solved: Boolean(gh.cabinetSolved),
                submitLabel: 'Unlock Experiment Cabinet',
                solvedLabel: 'Cabinet Unlocked ✓',
              })}
            </div>

            ${
              gh.cabinetSolved
                ? `<div class="mw-reward-banner">
                    <strong>EXPERIMENT CABINET OPENED!</strong>
                    <ul class="clue-bullet-list" style="margin-top:6px;">
                      <li><strong>Twist Note:</strong> ${escapeHtml(mission.greenhouse.twistNote)}</li>
                      <li><strong>Gardener's Log:</strong> ${escapeHtml(mission.greenhouse.gardenerLog)}</li>
                      <li><strong>Torn Letter Half #1:</strong> “${escapeHtml(mission.greenhouse.letterHalf1)}”</li>
                    </ul>
                  </div>`
                : ''
            }
          </div>
        `,
      };
    }

    /* ── AREA 3 (NE): KITCHEN ────────────────────────────────────────────── */
    case 'kit-counter': {
      const scanned = Boolean(roomState.kitchen?.counterScanned);
      return {
        title: 'Kitchen — Scrubbed Counter & Porcelain Sink',
        html: `
          <div class="panel-stack">
            ${
              scanned
                ? `<div class="mw-parchment mw-uv-lit">
                    <div class="mw-kicker">UV FLUORESCENCE SCAN · TRACE DETECTED</div>
                    <p class="mw-uv-reveal">${escapeHtml(mission.kitchen.residueTrail)}</p>
                    <p class="mw-paper-note" style="margin-top:8px;">
                      Follow the trail east to the <strong>4 Unmarked Bottles</strong> on the rack, then test each bottle on the <strong>Kitchen Stove</strong>.
                    </p>
                  </div>`
                : `<div class="mw-parchment">
                    <div class="mw-kicker">NORMAL LIGHT INSPECTION</div>
                    <p class="mw-paper-note">
                      Someone hurriedly scrubbed this butcher-block counter and porcelain sink. Under ordinary light nothing stands out.
                    </p>
                    <p class="mw-paper-note" style="margin-top:6px;">
                      Hold the <strong>UV Flashlight</strong> (from the Detective Area), press <code>[U]</code> to turn the UV beam ON, then press <code>[E]</code> here or click below.
                    </p>
                    <div style="margin-top:10px;">
                      <button type="button" id="mw-kit-scan-counter" class="btn btn-primary">Scan Counter with UV Beam</button>
                    </div>
                  </div>`
            }
          </div>
        `,
      };
    }

    case 'kit-stove': {
      const tested = new Set(roomState.kitchen?.testedBottles || []);
      return {
        title: 'Kitchen — Cast-Iron Stove & Testing Pan',
        html: `
          <div class="panel-stack">
            <div class="mw-parchment">
              <div class="mw-kicker">STOVE BREW REACTION LOG</div>
              <table class="mw-paper-table">
                <thead><tr><th>Bottle</th><th>Reaction When Heated</th><th>Base Stamp</th></tr></thead>
                <tbody>
                  ${mission.kitchen.bottles
                    .map((b) => {
                      const done = tested.has(b.id);
                      return `
                        <tr>
                          <td><strong>${escapeHtml(b.label)}</strong></td>
                          <td>${done ? escapeHtml(b.reaction) : '<em>Not yet tested — carry bottle here &amp; press [E]</em>'}</td>
                          <td class="mono"><strong>${done ? escapeHtml(b.baseCode) : '—'}</strong></td>
                        </tr>`;
                    })
                    .join('')}
                </tbody>
              </table>
              <p class="mw-paper-note">
                Pick up each of the 4 unmarked bottles from the East rack and press <code>[E]</code> at this stove to heat a drop, then compare the reactions against the <strong>Coroner's Report</strong>.
              </p>
            </div>
          </div>
        `,
      };
    }

    case 'kit-pantry': {
      const kit = roomState.kitchen;
      return {
        title: 'Kitchen — Pantry Lockbox',
        html: `
          <div class="panel-stack">
            <div class="mw-lock-well">
              <div class="mw-brass-plaque">PANTRY LOCKBOX · SLOT MATCHING BOTTLE OR ENTER 4-LETTER BASE STAMP</div>
              <p class="dossier-note" style="margin-bottom:8px;">
                Carry the bottle whose stove reaction matches the Coroner's Report here and press <code>[E]</code>, or dial its 4-letter base code below.
              </p>
              ${renderBrassDialBank({
                values: kit.pantryDials,
                stepAction: 'KIT_PANTRY_STEP',
                formId: 'mw-kit-pantry-form',
                inputId: 'mw-kit-pantry-input',
                placeholder: '4 letters (e.g. DIGI)',
                maxLen: 4,
                solved: Boolean(kit.pantrySolved),
                submitLabel: 'Unlock Pantry Lockbox',
                solvedLabel: 'Pantry Unlocked ✓',
              })}
            </div>

            ${
              kit.pantrySolved
                ? `<div class="mw-reward-banner">
                    <strong>POISON PROVEN — FOXGLOVE EXTRACT (DIGITALIS)!</strong>
                    <ul class="clue-bullet-list" style="margin-top:6px;">
                      <li><strong>Kitchen &amp; Tea Log:</strong> ${escapeHtml(mission.kitchen.teaLog)}</li>
                      <li><strong>Study Matchbook &amp; Ash:</strong> ${escapeHtml(mission.kitchen.matchbook)}</li>
                    </ul>
                  </div>`
                : ''
            }
          </div>
        `,
      };
    }

    /* ── AREA 4 (SE): STUDY & FIREPLACE ──────────────────────────────────── */
    case 'study-desk': {
      const st = roomState.study;
      const hasHalf1 = Boolean(roomState.greenhouse?.cabinetSolved);
      return {
        title: 'Study — Mahogany Desk & Brass Strongbox',
        html: `
          <div class="panel-stack">
            <div class="mw-parchment ${st.uvActive ? 'mw-uv-lit' : ''}">
              <div class="mw-kicker">TORN MOTIVE LETTER</div>
              <p class="mw-paper-note">
                <strong>Half #1 (Greenhouse):</strong>
                ${hasHalf1 ? `“${escapeHtml(mission.greenhouse.letterHalf1)}”` : '<em>Not yet recovered from the Greenhouse Experiment Cabinet.</em>'}
              </p>
              <p class="mw-paper-note" style="margin-top:6px;">
                <strong>Half #2 (Fireplace):</strong>
                ${
                  st.letterAssembled
                    ? `“${escapeHtml(mission.study.letterHalf2)}”`
                    : st.letter2Rescued
                      ? '<em>Rescued! Lay it on the desk below or press [E] while holding it.</em>'
                      : '<em>Still smoldering in the Stone Fireplace — use the Brass Fireplace Tongs to rescue it.</em>'
                }
              </p>
              <div style="margin-top:10px; display:flex; gap:8px; flex-wrap:wrap;">
                ${
                  st.letter2Rescued && !st.letterAssembled
                    ? `<button type="button" id="mw-study-assemble-btn" class="btn btn-primary">Lay Letter Half #2 on Desk</button>`
                    : ''
                }
                <button type="button" id="mw-study-uv-btn" class="btn">
                  ${st.uvActive ? 'Turn Off Desk UV Light' : 'Shine UV Light on Desk'}
                </button>
              </div>
              ${
                st.uvActive
                  ? `<p class="mw-uv-reveal" style="margin-top:10px;">UV INK REVEALED: ${escapeHtml(mission.study.uvText)}</p>`
                  : ''
              }
            </div>

            <div class="mw-lock-well">
              <div class="mw-brass-plaque">STUDY STRONGBOX · 4-DIGIT ACCOUNT NUMBER</div>
              ${renderBrassDialBank({
                values: st.strongboxDials,
                stepAction: 'STUDY_STRONGBOX_STEP',
                formId: 'mw-study-strongbox-form',
                inputId: 'mw-study-strongbox-input',
                placeholder: '4 digits (e.g. 8841)',
                maxLen: 4,
                solved: Boolean(st.strongboxSolved),
                submitLabel: 'Unlock Study Strongbox',
                solvedLabel: 'Strongbox Unlocked ✓',
              })}
            </div>

            ${
              st.strongboxSolved
                ? `<div class="mw-reward-banner">
                    <strong>MOTIVE PROVEN — $250,000 EMBEZZLEMENT!</strong>
                    <p style="margin-top:6px;"><strong>Clockmaker's Tag:</strong> “${escapeHtml(mission.study.clockTag)}”</p>
                  </div>`
                : ''
            }
          </div>
        `,
      };
    }

    case 'study-clock': {
      const st = roomState.study;
      return {
        title: 'Study — Fast Mantel Clock & Hidden Compartment',
        html: `
          <div class="panel-stack">
            <div class="panel-split">
              <div style="display:flex; flex-direction:column; align-items:center; gap:8px;">
                ${renderAnalogClockSvg(st.mantelHour, st.mantelMinute, '#d9534f', 'Fast Mantel Clock')}
                <div class="mono" style="font-size:18px; font-weight:700;">${escapeHtml(formatClock(st.mantelHour, st.mantelMinute))}</div>
              </div>
              <div class="mw-lock-well">
                <div class="mw-brass-plaque">SET CLOCK HANDS</div>
                <p class="dossier-note" style="margin-bottom:10px;">
                  Combine Lord Vance’s <strong>nightly tea time</strong> (Kitchen &amp; Tea Log) with the <strong>Clockmaker’s Tag</strong> (Study Strongbox).
                </p>
                <div class="mw-clock-controls">
                  <button type="button" class="btn" data-mw-clock="study" data-field="hour" data-delta="-1" ${st.clockSolved ? 'disabled' : ''}>-1 Hr</button>
                  <button type="button" class="btn" data-mw-clock="study" data-field="hour" data-delta="1" ${st.clockSolved ? 'disabled' : ''}>+1 Hr</button>
                  <button type="button" class="btn" data-mw-clock="study" data-field="minute" data-delta="-5" ${st.clockSolved ? 'disabled' : ''}>-5 Min</button>
                  <button type="button" class="btn" data-mw-clock="study" data-field="minute" data-delta="5" ${st.clockSolved ? 'disabled' : ''}>+5 Min</button>
                </div>
                <div style="margin-top:12px;">
                  <button type="button" id="mw-study-clock-submit" class="btn btn-primary" ${st.clockSolved ? 'disabled' : ''}>
                    ${st.clockSolved ? 'Hidden Compartment Open ✓' : 'Check Clock Time'}
                  </button>
                </div>
              </div>
            </div>

            ${
              st.clockSolved
                ? `<div class="mw-reward-banner">
                    <strong>HIDDEN COMPARTMENT POPPED OPEN!</strong>
                    <p style="margin-top:6px;">${escapeHtml(mission.study.vialEngraving)}</p>
                    <div style="margin-top:10px;">
                      <button type="button" id="mw-study-take-vial" class="btn btn-primary" ${st.vialTaken ? 'disabled' : ''}>
                        ${st.vialTaken ? 'Vial Recovered · Safe Cover Released ✓' : 'Take Empty Foxglove Vial ("J.C.")'}
                      </button>
                    </div>
                  </div>`
                : ''
            }
          </div>
        `,
      };
    }

    default:
      return {
        title: 'Vance Manor Hall Inspection',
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

  bindCodeForm('mw-gh-cabinet-form', 'mw-gh-cabinet-input', 'GH_CABINET_SUBMIT');
  bindCodeForm('mw-kit-pantry-form', 'mw-kit-pantry-input', 'KIT_PANTRY_SUBMIT');
  bindCodeForm('mw-study-strongbox-form', 'mw-study-strongbox-input', 'STUDY_STRONGBOX_SUBMIT');

  container.querySelector('#mw-read-coroner')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'DET_READ_CORONER' });
  });

  container.querySelector('#mw-kit-scan-counter')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'KIT_SCAN_COUNTER' });
  });

  container.querySelector('#mw-study-assemble-btn')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'STUDY_ASSEMBLE_LETTER' });
  });

  container.querySelector('#mw-study-uv-btn')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'STUDY_TOGGLE_UV' });
  });

  container.querySelectorAll('[data-mw-clock]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({
        type: 'STUDY_CLOCK_ADJUST',
        field: btn.getAttribute('data-field'),
        delta: Number(btn.getAttribute('data-delta')),
      });
    });
  });

  container.querySelector('#mw-study-clock-submit')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'STUDY_CLOCK_SUBMIT' });
  });

  container.querySelector('#mw-study-take-vial')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'STUDY_TAKE_VIAL' });
  });

  container.querySelectorAll('[data-mw-safe-col]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({
        type: 'CASE_SAFE_SET',
        index: Number(btn.getAttribute('data-mw-safe-col')),
        digit: Number(btn.getAttribute('data-mw-safe-digit')),
      });
    });
  });

  container.querySelector('#mw-case-safe-submit')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'CASE_SAFE_SUBMIT' });
  });

  container.querySelector('#mw-case-grab-will')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'CASE_GRAB_WILL' });
  });
}
