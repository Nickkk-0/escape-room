import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createInitialSession,
  getAccessibleRoleIds,
  getRemainingSeconds,
  reduceSessionAction,
} from '../src/core/engine.js';
import { spaceStationRoom } from '../src/rooms/space-station/index.js';

test('Engine handles 1-player solo, <6 role auto-sharing, >6 co-specialists, and reconnect seat reclaim', () => {
  let session = createInitialSession({
    roomPlugin: spaceStationRoom,
    roomCode: 'CREW08',
    hostId: 'p1',
    hostName: 'Alex',
    now: 1000,
  });

  // Solo host can access all 6 roles
  const soloRoles = getAccessibleRoleIds(session, 'p1', spaceStationRoom);
  assert.equal(soloRoles.length, 6);

  // Add 7 more players (total 8 players > 6 roles)
  for (let i = 2; i <= 8; i++) {
    session = reduceSessionAction(
      session,
      { type: 'JOIN_PLAYER', playerId: `p${i}`, name: `Crew-${i}` },
      spaceStationRoom,
      1000 + i * 10,
    ).session;
  }
  assert.equal(session.players.length, 8);

  // Ensure every role has at least 1 occupant, and p7/p8 doubled up cleanly
  const roleCounts = new Map();
  for (const p of session.players) {
    roleCounts.set(p.roleId, (roleCounts.get(p.roleId) || 0) + 1);
  }
  for (const role of spaceStationRoom.roles) {
    assert.ok((roleCounts.get(role.id) || 0) >= 1, `Role ${role.id} was left empty`);
  }

  // When all 6 roles are filled, p1 only sees their assigned role
  assert.deepEqual(getAccessibleRoleIds(session, 'p1', spaceStationRoom), ['mechanic']);

  // Disconnect and reconnect p3 reclaims p3's exact seat & role
  const p3Role = session.players.find((p) => p.id === 'p3').roleId;
  session = reduceSessionAction(session, { type: 'DISCONNECT_PLAYER', playerId: 'p3' }, spaceStationRoom, 2000).session;
  session = reduceSessionAction(
    session,
    { type: 'JOIN_PLAYER', playerId: 'p3', name: 'Crew-3-Back' },
    spaceStationRoom,
    3000,
  ).session;
  assert.equal(session.players.length, 8);
  assert.equal(session.players.find((p) => p.id === 'p3').roleId, p3Role);
  assert.equal(session.players.find((p) => p.id === 'p3').connected, true);
});

test('Engine handles notes, chat, pings, progressive hint time penalty, and timeout debrief', () => {
  let session = createInitialSession({
    roomPlugin: spaceStationRoom,
    roomCode: 'SYNC99',
    hostId: 'host1',
    hostName: 'Host',
    now: 0,
  });

  session = reduceSessionAction(
    session,
    { type: 'UPDATE_CONFIG', playerId: 'host1', durationMinutes: 30, hintPenaltySeconds: 120, seed: 'ALPHA1' },
    spaceStationRoom,
    100,
  ).session;

  session = reduceSessionAction(session, { type: 'START_MISSION', playerId: 'host1' }, spaceStationRoom, 1000).session;
  assert.equal(session.phase, 'playing');
  assert.equal(getRemainingSeconds(session, 1000), 1800);

  // Notes & Chat & Ping
  session = reduceSessionAction(
    session,
    { type: 'ADD_PIN', playerId: 'host1', sectorId: 'power', text: 'Pattern A: Red Blue' },
    spaceStationRoom,
    2000,
  ).session;
  assert.equal(session.pinboard.length, 1);

  session = reduceSessionAction(
    session,
    { type: 'SEND_RADIO', playerId: 'host1', text: 'Meet in Power Room!' },
    spaceStationRoom,
    2500,
  ).session;
  assert.ok(session.radio.some((m) => m.text === 'Meet in Power Room!'));

  session = reduceSessionAction(
    session,
    { type: 'PING_SECTOR', playerId: 'host1', sectorId: 'radio' },
    spaceStationRoom,
    3000,
  ).session;
  assert.equal(session.activePing.sectorId, 'radio');

  // Hint penalty deducts 120 seconds
  session = reduceSessionAction(
    session,
    { type: 'REQUEST_HINT', playerId: 'host1', subsystemId: 'Power Room (West)', tier: 1 },
    spaceStationRoom,
    4000,
  ).session;
  assert.equal(session.stats.hintsUsedCount, 1);
  assert.equal(getRemainingSeconds(session, 4000), 1677);

  // Timer expiry transitions to timeout debrief
  session = reduceSessionAction(session, { type: 'TICK' }, spaceStationRoom, session.endsAt + 500).session;
  assert.equal(session.phase, 'debrief');
  assert.equal(session.outcome, 'timeout');

  // Play Again resets to lobby with new seed
  session = reduceSessionAction(session, { type: 'PLAY_AGAIN', playerId: 'host1' }, spaceStationRoom, 9999999).session;
  assert.equal(session.phase, 'lobby');
  assert.notEqual(session.config.seed, 'ALPHA1');
});
