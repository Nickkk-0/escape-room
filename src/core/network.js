/**
 * Serverless Host-Authoritative Star Topology Transport.
 * Combines:
 *  1. BroadcastChannel for instant local multi-tab sync
 *  2. Public WebSocket MQTT signaling + WebRTC RTCDataChannel (with MQTT JSON relay fallback)
 */

import {
  decodePackets,
  encodeConnect,
  encodeDisconnect,
  encodePingreq,
  encodePublish,
  encodeSubscribe,
} from './mqttCodec.js';
import { randomCode } from './prng.js';

const MQTT_BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
];

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

export function getOrCreateClientId() {
  if (typeof window !== 'undefined' && window.sessionStorage) {
    const existing = window.sessionStorage.getItem('escape_room_client_id');
    if (existing) return existing;
    const next = `crew-${randomCode(8)}`;
    window.sessionStorage.setItem('escape_room_client_id', next);
    return next;
  }
  return `crew-${randomCode(8)}`;
}

export class SessionTransport {
  constructor({ roomCode, clientId, isHost, solo = false, onMessage, onPose, onStatusChange, onPeerDisconnect }) {
    this.roomCode = roomCode;
    this.clientId = clientId;
    this.isHost = Boolean(isHost);
    this.solo = Boolean(solo);
    this.onMessage = onMessage || (() => {});
    this.onPose = onPose || (() => {});
    this.onStatusChange = onStatusChange || (() => {});
    this.onPeerDisconnect = onPeerDisconnect || (() => {});

    this.destroyed = false;
    this.seenIds = new Set();
    this.seenQueue = [];

    this.bc = null;
    this.ws = null;
    this.wsConnected = false;
    this.brokerIndex = 0;
    this.rxBuffer = new Uint8Array(0);
    this.pingTimer = null;
    this.reconnectTimer = null;
    this.packetCounter = 1;

    // WebRTC star links: peerId -> { pc, dc, ready, remoteIceQueue }
    this.peers = new Map();

    this.sigTopic = `escape-room-v1/${this.roomCode}/sig`;
    this.relayTopic = `escape-room-v1/${this.roomCode}/relay`;

    this.status = this.solo ? 'SOLO' : this.isHost ? 'HOST · LOCAL TAB' : 'CONNECTING';
  }

  start() {
    if (this.solo || this.destroyed) {
      this.emitStatus('SOLO');
      return;
    }

    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this.bc = new BroadcastChannel(`escape-room-v1-${this.roomCode}`);
        this.bc.onmessage = (ev) => {
          this.handleWireEnvelope(ev.data, 'bc');
        };
      } catch {
        this.bc = null;
      }
    }

    this.connectMqtt();
    this.updateStatus();
  }

  emitStatus(status) {
    this.status = status;
    this.onStatusChange(status);
  }

  updateStatus() {
    if (this.solo) {
      this.emitStatus('SOLO');
      return;
    }
    const openRtcCount = Array.from(this.peers.values()).filter((p) => p.dc && p.dc.readyState === 'open').length;
    if (this.isHost) {
      if (openRtcCount > 0) {
        this.emitStatus(`HOST · ${openRtcCount} P2P`);
      } else if (this.wsConnected) {
        this.emitStatus('HOST · P2P READY');
      } else {
        this.emitStatus('HOST · LOCAL TAB');
      }
    } else if (openRtcCount > 0) {
      this.emitStatus('GUEST · P2P DIRECT');
    } else if (this.wsConnected) {
      this.emitStatus('GUEST · RELAY');
    } else if (this.bc) {
      this.emitStatus('GUEST · LOCAL TAB');
    } else {
      this.emitStatus('CONNECTING');
    }
  }

  markSeen(msgId) {
    if (!msgId) return false;
    if (this.seenIds.has(msgId)) return true;
    this.seenIds.add(msgId);
    this.seenQueue.push(msgId);
    if (this.seenQueue.length > 500) {
      const oldest = this.seenQueue.shift();
      this.seenIds.delete(oldest);
    }
    return false;
  }

  connectMqtt() {
    if (this.destroyed || typeof WebSocket === 'undefined') return;
    const brokerUrl = MQTT_BROKERS[this.brokerIndex % MQTT_BROKERS.length];

    try {
      const ws = new WebSocket(brokerUrl, 'mqtt');
      ws.binaryType = 'arraybuffer';
      this.ws = ws;
      this.rxBuffer = new Uint8Array(0);

      ws.onopen = () => {
        if (this.destroyed || this.ws !== ws) return;
        const mqttClientId = `er_${this.roomCode}_${this.clientId}_${randomCode(4)}`.slice(0, 23);
        ws.send(encodeConnect({ clientId: mqttClientId, keepAliveSec: 25 }));
      };

      ws.onmessage = (event) => {
        if (this.destroyed || this.ws !== ws) return;
        const chunk = new Uint8Array(event.data);
        const merged = new Uint8Array(this.rxBuffer.length + chunk.length);
        merged.set(this.rxBuffer, 0);
        merged.set(chunk, this.rxBuffer.length);
        const { packets, remainder } = decodePackets(merged);
        this.rxBuffer = remainder;

        for (const pkt of packets) {
          if (pkt.type === 'CONNACK' && pkt.returnCode === 0) {
            this.wsConnected = true;
            ws.send(encodeSubscribe({ packetId: this.packetCounter++, topic: this.sigTopic }));
            ws.send(encodeSubscribe({ packetId: this.packetCounter++, topic: this.relayTopic }));
            this.startMqttKeepalive();
            this.updateStatus();
            if (!this.isHost) {
              this.sendHello();
            }
          } else if (pkt.type === 'PUBLISH') {
            try {
              const parsed = JSON.parse(pkt.payloadText);
              this.handleWireEnvelope(parsed, 'mqtt');
            } catch {
              // Ignore malformed JSON
            }
          }
        }
      };

      ws.onerror = () => {
        // Closed handler triggers fallback
      };

      ws.onclose = () => {
        if (this.ws === ws) {
          this.wsConnected = false;
          this.stopMqttKeepalive();
          this.updateStatus();
          if (!this.destroyed) {
            this.brokerIndex++;
            this.reconnectTimer = window.setTimeout(() => this.connectMqtt(), 3500);
          }
        }
      };
    } catch {
      this.wsConnected = false;
      this.updateStatus();
    }
  }

  startMqttKeepalive() {
    this.stopMqttKeepalive();
    this.pingTimer = window.setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(encodePingreq());
      }
    }, 20000);
  }

  stopMqttKeepalive() {
    if (this.pingTimer) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  sendHello(playerName = 'Crew') {
    const env = this.makeEnvelope({
      kind: 'SIG_HELLO',
      name: playerName,
    });
    this.publishWire(this.sigTopic, env);
  }

  makeEnvelope(payload, targetId = '*') {
    return {
      id: `${this.clientId}-${Date.now()}-${randomCode(4)}`,
      from: this.clientId,
      to: targetId,
      payload,
    };
  }

  publishWire(topic, envelope) {
    if (this.bc) {
      try {
        this.bc.postMessage(envelope);
      } catch {
        // Ignore closed channel
      }
    }
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.wsConnected) {
      try {
        this.ws.send(
          encodePublish({
            topic,
            payload: JSON.stringify(envelope),
          }),
        );
      } catch {
        // Ignore transient write error
      }
    }
  }

  sendToHost(message) {
    if (this.solo) return;
    const env = this.makeEnvelope({ kind: 'APP', data: message }, 'HOST');
    const hostPeer = Array.from(this.peers.values()).find((p) => p.dc && p.dc.readyState === 'open');
    if (hostPeer) {
      try {
        hostPeer.dc.send(JSON.stringify(env));
        return;
      } catch {
        // Fallback to relay
      }
    }
    this.publishWire(this.relayTopic, env);
  }

  broadcastFromHost(message) {
    if (this.solo || !this.isHost) return;
    const env = this.makeEnvelope({ kind: 'APP', data: message }, '*');
    const encoded = JSON.stringify(env);

    let allViaRtc = this.peers.size > 0;
    for (const peer of this.peers.values()) {
      if (peer.dc && peer.dc.readyState === 'open') {
        try {
          peer.dc.send(encoded);
        } catch {
          allViaRtc = false;
        }
      } else {
        allViaRtc = false;
      }
    }

    // Always echo on BroadcastChannel for same-browser tabs; use MQTT relay for any peers without open RTCDataChannel
    if (this.bc) {
      try {
        this.bc.postMessage(env);
      } catch {
        // Ignore
      }
    }
    if (!allViaRtc && this.ws && this.ws.readyState === WebSocket.OPEN && this.wsConnected) {
      try {
        this.ws.send(encodePublish({ topic: this.relayTopic, payload: encoded }));
      } catch {
        // Ignore
      }
    }
  }

  sendPose(pose) {
    if (this.solo || !pose) return;
    const env = this.makeEnvelope({ kind: 'POSE', data: pose }, this.isHost ? '*' : 'HOST');
    if (this.isHost) {
      const encoded = JSON.stringify(env);
      let allViaRtc = this.peers.size > 0;
      for (const peer of this.peers.values()) {
        if (peer.dc && peer.dc.readyState === 'open') {
          try {
            peer.dc.send(encoded);
          } catch {
            allViaRtc = false;
          }
        } else {
          allViaRtc = false;
        }
      }
      if (this.bc) {
        try {
          this.bc.postMessage(env);
        } catch {
          // Ignore
        }
      }
      if (!allViaRtc && this.ws && this.ws.readyState === WebSocket.OPEN && this.wsConnected) {
        try {
          this.ws.send(encodePublish({ topic: this.relayTopic, payload: encoded }));
        } catch {
          // Ignore
        }
      }
      return;
    }

    const hostPeer = Array.from(this.peers.values()).find((p) => p.dc && p.dc.readyState === 'open');
    if (hostPeer) {
      try {
        hostPeer.dc.send(JSON.stringify(env));
        return;
      } catch {
        // Fallback
      }
    }
    this.publishWire(this.relayTopic, env);
  }

  handleWireEnvelope(envelope, source) {
    if (!envelope || !envelope.id) return;
    if (envelope.from === this.clientId) return;
    if (envelope.to && envelope.to !== '*' && envelope.to !== this.clientId && !(this.isHost && envelope.to === 'HOST')) {
      return;
    }
    if (this.markSeen(envelope.id)) return;

    const { payload, from } = envelope;
    if (!payload) return;

    if (payload.kind === 'POSE') {
      const pose = payload.data;
      if (pose) {
        this.onPose(pose, from);
        if (this.isHost) {
          this.sendPose(pose);
        }
      }
      return;
    }

    if (payload.kind === 'SIG_HELLO') {
      if (this.isHost) {
        this.initiateHostPeer(from);
        this.onMessage({ type: 'PEER_HELLO', from, name: payload.name, source });
      }
      return;
    }

    if (payload.kind === 'SIG_OFFER' && !this.isHost) {
      this.handleGuestOffer(from, payload.sdp);
      return;
    }

    if (payload.kind === 'SIG_ANSWER' && this.isHost) {
      this.handleHostAnswer(from, payload.sdp);
      return;
    }

    if (payload.kind === 'SIG_ICE') {
      this.handleRemoteIce(from, payload.candidate);
      return;
    }

    if (payload.kind === 'APP') {
      this.onMessage(payload.data, from);
    }
  }

  createPeerRecord(peerId) {
    if (this.peers.has(peerId)) {
      const old = this.peers.get(peerId);
      try {
        old.pc.close();
      } catch {
        // Ignore
      }
    }
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const record = { pc, dc: null, remoteIceQueue: [] };
    this.peers.set(peerId, record);

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        this.publishWire(
          this.sigTopic,
          this.makeEnvelope({ kind: 'SIG_ICE', candidate: ev.candidate.toJSON() }, peerId),
        );
      }
    };

    pc.onconnectionstatechange = () => {
      const st = pc.connectionState;
      if (st === 'failed' || st === 'closed') {
        this.updateStatus();
      } else if (st === 'disconnected') {
        this.updateStatus();
      }
    };

    return record;
  }

  attachDataChannel(peerId, record, dc) {
    record.dc = dc;
    dc.onopen = () => {
      record.wasOpen = true;
      this.updateStatus();
      if (this.isHost) {
        this.onMessage({ type: 'PEER_RTC_READY', from: peerId });
      }
    };
    dc.onclose = () => {
      this.updateStatus();
      if (this.isHost && record.wasOpen && !this.destroyed) {
        record.wasOpen = false;
        this.onPeerDisconnect(peerId);
      }
    };
    dc.onmessage = (ev) => {
      try {
        const env = JSON.parse(ev.data);
        this.handleWireEnvelope(env, 'rtc');
      } catch {
        // Ignore
      }
    };
  }

  async initiateHostPeer(guestId) {
    if (typeof RTCPeerConnection === 'undefined') return;
    const record = this.createPeerRecord(guestId);
    const dc = record.pc.createDataChannel('game-sync', { ordered: true });
    this.attachDataChannel(guestId, record, dc);

    try {
      const offer = await record.pc.createOffer();
      await record.pc.setLocalDescription(offer);
      this.publishWire(
        this.sigTopic,
        this.makeEnvelope({ kind: 'SIG_OFFER', sdp: record.pc.localDescription }, guestId),
      );
    } catch {
      // Relay remains active
    }
  }

  async handleGuestOffer(hostId, sdp) {
    if (typeof RTCPeerConnection === 'undefined') return;
    const record = this.createPeerRecord(hostId);
    record.pc.ondatachannel = (ev) => {
      this.attachDataChannel(hostId, record, ev.channel);
    };

    try {
      await record.pc.setRemoteDescription(new RTCSessionDescription(sdp));
      for (const cand of record.remoteIceQueue) {
        await record.pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
      }
      record.remoteIceQueue = [];
      const answer = await record.pc.createAnswer();
      await record.pc.setLocalDescription(answer);
      this.publishWire(
        this.sigTopic,
        this.makeEnvelope({ kind: 'SIG_ANSWER', sdp: record.pc.localDescription }, hostId),
      );
    } catch {
      // Relay remains active
    }
  }

  async handleHostAnswer(guestId, sdp) {
    const record = this.peers.get(guestId);
    if (!record) return;
    try {
      await record.pc.setRemoteDescription(new RTCSessionDescription(sdp));
      for (const cand of record.remoteIceQueue) {
        await record.pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
      }
      record.remoteIceQueue = [];
    } catch {
      // Relay remains active
    }
  }

  async handleRemoteIce(peerId, candidate) {
    const record = this.peers.get(peerId);
    if (!record || !candidate) return;
    if (record.pc.remoteDescription) {
      await record.pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
    } else {
      record.remoteIceQueue.push(candidate);
    }
  }

  destroy() {
    this.destroyed = true;
    this.stopMqttKeepalive();
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.bc) {
      try {
        this.bc.close();
      } catch {
        // Ignore
      }
      this.bc = null;
    }
    if (this.ws) {
      try {
        if (this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(encodeDisconnect());
        }
        this.ws.close();
      } catch {
        // Ignore
      }
      this.ws = null;
    }
    for (const peer of this.peers.values()) {
      try {
        peer.pc.close();
      } catch {
        // Ignore
      }
    }
    this.peers.clear();
  }
}
