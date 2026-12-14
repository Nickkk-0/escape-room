/**
 * Multi-Room Arcade Hub View.
 */

import { COMING_SOON_ROOMS, getPlayableRooms } from '../core/registry.js';
import { escapeHtml } from './dom.js';

export function renderHubView(root, { prefillCode = '', defaultName = '', onHostRoom, onSoloRoom, onJoinRoom }) {
  const playable = getPlayableRooms();

  root.innerHTML = `
    <div class="hub-page">
      <header class="hub-topbar">
        <div class="brand-mark">
          <div class="brand-emblem" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="9"/>
              <path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>
              <circle cx="12" cy="12" r="2.5"/>
            </svg>
          </div>
          <div>
            <div class="brand-title">Escape Room // 3D Co-op Missions</div>
            <div class="brand-sub">WALKABLE 3D ROOMS · 1 TO 12+ PLAYERS · PLAY IN BROWSER</div>
          </div>
        </div>
        <span class="chip chip-teal">Public Web Edition</span>
      </header>

      <section class="hub-hero">
        <div>
          <div class="hub-kicker">3D MULTIPLAYER ESCAPE ROOM</div>
          <h1>Walk the Station. Share Clues. Launch Together.</h1>
          <p class="hub-lead">
            Host a room straight from your browser, share the room code or QR invite, and run around a 3D Space Station
            with your crew as blocky astronauts solving fun teamwork puzzles.
          </p>
          <div class="hub-actions">
            <button type="button" class="btn btn-primary" id="hub-quick-host-btn">
              Host Space Station Mission
            </button>
            <button type="button" class="btn" id="hub-quick-solo-btn">
              Launch Solo Preview
            </button>
          </div>
        </div>

        <div class="plate join-box">
          <div class="join-box-header">
            <h2>Join Friends by Code</h2>
            <span class="chip">Room Code</span>
          </div>
          <form id="hub-join-form" class="join-form">
            <div class="config-field">
              <label class="config-label" for="hub-player-name">Your Astronaut Name</label>
              <input id="hub-player-name" class="input" maxlength="20" placeholder="e.g. AstroAlex" value="${escapeHtml(defaultName)}" required/>
            </div>
            <div class="config-field">
              <label class="config-label" for="hub-room-code">6-Character Room Code</label>
              <div class="join-form-row">
                <input id="hub-room-code" class="input join-code-input" maxlength="8" placeholder="ABCD23" value="${escapeHtml(prefillCode)}" required/>
                <button type="submit" class="btn btn-teal">Join Crew</button>
              </div>
            </div>
          </form>
        </div>
      </section>

      <section aria-labelledby="rooms-heading">
        <div class="section-heading">
          <h2 id="rooms-heading">Choose an Escape Room</h2>
          <span>${playable.length} PLAYABLE · ${COMING_SOON_ROOMS.length} COMING SOON</span>
        </div>

        <div class="rooms-grid">
          ${playable
            .map(
              (room) => `
            <article class="plate room-card room-card-playable">
              <div class="room-banner">${room.metadata.bannerSvg}</div>
              <div class="room-body">
                <div>
                  <div class="room-meta-row" style="margin-bottom:10px;">
                    <span class="chip chip-amber">Playable Now</span>
                    <span class="chip">${escapeHtml(room.metadata.difficultyLabel)}</span>
                  </div>
                  <h3 class="room-title">${escapeHtml(room.metadata.title)}</h3>
                  <p class="room-desc" style="margin-top:8px;">${escapeHtml(room.metadata.description)}</p>
                </div>

                <div class="well room-specs">
                  <div>
                    <span class="spec-label">Crew Size</span>
                    <span class="spec-value">${escapeHtml(room.metadata.playersLabel)}</span>
                  </div>
                  <div>
                    <span class="spec-label">Timer</span>
                    <span class="spec-value">${escapeHtml(room.metadata.durationLabel)}</span>
                  </div>
                  <div>
                    <span class="spec-label">World</span>
                    <span class="spec-value">${room.sectors.length} Walkable Rooms</span>
                  </div>
                </div>

                <div class="hub-actions">
                  <button type="button" class="btn btn-primary" data-host-room="${escapeHtml(room.id)}">
                    Host Multiplayer Room
                  </button>
                  <button type="button" class="btn" data-solo-room="${escapeHtml(room.id)}">
                    Play Solo / Test
                  </button>
                </div>
              </div>
            </article>`,
            )
            .join('')}

          ${COMING_SOON_ROOMS.map(
            (card) => `
            <article class="plate room-card room-card-locked">
              <div class="room-banner">${card.emblemSvg}</div>
              <div class="room-body">
                <div>
                  <div class="room-meta-row" style="margin-bottom:8px;">
                    <span class="chip">Coming Soon</span>
                    <span class="chip">${escapeHtml(card.difficultyLabel)}</span>
                  </div>
                  <h3 class="room-title">${escapeHtml(card.title)}</h3>
                  <p class="room-desc" style="margin-top:6px;">${escapeHtml(card.description)}</p>
                </div>
                <div class="well room-specs">
                  <div><span class="spec-label">Crew</span><span class="spec-value">${escapeHtml(card.playersLabel)}</span></div>
                  <div><span class="spec-label">Timer</span><span class="spec-value">${escapeHtml(card.durationLabel)}</span></div>
                  <div><span class="spec-label">Status</span><span class="spec-value">Locked</span></div>
                </div>
              </div>
            </article>`,
          ).join('')}
        </div>
      </section>

      <footer class="hub-footer">
        <span>Escape Room Platform · Modular 3D Plugin Architecture</span>
        <span>
          <a href="https://github.com/Nickkk-0/escape-room" target="_blank" rel="noopener noreferrer">GitHub Repository</a>
          &nbsp;·&nbsp;
          <a href="https://github.com/Nickkk-0/escape-room/blob/main/CONTRIBUTING_ROOMS.md" target="_blank" rel="noopener noreferrer">How to Add a Room</a>
        </span>
      </footer>
    </div>
  `;

  const getCleanName = () => {
    const val = root.querySelector('#hub-player-name')?.value?.trim();
    return val || 'Astro1';
  };

  root.querySelector('#hub-quick-host-btn')?.addEventListener('click', () => {
    onHostRoom('space-station', getCleanName());
  });
  root.querySelector('#hub-quick-solo-btn')?.addEventListener('click', () => {
    onSoloRoom('space-station', getCleanName());
  });

  root.querySelectorAll('[data-host-room]').forEach((btn) => {
    btn.addEventListener('click', () => {
      onHostRoom(btn.getAttribute('data-host-room'), getCleanName());
    });
  });

  root.querySelectorAll('[data-solo-room]').forEach((btn) => {
    btn.addEventListener('click', () => {
      onSoloRoom(btn.getAttribute('data-solo-room'), getCleanName());
    });
  });

  root.querySelector('#hub-join-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = getCleanName();
    const code = (root.querySelector('#hub-room-code')?.value || '').trim().toUpperCase();
    if (!code) return;
    onJoinRoom(code, name);
  });
}
