/**
 * Pure-JS MQTT 3.1.1 binary packet encoder and stream decoder.
 * Handles variable-length Remaining Length (1-4 bytes) for multi-kilobyte SDP payloads.
 */

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export function encodeRemainingLength(length) {
  const bytes = [];
  let len = length;
  do {
    let encodedByte = len % 128;
    len = Math.floor(len / 128);
    if (len > 0) {
      encodedByte |= 0x80;
    }
    bytes.push(encodedByte);
  } while (len > 0);
  return bytes;
}

function encodeUtf8String(str) {
  const utf8 = textEncoder.encode(String(str ?? ''));
  const out = new Uint8Array(2 + utf8.length);
  out[0] = (utf8.length >>> 8) & 0xff;
  out[1] = utf8.length & 0xff;
  out.set(utf8, 2);
  return out;
}

function concatBytes(parts) {
  const total = parts.reduce((acc, p) => acc + p.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

export function encodeConnect({ clientId, keepAliveSec = 30 }) {
  const protocolName = encodeUtf8String('MQTT');
  const protocolLevel = new Uint8Array([0x04]); // 3.1.1
  const connectFlags = new Uint8Array([0x02]); // Clean session
  const keepAlive = new Uint8Array([(keepAliveSec >>> 8) & 0xff, keepAliveSec & 0xff]);
  const clientBytes = encodeUtf8String(clientId);

  const body = concatBytes([protocolName, protocolLevel, connectFlags, keepAlive, clientBytes]);
  const remLen = new Uint8Array(encodeRemainingLength(body.length));
  return concatBytes([new Uint8Array([0x10]), remLen, body]);
}

export function encodeSubscribe({ packetId = 1, topic, qos = 0 }) {
  const pid = new Uint8Array([(packetId >>> 8) & 0xff, packetId & 0xff]);
  const topicBytes = encodeUtf8String(topic);
  const qosByte = new Uint8Array([qos & 0x03]);
  const body = concatBytes([pid, topicBytes, qosByte]);
  const remLen = new Uint8Array(encodeRemainingLength(body.length));
  return concatBytes([new Uint8Array([0x82]), remLen, body]);
}

export function encodePublish({ topic, payload }) {
  const topicBytes = encodeUtf8String(topic);
  const payloadBytes = payload instanceof Uint8Array ? payload : textEncoder.encode(String(payload ?? ''));
  const body = concatBytes([topicBytes, payloadBytes]);
  const remLen = new Uint8Array(encodeRemainingLength(body.length));
  return concatBytes([new Uint8Array([0x30]), remLen, body]);
}

export function encodePingreq() {
  return new Uint8Array([0xc0, 0x00]);
}

export function encodeDisconnect() {
  return new Uint8Array([0xe0, 0x00]);
}

export function decodePackets(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const packets = [];
  let offset = 0;

  while (offset < bytes.length) {
    if (offset + 2 > bytes.length) break;

    const firstByte = bytes[offset];
    const packetType = (firstByte >>> 4) & 0x0f;
    const flags = firstByte & 0x0f;

    let multiplier = 1;
    let remainingLength = 0;
    let lenBytes = 0;
    let completeHeader = false;

    for (let i = 1; i <= 4; i++) {
      if (offset + i >= bytes.length) {
        completeHeader = false;
        break;
      }
      const digit = bytes[offset + i];
      remainingLength += (digit & 0x7f) * multiplier;
      lenBytes++;
      if ((digit & 0x80) === 0) {
        completeHeader = true;
        break;
      }
      multiplier *= 128;
    }

    if (!completeHeader) break;

    const totalLen = 1 + lenBytes + remainingLength;
    if (offset + totalLen > bytes.length) break;

    const bodyStart = offset + 1 + lenBytes;
    const body = bytes.slice(bodyStart, bodyStart + remainingLength);

    if (packetType === 2) {
      // CONNACK
      packets.push({
        type: 'CONNACK',
        sessionPresent: Boolean(body[0] & 0x01),
        returnCode: body[1] ?? 0,
      });
    } else if (packetType === 3) {
      // PUBLISH
      const qos = (flags >>> 1) & 0x03;
      const topicLen = (body[0] << 8) | body[1];
      const topic = textDecoder.decode(body.slice(2, 2 + topicLen));
      let payloadOffset = 2 + topicLen;
      let packetId = null;
      if (qos > 0) {
        packetId = (body[payloadOffset] << 8) | body[payloadOffset + 1];
        payloadOffset += 2;
      }
      const payloadBytes = body.slice(payloadOffset);
      const payloadText = textDecoder.decode(payloadBytes);
      packets.push({
        type: 'PUBLISH',
        qos,
        packetId,
        topic,
        payloadBytes,
        payloadText,
      });
    } else if (packetType === 9) {
      // SUBACK
      const packetId = (body[0] << 8) | body[1];
      packets.push({
        type: 'SUBACK',
        packetId,
        returnCodes: Array.from(body.slice(2)),
      });
    } else if (packetType === 13) {
      packets.push({ type: 'PINGRESP' });
    } else {
      packets.push({ type: `TYPE_${packetType}`, body });
    }

    offset += totalLen;
  }

  return {
    packets,
    remainder: bytes.slice(offset),
  };
}
