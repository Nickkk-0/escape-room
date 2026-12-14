/**
 * Persistent Full-Viewport 3D Game Shell & Floating Roblox-Style HUD.
 * Mounts <canvas id="world-canvas"> and <canvas id="world-overlay"> ONCE when entering 'playing',
 * updating only HUD pills, modals, chat log, and clue drawer on state changes.
 */

import { audio } from '../core/audio.js';
import { getAccessibleRoleIds, getRemainingSeconds } from '../core/engine.js';
import { WorldController } from '../engine3d/worldController.js';
import { escapeHtml, formatTimeClock } from './dom.js';

export function mountGameView(
  root,
  { initialSession, roomPlugin, myId, networkStatus, onDispatch, onSendPose, onLeave },
) {
  let session = initialSession;
  let activeHotspotId = null;
  let hintsOpen = false;
  let drawerOpen = false;
  let drawerTab = 'clues'; // 'clues' | 'notes'
  let activeClueRoleId = null;
  let lastSeenRadioId = session.radio[session.radio.length - 1]?.id || null;

  const meInit = session.players.find((p) => p.id === myId) || session.players[0];

  root.innerHTML = `
    <div class="world-stage" id="world-stage">
      <canvas id="world-canvas" class="world-canvas"></canvas>
      <canvas id="world-overlay" class="world-overlay"></canvas>

      <!-- Top Floating HUD -->
      <header class="hud-floating-top">
        <div class="hud-group">
          <div class="hud-pill">
            <span class="led led-teal"></span>
            <span class="hud-room-name" id="hud-current-room">Main Hall</span>
          </div>
          <div class="hud-pill hud-wing-pips" id="hud-pips"></div>
        </div>

        <div class="hud-group">
          <div class="hud-pill">
            <span id="hud-timer" class="hud-timer-digits">--:--</span>
          </div>
        </div>

        <div class="hud-group">
          <span class="chip chip-teal" id="hud-net-chip">${escapeHtml(networkStatus)}</span>
          <button type="button" class="btn btn-sm" id="hud-hints-btn">Hints (0)</button>
          <button type="button" class="btn btn-sm btn-ghost" id="hud-mute-btn">${audio.muted ? 'Muted' : 'Sound'}</button>
          <button type="button" class="btn btn-sm btn-ghost" id="hud-leave-btn">Exit</button>
        </div>
      </header>

      <!-- Center-Bottom Interact Prompt -->
      <div class="hud-interact-wrap">
        <button type="button" class="btn btn-primary hud-interact-btn" id="hud-interact-prompt" hidden>
          [E] Open Console
        </button>
      </div>

      <!-- Bottom-Left Roblox Chat & Emote Bar -->
      <div class="hud-chat-box">
        <div class="hud-chat-log" id="hud-chat-log"></div>
        <form class="hud-chat-form" id="hud-chat-form">
          <input id="hud-chat-input" class="input" maxlength="160" placeholder="Say something (shows bubble)..." />
          <button type="submit" class="btn btn-teal btn-sm">Send</button>
        </form>
        <div class="hud-quick-emotes">
          <button type="button" class="btn btn-sm btn-ghost" id="btn-wave-emote">[F] Wave</button>
          <button type="button" class="btn btn-sm btn-ghost" id="btn-ping-help">Call Crew Here</button>
        </div>
      </div>

      <!-- Bottom-Right Clue Card Toggle & Controls Legend -->
      <div class="hud-bottom-right">
        <div class="controls-legend">
          WASD Move · Space Jump · Drag Look · Q/R Turn Cam · E Open · F Wave
        </div>
        <button type="button" class="btn btn-primary" id="btn-toggle-clues">
          Open Clue Card &amp; Notes
        </button>
      </div>

      <!-- Mobile Touch Controls -->
      <div class="mobile-touch-controls">
        <div class="touch-joystick-pad" id="touch-joystick-pad" aria-label="Movement Joystick">
          <div class="touch-joystick-knob" id="touch-joystick-knob"></div>
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn btn-teal" id="btn-mobile-jump">Jump</button>
          <button type="button" class="btn btn-primary" id="btn-mobile-use" disabled>Use</button>
        </div>
      </div>

      <!-- Slide-Over Clue Card & Shared Notes Drawer -->
      <aside class="clue-drawer" id="clue-drawer" hidden aria-label="Clue Cards and Shared Notes">
        <div class="drawer-header">
          <strong style="font-size:15px;">Crew Clue Cards &amp; Notes</strong>
          <button type="button" class="btn btn-sm btn-ghost" id="btn-close-drawer">Close</button>
        </div>
        <div class="deck-tabs">
          <button type="button" class="deck-tab active" data-drawer-tab="clues">Clue Cards</button>
          <button type="button" class="deck-tab" data-drawer-tab="notes">Shared Notes</button>
        </div>
        <div class="drawer-body" id="clue-drawer-body"></div>
      </aside>

      <!-- Modal Region for Puzzle Consoles & Hints -->
      <div id="game-modal-root"></div>
    </div>
  `;

  const glCanvas = root.querySelector('#world-canvas');
  const overlayCanvas = root.querySelector('#world-overlay');

  const world = new WorldController({
    glCanvas,
    overlayCanvas,
    myId,
    myName: meInit?.name || 'Astro1',
    myRoleId: meInit?.roleId || roomPlugin.roles[0].id,
    session,
    onInteract: (hotspotId) => {
      activeHotspotId = hotspotId;
      world.setModalOpen(true);
      audio.playClick();
      renderModal();
    },
    onStepLaunchPad: (padId) => {
      onDispatch({
        type: 'ROOM_ACTION',
        playerId: myId,
        payload: { type: 'POD_ACTIVATE_PAD', padId },
      });
    },
    onRoomChange: (roomMeta) => {
      const roomLbl = root.querySelector('#hud-current-room');
      if (roomLbl) roomLbl.textContent = roomMeta.name;
      onDispatch({
        type: 'SET_SECTOR',
        playerId: myId,
        sectorId: roomMeta.id,
      });
    },
    onSendPose,
  });

  function updateClock(latestSession) {
    const timerEl = root.querySelector('#hud-timer');
    if (!timerEl) return;
    const rem = getRemainingSeconds(latestSession);
    if (rem === null) {
      timerEl.textContent = 'UNTIMED';
      timerEl.classList.remove('critical');
      return;
    }
    timerEl.textContent = formatTimeClock(rem);
    timerEl.classList.toggle('critical', rem <= 180);
  }

  function renderTopHud() {
    const pipsEl = root.querySelector('#hud-pips');
    if (pipsEl && session.roomState) {
      const pips = roomPlugin.getProgressPips(session.roomState);
      pipsEl.innerHTML = pips
        .map((p) => `<span class="wing-pip ${p.state}" title="${escapeHtml(p.title)}">${escapeHtml(p.code)}</span>`)
        .join('');
    }
    const hintsBtn = root.querySelector('#hud-hints-btn');
    if (hintsBtn) {
      hintsBtn.textContent = `Hints (${session.stats.hintsUsedCount})`;
    }
    updateClock(session);
  }

  function renderChatLog() {
    const logEl = root.querySelector('#hud-chat-log');
    if (!logEl) return;
    const recent = session.radio.slice(-18);
    logEl.innerHTML = recent
      .map(
        (m) => `
        <div class="chat-line ${escapeHtml(m.type)}">
          <strong>${escapeHtml(m.authorName)}:</strong> ${escapeHtml(m.text)}
        </div>`,
      )
      .join('');
    logEl.scrollTop = logEl.scrollHeight;

    // Trigger Roblox speech bubbles for newly arrived chat messages!
    const latest = session.radio[session.radio.length - 1];
    if (latest && latest.id !== lastSeenRadioId) {
      const prevIdx = session.radio.findIndex((item) => item.id === lastSeenRadioId);
      const added = prevIdx === -1 ? [latest] : session.radio.slice(prevIdx + 1);
      for (const msg of added) {
        if (msg.type === 'chat' || msg.type === 'ping') {
          const sender = session.players.find((p) => p.name === msg.authorName);
          if (sender) {
            world.triggerSpeechBubble(sender.id, msg.text);
          }
        }
      }
      lastSeenRadioId = latest.id;
    }
  }

  function renderDrawer() {
    const drawer = root.querySelector('#clue-drawer');
    const body = root.querySelector('#clue-drawer-body');
    if (!drawer || !body) return;
    drawer.hidden = !drawerOpen;

    root.querySelectorAll('[data-drawer-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-drawer-tab') === drawerTab);
    });

    if (!drawerOpen) return;

    if (drawerTab === 'clues') {
      const accessible = getAccessibleRoleIds(session, myId, roomPlugin);
      if (!accessible.includes(activeClueRoleId)) {
        activeClueRoleId = accessible[0];
      }
      const me = session.players.find((p) => p.id === myId);
      const roleObj = roomPlugin.roles.find((r) => r.id === activeClueRoleId) || roomPlugin.roles[0];
      const html = roomPlugin.renderDossier(activeClueRoleId, session.mission);

      body.innerHTML = `
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <div>
              <strong style="font-size:15px;">${escapeHtml(roleObj.name)}</strong>
              <div class="dossier-note">${escapeHtml(roleObj.specialty)}</div>
            </div>
            <span class="chip ${me?.roleId === activeClueRoleId ? 'chip-amber' : 'chip-teal'}">
              ${me?.roleId === activeClueRoleId ? 'Your Suit' : 'Shared Card'}
            </span>
          </div>
          ${
            accessible.length > 1
              ? `
            <div class="role-switcher-strip">
              ${accessible
                .map((rid) => {
                  const r = roomPlugin.roles.find((item) => item.id === rid);
                  return `<button type="button" class="seg-btn ${rid === activeClueRoleId ? 'active' : ''}" data-switch-clue="${escapeHtml(rid)}">${escapeHtml(r ? r.name : rid)}</button>`;
                })
                .join('')}
            </div>`
              : ''
          }
          ${html}
        </div>
      `;

      body.querySelectorAll('[data-switch-clue]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeClueRoleId = btn.getAttribute('data-switch-clue');
          renderDrawer();
        });
      });
    } else {
      const draft = body.querySelector('#pin-input')?.value || '';
      body.innerHTML = `
        <div class="pinboard-wrap">
          <p class="dossier-note">Save codes or clues here for the whole crew to read.</p>
          <form id="pin-form" class="pin-form">
            <input id="pin-input" class="input" maxlength="160" placeholder="Type clue or code..." value="${escapeHtml(draft)}"/>
            <button type="submit" class="btn btn-primary btn-sm">Save</button>
          </form>
          <div class="pin-list">
            ${
              session.pinboard.length === 0
                ? `<p class="dossier-note">No saved notes yet.</p>`
                : session.pinboard
                    .map(
                      (pin) => `
                  <div class="pin-item">
                    <div class="pin-item-meta">
                      <span>${escapeHtml(pin.authorName)}</span>
                      <button type="button" class="btn btn-ghost btn-sm" style="min-height:22px; padding:0 6px;" data-del-pin="${escapeHtml(pin.id)}">×</button>
                    </div>
                    <div class="pin-item-text">${escapeHtml(pin.text)}</div>
                  </div>`,
                    )
                    .join('')
            }
          </div>
        </div>
      `;
      body.querySelector('#pin-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = body.querySelector('#pin-input');
        const text = input?.value?.trim();
        if (!text) return;
        input.value = '';
        onDispatch({ type: 'ADD_PIN', playerId: myId, sectorId: world.currentRoomId, text });
      });
      body.querySelectorAll('[data-del-pin]').forEach((btn) => {
        btn.addEventListener('click', () => {
          onDispatch({ type: 'DELETE_PIN', playerId: myId, pinId: btn.getAttribute('data-del-pin') });
        });
      });
    }
  }

  function renderModal() {
    const modalRoot = root.querySelector('#game-modal-root');
    if (!modalRoot) return;

    if (!activeHotspotId && !hintsOpen) {
      modalRoot.innerHTML = '';
      world.setModalOpen(false);
      return;
    }

    if (hintsOpen) {
      const subsystems = roomPlugin.getHints(session.mission, session.roomState);
      const penaltyNote =
        session.config.hintPenaltySeconds > 0
          ? `Each hint deducts ${Math.round(session.config.hintPenaltySeconds / 60)} minutes from the timer.`
          : 'Hints are free in this session!';
      modalRoot.innerHTML = `
        <div class="modal-backdrop" id="hints-modal-backdrop">
          <div class="plate modal-card" role="dialog" aria-modal="true">
            <div class="modal-header">
              <h2 style="font-size:17px;">Crew Hints</h2>
              <button type="button" class="btn btn-sm btn-ghost" id="hints-modal-close">Close</button>
            </div>
            <div class="modal-body">
              <p class="dossier-note" style="margin-bottom:12px;">${escapeHtml(penaltyNote)}</p>
              ${subsystems
                .map((sub) => {
                  const unlocked = session.hintsUsed.filter((h) => h.subsystemId === sub.id).map((h) => h.tier);
                  const nextTier = [1, 2, 3].find((t) => !unlocked.includes(t));
                  const tierNames = { 1: 'Hint 1: Gentle Nudge', 2: 'Hint 2: Clear Clue', 3: 'Hint 3: Exact Answer' };
                  return `
                    <div class="hint-subsystem">
                      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                        <strong>${escapeHtml(sub.id)}</strong>
                        ${
                          sub.solved
                            ? `<span class="chip chip-teal">Solved</span>`
                            : nextTier
                              ? `<button type="button" class="btn btn-sm" data-hint-sub="${escapeHtml(sub.id)}" data-hint-tier="${nextTier}">Show ${tierNames[nextTier]}</button>`
                              : `<span class="chip chip-amber">All Shown</span>`
                        }
                      </div>
                      ${[1, 2, 3]
                        .filter((t) => unlocked.includes(t))
                        .map((t) => `<div class="hint-tier-box"><strong>${tierNames[t]}:</strong> ${escapeHtml(sub.tiers[t - 1])}</div>`)
                        .join('')}
                    </div>`;
                })
                .join('')}
            </div>
          </div>
        </div>
      `;
      modalRoot.querySelector('#hints-modal-close')?.addEventListener('click', () => {
        hintsOpen = false;
        renderModal();
      });
      modalRoot.querySelector('#hints-modal-backdrop')?.addEventListener('click', (e) => {
        if (e.target.id === 'hints-modal-backdrop') {
          hintsOpen = false;
          renderModal();
        }
      });
      modalRoot.querySelectorAll('[data-hint-sub]').forEach((btn) => {
        btn.addEventListener('click', () => {
          onDispatch({
            type: 'REQUEST_HINT',
            playerId: myId,
            subsystemId: btn.getAttribute('data-hint-sub'),
            tier: Number(btn.getAttribute('data-hint-tier')),
          });
        });
      });
      return;
    }

    // Preserve any text the player is currently typing inside modal inputs
    const savedInputValues = new Map();
    const focusedId = document.activeElement?.id || '';
    modalRoot.querySelectorAll('input').forEach((inp) => {
      if (inp.id && !inp.disabled) {
        savedInputValues.set(inp.id, inp.value);
      }
    });

    const panel = roomPlugin.renderPanel(activeHotspotId, session.roomState, session.mission);
    modalRoot.innerHTML = `
      <div class="modal-backdrop" id="panel-modal-backdrop">
        <div class="plate modal-card" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h2 style="font-size:17px;">${escapeHtml(panel.title)}</h2>
            <button type="button" class="btn btn-sm btn-ghost" id="panel-modal-close">Close</button>
          </div>
          <div class="modal-body" id="panel-modal-body">
            ${panel.html}
          </div>
        </div>
      </div>
    `;

    for (const [id, val] of savedInputValues.entries()) {
      const inp = modalRoot.querySelector(`#${CSS.escape(id)}`);
      if (inp && !inp.disabled) {
        inp.value = val;
      }
    }
    if (focusedId) {
      const ref = modalRoot.querySelector(`#${CSS.escape(focusedId)}`);
      if (ref && !ref.disabled) ref.focus();
    }

    modalRoot.querySelector('#panel-modal-close')?.addEventListener('click', () => {
      activeHotspotId = null;
      renderModal();
    });
    modalRoot.querySelector('#panel-modal-backdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'panel-modal-backdrop') {
        activeHotspotId = null;
        renderModal();
      }
    });

    const bodyEl = modalRoot.querySelector('#panel-modal-body');
    if (bodyEl) {
      roomPlugin.bindPanelEvents(bodyEl, {
        currentSectorId: world.currentRoomId,
        dispatchRoomAction: (payload) => {
          onDispatch({ type: 'ROOM_ACTION', playerId: myId, payload });
        },
      });
    }
  }

  // Wire static shell buttons (only once!)
  root.querySelector('#hud-leave-btn')?.addEventListener('click', onLeave);
  root.querySelector('#hud-mute-btn')?.addEventListener('click', (e) => {
    const muted = audio.toggleMute();
    e.currentTarget.textContent = muted ? 'Muted' : 'Sound';
  });
  root.querySelector('#hud-hints-btn')?.addEventListener('click', () => {
    hintsOpen = true;
    activeHotspotId = null;
    world.setModalOpen(true);
    renderModal();
  });
  root.querySelector('#hud-interact-prompt')?.addEventListener('click', () => {
    world.triggerInteract();
  });
  root.querySelector('#btn-wave-emote')?.addEventListener('click', () => {
    world.triggerWave();
  });
  root.querySelector('#btn-ping-help')?.addEventListener('click', () => {
    onDispatch({ type: 'PING_SECTOR', playerId: myId, sectorId: world.currentRoomId });
  });
  root.querySelector('#btn-toggle-clues')?.addEventListener('click', () => {
    drawerOpen = !drawerOpen;
    renderDrawer();
  });
  root.querySelector('#btn-close-drawer')?.addEventListener('click', () => {
    drawerOpen = false;
    renderDrawer();
  });
  root.querySelectorAll('[data-drawer-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      drawerTab = btn.getAttribute('data-drawer-tab');
      renderDrawer();
    });
  });

  root.querySelector('#hud-chat-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = root.querySelector('#hud-chat-input');
    const text = input?.value?.trim();
    if (!text) return;
    input.value = '';
    world.triggerSpeechBubble(myId, text);
    onDispatch({ type: 'SEND_RADIO', playerId: myId, text });
  });

  // Mobile Touch Joystick & Action Buttons
  const joyPad = root.querySelector('#touch-joystick-pad');
  const joyKnob = root.querySelector('#touch-joystick-knob');
  if (joyPad && joyKnob) {
    let joyPointerId = null;
    const updateStick = (clientX, clientY) => {
      const rect = joyPad.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = rect.width / 2 - 14;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      world.setTouchMove(dx / maxR, dy / maxR);
    };
    joyPad.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      joyPointerId = e.pointerId;
      joyPad.setPointerCapture(e.pointerId);
      updateStick(e.clientX, e.clientY);
    });
    joyPad.addEventListener('pointermove', (e) => {
      if (e.pointerId !== joyPointerId) return;
      updateStick(e.clientX, e.clientY);
    });
    const resetStick = () => {
      joyPointerId = null;
      joyKnob.style.transform = 'translate(-50%, -50%)';
      world.setTouchMove(0, 0);
    };
    joyPad.addEventListener('pointerup', resetStick);
    joyPad.addEventListener('pointercancel', resetStick);
  }
  root.querySelector('#btn-mobile-jump')?.addEventListener('click', () => world.triggerJump());
  root.querySelector('#btn-mobile-use')?.addEventListener('click', () => world.triggerInteract());

  // Tab shortcut opens/closes Clue Cards cleanly (outside inputs)
  const onTabKey = (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'Tab') {
      e.preventDefault();
      drawerOpen = !drawerOpen;
      renderDrawer();
    }
  };
  window.addEventListener('keydown', onTabKey);

  // Initial HUD population
  renderTopHud();
  renderChatLog();

  return {
    update(nextSession, nextNetStatus) {
      session = nextSession;
      const me = session.players.find((p) => p.id === myId);
      world.updateSession(session, me?.roleId);
      const netEl = root.querySelector('#hud-net-chip');
      if (netEl && nextNetStatus) netEl.textContent = nextNetStatus;
      renderTopHud();
      renderChatLog();
      if (drawerOpen) renderDrawer();
      if (activeHotspotId || hintsOpen) renderModal();
    },
    updateClock(latestSession) {
      session = latestSession;
      updateClock(session);
    },
    onRemotePose(pose) {
      world.updateRemotePose(pose);
    },
    destroy() {
      window.removeEventListener('keydown', onTabKey);
      world.destroy();
    },
  };
}
