/**
 * Interactive 3D Station Puzzle Modals & Event Bindings for all 6 Helios-9 rooms.
 */

import { LAUNCH_PADS } from '../../engine3d/stationMap.js';
import { escapeHtml } from '../../ui/dom.js';
import {
  BLOOM_COLORS,
  computeSignalClarity,
  FUSE_COLORS,
  LIGHT_LEVELS,
  PLANTS,
  STAR_GRID_SIZE,
  WARMTH_LEVELS,
  WATER_LEVELS,
} from './generator.js';
import { areAllLaunchPadsLit, POD_PAD_WINDOW_MS } from './state.js';

function colorMeta(id) {
  return FUSE_COLORS.find((c) => c.id === id) || { id: '', label: 'Empty', cls: 'fuse-empty', hex: '#1e2833' };
}

function bloomMeta(id) {
  return BLOOM_COLORS.find((c) => c.id === id) || { id, label: id, hex: '#8899aa' };
}

function radioWaveSvg(freq, clarity) {
  const w = 380;
  const h = 110;
  const mid = h / 2;
  const noiseAmp = Math.max(0, (100 - clarity) * 0.24);
  const cycles = 2.2 + ((freq - 88) / 20) * 3.5;
  let d = '';
  for (let x = 0; x <= w; x += 4) {
    const clean = Math.sin((x / w) * Math.PI * 2 * cycles) * 26;
    const jitter =
      noiseAmp > 0.4
        ? (Math.sin(x * 0.43 + freq * 7) * 0.6 + Math.cos(x * 0.91 + freq * 3) * 0.4) * noiseAmp
        : 0;
    const y = Math.max(6, Math.min(h - 6, mid - clean + jitter));
    d += x === 0 ? `M${x},${y.toFixed(1)}` : ` L${x},${y.toFixed(1)}`;
  }
  return d;
}

export function renderSpaceStationPanel(hotspotId, roomState, mission) {
  switch (hotspotId) {
    // =====================================================
    // ROOM 1: POWER ROOM
    // =====================================================
    case 'power-poster': {
      const solved = roomState.power.logSolved;
      const wallClues = mission.power.wallClues;
      return {
        title: 'Room 1A — Torn Maintenance Log',
        html: `
          <div class="panel-stack">
            <div class="torn-poster-card">
              <div class="torn-poster-head">
                <span class="chip chip-amber">Wall Safety Poster</span>
                <span class="chip ${solved ? 'chip-teal' : 'chip-crimson'}">${solved ? 'Restored' : 'Corner Missing'}</span>
              </div>
              <div class="torn-poster-grid">
                <div class="panel-box" style="margin:0;">
                  <h3>Intact Wall Text</h3>
                  <ul class="clue-bullet-list">
                    ${wallClues.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}
                  </ul>
                </div>
                <div class="torn-scrap-box">
                  <h3>Missing Torn Corner</h3>
                  <p class="dossier-note">
                    ${
                      solved
                        ? mission.power.mechanicClues.map((c) => `• ${escapeHtml(c)}`).join('<br/>')
                        : 'Ask <strong>Mechanic (Yellow Suit)</strong> to read the 2 missing lines from their Torn Scrap!'
                    }
                  </p>
                </div>
              </div>
            </div>

            <div class="fuse-rack">
              ${[0, 1, 2, 3]
                .map((slot) => {
                  const cid = roomState.power.logOrder[slot];
                  const cm = colorMeta(cid);
                  return `
                    <div class="fuse-slot">
                      <span class="fuse-slot-label">SLOT ${slot + 1}</span>
                      <div class="wire-bar ${cm.cls}">${escapeHtml(cm.label)}</div>
                      <select id="power-log-sel-${slot}" class="select" data-power-log="${slot}" ${solved ? 'disabled' : ''} aria-label="Slot ${slot + 1}">
                        ${FUSE_COLORS.map(
                          (fc) => `<option value="${fc.id}" ${fc.id === cid ? 'selected' : ''}>${escapeHtml(fc.label)}</option>`,
                        ).join('')}
                      </select>
                    </div>`;
                })
                .join('')}
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <span class="chip ${solved ? 'chip-teal' : 'chip-amber'}">${solved ? 'Row 1 Locked on Grid!' : 'Set Slots 1 → 4'}</span>
              <button type="button" class="btn btn-primary" id="btn-power-log-submit" ${solved ? 'disabled' : ''}>
                ${solved ? 'Log Restored' : 'Save Row 1 Order'}
              </button>
            </div>
          </div>
        `,
      };
    }

    case 'power-grid': {
      const solved = roomState.power.gridSolved;
      const diagMap = new Map();
      mission.power.diagCells.forEach(([r, c], idx) => {
        diagMap.set(`${r},${c}`, idx + 1);
      });

      return {
        title: 'Room 1B — 4×4 Fuse Grid',
        html: `
          <div class="panel-stack">
            <p class="dossier-note">
              Fill every row and column with <strong>Red, Blue, Green, Yellow</strong> once each (tap a slot to cycle colours).
              Solve the <strong>Torn Log Poster</strong> to auto-fill Row 1!
            </p>

            <div class="power-grid-layout">
              <div class="fuse-latin-grid">
                ${roomState.power.grid
                  .map((row, r) =>
                    row
                      .map((cell, c) => {
                        const cm = colorMeta(cell);
                        const locked = roomState.power.lockedCells[r][c];
                        const diagStep = diagMap.get(`${r},${c}`);
                        return `
                          <button type="button"
                            class="latin-cell ${cm.cls} ${locked ? 'locked' : ''} ${diagStep ? 'diag' : ''}"
                            data-grid-cell="${r},${c}"
                            ${locked || solved ? 'disabled' : ''}
                            title="Row ${r + 1}, Col ${c + 1}${diagStep ? ` (Diagonal #${diagStep})` : ''}">
                            <span>${escapeHtml(cm.label)}</span>
                            ${diagStep ? `<span class="diag-badge">${diagStep}</span>` : ''}
                            ${locked ? `<span class="lock-dot" aria-hidden="true">●</span>` : ''}
                          </button>`;
                      })
                      .join(''),
                  )
                  .join('')}
              </div>

              <div class="panel-box" style="margin:0;">
                <h3>Colour → Number Key</h3>
                <p class="dossier-note">Read the 3 glowing diagonal slots (<strong>1 → 2 → 3</strong>) for the Breaker Sequence:</p>
                <div class="color-digit-key">
                  ${FUSE_COLORS.map(
                    (fc) => `
                    <div class="key-badge-row">
                      <span class="clue-pill ${fc.cls}">${escapeHtml(fc.label)}</span>
                      <strong class="mono">= ${mission.power.colorToDigit[fc.id]}</strong>
                    </div>`,
                  ).join('')}
                </div>
                <div class="well" style="padding:8px 10px;">
                  <span class="readout-cell-label">Breaker Order</span>
                  <strong class="mono" style="font-size:16px; color:${solved ? 'var(--teal)' : 'var(--text-muted)'};">
                    ${solved ? mission.power.breakerSequence.join(' → ') : '? → ? → ?'}
                  </strong>
                </div>
              </div>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <span class="chip ${solved ? 'chip-teal' : 'chip-amber'}">${solved ? 'Grid Balanced!' : 'Tap Slots to Cycle Colour'}</span>
              <button type="button" class="btn btn-primary" id="btn-power-grid-submit" ${solved ? 'disabled' : ''}>
                ${solved ? 'Grid Verified' : 'Verify Fuse Grid'}
              </button>
            </div>
          </div>
        `,
      };
    }

    case 'power-breakers': {
      const solved = roomState.power.breakersSolved;
      const seq = roomState.power.pressedBreakers;
      return {
        title: 'Room 1C — Breaker Sequence',
        html: `
          <div class="panel-stack">
            <div class="well panel-telemetry-readout">
              <div><span class="readout-cell-label">Entered Sequence</span><span class="readout-cell-val">${seq.length ? seq.join(' → ') : '—'}</span></div>
              <div><span class="readout-cell-label">Master Switch</span><span class="readout-cell-val">${escapeHtml(roomState.power.masterSwitch)}</span></div>
              <div><span class="readout-cell-label">Exit Airlock</span><span class="readout-cell-val">${solved ? 'OPEN' : 'LOCKED'}</span></div>
            </div>
            <p class="dossier-note">
              Press the 3 breaker levers in the exact <strong>3-digit order</strong> from the Fuse Grid diagonal, then ask <strong>Key Master</strong> for the Master Override switch.
            </p>
            <div class="breaker-bank">
              ${[1, 2, 3, 4]
                .map((d) => {
                  const stepIdx = seq.indexOf(d);
                  const active = stepIdx !== -1;
                  return `
                    <button type="button" class="logic-switch-btn ${active ? 'on' : ''}" data-breaker-digit="${d}" ${solved || active ? 'disabled' : ''}>
                      <span>BREAKER ${d}</span>
                      <strong class="mono">${active ? `STEP #${stepIdx + 1}` : 'PRESS'}</strong>
                    </button>`;
                })
                .join('')}
            </div>

            <div class="panel-box" style="flex-direction:row; justify-content:space-between; align-items:center;">
              <div>
                <strong>Master Override Switch</strong>
                <div class="dossier-note">Ask Key Master (Red Suit) for UP or DOWN</div>
              </div>
              <button type="button" class="rocker-switch ${roomState.power.masterSwitch === 'UP' ? 'up' : ''}" id="btn-power-master" ${solved ? 'disabled' : ''}>
                ${escapeHtml(roomState.power.masterSwitch)}
              </button>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <button type="button" class="btn btn-sm" id="btn-power-breaker-reset" ${solved ? 'disabled' : ''}>Reset Sequence</button>
              <button type="button" class="btn btn-primary" id="btn-power-breakers-submit" ${solved ? 'disabled' : ''}>
                ${solved ? 'Power Restored!' : 'Engage Breakers'}
              </button>
            </div>
          </div>
        `,
      };
    }

    // =====================================================
    // ROOM 2: RADIO ROOM
    // =====================================================
    case 'radio-tuner': {
      const solved = roomState.radio.tunerSolved;
      const freq = roomState.radio.freq;
      const clarity = computeSignalClarity(freq, mission.radio.targetFreq, mission.radio.decoyFreq);
      const pathD = radioWaveSvg(freq, clarity);
      return {
        title: 'Room 2A — Static Hunt',
        html: `
          <div class="panel-stack">
            <div class="well panel-telemetry-readout">
              <div><span class="readout-cell-label">Frequency</span><span class="readout-cell-val" id="radio-freq-readout">${freq.toFixed(1)} MHz</span></div>
              <div><span class="readout-cell-label">Signal Clarity</span><span class="readout-cell-val" id="radio-clarity-readout">${clarity}%</span></div>
              <div><span class="readout-cell-label">Status</span><span class="readout-cell-val">${solved ? 'LOCKED' : 'STATIC'}</span></div>
            </div>
            <p class="dossier-note">
              Sweep the dial to find the <strong>100% crystal-clear signal</strong> (watch out for the weak ~60% echo decoy!).
            </p>
            <div class="scope-screen">
              <svg viewBox="0 0 380 110" xmlns="http://www.w3.org/2000/svg">
                <line x1="0" y1="55" x2="380" y2="55" stroke="#1b2a36" stroke-width="1"/>
                <path id="radio-live-wave" d="${pathD}" fill="none" stroke="${clarity === 100 ? '#2ec47a' : '#3b9eff'}" stroke-width="2.6"/>
              </svg>
            </div>
            <div class="clarity-meter-track">
              <div id="radio-clarity-fill" class="clarity-meter-fill" style="width:${clarity}%; background:${clarity === 100 ? 'var(--teal)' : clarity >= 55 ? 'var(--amber)' : '#3b9eff'};"></div>
            </div>
            <div class="slider-row">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <button type="button" class="btn btn-sm" id="btn-radio-freq-down" ${solved ? 'disabled' : ''}>−0.5 MHz</button>
                <span class="mono" style="font-size:12px; color:var(--text-secondary);">88.0 – 108.0 MHz</span>
                <button type="button" class="btn btn-sm" id="btn-radio-freq-up" ${solved ? 'disabled' : ''}>+0.5 MHz</button>
              </div>
              <input id="radio-freq-slider" type="range" class="hw-slider" min="88" max="108" step="0.5" value="${freq}" ${solved ? 'disabled' : ''}/>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span class="chip ${solved ? 'chip-teal' : 'chip-amber'}">${solved ? `Locked: ${mission.radio.targetFreq.toFixed(1)} MHz` : 'Reach 100% Clarity'}</span>
              <button type="button" class="btn btn-primary" id="btn-radio-lock" ${solved ? 'disabled' : ''}>
                ${solved ? 'Signal Locked' : 'Lock Frequency'}
              </button>
            </div>
          </div>
        `,
      };
    }

    case 'radio-decoder': {
      const tunerDone = roomState.radio.tunerSolved;
      const solved = roomState.radio.decoderSolved;
      return {
        title: 'Room 2B — Garbled Message',
        html: `
          <div class="panel-stack">
            ${
              !tunerDone
                ? `<div class="well" style="padding:14px;">First tune out the static at the <strong>Static Receiver</strong> to capture the message clearly!</div>`
                : `
              <div class="well panel-telemetry-readout">
                <div><span class="readout-cell-label">Locked Frequency</span><span class="readout-cell-val">${mission.radio.targetFreq.toFixed(1)} MHz</span></div>
                <div><span class="readout-cell-label">Captured Text</span><span class="readout-cell-val" style="color:var(--amber);">${escapeHtml(mission.radio.garbledText)}</span></div>
              </div>
              <p class="dossier-note">
                Tell <strong>Radio Helper (Blue Suit)</strong> you locked onto <strong>${mission.radio.targetFreq.toFixed(1)} MHz</strong> so they can give you the scramble rule for that band.
              </p>
              <form id="radio-decode-form" class="panel-box">
                <label class="config-label" for="radio-decode-input">Decoded Station Landmark</label>
                <input id="radio-decode-input" class="input mono" maxlength="28" placeholder="e.g. NORTH DOME" value="${solved ? escapeHtml(mission.radio.landmark) : ''}" ${solved ? 'disabled' : ''} required/>
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <span class="chip ${solved ? 'chip-teal' : 'chip-amber'}">${solved ? `Landmark: ${mission.radio.landmark}` : 'Awaiting Decode'}</span>
                  <button type="submit" class="btn btn-primary" ${solved ? 'disabled' : ''}>
                    ${solved ? 'Decoded!' : 'Confirm Landmark'}
                  </button>
                </div>
              </form>`
            }
          </div>
        `,
      };
    }

    case 'radio-map': {
      const solved = roomState.radio.mapSolved;
      const decoderDone = roomState.radio.decoderSolved;
      const posts = mission.radio.posts;
      const cellSize = 54;
      const pad = 26;
      const svgSize = pad + cellSize * 6 + 12;

      const dirArrows = [
        { key: 'N', label: '↑ North', dx: 0, dy: -1 },
        { key: 'NE', label: '↗ North-East', dx: 1, dy: -1 },
        { key: 'E', label: '→ East', dx: 1, dy: 0 },
        { key: 'SE', label: '↘ South-East', dx: 1, dy: 1 },
        { key: 'S', label: '↓ South', dx: 0, dy: 1 },
        { key: 'SW', label: '↙ South-West', dx: -1, dy: 1 },
        { key: 'W', label: '← West', dx: -1, dy: 0 },
        { key: 'NW', label: '↖ North-West', dx: -1, dy: -1 },
      ];

      const raySvg = (post, color, dx, dy) => {
        const x1 = pad + (post.col - 0.5) * cellSize;
        const y1 = pad + (post.row - 0.5) * cellSize;
        const x2 = x1 + dx * cellSize * 7;
        const y2 = y1 + dy * cellSize * 7;
        return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="2.5" stroke-dasharray="5 3" pointer-events="none"/>`;
      };

      const cellButtons = [];
      for (let r = 1; r <= 6; r++) {
        for (let c = 1; c <= 6; c++) {
          const x = pad + (c - 1) * cellSize;
          const y = pad + (r - 1) * cellSize;
          const chCode = mission.radio.cellChannels[`${c},${r}`];
          const isSolvedCell = solved && c === mission.radio.targetCoord.col && r === mission.radio.targetCoord.row;
          cellButtons.push(`
            <g class="tri-cell" data-map-cell="${c},${r}" data-map-ch="${escapeHtml(chCode)}" tabindex="0" role="button" aria-label="Col ${c} Row ${r} ${escapeHtml(chCode)}">
              <rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" fill="${isSolvedCell ? 'rgba(46,196,122,0.28)' : 'rgba(13,20,28,0.85)'}" stroke="#243547" stroke-width="1"/>
              <text x="${x + cellSize / 2}" y="${y + 20}" text-anchor="middle" fill="#6b8cae" font-family="IBM Plex Mono, monospace" font-size="9">${c},${r}</text>
              <text x="${x + cellSize / 2}" y="${y + 37}" text-anchor="middle" fill="${isSolvedCell ? '#2ec47a' : '#dce8f5'}" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="700">${escapeHtml(chCode)}</text>
            </g>`);
        }
      }

      const ql = mission.radio.quadrantLandmarks;
      return {
        title: 'Room 2C — Signal Triangulation',
        html: `
          <div class="panel-stack">
            <p class="dossier-note">
              Plot the 3 true bearings to find where they cross inside <strong>${decoderDone ? escapeHtml(mission.radio.landmark) : 'the decoded landmark'}</strong>:
              <br/>• <strong>Post Alpha (3D Wall):</strong> Col ${posts.alpha.col}, Row ${posts.alpha.row} → ${escapeHtml(posts.alpha.dirLabel)}
              <br/>• <strong>Post Beta (Plant Keeper):</strong> Col ${posts.beta.col}, Row ${posts.beta.row} · <strong>Post Gamma (Star Watcher):</strong> Col ${posts.gamma.col}, Row ${posts.gamma.row}
            </p>

            <div class="tri-controls-row">
              <button type="button" class="btn btn-sm ${roomState.radio.activeRays.alpha ? 'btn-teal' : ''}" data-radio-ray="alpha" ${solved ? 'disabled' : ''}>
                Alpha Ray (${roomState.radio.activeRays.alpha ? 'ON' : 'OFF'})
              </button>
              <label class="tri-dir-select">
                <span>Beta Ray:</span>
                <select id="radio-beta-dir" data-preserve-value class="select" ${solved ? 'disabled' : ''}>
                  <option value="">Off</option>
                  ${dirArrows.map((d) => `<option value="${d.dx},${d.dy}">${escapeHtml(d.label)}</option>`).join('')}
                </select>
              </label>
              <label class="tri-dir-select">
                <span>Gamma Ray:</span>
                <select id="radio-gamma-dir" data-preserve-value class="select" ${solved ? 'disabled' : ''}>
                  <option value="">Off</option>
                  ${dirArrows.map((d) => `<option value="${d.dx},${d.dy}">${escapeHtml(d.label)}</option>`).join('')}
                </select>
              </label>
            </div>

            <div class="tri-map-wrap">
              <svg id="radio-tri-svg" viewBox="0 0 ${svgSize} ${svgSize}" xmlns="http://www.w3.org/2000/svg">
                <defs><clipPath id="triGridClip"><rect x="${pad}" y="${pad}" width="${cellSize * 6}" height="${cellSize * 6}"/></clipPath></defs>
                ${cellButtons.join('')}
                <!-- Quadrant divider & landmark labels -->
                <line x1="${pad + cellSize * 3}" y1="${pad}" x2="${pad + cellSize * 3}" y2="${pad + cellSize * 6}" stroke="#e8a435" stroke-opacity="0.45" stroke-width="1.5" pointer-events="none"/>
                <line x1="${pad}" y1="${pad + cellSize * 3}" x2="${pad + cellSize * 6}" y2="${pad + cellSize * 3}" stroke="#e8a435" stroke-opacity="0.45" stroke-width="1.5" pointer-events="none"/>
                <text x="${pad + 6}" y="${pad + 12}" fill="#e8a435" font-size="9" font-family="IBM Plex Mono" pointer-events="none">${escapeHtml(ql.NW)}</text>
                <text x="${pad + cellSize * 6 - 6}" y="${pad + 12}" text-anchor="end" fill="#e8a435" font-size="9" font-family="IBM Plex Mono" pointer-events="none">${escapeHtml(ql.NE)}</text>
                <text x="${pad + 6}" y="${pad + cellSize * 6 - 5}" fill="#e8a435" font-size="9" font-family="IBM Plex Mono" pointer-events="none">${escapeHtml(ql.SW)}</text>
                <text x="${pad + cellSize * 6 - 6}" y="${pad + cellSize * 6 - 5}" text-anchor="end" fill="#e8a435" font-size="9" font-family="IBM Plex Mono" pointer-events="none">${escapeHtml(ql.SE)}</text>
                <g clip-path="url(#triGridClip)" pointer-events="none">
                  ${roomState.radio.activeRays.alpha ? raySvg(posts.alpha, '#3b9eff', posts.alpha.dx, posts.alpha.dy) : ''}
                  ${solved ? raySvg(posts.beta, '#2ec47a', posts.beta.dx, posts.beta.dy) : '<line id="radio-beta-line" x1="0" y1="0" x2="0" y2="0" stroke="#2ec47a" stroke-width="2.5" stroke-dasharray="5 3" visibility="hidden"/>'}
                  ${solved ? raySvg(posts.gamma, '#26c6da', posts.gamma.dx, posts.gamma.dy) : '<line id="radio-gamma-line" x1="0" y1="0" x2="0" y2="0" stroke="#26c6da" stroke-width="2.5" stroke-dasharray="5 3" visibility="hidden"/>'}
                </g>
                <!-- Listening Post Pins -->
                <circle cx="${pad + (posts.alpha.col - 0.5) * cellSize}" cy="${pad + (posts.alpha.row - 0.5) * cellSize}" r="6" fill="#3b9eff" stroke="#ffffff" stroke-width="1.5" pointer-events="none"/>
                <circle cx="${pad + (posts.beta.col - 0.5) * cellSize}" cy="${pad + (posts.beta.row - 0.5) * cellSize}" r="6" fill="#2ec47a" stroke="#ffffff" stroke-width="1.5" pointer-events="none"/>
                <circle cx="${pad + (posts.gamma.col - 0.5) * cellSize}" cy="${pad + (posts.gamma.row - 0.5) * cellSize}" r="6" fill="#26c6da" stroke="#ffffff" stroke-width="1.5" pointer-events="none"/>
              </svg>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <span class="chip ${solved ? 'chip-teal' : 'chip-amber'}" id="radio-map-status">
                ${solved ? `Locked: ${mission.radio.rescueChannel}` : 'Tap intersection square to lock channel'}
              </span>
            </div>
          </div>
        `,
      };
    }

    // =====================================================
    // ROOM 3: AIR & GARDEN
    // =====================================================
    case 'garden-journal': {
      const clues = mission.air.journalClues;
      const traits = [
        ...LIGHT_LEVELS.map((l) => ({ group: 'Light', val: l })),
        ...WATER_LEVELS.map((w) => ({ group: 'Water', val: w })),
        ...WARMTH_LEVELS.map((t) => ({ group: 'Warmth', val: t })),
      ];
      return {
        title: 'Room 3A — Plant Journal & Scratchpad',
        html: `
          <div class="panel-stack">
            <div class="panel-box" style="margin:0;">
              <h3>Botanical Journal Notes</h3>
              <ul class="clue-bullet-list">
                ${clues.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}
              </ul>
              <p class="dossier-note" style="margin-top:6px;">
                Also check the <strong>Greenhouse Wall Plaque</strong>, <strong>Plant Keeper (Green Suit)</strong>, and <strong>Mechanic (Yellow Suit)</strong>!
              </p>
            </div>

            <div class="panel-box" style="margin:0;">
              <h3>Team Logic Scratchpad (Tap to mark ✓ or ✕)</h3>
              <div style="overflow-x:auto;">
                <table class="dossier-table scratch-table">
                  <thead>
                    <tr>
                      <th>Plant</th>
                      ${traits.map((t) => `<th title="${t.group}">${escapeHtml(t.val.slice(0, 4))}</th>`).join('')}
                    </tr>
                  </thead>
                  <tbody>
                    ${PLANTS.map(
                      (p) => `
                      <tr>
                        <td><strong>${escapeHtml(p.name.split(' ')[1])}</strong></td>
                        ${traits
                          .map((t) => {
                            const key = `${p.id}:${t.val}`;
                            const st = roomState.air.scratchpad?.[key] || 0;
                            const sym = st === 1 ? '✓' : st === 2 ? '✕' : '·';
                            const cls = st === 1 ? 'ok' : st === 2 ? 'no' : '';
                            return `<td><button type="button" class="scratch-btn ${cls}" data-air-scratch="${key}">${sym}</button></td>`;
                          })
                          .join('')}
                      </tr>`,
                    ).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        `,
      };
    }

    case 'garden-recipe': {
      const solved = roomState.air.recipeSolved;
      return {
        title: 'Room 3B — Habitat Controls',
        html: `
          <div class="panel-stack">
            <p class="dossier-note">
              Each plant uses a unique <strong>Light</strong>, <strong>Water</strong>, and <strong>Warmth</strong> setting. When all 3 thrive, the 3D planters bloom!
            </p>
            <div class="garden-cards-stack">
              ${PLANTS.map((p) => {
                const cur = roomState.air.recipe[p.id];
                return `
                  <div class="panel-box" style="margin:0;">
                    <strong>${escapeHtml(p.name)}</strong>
                    <div class="garden-row">
                      <span class="config-label">Light</span>
                      <div class="segmented-group">
                        ${LIGHT_LEVELS.map(
                          (lv) =>
                            `<button type="button" class="seg-btn ${cur.light === lv ? 'active' : ''}" data-air-plant="${p.id}" data-air-field="light" data-air-val="${lv}" ${solved ? 'disabled' : ''}>${lv}</button>`,
                        ).join('')}
                      </div>
                    </div>
                    <div class="garden-row">
                      <span class="config-label">Water</span>
                      <div class="segmented-group">
                        ${WATER_LEVELS.map(
                          (wv) =>
                            `<button type="button" class="seg-btn ${cur.water === wv ? 'active' : ''}" data-air-plant="${p.id}" data-air-field="water" data-air-val="${wv}" ${solved ? 'disabled' : ''}>${wv}</button>`,
                        ).join('')}
                      </div>
                    </div>
                    <div class="garden-row">
                      <span class="config-label">Warmth</span>
                      <div class="segmented-group">
                        ${WARMTH_LEVELS.map(
                          (tv) =>
                            `<button type="button" class="seg-btn ${cur.warmth === tv ? 'active' : ''}" data-air-plant="${p.id}" data-air-field="warmth" data-air-val="${tv}" ${solved ? 'disabled' : ''}>${tv}</button>`,
                        ).join('')}
                      </div>
                    </div>
                  </div>`;
              }).join('')}
            </div>

            ${
              solved
                ? `<div class="well" style="padding:10px 14px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
                    <strong>3 Garden Blooms:</strong>
                    <div style="display:flex; gap:8px;">
                      ${mission.air.bloomColors
                        .map((cid) => {
                          const bm = bloomMeta(cid);
                          return `<span class="chip" style="background:${bm.hex}; color:#081016; font-weight:700;">${escapeHtml(bm.label)}</span>`;
                        })
                        .join('')}
                    </div>
                  </div>`
                : ''
            }

            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span class="chip ${solved ? 'chip-teal' : 'chip-amber'}">${solved ? 'Garden Blooming!' : 'Adjust Settings'}</span>
              <button type="button" class="btn btn-primary" id="btn-air-recipe-submit" ${solved ? 'disabled' : ''}>
                ${solved ? 'Plants Happy!' : 'Run Mist Cycle'}
              </button>
            </div>
          </div>
        `,
      };
    }

    case 'garden-bloom': {
      const recipeDone = roomState.air.recipeSolved;
      const solved = roomState.air.bloomSolved;
      return {
        title: 'Room 3C — Bloom Pattern',
        html: `
          <div class="panel-stack">
            ${
              !recipeDone
                ? `<div class="well" style="padding:14px;">Set all 3 plant habitats at <strong>Habitat Controls</strong> first so the flowers bloom!</div>`
                : `
              <p class="dossier-note">
                Predict the <strong>next bloom colour (?)</strong> in the sequence! Ask <strong>Tech Helper (Orange Suit)</strong> if you want the pattern family guide.
              </p>
              <div class="bloom-seq-row">
                ${mission.air.sequence
                  .map((cid) => {
                    const bm = bloomMeta(cid);
                    return `<div class="bloom-dot" style="background:${bm.hex};" title="${escapeHtml(bm.label)}">${escapeHtml(bm.label[0])}</div>`;
                  })
                  .join('')}
                <div class="bloom-dot mystery">${solved ? escapeHtml(bloomMeta(mission.air.accessColor).label[0]) : '?'}</div>
              </div>
              <div class="bloom-choices-grid">
                ${BLOOM_COLORS.map(
                  (bc) => `
                  <button type="button" class="btn bloom-pick-btn" data-air-bloom="${bc.id}" style="border-color:${bc.hex};" ${solved ? 'disabled' : ''}>
                    <span class="bloom-swatch" style="background:${bc.hex};"></span>
                    <span>${escapeHtml(bc.label)}</span>
                  </button>`,
                ).join('')}
              </div>
              <span class="chip ${solved ? 'chip-teal' : 'chip-amber'}">${solved ? `Star Access Colour: ${bloomMeta(mission.air.accessColor).label}` : 'Pick Next Bloom Colour'}</span>`
            }
          </div>
        `,
      };
    }

    // =====================================================
    // ROOM 4: STAR ROOM
    // =====================================================
    case 'star-myth': {
      return {
        title: 'Room 4A — Constellation Myth Mural',
        html: `
          <div class="panel-stack">
            <div class="panel-box" style="margin:0;">
              <h3>Ancient Pilot Story (${escapeHtml(mission.stars.shapeName)})</h3>
              <ol class="clue-bullet-list" style="list-style:decimal; padding-left:20px;">
                ${mission.stars.mythLines.map((ln) => `<li>${escapeHtml(ln)}</li>`).join('')}
              </ol>
            </div>
            <p class="dossier-note">
              Ask <strong>Star Watcher (Teal Suit)</strong> which real stars on the 6×6 dome correspond to
              <em>The Lantern</em>, <em>The Crown</em>, <em>The Wing</em>, and <em>The Spear</em>, then trace the path on the <strong>Star Table</strong>!
            </p>
          </div>
        `,
      };
    }

    case 'star-constellation': {
      const solved = roomState.stars.constellationSolved;
      const path = roomState.stars.path;
      const cell = 56;
      const pad = 26;
      const size = pad + cell * STAR_GRID_SIZE + 12;

      const starAt = (sid) => mission.stars.stars.find((s) => s.id === sid);
      let pathLines = '';
      for (let i = 0; i < path.length - 1; i++) {
        const a = starAt(path[i]);
        const b = starAt(path[i + 1]);
        if (a && b) {
          pathLines += `<line x1="${pad + (a.col - 0.5) * cell}" y1="${pad + (a.row - 0.5) * cell}" x2="${pad + (b.col - 0.5) * cell}" y2="${pad + (b.row - 0.5) * cell}" stroke="#26c6da" stroke-width="2.5"/>`;
        }
      }

      let pointerRay = '';
      if (solved) {
        const last = starAt(mission.stars.targetPathIds[3]);
        const tgt = starAt(mission.stars.targetStarId);
        if (last && tgt) {
          pointerRay = `<line x1="${pad + (last.col - 0.5) * cell}" y1="${pad + (last.row - 0.5) * cell}" x2="${pad + (tgt.col - 0.5) * cell}" y2="${pad + (tgt.row - 0.5) * cell}" stroke="#f0b232" stroke-width="2.5" stroke-dasharray="5 3"/>`;
        }
      }

      let gridLines = '';
      for (let i = 0; i <= STAR_GRID_SIZE; i++) {
        const p = pad + i * cell;
        gridLines += `<line x1="${p}" y1="${pad}" x2="${p}" y2="${pad + cell * STAR_GRID_SIZE}" stroke="#162230" stroke-width="1"/>`;
        gridLines += `<line x1="${pad}" y1="${p}" x2="${pad + cell * STAR_GRID_SIZE}" y2="${p}" stroke="#162230" stroke-width="1"/>`;
        if (i < STAR_GRID_SIZE) {
          gridLines += `<text x="${p + cell / 2}" y="16" text-anchor="middle" fill="#6b8cae" font-size="10" font-family="IBM Plex Mono">C${i + 1}</text>`;
          gridLines += `<text x="12" y="${p + cell / 2 + 3}" text-anchor="middle" fill="#6b8cae" font-size="10" font-family="IBM Plex Mono">R${i + 1}</text>`;
        }
      }

      return {
        title: 'Room 4B — Draw the Constellation',
        html: `
          <div class="panel-stack">
            <p class="dossier-note">
              Click the <strong>4 Mythic Stars in 1 → 2 → 3 → 4 order</strong> to chart the pointer ray.
            </p>
            <div class="starchart-box">
              <svg viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
                <rect width="${size}" height="${size}" fill="#04080e"/>
                ${gridLines}
                ${pathLines}
                ${pointerRay}
                ${mission.stars.stars
                  .map((st) => {
                    const cx = pad + (st.col - 0.5) * cell;
                    const cy = pad + (st.row - 0.5) * cell;
                    const stepIdx = path.indexOf(st.id);
                    const isPicked = stepIdx !== -1;
                    const isTarget = solved && st.id === mission.stars.targetStarId;
                    return `
                      <g class="star-node" data-star-node="${st.id}" tabindex="0" role="button" aria-label="${escapeHtml(st.name)} Col ${st.col} Row ${st.row}">
                        <circle cx="${cx}" cy="${cy}" r="${isTarget ? 14 : isPicked ? 13 : 9}" fill="${isTarget ? 'rgba(240,178,50,0.32)' : isPicked ? 'rgba(38,198,218,0.28)' : 'rgba(255,255,255,0.06)'}" stroke="${isTarget ? '#f0b232' : isPicked ? '#26c6da' : '#587898'}" stroke-width="${isPicked || isTarget ? 2.2 : 1}"/>
                        <circle cx="${cx}" cy="${cy}" r="3.5" fill="${isTarget ? '#f0b232' : isPicked ? '#26c6da' : '#ffffff'}"/>
                        ${isPicked ? `<text x="${cx + 12}" y="${cy - 8}" fill="#26c6da" font-size="10" font-weight="700" font-family="IBM Plex Mono">${stepIdx + 1}</text>` : ''}
                        <text x="${cx}" y="${cy + 20}" text-anchor="middle" fill="${isTarget ? '#f0b232' : isPicked ? '#26c6da' : '#c6d4e1'}" font-family="IBM Plex Sans, sans-serif" font-size="10" font-weight="600">${escapeHtml(st.name)}</text>
                      </g>`;
                  })
                  .join('')}
              </svg>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <button type="button" class="btn btn-sm" id="btn-star-clear" ${solved ? 'disabled' : ''}>Clear Path</button>
              <span class="chip ${solved ? 'chip-teal' : 'chip-amber'}">
                ${solved ? `Points to ${mission.stars.targetStarName} (C${mission.stars.targetStarCoord.col}, R${mission.stars.targetStarCoord.row})` : `Selected ${path.length} / 4 Stars`}
              </span>
              <button type="button" class="btn btn-primary" id="btn-star-submit" ${solved ? 'disabled' : ''}>
                ${solved ? 'Constellation Locked!' : 'Lock Constellation'}
              </button>
            </div>
          </div>
        `,
      };
    }

    case 'star-mirror': {
      const constDone = roomState.stars.constellationSolved;
      const solved = roomState.stars.mirrorSolved;
      const tc = mission.stars.targetStarCoord;
      const cell = 52;
      const pad = 24;
      const size = pad + cell * 6 + 10;

      const cells = [];
      for (let r = 1; r <= 6; r++) {
        for (let c = 1; c <= 6; c++) {
          const x = pad + (c - 1) * cell;
          const y = pad + (r - 1) * cell;
          const isOrig = c === tc.col && r === tc.row;
          const isMirrored = solved && c === mission.stars.mirroredTarget.col && r === mission.stars.mirroredTarget.row;
          cells.push(`
            <g class="tri-cell" data-mirror-cell="${c},${r}" tabindex="0" role="button" aria-label="Mirror Col ${c} Row ${r}">
              <rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${isMirrored ? 'rgba(46,196,122,0.32)' : isOrig ? 'rgba(240,178,50,0.25)' : 'rgba(11,17,24,0.88)'}" stroke="#223344" stroke-width="1"/>
              <text x="${x + cell / 2}" y="${y + 22}" text-anchor="middle" fill="#6b8cae" font-size="9" font-family="IBM Plex Mono">${c},${r}</text>
              ${isOrig ? `<circle cx="${x + cell / 2}" cy="${y + 36}" r="5.5" fill="#f0b232"/>` : ''}
              ${isMirrored ? `<circle cx="${x + cell / 2}" cy="${y + 36}" r="6" fill="#2ec47a"/>` : ''}
            </g>`);
        }
      }

      return {
        title: 'Room 4C — Mirror Sky',
        html: `
          <div class="panel-stack">
            ${
              !constDone
                ? `<div class="well" style="padding:14px;">First chart the 4-star constellation at the <strong>Star Table</strong> to sight the Target Star!</div>`
                : `
              <p class="dossier-note">
                Target Star <strong>${escapeHtml(mission.stars.targetStarName)}</strong> sits at <strong style="color:var(--amber);">Col ${tc.col}, Row ${tc.row}</strong> (gold dot).
                Ask <strong>Tech Helper (Orange Suit)</strong> how the lens is flipped, then click its <strong>mirrored square</strong>!
              </p>
              <div class="tri-map-wrap">
                <svg viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
                  ${cells.join('')}
                  <line x1="${pad + cell * 3}" y1="${pad}" x2="${pad + cell * 3}" y2="${pad + cell * 6}" stroke="#26c6da" stroke-opacity="0.55" stroke-width="1.5" stroke-dasharray="4 3" pointer-events="none"/>
                  <line x1="${pad}" y1="${pad + cell * 3}" x2="${pad + cell * 6}" y2="${pad + cell * 3}" stroke="#26c6da" stroke-opacity="0.55" stroke-width="1.5" stroke-dasharray="4 3" pointer-events="none"/>
                </svg>
              </div>
              <span class="chip ${solved ? 'chip-teal' : 'chip-amber'}">
                ${solved ? `Main Computer Passcode: ${mission.stars.passcode}` : 'Tap the Mirrored Square'}
              </span>`
            }
          </div>
        `,
      };
    }

    // =====================================================
    // ROOM 5: MAIN COMPUTER
    // =====================================================
    case 'comp-logs': {
      const solved = roomState.computer.logsSolved;
      return {
        title: 'Room 5A — Crew Personal Logs',
        html: `
          <div class="panel-stack">
            <div class="panel-box" style="margin:0;">
              <h3>Recovered Logs</h3>
              <ul class="clue-bullet-list">
                <li>${escapeHtml(mission.computer.mascotClues.console)}</li>
                <li>${escapeHtml(mission.computer.consoleDayClue)}</li>
              </ul>
              <p class="dossier-note" style="margin-top:6px;">
                Ask <strong>Mechanic</strong> &amp; <strong>Plant Keeper</strong> for their Mascot notes, and <strong>Star Watcher</strong> for the Launch Day Almanac offset!
              </p>
            </div>
            <form id="comp-logs-form" class="panel-box" style="margin:0;">
              <div class="config-field">
                <label class="config-label" for="comp-mascot-select">Station Mascot</label>
                <select id="comp-mascot-select" data-preserve-value class="select" ${solved ? 'disabled' : ''}>
                  ${mission.computer.mascots
                    .map(
                      (m) =>
                        `<option value="${m.id}" ${roomState.computer.mascotGuess === m.id ? 'selected' : ''}>${escapeHtml(m.name)} — ${escapeHtml(m.species)} (${escapeHtml(m.fur)}, ${escapeHtml(m.trait)})</option>`,
                    )
                    .join('')}
                </select>
              </div>
              <div class="config-field">
                <label class="config-label" for="comp-day-input">Launch Day (April __)</label>
                <input id="comp-day-input" class="input mono" maxlength="4" placeholder="e.g. 18" value="${solved ? escapeHtml(String(mission.computer.launchDay)) : escapeHtml(roomState.computer.launchDayGuess || '')}" ${solved ? 'disabled' : ''} required/>
              </div>
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span class="chip ${solved ? 'chip-teal' : 'chip-amber'}">${solved ? `${mission.computer.mascotName} · April ${mission.computer.launchDay}` : 'Verify Crew Facts'}</span>
                <button type="submit" class="btn btn-primary" ${solved ? 'disabled' : ''}>
                  ${solved ? 'Logs Verified' : 'Verify Crew Logs'}
                </button>
              </div>
            </form>
          </div>
        `,
      };
    }

    case 'comp-timeline': {
      const solved = roomState.computer.timelineSolved;
      const order = roomState.computer.timelineOrder;
      const preview = order
        .map((id) => mission.computer.events.find((e) => e.id === id)?.shard || '?')
        .join(' ');
      return {
        title: 'Room 5B — Storm Incident Timeline',
        html: `
          <div class="panel-stack">
            <p class="dossier-note">
              Order the 4 solar storm events from <strong>EARLIEST (top)</strong> to <strong>LATEST (bottom)</strong> using your <strong>Mission Notebook</strong> timestamps plus <strong>Radio Helper</strong> &amp; <strong>Tech Helper</strong>’s log checks!
            </p>
            <div class="timeline-sort-list">
              ${order
                .map((id, idx) => {
                  const ev = mission.computer.events.find((e) => e.id === id);
                  return `
                    <div class="timeline-row">
                      <span class="chip">${idx + 1}</span>
                      <div style="flex:1;">
                        <strong>${escapeHtml(ev?.title || id)}</strong>
                        <div class="dossier-note">${escapeHtml(ev?.roomName || '')}</div>
                      </div>
                      <span class="chip chip-amber mono">${escapeHtml(ev?.shard || '')}</span>
                      <div style="display:flex; gap:4px;">
                        <button type="button" class="btn btn-sm" data-tl-move="${idx}" data-tl-dir="-1" ${solved || idx === 0 ? 'disabled' : ''} aria-label="Move up">↑</button>
                        <button type="button" class="btn btn-sm" data-tl-move="${idx}" data-tl-dir="1" ${solved || idx === 3 ? 'disabled' : ''} aria-label="Move down">↓</button>
                      </div>
                    </div>`;
                })
                .join('')}
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <span class="chip ${solved ? 'chip-teal' : 'chip-amber'}">Code: ${escapeHtml(preview)}</span>
              <button type="button" class="btn btn-primary" id="btn-comp-timeline-submit" ${solved ? 'disabled' : ''}>
                ${solved ? 'Timeline Verified!' : 'Confirm Order'}
              </button>
            </div>
          </div>
        `,
      };
    }

    case 'comp-password': {
      const ready = roomState.computer.logsSolved && roomState.computer.timelineSolved;
      const solved = roomState.computer.passwordSolved;
      return {
        title: 'Room 5C — Mainframe Password Assembly',
        html: `
          <div class="panel-stack">
            ${
              !ready
                ? `<div class="well" style="padding:14px;">First complete both <strong>Crew Logs</strong> and <strong>Storm Timeline</strong> in this room!</div>`
                : `
              <div class="well panel-telemetry-readout">
                <div><span class="readout-cell-label">Timeline Code</span><span class="readout-cell-val">${escapeHtml(mission.computer.timelineCode)}</span></div>
                <div><span class="readout-cell-label">Mascot</span><span class="readout-cell-val">${escapeHtml(mission.computer.mascot)}</span></div>
                <div><span class="readout-cell-label">Launch Day</span><span class="readout-cell-val">${mission.computer.launchDay}</span></div>
              </div>
              <p class="dossier-note">
                Enter Room 4’s <strong>2-digit Mirror Passcode</strong> (in your Notebook) and assemble the <strong>Master Password</strong> using <strong>Key Master (Red Suit)</strong>’s format!
              </p>
              <form id="comp-password-form" class="panel-box" style="margin:0;">
                <div class="config-field">
                  <label class="config-label" for="comp-star-pass-input">Room 4 Mirror Passcode (2 digits)</label>
                  <input id="comp-star-pass-input" class="input mono" maxlength="4" placeholder="e.g. 24" value="${solved ? escapeHtml(mission.stars.passcode) : ''}" ${solved ? 'disabled' : ''} required/>
                </div>
                <div class="config-field">
                  <label class="config-label" for="comp-master-pw-input">Assembled Master Password</label>
                  <input id="comp-master-pw-input" class="input mono" maxlength="32" placeholder="Ask Key Master for format" value="${solved ? escapeHtml(mission.computer.expectedPassword) : ''}" ${solved ? 'disabled' : ''} required/>
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <span class="chip ${solved ? 'chip-teal' : 'chip-amber'}">${solved ? 'Pod Bay Unlocked!' : 'Mainframe Locked'}</span>
                  <button type="submit" class="btn btn-primary" ${solved ? 'disabled' : ''}>
                    ${solved ? 'Authorized!' : 'Unlock Escape Pod Bay'}
                  </button>
                </div>
              </form>`
            }
          </div>
        `,
      };
    }

    // =====================================================
    // ROOM 6: ESCAPE POD BAY
    // =====================================================
    case 'pod-checklist': {
      const solved = roomState.launchBay.checklistSolved;
      const qs = mission.launchBay.checklistQuestions;
      return {
        title: 'Room 6A — Pre-Flight Checklist',
        html: `
          <div class="panel-stack">
            <p class="dossier-note">
              Verify 4 key facts from earlier rooms (open your <strong>Notebook</strong> tab anytime to check!).
            </p>
            <form id="pod-checklist-form" class="panel-stack">
              ${qs
                .map(
                  (q) => `
                <div class="panel-box" style="margin:0;">
                  <label class="config-label" for="pod-q-${q.id}">${escapeHtml(q.prompt)}</label>
                  <select id="pod-q-${q.id}" data-preserve-value class="select" ${solved ? 'disabled' : ''} required>
                    <option value="">Choose answer...</option>
                    ${q.options
                      .map((opt) => {
                        const cur = solved ? q.answer : roomState.launchBay.checklistAnswers?.[q.id] || '';
                        return `<option value="${escapeHtml(opt.value)}" ${cur === opt.value ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`;
                      })
                      .join('')}
                  </select>
                </div>`,
                )
                .join('')}
              ${
                solved
                  ? `<div class="well" style="padding:12px;">
                      <strong>Floor Pad Badges (Match with Key Master’s Order!):</strong>
                      <div style="display:grid; grid-template-columns:repeat(2,1fr); gap:6px; margin-top:8px;">
                        ${LAUNCH_PADS.map(
                          (pad) => `<span class="chip chip-teal">${escapeHtml(pad.label)}: ${escapeHtml(mission.launchBay.padBadges[pad.id])}</span>`,
                        ).join('')}
                      </div>
                    </div>`
                  : ''
              }
              <button type="submit" class="btn btn-primary" ${solved ? 'disabled' : ''}>
                ${solved ? 'Checklist Approved!' : 'Verify Pre-Flight Checklist'}
              </button>
            </form>
          </div>
        `,
      };
    }

    case 'pod-launch': {
      const checklistDone = roomState.launchBay.checklistSolved;
      const allLit = areAllLaunchPadsLit(roomState);
      const started = roomState.launchBay.windowStartedAt;
      const rem = started ? Math.max(0, Math.ceil((POD_PAD_WINDOW_MS - (Date.now() - started)) / 1000)) : 20;
      const stepCount = roomState.launchBay.activatedOrder.length;
      return {
        title: 'Room 6B — Synchronized Launch Console',
        html: `
          <div class="panel-stack">
            ${
              !checklistDone
                ? `<div class="well" style="padding:14px;">First complete the <strong>Pre-Flight Checklist</strong> to reveal each floor pad’s symbol badge and power the launch pads!</div>`
                : `
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                <p class="dossier-note" style="flex:1; min-width:200px;">
                  Step onto all <strong>4 glowing floor pads in Key Master’s exact badge order</strong> (${stepCount}/4 locked) within 20 seconds!
                </p>
                <span id="pod-window-chip" class="chip ${allLit ? 'chip-teal' : started ? 'chip-crimson' : 'chip-amber'}">
                  ${allLit ? 'READY TO LAUNCH!' : started ? `${rem}s left` : '20s Window'}
                </span>
              </div>
              <div class="pod-consoles-grid">
                ${LAUNCH_PADS.map((pad) => {
                  const lit = roomState.launchBay.pads[pad.id];
                  const badge = mission.launchBay.padBadges[pad.id];
                  return `
                    <div class="pod-console-card ${lit ? 'armed' : ''}">
                      <div style="display:flex; justify-content:space-between; align-items:center;">
                        <strong class="mono">${escapeHtml(pad.label)} · ${escapeHtml(badge)}</strong>
                        <span class="led ${lit ? 'led-teal' : 'led-amber'}"></span>
                      </div>
                      <span class="dossier-note">${lit ? `Locked by ${escapeHtml(lit.by)}` : 'Walk onto pad or tap'}</span>
                      <button type="button" class="btn ${lit ? 'btn-teal' : ''}" data-pod-pad="${pad.id}" ${lit ? 'disabled' : ''}>
                        ${lit ? 'PAD LOCKED' : `Step ${escapeHtml(pad.label)} (${escapeHtml(badge)})`}
                      </button>
                    </div>`;
                }).join('')}
              </div>
              <button type="button" class="btn btn-primary" id="btn-pod-blastoff" ${allLit ? '' : 'disabled'} style="min-height:48px; font-size:16px;">
                BLAST OFF!
              </button>`
            }
          </div>
        `,
      };
    }

    default:
      return { title: 'Station Terminal', html: `<p class="dossier-note">Walk up to any console to inspect it.</p>` };
  }
}

export function bindSpaceStationPanelEvents(root, { dispatchRoomAction, mission }) {
  // Room 1: Power Room
  root.querySelectorAll('[data-power-log]').forEach((sel) => {
    sel.addEventListener('change', () => {
      dispatchRoomAction({
        type: 'POWER_LOG_SET',
        slotIndex: Number(sel.getAttribute('data-power-log')),
        colorId: sel.value,
      });
    });
  });
  root.querySelector('#btn-power-log-submit')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'POWER_LOG_SUBMIT' });
  });

  root.querySelectorAll('[data-grid-cell]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [row, col] = btn.getAttribute('data-grid-cell').split(',').map(Number);
      dispatchRoomAction({ type: 'POWER_GRID_SET', row, col });
    });
  });
  root.querySelector('#btn-power-grid-submit')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'POWER_GRID_SUBMIT' });
  });

  root.querySelectorAll('[data-breaker-digit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({ type: 'POWER_BREAKER_PRESS', digit: Number(btn.getAttribute('data-breaker-digit')) });
    });
  });
  root.querySelector('#btn-power-breaker-reset')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'POWER_BREAKER_RESET' });
  });
  root.querySelector('#btn-power-master')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'POWER_MASTER_TOGGLE' });
  });
  root.querySelector('#btn-power-breakers-submit')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'POWER_BREAKER_SUBMIT' });
  });

  // Room 2: Radio Room
  const freqSlider = root.querySelector('#radio-freq-slider');
  if (freqSlider) {
    const updatePreview = (val) => {
      const f = Math.min(108, Math.max(88, Math.round(Number(val) * 2) / 2));
      const clarity = mission ? computeSignalClarity(f, mission.radio.targetFreq, mission.radio.decoyFreq) : 50;
      const fRead = root.querySelector('#radio-freq-readout');
      const cRead = root.querySelector('#radio-clarity-readout');
      const wave = root.querySelector('#radio-live-wave');
      const fill = root.querySelector('#radio-clarity-fill');
      if (fRead) fRead.textContent = `${f.toFixed(1)} MHz`;
      if (cRead) cRead.textContent = `${clarity}%`;
      if (wave) {
        wave.setAttribute('d', radioWaveSvg(f, clarity));
        wave.setAttribute('stroke', clarity === 100 ? '#2ec47a' : '#3b9eff');
      }
      if (fill) {
        fill.style.width = `${clarity}%`;
        fill.style.background = clarity === 100 ? 'var(--teal)' : clarity >= 55 ? 'var(--amber)' : '#3b9eff';
      }
    };
    freqSlider.addEventListener('input', () => updatePreview(freqSlider.value));
    freqSlider.addEventListener('change', () => {
      dispatchRoomAction({ type: 'RADIO_SET_FREQ', freq: Number(freqSlider.value) });
    });
    root.querySelector('#btn-radio-freq-down')?.addEventListener('click', () => {
      const nextF = Math.max(88, Number(freqSlider.value) - 0.5);
      freqSlider.value = String(nextF);
      dispatchRoomAction({ type: 'RADIO_SET_FREQ', freq: nextF });
    });
    root.querySelector('#btn-radio-freq-up')?.addEventListener('click', () => {
      const nextF = Math.min(108, Number(freqSlider.value) + 0.5);
      freqSlider.value = String(nextF);
      dispatchRoomAction({ type: 'RADIO_SET_FREQ', freq: nextF });
    });
  }
  root.querySelector('#btn-radio-lock')?.addEventListener('click', () => {
    dispatchRoomAction({
      type: 'RADIO_LOCK_FREQ',
      freq: freqSlider ? Number(freqSlider.value) : undefined,
    });
  });
  root.querySelector('#radio-decode-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = root.querySelector('#radio-decode-input')?.value || '';
    dispatchRoomAction({ type: 'RADIO_SUBMIT_DECODE', text });
  });
  root.querySelectorAll('[data-radio-ray]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({ type: 'RADIO_TOGGLE_RAY', postId: btn.getAttribute('data-radio-ray') });
    });
  });

  const bindManualRay = (selectId, lineId, postKey) => {
    const sel = root.querySelector(selectId);
    const line = root.querySelector(lineId);
    if (!sel || !line || !mission?.radio?.posts?.[postKey]) return;
    const post = mission.radio.posts[postKey];
    const cellSize = 54;
    const pad = 26;
    const syncRay = () => {
      if (!sel.value) {
        line.setAttribute('visibility', 'hidden');
        return;
      }
      const [dx, dy] = sel.value.split(',').map(Number);
      const x1 = pad + (post.col - 0.5) * cellSize;
      const y1 = pad + (post.row - 0.5) * cellSize;
      line.setAttribute('x1', String(x1));
      line.setAttribute('y1', String(y1));
      line.setAttribute('x2', String(x1 + dx * cellSize * 7));
      line.setAttribute('y2', String(y1 + dy * cellSize * 7));
      line.setAttribute('visibility', 'visible');
    };
    sel.addEventListener('change', syncRay);
    syncRay();
  };
  bindManualRay('#radio-beta-dir', '#radio-beta-line', 'beta');
  bindManualRay('#radio-gamma-dir', '#radio-gamma-line', 'gamma');

  root.querySelectorAll('[data-map-cell]').forEach((el) => {
    const pickCell = () => {
      const [col, row] = el.getAttribute('data-map-cell').split(',').map(Number);
      dispatchRoomAction({ type: 'RADIO_SUBMIT_CELL', col, row });
    };
    el.addEventListener('click', pickCell);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        pickCell();
      }
    });
  });

  // Room 3: Air & Garden
  root.querySelectorAll('[data-air-scratch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({ type: 'AIR_SCRATCH_TOGGLE', key: btn.getAttribute('data-air-scratch') });
    });
  });
  root.querySelectorAll('[data-air-plant]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({
        type: 'AIR_SET_RECIPE',
        plantId: btn.getAttribute('data-air-plant'),
        field: btn.getAttribute('data-air-field'),
        value: btn.getAttribute('data-air-val'),
      });
    });
  });
  root.querySelector('#btn-air-recipe-submit')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'AIR_SUBMIT_RECIPE' });
  });
  root.querySelectorAll('[data-air-bloom]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({ type: 'AIR_SUBMIT_BLOOM', colorId: btn.getAttribute('data-air-bloom') });
    });
  });

  // Room 4: Star Room
  root.querySelectorAll('[data-star-node]').forEach((el) => {
    const pickNode = () => {
      dispatchRoomAction({ type: 'STAR_CLICK_NODE', starId: el.getAttribute('data-star-node') });
    };
    el.addEventListener('click', pickNode);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        pickNode();
      }
    });
  });
  root.querySelector('#btn-star-clear')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'STAR_CLEAR_PATH' });
  });
  root.querySelector('#btn-star-submit')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'STAR_SUBMIT_CONSTELLATION' });
  });
  root.querySelectorAll('[data-mirror-cell]').forEach((el) => {
    const pickMirror = () => {
      const [col, row] = el.getAttribute('data-mirror-cell').split(',').map(Number);
      dispatchRoomAction({ type: 'STAR_SUBMIT_MIRROR', col, row });
    };
    el.addEventListener('click', pickMirror);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        pickMirror();
      }
    });
  });

  // Room 5: Main Computer
  root.querySelector('#comp-logs-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const mascot = root.querySelector('#comp-mascot-select')?.value || '';
    const launchDay = root.querySelector('#comp-day-input')?.value || '';
    dispatchRoomAction({ type: 'COMP_SUBMIT_LOGS', mascot, launchDay });
  });
  root.querySelectorAll('[data-tl-move]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({
        type: 'COMP_MOVE_TIMELINE',
        index: Number(btn.getAttribute('data-tl-move')),
        dir: Number(btn.getAttribute('data-tl-dir')),
      });
    });
  });
  root.querySelector('#btn-comp-timeline-submit')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'COMP_SUBMIT_TIMELINE' });
  });
  root.querySelector('#comp-password-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const starPasscode = root.querySelector('#comp-star-pass-input')?.value || '';
    const password = root.querySelector('#comp-master-pw-input')?.value || '';
    dispatchRoomAction({ type: 'COMP_SUBMIT_PASSWORD', starPasscode, password });
  });

  // Room 6: Escape Pod Bay
  root.querySelector('#pod-checklist-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    dispatchRoomAction({
      type: 'POD_SUBMIT_CHECKLIST',
      q1: root.querySelector('#pod-q-q1')?.value || '',
      q2: root.querySelector('#pod-q-q2')?.value || '',
      q3: root.querySelector('#pod-q-q3')?.value || '',
      q4: root.querySelector('#pod-q-q4')?.value || '',
    });
  });
  root.querySelectorAll('[data-pod-pad]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({ type: 'POD_ACTIVATE_PAD', padId: btn.getAttribute('data-pod-pad') });
    });
  });
  root.querySelector('#btn-pod-blastoff')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'POD_LAUNCH' });
  });
}
