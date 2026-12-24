import dotenv from "dotenv";
import path from "path";
import { messageRegistry } from "../../common/src/network/messages/message-decorator";
import { App } from "uWebSockets.js";
import { Server } from "./server";
import { parseMessage } from "../../common/src/network/messages/parse-message";
import "../../common/src/network/messages/client-to-server/set-player-location";
import "../../common/src/network/messages/client-to-server/claim-collectable";
import "../../common/src/network/messages/client-to-server/eat-agent";
import "../../common/src/network/messages/client-to-server/request-agent-data";
import "../../common/src/network/messages/client-to-server/eat-player";
import "../../common/src/network/messages/client-to-server/respawn";

// Load environment variables from the repository root .env file.
// The dev script runs this file from src/, while compiled builds run from dist/server/src/.
dotenv.config({ path: path.resolve(__dirname, "../../.env") });
dotenv.config({ path: path.resolve(__dirname, "../../../../.env") });

/** The port the WebSocket server listens on. Override with the SERVER_PORT environment variable. */
const SERVER_PORT = process.env.SERVER_PORT ? Number(process.env.SERVER_PORT) : 9001;

const app = App();
const server = new Server(app, SERVER_PORT);
