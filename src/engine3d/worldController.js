/**
 * Interactive 3D Roblox-style World Controller.
 * Manages isolated single-room rendering, airlock transitions, immediate multi-player
 * spawn visibility, multi-touch orbit camera + analog movement, speech bubbles, and mini-map.
 */

import { buildAstronautParts, buildInvestigatorParts, getAvatarAccentHex } from './avatarRig.js';
import { mat4LookAt, mat4Multiply, mat4Perspective, projectToScreen } from './math3d.js';
import { SPACE_STATION_WORLD_MAP } from './stationMap.js';
import { StationWebGLRenderer } from './webglRenderer.js';

export const CAMERA_MODES = ['first', 'second', 'third'];
export const CAMERA_MODE_LABELS = {
  first: '1st POV',
  second: '2nd POV',
  third: '3rd POV',
};

export function computeCameraPose(mode, local, camera, clampCameraToRoom, roomId) {
  if (mode === 'first') {
    const pitch = Math.max(-1.15, Math.min(1.15, camera.pitch));
    const eye = [local.x, local.y + 1.88, local.z];
    const cosP = Math.cos(pitch);
    const target = [
      eye[0] - Math.sin(camera.yaw) * cosP * 4.0,
      eye[1] - Math.sin(pitch) * 4.0,
      eye[2] - Math.cos(camera.yaw) * cosP * 4.0,
    ];
    return { eye, target, hideLocalAvatar: true };
  }

  const pitch = Math.max(-0.18, Math.min(0.95, camera.pitch));
  const camDist = camera.distance;
  const horizDist = camDist * Math.cos(pitch);
  const dirSign = mode === 'second' ? -1 : 1;
  const rawEye = [
    local.x + dirSign * Math.sin(camera.yaw) * horizDist,
    local.y + 1.8 + camDist * Math.sin(pitch),
    local.z + dirSign * Math.cos(camera.yaw) * horizDist,
  ];
  const target = [local.x, local.y + 1.35, local.z];
  const eye = typeof clampCameraToRoom === 'function' ? clampCameraToRoom(roomId, target, rawEye) : rawEye;
  return { eye, target, hideLocalAvatar: false };
}

export function pickInteractableAtScreenPoint({
  interactables,
  local,
  viewProj,
  viewW,
  viewH,
  screenX,
  screenY,
}) {
  if (!Array.isArray(interactables) || !local || !viewProj || !viewW || !viewH) return null;
  let best = null;
  let bestScore = Infinity;

  for (const item of interactables) {
    const dist3d = Math.hypot(local.x - item.x, local.z - item.z);
    const maxReach = Math.max(item.radius || 2.0, 2.2) + 1.2;
    if (dist3d > maxReach) continue;

    const pt = projectToScreen([item.x, item.y ?? 1.2, item.z], viewProj, viewW, viewH);
    if (!pt || pt.depth <= 0.1 || pt.depth > 18) continue;

    const screenDist = Math.hypot(pt.x - screenX, pt.y - screenY);
    const hitRadius = Math.max(48, Math.min(130, 280 / Math.max(1.0, pt.depth)));
    if (screenDist <= hitRadius) {
      const score = screenDist + dist3d * 4;
      if (score < bestScore) {
        bestScore = score;
        best = item;
      }
    }
  }
  return best;
}

export class WorldController {
  constructor({
    glCanvas,
    overlayCanvas,
    myId,
    myName,
    myRoleId,
    session,
    roomPlugin,
    worldMap,
    showMiniMap = true,
    onInteract,
    onToggleUv,
    onDropItem,
    onStepLaunchPad,
    onRoomChange,
    onZoneChange,
    onSendPose,
    onCameraModeChange,
  }) {
    this.glCanvas = glCanvas;
    this.overlayCanvas = overlayCanvas;
    this.overlayCtx = overlayCanvas.getContext('2d');
    this.renderer = new StationWebGLRenderer(glCanvas);

    this.roomPlugin = roomPlugin || null;
    this.worldMap = worldMap || this.roomPlugin?.worldMap || SPACE_STATION_WORLD_MAP;
    this.showMiniMap = showMiniMap !== false;
    this.defaultRoomId = this.worldMap.rooms[0].id;
    this.defaultRoleId = this.roomPlugin?.roles?.[0]?.id || 'mechanic';

    this.myId = myId;
    this.myName = myName;
    this.myRoleId = myRoleId || this.defaultRoleId;
    this.session = session;

    this.onInteract = onInteract || (() => {});
    this.onToggleUv = onToggleUv || (() => {});
    this.onDropItem = onDropItem || (() => {});
    this.onStepLaunchPad = onStepLaunchPad || (() => {});
    this.onRoomChange = onRoomChange || (() => {});
    this.onZoneChange = onZoneChange || (() => {});
    this.onSendPose = onSendPose || (() => {});
    this.onCameraModeChange = onCameraModeChange || (() => {});

    // Determine initial room (Room 1 / Waiting Room, or reconnect into last unlocked sector)
    const connected = this.getConnectedPlayers();
    const foundIdx = connected.findIndex((p) => p.id === this.myId);
    this.wasInRoster = foundIdx !== -1;
    this.hasMovedLocally = false;
    const myIdx = foundIdx !== -1 ? foundIdx : connected.length;
    const totalForSpawn = foundIdx !== -1 ? connected.length : connected.length + 1;
    const me = foundIdx !== -1 ? connected[foundIdx] : null;
    const desiredRoom =
      me?.sectorId &&
      this.worldMap.rooms.some((r) => r.id === me.sectorId) &&
      this.worldMap.isRoomUnlocked(session?.roomState, me.sectorId)
        ? me.sectorId
        : this.defaultRoomId;
    this.currentRoomId = this.worldMap.getRoomMeta(desiredRoom).id;
    const initSpawn = this.worldMap.getSpawnPositionForPlayer(
      this.currentRoomId,
      myIdx,
      totalForSpawn || 1,
      'south',
    );

    this.local = {
      x: initSpawn.x,
      y: 0,
      z: initSpawn.z,
      vy: 0,
      yaw: initSpawn.yaw,
      walkCycle: 0,
      speed: 0,
      grounded: true,
      wavingUntil: 0,
    };

    this.cameraMode = 'first';
    this.camera = {
      yaw: initSpawn.yaw,
      pitch: 0,
      distance: 5.6,
      pointerId: null,
      lastX: 0,
      lastY: 0,
    };

    this.keys = new Set();
    this.touchMove = { dx: 0, dz: 0 };
    this.remotePoses = new Map();
    this.speechBubbles = new Map();
    this.modalOpen = false;
    this.pointerLocked = false;

    this.nearbyInteractable = null;
    this.lastPadTriggered = null;
    this.lastPoseSentAt = 0;
    this.transitionCooldownUntil = 0;
    this.lastViewProj = null;
    this.lastViewW = 0;
    this.lastViewH = 0;
    this.rosterSignature = this.computeRosterSignature(session);
    this.rafId = null;
    this.lastTime = performance.now();
    this.destroyed = false;

    this.bindEvents();
    this.updateCameraModeDom();
    this.handleResize();
    this.startLoop();

    // Immediately broadcast initial spawn pose (plus quick follow-ups for newly connecting peers)
    this.initTimers = [
      window.setTimeout(() => !this.destroyed && this.broadcastPose(true), 0),
      window.setTimeout(() => !this.destroyed && this.broadcastPose(true), 400),
      window.setTimeout(() => !this.destroyed && this.broadcastPose(true), 1200),
    ];
  }

  getConnectedPlayers(sessionObj = this.session) {
    const list = sessionObj?.players || [];
    return list.filter((p) => p.connected !== false);
  }

  computeRosterSignature(sessionObj) {
    return this.getConnectedPlayers(sessionObj)
      .map((p) => `${p.id}:${p.roleId}`)
      .join('|');
  }

  updateSession(session, myRoleId) {
    this.session = session;
    if (myRoleId) this.myRoleId = myRoleId;
    const connected = this.getConnectedPlayers(session);
    const connectedIds = new Set(connected.map((p) => p.id));
    for (const pid of Array.from(this.remotePoses.keys())) {
      if (!connectedIds.has(pid)) {
        this.remotePoses.delete(pid);
        this.speechBubbles.delete(pid);
      }
    }
    const myIdx = connected.findIndex((p) => p.id === this.myId);
    if (myIdx !== -1) {
      if (connected[myIdx].name) this.myName = connected[myIdx].name;
      if (!this.wasInRoster) {
        this.wasInRoster = true;
        if (!this.hasMovedLocally) {
          const spawn = this.worldMap.getSpawnPositionForPlayer(
            this.currentRoomId,
            myIdx,
            connected.length || 1,
            'south',
          );
          this.local.x = spawn.x;
          this.local.z = spawn.z;
          this.local.yaw = spawn.yaw;
        }
        this.broadcastPose(true);
      }
    }
    const nextSig = this.computeRosterSignature(session);
    if (nextSig !== this.rosterSignature) {
      this.rosterSignature = nextSig;
      this.broadcastPose(true);
    }
  }

  requestPointerLock() {
    if (this.modalOpen || this.destroyed) return;
    const req = this.overlayCanvas?.requestPointerLock;
    if (typeof req !== 'function') return;
    try {
      const maybePromise = req.call(this.overlayCanvas);
      if (maybePromise && typeof maybePromise.catch === 'function') {
        maybePromise.catch(() => {});
      }
    } catch {
      // Ignore pointer lock rejection
    }
  }

  exitPointerLock() {
    if (document.pointerLockElement === this.overlayCanvas && typeof document.exitPointerLock === 'function') {
      try {
        document.exitPointerLock();
      } catch {
        // Ignore
      }
    }
  }

  setModalOpen(open) {
    this.modalOpen = Boolean(open);
    if (this.modalOpen) {
      this.keys.clear();
      this.touchMove.dx = 0;
      this.touchMove.dz = 0;
      this.camera.pointerId = null;
      this.exitPointerLock();
    }
  }

  getCameraMode() {
    return this.cameraMode;
  }

  setCameraMode(mode) {
    if (!CAMERA_MODES.includes(mode) || mode === this.cameraMode) return this.cameraMode;
    this.cameraMode = mode;
    if (mode === 'first') {
      this.camera.pitch = Math.max(-0.4, Math.min(0.35, this.camera.pitch));
      this.local.yaw = this.camera.yaw;
    } else {
      this.camera.pitch = Math.max(0.16, Math.min(0.95, this.camera.pitch < 0.05 ? 0.28 : this.camera.pitch));
    }
    this.updateCameraModeDom();
    this.onCameraModeChange(this.cameraMode);
    return this.cameraMode;
  }

  cycleCameraMode() {
    const idx = CAMERA_MODES.indexOf(this.cameraMode);
    const nextMode = CAMERA_MODES[(idx + 1) % CAMERA_MODES.length];
    return this.setCameraMode(nextMode);
  }

  updateCameraModeDom() {
    const label = CAMERA_MODE_LABELS[this.cameraMode] || '1st POV';
    const mobilePovBtn = document.getElementById('btn-mobile-pov');
    if (mobilePovBtn) {
      mobilePovBtn.textContent = label;
    }
    const hudPovBtn = document.getElementById('hud-pov-btn');
    if (hudPovBtn) {
      hudPovBtn.textContent = `[F] ${label}`;
    }
  }

  setTouchMove(dx, dz) {
    this.touchMove.dx = dx;
    this.touchMove.dz = dz;
  }

  triggerJump() {
    if (this.local.grounded && !this.modalOpen) {
      this.local.vy = 6.8;
      this.local.grounded = false;
    }
  }

  triggerWave() {
    this.local.wavingUntil = performance.now() + 1800;
    this.broadcastPose(true);
  }

  getDropLocation() {
    const yaw = this.cameraMode === 'first' ? this.camera.yaw : this.local.yaw;
    const rawX = this.local.x - Math.sin(yaw) * 0.85;
    const rawZ = this.local.z - Math.cos(yaw) * 0.85;
    const meta = this.worldMap.getRoomMeta(this.currentRoomId);
    const minX = (meta?.minX ?? -9) + 0.4;
    const maxX = (meta?.maxX ?? 9) - 0.4;
    const minZ = (meta?.minZ ?? -7) + 0.4;
    const maxZ = (meta?.maxZ ?? 7) - 0.4;
    const x = Number(Math.max(minX, Math.min(maxX, rawX)).toFixed(2));
    const z = Number(Math.max(minZ, Math.min(maxZ, rawZ)).toFixed(2));
    return { roomId: this.currentRoomId, x, z };
  }

  triggerInteract(target = this.nearbyInteractable) {
    if (this.modalOpen || !target) return;
    if (target.id === 'airlock-next') {
      const nextId = this.worldMap.getNextRoomId(this.currentRoomId);
      if (nextId && this.worldMap.isRoomSolved(this.session?.roomState, this.currentRoomId)) {
        this.transitionToRoom(nextId, 'south');
      }
      return;
    }
    if (target.id === 'airlock-prev') {
      const prevId = this.worldMap.getPrevRoomId(this.currentRoomId);
      if (prevId) {
        this.transitionToRoom(prevId, 'north');
      }
      return;
    }
    this.onInteract(target.id);
  }

  handleRightClickInteract(clientX, clientY) {
    if (this.modalOpen) return;
    const viewW = this.lastViewW || this.overlayCanvas.width || window.innerWidth;
    const viewH = this.lastViewH || this.overlayCanvas.height || window.innerHeight;
    let screenX = viewW / 2;
    let screenY = viewH / 2;

    if (!this.pointerLocked) {
      const rect = this.overlayCanvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        screenX = ((clientX - rect.left) / rect.width) * viewW;
        screenY = ((clientY - rect.top) / rect.height) * viewH;
      }
    }

    const activeInteractables = this.worldMap.getActiveInteractables
      ? this.worldMap.getActiveInteractables(this.currentRoomId, this.session?.roomState, this.myId)
      : (this.worldMap.interactables || []).filter((item) => item.roomId === this.currentRoomId);

    const picked = pickInteractableAtScreenPoint({
      interactables: activeInteractables,
      local: this.local,
      viewProj: this.lastViewProj,
      viewW,
      viewH,
      screenX,
      screenY,
    });

    if (picked) {
      this.triggerInteract(picked);
    } else if (this.nearbyInteractable) {
      this.triggerInteract(this.nearbyInteractable);
    }
  }

  transitionToRoom(targetRoomId, fromSide = 'south') {
    const meta = this.worldMap.getRoomMeta(targetRoomId);
    if (!meta || meta.id === this.currentRoomId) return;
    if (!this.worldMap.isRoomUnlocked(this.session?.roomState, meta.id)) return;

    this.currentRoomId = meta.id;
    const connected = this.getConnectedPlayers();
    const myIdx = Math.max(
      0,
      connected.findIndex((p) => p.id === this.myId),
    );
    const spawn = this.worldMap.getSpawnPositionForPlayer(meta.id, myIdx, connected.length || 1, fromSide);

    this.local.x = spawn.x;
    this.local.y = 0;
    this.local.z = spawn.z;
    this.local.vy = 0;
    this.local.yaw = spawn.yaw;
    this.local.grounded = true;
    this.local.speed = 0;

    this.camera.yaw = fromSide === 'north' ? Math.PI : 0;
    this.transitionCooldownUntil = performance.now() + 1500;
    this.nearbyInteractable = null;
    this.lastPadTriggered = null;
    this.updateInteractPromptDom(null);

    this.broadcastPose(true);
    this.onRoomChange(meta, true);
  }

  triggerSpeechBubble(playerId, text) {
    if (!text) return;
    this.speechBubbles.set(playerId, {
      text: String(text).slice(0, 64),
      expiresAt: performance.now() + 6200,
    });
  }

  updateRemotePose(pose) {
    if (!pose || pose.id === this.myId) return;
    const roomId = pose.roomId || this.defaultRoomId;
    const prev = this.remotePoses.get(pose.id);
    if (prev) {
      const roomChanged = prev.roomId !== roomId;
      prev.roomId = roomId;
      prev.targetX = pose.x;
      prev.targetY = pose.y;
      prev.targetZ = pose.z;
      prev.targetYaw = pose.yaw;
      prev.speed = pose.speed || 0;
      prev.wavingUntil = pose.waving ? performance.now() + 1400 : prev.wavingUntil;
      if (pose.heldItem !== undefined) prev.heldItem = pose.heldItem;
      if (pose.uvOn !== undefined) prev.uvOn = Boolean(pose.uvOn);
      if (pose.roleId) prev.roleId = pose.roleId;
      if (pose.name) prev.name = pose.name;
      if (roomChanged) {
        prev.x = pose.x;
        prev.y = pose.y;
        prev.z = pose.z;
        prev.yaw = pose.yaw;
      }
    } else {
      this.remotePoses.set(pose.id, {
        roomId,
        x: pose.x,
        y: pose.y,
        z: pose.z,
        yaw: pose.yaw,
        targetX: pose.x,
        targetY: pose.y,
        targetZ: pose.z,
        targetYaw: pose.yaw,
        walkCycle: 0,
        speed: pose.speed || 0,
        wavingUntil: pose.waving ? performance.now() + 1400 : 0,
        heldItem: pose.heldItem || null,
        uvOn: Boolean(pose.uvOn),
        roleId: pose.roleId || this.defaultRoleId,
        name: pose.name || 'Crew',
      });
    }
  }

  bindEvents() {
    this.onResizeBound = () => this.handleResize();
    window.addEventListener('resize', this.onResizeBound);

    this.onKeyDownBound = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || this.modalOpen) {
        return;
      }
      const code = e.code;
      if (
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyQ', 'KeyR'].includes(
          code,
        )
      ) {
        if (code === 'Space') e.preventDefault();
        this.keys.add(code);
      }
      if (code === 'Space') {
        this.triggerJump();
      } else if (code === 'KeyE') {
        this.triggerInteract();
      } else if (code === 'KeyF') {
        this.cycleCameraMode();
      } else if (code === 'KeyV') {
        this.triggerWave();
      } else if (code === 'KeyU') {
        this.onToggleUv();
      } else if (code === 'KeyG') {
        this.onDropItem(this.getDropLocation());
      }
    };

    this.onKeyUpBound = (e) => {
      this.keys.delete(e.code);
    };

    this.onPointerLockChangeBound = () => {
      this.pointerLocked = document.pointerLockElement === this.overlayCanvas;
      this.overlayCanvas.classList.toggle('pointer-locked', this.pointerLocked);
      if (this.pointerLocked) {
        this.camera.pointerId = null;
      }
    };

    const clampPitch = (nextPitch) =>
      this.cameraMode === 'first'
        ? Math.min(1.15, Math.max(-1.15, nextPitch))
        : Math.min(0.95, Math.max(-0.18, nextPitch));

    this.onMouseMoveBound = (e) => {
      if (!this.pointerLocked || this.modalOpen) return;
      const dx = Math.max(-120, Math.min(120, e.movementX || 0));
      const dy = Math.max(-120, Math.min(120, e.movementY || 0));
      this.camera.yaw -= dx * 0.0028;
      this.camera.pitch = clampPitch(this.camera.pitch + dy * 0.0024);
    };

    this.onPointerDownBound = (e) => {
      if (this.modalOpen) return;
      if (e.pointerType === 'mouse') {
        if (e.button === 2) {
          e.preventDefault();
          this.handleRightClickInteract(e.clientX, e.clientY);
          return;
        }
        if (e.button !== 0) return;
        if (!this.pointerLocked) {
          this.requestPointerLock();
          // Keep drag fallback active in case pointer lock is blocked by browser/iframe
          if (this.camera.pointerId === null) {
            this.camera.pointerId = e.pointerId;
            this.camera.lastX = e.clientX;
            this.camera.lastY = e.clientY;
          }
        }
        return;
      }
      if (this.camera.pointerId !== null) return;
      this.camera.pointerId = e.pointerId;
      this.camera.lastX = e.clientX;
      this.camera.lastY = e.clientY;
    };

    this.onContextMenuBound = (e) => {
      if (!this.modalOpen) {
        e.preventDefault();
      }
    };

    this.onPointerMoveBound = (e) => {
      if (this.pointerLocked || e.pointerId !== this.camera.pointerId) return;
      const dx = e.clientX - this.camera.lastX;
      const dy = e.clientY - this.camera.lastY;
      this.camera.lastX = e.clientX;
      this.camera.lastY = e.clientY;
      this.camera.yaw -= dx * 0.0065;
      this.camera.pitch = clampPitch(this.camera.pitch + dy * 0.005);
    };

    this.onPointerUpBound = (e) => {
      if (e.pointerId === this.camera.pointerId) {
        this.camera.pointerId = null;
      }
    };

    this.onWheelBound = (e) => {
      if (this.modalOpen) return;
      this.camera.distance = Math.min(10.5, Math.max(3.6, this.camera.distance + e.deltaY * 0.004));
    };

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    document.addEventListener('pointerlockchange', this.onPointerLockChangeBound);
    window.addEventListener('mousemove', this.onMouseMoveBound);
    this.overlayCanvas.addEventListener('pointerdown', this.onPointerDownBound);
    this.overlayCanvas.addEventListener('contextmenu', this.onContextMenuBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    window.addEventListener('pointercancel', this.onPointerUpBound);
    this.overlayCanvas.addEventListener('wheel', this.onWheelBound, { passive: true });
  }

  handleResize() {
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(240, window.innerHeight);
    this.renderer.resize(w, h);
    if (this.overlayCanvas.width !== w || this.overlayCanvas.height !== h) {
      this.overlayCanvas.width = w;
      this.overlayCanvas.height = h;
    }
  }

  startLoop() {
    const step = (now) => {
      if (this.destroyed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.update(dt, now);
      this.render(now);
      this.rafId = window.requestAnimationFrame(step);
    };
    this.rafId = window.requestAnimationFrame(step);
  }

  getPlayerHeldState(playerId) {
    const rs = this.session?.roomState;
    const heldItem = rs?.heldItems?.[playerId] || null;
    const uvOn = Boolean(heldItem === 'uv-flashlight' && rs?.uvOnByPlayer?.[playerId]);
    return { heldItem, uvOn };
  }

  broadcastPose(force = false) {
    const now = performance.now();
    if (!force && now - this.lastPoseSentAt < 85) return;
    this.lastPoseSentAt = now;
    const { heldItem, uvOn } = this.getPlayerHeldState(this.myId);
    this.onSendPose({
      id: this.myId,
      name: this.myName,
      roleId: this.myRoleId,
      roomId: this.currentRoomId,
      x: Number(this.local.x.toFixed(2)),
      y: Number(this.local.y.toFixed(2)),
      z: Number(this.local.z.toFixed(2)),
      yaw: Number(this.local.yaw.toFixed(2)),
      speed: Number(this.local.speed.toFixed(2)),
      waving: now < this.local.wavingUntil,
      heldItem,
      uvOn,
    });
  }

  update(dt, now) {
    if (this.keys.has('KeyQ')) this.camera.yaw += 1.9 * dt;
    if (this.keys.has('KeyR')) this.camera.yaw -= 1.9 * dt;

    let forwardInput = 0;
    let strafeInput = 0;
    if (!this.modalOpen) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forwardInput += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forwardInput -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafeInput += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafeInput -= 1;

      strafeInput += this.touchMove.dx;
      forwardInput -= this.touchMove.dz;
    }

    const inputMag = Math.hypot(forwardInput, strafeInput);
    const maxSpeed = 5.6;

    if (inputMag > 0.05) {
      this.hasMovedLocally = true;
      const clampedMag = Math.min(1, inputMag);
      const activeSpeed = maxSpeed * clampedMag;
      const nf = forwardInput / inputMag;
      const ns = strafeInput / inputMag;

      const sinY = Math.sin(this.camera.yaw);
      const cosY = Math.cos(this.camera.yaw);
      const vx = (-sinY * nf + cosY * ns) * activeSpeed;
      const vz = (-cosY * nf - sinY * ns) * activeSpeed;

      const resolved = this.worldMap.resolvePlayerMovement(
        this.currentRoomId,
        this.local.x,
        this.local.z,
        this.local.x + vx * dt,
        this.local.z + vz * dt,
        this.session?.roomState,
      );
      this.local.x = resolved.x;
      this.local.z = resolved.z;

      if (this.cameraMode === 'first') {
        this.local.yaw = this.camera.yaw;
      } else {
        const targetYaw = Math.atan2(-vx, -vz);
        let diff = targetYaw - this.local.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.local.yaw += diff * Math.min(1, dt * 14);
      }
      this.local.speed = activeSpeed;
      this.local.walkCycle += dt * (4.5 + clampedMag * 6.5);
    } else {
      if (this.cameraMode === 'first') {
        this.local.yaw = this.camera.yaw;
      }
      this.local.speed = 0;
    }

    // Jump gravity
    if (!this.local.grounded || this.local.y > 0) {
      this.local.vy -= 18.5 * dt;
      this.local.y += this.local.vy * dt;
      if (this.local.y <= 0) {
        this.local.y = 0;
        this.local.vy = 0;
        this.local.grounded = true;
      }
    }

    // Active pose broadcast + 1.5s idle heartbeat so late-joining peers see idle players immediately
    if (this.local.speed > 0.1 || !this.local.grounded || now < this.local.wavingUntil) {
      this.broadcastPose(false);
    } else if (now - this.lastPoseSentAt >= 1500) {
      this.broadcastPose(true);
    }

    // Interpolate remote teammates smoothly
    for (const rp of this.remotePoses.values()) {
      rp.x += (rp.targetX - rp.x) * Math.min(1, dt * 12);
      rp.y += (rp.targetY - rp.y) * Math.min(1, dt * 12);
      rp.z += (rp.targetZ - rp.z) * Math.min(1, dt * 12);
      let dy = rp.targetYaw - rp.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      rp.yaw += dy * Math.min(1, dt * 12);
      if (rp.speed > 0.1) rp.walkCycle += dt * 10.5;
    }

    // Track live quadrant zone in single-room multi-area maps
    if (this.worldMap.getZoneAt) {
      const zone = this.worldMap.getZoneAt(this.local.x, this.local.z);
      if (zone && zone.id !== this.currentZone?.id) {
        this.currentZone = zone;
        this.onZoneChange(zone);
      }
    }

    // Auto-transition when walking straight through an unlocked Exit Door (multi-room maps only)
    if (this.worldMap.rooms.length > 1 && !this.modalOpen && now >= this.transitionCooldownUntil) {
      const nextRoomId = this.worldMap.getExitTrigger(
        this.currentRoomId,
        this.local.x,
        this.local.z,
        this.session?.roomState,
      );
      if (nextRoomId) {
        this.transitionToRoom(nextRoomId, 'south');
        return;
      }
    }

    // Nearby interactable / door prompt
    const nearby = this.worldMap.getNearbyInteractable(
      this.currentRoomId,
      this.local.x,
      this.local.z,
      this.session?.roomState,
      this.myId,
    );
    if (
      nearby?.id !== this.nearbyInteractable?.id ||
      nearby?.promptText !== this.nearbyInteractable?.promptText ||
      nearby?.label !== this.nearbyInteractable?.label
    ) {
      this.nearbyInteractable = nearby;
      this.updateInteractPromptDom(nearby);
    }

    // Floor trigger pads (used by Space Station Launch Bay)
    const padId = this.worldMap.getStandingFloorTrigger
      ? this.worldMap.getStandingFloorTrigger(this.currentRoomId, this.local.x, this.local.z, this.session?.roomState)
      : null;
    if (padId && padId !== this.lastPadTriggered) {
      this.lastPadTriggered = padId;
      this.onStepLaunchPad(padId);
    } else if (!padId) {
      this.lastPadTriggered = null;
    }
  }

  updateInteractPromptDom(nearby) {
    const promptEl = document.getElementById('hud-interact-prompt');
    const mobileUseBtn = document.getElementById('btn-mobile-use');
    if (promptEl) {
      if (nearby) {
        promptEl.hidden = false;
        promptEl.textContent =
          nearby.promptText ||
          (nearby.id === 'airlock-next' || nearby.id === 'airlock-prev'
            ? `[E] ${nearby.label}`
            : `[E] Open ${nearby.label}`);
      } else {
        promptEl.hidden = true;
      }
    }
    if (mobileUseBtn) {
      mobileUseBtn.disabled = !nearby;
      mobileUseBtn.textContent = nearby
        ? nearby.mobileLabel ||
          (nearby.id === 'airlock-next' || nearby.id === 'airlock-prev'
            ? nearby.label
            : `Open ${nearby.label}`)
        : 'Use';
    }
  }

  getVisibleCharacters(now) {
    const myHeld = this.getPlayerHeldState(this.myId);
    const allCharacters = [
      {
        id: this.myId,
        name: this.myName,
        roleId: this.myRoleId,
        x: this.local.x,
        y: this.local.y,
        z: this.local.z,
        yaw: this.local.yaw,
        walkCycle: this.local.walkCycle,
        speed: this.local.speed,
        waving: now < this.local.wavingUntil,
        heldItem: myHeld.heldItem,
        uvOn: myHeld.uvOn,
      },
    ];

    const isSingleRoom = this.worldMap.rooms.length === 1;
    const connected = this.getConnectedPlayers();
    connected.forEach((player, idx) => {
      if (player.id === this.myId) return;
      const rp = this.remotePoses.get(player.id);
      const effectiveRoom = isSingleRoom ? this.currentRoomId : rp?.roomId || player.sectorId || this.defaultRoomId;
      if (effectiveRoom !== this.currentRoomId) return;
      const remoteHeld = this.getPlayerHeldState(player.id);

      if (rp && rp.roomId === this.currentRoomId) {
        allCharacters.push({
          id: player.id,
          name: player.name || rp.name,
          roleId: player.roleId || rp.roleId,
          x: rp.x,
          y: rp.y,
          z: rp.z,
          yaw: rp.yaw,
          walkCycle: rp.walkCycle,
          speed: rp.speed,
          waving: now < rp.wavingUntil,
          heldItem: remoteHeld.heldItem || rp.heldItem || null,
          uvOn: remoteHeld.uvOn || Boolean(rp.uvOn),
        });
      } else {
        // Render immediately at deterministic non-overlapping spawn slot before first pose packet arrives!
        const spawn = this.worldMap.getSpawnPositionForPlayer(this.currentRoomId, idx, connected.length, 'south');
        allCharacters.push({
          id: player.id,
          name: player.name || 'Player',
          roleId: player.roleId || this.defaultRoleId,
          x: spawn.x,
          y: 0,
          z: spawn.z,
          yaw: spawn.yaw,
          walkCycle: 0,
          speed: 0,
          waving: false,
          heldItem: remoteHeld.heldItem,
          uvOn: remoteHeld.uvOn,
        });
      }
    });

    return allCharacters;
  }

  render(now) {
    const timeSec = now / 1000;
    const w = this.glCanvas.width;
    const h = this.glCanvas.height;

    const { eye: camEye, target: camTarget, hideLocalAvatar } = computeCameraPose(
      this.cameraMode,
      this.local,
      this.camera,
      this.worldMap.clampCameraToRoom,
      this.currentRoomId,
    );

    const proj = mat4Perspective((56 * Math.PI) / 180, w / Math.max(1, h), 0.12, 160);
    const view = mat4LookAt(camEye, camTarget);
    const viewProj = mat4Multiply(proj, view);
    this.lastViewProj = viewProj;
    this.lastViewW = w;
    this.lastViewH = h;

    const theme = this.worldMap.theme || 'space';
    const allCharacters = this.getVisibleCharacters(now);

    const stationItems = this.worldMap.buildGeometryList(
      this.currentRoomId,
      this.session?.roomState,
      this.session?.mission,
      timeSec,
      allCharacters,
    );

    const avatarPartsList = [];
    for (const ch of allCharacters) {
      if (hideLocalAvatar && ch.id === this.myId) continue;
      if (theme === 'manor') {
        avatarPartsList.push(...buildInvestigatorParts(ch, timeSec, this.roomPlugin?.roles));
      } else {
        avatarPartsList.push(...buildAstronautParts(ch, timeSec));
      }
    }

    this.renderer.render({
      viewProj,
      stationItems,
      avatarPartsList,
      timeSec,
      playersFallback: allCharacters,
      theme,
    });

    this.renderOverlay2D(viewProj, w, h, allCharacters, now);
  }

  renderOverlay2D(viewProj, w, h, allCharacters, now) {
    const ctx = this.overlayCtx;
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);

    // 1. Floating Wall Signs for Current Room Only
    const signs = this.worldMap.getWallSigns(
      this.currentRoomId,
      this.session?.mission,
      this.session?.roomState,
      allCharacters,
    );
    for (const s of signs) {
      const pt = projectToScreen([s.x, s.y, s.z], viewProj, w, h);
      if (!pt || pt.depth > (s.range || 28)) continue;
      const sy = Math.max(76, pt.y);
      ctx.save();
      ctx.font = '700 12px "IBM Plex Mono", monospace';
      const tw = Math.min(260, Math.max(ctx.measureText(s.title).width, ctx.measureText(s.text).width) + 22);
      ctx.fillStyle = 'rgba(10, 15, 22, 0.88)';
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(pt.x - tw / 2, sy - 22, tw, 40, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = s.color;
      ctx.font = '700 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(s.title, pt.x, sy - 7, tw - 10);
      ctx.fillStyle = '#f0f5fa';
      ctx.font = '700 12.5px "IBM Plex Sans", sans-serif';
      ctx.fillText(s.text, pt.x, sy + 11, tw - 10);
      ctx.restore();
    }

    // 2. Character Nametags & Speech Bubbles
    for (const ch of allCharacters) {
      if (this.cameraMode === 'first' && ch.id === this.myId) continue;
      const pt = projectToScreen([ch.x, ch.y + 2.75, ch.z], viewProj, w, h);
      if (!pt) continue;

      const badgeColor = getAvatarAccentHex(ch, this.roomPlugin?.roles);
      ctx.save();
      ctx.font = '600 12px "IBM Plex Sans", sans-serif';
      const label = ch.name;
      const boxW = ctx.measureText(label).width + 18;

      ctx.fillStyle = 'rgba(9, 13, 19, 0.78)';
      ctx.beginPath();
      ctx.roundRect(pt.x - boxW / 2, pt.y - 12, boxW, 22, 5);
      ctx.fill();
      ctx.strokeStyle = badgeColor;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, pt.x, pt.y - 1);

      const bubble = this.speechBubbles.get(ch.id);
      if (bubble && now < bubble.expiresAt) {
        ctx.font = '600 12.5px "IBM Plex Sans", sans-serif';
        const bw = Math.min(230, ctx.measureText(bubble.text).width + 22);
        const by = pt.y - 46;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(pt.x - bw / 2, by, bw, 28, 8);
        ctx.fill();
        ctx.fillStyle = '#11161d';
        ctx.fillText(bubble.text, pt.x, by + 14, 210);
      }
      ctx.restore();
    }

    // 3. Single-Room Mini-Map (only shows current room, no upcoming rooms!)
    if (this.showMiniMap && w >= 640) {
      this.drawMiniMap(ctx, w, h, allCharacters);
    }

    // 4. Center-screen Crosshair (crisp when pointer-locked, subtle when unlocked on desktop)
    if (!this.modalOpen && (this.pointerLocked || w >= 640)) {
      this.drawCrosshair(ctx, w, h);
    }
  }

  drawCrosshair(ctx, viewW, viewH) {
    const cx = Math.round(viewW / 2) + 0.5;
    const cy = Math.round(viewH / 2) + 0.5;
    const locked = this.pointerLocked;
    const gap = locked ? 5 : 6;
    const arm = locked ? 7 : 6;

    ctx.save();
    ctx.globalAlpha = locked ? 0.92 : 0.45;
    ctx.lineCap = 'round';

    const drawArms = (strokeStyle, lineWidth) => {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      ctx.moveTo(cx - gap - arm, cy);
      ctx.lineTo(cx - gap, cy);
      ctx.moveTo(cx + gap, cy);
      ctx.lineTo(cx + gap + arm, cy);
      ctx.moveTo(cx, cy - gap - arm);
      ctx.lineTo(cx, cy - gap);
      ctx.moveTo(cx, cy + gap);
      ctx.lineTo(cx, cy + gap + arm);
      ctx.stroke();
    };

    // Dark outline for high contrast over any room surface
    drawArms('rgba(6, 10, 18, 0.78)', 3.2);
    drawArms(this.nearbyInteractable ? '#f5c25b' : '#f4f7fb', 1.6);

    // Center dot
    ctx.fillStyle = 'rgba(6, 10, 18, 0.78)';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = this.nearbyInteractable ? '#f5c25b' : '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawMiniMap(ctx, viewW, viewH, allCharacters) {
    const mapW = 132;
    const mapH = 100;
    const mx = viewW - mapW - 12;
    const my = viewW >= 900 ? Math.max(60, viewH - mapH - 102) : 60;
    const meta = this.worldMap.getRoomMeta(this.currentRoomId);
    const solved = this.worldMap.isRoomSolved(this.session?.roomState, this.currentRoomId);

    ctx.save();
    ctx.fillStyle = 'rgba(10, 15, 22, 0.86)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(mx, my, mapW, mapH, 8);
    ctx.fill();
    ctx.stroke();

    const minX = meta.minX ?? -9;
    const maxX = meta.maxX ?? 9;
    const minZ = meta.minZ ?? -7;
    const maxZ = meta.maxZ ?? 7;
    const spanX = Math.max(1, maxX - minX);
    const spanZ = Math.max(1, maxZ - minZ);
    const toMapX = (x) => mx + 12 + ((x - minX) / spanX) * (mapW - 24);
    const toMapY = (z) => my + 14 + ((z - minZ) / spanZ) * (mapH - 24);

    // Room Floor Outline
    const rx = toMapX(minX);
    const ry = toMapY(minZ);
    const rw = toMapX(maxX) - rx;
    const rh = toMapY(maxZ) - ry;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(rx, ry, rw, rh);

    // Optional quadrant zones & interior dividers (e.g. Vance Manor Hall)
    const zoneColorById = new Map();
    if (Array.isArray(this.worldMap.zones) && this.worldMap.zones.length) {
      for (const z of this.worldMap.zones) {
        zoneColorById.set(z.id, z.color);
        ctx.save();
        ctx.globalAlpha = 0.14;
        ctx.fillStyle = z.color;
        const zx = toMapX(z.minX);
        const zy = toMapY(z.minZ);
        ctx.fillRect(zx, zy, toMapX(z.maxX) - zx, toMapY(z.maxZ) - zy);
        ctx.restore();
      }
    }
    if (Array.isArray(this.worldMap.dividers) && this.worldMap.dividers.length) {
      ctx.fillStyle = 'rgba(232, 164, 53, 0.72)';
      for (const d of this.worldMap.dividers) {
        const dx = toMapX(d.minX);
        const dy = toMapY(d.minZ);
        const dw = Math.max(1.8, toMapX(d.maxX) - dx);
        const dh = Math.max(1.8, toMapY(d.maxZ) - dy);
        ctx.fillRect(dx, dy, dw, dh);
      }
    }

    ctx.strokeStyle = meta.color;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(rx, ry, rw, rh);

    // Exit Door Bar (North)
    if (this.worldMap.getNextRoomId(this.currentRoomId)) {
      ctx.fillStyle = solved ? '#2ec47a' : '#ef5350';
      ctx.fillRect(toMapX(-2.2), ry - 2, toMapX(2.2) - toMapX(-2.2), 4);
    }

    // Return Door Bar (South)
    if (this.worldMap.getPrevRoomId(this.currentRoomId)) {
      ctx.fillStyle = '#98a8b8';
      ctx.fillRect(toMapX(-2.2), ry + rh - 2, toMapX(2.2) - toMapX(-2.2), 4);
    }

    // Interactables in Current Room
    for (const item of this.worldMap.interactables) {
      if (item.roomId !== this.currentRoomId) continue;
      ctx.fillStyle = (item.zoneId && zoneColorById.get(item.zoneId)) || meta.color;
      ctx.fillRect(toMapX(item.x) - 2.5, toMapY(item.z) - 2.5, 5, 5);
    }

    // Launch Pads if present in active worldMap
    if (this.worldMap.launchPads?.length && this.currentRoomId === 'launchbay') {
      for (const pad of this.worldMap.launchPads) {
        const lit = Boolean(this.session?.roomState?.launchBay?.pads?.[pad.id]);
        ctx.fillStyle = lit ? '#2ec47a' : '#f0b232';
        ctx.beginPath();
        ctx.arc(toMapX(pad.x), toMapY(pad.z), 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Players in Current Room
    for (const ch of allCharacters) {
      const px = toMapX(ch.x);
      const py = toMapY(ch.z);
      ctx.fillStyle = getAvatarAccentHex(ch, this.roomPlugin?.roles);
      ctx.beginPath();
      ctx.arc(px, py, ch.id === this.myId ? 4.4 : 3.4, 0, Math.PI * 2);
      ctx.fill();
      if (ch.id === this.myId) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  destroy() {
    this.destroyed = true;
    this.exitPointerLock();
    if (this.initTimers) {
      this.initTimers.forEach((id) => window.clearTimeout(id));
      this.initTimers = [];
    }
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    document.removeEventListener('pointerlockchange', this.onPointerLockChangeBound);
    window.removeEventListener('mousemove', this.onMouseMoveBound);
    this.overlayCanvas.removeEventListener('pointerdown', this.onPointerDownBound);
    this.overlayCanvas.removeEventListener('contextmenu', this.onContextMenuBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    window.removeEventListener('pointercancel', this.onPointerUpBound);
    this.overlayCanvas.removeEventListener('wheel', this.onWheelBound);
  }
}
