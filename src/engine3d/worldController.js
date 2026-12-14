/**
 * Interactive 3D Roblox-style World Controller.
 * Manages movement, jump physics, third-person orbit camera, remote player interpolation,
 * floor launch pads, speech bubbles, nametags, room signs, and mini-map overlay.
 */

import { buildAstronautParts, getRoleSuitHex } from './avatarRig.js';
import { mat4LookAt, mat4Multiply, mat4Perspective, projectToScreen } from './math3d.js';
import {
  buildStationGeometryList,
  getNearbyInteractable,
  getRoomAtPosition,
  getStandingLaunchPad,
  getWallSigns,
  isComputerUnlocked,
  isPodBayUnlocked,
  resolvePlayerMovement,
  STATION_ROOMS,
} from './stationMap.js';
import { StationWebGLRenderer } from './webglRenderer.js';

export class WorldController {
  constructor({
    glCanvas,
    overlayCanvas,
    myId,
    myName,
    myRoleId,
    session,
    onInteract,
    onStepLaunchPad,
    onRoomChange,
    onSendPose,
  }) {
    this.glCanvas = glCanvas;
    this.overlayCanvas = overlayCanvas;
    this.overlayCtx = overlayCanvas.getContext('2d');
    this.renderer = new StationWebGLRenderer(glCanvas);

    this.myId = myId;
    this.myName = myName;
    this.myRoleId = myRoleId;
    this.session = session;

    this.onInteract = onInteract || (() => {});
    this.onStepLaunchPad = onStepLaunchPad || (() => {});
    this.onRoomChange = onRoomChange || (() => {});
    this.onSendPose = onSendPose || (() => {});

    this.local = {
      x: 0,
      y: 0,
      z: 2.5,
      vy: 0,
      yaw: 0, // faces -Z (North toward Main Computer & status board)
      walkCycle: 0,
      speed: 0,
      grounded: true,
      wavingUntil: 0,
    };

    this.camera = {
      yaw: 0,
      pitch: 0.42,
      distance: 7.4,
      dragging: false,
      lastX: 0,
      lastY: 0,
    };

    this.keys = new Set();
    this.touchMove = { dx: 0, dz: 0 };
    this.remotePoses = new Map(); // id -> { x, y, z, yaw, speed, walkCycle, wavingUntil, targetX, targetY, targetZ, targetYaw, roleId, name }
    this.speechBubbles = new Map(); // id -> { text, expiresAt }
    this.modalOpen = false;

    this.currentRoomId = 'main-hall';
    this.nearbyInteractable = null;
    this.lastPadTriggered = null;
    this.lastPoseSentAt = 0;
    this.rafId = null;
    this.lastTime = performance.now();
    this.destroyed = false;

    this.bindEvents();
    this.handleResize();
    this.startLoop();
  }

  updateSession(session, myRoleId) {
    this.session = session;
    if (myRoleId) this.myRoleId = myRoleId;
  }

  setModalOpen(open) {
    this.modalOpen = Boolean(open);
    if (this.modalOpen) {
      this.keys.clear();
      this.touchMove.dx = 0;
      this.touchMove.dz = 0;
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

  triggerInteract() {
    if (this.modalOpen) return;
    if (this.nearbyInteractable) {
      this.onInteract(this.nearbyInteractable.id);
    }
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
    const prev = this.remotePoses.get(pose.id);
    if (prev) {
      prev.targetX = pose.x;
      prev.targetY = pose.y;
      prev.targetZ = pose.z;
      prev.targetYaw = pose.yaw;
      prev.speed = pose.speed || 0;
      prev.wavingUntil = pose.waving ? performance.now() + 1400 : prev.wavingUntil;
      if (pose.roleId) prev.roleId = pose.roleId;
      if (pose.name) prev.name = pose.name;
    } else {
      this.remotePoses.set(pose.id, {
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
        roleId: pose.roleId || 'mechanic',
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
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyQ', 'KeyR'].includes(code)) {
        if (code === 'Space') e.preventDefault();
        this.keys.add(code);
      }
      if (code === 'Space') {
        this.triggerJump();
      } else if (code === 'KeyE') {
        this.triggerInteract();
      } else if (code === 'KeyF') {
        this.triggerWave();
      }
    };

    this.onKeyUpBound = (e) => {
      this.keys.delete(e.code);
    };

    this.onPointerDownBound = (e) => {
      if (this.modalOpen) return;
      this.camera.dragging = true;
      this.camera.lastX = e.clientX;
      this.camera.lastY = e.clientY;
    };

    this.onPointerMoveBound = (e) => {
      if (!this.camera.dragging) return;
      const dx = e.clientX - this.camera.lastX;
      const dy = e.clientY - this.camera.lastY;
      this.camera.lastX = e.clientX;
      this.camera.lastY = e.clientY;
      this.camera.yaw -= dx * 0.0065;
      this.camera.pitch = Math.min(1.05, Math.max(0.18, this.camera.pitch + dy * 0.005));
    };

    this.onPointerUpBound = () => {
      this.camera.dragging = false;
    };

    this.onWheelBound = (e) => {
      if (this.modalOpen) return;
      this.camera.distance = Math.min(13, Math.max(4.5, this.camera.distance + e.deltaY * 0.004));
    };

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    this.overlayCanvas.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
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

  broadcastPose(force = false) {
    const now = performance.now();
    if (!force && now - this.lastPoseSentAt < 85) return;
    this.lastPoseSentAt = now;
    this.onSendPose({
      id: this.myId,
      name: this.myName,
      roleId: this.myRoleId,
      x: Number(this.local.x.toFixed(2)),
      y: Number(this.local.y.toFixed(2)),
      z: Number(this.local.z.toFixed(2)),
      yaw: Number(this.local.yaw.toFixed(2)),
      speed: Number(this.local.speed.toFixed(2)),
      waving: now < this.local.wavingUntil,
    });
  }

  update(dt, now) {
    // Camera Q/R orbit keys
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
    const moveSpeed = 5.6;

    if (inputMag > 0.05) {
      const nf = forwardInput / Math.max(1, inputMag);
      const ns = strafeInput / Math.max(1, inputMag);
      // Camera forward vector in XZ plane: (-sin(camYaw), -cos(camYaw))
      const sinY = Math.sin(this.camera.yaw);
      const cosY = Math.cos(this.camera.yaw);
      const vx = (-sinY * nf + cosY * ns) * moveSpeed;
      const vz = (-cosY * nf - sinY * ns) * moveSpeed;

      const resolved = resolvePlayerMovement(
        this.local.x,
        this.local.z,
        this.local.x + vx * dt,
        this.local.z + vz * dt,
        this.session?.roomState,
      );
      this.local.x = resolved.x;
      this.local.z = resolved.z;

      const targetYaw = Math.atan2(-vx, -vz);
      let diff = targetYaw - this.local.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.local.yaw += diff * Math.min(1, dt * 14);
      this.local.speed = moveSpeed;
      this.local.walkCycle += dt * 10.5;
    } else {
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

    // Broadcast pose when moving, airborne, or waving
    if (this.local.speed > 0.1 || !this.local.grounded || now < this.local.wavingUntil) {
      this.broadcastPose(false);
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

    // Room & Interactable & Floor Pad triggers
    const room = getRoomAtPosition(this.local.x, this.local.z);
    if (room && room.id !== this.currentRoomId) {
      this.currentRoomId = room.id;
      this.onRoomChange(room);
    }

    const nearby = getNearbyInteractable(this.local.x, this.local.z, this.session?.roomState);
    if (nearby?.id !== this.nearbyInteractable?.id) {
      this.nearbyInteractable = nearby;
      this.updateInteractPromptDom(nearby);
    }

    const padId = getStandingLaunchPad(this.local.x, this.local.z, this.session?.roomState);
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
        promptEl.textContent = `[E] Open ${nearby.label}`;
      } else {
        promptEl.hidden = true;
      }
    }
    if (mobileUseBtn) {
      mobileUseBtn.disabled = !nearby;
      mobileUseBtn.textContent = nearby ? `Open ${nearby.label}` : 'Use';
    }
  }

  render(now) {
    const timeSec = now / 1000;
    const w = this.glCanvas.width;
    const h = this.glCanvas.height;

    const camDist = this.camera.distance;
    const horizDist = camDist * Math.cos(this.camera.pitch);
    const camEye = [
      this.local.x + Math.sin(this.camera.yaw) * horizDist,
      this.local.y + 1.8 + camDist * Math.sin(this.camera.pitch),
      this.local.z + Math.cos(this.camera.yaw) * horizDist,
    ];
    const camTarget = [this.local.x, this.local.y + 1.35, this.local.z];

    const proj = mat4Perspective((56 * Math.PI) / 180, w / Math.max(1, h), 0.2, 160);
    const view = mat4LookAt(camEye, camTarget);
    const viewProj = mat4Multiply(proj, view);

    const stationItems = buildStationGeometryList(this.session?.roomState, this.session?.mission, timeSec);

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
      },
    ];

    for (const [id, rp] of this.remotePoses.entries()) {
      const playerObj = this.session?.players?.find((p) => p.id === id);
      allCharacters.push({
        id,
        name: playerObj?.name || rp.name,
        roleId: playerObj?.roleId || rp.roleId,
        x: rp.x,
        y: rp.y,
        z: rp.z,
        yaw: rp.yaw,
        walkCycle: rp.walkCycle,
        speed: rp.speed,
        waving: now < rp.wavingUntil,
      });
    }

    const avatarPartsList = [];
    for (const ch of allCharacters) {
      avatarPartsList.push(...buildAstronautParts(ch, timeSec));
    }

    this.renderer.render({
      viewProj,
      stationItems,
      avatarPartsList,
      timeSec,
      playersFallback: allCharacters,
    });

    this.renderOverlay2D(viewProj, w, h, allCharacters, now);
  }

  renderOverlay2D(viewProj, w, h, allCharacters, now) {
    const ctx = this.overlayCtx;
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);

    // 1. Floating Wall Signs (Clues painted right on station walls!)
    const signs = getWallSigns(this.session?.mission);
    for (const s of signs) {
      const pt = projectToScreen([s.x, s.y, s.z], viewProj, w, h);
      if (!pt || pt.depth > 28) continue;
      ctx.save();
      ctx.font = '700 12px "IBM Plex Mono", monospace';
      const tw = Math.max(ctx.measureText(s.title).width, ctx.measureText(s.text).width) + 20;
      ctx.fillStyle = 'rgba(10, 15, 22, 0.86)';
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(pt.x - tw / 2, pt.y - 22, tw, 40, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = s.color;
      ctx.font = '700 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(s.title, pt.x, pt.y - 7);
      ctx.fillStyle = '#f0f5fa';
      ctx.font = '700 13px "IBM Plex Sans", sans-serif';
      ctx.fillText(s.text, pt.x, pt.y + 11);
      ctx.restore();
    }

    // 2. Floating Astronaut Nametags & Roblox Speech Bubbles
    for (const ch of allCharacters) {
      const pt = projectToScreen([ch.x, ch.y + 2.6, ch.z], viewProj, w, h);
      if (!pt) continue;

      const badgeColor = getRoleSuitHex(ch.roleId);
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

      // Roblox white speech bubble above nametag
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

    // 3. Top-Right Station Mini-Map (desktop/tablet >= 640px)
    if (w >= 640) {
      this.drawMiniMap(ctx, w, allCharacters);
    }
  }

  drawMiniMap(ctx, viewW, allCharacters) {
    const mapW = 148;
    const mapH = 148;
    const mx = viewW - mapW - 14;
    const my = 66;

    ctx.save();
    ctx.fillStyle = 'rgba(10, 15, 22, 0.84)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(mx, my, mapW, mapH, 8);
    ctx.fill();
    ctx.stroke();

    // Map station coordinates x:[-22..22], z:[-32..19] into 148x148
    const toMapX = (x) => mx + ((x + 22) / 44) * mapW;
    const toMapY = (z) => my + ((z + 32) / 51) * mapH;

    const compOpen = isComputerUnlocked(this.session?.roomState);
    const podOpen = isPodBayUnlocked(this.session?.roomState);

    for (const rm of STATION_ROOMS) {
      if (rm.id === 'computer' && !compOpen) {
        ctx.fillStyle = 'rgba(224, 79, 79, 0.2)';
      } else if (rm.id === 'launchbay' && !podOpen) {
        ctx.fillStyle = 'rgba(224, 79, 79, 0.16)';
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      }
      const rx = toMapX(rm.minX);
      const ry = toMapY(rm.minZ);
      const rw = toMapX(rm.maxX) - rx;
      const rh = toMapY(rm.maxZ) - ry;
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = rm.color;
      ctx.lineWidth = 0.8;
      ctx.strokeRect(rx, ry, rw, rh);
    }

    for (const ch of allCharacters) {
      const px = toMapX(ch.x);
      const py = toMapY(ch.z);
      ctx.fillStyle = getRoleSuitHex(ch.roleId);
      ctx.beginPath();
      ctx.arc(px, py, ch.id === this.myId ? 4.2 : 3.2, 0, Math.PI * 2);
      ctx.fill();
      if (ch.id === this.myId) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  destroy() {
    this.destroyed = true;
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    this.overlayCanvas.removeEventListener('pointerdown', this.onPointerDownBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    this.overlayCanvas.removeEventListener('wheel', this.onWheelBound);
  }
}
