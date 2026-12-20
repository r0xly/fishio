# Technical Documentation

A technical walkthrough of the Fishio multiplayer game: how the pieces fit together, how data flows, and the design decisions behind the code.

## Table of Contents

1. [Overview](#overview)
2. [Repository layout](#repository-layout)
3. [The network protocol](#the-network-protocol)
4. [Server architecture](#server-architecture)
5. [Client architecture](#client-architecture)
6. [End-to-end data flow](#end-to-end-data-flow)
7. [Design decisions](#design-decisions)
8. [Known limitations](#known-limitations)

## Overview

The game is split into three TypeScript packages compiled independently:

- **`common/`** — the shared network protocol. Both client and server `tsconfig.json` files include `../common/src`, so messages, types, and utilities are compiled into each side. There is no build step or runtime dependency on a shared module — each package embeds the common code.
- **`server/`** — the authoritative game server. It runs on `uWebSockets.js`, owns all game state, ticks loops for humanoid sync and collectable respawning, and broadcasts state to every connected client.
- **`client/`** — the PixiJS browser client. It renders sprites, interpolates the local player's movement, and mirrors the server's authoritative state for remote players and collectables.

The two sides communicate exclusively through a **binary WebSocket protocol**. There is no REST API — the "endpoints" are binary message types, listed below.

## Repository layout

```
game/
├── client/                                # Browser frontend (Webpack + PixiJS)
│   ├── webpack.config.js
│   ├── static/                            # Copied verbatim to the build (textures, styles)
│   └── src/
│       ├── index.ts                       # Bootstraps PixiJS, preloads assets, starts the Game
│       ├── index.ejs                      # HTML template (Webpack HtmlWebpackPlugin)
│       ├── game.ts                        # Composition root: builds all controllers
│       ├── controllers/
│       │   ├── input-controller.ts        # Keyboard input (WASD/arrows + spacebar)
│       │   ├── player-controller.ts       # Local player movement, rotation, collecting, eating
│       │   ├── camera-controller.ts       # Follow-camera via pixi-game-camera
│       │   ├── collision-controller.ts    # QuadTree-backed collision queries
│       │   ├── collectable/               # Orb + shrimp display, spawn/despawn, animation
│       │   ├── network/                   # WebSocket client, message dispatch, player mirrors
│       │   └── ui/                        # Popup windows (connecting, connection lost, respawn)
│       ├── objects/humanoid.ts            # Player avatar display object (fish sprite + name/score)
│       ├── data/assets.ts                 # Texture manifest loaded on boot
│       └── util/                          # point math, collision helpers, QuadTree, tweens
│
├── server/                                # Game server (uWebSockets.js)
│   └── src/
│       ├── index.ts                       # Entry point; reads SERVER_PORT, boots Server
│       ├── server.ts                      # Wraps App, registers the WebSocket handler
│       ├── controllers/
│       │   ├── message-controller.ts      # Parses incoming frames, routes to handlers, broadcasts
│       │   ├── player-controller.ts       # Join/leave lifecycle, player registry
│       │   ├── humanoid/                  # Humanoid (avatar) lifecycle synced at 10ms
│       │   └── collectable/               # Authoritative collectables (700 orbs, shrimp)
│       ├── user/                          # Guest user/session identity generation
│       └── util/
│
└── common/                                # Shared protocol + utilities (compiled into both)
    └── src/
        ├── const.ts                       # Map bounds, id/name lengths, default points
        ├── types/                         # CollectableType, FilterType enums
        ├── util/                          # Position (vector math), random numbers
        └── network/
            ├── messages/base-message.ts   # Message base class + serialize contract
            ├── messages/message-decorator.ts # @Message() decorator + global registry
            ├── messages/message-id.ts     # MessageId enum
            ├── messages/parse-message.ts  # First-byte dispatch to a registered message class
            ├── messages/client-to-server/ # 5 message types (client → server)
            ├── messages/server-to-client/ # 9 message types (server → client)
            └── network-errors/            # Exception types for message parsing/serialization
```

## The network protocol

### How a message is defined

Every message is a class extending `BaseMessage` (`common/src/network/messages/base-message.ts`), annotated with the `@Message(MessageId.x)` decorator:

```typescript
@Message(MessageId.claimCollectable)
export class ClaimCollectable extends BaseMessage
{
    serialize(): ArrayBuffer { /* writes fields with bit-buffer */ }
    static deserialize(buffer: ArrayBuffer): ClaimCollectable { /* reads fields back */ }
}
```

The decorator (`common/src/network/messages/message-decorator.ts`) does two things:

1. Registers the class in a module-level `messageRegistry` keyed by `MessageId`.
2. Wraps the constructor so every instance gets its `messageId` set automatically.

This means **adding a new message is a one-file change**: create the class, decorate it, and both `parseMessage` sides can already route it.

### Parsing

`parseMessage(messageBuffer)` (`common/src/network/messages/parse-message.ts`) reads the first byte as the `messageId`, looks up the class in the registry, and delegates to that class's static `deserialize`. An unknown id throws `MessageParseException`.

Messages are serialized with `bit-buffer`'s `BitStream`, so fields can be tightly packed. Message payload documentation, including byte layout, lives in the JSDoc header of each message class (e.g. `claim-collectable.ts`).

### Message catalog

All message ids are listed in `common/src/network/messages/message-id.ts`. `undefined` is a reserved "unset" id.

**Client → Server**

| Id                 | Class                                            | Purpose                                                                 |
|--------------------|--------------------------------------------------|-------------------------------------------------------------------------|
| `setPlayerLocation`| `set-player-location.ts`                         | Streams the local player's `(x, y, rotation)` to the server.             |
| `claimCollectable` | `claim-collectable.ts`                           | Requests to claim an orb/shrimp by type + id.                            |
| `eatPlayer`        | `eat-player.ts`                                  | Requests to eat another player by their user id.                         |
| `respawn`          | `respawn.ts`                                     | Requests a new humanoid after death.                                     |
| `sprintTick`       | `sprint-tick.ts`                                 | Defined but **not yet handled** by the server or sent by the client.     |

**Server → Client**

| Id                   | Class                                                     | Purpose                                                            |
|----------------------|-----------------------------------------------------------|---------------------------------------------------------------------|
| `playersData`        | `players-data.ts`                                         | Full roster snapshot for a newly joined player (name, id, flags).  |
| `playerJoined`       | `player-joined.ts`                                        | Notifies everyone that a player connected.                          |
| `playerLeft`         | `player-left.ts`                                          | Notifies everyone that a player disconnected.                       |
| `syncHumanoids`      | `players-location.ts`                                     | Broadcasts all players' `(position, rotation, points)` every 10 ms. |
| `humanoidAdded`      | `humanoid-added.ts`                                       | A player's avatar spawned.                                          |
| `humanoidRemoved`    | `humanoid-removed.ts`                                     | A player's avatar despawned (e.g. eaten).                           |
| `collectablesData`   | `collectables-data.ts`                                    | Full collectable snapshot for a newly joined player.               |
| `collectableAdded`   | `collectable-added.ts`                                    | A new orb/shrimp spawned.                                           |
| `collectableRemoved` | `collectable-removed.ts`                                  | A collectable was claimed and removed.                              |

## Server architecture

### Entry point (`server/src/index.ts`)

Boots `uWebSockets.js` `App()`, constructs the `Server`, and reads `SERVER_PORT` from the environment (default `9001`). It also imports the client-to-server message classes as a side effect so the decorator registers them before any frame arrives.

### `Server` class (`server/src/server.ts`)

Wraps `App`, registers a single `"/*"` WebSocket route, and re-emits `open`, `close`, and `message` as typed events. It also owns the sub-controllers:

- `messageController` — routes incoming frames and sends/broadcasts outgoing ones.
- `playerController` — the player registry and join/leave lifecycle.
- `humanoidController` — spawn/despawn avatars and the 10 ms sync tick.
- `collectablesController` — authoritative orb/shrimp state and the respawn tick.

### Connection lifecycle (`server/src/controllers/player-controller.ts`)

On WebSocket `open`, the server:

1. Reads the user's session data from the socket (`user/user-data.ts`, generated by `user/generate-user-data.ts`).
2. Creates a `Player` with default `DEFAULT_POINTS` and creates a humanoid.
3. Broadcasts `PlayerJoined` to everyone except the new player (`FilterType.exlude`).
4. Sends `PlayersData` (roster snapshot) to the new player.
5. Emits `PlayerJoined` locally so other controllers (e.g. collectables) can sync initial state.

On `close`, it removes the player, emits `PlayerLeft`, and broadcasts it.

### Humanoid sync (`server/src/controllers/humanoid/humanoid-controller.ts`)

The server is authoritative:

- `setPlayerLocation` messages **overwrite** the player's stored `HumanoidData` (position/rotation).
- `eatPlayer` succeeds only if the target's points are lower than the attacker's; the attacker absorbs the points and the target's humanoid is despawned via `HumanoidRemoved`.
- A `setInterval` at `HUMANOID_MESSAGE_UPDATE_RATE = 10` ms builds a single `SyncHumanoids` message from every player's state and broadcasts it to all clients. The client interpolates between these snapshots.

### Collectables (`server/src/controllers/collectable/collectable-controller.ts`)

- Spawns `MAX_ORBS = 700` orbs at random positions at startup, each with a `RARE_ORB_CHANCE = 5`% chance of a 3× points multiplier.
- Two shrimp with a 1× multiplier are seeded at startup.
- A 1000 ms interval respawns orbs until the cap is reached.
- `claimCollectable` grants points (`points * multiplier`) if the player has a humanoid and the collectable id exists, broadcasts `CollectableRemoved`, and deletes it from the authoritative map.

### Message routing (`server/src/controllers/message-controller.ts`)

- Incoming frames are parsed and re-emitted as `this.emit(message.messageId, player, message)`; controllers subscribe via `server.messageController.on(MessageId.x, handler)`.
- `broadcastMessage(message, filterPlayers, filterType)` serializes once and sends the same bytes to every player, optionally filtered (`FilterType.include` / `FilterType.exlude`).

## Client architecture

### Boot (`client/src/index.ts`)

1. Preloads every asset in `data/assets.ts` via PixiJS `Assets`.
2. Initializes the PixiJS `Application` (background `#051010`, resized to the window).
3. Creates the `Game` composition root and exposes it on `window.game` for debugging.

### `Game` class (`client/src/game.ts`)

The composition root. It builds all controllers, adds a 9000×9000 `TilingSprite` ocean floor, and kicks off the connection with `networkController.connect(process.env.WS_URL, process.env.DISPLAY_NAME)` (values injected by Webpack at build time).

### `PlayerController` (`client/src/controllers/player-controller.ts`)

Runs on every PixiJS tick:

1. Reads the input axes; computes a normalized move direction; applies `PLAYER_SPEED` (4) or `PLAYER_RUN_SPEED` (8) when spacebar is held.
2. Clamps movement to map bounds and rejects moves that collide (`collisionController.pointCollides`).
3. Rotates toward the move direction with shortest-arc interpolation and adds a sine-wave "swim" animation (`ANIMATION_RANGE = PI/10`) scaled by `ANIMATION_SPEED_SCALE = 1/10`.
4. Sends `setPlayerLocation(x, y, rotation)` to the server every frame.
5. Checks proximity against every collectable (claims on contact) and every other player (sends `eatPlayer` on overlap).
6. When the server reports this player was eaten, it shows the respawn popup; clicking "Respawn" sends `respawn`.

### Network mirror (`client/src/controllers/network/`)

- `network-controller.ts` — owns the raw `WebSocket` (binary `arraybuffer`), connects with `?display-name=...`, shows the connecting/connection-lost popups.
- `messages.ts` — parses incoming frames and re-emits typed events per `MessageId`; sends serialized messages when the socket is open.
- `players/` — mirrors the remote roster (`PlayersData`, `PlayerJoined`, `PlayerLeft`) and spawns/despawns remote humanoid sprites.
- `humanoids.ts` — applies `SyncHumanoids` snapshots to remote humanoids.

### UI popups (`client/src/controllers/ui/`)

`PopupWindowController` stacks modal `PopupWindow`s (Connecting…, Connection lost + reconnect, You died + respawn) over the `index.ejs` overlay (`#popup-window`).

## End-to-end data flow

**Join:**

```
Browser                         Server
   │  connect("ws://…?display-name=player")    │
   │ ─────────────────────────────────────────► │  open → create Player
   │  ◄─── PlayersData (roster) ─────────────── │
   │  ◄─── CollectablesData (all orbs/shrimp) ──│
   │  ◄─── HumanoidAdded (own avatar) ──────────│
   │  ◄─── PlayerJoined (broadcast to others) ──│
```

**Steady state (every ~10 ms):**

```
Browser                         Server
   │  setPlayerLocation(x,y,rot)              │  (client → server, authoritative)
   │ ─────────────────────────────────────────► │
   │  ◄─── SyncHumanoids (all players) ──────── │  broadcast every 10 ms
```

**Collecting:**

```
Browser                         Server
   │  claimCollectable(type, id) ────────────► │  validates, grants points*multiplier
   │  ◄─── CollectableRemoved (broadcast) ───── │
   │  ◄─── SyncHumanoids (updated points) ───── │
```

**Eating:**

```
Browser                         Server
   │  eatPlayer(targetUserId) ────────────────► │  only if target.points < attacker.points
   │  ◄─── HumanoidRemoved(target) (broadcast)  │  target despawned, points transferred
   │  ◄─── SyncHumanoids (updated points) ───── │
```

## Design decisions

- **Server-authoritative state with thin-client rendering.** Movement is computed locally for responsiveness but the server overwrites position from `setPlayerLocation` every tick, so the server's copy is ground truth. This is a deliberate simplicity trade-off — there is no latency compensation or prediction rollback.
- **One binary protocol shared as source.** Keeping the messages in `common/` and compiling them into both sides (rather than a published package) avoids a build orchestration layer entirely and guarantees wire compatibility.
- **Decorator-driven message registration.** New message types are self-registering; `parseMessage` needs no switch statement. Serialized payload schemas are documented as JSDoc structure blocks above each class.
- **Fixed-size fields.** User ids are fixed at 18 chars, display names at 20, and buffers are pre-sized with exact byte arithmetic — no dynamic-length fields or framing overhead beyond the id byte.
- **Single serialization, fan-out broadcast.** `broadcastMessage` serializes once and reuses the `ArrayBuffer`, so a 10 ms sync tick across N players only serializes one payload.
- **Guest identities.** On connect, `generateGuestUserData` builds a random display name and user id server-side (see `server/src/user/`), so auth is out of scope and onboarding is frictionless.

## Known limitations

These are documented in the README roadmap; notable technical ones:

- **No lag compensation.** Fast network conditions are assumed; the client reconciles purely by following server snapshots.
- **No player cap or spawn-time protection.** A newly spawned humanoid can be eaten immediately, and unbounded connect counts are allowed.
- **`SprintTick` is defined but unused**, and weapon/projectile assets remain bundled from a removed feature.
- **No tests, no linting/formatting configuration.** Gameplay logic is currently verified by hand, not by an automated suite.