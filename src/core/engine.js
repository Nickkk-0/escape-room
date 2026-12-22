/**
 * Room-agnostic Host-Authoritative Game Engine.
 * Handles session lifecycle (lobby -> playing -> debrief), 1-12+ player role scaling,
 * shared pinboard, ship radio, sector pings, progressive hints, and timer expiry.
 */

import { randomCode } from './prng.js';

export const DURATION_OPTIONS = [15, 20, 30, 45, 0]; // 0 = untimed

function createLogEntry(type, authorName, sectorId, text, now) {
  return {
    id: `log-${now}-${randomCode(4)}`,
    type,
    authorName,
    sectorId: sectorId || null,
    text,
    createdAt: now,
  };
}

function chooseDefaultRole(players, roles) {
  const counts = new Map(roles.map((r) => [r.id, 0]));
  for (const p of players) {
    if (counts.has(p.roleId)) {
      counts.set(p.roleId, counts.get(p.roleId) + 1);
    }
  }
  let bestRole = roles[0].id;
  let bestCount = Infinity;
  for (const role of roles) {
    const c = counts.get(role.id) ?? 0;
    if (c < bestCount) {
      bestCount = c;
      bestRole = role.id;
    }
  }
  return bestRole;
}

export function createInitialSession({
  roomPlugin,
  roomCode,
  hostId,
  hostName,
  solo = false,
  now = Date.now(),
}) {
  const defaultSector = roomPlugin.sectors[0].id;
  const defaultRole = roomPlugin.roles[0].id;
  const systemName = roomPlugin.ui?.systemName || 'STATION';
  const initText = roomPlugin.ui?.initMsg
    ? roomPlugin.ui.initMsg(roomCode)
    : `Session ${roomCode} ready.`;

  return {
    version: 1,
    roomId: roomPlugin.id,
    roomCode,
    solo: Boolean(solo),
    hostId,
    phase: 'lobby', // 'lobby' | 'playing' | 'debrief'
    outcome: null, // 'victory' | 'timeout' | null
    config: {
      durationMinutes: roomPlugin.defaultDurationMinutes ?? 40,
      hintPenaltySeconds: 0,
      seed: roomPlugin.isScripted ? 'MIDNIGHT' : randomCode(6),
    },
    players: [
      {
        id: hostId,
        name: String(hostName || roomPlugin.ui?.defaultPlayerName || 'Commander').slice(0, 22),
        roleId: defaultRole,
        sectorId: defaultSector,
        connected: true,
        isHost: true,
        lastSeen: now,
      },
    ],
    mission: null,
    roomState: null,
    startedAt: null,
    endsAt: null,
    finishedAt: null,
    pinboard: [],
    radio: [createLogEntry('system', systemName, defaultSector, initText, now)],
    activePing: null,
    hintsUsed: [],
    stats: {
      wrongAttempts: 0,
      hintsUsedCount: 0,
      puzzlesSolvedBy: {},
      timeline: [],
    },
  };
}

/**
 * Returns the list of role IDs a player can inspect in their Role Dossier:
 * - Always includes their own assigned role.
 * - Includes any role that currently has zero assigned connected players
 *   (so <6 players or solo testers never soft-lock!).
 */
export function getAccessibleRoleIds(session, playerId, roomPlugin) {
  const player = session.players.find((p) => p.id === playerId);
  const assignedRoles = new Set(
    session.players.filter((p) => p.connected !== false).map((p) => p.roleId),
  );
  const accessible = [];
  if (player && player.roleId) {
    accessible.push(player.roleId);
  }
  for (const role of roomPlugin.roles) {
    if (!assignedRoles.has(role.id) && !accessible.includes(role.id)) {
      accessible.push(role.id);
    }
  }
  if (accessible.length === 0 && roomPlugin.roles.length > 0) {
    accessible.push(roomPlugin.roles[0].id);
  }
  return accessible;
}

export function getRemainingSeconds(session, now = Date.now()) {
  if (!session.endsAt) return null;
  const reference = session.finishedAt || now;
  return Math.max(0, Math.ceil((session.endsAt - reference) / 1000));
}

export function reduceSessionAction(session, action, roomPlugin, now = Date.now()) {
  if (!session || !action || !action.type) {
    return { session, effects: [] };
  }

  const effects = [];
  const next = {
    ...session,
    players: session.players.map((p) => ({ ...p })),
    pinboard: [...session.pinboard],
    radio: [...session.radio],
    hintsUsed: [...session.hintsUsed],
    stats: {
      ...session.stats,
      puzzlesSolvedBy: { ...session.stats.puzzlesSolvedBy },
      timeline: [...session.stats.timeline],
    },
  };

  const defaultSector = roomPlugin.sectors[0].id;
  const systemName = roomPlugin.ui?.systemName || 'STATION';

  const pushRadio = (type, authorName, sectorId, text) => {
    next.radio.push(createLogEntry(type, authorName, sectorId, text, now));
    if (next.radio.length > 90) {
      next.radio = next.radio.slice(next.radio.length - 90);
    }
  };

  switch (action.type) {
    case 'JOIN_PLAYER': {
      const playerId = String(action.playerId || '');
      if (!playerId) return { session, effects };
      const cleanName = String(action.name || 'Player').trim().slice(0, 22) || 'Player';
      const existing = next.players.find((p) => p.id === playerId);

      if (existing) {
        existing.name = cleanName;
        existing.connected = true;
        existing.lastSeen = now;
        pushRadio(
          'system',
          'COMMS',
          existing.sectorId,
          roomPlugin.ui?.rejoinedMsg ? roomPlugin.ui.rejoinedMsg(cleanName) : `${cleanName} reconnected.`,
        );
      } else {
        const defaultRole = chooseDefaultRole(next.players, roomPlugin.roles);
        next.players.push({
          id: playerId,
          name: cleanName,
          roleId: action.roleId || defaultRole,
          sectorId: defaultSector,
          connected: true,
          isHost: playerId === next.hostId,
          lastSeen: now,
        });
        pushRadio(
          'system',
          'COMMS',
          defaultSector,
          roomPlugin.ui?.joinedMsg ? roomPlugin.ui.joinedMsg(cleanName) : `${cleanName} joined the room.`,
        );
      }
      return { session: next, effects };
    }

    case 'DISCONNECT_PLAYER': {
      const target = next.players.find((p) => p.id === action.playerId);
      if (!target || target.connected === false) return { session, effects };
      target.connected = false;
      target.lastSeen = now;
      if (roomPlugin.onPlayerDisconnect && next.roomState) {
        next.roomState = roomPlugin.onPlayerDisconnect(next.roomState, target);
      }
      pushRadio(
        'system',
        'COMMS',
        target.sectorId || defaultSector,
        roomPlugin.ui?.leftMsg ? roomPlugin.ui.leftMsg(target.name) : `${target.name} left the room.`,
      );
      return { session: next, effects };
    }

    case 'SELECT_ROLE': {
      const target = next.players.find((p) => p.id === action.playerId);
      const validRole = roomPlugin.roles.some((r) => r.id === action.roleId);
      if (target && validRole) {
        target.roleId = action.roleId;
        effects.push({ type: 'SOUND', sound: 'click' });
      }
      return { session: next, effects };
    }

    case 'UPDATE_CONFIG': {
      if (action.playerId !== next.hostId || next.phase !== 'lobby') {
        return { session, effects };
      }
      next.config = {
        ...next.config,
        ...(action.durationMinutes !== undefined ? { durationMinutes: Number(action.durationMinutes) } : {}),
        ...(action.hintPenaltySeconds !== undefined ? { hintPenaltySeconds: Number(action.hintPenaltySeconds) } : {}),
        ...(action.seed !== undefined ? { seed: String(action.seed).toUpperCase().slice(0, 10) || randomCode(6) } : {}),
      };
      return { session: next, effects };
    }

    case 'START_MISSION': {
      if (action.playerId !== next.hostId || next.phase !== 'lobby') {
        return { session, effects };
      }
      const mission = roomPlugin.generateMission(next.config.seed);
      const roomState = roomPlugin.createInitialState(mission);
      const durationMs = next.config.durationMinutes > 0 ? next.config.durationMinutes * 60000 : null;

      next.phase = 'playing';
      next.outcome = null;
      next.mission = mission;
      next.roomState = roomState;
      next.startedAt = now;
      next.endsAt = durationMs ? now + durationMs : null;
      next.finishedAt = null;
      next.hintsUsed = [];
      next.activePing = null;
      next.stats = {
        wrongAttempts: 0,
        hintsUsedCount: 0,
        puzzlesSolvedBy: {},
        timeline: [{ label: 'Mission Started', at: now }],
      };

      for (const p of next.players) {
        p.sectorId = defaultSector;
      }
      pushRadio(
        'system',
        systemName,
        defaultSector,
        roomPlugin.getIntroMessage
          ? roomPlugin.getIntroMessage(mission)
          : 'Game started! Solve each room together to escape.',
      );
      effects.push({ type: 'SOUND', sound: 'alarm' });
      return { session: next, effects };
    }

    case 'SET_SECTOR': {
      if (next.phase !== 'playing') return { session, effects };
      const player = next.players.find((p) => p.id === action.playerId);
      const sectorExists = roomPlugin.sectors.some((s) => s.id === action.sectorId);
      if (!player || !sectorExists) return { session, effects };

      if (roomPlugin.canAccessSector && !roomPlugin.canAccessSector(next.roomState, action.sectorId, next.mission)) {
        effects.push({
          type: 'TOAST',
          tone: 'crimson',
          text: roomPlugin.ui?.lockedSectorMsg || 'Door locked until this room is solved.',
        });
        effects.push({ type: 'SOUND', sound: 'error' });
        return { session: next, effects };
      }

      player.sectorId = action.sectorId;
      effects.push({ type: 'SOUND', sound: 'click' });
      return { session: next, effects };
    }

    case 'PING_SECTOR': {
      if (next.phase !== 'playing') return { session, effects };
      const player = next.players.find((p) => p.id === action.playerId);
      const sectorId = action.sectorId || player?.sectorId || defaultSector;
      const sectorMeta = roomPlugin.sectors.find((s) => s.id === sectorId);
      const authorName = player?.name || 'Player';

      next.activePing = {
        sectorId,
        authorName,
        expiresAt: now + 9000,
      };
      pushRadio('ping', authorName, sectorId, `Requests backup in ${sectorMeta ? sectorMeta.title : sectorId}.`);
      effects.push({ type: 'SOUND', sound: 'ping' });
      return { session: next, effects };
    }

    case 'ADD_PIN': {
      const player = next.players.find((p) => p.id === action.playerId);
      const cleanText = String(action.text || '').trim().slice(0, 180);
      if (!cleanText) return { session, effects };
      next.pinboard.unshift({
        id: `pin-${now}-${randomCode(4)}`,
        authorName: player?.name || 'Player',
        sectorId: action.sectorId || player?.sectorId || defaultSector,
        text: cleanText,
        createdAt: now,
      });
      if (next.pinboard.length > 60) {
        next.pinboard = next.pinboard.slice(0, 60);
      }
      effects.push({ type: 'SOUND', sound: 'click' });
      return { session: next, effects };
    }

    case 'DELETE_PIN': {
      next.pinboard = next.pinboard.filter((pin) => pin.id !== action.pinId);
      return { session: next, effects };
    }

    case 'SEND_RADIO': {
      const player = next.players.find((p) => p.id === action.playerId);
      const cleanText = String(action.text || '').trim().slice(0, 240);
      if (!cleanText) return { session, effects };
      pushRadio('chat', player?.name || 'Player', player?.sectorId || defaultSector, cleanText);
      effects.push({ type: 'SOUND', sound: 'click' });
      return { session: next, effects };
    }

    case 'REQUEST_HINT': {
      if (next.phase !== 'playing') return { session, effects };
      const subsystemId = String(action.subsystemId || '');
      const tier = Number(action.tier || 1);
      if (!subsystemId || tier < 1 || tier > 3) return { session, effects };

      const already = next.hintsUsed.some((h) => h.subsystemId === subsystemId && h.tier === tier);
      if (already) return { session, effects };

      next.hintsUsed.push({ subsystemId, tier, timestamp: now });
      next.stats.hintsUsedCount += 1;

      if (next.config.hintPenaltySeconds > 0 && next.endsAt) {
        next.endsAt = Math.max(now + 1000, next.endsAt - next.config.hintPenaltySeconds * 1000);
      }

      const player = next.players.find((p) => p.id === action.playerId);
      pushRadio(
        'system',
        'ADVISOR',
        player?.sectorId || defaultSector,
        `${player?.name || 'Player'} unlocked Tier-${tier} hint for ${subsystemId}.`,
      );
      effects.push({ type: 'SOUND', sound: 'ping' });
      return { session: next, effects };
    }

    case 'ROOM_ACTION': {
      if (next.phase !== 'playing' || !next.roomState || !next.mission) {
        return { session, effects };
      }
      const player = next.players.find((p) => p.id === action.playerId);
      const result = roomPlugin.reduceAction(next.roomState, action.payload, next.mission, {
        playerId: action.playerId,
        playerName: player?.name || 'Player',
        now,
      });

      next.roomState = result.roomState;
      if (result.wrongAttempt) {
        next.stats.wrongAttempts += 1;
      }
      if (result.solvedSubsystem) {
        next.stats.puzzlesSolvedBy[result.solvedSubsystem] = player?.name || 'Player';
        next.stats.timeline.push({ label: result.solvedSubsystem, by: player?.name || 'Player', at: now });
      }
      if (Array.isArray(result.logs)) {
        for (const msg of result.logs) {
          pushRadio('system', systemName, result.sectorId || player?.sectorId || defaultSector, msg);
        }
      }
      if (result.sound) {
        effects.push({ type: 'SOUND', sound: result.sound });
      }
      if (result.toast) {
        effects.push({ type: 'TOAST', tone: result.toast.tone || 'amber', text: result.toast.text });
      }
      if (result.victory) {
        next.phase = 'debrief';
        next.outcome = 'victory';
        next.finishedAt = now;
        effects.push({ type: 'SOUND', sound: 'launch' });
      }
      return { session: next, effects };
    }

    case 'TICK': {
      if (next.phase !== 'playing') return { session, effects };

      if (next.activePing && now >= next.activePing.expiresAt) {
        next.activePing = null;
      }

      if (roomPlugin.onTick && next.roomState) {
        const tickRes = roomPlugin.onTick(next.roomState, next.mission, now);
        if (tickRes && tickRes.changed) {
          next.roomState = tickRes.roomState;
          if (tickRes.log) {
            pushRadio('system', systemName, defaultSector, tickRes.log);
          }
        }
      }

      if (next.endsAt && now >= next.endsAt) {
        next.phase = 'debrief';
        next.outcome = 'timeout';
        next.finishedAt = now;
        pushRadio('system', systemName, defaultSector, roomPlugin.ui?.timeoutMsg || 'Time expired.');
        effects.push({ type: 'SOUND', sound: 'alarm' });
      }
      return { session: next, effects };
    }

    case 'PLAY_AGAIN': {
      if (action.playerId !== next.hostId) return { session, effects };
      next.phase = 'lobby';
      next.outcome = null;
      next.mission = null;
      next.roomState = null;
      next.startedAt = null;
      next.endsAt = null;
      next.finishedAt = null;
      next.activePing = null;
      next.hintsUsed = [];
      next.config = {
        ...next.config,
        seed: roomPlugin.isScripted ? next.config.seed : randomCode(6),
      };
      pushRadio(
        'system',
        systemName,
        defaultSector,
        roomPlugin.ui?.playAgainMsg
          ? roomPlugin.ui.playAgainMsg(next.config.seed)
          : `Returning to lobby with seed ${next.config.seed}.`,
      );
      return { session: next, effects };
    }

    default:
      return { session, effects };
  }
}

export class SessionController {
  constructor({ roomPlugin, initialSession, transport, onStateChange, onEffect }) {
    this.roomPlugin = roomPlugin;
    this.session = initialSession;
    this.transport = transport;
    this.onStateChange = onStateChange || (() => {});
    this.onEffect = onEffect || (() => {});
    this.isHost = !transport || transport.isHost;
  }

  getSession() {
    return this.session;
  }

  dispatch(action) {
    if (this.isHost) {
      this.applyHostAction(action);
    } else {
      this.transport.sendToHost({ type: 'DISPATCH_ACTION', action });
    }
  }

  applyHostAction(action, now = Date.now()) {
    const { session: nextSession, effects } = reduceSessionAction(this.session, action, this.roomPlugin, now);
    const changed = nextSession !== this.session;
    this.session = nextSession;
    for (const fx of effects) {
      this.onEffect(fx);
    }
    if (changed) {
      this.onStateChange(this.session);
      if (this.transport && !this.transport.solo) {
        this.transport.broadcastFromHost({ type: 'STATE_SYNC', session: this.session });
      }
    }
  }

  handleIncomingTransportMessage(msg, fromPeerId) {
    if (!msg) return;
    if (this.isHost) {
      if (msg.type === 'PEER_HELLO' || msg.type === 'PEER_RTC_READY') {
        if (this.transport) {
          this.transport.broadcastFromHost({ type: 'STATE_SYNC', session: this.session });
        }
        return;
      }
      if (msg.type === 'DISPATCH_ACTION' && msg.action) {
        this.applyHostAction({
          ...msg.action,
          playerId: msg.action.playerId || fromPeerId,
        });
      }
    } else if (msg.type === 'STATE_SYNC' && msg.session) {
      this.session = msg.session;
      this.onStateChange(this.session);
    }
  }
}
