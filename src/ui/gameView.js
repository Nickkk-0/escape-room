/**
 * Persistent Full-Viewport 3D Game Shell & Floating Roblox-Style HUD.
 * Includes Room Entry Banner, Airlock Fade Curtain, Auto-Updating Notebook Tab,
 * Embedded Per-Puzzle Hints, and Mobile/iPad Touch Joystick.
 */

import { audio } from '../core/audio.js';
import { getAccessibleRoleIds, getRemainingSeconds } from '../core/engine.js';
import { SPACE_STATION_WORLD_MAP } from '../engine3d/stationMap.js';
import { WorldController } from '../engine3d/worldController.js';
import { escapeHtml, formatTimeClock } from './dom.js';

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

export function mountGameView(
  root,
  { initialSession, roomPlugin, myId, myName, networkStatus, onDispatch, onSendPose, onLeave },
) {
  const worldMap = roomPlugin.worldMap || SPACE_STATION_WORLD_MAP;
  const ui = roomPlugin.ui || {};
  const defaultRoomId = worldMap.rooms[0].id;
  const notebookLabel = ui.notebookTabLabel || 'Notebook';

  let session = initialSession;
  let activeHotspotId = null;
  let hintsOpen = false;
  let drawerOpen = false;
  let drawerTab = 'clues'; // 'clues' | 'notebook' | 'notes'
  let activeClueRoleId = null;
  let lastSeenRadioId = session.radio[session.radio.length - 1]?.id || null;
  let touchMode = detectTouchCapability();
  let chatCollapsed = typeof window !== 'undefined' && ((touchMode && window.innerHeight <= 760) || window.innerWidth <= 820);
  let bannerTimer = null;
  let fadeTimer = null;

  const meInit = session.players.find((p) => p.id === myId) || session.players[0];
  const resolvedMyName = meInit?.id === myId ? meInit.name : myName || meInit?.name || ui.defaultPlayerName || 'Player';

  root.innerHTML = `
    <div class="world-stage ${touchMode ? 'touch-mode' : ''}" id="world-stage">
      <canvas id="world-canvas" class="world-canvas"></canvas>
      <canvas id="world-overlay" class="world-overlay"></canvas>

      <!-- Room Transition Curtain & Entry Banner -->
      <div class="room-fade-curtain" id="room-fade-curtain" aria-hidden="true"></div>
      <div class="room-entry-banner" id="room-entry-banner" aria-live="polite"></div>

      <!-- Top Floating HUD -->
      <header class="hud-floating-top">
        <div class="hud-group">
          <div class="hud-pill">
            <span class="led led-teal" id="hud-room-led"></span>
            <span class="hud-room-name" id="hud-current-room">${escapeHtml(worldMap.rooms[0].name)}</span>
          </div>
          <div class="hud-pill hud-wing-pips" id="hud-pips"></div>
          <div class="hud-pill hud-crew-pill" id="hud-crew-loc" hidden></div>
        </div>

        <div class="hud-group">
          <div class="hud-pill">
            <span id="hud-timer" class="hud-timer-digits">--:--</span>
          </div>
        </div>

        <div class="hud-group">
          <span class="chip chip-teal" id="hud-net-chip">${escapeHtml(networkStatus)}</span>
          <button type="button" class="btn btn-sm" id="hud-pov-btn" title="Switch Camera POV (F)">[F] 1st POV</button>
          <button type="button" class="btn btn-sm ${touchMode ? 'btn-teal' : ''}" id="hud-joystick-btn" title="Toggle On-Screen Touch Joystick">
            ${touchMode ? 'Joystick: ON' : 'Joystick'}
          </button>
          <button type="button" class="btn btn-sm" id="hud-hints-btn">Hints (0)</button>
          <button type="button" class="btn btn-sm btn-ghost" id="hud-mute-btn">${audio.muted ? 'Muted' : 'Sound'}</button>
          <button type="button" class="btn btn-sm btn-ghost" id="hud-leave-btn">Exit</button>
        </div>
      </header>

      <!-- Center-Bottom Held Item Bar & Interact Prompt -->
      <div class="hud-interact-wrap">
        <div class="hud-held-bar" id="hud-held-bar" hidden>
          <span class="hud-held-label" id="hud-held-label">Hands Empty</span>
          <button type="button" class="btn btn-sm" id="hud-uv-btn" hidden>[U] UV: OFF</button>
          <button type="button" class="btn btn-sm btn-ghost" id="hud-drop-btn" hidden>[G] Drop</button>
        </div>
        <button type="button" class="btn btn-primary hud-interact-btn" id="hud-interact-prompt" hidden>
          [E] Inspect
        </button>
      </div>

      <!-- Bottom-Left Chat & Emote Bar -->
      <div class="hud-chat-box ${chatCollapsed ? 'collapsed' : ''}" id="hud-chat-box">
        <div class="hud-chat-header">
          <span class="config-label" style="margin:0;">${escapeHtml(ui.chatTitle || 'Crew Radio')}</span>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-toggle-chat" style="min-height:24px; padding:0 8px; font-size:11px;">
            ${chatCollapsed ? 'Show Chat' : 'Hide'}
          </button>
        </div>
        <div class="hud-chat-body">
          <div class="hud-chat-log" id="hud-chat-log"></div>
          <form class="hud-chat-form" id="hud-chat-form">
            <input id="hud-chat-input" class="input" maxlength="160" placeholder="${escapeHtml(ui.chatPlaceholder || 'Say something (shows bubble)...')}" />
            <button type="submit" class="btn btn-teal btn-sm">Send</button>
          </form>
          <div class="hud-quick-emotes">
            <button type="button" class="btn btn-sm btn-ghost" id="btn-wave-emote">[V] Wave</button>
            <button type="button" class="btn btn-sm btn-ghost" id="btn-ping-help">${escapeHtml(ui.callHelpLabel || 'Call Crew Here')}</button>
          </div>
        </div>
      </div>

      <!-- Bottom-Right Drawer Toggle + Controls Legend -->
      <div class="hud-bottom-right">
        <div class="controls-legend">
          Click View to Look (Esc Cursor) · WASD Move · Space Jump · F POV · E / Right-Click Use · U UV · G Drop · Tab ${escapeHtml(notebookLabel)}
        </div>
        <button type="button" class="btn btn-primary" id="btn-toggle-clues">
          ${escapeHtml(ui.drawerToggleLabel || 'Clue Cards & Notebook')}
        </button>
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

      <!-- Slide-Over Case Brief, Case File & Notes Drawer -->
      <aside class="clue-drawer" id="clue-drawer" hidden aria-label="Case Brief, Case File, and Notes">
        <div class="drawer-header">
          <strong style="font-size:15px;">${escapeHtml(ui.drawerTitle || 'Crew Drawer')}</strong>
          <button type="button" class="btn btn-sm btn-ghost" id="btn-close-drawer">Close</button>
        </div>
        <div class="deck-tabs">
          <button type="button" class="deck-tab active" data-drawer-tab="clues">${escapeHtml(ui.clueTabLabel || 'Clue Cards')}</button>
          <button type="button" class="deck-tab" data-drawer-tab="notebook" id="tab-notebook-btn">${escapeHtml(notebookLabel)} (1)</button>
          <button type="button" class="deck-tab" data-drawer-tab="notes">${escapeHtml(ui.notesTabLabel || 'Notes')}</button>
        </div>
        <div class="drawer-body" id="clue-drawer-body"></div>
      </aside>

      <!-- Modal Region for Puzzle Panels & Hints -->
      <div id="game-modal-root"></div>
    </div>
  `;

  const glCanvas = root.querySelector('#world-canvas');
  const overlayCanvas = root.querySelector('#world-overlay');
  const worldStage = root.querySelector('#world-stage');

  function showRoomBanner(roomMeta, withFade = false) {
    if (!roomMeta) return;
    const banner = root.querySelector('#room-entry-banner');
    const curtain = root.querySelector('#room-fade-curtain');

    if (withFade && curtain) {
      if (fadeTimer) window.clearTimeout(fadeTimer);
      curtain.classList.add('active');
      fadeTimer = window.setTimeout(() => {
        curtain.classList.remove('active');
      }, 240);
    }

    if (banner) {
      if (bannerTimer) window.clearTimeout(bannerTimer);
      banner.style.setProperty('--room-accent', roomMeta.color || '#e8a435');
      const isSingleHall = worldMap.rooms.length === 1;
      const kicker = isSingleHall
        ? (roomMeta.subtitle || 'UNIFIED HALL').toUpperCase()
        : `ROOM ${String(roomMeta.index || 1).padStart(2, '0')} / ${String(worldMap.rooms.length).padStart(2, '0')}`;
      banner.innerHTML = `
        <div class="room-banner-kicker">${escapeHtml(kicker)}</div>
        <div class="room-banner-title">${escapeHtml(roomMeta.name)}</div>
        <div class="room-banner-sub">${escapeHtml(roomMeta.cue || roomMeta.solCue || '')}</div>
      `;
      banner.classList.add('visible');
      bannerTimer = window.setTimeout(() => {
        banner.classList.remove('visible');
      }, 3000);
    }
  }

  const world = new WorldController({
    glCanvas,
    overlayCanvas,
    myId,
    myName: resolvedMyName,
    myRoleId: meInit?.roleId || roomPlugin.roles[0].id,
    session,
    roomPlugin,
    onInteract: (hotspotId) => {
      if (roomPlugin.handleDirectInteract) {
        const directPayload = roomPlugin.handleDirectInteract(hotspotId, session.roomState, session.mission, myId);
        if (directPayload) {
          const needsDropLoc =
            directPayload.type === 'PICKUP_ITEM' ||
            directPayload.type === 'STUDY_TAKE_VIAL' ||
            directPayload.type === 'STUDY_RESCUE_LETTER2';
          const payloadWithLoc = needsDropLoc
            ? { ...directPayload, dropLoc: world.getDropLocation() }
            : directPayload;
          onDispatch({ type: 'ROOM_ACTION', playerId: myId, payload: payloadWithLoc });
          return;
        }
      }
      activeHotspotId = hotspotId;
      world.setModalOpen(true);
      audio.playClick();
      renderModal();
    },
    onToggleUv: () => {
      if (roomPlugin.id === 'midnight-will') {
        onDispatch({
          type: 'ROOM_ACTION',
          playerId: myId,
          payload: { type: 'TOGGLE_UV', x: world.local.x, z: world.local.z },
        });
      }
    },
    onDropItem: (dropLoc) => {
      if (roomPlugin.id === 'midnight-will') {
        const loc = dropLoc || world.getDropLocation();
        onDispatch({ type: 'ROOM_ACTION', playerId: myId, payload: { type: 'DROP_ITEM', dropLoc: loc, ...loc } });
      }
    },
    onStepLaunchPad: (padId) => {
      onDispatch({
        type: 'ROOM_ACTION',
        playerId: myId,
        payload: { type: 'POD_ACTIVATE_PAD', padId },
      });
    },
    onRoomChange: (roomMeta, didTransition) => {
      const roomLbl = root.querySelector('#hud-current-room');
      const roomLed = root.querySelector('#hud-room-led');
      if (roomLbl) roomLbl.textContent = roomMeta.name;
      if (roomLed) roomLed.style.background = roomMeta.color || '';
      if (didTransition) {
        audio.playSuccess();
        showRoomBanner(roomMeta, true);
      }
      onDispatch({
        type: 'SET_SECTOR',
        playerId: myId,
        sectorId: world.currentZone?.id || roomMeta.id,
      });
    },
    onZoneChange: (zone) => {
      if (!zone) return;
      const roomLbl = root.querySelector('#hud-current-room');
      const roomLed = root.querySelector('#hud-room-led');
      if (roomLbl) roomLbl.textContent = `Vance Manor · ${zone.name}`;
      if (roomLed) roomLed.style.background = zone.color || '';
      onDispatch({
        type: 'SET_SECTOR',
        playerId: myId,
        sectorId: zone.id,
      });
    },
    onSendPose,
  });

  function updateClock(latestSession) {
    const timerEl = root.querySelector('#hud-timer');
    if (timerEl) {
      const rem = getRemainingSeconds(latestSession);
      if (rem === null) {
        timerEl.textContent = 'UNTIMED';
        timerEl.classList.remove('critical');
      } else {
        timerEl.textContent = formatTimeClock(rem);
        timerEl.classList.toggle('critical', rem <= 180);
      }
    }
    const podChip = root.querySelector('#pod-window-chip');
    if (podChip && latestSession.roomState?.launchBay?.windowStartedAt && !latestSession.roomState?.launchBay?.launched) {
      const remSec = Math.max(0, Math.ceil((20000 - (Date.now() - latestSession.roomState.launchBay.windowStartedAt)) / 1000));
      podChip.textContent = `${remSec}s left`;
    }
  }

  function renderHeldBar() {
    const bar = root.querySelector('#hud-held-bar');
    const lbl = root.querySelector('#hud-held-label');
    const uvBtn = root.querySelector('#hud-uv-btn');
    const dropBtn = root.querySelector('#hud-drop-btn');
    if (!bar || !lbl) return;
    const rs = session.roomState;
    if (!rs || roomPlugin.id !== 'midnight-will') {
      bar.hidden = true;
      return;
    }
    const heldId = rs.heldItems?.[myId] || null;
    const holdingUv = heldId === 'uv-flashlight';
    const uvOn = Boolean(holdingUv && rs.uvOnByPlayer?.[myId]);

    if (!heldId) {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;
    const prettyNames = {
      'uv-flashlight': 'UV Flashlight',
      'jar-foxglove': 'Foxglove Plant Jar',
      'jar-hemlock': 'Hemlock Plant Jar',
      'jar-belladonna': 'Belladonna Plant Jar',
      'bottle-1': 'Unmarked Bottle #1',
      'bottle-2': 'Unmarked Bottle #2',
      'bottle-3': 'Unmarked Bottle #3',
      'bottle-4': 'Unmarked Bottle #4',
      'fireplace-tongs': 'Brass Fireplace Tongs',
      'letter-half-2': 'Charred Letter Half #2',
      'jc-vial': 'Empty Foxglove Vial ("J.C.")',
      'signed-will': 'Signed Will & Exit Key',
    };
    lbl.textContent = `Holding: ${prettyNames[heldId] || heldId}`;
    if (uvBtn) {
      uvBtn.hidden = !holdingUv;
      uvBtn.textContent = uvOn ? '[U] UV: ON' : '[U] UV: OFF';
      uvBtn.classList.toggle('btn-teal', uvOn);
    }
    if (dropBtn) {
      dropBtn.hidden = !heldId;
    }
  }

  function renderTopHud() {
    const curMeta = worldMap.getRoomMeta(world.currentRoomId);
    const liveZone = worldMap.getZoneAt ? worldMap.getZoneAt(world.local.x, world.local.z) : null;
    const roomLbl = root.querySelector('#hud-current-room');
    const roomLed = root.querySelector('#hud-room-led');
    if (roomLbl) {
      roomLbl.textContent = liveZone ? `Vance Manor · ${liveZone.name}` : curMeta.name;
    }
    if (roomLed && liveZone?.color) {
      roomLed.style.background = liveZone.color;
    }

    const pipsEl = root.querySelector('#hud-pips');
    if (pipsEl && session.roomState) {
      const pips = roomPlugin.getProgressPips(session.roomState);
      pipsEl.innerHTML = pips
        .map((p) => `<span class="wing-pip ${p.state}" title="${escapeHtml(p.title)}">${escapeHtml(p.code)}</span>`)
        .join('');
    }

    const crewLocEl = root.querySelector('#hud-crew-loc');
    if (crewLocEl) {
      const connected = session.players.filter((p) => p.connected !== false);
      if (connected.length > 1) {
        if (worldMap.getZoneAt) {
          const others = connected.filter((p) => p.id !== myId);
          const list = (others.length ? others : connected).map((p) => {
            const zId = p.id === myId ? liveZone?.id || 'detective' : p.sectorId || 'detective';
            const zMeta = (worldMap.zones || []).find((z) => z.id === zId);
            const areaName = zMeta ? zMeta.name : worldMap.getRoomMeta(zId).name;
            return `${p.name} (${areaName})`;
          });
          crewLocEl.hidden = false;
          crewLocEl.textContent = list.join(' · ');
        } else {
          const counts = new Map();
          for (const p of connected) {
            const rid = p.id === myId ? world.currentRoomId : p.sectorId || defaultRoomId;
            const rm = worldMap.getRoomMeta(rid);
            counts.set(rm.code, (counts.get(rm.code) || 0) + 1);
          }
          const summary = Array.from(counts.entries())
            .map(([code, n]) => `${n} in ${code}`)
            .join(' · ');
          crewLocEl.hidden = false;
          crewLocEl.textContent = summary;
        }
      } else {
        crewLocEl.hidden = true;
      }
    }

    const nbTab = root.querySelector('#tab-notebook-btn');
    if (nbTab) {
      const noteCount = session.roomState?.notebook?.length || 0;
      const invCount = session.roomState?.inventory?.length || 0;
      nbTab.textContent = `${notebookLabel} (${noteCount + invCount})`;
    }

    const hintsBtn = root.querySelector('#hud-hints-btn');
    if (hintsBtn) {
      hintsBtn.textContent = `Hints (${session.stats.hintsUsedCount})`;
    }
    renderHeldBar();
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
      const hasRoles = roomPlugin.roles.length > 1;
      const accessible = getAccessibleRoleIds(session, myId, roomPlugin);
      if (!accessible.includes(activeClueRoleId)) {
        activeClueRoleId = accessible[0];
      }
      const me = session.players.find((p) => p.id === myId);
      const roleObj = roomPlugin.roles.find((r) => r.id === activeClueRoleId) || roomPlugin.roles[0];
      const html = roomPlugin.renderDossier(activeClueRoleId, session.mission);

      if (!hasRoles) {
        body.innerHTML = html;
      } else {
        body.innerHTML = `
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
              <div>
                <strong style="font-size:15px;">${escapeHtml(roleObj.name)}</strong>
                <div class="dossier-note">${escapeHtml(roleObj.specialty)}</div>
              </div>
              <span class="chip ${me?.roleId === activeClueRoleId ? 'chip-amber' : 'chip-teal'}">
                ${me?.roleId === activeClueRoleId ? escapeHtml(ui.yourRoleLabel || 'Your Suit') : escapeHtml(ui.sharedRoleLabel || 'Shared Card')}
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
      }
    } else if (drawerTab === 'notebook') {
      const entries = session.roomState?.notebook || [];
      const inventory = session.roomState?.inventory || [];
      const invHtml =
        inventory.length > 0
          ? `
          <div class="mw-evidence-section">
            <div class="config-label" style="margin-bottom:6px;">Carried Evidence &amp; Items (${inventory.length})</div>
            <div class="mw-evidence-grid">
              ${inventory
                .map(
                  (item) => `
                <div class="mw-evidence-chip">
                  <div class="mw-evidence-head">
                    <strong>${escapeHtml(item.name)}</strong>
                    <span class="chip chip-teal" style="font-size:10px; padding:1px 6px;">${escapeHtml(item.room || 'Item')}</span>
                  </div>
                  ${item.note ? `<div class="dossier-note" style="font-size:11.5px;">${escapeHtml(item.note)}</div>` : ''}
                </div>`,
                )
                .join('')}
            </div>
          </div>`
          : '';
      body.innerHTML = `
        <div class="notebook-list">
          <p class="dossier-note">${escapeHtml(ui.notebookIntro || 'Key facts discovered across rooms are saved here automatically.')}</p>
          ${invHtml}
          ${
            entries.length === 0
              ? `<p class="dossier-note">No entries yet.</p>`
              : entries
                  .map(
                    (entry) => `
                  <div class="notebook-card">
                    <div class="notebook-card-head">
                      <span class="chip chip-amber">${escapeHtml(entry.roomLabel || 'Log')}</span>
                      <strong>${escapeHtml(entry.title)}</strong>
                    </div>
                    <ul class="clue-bullet-list" style="margin-top:6px;">
                      ${(entry.facts || []).map((f) => `<li>${escapeHtml(f)}</li>`).join('')}
                    </ul>
                  </div>`,
                  )
                  .join('')
          }
        </div>
      `;
    } else {
      const draft = body.querySelector('#pin-input')?.value || '';
      body.innerHTML = `
        <div class="pinboard-wrap">
          <p class="dossier-note">Jot down quick shared notes or observations for everyone to see.</p>
          <form id="pin-form" class="pin-form">
            <input id="pin-input" class="input" maxlength="160" placeholder="Type clue or note..." value="${escapeHtml(draft)}"/>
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

  function renderHintBoxHtml(sub, tierNames) {
    const unlocked = session.hintsUsed.filter((h) => h.subsystemId === sub.id).map((h) => h.tier);
    const nextTier = [1, 2, 3].find((t) => !unlocked.includes(t));
    return `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
        <div>
          <strong>${escapeHtml(sub.title || sub.id)}</strong>
          ${sub.roomTitle ? `<div class="dossier-note" style="font-size:11px;">${escapeHtml(sub.roomTitle)}</div>` : ''}
        </div>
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
    `;
  }

  function bindHintButtons(container) {
    container.querySelectorAll('[data-hint-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        onDispatch({
          type: 'REQUEST_HINT',
          playerId: myId,
          subsystemId: btn.getAttribute('data-hint-sub'),
          tier: Number(btn.getAttribute('data-hint-tier')),
        });
      });
    });
  }

  function renderModal() {
    const modalRoot = root.querySelector('#game-modal-root');
    if (!modalRoot) return;

    if (!activeHotspotId && !hintsOpen) {
      modalRoot.innerHTML = '';
      world.setModalOpen(false);
      return;
    }

    const tierNames = { 1: 'Hint 1: Nudge', 2: 'Hint 2: Clear Clue', 3: 'Hint 3: Answer' };
    const allHints = roomPlugin.getHints(session.mission, session.roomState);

    if (hintsOpen) {
      const visibleHints = allHints.filter(
        (sub) => !sub.roomId || !roomPlugin.isRoomUnlocked || roomPlugin.isRoomUnlocked(session.roomState, sub.roomId),
      );
      const penaltyNote =
        session.config.hintPenaltySeconds > 0
          ? `Each hint deducts ${Math.round(session.config.hintPenaltySeconds / 60)} minutes from the timer.`
          : 'Hints are free in this session!';
      modalRoot.innerHTML = `
        <div class="modal-backdrop" id="hints-modal-backdrop">
          <div class="plate modal-card" role="dialog" aria-modal="true">
            <div class="modal-header">
              <h2 style="font-size:17px;">${escapeHtml(ui.hintsModalTitle || 'Hints (Unlocked Rooms)')}</h2>
              <button type="button" class="btn btn-sm btn-ghost" id="hints-modal-close">Close</button>
            </div>
            <div class="modal-body">
              <p class="dossier-note" style="margin-bottom:12px;">${escapeHtml(penaltyNote)}</p>
              ${visibleHints.map((sub) => `<div class="hint-subsystem">${renderHintBoxHtml(sub, tierNames)}</div>`).join('')}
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
      bindHintButtons(modalRoot);
      return;
    }

    const savedInputValues = new Map();
    const focusedId = document.activeElement?.id || '';
    modalRoot.querySelectorAll('input:not([type="range"]), select[data-preserve-value]').forEach((inp) => {
      if (inp.id && !inp.disabled) {
        savedInputValues.set(inp.id, inp.value);
      }
    });

    const panel = roomPlugin.renderPanel(activeHotspotId, session.roomState, session.mission);
    const matchedHint = allHints.find((h) => h.id === activeHotspotId);

    modalRoot.innerHTML = `
      <div class="modal-backdrop" id="panel-modal-backdrop">
        <div class="plate modal-card" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h2 style="font-size:17px;">${escapeHtml(panel.title)}</h2>
            <button type="button" class="btn btn-sm btn-ghost" id="panel-modal-close">Close</button>
          </div>
          <div class="modal-body" id="panel-modal-body">
            ${panel.html}
            ${
              matchedHint
                ? `<div class="modal-inline-hint">${renderHintBoxHtml(matchedHint, tierNames)}</div>`
                : ''
            }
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
        mission: session.mission,
        dispatchRoomAction: (payload) => {
          onDispatch({ type: 'ROOM_ACTION', playerId: myId, payload });
        },
      });
      bindHintButtons(bodyEl);
    }
  }

  // Wire static shell buttons
  root.querySelector('#hud-leave-btn')?.addEventListener('click', onLeave);
  root.querySelector('#hud-mute-btn')?.addEventListener('click', (e) => {
    const muted = audio.toggleMute();
    e.currentTarget.textContent = muted ? 'Muted' : 'Sound';
  });
  root.querySelector('#hud-joystick-btn')?.addEventListener('click', (e) => {
    touchMode = !touchMode;
    worldStage?.classList.toggle('touch-mode', touchMode);
    e.currentTarget.textContent = touchMode ? 'Joystick: ON' : 'Joystick';
    e.currentTarget.classList.toggle('btn-teal', touchMode);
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
  root.querySelector('#hud-uv-btn')?.addEventListener('click', () => {
    if (roomPlugin.id === 'midnight-will') {
      onDispatch({
        type: 'ROOM_ACTION',
        playerId: myId,
        payload: { type: 'TOGGLE_UV', x: world.local.x, z: world.local.z },
      });
    }
  });
  root.querySelector('#hud-drop-btn')?.addEventListener('click', () => {
    if (roomPlugin.id === 'midnight-will') {
      const loc = world.getDropLocation();
      onDispatch({ type: 'ROOM_ACTION', playerId: myId, payload: { type: 'DROP_ITEM', dropLoc: loc, ...loc } });
    }
  });
  root.querySelector('#btn-wave-emote')?.addEventListener('click', () => {
    world.triggerWave();
  });
  root.querySelector('#btn-ping-help')?.addEventListener('click', () => {
    onDispatch({ type: 'PING_SECTOR', playerId: myId, sectorId: world.currentZone?.id || world.currentRoomId });
  });
  root.querySelector('#btn-toggle-chat')?.addEventListener('click', (e) => {
    chatCollapsed = !chatCollapsed;
    root.querySelector('#hud-chat-box')?.classList.toggle('collapsed', chatCollapsed);
    e.currentTarget.textContent = chatCollapsed ? 'Show Chat' : 'Hide';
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

  // Tab shortcut opens/closes Clue Drawer
  const onTabKey = (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'Tab') {
      e.preventDefault();
      drawerOpen = !drawerOpen;
      if (drawerOpen) world.exitPointerLock();
      renderDrawer();
    }
  };
  window.addEventListener('keydown', onTabKey);

  // Initial HUD population + Room 1 Entry Banner
  renderTopHud();
  renderChatLog();
  showRoomBanner(worldMap.getRoomMeta(world.currentRoomId), false);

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
      if (bannerTimer) window.clearTimeout(bannerTimer);
      if (fadeTimer) window.clearTimeout(fadeTimer);
      window.removeEventListener('keydown', onTabKey);
      world.destroy();
    },
  };
}
