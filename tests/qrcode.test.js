import assert from 'node:assert/strict';
import test from 'node:test';
import { generateQrMatrix, gfMul, renderQrSvg, rsComputeRemainder } from '../src/core/qrcode.js';

function verifyFinderPattern(matrix, topRow, leftCol) {
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const expected =
        r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4) ? 1 : 0;
      assert.equal(
        matrix[topRow + r][leftCol + c],
        expected,
        `Finder mismatch at (${topRow + r}, ${leftCol + c})`,
      );
    }
  }
}

test('QR Reed-Solomon remainder satisfies syndrome zero over GF(256)', () => {
  const data = [0x40, 0xd2, 0x75, 0x47, 0x76, 0x17, 0x32, 0x06, 0x27, 0x26, 0x96, 0xc6, 0xc6, 0x96, 0x70, 0xec];
  const ec = rsComputeRemainder(data, 10);
  assert.equal(ec.length, 10);
  const full = [...data, ...ec];
  // Evaluate codeword polynomial at alpha^0 .. alpha^9
  const GF_EXP = [1];
  for (let i = 1; i < 255; i++) {
    let v = GF_EXP[i - 1] << 1;
    if (v & 0x100) v ^= 0x11d;
    GF_EXP.push(v);
  }
  for (let rootIdx = 0; rootIdx < 10; rootIdx++) {
    const x = GF_EXP[rootIdx];
    let acc = 0;
    for (const coef of full) {
      acc = gfMul(acc, x) ^ coef;
    }
    assert.equal(acc, 0, `Non-zero syndrome for root alpha^${rootIdx}`);
  }
});

test('generateQrMatrix places finder patterns, timing patterns, and dark module across Versions 1-8', () => {
  const payloads = [
    'JOIN:AB23', // V1
    'https://nickkk-0.github.io/escape-room/?join=AB23CD', // V3/V4
    'https://nickkk-0.github.io/escape-room/?join=HELIOS99&crew=FlightEngineerTest01&mode=coop&seed=998877', // V6+
  ];

  for (const text of payloads) {
    const qr = generateQrMatrix(text);
    const { size, matrix } = qr;
    assert.equal(matrix.length, size);
    verifyFinderPattern(matrix, 0, 0);
    verifyFinderPattern(matrix, 0, size - 7);
    verifyFinderPattern(matrix, size - 7, 0);
    // Dark module at (4*version + 9, 8) === (size - 8, 8)
    assert.equal(matrix[size - 8][8], 1);
    // Timing lines
    for (let i = 8; i < size - 8; i++) {
      const expected = i % 2 === 0 ? 1 : 0;
      assert.equal(matrix[6][i], expected);
      assert.equal(matrix[i][6], expected);
    }
  }
});

test('renderQrSvg returns valid SVG markup with crisp modules', () => {
  const url = 'https://nickkk-0.github.io/escape-room/?join=XYZ789';
  const svg = renderQrSvg(url, { size: 120 });
  assert.ok(svg.startsWith('<svg '));
  assert.ok(svg.includes('viewBox="'));
  assert.ok(svg.includes('<path d="M'));
  assert.ok(svg.endsWith('</svg>'));
});
