import assert from 'node:assert/strict';
import test from 'node:test';
import {
  decodePackets,
  encodeConnect,
  encodeDisconnect,
  encodePingreq,
  encodePublish,
  encodeRemainingLength,
  encodeSubscribe,
} from '../src/core/mqttCodec.js';

test('encodeRemainingLength handles 1, 2, and 3 byte MQTT lengths', () => {
  assert.deepEqual(encodeRemainingLength(64), [64]);
  assert.deepEqual(encodeRemainingLength(128), [0x80, 0x01]);
  assert.deepEqual(encodeRemainingLength(16383), [0xff, 0x7f]);
  assert.deepEqual(encodeRemainingLength(16384), [0x80, 0x80, 0x01]);
});

test('encodePublish and decodePackets round-trip large SDP-sized JSON payloads', () => {
  const bigSdp = JSON.stringify({
    kind: 'SIG_OFFER',
    sdp: { type: 'offer', sdp: 'v=0\r\n' + 'a=candidate:'.repeat(240) },
  });
  const topic = 'escape-room-v1/HELIOS/sig';
  const packet = encodePublish({ topic, payload: bigSdp });

  // Simulate fragmented TCP/WebSocket arrival in 3 chunks
  const c1 = packet.slice(0, 41);
  const c2 = packet.slice(41, 1500);
  const c3 = packet.slice(1500);

  let buf = c1;
  let res = decodePackets(buf);
  assert.equal(res.packets.length, 0);

  const merged2 = new Uint8Array(res.remainder.length + c2.length);
  merged2.set(res.remainder, 0);
  merged2.set(c2, res.remainder.length);
  res = decodePackets(merged2);
  assert.equal(res.packets.length, 0);

  const merged3 = new Uint8Array(res.remainder.length + c3.length);
  merged3.set(res.remainder, 0);
  merged3.set(c3, res.remainder.length);
  res = decodePackets(merged3);

  assert.equal(res.packets.length, 1);
  assert.equal(res.remainder.length, 0);
  assert.equal(res.packets[0].type, 'PUBLISH');
  assert.equal(res.packets[0].topic, topic);
  assert.equal(res.packets[0].payloadText, bigSdp);
});

test('connect, subscribe, pingreq, disconnect encode valid packet headers', () => {
  const conn = encodeConnect({ clientId: 'crew_1234', keepAliveSec: 30 });
  assert.equal(conn[0], 0x10);
  const sub = encodeSubscribe({ packetId: 42, topic: 'test/topic' });
  assert.equal(sub[0], 0x82);
  assert.deepEqual(Array.from(encodePingreq()), [0xc0, 0x00]);
  assert.deepEqual(Array.from(encodeDisconnect()), [0xe0, 0x00]);
});
