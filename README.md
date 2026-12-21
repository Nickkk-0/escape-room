# Escape Room — 3D Multi-Room Co-op Mysteries

Play real-time 3D multiplayer escape rooms straight in your browser with zero backend servers and zero installation.

**Live Game:** [https://nickkk-0.github.io/escape-room/](https://nickkk-0.github.io/escape-room/)

---

## Featured Playable Room: *The Midnight Will* (20-Minute Express Edition)

At **11:30 PM** on his 70th birthday, billionaire clockmaker **Lord Arthur Vance** is found poisoned inside his locked study. Anticipating murder, Vance rigged Vance Manor's 4 central rooms with a **20-minute security lockdown**.

Everyone plays equally with just their player name—no roles and no separate teams—and full shared access to the **Case Brief** and **Case File**. Work together across **Puzzle A** and **Puzzle B**, then unlock **Puzzle C** in each of the 4 isolated 3D manor rooms:

1. **Room 1 — The Grand Foyer**: Coat-Check Box & Guestbook, Suspect Portraits & Parlor Cryptex, and the Grandfather Clock.
2. **Room 2 — The Glass Conservatory**: Missing Grams Scale, Red-Filter Blueprint (draggable ruby lens), and the 4-Valve Terrarium.
3. **Room 3 — The Library & Apothecary**: Quick Alibi Board & Manor Floor Plan, 4-Vial Toxicology Check, and the Secret Revolving Bookcase.
4. **Room 4 — Lord Vance's Study**: Two-Piece Embezzlement Ledger with UV Flashlight reveal, Fast Mantel Clock, and the **Final Testament Safe**.

Prove **The Killer**, **The Poison**, **The Motive**, and **The Hiding Place** before the 20-minute lockdown expires!

### Key Features
- **3D Walkable Waiting Room Lobby**: Hosting a multiplayer room teleports you straight into Vance Manor's Waiting Room parlor where your 3D character appears with just your name above your head. Joining players appear right beside you to walk, jump, wave, and chat until the host starts the investigation (via the button or `[E]` at the Manor Entrance doors).
- **Instant Solo Investigation**: Choosing **Play Solo Investigation** skips the waiting room and drops you straight into Room 1 (*The Grand Foyer*).
- **Themeable 3D Engine (`src/engine3d/`)**: Isolated Victorian manor rooms with procedural marble, parquet, wainscoting, glass mullion, and bookshelf textures, a moonlit sky, animated Grandfather Clock pendulum, flickering fireplace embers, sliding wall panels, and blocky Roblox-style avatars.
- **Evidence Chain & Auto-Updating Case File**: Items recovered in earlier rooms (such as the **UV Flashlight** from Room 1 and **Torn Audit Fragment #1** from Room 2) persist inside your **Case File** drawer for Room 4, alongside auto-logged deductions and 3-tier per-puzzle hints.
- **1 to 12+ Players (Serverless P2P)**: Share a 6-character Room Code, invite URL (`?join=CODE`), or QR code. Every player is equal with just their name and distinct coat color accent.
- **Desktop & Mobile/iPad Controls**: `WASD`/Arrows to walk, `Space` to jump, drag to look, `Q`/`R` to turn camera, `E` to inspect, `F` to wave, `Tab` for Case File, plus an auto-activating virtual touch joystick on phones and tablets.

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