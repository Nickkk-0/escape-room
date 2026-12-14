# How to Add a New Escape Room

The platform uses a modular plugin architecture. Each room lives inside `src/rooms/<room-id>/` and registers itself with `registerRoom(plugin)` from `src/core/registry.js`.

## 1. Directory Structure

Create a new directory for your room:

```
src/rooms/my-room/
  ├── index.js        # Plugin definition + registerRoom() call
  ├── generator.js    # Seeded procedural puzzle generator
  ├── roles.js        # Crew suits/roles + renderDossier(roleId, mission)
  ├── state.js        # Initial state, reducer, sector unlocks, progressive hints
  └── panels.js       # Interactive console modals + event handlers
```

Then import your `index.js` inside `src/main.js`:

```js
import './rooms/my-room/index.js';
```

And hook your room's walkable layout into `src/engine3d/stationMap.js` (or supply a room-specific map builder for `WorldController` in `src/engine3d/worldController.js`).

## 2. Room Plugin Contract

| Property / Method | Description |
| :--- | :--- |
| `id` | Unique kebab-case room ID (e.g. `'abyssal-trench'`). |
| `metadata` | `{ title, subtitle, playersLabel, durationLabel, difficultyLabel, description, bannerSvg }`. |
| `roles` | Array of crew roles: `{ id, name, code, suitHex, specialty, summary }`. |
| `sectors` | Array of station/room areas: `{ id, code, title, act }`. |
| `generateMission(seed)` | Returns deterministic mission data from `createRng(seed)`. |
| `createInitialState(mission)` | Returns initial room state JSON object. |
| `reduceAction(roomState, action, mission, context)` | Pure reducer returning `{ roomState, logs?, sound?, toast?, wrongAttempt?, solvedSubsystem?, victory? }`. |
| `onTick(roomState, mission, now)` | *(Optional)* Periodic host hook (e.g. synchronized floor pad windows). |
| `canAccessSector(roomState, sectorId, mission)` | Returns `boolean` indicating whether a sector/door is unlocked. |
| `getHints(mission, roomState)` | Returns `[{ id, solved, tiers: [tier1, tier2, tier3] }]`. |
| `renderPanel(hotspotId, roomState, mission)` | Returns `{ title, html }` for the interactive console modal. |
| `bindPanelEvents(root, { dispatchRoomAction, currentSectorId })` | Attaches DOM listeners inside `#panel-modal-body`. |
| `renderDossier(roleId, mission)` | Returns HTML string for that role's Clue Card. |
| `getProgressPips(roomState)` | Returns `[{ code, title, state: 'locked' | 'unlocked' | 'solved' }]` for top HUD. |
| `getSummaryBreakdown(roomState)` | Returns `[{ label, done }]` for the Mission Debrief breakdown table. |

## 3. Guidelines

- **Deterministic Randomness**: Always derive puzzle answers from `createRng(seed)` in `src/core/prng.js` so runs stay replayable and spoiler-resistant even in a public repo.
- **Plain-English Clues**: Keep Clue Cards visual and approachable, and never soft-lock small groups (<6 players) thanks to automatic sharing via `getAccessibleRoleIds`.
- **Escape User Strings**: Always sanitize user-supplied text with `escapeHtml()` from `src/ui/dom.js`.
- **Add Automated Tests**: Add playthrough coverage in `tests/<room-id>.test.js` across 20+ random seeds.
