/**
 * Room-agnostic Debrief View (Victory or Timeout) with optional room-specific Verdict summary.
 */

import { getRemainingSeconds } from '../core/engine.js';
import { escapeHtml, formatTimeClock } from './dom.js';

export function renderDebriefView(root, { session, roomPlugin, myId, onPlayAgain, onReturnHub }) {
  const isVictory = session.outcome === 'victory';
  const isHost = myId === session.hostId;
  const ui = roomPlugin.ui || {};
  const elapsedSec =
    session.startedAt && session.finishedAt
      ? Math.max(0, Math.round((session.finishedAt - session.startedAt) / 1000))
      : 0;
  const remSec = getRemainingSeconds(session);
  const breakdown = roomPlugin.getSummaryBreakdown(session.roomState);
  const extraHtml = roomPlugin.renderDebriefExtra
    ? roomPlugin.renderDebriefExtra(session.roomState, session.mission)
    : '';

  root.innerHTML = `
    <div class="debrief-page">
      <section class="plate debrief-hero">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <span class="chip ${isVictory ? 'chip-teal' : 'chip-crimson'}">
            ${isVictory ? 'Escaped in Time!' : 'Out of Time'}
          </span>
          <span class="chip">${roomPlugin.isScripted ? escapeHtml(ui.scriptedBadge || 'Canonical Case') : `Seed: ${escapeHtml(session.config.seed)}`}</span>
        </div>
        <h1 style="font-size:32px;">
          ${escapeHtml(
            isVictory
              ? ui.victoryTitle || `Congratulations — You Escaped ${roomPlugin.metadata.title}!`
              : ui.timeoutTitle || 'Time Ran Out',
          )}
        </h1>
        <p class="dossier-note">
          ${escapeHtml(
            isVictory
              ? ui.victoryDesc || 'Your team completed every room and escaped together!'
              : ui.timeoutDesc || 'The timer reached 00:00 before completion. Try again!',
          )}
        </p>
      </section>

      ${extraHtml}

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
          <strong>Team Size: ${session.players.length}</strong>
          <p class="dossier-note">${escapeHtml(ui.replayNote || 'Start a new round from the lobby to play again.')}</p>
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          ${
            isHost
              ? `<button type="button" class="btn btn-primary" id="debrief-play-again-btn">${roomPlugin.isScripted ? 'Play Again' : 'Play Again (New Seed)'}</button>`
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
