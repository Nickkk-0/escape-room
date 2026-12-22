# Escape Room — 3D Co-op Mysteries

Play real-time 3D multiplayer escape rooms straight in your browser with zero backend servers and zero installation.

**Live Game:** [https://nickkk-0.github.io/escape-room/](https://nickkk-0.github.io/escape-room/)

---

## Featured Playable Room: *The Midnight Will* (Single-Room Detective Case)

At **11:30 PM** on his 70th birthday, billionaire clockmaker **Lord Arthur Vance** is found poisoned in his study. Explore **one unified 36m × 28m Victorian Manor Hall** divided into **4 open detective areas**—all accessible from the start with 5-meter archways and low half-walls for full co-op sightlines:

1. **Area 1 (SW) — Detective Area**: Crime Scene Tea Tray & Coroner's Report, UV Flashlight pickup, Detective Case Board & Suspect Alibis, and the **Final Will Safe**.
2. **Area 2 (NW) — Greenhouse**: Three glowing poison plant jars (Foxglove, Hemlock, Belladonna), Vance's Experiment Clipboard, Brass Balance Scale, and the Experiment Cabinet.
3. **Area 3 (NE) — Kitchen**: Scrubbed Counter & Sink (UV residue trail & medical glove smudges), 4 Unmarked Bottles, Cast-Iron Stove brew test, and the Pantry Lockbox.
4. **Area 4 (SE) — Study & Fireplace**: Brass Fireplace Tongs, Stone Fireplace embers (Charred Letter Half #2), Mahogany Study Desk (UV ink & Strongbox), and the **Fast Mantel Clock** with its hidden compartment.

Work together across all 4 open areas within **20 minutes** to prove **WHO** (Killer), **HOW** (Poison), **WHY** (Motive), and **WHERE** (Hiding Place), then unlock the Final Will Safe!

See [PUZZLE_GUIDE.md](./PUZZLE_GUIDE.md) for the complete walkthrough and solution reference.

### Key Features
- **Unified Single-Room 3D Hall (`36m × 28m`)**: No loading curtains or locked doors between quadrants—split up across all 4 areas immediately, watch your teammates move through the 5m archways, and track live area names (`Vance Manor · Greenhouse`) and teammate locations (`Alex (Kitchen) · Sam (Study & Fireplace)`) in the HUD and 4-quadrant mini-map.
- **3D Walkable Waiting Room Lobby**: Hosting a multiplayer room teleports you straight into Vance Manor's Waiting Room parlor where your 3D character appears with your name above your head. Joining players walk, jump, wave, and chat until the host begins the investigation.
- **Instant Solo Investigation**: Choosing **Play Solo Investigation** skips the waiting room and drops you straight into the Detective Area (SW).
- **Live UV Flashlight & Interactive 3D Props**: Pick up the shared UV Flashlight (`[U]` to toggle beam, `[G]` to drop) to reveal glowing botanical residue on the Kitchen Counter and invisible ink on the Study Desk. Carry plant jars to the Brass Balance Scale, test unmarked bottles over the Kitchen Stove, and rescue burning evidence with Brass Fireplace Tongs.
- **4 Case Pillars & 6 Area-Grouped Hints**: Top HUD pips track `WHO`, `HOW`, `WHY`, and `WHERE` live, and all 6 progressive 3-tier hints are available immediately grouped by area.
- **1 to 12+ Players (Serverless P2P)**: Share a 6-character Room Code, invite URL (`?join=CODE`), or QR code.
- **Desktop & Mobile/iPad Controls**: `WASD`/Arrows to walk, `Space` to jump, drag to look, `Q`/`R` to turn camera, `E` to interact/pick up, `U` to toggle UV beam, `G` to drop item, `F` to wave, `Tab` for Case File, plus an auto-activating virtual touch joystick on phones and tablets.

---

## Unavailable / Archived Rooms
- **Space Station: Helios-9** has been temporarily marked **Unavailable** (`available: false`) in the room registry while development focuses on *The Midnight Will*. Its plugin code and tests remain preserved in `src/rooms/space-station/`.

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