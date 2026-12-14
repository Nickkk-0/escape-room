/**
 * Mission Staging Lobby View with Suit Colors, QR Invite, Host Config, and Crew Roster.
 */

import { DURATION_OPTIONS } from '../core/engine.js';
import { randomCode } from '../core/prng.js';
import { renderQrSvg } from '../core/qrcode.js';
import { copyToClipboard, escapeHtml, showToast } from './dom.js';

export function renderLobbyView(
  root,
  { session, roomPlugin, myId, networkStatus, inviteUrl, onDispatch, onLeave },
) {
  const isHost = myId === session.hostId;
  const me = session.players.find((p) => p.id === myId);
  const myRoleId = me?.roleId || roomPlugin.roles[0].id;
  const connectedCount = session.players.filter((p) => p.connected !== false).length;

  let qrSvg = '';
  if (!session.solo && inviteUrl) {
    try {
      qrSvg = renderQrSvg(inviteUrl, { size: 112 });
    } catch {
      qrSvg = '';
    }
  }

  root.innerHTML = `
    <div class="lobby-page">
      <header class="lobby-header">
        <div class="lobby-title-block">
          <h1>${escapeHtml(roomPlugin.metadata.title)} — Crew Lobby</h1>
          <p>Pick your colored space suit &amp; Clue Card, then launch into the 3D station!</p>
        </div>
        <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
          <span id="lobby-net-chip" class="chip chip-teal">${escapeHtml(networkStatus)}</span>
          <button type="button" class="btn btn-ghost btn-sm" id="lobby-leave-btn">Back to Hub</button>
        </div>
      </header>

      <div class="lobby-layout">
        <aside class="lobby-sidebar">
          ${
            session.solo
              ? `
            <div class="plate invite-card">
              <h2>Solo / Preview Mode</h2>
              <p class="dossier-note">
                Testing or playing solo! Any unassigned Clue Cards automatically unlock inside the Clue Card drawer so you can solve every room alone.
              </p>
            </div>`
              : `
            <div class="plate invite-card">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <h2>Invite Your Crew</h2>
                <span class="chip chip-amber">WebRTC P2P</span>
              </div>
              <div class="well room-code-display">
                <div>
                  <span class="config-label">Room Code</span>
                  <div class="room-code-value">${escapeHtml(session.roomCode)}</div>
                </div>
                <button type="button" class="btn btn-sm" id="lobby-copy-code-btn">Copy</button>
              </div>
              ${
                qrSvg
                  ? `
                <div class="well qr-frame">
                  <div class="qr-box">${qrSvg}</div>
                  <div class="qr-caption">
                    Scan on any phone or tablet to jump straight into room <strong>${escapeHtml(session.roomCode)}</strong>.
                  </div>
                </div>`
                  : ''
              }
              <button type="button" class="btn btn-teal" id="lobby-copy-link-btn">Copy Invite Link (?join=${escapeHtml(session.roomCode)})</button>
            </div>`
          }

          <div class="plate config-card">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <h2>Game Settings</h2>
              <span class="chip">${isHost ? 'Host Control' : 'Host Locked'}</span>
            </div>

            <div class="config-field">
              <span class="config-label">Time Limit</span>
              <div class="segmented-group">
                ${DURATION_OPTIONS.map((mins) => {
                  const active = session.config.durationMinutes === mins;
                  return `
                    <button type="button" class="seg-btn ${active ? 'active' : ''}" data-duration-mins="${mins}" ${isHost ? '' : 'disabled'}>
                      ${mins === 0 ? 'Untimed' : `${mins}m`}
                    </button>`;
                }).join('')}
              </div>
            </div>

            <div class="config-field">
              <span class="config-label">Hints</span>
              <div class="segmented-group">
                <button type="button" class="seg-btn ${session.config.hintPenaltySeconds === 0 ? 'active' : ''}" data-hint-penalty="0" ${isHost ? '' : 'disabled'}>
                  Free Hints
                </button>
                <button type="button" class="seg-btn ${session.config.hintPenaltySeconds > 0 ? 'active' : ''}" data-hint-penalty="120" ${isHost ? '' : 'disabled'}>
                  −2m / Hint
                </button>
              </div>
            </div>

            <div class="config-field">
              <span class="config-label">Puzzle Seed</span>
              <div class="well toggle-row">
                <strong class="mono">${escapeHtml(session.config.seed)}</strong>
                ${
                  isHost
                    ? `<button type="button" class="btn btn-sm" id="lobby-reroll-seed-btn">New Seed</button>`
                    : `<span class="chip">Synced</span>`
                }
              </div>
            </div>
          </div>
        </aside>

        <main class="lobby-main">
          <div class="plate roles-card">
            <div class="roles-card-head">
              <div>
                <h2>Choose Your Astronaut Suit &amp; Clue Card</h2>
                <p class="dossier-note">
                  ${
                    connectedCount > 6
                      ? '7+ players can share suits! Two teammates with the same suit see the same Clue Card.'
                      : 'With fewer than 6 players, any unclaimed Clue Cards automatically appear in your in-game Clue Drawer.'
                  }
                </p>
              </div>
              <span class="chip">${connectedCount} Crew</span>
            </div>

            <div class="roles-grid">
              ${roomPlugin.roles
                .map((role) => {
                  const occupants = session.players.filter((p) => p.roleId === role.id && p.connected !== false);
                  const isMine = myRoleId === role.id;
                  return `
                    <button type="button" class="role-tile ${isMine ? 'selected' : ''}" data-select-role="${escapeHtml(role.id)}">
                      <div class="role-tile-top">
                        <span style="display:flex; align-items:center; gap:8px;">
                          <span style="width:12px; height:12px; border-radius:3px; background:${escapeHtml(role.suitHex || '#e8a435')}; display:inline-block;"></span>
                          <span class="role-tile-name">${escapeHtml(role.name)}</span>
                        </span>
                        <span class="chip ${isMine ? 'chip-amber' : ''}">${escapeHtml(role.code)}</span>
                      </div>
                      <p class="role-tile-desc">${escapeHtml(role.summary)}</p>
                      <div class="role-occupants">
                        ${
                          occupants.length > 0
                            ? occupants
                                .map((occ) => `<span class="occupant-tag">${escapeHtml(occ.name)}${occ.id === myId ? ' (You)' : ''}</span>`)
                                .join('')
                            : `<span class="occupant-tag" style="color:var(--text-muted);">Open (Shared automatically)</span>`
                        }
                      </div>
                    </button>`;
                })
                .join('')}
            </div>
          </div>

          <div class="plate roster-card">
            <h2>Astronaut Roster</h2>
            <div class="roster-list">
              ${session.players
                .map((p) => {
                  const roleObj = roomPlugin.roles.find((r) => r.id === p.roleId);
                  return `
                    <div class="well roster-item">
                      <div>
                        <div class="roster-item-name">${escapeHtml(p.name)}${p.id === myId ? ' (You)' : ''}</div>
                        <div class="roster-item-role">${escapeHtml(roleObj ? roleObj.name : p.roleId)}</div>
                      </div>
                      <span class="chip ${p.isHost ? 'chip-amber' : 'chip-teal'}">${p.isHost ? 'Host' : 'Crew'}</span>
                    </div>`;
                })
                .join('')}
            </div>
          </div>

          <div class="plate lobby-launch-bar">
            <div>
              <strong>Ready to Board Space Station Helios-9</strong>
              <p class="dossier-note">Controls: <strong>WASD / Arrows</strong> Walk · <strong>Space</strong> Jump · <strong>Drag</strong> Look · <strong>E</strong> Use Console</p>
            </div>
            ${
              isHost
                ? `<button type="button" class="btn btn-primary" id="lobby-launch-btn" style="min-height:46px; padding:0 24px;">Launch Mission</button>`
                : `<span class="chip chip-amber">Waiting for Host to Launch</span>`
            }
          </div>
        </main>
      </div>
    </div>
  `;

  root.querySelector('#lobby-leave-btn')?.addEventListener('click', onLeave);

  root.querySelector('#lobby-copy-code-btn')?.addEventListener('click', async () => {
    await copyToClipboard(session.roomCode);
    showToast(`Copied room code ${session.roomCode}`, 'teal');
  });

  root.querySelector('#lobby-copy-link-btn')?.addEventListener('click', async () => {
    await copyToClipboard(inviteUrl);
    showToast('Copied invite URL to clipboard', 'teal');
  });

  root.querySelectorAll('[data-duration-mins]').forEach((btn) => {
    btn.addEventListener('click', () => {
      onDispatch({
        type: 'UPDATE_CONFIG',
        playerId: myId,
        durationMinutes: Number(btn.getAttribute('data-duration-mins')),
      });
    });
  });

  root.querySelectorAll('[data-hint-penalty]').forEach((btn) => {
    btn.addEventListener('click', () => {
      onDispatch({
        type: 'UPDATE_CONFIG',
        playerId: myId,
        hintPenaltySeconds: Number(btn.getAttribute('data-hint-penalty')),
      });
    });
  });

  root.querySelector('#lobby-reroll-seed-btn')?.addEventListener('click', () => {
    onDispatch({
      type: 'UPDATE_CONFIG',
      playerId: myId,
      seed: randomCode(6),
    });
  });

  root.querySelectorAll('[data-select-role]').forEach((btn) => {
    btn.addEventListener('click', () => {
      onDispatch({
        type: 'SELECT_ROLE',
        playerId: myId,
        roleId: btn.getAttribute('data-select-role'),
      });
    });
  });

  root.querySelector('#lobby-launch-btn')?.addEventListener('click', () => {
    onDispatch({
      type: 'START_MISSION',
      playerId: myId,
    });
  });
}
