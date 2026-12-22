/**
 * Application Bootstrap & Persistent 3D Session Coordinator.
 */

import { audio } from './core/audio.js';
import { createInitialSession, getRemainingSeconds, SessionController } from './core/engine.js';
import { getOrCreateClientId, SessionTransport } from './core/network.js';
import { randomCode } from './core/prng.js';
import { getPlayableRooms, getRoomById } from './core/registry.js';
import './rooms/midnight-will/index.js';
import './rooms/space-station/index.js';
import { renderDebriefView } from './ui/debriefView.js';
import { showToast } from './ui/dom.js';
import { mountGameView } from './ui/gameView.js';
import { renderHubView } from './ui/hubView.js';
import { renderLobbyView } from './ui/lobbyView.js';
import { mountWaitingLobbyView } from './ui/waitingLobbyView.js';

const appRoot = document.getElementById('app');
const myId = getOrCreateClientId();

let transport = null;
let controller = null;
let lobbyHandle = null;
let gameHandle = null;
let tickInterval = null;
let currentNetworkStatus = 'SOLO';
let guestJoinSent = false;
let localPlayerName = '';
let pendingPoses = new Map();

function getSavedName() {
  try {
    return window.sessionStorage.getItem('escape_room_player_name') || '';
  } catch {
    return '';
  }
}

function saveName(name) {
  try {
    window.sessionStorage.setItem('escape_room_player_name', name);
  } catch {
    // Ignore storage restriction
  }
}

function makeInviteUrl(roomCode) {
  const url = new URL(window.location.href);
  url.search = `?join=${encodeURIComponent(roomCode)}`;
  url.hash = '';
  return url.toString();
}

function unmountLobbyHandle() {
  if (lobbyHandle) {
    lobbyHandle.destroy();
    lobbyHandle = null;
    pendingPoses.clear();
  }
}

function unmountGameHandle() {
  if (gameHandle) {
    gameHandle.destroy();
    gameHandle = null;
    pendingPoses.clear();
  }
}

function cleanupSession({ notifyDisconnect = false } = {}) {
  if (tickInterval) {
    window.clearInterval(tickInterval);
    tickInterval = null;
  }
  const activeController = controller;
  const activeTransport = transport;
  const shouldNotify = Boolean(notifyDisconnect && activeController && activeTransport && !activeTransport.solo);
  if (shouldNotify) {
    try {
      activeController.dispatch({ type: 'DISCONNECT_PLAYER', playerId: myId });
    } catch {
      // Ignore disconnect dispatch errors during teardown
    }
  }
  unmountLobbyHandle();
  unmountGameHandle();
  transport = null;
  controller = null;
  guestJoinSent = false;
  pendingPoses.clear();
  audio.stopAmbient();
  if (activeTransport) {
    if (shouldNotify) {
      // Give WebSocket / RTCDataChannel a brief window to flush the disconnect packet before closing
      window.setTimeout(() => {
        if (!activeTransport.destroyed) activeTransport.destroy();
      }, 180);
    } else {
      activeTransport.destroy();
    }
  }
}

function handleIncomingPose(pose) {
  if (!pose || !pose.id) return;
  if (gameHandle) {
    gameHandle.onRemotePose(pose);
  } else if (lobbyHandle) {
    lobbyHandle.onRemotePose(pose);
  } else {
    pendingPoses.set(pose.id, pose);
  }
}

function handleEffect(fx) {
  if (!fx) return;
  if (fx.type === 'TOAST') {
    showToast(fx.text, fx.tone || 'amber');
  } else if (fx.type === 'SOUND') {
    switch (fx.sound) {
      case 'click':
        audio.playClick();
        break;
      case 'key':
        audio.playKey(Math.floor(Math.random() * 10));
        break;
      case 'success':
        audio.playSuccess();
        break;
      case 'error':
        audio.playError();
        break;
      case 'ping':
        audio.playPing();
        break;
      case 'alarm':
        audio.playAlarm();
        break;
      case 'launch':
        audio.playLaunch();
        break;
      default:
        break;
    }
  }
}

function renderActiveSession() {
  if (!controller) return;
  const session = controller.getSession();
  const roomPlugin = getRoomById(session.roomId);
  if (!roomPlugin) return;

  if (session.phase === 'lobby') {
    unmountGameHandle();
    if (roomPlugin.use3DWaitingRoom && roomPlugin.waitingWorldMap) {
      if (!lobbyHandle) {
        lobbyHandle = mountWaitingLobbyView(appRoot, {
          initialSession: session,
          roomPlugin,
          myId,
          myName: localPlayerName,
          networkStatus: currentNetworkStatus,
          inviteUrl: makeInviteUrl(session.roomCode),
          onDispatch: (action) => controller.dispatch(action),
          onSendPose: (pose) => transport?.sendPose(pose),
          onLeave: showHub,
        });
        for (const pose of pendingPoses.values()) {
          lobbyHandle.onRemotePose(pose);
        }
        pendingPoses.clear();
      } else {
        lobbyHandle.update(session, currentNetworkStatus);
      }
    } else {
      unmountLobbyHandle();
      renderLobbyView(appRoot, {
        session,
        roomPlugin,
        myId,
        networkStatus: currentNetworkStatus,
        inviteUrl: makeInviteUrl(session.roomCode),
        onDispatch: (action) => controller.dispatch(action),
        onLeave: showHub,
      });
    }
  } else if (session.phase === 'playing') {
    unmountLobbyHandle();
    if (!gameHandle) {
      gameHandle = mountGameView(appRoot, {
        initialSession: session,
        roomPlugin,
        myId,
        myName: localPlayerName,
        networkStatus: currentNetworkStatus,
        onDispatch: (action) => controller.dispatch(action),
        onSendPose: (pose) => transport?.sendPose(pose),
        onLeave: showHub,
      });
      for (const pose of pendingPoses.values()) {
        gameHandle.onRemotePose(pose);
      }
      pendingPoses.clear();
    } else {
      gameHandle.update(session, currentNetworkStatus);
    }
  } else if (session.phase === 'debrief') {
    unmountLobbyHandle();
    unmountGameHandle();
    renderDebriefView(appRoot, {
      session,
      roomPlugin,
      myId,
      onPlayAgain: () => {
        controller.dispatch({ type: 'PLAY_AGAIN', playerId: myId });
        if (session.solo && roomPlugin.skipLobbyInSolo) {
          controller.dispatch({ type: 'START_MISSION', playerId: myId });
        }
      },
      onReturnHub: showHub,
    });
  }
}

function startTickLoop() {
  if (tickInterval) window.clearInterval(tickInterval);
  tickInterval = window.setInterval(() => {
    if (!controller) return;
    const session = controller.getSession();
    if (session.phase !== 'playing') return;

    if (gameHandle) {
      gameHandle.updateClock(session);
    }

    if (controller.isHost) {
      const now = Date.now();
      const roomPlugin = getRoomById(session.roomId);
      const pingExpired = session.activePing && now >= session.activePing.expiresAt;
      const podWindow = roomPlugin?.shouldTick
        ? roomPlugin.shouldTick(session.roomState, now)
        : Boolean(
            session.roomState?.launchBay?.windowStartedAt &&
              !session.roomState?.launchBay?.launched &&
              now - session.roomState.launchBay.windowStartedAt >= 20000,
          );
      const rem = getRemainingSeconds(session, now);
      const timerExpired = rem !== null && rem <= 0;

      if (pingExpired || podWindow || timerExpired) {
        controller.applyHostAction({ type: 'TICK' }, now);
      }
    }
  }, 1000);
}

function startHostSession(roomId, hostName, solo = false) {
  cleanupSession();
  saveName(hostName);
  localPlayerName = hostName;
  const roomPlugin = getRoomById(roomId);
  if (!roomPlugin || roomPlugin.available === false) {
    showToast('That escape room is currently unavailable.', 'crimson');
    showHub();
    return;
  }

  const roomCode = solo ? 'SOLO' : randomCode(6);
  const initialSession = createInitialSession({
    roomPlugin,
    roomCode,
    hostId: myId,
    hostName,
    solo,
  });

  currentNetworkStatus = solo ? 'SOLO' : 'HOST · LOCAL TAB';
  transport = new SessionTransport({
    roomCode,
    clientId: myId,
    isHost: true,
    solo,
    onMessage: (msg, fromPeer) => controller?.handleIncomingTransportMessage(msg, fromPeer),
    onPose: handleIncomingPose,
    onPeerDisconnect: (peerId) => {
      if (controller?.isHost && peerId) {
        controller.applyHostAction({ type: 'DISCONNECT_PLAYER', playerId: peerId });
      }
    },
    onStatusChange: (status) => {
      currentNetworkStatus = status;
      const chip = appRoot.querySelector('#lobby-net-chip') || appRoot.querySelector('#hud-net-chip');
      if (chip) chip.textContent = status;
    },
  });

  controller = new SessionController({
    roomPlugin,
    initialSession,
    transport,
    onStateChange: renderActiveSession,
    onEffect: handleEffect,
  });

  transport.start();
  startTickLoop();
  if (solo && roomPlugin.skipLobbyInSolo) {
    controller.applyHostAction({ type: 'START_MISSION', playerId: myId });
  } else {
    renderActiveSession();
  }
}

function joinGuestSession(roomCode, playerName) {
  cleanupSession();
  saveName(playerName);
  localPlayerName = playerName;
  const cleanCode = roomCode.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const roomPlugin = getPlayableRooms()[0] || getRoomById('midnight-will');

  currentNetworkStatus = 'CONNECTING';
  const placeholder = createInitialSession({
    roomPlugin,
    roomCode: cleanCode,
    hostId: 'PENDING',
    hostName: 'Host',
    solo: false,
  });

  appRoot.innerHTML = `
    <div class="lobby-page" style="max-width:560px; padding-top:64px;">
      <div class="plate" style="padding:28px; display:flex; flex-direction:column; gap:14px;">
        <h1>Connecting to Room ${escapeSimple(cleanCode)}...</h1>
        <p class="dossier-note">
          Connecting to the waiting room. Make sure the host has the room open!
        </p>
        <div style="display:flex; gap:10px;">
          <span class="chip chip-amber" id="guest-connect-status">CONNECTING</span>
          <button type="button" class="btn btn-sm" id="guest-cancel-btn">Cancel</button>
        </div>
      </div>
    </div>
  `;
  appRoot.querySelector('#guest-cancel-btn')?.addEventListener('click', showHub);

  transport = new SessionTransport({
    roomCode: cleanCode,
    clientId: myId,
    isHost: false,
    solo: false,
    onMessage: (msg, fromPeer) => {
      if (msg?.type === 'STATE_SYNC' && msg.session) {
        const remoteRoom = getRoomById(msg.session.roomId);
        if (remoteRoom) controller.roomPlugin = remoteRoom;
        controller.handleIncomingTransportMessage(msg, fromPeer);
        if (!guestJoinSent) {
          guestJoinSent = true;
          controller.dispatch({
            type: 'JOIN_PLAYER',
            playerId: myId,
            name: playerName,
          });
        }
      }
    },
    onPose: handleIncomingPose,
    onStatusChange: (status) => {
      currentNetworkStatus = status;
      const waitChip = appRoot.querySelector('#guest-connect-status');
      if (waitChip) waitChip.textContent = status;
      const chip = appRoot.querySelector('#lobby-net-chip') || appRoot.querySelector('#hud-net-chip');
      if (chip) chip.textContent = status;
    },
  });

  controller = new SessionController({
    roomPlugin,
    initialSession: placeholder,
    transport,
    onStateChange: renderActiveSession,
    onEffect: handleEffect,
  });

  transport.start();
  transport.sendHello(playerName);
  const helloRetry = window.setInterval(() => {
    if (guestJoinSent || !transport || transport.destroyed) {
      window.clearInterval(helloRetry);
      return;
    }
    transport.sendHello(playerName);
  }, 1600);

  startTickLoop();
}

function escapeSimple(str) {
  return String(str).replace(/[<>&"']/g, '');
}

function showHub() {
  cleanupSession({ notifyDisconnect: true });
  const params = new URLSearchParams(window.location.search);
  const prefillCode = (params.get('join') || '').toUpperCase().slice(0, 8);

  renderHubView(appRoot, {
    prefillCode,
    defaultName: getSavedName(),
    onHostRoom: (roomId, name) => startHostSession(roomId, name, false),
    onSoloRoom: (roomId, name) => startHostSession(roomId, name, true),
    onJoinRoom: (code, name) => joinGuestSession(code, name),
  });
}

window.addEventListener('pagehide', () => {
  if (controller && transport && !transport.solo) {
    try {
      controller.dispatch({ type: 'DISCONNECT_PLAYER', playerId: myId });
    } catch {
      // Ignore errors during page unload
    }
  }
});

showHub();
