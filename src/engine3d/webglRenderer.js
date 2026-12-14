/**
 * Pure WebGL 1.0 Renderer (with automatic 2D top-down Canvas fallback).
 * Renders outer space starfield + ringed planet, station floors/walls/props,
 * and blocky Roblox-style astronauts with directional shading and emissive glow.
 */

import { mat4Multiply, mat4TRS } from './math3d.js';

const VERT_SRC = `
  attribute vec3 aPos;
  attribute vec3 aNormal;
  attribute vec2 aUv;

  uniform mat4 uViewProj;
  uniform mat4 uModel;

  varying vec3 vNormal;
  varying vec2 vUv;

  void main() {
    vNormal = mat3(uModel) * aNormal;
    vUv = aUv;
    gl_Position = uViewProj * uModel * vec4(aPos, 1.0);
  }
`;

const FRAG_SRC = `
  precision mediump float;

  uniform vec3 uColor;
  uniform float uEmissive;
  uniform float uUnlit;
  uniform float uUseTex;
  uniform sampler2D uTex;

  varying vec3 vNormal;
  varying vec2 vUv;

  void main() {
    vec3 baseColor = uColor;
    if (uUseTex > 0.5) {
      baseColor *= texture2D(uTex, vUv).rgb;
    }

    if (uUnlit > 0.5) {
      gl_FragColor = vec4(baseColor, 1.0);
      return;
    }

    vec3 n = normalize(vNormal);
    vec3 lightDir = normalize(vec3(0.42, 0.85, 0.32));
    float diff = max(dot(n, lightDir), 0.0);
    float hemi = n.y * 0.16 + 0.52;
    vec3 lit = baseColor * (hemi * 0.68 + diff * 0.55) + baseColor * uEmissive;
    gl_FragColor = vec4(clamp(lit, 0.0, 1.0), 1.0);
  }
`;

function createUnitBoxBuffers(gl) {
  // 24 vertices (4 per face so normals + UVs stay crisp)
  const positions = new Float32Array([
    // +Z
    -0.5, -0.5, 0.5,  0.5, -0.5, 0.5,  0.5, 0.5, 0.5,  -0.5, 0.5, 0.5,
    // -Z (Front face for astronaut visor)
    0.5, -0.5, -0.5,  -0.5, -0.5, -0.5,  -0.5, 0.5, -0.5,  0.5, 0.5, -0.5,
    // +Y (Top)
    -0.5, 0.5, 0.5,  0.5, 0.5, 0.5,  0.5, 0.5, -0.5,  -0.5, 0.5, -0.5,
    // -Y (Bottom)
    -0.5, -0.5, -0.5,  0.5, -0.5, -0.5,  0.5, -0.5, 0.5,  -0.5, -0.5, 0.5,
    // +X (Right)
    0.5, -0.5, 0.5,  0.5, -0.5, -0.5,  0.5, 0.5, -0.5,  0.5, 0.5, 0.5,
    // -X (Left)
    -0.5, -0.5, -0.5,  -0.5, -0.5, 0.5,  -0.5, 0.5, 0.5,  -0.5, 0.5, -0.5,
  ]);
  const normals = new Float32Array([
    0, 0, 1,  0, 0, 1,  0, 0, 1,  0, 0, 1,
    0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1,
    0, 1, 0,  0, 1, 0,  0, 1, 0,  0, 1, 0,
    0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0,
    1, 0, 0,  1, 0, 0,  1, 0, 0,  1, 0, 0,
    -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0,
  ]);
  const uvs = new Float32Array([
    0, 0, 1, 0, 1, 1, 0, 1,
    0, 0, 1, 0, 1, 1, 0, 1,
    0, 0, 1, 0, 1, 1, 0, 1,
    0, 0, 1, 0, 1, 1, 0, 1,
    0, 0, 1, 0, 1, 1, 0, 1,
    0, 0, 1, 0, 1, 1, 0, 1,
  ]);
  const indices = new Uint16Array([
    0, 1, 2, 0, 2, 3,
    4, 5, 6, 4, 6, 7,
    8, 9, 10, 8, 10, 11,
    12, 13, 14, 12, 14, 15,
    16, 17, 18, 16, 18, 19,
    20, 21, 22, 20, 22, 23,
  ]);

  return uploadMesh(gl, positions, normals, uvs, indices);
}

function createUnitCylinderBuffers(gl, segments = 16) {
  const pos = [];
  const norm = [];
  const uv = [];
  const idx = [];

  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const cx = Math.cos(a) * 0.5;
    const cz = Math.sin(a) * 0.5;
    const nx = Math.cos(a);
    const nz = Math.sin(a);
    pos.push(cx, -0.5, cz, cx, 0.5, cz);
    norm.push(nx, 0, nz, nx, 0, nz);
    uv.push(i / segments, 0, i / segments, 1);
  }
  for (let i = 0; i < segments; i++) {
    const b = i * 2;
    idx.push(b, b + 2, b + 3, b, b + 3, b + 1);
  }

  // Top & Bottom caps
  const topCenter = pos.length / 3;
  pos.push(0, 0.5, 0);
  norm.push(0, 1, 0);
  uv.push(0.5, 0.5);
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pos.push(Math.cos(a) * 0.5, 0.5, Math.sin(a) * 0.5);
    norm.push(0, 1, 0);
    uv.push(0.5, 0.5);
  }
  for (let i = 0; i < segments; i++) {
    idx.push(topCenter, topCenter + 1 + i + 1, topCenter + 1 + i);
  }

  const botCenter = pos.length / 3;
  pos.push(0, -0.5, 0);
  norm.push(0, -1, 0);
  uv.push(0.5, 0.5);
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pos.push(Math.cos(a) * 0.5, -0.5, Math.sin(a) * 0.5);
    norm.push(0, -1, 0);
    uv.push(0.5, 0.5);
  }
  for (let i = 0; i < segments; i++) {
    idx.push(botCenter, botCenter + 1 + i, botCenter + 1 + i + 1);
  }

  return uploadMesh(
    gl,
    new Float32Array(pos),
    new Float32Array(norm),
    new Float32Array(uv),
    new Uint16Array(idx),
  );
}

function uploadMesh(gl, positions, normals, uvs, indices) {
  const posBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

  const normBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
  gl.bufferData(gl.ARRAY_BUFFER, normals, gl.STATIC_DRAW);

  const uvBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
  gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);

  const idxBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

  return { posBuf, normBuf, uvBuf, idxBuf, count: indices.length };
}

function makeTextureFromCanvas(gl, drawFn, size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  return tex;
}

export class StationWebGLRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl', { antialias: true, preserveDrawingBuffer: true });
    this.fallbackCtx = this.gl ? null : canvas.getContext('2d');
    this.ready = Boolean(this.gl);

    if (this.gl) {
      this.initGL();
    }
  }

  initGL() {
    const gl = this.gl;
    const vs = this.compileShader(gl.VERTEX_SHADER, VERT_SRC);
    const fs = this.compileShader(gl.FRAGMENT_SHADER, FRAG_SRC);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);

    this.program = prog;
    this.locs = {
      aPos: gl.getAttribLocation(prog, 'aPos'),
      aNormal: gl.getAttribLocation(prog, 'aNormal'),
      aUv: gl.getAttribLocation(prog, 'aUv'),
      uViewProj: gl.getUniformLocation(prog, 'uViewProj'),
      uModel: gl.getUniformLocation(prog, 'uModel'),
      uColor: gl.getUniformLocation(prog, 'uColor'),
      uEmissive: gl.getUniformLocation(prog, 'uEmissive'),
      uUnlit: gl.getUniformLocation(prog, 'uUnlit'),
      uUseTex: gl.getUniformLocation(prog, 'uUseTex'),
      uTex: gl.getUniformLocation(prog, 'uTex'),
    };

    this.boxMesh = createUnitBoxBuffers(gl);
    this.cylMesh = createUnitCylinderBuffers(gl, 16);

    // Procedural textures: deck tiles, hull wall seam, cute smiling Roblox visor
    this.textures = {
      tile: makeTextureFromCanvas(gl, (ctx, s) => {
        ctx.fillStyle = '#dfe5ec';
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = '#9aa8b8';
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, s - 4, s - 4);
        ctx.strokeStyle = '#c5d0dc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(s / 2, 0);
        ctx.lineTo(s / 2, s);
        ctx.moveTo(0, s / 2);
        ctx.lineTo(s, s / 2);
        ctx.stroke();
      }),
      hull: makeTextureFromCanvas(gl, (ctx, s) => {
        ctx.fillStyle = '#e5ebf2';
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = '#c9d3de';
        ctx.fillRect(0, 0, s, 10);
        ctx.fillRect(0, s - 10, s, 10);
        ctx.strokeStyle = '#b4c0ce';
        ctx.lineWidth = 2;
        ctx.strokeRect(6, 14, s - 12, s - 28);
      }),
      visor: makeTextureFromCanvas(gl, (ctx, s) => {
        ctx.fillStyle = '#102438';
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = '#4ad0e8';
        ctx.lineWidth = 6;
        ctx.strokeRect(4, 4, s - 8, s - 8);
        // Cute glowing eyes + friendly smile!
        ctx.fillStyle = '#6df3ff';
        ctx.beginPath();
        ctx.arc(s * 0.34, s * 0.42, s * 0.08, 0, Math.PI * 2);
        ctx.arc(s * 0.66, s * 0.42, s * 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#6df3ff';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(s * 0.5, s * 0.56, s * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }),
    };

    // Deterministic distant 3D space stars
    this.stars = [];
    for (let i = 0; i < 85; i++) {
      const ang = (i * 137.5 * Math.PI) / 180;
      const rad = 52 + (i % 5) * 6;
      const elev = ((i % 13) - 5) * 3.4;
      this.stars.push([Math.cos(ang) * rad, elev, Math.sin(ang) * rad, i % 3 === 0 ? 0.38 : 0.22]);
    }
  }

  compileShader(type, src) {
    const gl = this.gl;
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return sh;
  }

  resize(width, height) {
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
  }

  bindMesh(mesh) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.posBuf);
    gl.enableVertexAttribArray(this.locs.aPos);
    gl.vertexAttribPointer(this.locs.aPos, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.normBuf);
    gl.enableVertexAttribArray(this.locs.aNormal);
    gl.vertexAttribPointer(this.locs.aNormal, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.uvBuf);
    gl.enableVertexAttribArray(this.locs.aUv);
    gl.vertexAttribPointer(this.locs.aUv, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idxBuf);
  }

  render({ viewProj, stationItems, avatarPartsList, timeSec = 0, playersFallback = [] }) {
    if (!this.gl) {
      this.render2DFallback(playersFallback);
      return;
    }

    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0.025, 0.04, 0.075, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.useProgram(this.program);
    gl.uniformMatrix4fv(this.locs.uViewProj, false, viewProj);

    let boundMesh = null;
    const drawItem = (shape, modelMat, color, emissive = 0, unlit = 0, textureName = null) => {
      const targetMesh = shape === 'cyl' ? this.cylMesh : this.boxMesh;
      if (boundMesh !== targetMesh) {
        this.bindMesh(targetMesh);
        boundMesh = targetMesh;
      }
      gl.uniformMatrix4fv(this.locs.uModel, false, modelMat);
      gl.uniform3fv(this.locs.uColor, color);
      gl.uniform1f(this.locs.uEmissive, emissive);
      gl.uniform1f(this.locs.uUnlit, unlit);
      if (textureName && this.textures[textureName]) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.textures[textureName]);
        gl.uniform1i(this.locs.uTex, 0);
        gl.uniform1f(this.locs.uUseTex, 1.0);
      } else {
        gl.uniform1f(this.locs.uUseTex, 0.0);
      }
      gl.drawElements(gl.TRIANGLES, targetMesh.count, gl.UNSIGNED_SHORT, 0);
    };

    // 1. Space stars + warm ringed planet outside panoramic windows
    for (const [sx, sy, sz, size] of this.stars) {
      drawItem('box', mat4TRS(sx, sy, sz, 0, 0, 0, size, size, size), [0.85, 0.92, 1.0], 0, 1);
    }
    drawItem('cyl', mat4TRS(0, 6.5, 42, 0.25, timeSec * 0.08, 0.12, 11, 11, 11), [0.16, 0.44, 0.68], 0.2);
    drawItem('cyl', mat4TRS(0, 6.5, 42, 0.25, timeSec * 0.08, 0.2, 20, 0.35, 20), [0.92, 0.68, 0.34], 0.25);

    // 2. Space Station rooms, corridors, doors, furniture
    for (const item of stationItems) {
      const mat = mat4TRS(
        item.pos[0],
        item.pos[1],
        item.pos[2],
        item.rotX || 0,
        item.rotY || 0,
        item.rotZ || 0,
        item.scale[0],
        item.scale[1],
        item.scale[2],
      );
      drawItem(item.shape, mat, item.color, item.emissive || 0, item.unlit ? 1 : 0, item.texture || null);
    }

    // 3. Blocky Roblox-style Astronauts
    for (const part of avatarPartsList) {
      drawItem(
        part.shape,
        part.matrix,
        part.color,
        part.emissive || 0,
        part.unlit ? 1 : 0,
        part.texture || null,
      );
    }
  }

  render2DFallback(players) {
    const ctx = this.fallbackCtx;
    if (!ctx) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.fillStyle = '#08101a';
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2 + 40);
    const scale = Math.min(w, h) / 48;
    ctx.scale(scale, scale);

    ctx.fillStyle = '#202c3a';
    ctx.fillRect(-8, -6, 16, 12);
    ctx.fillRect(-20, -5, 10, 10);
    ctx.fillRect(10, -5, 10, 10);
    ctx.fillRect(-14, 8, 12.5, 9);
    ctx.fillRect(1.5, 8, 12.5, 9);
    ctx.fillRect(-7, -17, 14, 9);
    ctx.fillRect(-8, -30, 16, 11);

    for (const p of players) {
      ctx.fillStyle = '#f0b232';
      ctx.beginPath();
      ctx.arc(p.x, p.z, 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
