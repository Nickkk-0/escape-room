/**
 * Persistent Full-Viewport 3D Walkable Waiting Room Lobby View.
 * Shows every connected player immediately in the waiting parlor with only their name,
 * floating Room Code / QR / Host Settings panel, chat speech bubbles, and Start control.
 */

import { audio } from '../core/audio.js';
import { DURATION_OPTIONS } from '../core/engine.js';
import { renderQrSvg } from '../core/qrcode.js';
import { getAvatarAccentHex } from '../engine3d/avatarRig.js';
import { WorldController } from '../engine3d/worldController.js';
import { copyToClipboard, escapeHtml, showToast } from './dom.js';

function detectTouchCapability() {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.matchMedia?.('(pointer: coarse)')?.matches ||
      window.matchMedia?.('(hover: none)')?.matches ||
      navigator.maxTouchPoints > 0 ||
      'ontouchstart' in window ||
      window.innerWidth <= 1024,
  );
}

export function mountWaitingLobbyView(
  root,
  { initialSession, roomPlugin, myId, myName, networkStatus, inviteUrl, onDispatch, onSendPose, onLeave },
) {
  const ui = roomPlugin.ui || {};
  const waitingMap = roomPlugin.waitingWorldMap;
  const durations = roomPlugin.durationOptions || DURATION_OPTIONS;

  let session = initialSession;
  let lastSeenRadioId = session.radio[session.radio.length - 1]?.id || null;
  let touchMode = detectTouchCapability();
  let chatCollapsed = typeof window !== 'undefined' && ((touchMode && window.innerHeight <= 760) || window.innerWidth <= 820);
  const initialIsHost = myId === session.hostId;
  let sidePanelMode =
    initialIsHost && !session.solo && (typeof window === 'undefined' || window.innerWidth >= 900) ? 'invite' : 'none';

  let qrSvg = '';
  if (!session.solo && inviteUrl) {
    try {
      qrSvg = renderQrSvg(inviteUrl, { size: 96 });
    } catch {
      qrSvg = '';
    }
  }

  const meInit = session.players.find((p) => p.id === myId);
  const resolvedMyName = meInit?.name || myName || ui.defaultPlayerName || 'Player';

  root.innerHTML = `
    <div class="world-stage waiting-stage ${touchMode ? 'touch-mode' : ''}" id="waiting-stage">
      <canvas id="world-canvas" class="world-canvas"></canvas>
      <canvas id="world-overlay" class="world-overlay"></canvas>

      <!-- Top Floating HUD -->
      <header class="hud-floating-top">
        <div class="hud-group">
          <div class="hud-pill">
            <span class="led led-amber"></span>
            <span class="hud-room-name">${escapeHtml(roomPlugin.metadata.title)} — Waiting Room</span>
          </div>
          <div class="hud-pill waiting-players-pill" id="waiting-players-pill"></div>
        </div>

        <div class="hud-group">
          <span class="chip chip-teal" id="lobby-net-chip">${escapeHtml(networkStatus)}</span>
          ${
            session.solo
              ? ''
              : `<button type="button" class="btn btn-sm ${sidePanelMode === 'invite' ? 'btn-teal' : ''}" id="waiting-invite-btn">Invite</button>`
          }
          <button type="button" class="btn btn-sm ${sidePanelMode === 'settings' ? 'btn-teal' : ''}" id="waiting-settings-btn">Settings</button>
          <button type="button" class="btn btn-sm" id="hud-pov-btn" title="Switch Camera POV (F)">[F] 1st POV</button>
          <button type="button" class="btn btn-sm ${touchMode ? 'btn-teal' : ''}" id="waiting-joystick-btn" title="Toggle On-Screen Touch Joystick">
            ${touchMode ? 'Joystick: ON' : 'Joystick'}
          </button>
          <button type="button" class="btn btn-sm btn-ghost" id="waiting-mute-btn">${audio.muted ? 'Muted' : 'Sound'}</button>
          <button type="button" class="btn btn-sm btn-ghost" id="waiting-leave-btn">Back to Hub</button>
        </div>
      </header>

      <!-- Collapsible Top-Right Invite / Settings Panel -->
      <aside class="plate waiting-side-panel" id="waiting-side-panel" ${sidePanelMode === 'none' ? 'hidden' : ''}></aside>

      <!-- Center-Bottom Interact Prompt -->
      <div class="hud-interact-wrap">
        <button type="button" class="btn btn-primary hud-interact-btn" id="hud-interact-prompt" hidden>
          [E] Begin Investigation
        </button>
      </div>

      <!-- Bottom-Left Chat & Wave Bar -->
      <div class="hud-chat-box ${chatCollapsed ? 'collapsed' : ''}" id="waiting-chat-box">
        <div class="hud-chat-header">
          <span class="config-label" style="margin:0;">${escapeHtml(ui.chatTitle || 'Manor Chat')}</span>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-toggle-waiting-chat" style="min-height:24px; padding:0 8px; font-size:11px;">
            ${chatCollapsed ? 'Show Chat' : 'Hide'}
          </button>
        </div>
        <div class="hud-chat-body">
          <div class="hud-chat-log" id="waiting-chat-log"></div>
          <form class="hud-chat-form" id="waiting-chat-form">
            <input id="waiting-chat-input" class="input" maxlength="160" placeholder="Say hello (shows bubble)..." />
            <button type="submit" class="btn btn-teal btn-sm">Send</button>
          </form>
          <div class="hud-quick-emotes">
            <button type="button" class="btn btn-sm btn-ghost" id="btn-waiting-wave">[V] Wave</button>
          </div>
        </div>
      </div>

      <!-- Bottom-Right Controls & Start Button -->
      <div class="hud-bottom-right">
        <div class="controls-legend">
          Click View to Look (Esc Cursor) · WASD Move · Space Jump · F POV · Q/R Cam · V Wave
        </div>
        <div id="waiting-start-wrap"></div>
      </div>

      <!-- Mobile & iPad Virtual Joystick + Action Buttons -->
      <div class="mobile-touch-controls" aria-label="Touch Controls">
        <div class="touch-joystick-pad" id="touch-joystick-pad" aria-label="Movement Joystick">
          <span class="joy-dir joy-n" aria-hidden="true">▲</span>
          <span class="joy-dir joy-s" aria-hidden="true">▼</span>
          <span class="joy-dir joy-w" aria-hidden="true">◀</span>
          <span class="joy-dir joy-e" aria-hidden="true">▶</span>
          <div class="touch-joystick-knob" id="touch-joystick-knob"></div>
        </div>
        <div class="touch-action-cluster">
          <button type="button" class="btn btn-ghost touch-action-btn" id="btn-mobile-pov">1st POV</button>
          <button type="button" class="btn btn-ghost touch-action-btn" id="btn-mobile-wave">Wave</button>
          <button type="button" class="btn btn-teal touch-action-btn" id="btn-mobile-jump">Jump</button>
          <button type="button" class="btn btn-primary touch-action-btn" id="btn-mobile-use" disabled>Use</button>
        </div>
      </div>
    </div>
  `;

  const glCanvas = root.querySelector('#world-canvas');
  const overlayCanvas = root.querySelector('#world-overlay');
  const worldStage = root.querySelector('#waiting-stage');

  const world = new WorldController({
    glCanvas,
    overlayCanvas,
    myId,
    myName: resolvedMyName,
    myRoleId: meInit?.roleId || roomPlugin.roles[0].id,
    session,
    roomPlugin,
    worldMap: waitingMap,
    showMiniMap: false,
    onInteract: (hotspotId) => {
      if (hotspotId === 'waiting-start') {
        if (myId === session.hostId) {
          onDispatch({ type: 'START_MISSION', playerId: myId });
        } else {
          showToast('Only the host can start the investigation!', 'amber');
        }
      }
    },
    onSendPose,
  });

  function renderPlayersPill() {
    const el = root.querySelector('#waiting-players-pill');
    if (!el) return;
    const connected = session.players.filter((p) => p.connected !== false);
    const chips = connected
      .map((p) => {
        const dotColor = getAvatarAccentHex(p, roomPlugin.roles);
        const suffix = p.isHost ? ' (Host)' : p.id === myId ? ' (You)' : '';
        return `
          <span class="waiting-player-chip">
            <span class="waiting-player-dot" style="background:${escapeHtml(dotColor)};"></span>
            <span>${escapeHtml(p.name)}${escapeHtml(suffix)}</span>
          </span>`;
      })
      .join('');
    el.innerHTML = `<span class="waiting-player-count">${connected.length} Player${connected.length === 1 ? '' : 's'}</span>${chips}`;
  }

  function renderStartWrap() {
    const el = root.querySelector('#waiting-start-wrap');
    if (!el) return;
    const isHost = myId === session.hostId;
    if (isHost) {
      el.innerHTML = `<button type="button" class="btn btn-primary waiting-start-btn" id="waiting-start-btn">${escapeHtml(ui.launchBtnLabel || 'Begin Investigation')}</button>`;
      el.querySelector('#waiting-start-btn')?.addEventListener('click', () => {
        onDispatch({ type: 'START_MISSION', playerId: myId });
      });
    } else {
      el.innerHTML = `<span class="chip chip-amber waiting-guest-badge">Waiting for Host to Start...</span>`;
    }
  }

  function renderSidePanel() {
    const panel = root.querySelector('#waiting-side-panel');
    const inviteBtn = root.querySelector('#waiting-invite-btn');
    const settingsBtn = root.querySelector('#waiting-settings-btn');
    if (inviteBtn) inviteBtn.classList.toggle('btn-teal', sidePanelMode === 'invite');
    if (settingsBtn) settingsBtn.classList.toggle('btn-teal', sidePanelMode === 'settings');
    if (!panel) return;

    if (sidePanelMode === 'none') {
      panel.hidden = true;
      panel.innerHTML = '';
      return;
    }

    panel.hidden = false;
    const isHost = myId === session.hostId;

    if (sidePanelMode === 'invite') {
      panel.innerHTML = `
        <div class="waiting-panel-head">
          <strong>Invite Players</strong>
          <button type="button" class="btn btn-ghost btn-sm" id="waiting-panel-close" style="min-height:24px; padding:0 8px; font-size:11px;">Hide</button>
        </div>
        <div class="well waiting-code-row">
          <div>
            <span class="config-label">Room Code</span>
            <div class="waiting-code-val">${escapeHtml(session.roomCode)}</div>
          </div>
          <button type="button" class="btn btn-sm" id="waiting-copy-code-btn">Copy Code</button>
        </div>
        <button type="button" class="btn btn-teal btn-sm" id="waiting-copy-link-btn" style="width:100%;">
          Copy Invite Link (?join=${escapeHtml(session.roomCode)})
        </button>
        ${
          qrSvg
            ? `
          <div class="well waiting-qr-row">
            <div class="waiting-qr-box">${qrSvg}</div>
            <p class="dossier-note" style="font-size:11.5px; line-height:1.35;">
              Share the code or link — players appear in this room as soon as they join.
            </p>
          </div>`
            : `<p class="dossier-note" style="font-size:11.5px;">Share the code or link — players appear in this room as soon as they join.</p>`
        }
      `;
      panel.querySelector('#waiting-copy-code-btn')?.addEventListener('click', async () => {
        await copyToClipboard(session.roomCode);
        showToast(`Copied room code ${session.roomCode}`, 'teal');
      });
      panel.querySelector('#waiting-copy-link-btn')?.addEventListener('click', async () => {
        await copyToClipboard(inviteUrl);
        showToast('Copied invite link to clipboard', 'teal');
      });
    } else if (sidePanelMode === 'settings') {
      panel.innerHTML = `
        <div class="waiting-panel-head">
          <strong>Game Settings</strong>
          <span class="chip">${isHost ? 'Host Control' : 'Host Locked'}</span>
        </div>
        <div class="config-field">
          <span class="config-label">Time Limit</span>
          <div class="segmented-group">
            ${durations
              .map((mins) => {
                const active = session.config.durationMinutes === mins;
                return `<button type="button" class="seg-btn ${active ? 'active' : ''}" data-duration-mins="${mins}" ${isHost ? '' : 'disabled'}>${mins === 0 ? 'Untimed' : `${mins}m`}</button>`;
              })
              .join('')}
          </div>
        </div>
        <div class="config-field">
          <span class="config-label">Hints</span>
          <div class="segmented-group">
            <button type="button" class="seg-btn ${session.config.hintPenaltySeconds === 0 ? 'active' : ''}" data-hint-penalty="0" ${isHost ? '' : 'disabled'}>Free Hints</button>
            <button type="button" class="seg-btn ${session.config.hintPenaltySeconds > 0 ? 'active' : ''}" data-hint-penalty="120" ${isHost ? '' : 'disabled'}>−2m / Hint</button>
          </div>
        </div>
        <div class="config-field">
          <span class="config-label">${escapeHtml(ui.seedLabel || 'Case Edition')}</span>
          <div class="well toggle-row" style="padding:7px 10px;">
            <strong class="mono" style="font-size:12px;">${escapeHtml(ui.scriptedBadge || session.config.seed)}</strong>
            <span class="chip chip-amber">Fixed</span>
          </div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" id="waiting-panel-close" style="align-self:flex-end; min-height:26px;">Close</button>
      `;
      panel.querySelectorAll('[data-duration-mins]').forEach((btn) => {
        btn.addEventListener('click', () => {
          onDispatch({
            type: 'UPDATE_CONFIG',
            playerId: myId,
            durationMinutes: Number(btn.getAttribute('data-duration-mins')),
          });
        });
      });
      panel.querySelectorAll('[data-hint-penalty]').forEach((btn) => {
        btn.addEventListener('click', () => {
          onDispatch({
            type: 'UPDATE_CONFIG',
            playerId: myId,
            hintPenaltySeconds: Number(btn.getAttribute('data-hint-penalty')),
          });
        });
      });
    }

    panel.querySelector('#waiting-panel-close')?.addEventListener('click', () => {
      sidePanelMode = 'none';
      renderSidePanel();
    });
  }

  function renderChatLog() {
    const logEl = root.querySelector('#waiting-chat-log');
    if (!logEl) return;
    const recent = session.radio.slice(-14);
    logEl.innerHTML = recent
      .map(
        (m) => `
        <div class="chat-line ${escapeHtml(m.type)}">
          <strong>${escapeHtml(m.authorName)}:</strong> ${escapeHtml(m.text)}
        </div>`,
      )
      .join('');
    logEl.scrollTop = logEl.scrollHeight;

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

  // Wire controls
  root.querySelector('#waiting-leave-btn')?.addEventListener('click', onLeave);
  root.querySelector('#waiting-mute-btn')?.addEventListener('click', (e) => {
    const muted = audio.toggleMute();
    e.currentTarget.textContent = muted ? 'Muted' : 'Sound';
  });
  root.querySelector('#waiting-joystick-btn')?.addEventListener('click', (e) => {
    touchMode = !touchMode;
    worldStage?.classList.toggle('touch-mode', touchMode);
    e.currentTarget.textContent = touchMode ? 'Joystick: ON' : 'Joystick';
    e.currentTarget.classList.toggle('btn-teal', touchMode);
  });
  root.querySelector('#waiting-invite-btn')?.addEventListener('click', () => {
    sidePanelMode = sidePanelMode === 'invite' ? 'none' : 'invite';
    renderSidePanel();
  });
  root.querySelector('#waiting-settings-btn')?.addEventListener('click', () => {
    sidePanelMode = sidePanelMode === 'settings' ? 'none' : 'settings';
    renderSidePanel();
  });
  root.querySelector('#hud-interact-prompt')?.addEventListener('click', () => {
    world.triggerInteract();
  });
  root.querySelector('#btn-waiting-wave')?.addEventListener('click', () => {
    world.triggerWave();
  });
  root.querySelector('#btn-toggle-waiting-chat')?.addEventListener('click', (e) => {
    chatCollapsed = !chatCollapsed;
    root.querySelector('#waiting-chat-box')?.classList.toggle('collapsed', chatCollapsed);
    e.currentTarget.textContent = chatCollapsed ? 'Show Chat' : 'Hide';
  });
  root.querySelector('#waiting-chat-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = root.querySelector('#waiting-chat-input');
    const text = input?.value?.trim();
    if (!text) return;
    input.value = '';
    world.triggerSpeechBubble(myId, text);
    onDispatch({ type: 'SEND_RADIO', playerId: myId, text });
  });

  // Mobile & iPad Virtual Joystick + Action Buttons
  const joyPad = root.querySelector('#touch-joystick-pad');
  const joyKnob = root.querySelector('#touch-joystick-knob');
  if (joyPad && joyKnob) {
    let joyPointerId = null;
    const updateStick = (clientX, clientY) => {
      const rect = joyPad.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = Math.max(24, rect.width / 2 - 16);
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
      e.preventDefault();
      e.stopPropagation();
      joyPointerId = e.pointerId;
      try {
        joyPad.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture unsupported
      }
      updateStick(e.clientX, e.clientY);
    });
    joyPad.addEventListener('pointermove', (e) => {
      if (e.pointerId !== joyPointerId) return;
      e.stopPropagation();
      updateStick(e.clientX, e.clientY);
    });
    const resetStick = (e) => {
      if (joyPointerId !== null && e.pointerId !== undefined && e.pointerId !== joyPointerId) return;
      joyPointerId = null;
      joyKnob.style.transform = 'translate(-50%, -50%)';
      world.setTouchMove(0, 0);
    };
    joyPad.addEventListener('pointerup', resetStick);
    joyPad.addEventListener('pointercancel', resetStick);
  }

  root.querySelector('#hud-pov-btn')?.addEventListener('click', () => world.cycleCameraMode());
  root.querySelector('#btn-mobile-pov')?.addEventListener('click', () => world.cycleCameraMode());
  root.querySelector('#btn-mobile-jump')?.addEventListener('click', () => world.triggerJump());
  root.querySelector('#btn-mobile-use')?.addEventListener('click', () => world.triggerInteract());
  root.querySelector('#btn-mobile-wave')?.addEventListener('click', () => world.triggerWave());

  // Initial render
  renderPlayersPill();
  renderStartWrap();
  renderSidePanel();
  renderChatLog();

  return {
    update(nextSession, nextNetStatus) {
      session = nextSession;
      const me = session.players.find((p) => p.id === myId);
      world.updateSession(session, me?.roleId);
      const netEl = root.querySelector('#lobby-net-chip');
      if (netEl && nextNetStatus) netEl.textContent = nextNetStatus;
      renderPlayersPill();
      renderStartWrap();
      renderChatLog();
      if (sidePanelMode === 'settings') renderSidePanel();
    },
    onRemotePose(pose) {
      world.updateRemotePose(pose);
    },
    destroy() {
      world.destroy();
    },
  };
}
