# Setup Guide

This guide walks through installing, configuring, and running the Fishio multiplayer game locally.

## Prerequisites

| Tool       | Version   | Notes                                                            |
|------------|-----------|------------------------------------------------------------------|
| Node.js    | **20+**   | The server dev script relies on Node's `--watch` flag.            |
| pnpm       | **8+**    | Each package uses its own lockfile (there is no workspace config). |
| Git        | any       | For cloning.                                                      |

> The `uWebSockets.js` dependency is pulled directly from GitHub and may compile native code on first install. Ensure your machine can access the network (and, if a prebuilt binary is unavailable for your platform, has a C++ toolchain available).

## 1. Clone the repository

```bash
git clone https://github.com/your-username/fishio.git
cd fishio
```

## 2. Install dependencies

There is no root workspace, so install inside each package:

```bash
pnpm install --dir common
pnpm install --dir server
pnpm install --dir client
```

## 3. Configure environment variables

Configuration is optional — every value has a safe local default:

```bash
cp .env.example .env
```

Create/edit `.env` at the **repository root**:

```env
# The port the WebSocket game server listens on.
SERVER_PORT=9001

# The WebSocket URL the browser connects to (injected into the client bundle at build time).
WS_URL=ws://127.0.0.1:9001

# Default display name used when connecting to the server.
DISPLAY_NAME=player
```

### Environment variable reference

| Variable       | Used by   | Default              | Description                                                                 |
|----------------|-----------|----------------------|-----------------------------------------------------------------------------|
| `SERVER_PORT`  | server    | `9001`               | Port the game server listens on.                                            |
| `WS_URL`       | client    | `ws://127.0.0.1:9001`| WebSocket URL the browser connects to. Read by Webpack **at build time** and embedded into the bundle — changing it requires restarting the client dev server. |
| `DISPLAY_NAME` | client    | `player`             | Default display name sent to the server on connect. Also injected at build time. |

No secrets or API keys are required anywhere in this project.

## 4. Run the game

Start the server (terminal 1):

```bash
pnpm dev:server
```

Start the client (terminal 2):

```bash
pnpm dev:client
```

Open **http://localhost:1234** in a browser. The game connects to the server at `ws://127.0.0.1:9001` by default.

> The client dev server and the game server are **separate processes**. Both must be running. The server prints `Listening to port 9001...` when it is ready.

## 5. Scripts

Run them from inside each package directory (or use the root shortcuts):

| Where    | Script            | Command                            | Purpose                                   |
|----------|-------------------|------------------------------------|-------------------------------------------|
| root     | `dev:client`      | `pnpm dev:client`                  | Start the Webpack dev server.             |
| root     | `dev:server`      | `pnpm dev:server`                  | Start the game server with auto-reload.   |
| client   | `start`           | `pnpm start`                       | Webpack dev server (port 1234).           |
| client   | `build`           | `pnpm build`                       | Clean + production build into `dist/`.    |
| client   | `clean`           | `pnpm clean`                       | Remove `client/dist/`.                    |
| server   | `dev`             | `pnpm dev`                         | ts-node dev server with file watching.    |
| server   | `build`           | `pnpm build`                       | Compile server + common TS (`tsc`).       |
| server   | `start`           | `pnpm start`                       | Run the compiled server from `dist/`.     |

**Tests and linting:** no test suite or linter is configured yet (see the README roadmap). There is intentionally no `test` or `lint` script.

## Troubleshooting

- **Port 9001 already in use** — change `SERVER_PORT` in `.env` and restart the server. Client default expects `9001`, so also update `WS_URL` and restart the client if you change it.
- **Client can't connect ("Connection lost" immediately)** — the game server isn't running, or `WS_URL` points at the wrong host/port. Both must use the same port.
- **The page is blank / assets missing** — make sure the client dev server completed the first build before opening the page; Webpack compiles on startup.
- **`pnpm install` fails on `uWebSockets.js`** — the package comes from GitHub and may build native code. Retry with a stable network connection, or install a C++ toolchain (Windows: Visual Studio Build Tools; macOS: Xcode Command Line Tools).
- **Everything works but the fish name shows "undefined" or IDs look odd** — the server falls back to a generated guest identity when no display name is supplied. Set `DISPLAY_NAME` and restart the client.
- **Ports/vars changed but nothing happened** — the client bakes `WS_URL` and `DISPLAY_NAME` into the bundle at build time. Restart the client dev server after editing `.env`.