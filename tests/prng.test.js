import assert from 'node:assert/strict';
import test from 'node:test';
import { createRng, hashSeed, pick, randInt, randomCode, shuffle } from '../src/core/prng.js';

test('createRng produces identical sequences for identical seeds', () => {
  const r1 = createRng('HELIOS-9');
  const r2 = createRng('HELIOS-9');
  const seq1 = Array.from({ length: 12 }, () => r1());
  const seq2 = Array.from({ length: 12 }, () => r2());
  assert.deepEqual(seq1, seq2);
});

test('createRng produces distinct sequences for different seeds', () => {
  const r1 = createRng('SEED-A');
  const r2 = createRng('SEED-B');
  assert.notEqual(hashSeed('SEED-A'), hashSeed('SEED-B'));
  assert.notEqual(r1(), r2());
});

test('randInt, pick, and shuffle stay within bounds and preserve elements', () => {
  const rng = createRng('BOUNDS');
  for (let i = 0; i < 50; i++) {
    const n = randInt(rng, 3, 9);
    assert.ok(n >= 3 && n <= 9 && Number.isInteger(n));
  }
  const items = ['A', 'B', 'C', 'D', 'E'];
  const picked = pick(rng, items);
  assert.ok(items.includes(picked));

  const mixed = shuffle(rng, items);
  assert.equal(mixed.length, items.length);
  assert.deepEqual([...mixed].sort(), [...items].sort());
});

test('randomCode generates unambiguous alphanumeric codes', () => {
  const code = randomCode(6);
  assert.equal(code.length, 6);
  assert.match(code, /^[A-HJ-NP-Z2-9]{6}$/);
});
