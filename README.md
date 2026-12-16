# Escape Room — 3D Multi-Room Co-op Missions

Play real-time 3D multiplayer escape rooms straight in your browser with zero backend servers and zero installation.

**Live Game:** [https://nickkk-0.github.io/escape-room/](https://nickkk-0.github.io/escape-room/)

---

## Featured Playable Room: Space Station *Helios-9*

Walk and jump through **6 isolated 3D Space Station rooms** (`Power Room → Radio Room → Air & Garden → Star Room → Main Computer → Escape Pod Bay`) as blocky Roblox-style astronauts! Team up across 6 colorful crew suits with **100% true cooperative clues** (no traitors or lies), chain puzzles together to unlock each airlock, record key discoveries in your **Mission Notebook**, and launch the Escape Pod together.

### Key Features
- **6 Isolated 3D Rooms & Entry Banners (`src/engine3d/`)**: Each room renders as a self-contained single space so upcoming rooms stay hidden until unlocked. Solving a room opens its North Exit Airlock (with a South Return Airlock to revisit earlier rooms) and shows an animated Room Entry Banner with SOL's mission cue.
- **Immediate Multi-Player Spawn Visibility**: Connected teammates spawn side-by-side in a deterministic non-overlapping formation and broadcast initial + periodic heartbeat poses so everyone sees each other immediately from frame 1.
- **Mobile & iPad Virtual Joystick**: Automatically activates on touch phones and tablets (with a top-HUD `Joystick` toggle and multi-touch safe orbit camera) alongside `Wave`, `Jump`, and `Use` action buttons. Desktop controls: `WASD`/Arrows to walk, `Space` to jump, drag to look, `Q`/`R` to turn camera, `E` to interact, `F` to wave, `Tab` for Clues & Notebook.
- **Chained Cooperative Puzzles (`src/rooms/space-station/`)**: Hybrid parallel tracks inside each room (`A` & `B` → `Finale C` → Key) — Torn Maintenance Log, 4×4 diagonal Fuse Grid, Breaker Sequence, Static Hunt & Scramble Decoder, Signal Triangulation, Plant Journal & Blooming Habitat Controls, Constellation Myth & Mirror Sky, Crew Logs & Storm Incident Timeline, Pre-Flight Checklist, and a 20-second ordered 4-pad Escape Pod launch.
- **Auto-Updating Mission Notebook & Per-Puzzle Hints**: Key timestamps and facts from Rooms 1–5 log automatically into the Drawer's `Notebook` tab for later puzzles, and every puzzle console includes an optional 3-tier `Hint` section.
- **1 to 12+ Players (Serverless P2P)**: Share a 6-character Room Code, invite URL (`?join=CODE`), or QR code. Unassigned crew cards unlock automatically when playing with fewer than 6 players.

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