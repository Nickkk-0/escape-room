# Escape Room — 3D Multi-Room Co-op Missions

Play real-time 3D multiplayer escape rooms straight in your browser with zero backend servers and zero installation.

**Live Game:** [https://nickkk-0.github.io/escape-room/](https://nickkk-0.github.io/escape-room/)

---

## Featured Playable Room: Space Station *Helios-9*

Walk and jump around a connected 7-room 3D Space Station as blocky Roblox-style astronauts! Team up across 6 colorful crew suits, read clues painted on room walls and Clue Cards, fix 4 station wings, unlock the Main Computer, and blast off together in the Escape Pod.

### Key Features
- **Walkable 3D Station & Blocky Astronauts (`src/engine3d/`)**: Custom WebGL 1.0 3D renderer with third-person orbit camera (`WASD`/Arrows to walk, `Space` to jump, mouse drag to look, `E` to interact, `F` to wave), mobile touch joystick, floating nametags, white speech bubbles, wall signs, and a live mini-map.
- **1 to 12+ Players (Serverless P2P)**: Host shares a 6-character Room Code, invite URL (`?join=CODE`), or scannable QR code. Syncs state and live astronaut movement using WebRTC `RTCDataChannel`, MQTT-over-WebSocket signaling/relay, and `BroadcastChannel`.
- **Flexible 6-Suit Crew Scaling**:
  - **6 Crew Suits & Clue Cards**: *Mechanic* (Yellow), *Radio Helper* (Blue), *Plant Keeper* (Green), *Star Watcher* (Teal), *Key Master* (Red), and *Tech Helper* (Orange).
  - **>6 Players**: Extra teammates can pick any suit and share Clue Cards.
  - **<6 Players (or Solo Testing)**: Unassigned Clue Cards unlock automatically in the in-game Clue Drawer so small groups or solo players can complete the entire station.
- **Plain-English Visual Puzzles**: Colored wires, big breaker switches, matching wave curves, tank level bars, clickable star maps, green/red switch lights, and 4 glowing Escape Pod floor launch pads — all regenerated from the session seed.
- **Modular Multi-Room Architecture**: Includes upcoming room previews (*Abyssal Trench*, *Clockwork Vault*, *Redwood Manor*) and a guide for adding new rooms.

---

## Local Development & Testing

No build step or `npm install` is needed—the app uses standard ES Modules and Vanilla CSS.

```bash
# Serve locally from repository root
python3 -m http.server 4173
# Open http://localhost:4173/
```

Run the automated test suite with Node.js (v20+ / v22+):

```bash
node --test tests/*.test.js
```

---

## Adding New Escape Rooms

See [CONTRIBUTING_ROOMS.md](./CONTRIBUTING_ROOMS.md) for the room plugin contract and instructions on adding new rooms.