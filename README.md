# Fishio — Multiplayer Fish Game

<!-- TODO: add a short, high-quality screenshot of the game here -->
![Game screenshot placeholder](https://via.placeholder.com/1280x720/051010/ffffff?text=Screenshot+coming+soon)

A real-time multiplayer browser game where players control fish-like avatars in a large underwater world. Move around a 9000×9000 map, collect glowing orbs and shrimp to grow your score, and eat fish smaller than you to absorb their points — but watch out, because bigger fish are always hunting you. When you get eaten, respawn and try again.

The project is built as a small monorepo: a PixiJS browser client, a `uWebSockets.js` game server, and a shared package containing the custom binary network protocol. It started as a way to explore real-time multiplayer networking, binary message serialization, and 2D game rendering in TypeScript.

## Badges

<!-- TODO: wire these up to a real CI pipeline (e.g. GitHub Actions) before publishing the repo publicly -->
![Build status placeholder](https://img.shields.io/badge/build-unstable-orange)
![Node version](https://img.shields.io/badge/node-%3E%3D20-green)
![pnpm version](https://img.shields.io/badge/pnpm-8-green)
![License](https://img.shields.io/badge/license-MIT-blue)

## Demo

<!-- TODO: add a live demo link once the game is deployed -->
**Live demo:** <https://your-live-demo-url-here.example>

<!-- TODO: add an animated GIF of gameplay here -->
```
<!-- Paste an animated GIF of the game here once recorded -->
```

## Features

### ✅ Completed Features

These are the features verified working in the current codebase:

- **Real-time multiplayer** — a `uWebSockets.js` server keeps players in sync over WebSocket; the browser connects on startup and streams position updates at a 10 ms tick rate.
- **Custom binary network protocol** — a compact binary protocol (via `bit-buffer`) with a decorator-based message registry shared by client and server, covering join/leave, player locations, collectable state, and eating.
- **Player movement & animation** — WASD/arrow movement, spacebar sprint, smooth rotation interpolation, and a swimming/rotation animation driven by PixiJS tickers.
- **Camera that follows the player** — built on `pixi-game-camera`, keeping the local fish centered on screen.
- **Collectable gameplay** — up to 700 orbs spawn across the map (a 5% chance of a rare 3×-points orb), plus shrimp. Collectables respawn on an interval and are claimed on contact.
- **Points & growth** — each avatar shows its current points; the fish sprite scales with score.
- **Eat-or-be-eaten** — a fish with more points can eat a smaller fish and absorb its points; being eaten triggers a respawn screen.
- **Connection lifecycle UI** — "Connecting…" overlay during handshake, "Connection lost" overlay with a reconnect button, and a death/respawn popup.
- **Collision detection** — a QuadTree accelerates collision queries, and movement is clamped to the map bounds.

### 🚧 Planned / In Progress

Things that are stubbed or unfinished in the code right now:

- **Tests** — the repository has no automated tests and no test framework configured yet. This is the single highest-priority gap.
- **Linting & formatting** — no ESLint or Prettier configuration is present.
- **Sprint mechanic** — a `SprintTick` message type is defined (`common/src/network/messages/client-to-server/sprint-tick.ts`) but is not handled by the server or sent by the client yet.
- **Weapons / projectiles** — weapon and projectile code was removed in an earlier refactor, but the related assets (`blaster.png`, `projectile.png`, `iron-sword.png`, `iron-battle-axe.png`) are still bundled and preloaded (`client/src/data/assets.ts`).
- **UI polish** — the HTML template (`client/src/index.ejs`) still uses a generic `<title>Game</title>` and a placeholder `undefined` popup text.
- **Deployment** — there is no production hosting/CI setup yet; the demo link above is a placeholder.

## Tech Stack

| Layer    | Technology                            | Notes                                   |
|----------|---------------------------------------|------------------------------------------|
| Rendering | [PixiJS 8](https://pixijs.com)        | 2D WebGL rendering, ticker loop, textures |
| Effects  | [pixi-filters](https://pixijs.com/filter) | Glow filter for collectables             |
| Camera   | [pixi-game-camera](https://www.npmjs.com/package/pixi-game-camera) | Smooth follow-camera                     |
| Server   | [uWebSockets.js](https://github.com/uNetworking/uWebSockets.js) | Fast WebSocket/HTTP server               |
| Protocol | [bit-buffer](https://www.npmjs.com/package/bit-buffer) | Binary message serialization             |
| Language | TypeScript                             | Client 5.4, server 5.6                    |
| Bundler  | Webpack 5                              | Dev server + production build             |
| Packages | pnpm                                    | One lockfile per package (no workspaces) |

## Architecture

```
game/
├── client/                 # PixiJS browser frontend (Webpack bundle)
│   └── src/
│       ├── controllers/    # input, player, camera, collision, collectables, UI, network
│       ├── objects/        # Humanoid (player avatar) display object
│       ├── util/           # collision helpers, QuadTree, point math, tweens
│       └── data/           # asset manifest
├── server/                 # uWebSockets.js game server (ts-node during dev)
│   └── src/
│       ├── controllers/    # message routing, players, humanoids, collectables
│       ├── user/           # guest user/session identity
│       └── util/
└── common/                 # shared code compiled by both client and server
    └── src/
        ├── network/        # binary protocol: base message, decorators, all message types
        ├── types/          # shared enums and type aliases
        └── util/           # position/vector math, randomness
```

The client and server communicate exclusively over a binary WebSocket protocol defined in `common/`. The server owns the authoritative game state (player positions, scores, collectables) and broadcasts changes to all connected clients every 10 ms. The client renders an optimistic, interpolated view — it moves locally, sends its position to the server, and reconciles with the latest broadcast state.

## Getting Started

Requirements: **Node.js 20+**, **pnpm 8+**.

```bash
# 1. Clone
git clone https://github.com/your-username/fishio.git
cd fishio

# 2. Install dependencies in each package
pnpm install --dir client
pnpm install --dir server
pnpm install --dir common

# 3. Configure environment (optional — sensible defaults are built in)
cp .env.example .env

# 4. Start the server (terminal 1)
pnpm dev:server

# 5. Start the client (terminal 2)
pnpm dev:client
```

Open http://localhost:1234 — done.

See **[SETUP.md](SETUP.md)** for a complete development setup guide, environment variable reference, and troubleshooting.

## Documentation

- **[SETUP.md](SETUP.md)** — prerequisites, install, configuration, and troubleshooting.
- **[DOCUMENTATION.md](DOCUMENTATION.md)** — technical walkthrough: data flow, network protocol, message types, and design decisions.

## License

This project is licensed under the [MIT License](LICENSE).