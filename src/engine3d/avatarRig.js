/**
 * R6 Roblox-style blocky astronaut rig builder.
 * Returns transformed primitive meshes for legs, torso, oxygen backpack, arms, helmet, and visor face.
 */

import { mat4Multiply, mat4RotateX, mat4RotateY, mat4RotateZ, mat4Scale, mat4Translate } from './math3d.js';

export const ROLE_SUIT_COLORS = {
  mechanic: [0.94, 0.70, 0.20],  // Warm Yellow
  radio: [0.23, 0.62, 1.00],     // Sky Blue
  plants: [0.18, 0.77, 0.48],    // Emerald Green
  stars: [0.15, 0.78, 0.85],     // Teal
  keys: [0.94, 0.33, 0.31],      // Coral Red
  tech: [1.00, 0.54, 0.24],      // Bright Orange
};

export function getRoleSuitColor(roleId) {
  return ROLE_SUIT_COLORS[roleId] || [0.85, 0.88, 0.92];
}

export function getRoleSuitHex(roleId) {
  const map = {
    mechanic: '#f0b232',
    radio: '#3b9eff',
    plants: '#2ec47a',
    stars: '#26c6da',
    keys: '#ef5350',
    tech: '#ff8a3d',
  };
  return map[roleId] || '#d8e0e8';
}

/**
 * Generates an array of draw items for one astronaut character:
 * { shape: 'box' | 'cyl', matrix, color, emissive?, texture?: 'visor' }
 */
export function buildAstronautParts(pose, timeSec = 0) {
  const {
    x = 0,
    y = 0,
    z = 0,
    yaw = 0,
    walkCycle = 0,
    speed = 0,
    waving = false,
    roleId = 'mechanic',
  } = pose;

  const suitColor = getRoleSuitColor(roleId);
  const darkPants = [0.22, 0.27, 0.34];
  const whitePack = [0.90, 0.93, 0.96];
  const helmetShell = [0.93, 0.95, 0.98];
  const bootTrim = [0.16, 0.19, 0.24];

  const isMoving = speed > 0.15;
  const stride = isMoving ? Math.sin(walkCycle) * 0.65 : 0;
  const bob = isMoving ? Math.abs(Math.sin(walkCycle)) * 0.06 : Math.sin(timeSec * 2.2) * 0.015;

  const root = mat4Multiply(mat4Translate(x, y + bob, z), mat4RotateY(yaw));
  const parts = [];

  const pushLocalBox = (parentMat, ox, oy, oz, sx, sy, sz, color, extra = {}) => {
    const m = mat4Multiply(parentMat, mat4Multiply(mat4Translate(ox, oy, oz), mat4Scale(sx, sy, sz)));
    parts.push({ shape: 'box', matrix: m, color, ...extra });
  };

  // Ground shadow disc (stays flat at y=0.02 regardless of jump height)
  const shadowMat = mat4Multiply(
    mat4Translate(x, 0.02, z),
    mat4Scale(Math.max(0.55, 0.95 - y * 0.2), 0.02, Math.max(0.55, 0.95 - y * 0.2)),
  );
  parts.push({ shape: 'cyl', matrix: shadowMat, color: [0.02, 0.03, 0.05], unlit: true });

  // Left Leg (pivots around hip y = 0.72)
  const leftHip = mat4Multiply(root, mat4Multiply(mat4Translate(-0.22, 0.72, 0), mat4RotateX(stride)));
  pushLocalBox(leftHip, 0, -0.36, 0, 0.36, 0.72, 0.40, darkPants);
  pushLocalBox(leftHip, 0, -0.66, 0.04, 0.38, 0.14, 0.46, bootTrim);

  // Right Leg
  const rightHip = mat4Multiply(root, mat4Multiply(mat4Translate(0.22, 0.72, 0), mat4RotateX(-stride)));
  pushLocalBox(rightHip, 0, -0.36, 0, 0.36, 0.72, 0.40, darkPants);
  pushLocalBox(rightHip, 0, -0.66, 0.04, 0.38, 0.14, 0.46, bootTrim);

  // Blocky Torso (center y = 1.14)
  pushLocalBox(root, 0, 1.14, 0, 0.84, 0.82, 0.46, suitColor);
  // Chest life-support badge (faces -Z forward)
  pushLocalBox(root, 0, 1.20, -0.24, 0.36, 0.24, 0.04, whitePack);
  pushLocalBox(root, 0.09, 1.21, -0.26, 0.08, 0.08, 0.03, [0.18, 0.90, 0.78], { emissive: 0.7 });

  // White Oxygen Backpack (on +Z back)
  pushLocalBox(root, 0, 1.16, 0.34, 0.62, 0.64, 0.24, whitePack);
  pushLocalBox(root, -0.16, 1.20, 0.47, 0.16, 0.46, 0.08, [0.76, 0.82, 0.88]);
  pushLocalBox(root, 0.16, 1.20, 0.47, 0.16, 0.46, 0.08, [0.76, 0.82, 0.88]);

  // Left Arm (pivots around shoulder y = 1.48)
  const leftShoulder = mat4Multiply(root, mat4Multiply(mat4Translate(-0.62, 1.48, 0), mat4RotateX(-stride * 0.9)));
  pushLocalBox(leftShoulder, 0, -0.34, 0, 0.32, 0.74, 0.36, suitColor);
  pushLocalBox(leftShoulder, 0, -0.68, 0, 0.30, 0.14, 0.34, whitePack);

  // Right Arm (waves overhead if waving === true!)
  let rightArmBase = mat4Multiply(root, mat4Translate(0.62, 1.48, 0));
  if (waving) {
    const waveTilt = -2.45 + Math.sin(timeSec * 12) * 0.38;
    rightArmBase = mat4Multiply(rightArmBase, mat4RotateZ(waveTilt));
  } else {
    rightArmBase = mat4Multiply(rightArmBase, mat4RotateX(stride * 0.9));
  }
  pushLocalBox(rightArmBase, 0, -0.34, 0, 0.32, 0.74, 0.36, suitColor);
  pushLocalBox(rightArmBase, 0, -0.68, 0, 0.30, 0.14, 0.34, whitePack);

  // Blocky Roblox Astronaut Helmet Head (y = 1.94)
  pushLocalBox(root, 0, 1.94, 0, 0.74, 0.72, 0.74, helmetShell);
  // Helmet visor face plate on -Z front
  pushLocalBox(root, 0, 1.94, -0.38, 0.56, 0.44, 0.04, [1, 1, 1], { texture: 'visor', emissive: 0.35 });
  // Colored helmet antenna nub
  pushLocalBox(root, 0.39, 2.02, 0, 0.06, 0.32, 0.06, suitColor, { emissive: 0.35 });

  return parts;
}

export function hexToRgb(hex) {
  const clean = String(hex || '#e8a435').replace('#', '');
  if (clean.length !== 6) return [0.91, 0.64, 0.21];
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  if ([r, g, b].some((n) => Number.isNaN(n))) return [0.91, 0.64, 0.21];
  return [r, g, b];
}

export const PLAYER_COAT_PALETTE = ['#e8a435', '#2ec4b6', '#5d9cec', '#d9534f', '#34b876', '#b37ce6'];

export function getRoleColorHex(roleId, roles = []) {
  if (Array.isArray(roles)) {
    const matched = roles.find((r) => r.id === roleId);
    if (matched?.suitHex) return matched.suitHex;
  }
  return getRoleSuitHex(roleId);
}

export function getAvatarAccentHex(pose, roles = []) {
  if (Array.isArray(roles) && roles.length > 1) {
    return getRoleColorHex(pose?.roleId, roles);
  }
  if (pose?.id) {
    const str = String(pose.id);
    let hash = 2166136261;
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619) >>> 0;
    }
    return PLAYER_COAT_PALETTE[hash % PLAYER_COAT_PALETTE.length];
  }
  return getRoleColorHex(pose?.roleId, roles);
}

export function getAvatarAccentRgb(pose, roles = []) {
  return hexToRgb(getAvatarAccentHex(pose, roles));
}

export function getRoleColorRgb(roleId, roles = []) {
  return hexToRgb(getRoleColorHex(roleId, roles));
}

/**
 * Generates an array of draw items for a blocky Roblox-style Victorian investigator:
 * tailored trench coat, cream cravat, satchel, expressive face, and fedora hat with accent band.
 */
export function buildInvestigatorParts(pose, timeSec = 0, roles = []) {
  const {
    x = 0,
    y = 0,
    z = 0,
    yaw = 0,
    walkCycle = 0,
    speed = 0,
    waving = false,
    roleId = 'player',
    heldItem = null,
    uvOn = false,
  } = pose;

  const coatColor = getAvatarAccentRgb({ ...pose, roleId }, roles);
  const darkTrousers = [0.14, 0.14, 0.17];
  const polishedShoe = [0.09, 0.08, 0.09];
  const creamShirt = [0.94, 0.90, 0.80];
  const brassGold = [0.91, 0.69, 0.28];
  const leatherSatchel = [0.32, 0.19, 0.11];
  const skinTone = [0.93, 0.78, 0.64];
  const hatDark = [0.12, 0.11, 0.13];

  const isMoving = speed > 0.15;
  const stride = isMoving ? Math.sin(walkCycle) * 0.62 : 0;
  const bob = isMoving ? Math.abs(Math.sin(walkCycle)) * 0.055 : Math.sin(timeSec * 2.1) * 0.014;

  const root = mat4Multiply(mat4Translate(x, y + bob, z), mat4RotateY(yaw));
  const parts = [];

  const pushLocalBox = (parentMat, ox, oy, oz, sx, sy, sz, color, extra = {}) => {
    const m = mat4Multiply(parentMat, mat4Multiply(mat4Translate(ox, oy, oz), mat4Scale(sx, sy, sz)));
    parts.push({ shape: 'box', matrix: m, color, ...extra });
  };
  const pushLocalCyl = (parentMat, ox, oy, oz, sx, sy, sz, color, rotX = 0, extra = {}) => {
    let local = mat4Translate(ox, oy, oz);
    if (rotX) local = mat4Multiply(local, mat4RotateX(rotX));
    const m = mat4Multiply(parentMat, mat4Multiply(local, mat4Scale(sx, sy, sz)));
    parts.push({ shape: 'cyl', matrix: m, color, ...extra });
  };

  // Ground shadow disc
  const shadowMat = mat4Multiply(
    mat4Translate(x, 0.02, z),
    mat4Scale(Math.max(0.55, 0.95 - y * 0.2), 0.02, Math.max(0.55, 0.95 - y * 0.2)),
  );
  parts.push({ shape: 'cyl', matrix: shadowMat, color: [0.02, 0.02, 0.03], unlit: true });

  // Left Leg
  const leftHip = mat4Multiply(root, mat4Multiply(mat4Translate(-0.21, 0.72, 0), mat4RotateX(stride)));
  pushLocalBox(leftHip, 0, -0.36, 0, 0.34, 0.72, 0.38, darkTrousers);
  pushLocalBox(leftHip, 0, -0.66, -0.04, 0.36, 0.14, 0.44, polishedShoe);

  // Right Leg
  const rightHip = mat4Multiply(root, mat4Multiply(mat4Translate(0.21, 0.72, 0), mat4RotateX(-stride)));
  pushLocalBox(rightHip, 0, -0.36, 0, 0.34, 0.72, 0.38, darkTrousers);
  pushLocalBox(rightHip, 0, -0.66, -0.04, 0.36, 0.14, 0.44, polishedShoe);

  // Tailored Trench Coat Torso
  pushLocalBox(root, 0, 1.13, 0, 0.84, 0.84, 0.46, coatColor);
  // Lower flared coat skirt
  pushLocalBox(root, 0, 0.78, 0, 0.88, 0.22, 0.50, coatColor);
  // Cream shirt & Victorian cravat on front (-Z)
  pushLocalBox(root, 0, 1.24, -0.24, 0.28, 0.42, 0.04, creamShirt);
  pushLocalBox(root, 0, 1.26, -0.26, 0.12, 0.24, 0.03, hatDark);
  // Brass lapel pin / detective badge
  pushLocalBox(root, -0.22, 1.32, -0.25, 0.09, 0.09, 0.03, brassGold, { emissive: 0.35 });

  // Leather Case Satchel on back (+Z)
  pushLocalBox(root, 0, 1.10, 0.31, 0.56, 0.46, 0.20, leatherSatchel);
  pushLocalBox(root, 0, 1.26, 0.42, 0.14, 0.08, 0.04, brassGold, { emissive: 0.25 });

  // Left Arm
  const leftShoulder = mat4Multiply(root, mat4Multiply(mat4Translate(-0.60, 1.48, 0), mat4RotateX(-stride * 0.85)));
  pushLocalBox(leftShoulder, 0, -0.34, 0, 0.30, 0.74, 0.34, coatColor);
  pushLocalBox(leftShoulder, 0, -0.68, 0, 0.28, 0.14, 0.32, skinTone);

  // Right Arm (waves overhead if waving, or holds item forward if carrying an object)
  let rightArmBase = mat4Multiply(root, mat4Translate(0.60, 1.48, 0));
  if (waving) {
    const waveTilt = -2.45 + Math.sin(timeSec * 12) * 0.38;
    rightArmBase = mat4Multiply(rightArmBase, mat4RotateZ(waveTilt));
  } else if (heldItem) {
    rightArmBase = mat4Multiply(rightArmBase, mat4RotateX(0.68 + stride * 0.15));
  } else {
    rightArmBase = mat4Multiply(rightArmBase, mat4RotateX(stride * 0.85));
  }
  pushLocalBox(rightArmBase, 0, -0.34, 0, 0.30, 0.74, 0.34, coatColor);
  pushLocalBox(rightArmBase, 0, -0.68, 0, 0.28, 0.14, 0.32, skinTone);

  // Held 3D Item in right hand
  if (heldItem && !waving) {
    const handMat = mat4Multiply(rightArmBase, mat4Translate(0, -0.74, -0.18));
    if (heldItem === 'uv-flashlight') {
      pushLocalCyl(handMat, 0, 0, -0.12, 0.14, 0.44, 0.14, [0.16, 0.15, 0.22], Math.PI / 2);
      pushLocalCyl(handMat, 0, 0, -0.34, 0.19, 0.10, 0.19, brassGold, Math.PI / 2, { emissive: 0.25 });
      pushLocalCyl(
        handMat,
        0,
        0,
        -0.40,
        0.16,
        0.04,
        0.16,
        uvOn ? [0.68, 0.32, 1.0] : [0.28, 0.18, 0.42],
        Math.PI / 2,
        { emissive: uvOn ? 0.95 : 0.15 },
      );
      if (uvOn) {
        // Live 3D Violet UV Light Beam Cone extending forward from the investigator
        const beamRoot = mat4Multiply(root, mat4Translate(0.58, 1.18, -0.58));
        const pulse = 0.85 + Math.sin(timeSec * 7.5) * 0.12;
        pushLocalCyl(beamRoot, 0, 0, -0.65, 0.28, 1.15, 0.28, [0.64, 0.28, 1.0], Math.PI / 2, {
          emissive: 0.88 * pulse,
          unlit: true,
        });
        pushLocalCyl(beamRoot, 0, 0, -1.75, 0.56, 1.25, 0.56, [0.52, 0.20, 0.96], Math.PI / 2, {
          emissive: 0.65 * pulse,
          unlit: true,
        });
        pushLocalCyl(beamRoot, 0, 0, -2.85, 0.86, 1.05, 0.86, [0.42, 0.14, 0.88], Math.PI / 2, {
          emissive: 0.42 * pulse,
          unlit: true,
        });
      }
    } else if (heldItem === 'pendulum-key') {
      pushLocalBox(handMat, 0, 0, -0.14, 0.08, 0.08, 0.42, brassGold, { emissive: 0.55 });
      pushLocalCyl(handMat, 0, 0, -0.36, 0.28, 0.09, 0.28, brassGold, Math.PI / 2, { emissive: 0.65 });
    } else if (heldItem.startsWith('jar-')) {
      const jarColors = {
        'jar-foxglove': [0.64, 0.42, 0.96],
        'jar-hemlock': [0.20, 0.76, 0.48],
        'jar-belladonna': [0.90, 0.30, 0.30],
      };
      const col = jarColors[heldItem] || [0.75, 0.82, 0.90];
      pushLocalCyl(handMat, 0, 0.05, -0.12, 0.26, 0.38, 0.26, col, 0, { emissive: 0.52 });
      pushLocalCyl(handMat, 0, 0.26, -0.12, 0.18, 0.09, 0.18, [0.48, 0.32, 0.18], 0);
    } else if (heldItem === 'library-key') {
      pushLocalCyl(handMat, 0, 0, -0.02, 0.20, 0.06, 0.20, brassGold, Math.PI / 2, { emissive: 0.72 });
      pushLocalBox(handMat, 0, 0, -0.24, 0.06, 0.06, 0.34, brassGold, { emissive: 0.72 });
      pushLocalBox(handMat, 0.06, 0, -0.36, 0.12, 0.06, 0.08, brassGold, { emissive: 0.72 });
    } else if (heldItem.startsWith('vial-')) {
      pushLocalCyl(handMat, 0, 0.06, -0.12, 0.14, 0.36, 0.14, [0.80, 0.90, 0.96], 0, { emissive: 0.45 });
      pushLocalCyl(handMat, 0, 0.25, -0.12, 0.10, 0.07, 0.10, [0.55, 0.38, 0.22], 0);
    } else if (heldItem.startsWith('book-')) {
      const bookCols = {
        'book-crimson': [0.78, 0.24, 0.30],
        'book-gold': [0.91, 0.64, 0.21],
        'book-navy': [0.18, 0.35, 0.66],
        'book-emerald': [0.16, 0.62, 0.44],
      };
      const col = bookCols[heldItem] || brassGold;
      pushLocalBox(handMat, 0, 0.02, -0.14, 0.30, 0.42, 0.12, col, { emissive: 0.38 });
      pushLocalBox(handMat, 0, 0.02, -0.14, 0.32, 0.06, 0.13, brassGold, { emissive: 0.35 });
    } else if (heldItem === 'fireplace-tongs') {
      pushLocalBox(handMat, -0.04, 0, -0.26, 0.04, 0.04, 0.64, brassGold, { emissive: 0.42 });
      pushLocalBox(handMat, 0.04, 0, -0.26, 0.04, 0.04, 0.64, brassGold, { emissive: 0.42 });
      pushLocalBox(handMat, 0, 0, 0.04, 0.14, 0.06, 0.08, brassGold, { emissive: 0.42 });
    } else if (heldItem === 'audit-frag-2') {
      pushLocalBox(handMat, 0, 0.02, -0.16, 0.32, 0.04, 0.40, [0.90, 0.84, 0.68], { emissive: 0.32 });
      pushLocalBox(handMat, 0.14, 0.03, -0.16, 0.05, 0.05, 0.38, [0.94, 0.42, 0.14], { emissive: 0.68 });
    } else if (heldItem === 'signed-will') {
      pushLocalCyl(handMat, 0, 0.02, -0.16, 0.14, 0.44, 0.14, [0.96, 0.90, 0.72], 0, { emissive: 0.78 });
      pushLocalCyl(handMat, 0, 0.02, -0.16, 0.16, 0.08, 0.16, [0.82, 0.18, 0.22], 0, { emissive: 0.6 });
    }
  }

  // Head with friendly investigator face on -Z front
  pushLocalBox(root, 0, 1.90, 0, 0.66, 0.64, 0.66, skinTone);
  pushLocalBox(root, 0, 1.90, -0.34, 0.56, 0.52, 0.03, [1, 1, 1], { texture: 'face' });

  // Detective Fedora / Brim Hat accented with role color band
  pushLocalBox(root, 0, 2.24, 0, 1.04, 0.08, 1.04, hatDark);
  pushLocalBox(root, 0, 2.34, 0, 0.68, 0.12, 0.68, coatColor, { emissive: 0.2 });
  pushLocalBox(root, 0, 2.49, 0, 0.64, 0.22, 0.64, hatDark);

  return parts;
}

