/**
 * Zero-dependency ISO/IEC 18004 QR Code SVG Generator.
 * Supports Byte mode, Error Correction Level M, Versions 1 through 8 (up to 152 UTF-8 bytes).
 */

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(function initGaloisField() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) {
      x ^= 0x11d;
    }
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

export function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

export function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

export function rsComputeRemainder(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(data.length + ecCount);
  res.set(data, 0);
  for (let i = 0; i < data.length; i++) {
    const factor = res[i];
    if (factor !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], factor);
      }
    }
  }
  return Array.from(res.slice(data.length));
}

// EC Level M specifications for Versions 1-8
const VERSION_SPECS = [
  null,
  { version: 1, size: 21, align: [], maxBytes: 14, totalData: 16, blocks: [[1, 16, 10]] },
  { version: 2, size: 25, align: [6, 18], maxBytes: 26, totalData: 28, blocks: [[1, 28, 16]] },
  { version: 3, size: 29, align: [6, 22], maxBytes: 42, totalData: 44, blocks: [[1, 44, 26]] },
  { version: 4, size: 33, align: [6, 26], maxBytes: 62, totalData: 64, blocks: [[2, 32, 18]] },
  { version: 5, size: 37, align: [6, 30], maxBytes: 84, totalData: 86, blocks: [[2, 43, 24]] },
  { version: 6, size: 41, align: [6, 34], maxBytes: 106, totalData: 108, blocks: [[4, 27, 16]] },
  { version: 7, size: 45, align: [6, 22, 38], maxBytes: 122, totalData: 124, blocks: [[4, 31, 18]] },
  {
    version: 8,
    size: 49,
    align: [6, 24, 42],
    maxBytes: 152,
    totalData: 154,
    blocks: [
      [2, 38, 22],
      [2, 39, 22],
    ],
  },
];

function encodeUtf8Bytes(text) {
  if (typeof TextEncoder !== 'undefined') {
    return Array.from(new TextEncoder().encode(text));
  }
  const bytes = [];
  for (let i = 0; i < text.length; i++) {
    bytes.push(text.charCodeAt(i) & 0xff);
  }
  return bytes;
}

function selectVersion(byteLen) {
  for (let v = 1; v < VERSION_SPECS.length; v++) {
    if (byteLen <= VERSION_SPECS[v].maxBytes) {
      return VERSION_SPECS[v];
    }
  }
  throw new Error(`QR payload too long (${byteLen} bytes > 152 max)`);
}

function buildDataCodewords(bytes, spec) {
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  };

  // Mode indicator: Byte = 0100
  pushBits(0b0100, 4);
  // Character count (8 bits for Versions 1..9)
  pushBits(bytes.length, 8);
  // Payload bytes
  for (const b of bytes) {
    pushBits(b, 8);
  }

  const totalBits = spec.totalData * 8;
  const terminatorLen = Math.min(4, totalBits - bits.length);
  pushBits(0, terminatorLen);

  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) {
      byte = (byte << 1) | bits[i + j];
    }
    codewords.push(byte);
  }

  const pads = [0xec, 0x11];
  let padIdx = 0;
  while (codewords.length < spec.totalData) {
    codewords.push(pads[padIdx % 2]);
    padIdx++;
  }
  return codewords;
}

function interleaveBlocks(dataCodewords, spec) {
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;

  for (const [count, dataPerBlock, ecPerBlock] of spec.blocks) {
    for (let i = 0; i < count; i++) {
      const slice = dataCodewords.slice(offset, offset + dataPerBlock);
      offset += dataPerBlock;
      dataBlocks.push(slice);
      ecBlocks.push(rsComputeRemainder(slice, ecPerBlock));
    }
  }

  const interleaved = [];
  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (const block of dataBlocks) {
      if (i < block.length) interleaved.push(block[i]);
    }
  }

  const maxEcLen = Math.max(...ecBlocks.map((b) => b.length));
  for (let i = 0; i < maxEcLen; i++) {
    for (const block of ecBlocks) {
      if (i < block.length) interleaved.push(block[i]);
    }
  }

  return interleaved;
}

function bchEncodeFormat(maskIndex) {
  // EC Level M = 00
  const data = (0b00 << 3) | (maskIndex & 0x7);
  let rem = data << 10;
  for (let i = 14; i >= 10; i--) {
    if ((rem >>> i) & 1) {
      rem ^= 0x537 << (i - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function bchEncodeVersion(version) {
  let rem = version << 12;
  for (let i = 17; i >= 12; i--) {
    if ((rem >>> i) & 1) {
      rem ^= 0x1f25 << (i - 12);
    }
  }
  return (version << 12) | rem;
}

function createEmptyGrid(size) {
  return Array.from({ length: size }, () => new Int8Array(size).fill(-1));
}

function createReservedGrid(size) {
  return Array.from({ length: size }, () => new Uint8Array(size));
}

function placeFinder(grid, reserved, topRow, leftCol) {
  const size = grid.length;
  for (let r = -1; r <= 7; r++) {
    for (let c = -1; c <= 7; c++) {
      const rr = topRow + r;
      const cc = leftCol + c;
      if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
      reserved[rr][cc] = 1;
      if (r === -1 || r === 7 || c === -1 || c === 7) {
        grid[rr][cc] = 0;
      } else if (r === 0 || r === 6 || c === 0 || c === 6) {
        grid[rr][cc] = 1;
      } else if (r >= 2 && r <= 4 && c >= 2 && c <= 4) {
        grid[rr][cc] = 1;
      } else {
        grid[rr][cc] = 0;
      }
    }
  }
}

function placeAlignment(grid, reserved, centerRow, centerCol) {
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const rr = centerRow + r;
      const cc = centerCol + c;
      reserved[rr][cc] = 1;
      const dist = Math.max(Math.abs(r), Math.abs(c));
      grid[rr][cc] = dist === 2 || dist === 0 ? 1 : 0;
    }
  }
}

function setupFunctionPatterns(spec) {
  const size = spec.size;
  const grid = createEmptyGrid(size);
  const reserved = createReservedGrid(size);

  // Three finder patterns + separators
  placeFinder(grid, reserved, 0, 0);
  placeFinder(grid, reserved, 0, size - 7);
  placeFinder(grid, reserved, size - 7, 0);

  // Alignment patterns
  const centers = spec.align;
  for (const r of centers) {
    for (const c of centers) {
      if (reserved[r][c]) continue;
      placeAlignment(grid, reserved, r, c);
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    const val = i % 2 === 0 ? 1 : 0;
    if (!reserved[6][i]) {
      grid[6][i] = val;
      reserved[6][i] = 1;
    }
    if (!reserved[i][6]) {
      grid[i][6] = val;
      reserved[i][6] = 1;
    }
  }

  // Dark module
  grid[size - 8][8] = 1;
  reserved[size - 8][8] = 1;

  // Reserve format info cells
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      reserved[8][i] = 1;
      reserved[i][8] = 1;
    }
  }
  for (let i = size - 8; i < size; i++) {
    reserved[8][i] = 1;
  }
  for (let i = size - 7; i < size; i++) {
    reserved[i][8] = 1;
  }

  // Version info (Versions 7+)
  if (spec.version >= 7) {
    const verBits = bchEncodeVersion(spec.version);
    for (let i = 0; i < 18; i++) {
      const bit = (verBits >>> i) & 1;
      const a = Math.floor(i / 3);
      const b = i % 3;
      grid[a][size - 11 + b] = bit;
      reserved[a][size - 11 + b] = 1;
      grid[size - 11 + b][a] = bit;
      reserved[size - 11 + b][a] = 1;
    }
  }

  return { grid, reserved };
}

function placeDataBits(grid, reserved, codewords) {
  const size = grid.length;
  const bits = [];
  for (const cw of codewords) {
    for (let b = 7; b >= 0; b--) {
      bits.push((cw >>> b) & 1);
    }
  }

  let bitIdx = 0;
  let goingUp = true;
  for (let col = size - 1; col >= 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < size; step++) {
      const r = goingUp ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (c < 0 || reserved[r][c]) continue;
        grid[r][c] = bitIdx < bits.length ? bits[bitIdx++] : 0;
      }
    }
    goingUp = !goingUp;
  }
}

const MASK_FNS = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

function applyFormatBits(grid, maskIndex) {
  const size = grid.length;
  const fmt = bchEncodeFormat(maskIndex);

  const bitAt = (i) => (fmt >>> i) & 1;

  // Copy 1: top-left around finder
  const tlCoords = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  ];
  for (let i = 0; i < 15; i++) {
    const [r, c] = tlCoords[i];
    grid[r][c] = bitAt(14 - i);
  }

  // Copy 2: bottom-left (14..8) and top-right (7..0)
  for (let i = 0; i < 7; i++) {
    grid[size - 1 - i][8] = bitAt(14 - i);
  }
  for (let i = 0; i < 8; i++) {
    grid[8][size - 8 + i] = bitAt(7 - i);
  }
}

function evaluatePenalty(grid) {
  const size = grid.length;
  let penalty = 0;

  // Rule 1: 5+ same-color modules in a row/col
  for (let r = 0; r < size; r++) {
    let runColor = grid[r][0];
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      if (grid[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = grid[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  for (let c = 0; c < size; c++) {
    let runColor = grid[0][c];
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      if (grid[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = grid[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  // Rule 2: 2x2 blocks
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = grid[r][c];
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
        penalty += 3;
      }
    }
  }

  // Rule 3: 1:1:3:1:1 pattern preceded/followed by 4 light modules
  const p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
  const p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c <= size - 11; c++) {
      let m1 = true;
      let m2 = true;
      for (let k = 0; k < 11; k++) {
        if (grid[r][c + k] !== p1[k]) m1 = false;
        if (grid[r][c + k] !== p2[k]) m2 = false;
      }
      if (m1 || m2) penalty += 40;
    }
  }
  for (let c = 0; c < size; c++) {
    for (let r = 0; r <= size - 11; r++) {
      let m1 = true;
      let m2 = true;
      for (let k = 0; k < 11; k++) {
        if (grid[r + k][c] !== p1[k]) m1 = false;
        if (grid[r + k][c] !== p2[k]) m2 = false;
      }
      if (m1 || m2) penalty += 40;
    }
  }

  // Rule 4: Dark balance
  let darkCount = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] === 1) darkCount++;
    }
  }
  const pct = (darkCount * 100) / (size * size);
  const prev5 = Math.floor(pct / 5) * 5;
  const next5 = prev5 + 5;
  penalty += Math.min(Math.abs(prev5 - 50) / 5, Math.abs(next5 - 50) / 5) * 10;

  return penalty;
}

export function generateQrMatrix(text) {
  const bytes = encodeUtf8Bytes(String(text));
  const spec = selectVersion(bytes.length);
  const dataCodewords = buildDataCodewords(bytes, spec);
  const finalStream = interleaveBlocks(dataCodewords, spec);

  const { grid: baseGrid, reserved } = setupFunctionPatterns(spec);
  placeDataBits(baseGrid, reserved, finalStream);

  let bestMask = 0;
  let bestPenalty = Infinity;
  let bestGrid = null;

  for (let mask = 0; mask < 8; mask++) {
    const candidate = baseGrid.map((row) => Int8Array.from(row));
    const maskFn = MASK_FNS[mask];
    for (let r = 0; r < spec.size; r++) {
      for (let c = 0; c < spec.size; c++) {
        if (!reserved[r][c] && maskFn(r, c)) {
          candidate[r][c] ^= 1;
        }
      }
    }
    applyFormatBits(candidate, mask);
    const penalty = evaluatePenalty(candidate);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMask = mask;
      bestGrid = candidate;
    }
  }

  return {
    version: spec.version,
    size: spec.size,
    mask: bestMask,
    matrix: bestGrid.map((row) => Array.from(row)),
  };
}

export function renderQrSvg(text, options = {}) {
  const { size = 160, quiet = 4, darkColor = '#0b0f14', lightColor = '#ffffff', label = 'Join Room QR Code' } = options;
  const qr = generateQrMatrix(text);
  const dim = qr.size + quiet * 2;
  let path = '';
  for (let r = 0; r < qr.size; r++) {
    for (let c = 0; c < qr.size; c++) {
      if (qr.matrix[r][c] === 1) {
        path += `M${c + quiet},${r + quiet}h1v1h-1z`;
      }
    }
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" width="${size}" height="${size}" role="img" aria-label="${label}" shape-rendering="crispEdges">` +
    `<rect width="${dim}" height="${dim}" fill="${lightColor}" />` +
    `<path d="${path}" fill="${darkColor}" />` +
    `</svg>`
  );
}
