/**
 * Clean, colorful, plain-English 3D Station Puzzle Modals & event bindings.
 */

import { LAUNCH_PADS } from '../../engine3d/stationMap.js';
import { escapeHtml } from '../../ui/dom.js';
import { evaluateComputerLights, FILTER_COLORS, WIRE_COLORS } from './generator.js';
import { areAllFourWingsSolved, areAllLaunchPadsLit, POD_PAD_WINDOW_MS } from './state.js';

function waveSvgPath(speed, height, width = 380, boxH = 120) {
  const mid = boxH / 2;
  const amp = height * 9.5;
  const cycles = speed * 1.1;
  let d = '';
  for (let x = 0; x <= width; x += 4) {
    const y = mid - Math.sin((x / width) * Math.PI * 2 * cycles) * amp;
    d += x === 0 ? `M${x},${y.toFixed(1)}` : ` L${x},${y.toFixed(1)}`;
  }
  return d;
}

export function renderSpaceStationPanel(hotspotId, roomState, mission) {
  switch (hotspotId) {
    case 'power-box': {
      const solved = roomState.power.solved;
      return {
        title: `Power Box — ${mission.power.patternName}`,
        html: `
          <div class="panel-stack">
            <div class="well panel-telemetry-readout">
              <div><span class="readout-cell-label">Wall Sign</span><span class="readout-cell-val">${escapeHtml(mission.power.patternName)}</span></div>
              <div><span class="readout-cell-label">Power Status</span><span class="readout-cell-val">${solved ? `ON (Code ${mission.power.rewardCode})` : 'OFF'}</span></div>
            </div>
            <p class="dossier-note">
              Ask <strong>Mechanic</strong> for the 4 wire colors (Slot 1 to 4) and <strong>Star Watcher</strong> whether the big breaker goes <strong>UP</strong> or <strong>DOWN</strong>.
            </p>
            <div class="fuse-rack">
              ${[0, 1, 2, 3]
                .map((slot) => {
                  const cid = roomState.power.wires[slot];
                  const wire = WIRE_COLORS.find((w) => w.id === cid) || WIRE_COLORS[0];
                  return `
                    <div class="fuse-slot">
                      <span class="fuse-slot-label">WIRE ${slot + 1}</span>
                      <div class="wire-bar ${wire.cls}">${escapeHtml(wire.label)}</div>
                      <select class="select" data-power-wire="${slot}" ${solved ? 'disabled' : ''} aria-label="Wire ${slot + 1}">
                        ${WIRE_COLORS.map(
                          (wc) => `<option value="${wc.id}" ${wc.id === cid ? 'selected' : ''}>${escapeHtml(wc.label)}</option>`,
                        ).join('')}
                      </select>
                    </div>
                  `;
                })
                .join('')}
            </div>
            <div class="panel-box" style="flex-direction:row; justify-content:space-between; align-items:center;">
              <div>
                <strong>Big Breaker Switch</strong>
                <div class="dossier-note">Ask Star Watcher for UP or DOWN</div>
              </div>
              <button type="button" class="rocker-switch ${roomState.power.breaker === 'UP' ? 'up' : ''}" id="btn-power-breaker" ${solved ? 'disabled' : ''}>
                ${escapeHtml(roomState.power.breaker)}
              </button>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span class="chip ${solved ? 'chip-teal' : 'chip-amber'}">${solved ? `Code: ${mission.power.rewardCode}` : 'Not Fixed Yet'}</span>
              <button type="button" class="btn btn-primary" id="btn-power-submit" ${solved ? 'disabled' : ''}>
                ${solved ? 'Power Is On!' : 'Turn Power On'}
              </button>
            </div>
          </div>
        `,
      };
    }

    case 'radio-console': {
      const waveDone = roomState.radio.waveSolved;
      const wordDone = roomState.radio.wordSolved;
      const bothDone = waveDone && wordDone;
      const targetPath = waveSvgPath(mission.radio.targetSpeed, mission.radio.targetHeight);
      const userPath = waveSvgPath(roomState.radio.speed, roomState.radio.height);
      return {
        title: `Radio Desk — Channel ${mission.radio.channelName}`,
        html: `
          <div class="panel-stack">
            <div class="well panel-telemetry-readout">
              <div><span class="readout-cell-label">Wall Channel</span><span class="readout-cell-val">${escapeHtml(mission.radio.channelName)}</span></div>
              <div><span class="readout-cell-label">Wall Icons</span><span class="readout-cell-val">${escapeHtml(mission.radio.iconBurst)}</span></div>
              <div><span class="readout-cell-label">Radio Code</span><span class="readout-cell-val">${bothDone ? mission.radio.rewardCode : 'Locked'}</span></div>
            </div>

            <div class="panel-box">
              <h3>Step 1: Match the Blue Wave to the Yellow Wave</h3>
              <p class="dossier-note">Ask <strong>Radio Helper</strong> for Speed and Height for <strong>${escapeHtml(mission.radio.channelName)}</strong>.</p>
              <div class="scope-screen">
                <svg viewBox="0 0 380 120" xmlns="http://www.w3.org/2000/svg">
                  <line x1="0" y1="60" x2="380" y2="60" stroke="#1b2a36" stroke-width="1"/>
                  <path d="${targetPath}" fill="none" stroke="#e8a435" stroke-opacity="0.55" stroke-width="2.5" stroke-dasharray="5 4"/>
                  <path id="radio-user-wave" d="${userPath}" fill="none" stroke="#3b9eff" stroke-width="3"/>
                </svg>
              </div>
              <div class="slider-row">
                <div class="slider-row-head"><span>Wave Speed (1–5)</span><strong class="mono" id="radio-speed-val">${roomState.radio.speed}</strong></div>
                <input id="radio-speed-slider" type="range" class="hw-slider" min="1" max="5" step="1" value="${roomState.radio.speed}" ${waveDone ? 'disabled' : ''}/>
              </div>
              <div class="slider-row">
                <div class="slider-row-head"><span>Wave Height (1–5)</span><strong class="mono" id="radio-height-val">${roomState.radio.height}</strong></div>
                <input id="radio-height-slider" type="range" class="hw-slider" min="1" max="5" step="1" value="${roomState.radio.height}" ${waveDone ? 'disabled' : ''}/>
              </div>
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span class="chip ${waveDone ? 'chip-teal' : 'chip-amber'}">${waveDone ? 'Wave Matched!' : 'Match Yellow Wave'}</span>
                <button type="button" class="btn btn-primary btn-sm" id="btn-radio-wave" ${waveDone ? 'disabled' : ''}>Lock Wave</button>
              </div>
            </div>

            <form id="radio-word-form" class="panel-box">
              <h3>Step 2: Send Rescue Word + PIN</h3>
              <p class="dossier-note">
                Ask <strong>Radio Helper</strong> what word <strong>${escapeHtml(mission.radio.iconBurst)}</strong> means, then ask <strong>Plant Keeper</strong> for that word's 2-digit PIN.
              </p>
              <div class="panel-split">
                <div class="config-field">
                  <label class="config-label" for="radio-word-input">Rescue Word</label>
                  <input id="radio-word-input" class="input mono" maxlength="6" placeholder="e.g. STAR" value="${wordDone ? escapeHtml(mission.radio.rescueWord) : ''}" ${wordDone ? 'disabled' : ''} required/>
                </div>
                <div class="config-field">
                  <label class="config-label" for="radio-pin-input">2-Digit PIN</label>
                  <input id="radio-pin-input" class="input mono" maxlength="4" placeholder="e.g. 42" value="${wordDone ? escapeHtml(mission.radio.pin) : ''}" ${wordDone ? 'disabled' : ''} required/>
                </div>
              </div>
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span class="chip ${wordDone ? 'chip-teal' : 'chip-amber'}">${wordDone ? 'Sent!' : 'Waiting'}</span>
                <button type="submit" class="btn btn-primary btn-sm" ${wordDone ? 'disabled' : ''}>Send Message</button>
              </div>
            </form>
          </div>
        `,
      };
    }

    case 'air-pump': {
      const solved = roomState.air.solved;
      const tanks = [
        { key: 'cool', label: 'Cool Air', val: roomState.air.cool, color: '#3b9eff' },
        { key: 'mist', label: 'Fresh Mist', val: roomState.air.mist, color: '#2ec47a' },
        { key: 'warm', label: 'Warm Air', val: roomState.air.warm, color: '#f0b232' },
      ];
      return {
        title: `Air Pump — Plant Sign: ${mission.air.plantIcon}`,
        html: `
          <div class="panel-stack">
            <div class="well panel-telemetry-readout">
              <div><span class="readout-cell-label">Wall Sign</span><span class="readout-cell-val">${escapeHtml(mission.air.plantIcon)}</span></div>
              <div><span class="readout-cell-label">Air Code</span><span class="readout-cell-val">${solved ? mission.air.rewardCode : 'Locked'}</span></div>
            </div>
            <p class="dossier-note">
              Ask <strong>Plant Keeper</strong> for the 3 tank numbers (1–5) and <strong>Mechanic</strong> for the Filter Color.
            </p>
            <div class="valve-grid">
              ${tanks
                .map(
                  (tk) => `
                <div class="valve-unit">
                  <span class="config-label">${tk.label}</span>
                  <div class="tank-meter">
                    ${[5, 4, 3, 2, 1]
                      .map(
                        (lvl) =>
                          `<span class="tank-bar ${tk.val >= lvl ? 'lit' : ''}" style="${tk.val >= lvl ? `background:${tk.color}` : ''}"></span>`,
                      )
                      .join('')}
                  </div>
                  <span class="valve-dial-val">${tk.val}</span>
                  <div class="valve-btns">
                    <button type="button" class="btn btn-sm" data-air-tank="${tk.key}" data-air-delta="-1" ${solved ? 'disabled' : ''}>−</button>
                    <button type="button" class="btn btn-sm" data-air-tank="${tk.key}" data-air-delta="1" ${solved ? 'disabled' : ''}>+</button>
                  </div>
                </div>`,
                )
                .join('')}
            </div>

            <div class="panel-box">
              <h3>Choose Filter Color</h3>
              <div class="segmented-group">
                ${FILTER_COLORS.map(
                  (fc) => `
                  <button type="button" class="seg-btn ${roomState.air.filterColor === fc ? 'active' : ''}" data-air-filter="${escapeHtml(fc)}" ${solved ? 'disabled' : ''}>
                    ${escapeHtml(fc)}
                  </button>`,
                ).join('')}
              </div>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span class="chip ${solved ? 'chip-teal' : 'chip-amber'}">${solved ? `Code: ${mission.air.rewardCode}` : 'Pump Offline'}</span>
              <button type="button" class="btn btn-primary" id="btn-air-submit" ${solved ? 'disabled' : ''}>
                ${solved ? 'Fresh Air On!' : 'Start Air Pump'}
              </button>
            </div>
          </div>
        `,
      };
    }

    case 'star-table': {
      const solved = roomState.stars.starsSolved;
      const selected = roomState.stars.selectedStars;
      const pickedObjs = selected.map((id) => mission.stars.starList.find((s) => s.id === id)).filter(Boolean);
      let lines = '';
      if (pickedObjs.length >= 2) {
        for (let i = 0; i < pickedObjs.length; i++) {
          if (pickedObjs.length === 2 && i === 1) break;
          const a = pickedObjs[i];
          const b = pickedObjs[(i + 1) % pickedObjs.length];
          lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#26c6da" stroke-width="2" stroke-dasharray="4 3"/>`;
        }
      }
      return {
        title: `Star Table — ${mission.stars.mapColor}`,
        html: `
          <div class="panel-stack">
            <div class="well panel-telemetry-readout">
              <div><span class="readout-cell-label">Wall Map</span><span class="readout-cell-val">${escapeHtml(mission.stars.mapColor)}</span></div>
              <div><span class="readout-cell-label">Star Code</span><span class="readout-cell-val">${solved ? mission.stars.rewardCode : 'Locked'}</span></div>
            </div>
            <p class="dossier-note">
              Click <strong>3 Stars</strong>: ask <strong>Star Watcher</strong> for the 2 Main Stars and <strong>Tech Helper</strong> for the 3rd Bonus Star!
            </p>
            <div class="starchart-box">
              <svg viewBox="0 0 450 265" xmlns="http://www.w3.org/2000/svg">
                <rect width="450" height="265" fill="#04080e"/>
                ${lines}
                ${mission.stars.starList
                  .map((st) => {
                    const isPicked = selected.includes(st.id);
                    return `
                      <g class="star-node" data-star-pick="${st.id}" tabindex="0" role="button" aria-label="Click ${escapeHtml(st.name)}">
                        <circle cx="${st.x}" cy="${st.y}" r="${isPicked ? 13 : 9}" fill="${isPicked ? 'rgba(38,198,218,0.28)' : 'rgba(255,255,255,0.05)'}" stroke="${isPicked ? '#26c6da' : '#6b8cae'}" stroke-width="${isPicked ? 2.5 : 1}"/>
                        <circle cx="${st.x}" cy="${st.y}" r="3.5" fill="${isPicked ? '#26c6da' : '#ffffff'}"/>
                        <text x="${st.x}" y="${st.y + 21}" text-anchor="middle" fill="${isPicked ? '#26c6da' : '#c6d4e1'}" font-family="IBM Plex Sans, sans-serif" font-size="11" font-weight="600">${escapeHtml(st.name)}</text>
                      </g>`;
                  })
                  .join('')}
              </svg>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span class="chip ${selected.length === 3 ? 'chip-teal' : 'chip-amber'}">Picked ${selected.length} / 3 Stars</span>
              <button type="button" class="btn btn-primary" id="btn-star-submit" ${solved ? 'disabled' : ''}>
                ${solved ? `Code: ${mission.stars.rewardCode}` : 'Lock 3 Stars'}
              </button>
            </div>
          </div>
        `,
      };
    }

    case 'main-computer': {
      const codeDone = roomState.computer.codeSolved;
      const solved = roomState.computer.solved;
      const rc = mission.computer.roomCodes;
      const pz = mission.computer.switchesPuzzle;
      const lightStates = evaluateComputerLights(pz.lightIds, roomState.computer.switches);
      const swNames = ['A', 'B', 'C', 'D'];
      return {
        title: 'Main Computer — Station Master Lock',
        html: `
          <div class="panel-stack">
            ${
              !areAllFourWingsSolved(roomState)
                ? `<div class="well" style="padding:14px;">Fix all 4 side rooms first!</div>`
                : !codeDone
                  ? `
                <div class="well panel-telemetry-readout">
                  <div><span class="readout-cell-label">Power Code</span><span class="readout-cell-val">${rc.Power}</span></div>
                  <div><span class="readout-cell-label">Radio Code</span><span class="readout-cell-val">${rc.Radio}</span></div>
                  <div><span class="readout-cell-label">Air Code</span><span class="readout-cell-val">${rc.Air}</span></div>
                  <div><span class="readout-cell-label">Star Code</span><span class="readout-cell-val">${rc.Star}</span></div>
                </div>
                <form id="comp-code-form" class="panel-box">
                  <h3>Step 1: Enter the 4 Room Codes in Order</h3>
                  <p class="dossier-note">Ask <strong>Key Master</strong> what order the 4 room codes go in!</p>
                  <input id="comp-code-input" class="input mono" placeholder="e.g. 12-34-56-78" required/>
                  <button type="submit" class="btn btn-primary">Unlock Computer Switches</button>
                </form>`
                  : `
                <div class="panel-box">
                  <h3>Step 2: Turn All 3 Lights GREEN!</h3>
                  <p class="dossier-note">
                    Flip Switches <strong>A, B, C, D</strong> so all 3 Lights turn <strong>GREEN</strong> AND follow <strong>Key Master</strong>'s Extra Rule!
                  </p>
                  <div class="logic-switch-row">
                    ${roomState.computer.switches
                      .map(
                        (val, idx) => `
                      <button type="button" class="logic-switch-btn ${val ? 'on' : ''}" data-comp-switch="${idx}" ${solved ? 'disabled' : ''}>
                        <span>SWITCH ${swNames[idx]}</span>
                        <strong class="mono">${val ? 'ON' : 'OFF'}</strong>
                      </button>`,
                      )
                      .join('')}
                  </div>
                  <div class="relay-row">
                    ${pz.lightLabels
                      .map(
                        (lbl, i) => `
                      <div class="relay-indicator ${lightStates[i] ? 'active' : ''}">
                        <span class="config-label">Light ${i + 1}: ${lightStates[i] ? 'GREEN' : 'RED'}</span>
                        <strong>${escapeHtml(lbl)}</strong>
                      </div>`,
                      )
                      .join('')}
                  </div>
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-top:6px;">
                    <span class="chip ${solved ? 'chip-teal' : 'chip-amber'}">${solved ? 'Pod Door Open!' : 'Locked'}</span>
                    <button type="button" class="btn btn-primary" id="btn-comp-submit-switches" ${solved ? 'disabled' : ''}>
                      ${solved ? 'Unlocked!' : 'Open Escape Pod Door'}
                    </button>
                  </div>
                </div>`
            }
          </div>
        `,
      };
    }

    case 'launch-console': {
      const codeSolved = roomState.launchBay.codeSolved;
      const allLit = areAllLaunchPadsLit(roomState);
      const started = roomState.launchBay.windowStartedAt;
      const rem = started ? Math.max(0, Math.ceil((POD_PAD_WINDOW_MS - (Date.now() - started)) / 1000)) : 15;
      return {
        title: 'Escape Pod Launch Console',
        html: `
          <div class="panel-stack">
            ${
              !codeSolved
                ? `
              <form id="pod-word-form" class="panel-box">
                <h3>Step 1: Enter the Launch Word</h3>
                <p class="dossier-note">Ask <strong>Key Master</strong> for the Launch Word to power up the 4 glowing floor pads!</p>
                <input id="pod-word-input" class="input mono" placeholder="e.g. LIFT" required/>
                <button type="submit" class="btn btn-primary">Power Up Launch Pads</button>
              </form>`
                : `
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <p class="dossier-note">
                  Walk onto all <strong>4 glowing pads</strong> in the room (or tap them below) within <strong>15 seconds</strong>!
                </p>
                <span class="chip ${allLit ? 'chip-teal' : started ? 'chip-crimson' : 'chip-amber'}">
                  ${allLit ? 'READY TO BLAST OFF!' : started ? `${rem}s left` : '15s Window'}
                </span>
              </div>
              <div class="pod-consoles-grid">
                ${LAUNCH_PADS.map((pad) => {
                  const lit = roomState.launchBay.pads[pad.id];
                  return `
                    <div class="pod-console-card ${lit ? 'armed' : ''}">
                      <div style="display:flex; justify-content:space-between; align-items:center;">
                        <strong class="mono">${escapeHtml(pad.label)}</strong>
                        <span class="led ${lit ? 'led-teal' : 'led-amber'}"></span>
                      </div>
                      <span class="dossier-note">${lit ? `Lit by ${escapeHtml(lit.by)}` : 'Stand on floor pad or tap'}</span>
                      <button type="button" class="btn ${lit ? 'btn-teal' : ''}" data-pod-pad="${pad.id}" ${lit ? 'disabled' : ''}>
                        ${lit ? 'PAD GREEN' : `Light ${escapeHtml(pad.label)}`}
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

export function bindSpaceStationPanelEvents(root, { dispatchRoomAction }) {
  // Power Room
  root.querySelectorAll('[data-power-wire]').forEach((sel) => {
    sel.addEventListener('change', () => {
      dispatchRoomAction({
        type: 'POWER_SET_WIRE',
        slotIndex: Number(sel.getAttribute('data-power-wire')),
        colorId: sel.value,
      });
    });
  });
  root.querySelector('#btn-power-breaker')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'POWER_TOGGLE_BREAKER' });
  });
  root.querySelector('#btn-power-submit')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'POWER_SUBMIT' });
  });

  // Radio Room
  const speedSl = root.querySelector('#radio-speed-slider');
  const heightSl = root.querySelector('#radio-height-slider');
  if (speedSl && heightSl) {
    const syncWave = () => {
      const s = Number(speedSl.value);
      const h = Number(heightSl.value);
      root.querySelector('#radio-speed-val').textContent = String(s);
      root.querySelector('#radio-height-val').textContent = String(h);
      root.querySelector('#radio-user-wave')?.setAttribute('d', waveSvgPath(s, h));
    };
    const commitWave = () => {
      dispatchRoomAction({ type: 'RADIO_SET_WAVE', speed: Number(speedSl.value), height: Number(heightSl.value) });
    };
    speedSl.addEventListener('input', syncWave);
    heightSl.addEventListener('input', syncWave);
    speedSl.addEventListener('change', commitWave);
    heightSl.addEventListener('change', commitWave);
  }
  root.querySelector('#btn-radio-wave')?.addEventListener('click', () => {
    if (speedSl && heightSl) {
      dispatchRoomAction({ type: 'RADIO_SET_WAVE', speed: Number(speedSl.value), height: Number(heightSl.value) });
    }
    dispatchRoomAction({ type: 'RADIO_SUBMIT_WAVE' });
  });
  root.querySelector('#radio-word-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const word = root.querySelector('#radio-word-input')?.value || '';
    const pin = root.querySelector('#radio-pin-input')?.value || '';
    dispatchRoomAction({ type: 'RADIO_SUBMIT_WORD', word, pin });
  });

  // Air & Garden Room
  root.querySelectorAll('[data-air-tank]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({
        type: 'AIR_ADJUST_TANK',
        tank: btn.getAttribute('data-air-tank'),
        delta: Number(btn.getAttribute('data-air-delta')),
      });
    });
  });
  root.querySelectorAll('[data-air-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({ type: 'AIR_SET_FILTER', filterColor: btn.getAttribute('data-air-filter') });
    });
  });
  root.querySelector('#btn-air-submit')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'AIR_SUBMIT' });
  });

  // Star Room
  root.querySelectorAll('[data-star-pick]').forEach((el) => {
    const pickStar = () => {
      dispatchRoomAction({ type: 'STAR_TOGGLE', starId: el.getAttribute('data-star-pick') });
    };
    el.addEventListener('click', pickStar);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        pickStar();
      }
    });
  });
  root.querySelector('#btn-star-submit')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'STAR_SUBMIT' });
  });

  // Main Computer
  root.querySelector('#comp-code-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const code = root.querySelector('#comp-code-input')?.value || '';
    dispatchRoomAction({ type: 'COMP_SUBMIT_CODE', code });
  });
  root.querySelectorAll('[data-comp-switch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dispatchRoomAction({ type: 'COMP_TOGGLE_SWITCH', index: Number(btn.getAttribute('data-comp-switch')) });
    });
  });
  root.querySelector('#btn-comp-submit-switches')?.addEventListener('click', () => {
    dispatchRoomAction({ type: 'COMP_SUBMIT_SWITCHES' });
  });

  // Escape Pod Bay
  root.querySelector('#pod-word-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const word = root.querySelector('#pod-word-input')?.value || '';
    dispatchRoomAction({ type: 'POD_SUBMIT_WORD', word });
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
