/**
 * Mission Debrief View (Victory or Timeout).
 */

import { getRemainingSeconds } from '../core/engine.js';
import { escapeHtml, formatTimeClock } from './dom.js';

export function renderDebriefView(root, { session, roomPlugin, myId, onPlayAgain, onReturnHub }) {
  const isVictory = session.outcome === 'victory';
  const isHost = myId === session.hostId;
  const elapsedSec =
    session.startedAt && session.finishedAt
      ? Math.max(0, Math.round((session.finishedAt - session.startedAt) / 1000))
      : 0;
  const remSec = getRemainingSeconds(session);
  const breakdown = roomPlugin.getSummaryBreakdown(session.roomState);

  root.innerHTML = `
    <div class="debrief-page">
      <section class="plate debrief-hero">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <span class="chip ${isVictory ? 'chip-teal' : 'chip-crimson'}">
            ${isVictory ? 'Escaped in Time!' : 'Out of Time'}
          </span>
          <span class="chip">Seed: ${escapeHtml(session.config.seed)}</span>
        </div>
        <h1 style="font-size:32px;">
          ${isVictory ? 'Mission Complete — Your Crew Escaped Helios-9!' : 'Time Ran Out — Station Orbit Lost'}
        </h1>
        <p class="dossier-note">
          ${
            isVictory
              ? 'Your crew fixed all 4 station rooms, unlocked the Main Computer, and blasted off in the Escape Pod together!'
              : 'The timer hit 00:00 before the Escape Pod blasted off. Start a new round with a fresh puzzle seed to try again!'
          }
        </p>
      </section>

      <section class="debrief-stats-grid">
        <div class="plate stat-box">
          <div class="stat-box-label">Time Played</div>
          <div class="stat-box-val">${formatTimeClock(elapsedSec)}</div>
        </div>
        <div class="plate stat-box">
          <div class="stat-box-label">Time Left</div>
          <div class="stat-box-val">${remSec === null ? 'UNTIMED' : formatTimeClock(remSec)}</div>
        </div>
        <div class="plate stat-box">
          <div class="stat-box-label">Hints Used</div>
          <div class="stat-box-val">${session.stats.hintsUsedCount}</div>
        </div>
        <div class="plate stat-box">
          <div class="stat-box-label">Wrong Tries</div>
          <div class="stat-box-val">${session.stats.wrongAttempts}</div>
        </div>
      </section>

      <section class="plate" style="padding:20px;">
        <h2 style="font-size:18px; margin-bottom:12px;">Room Progress</h2>
        <table class="dossier-table">
          <thead><tr><th>Room / Goal</th><th>Status</th><th>Finished By</th></tr></thead>
          <tbody>
            ${breakdown
              .map((row) => {
                const solver = session.stats.puzzlesSolvedBy[row.label];
                return `
                  <tr>
                    <td>${escapeHtml(row.label)}</td>
                    <td><span class="chip ${row.done ? 'chip-teal' : 'chip-crimson'}">${row.done ? 'Complete' : 'Not Finished'}</span></td>
                    <td>${solver ? escapeHtml(solver) : '—'}</td>
                  </tr>`;
              })
              .join('')}
          </tbody>
        </table>
      </section>

      <section class="plate" style="padding:20px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
        <div>
          <strong>Crew Size: ${session.players.length}</strong>
          <p class="dossier-note">Playing again creates a brand-new random puzzle seed so every answer changes.</p>
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          ${
            isHost
              ? `<button type="button" class="btn btn-primary" id="debrief-play-again-btn">Play Again (New Seed)</button>`
              : `<span class="chip chip-amber">Waiting for Host</span>`
          }
          <button type="button" class="btn" id="debrief-hub-btn">Return to Hub</button>
        </div>
      </section>
    </div>
  `;

  root.querySelector('#debrief-play-again-btn')?.addEventListener('click', onPlayAgain);
  root.querySelector('#debrief-hub-btn')?.addEventListener('click', onReturnHub);
}
