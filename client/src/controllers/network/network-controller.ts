import { EventEmitter, StrokeInput } from "pixi.js";
import { Game } from "../../game";
import { Messages } from "./messages";
import { Players } from "./players/players";
import  "../../../../common/src/network/messages/server-to-client/player-joined";
import  "../../../../common/src/network/messages/server-to-client/player-left";
import  "../../../../common/src/network/messages/server-to-client/players-data";
import "../../../../common/src/network/messages/server-to-client/collectables-data";
import "../../../../common/src/network/messages/server-to-client/collectable-added";
import "../../../../common/src/network/messages/server-to-client/collectable-removed";
import "../../../../common/src/network/messages/server-to-client/players-location";
import "../../../../common/src/network/messages/server-to-client/humanoid-added";
import "../../../../common/src/network/messages/server-to-client/humanoid-removed";
import "../../../../common/src/network/messages/server-to-client/agent-removed";
import "../../../../common/src/network/messages/server-to-client/sync-agent-positions";
import "../../../../common/src/network/messages/server-to-client/agent-added";
import "../../../../common/src/network/messages/server-to-client/agent-data";
import "../../../../common/src/network/messages/server-to-client/agents-data";
import { Humanoids } from "./humanoids";
import { PopupWindow } from "../ui/popup-window";
import { ButtonData } from "../ui/button-data";

const SHOW_DEBUG = true;
//const SHOW_DEBUG = false;

/**
 * Manages the connection to the server, along with its messages, players, and humanoids.
 */
export class NetworkController extends EventEmitter
{
    /** Handles all incoming and outgoing messages. */
    messages = new Messages(this);

    /** Tracks the data of every player connected to the server. */
    players = new Players(this);

    /** Manages all humanoid objects in the game. */
    humanoids = new Humanoids(this);

    /** The connection to the server. */
    websocket: WebSocket;

    /** The popup window shown while connecting to the server. */
    private connectingWindow: PopupWindow;

    /** The popup window shown when the connection to the server is lost. */
    private connectionLostWindow: PopupWindow;

    constructor(public game: Game)
    {
        super();

        const connectingWindow = new PopupWindow("Connecting...");
        const connectionLostWindow = new PopupWindow("Connection lost.");
        const reconnectButton = new ButtonData("Reconnect", () =>
        {
            window.location.reload();
        });

        connectionLostWindow.addButton(reconnectButton);

        this.connectingWindow = connectingWindow;
        this.connectionLostWindow = connectionLostWindow;
    }

    /**
     * Connects to the game server.
     * 
     * @param url The URL of the server to connect to.
     * @param displayName The display name of the local player.
     */
    connect(url: string, displayName: string)
    {
        const websocket = new WebSocket(`${url}?display-name=${displayName}`);
        websocket.binaryType = "arraybuffer";

        this.game.popupWindowController.showWindow(this.connectingWindow);

        websocket.addEventListener("open", (event) => 
        {
            this.game.popupWindowController.clearWindow();

            if (SHOW_DEBUG)
            {
                console.log("WebSocket connection opened.");
            }
        });

        websocket.addEventListener("close", (event) =>
        {
            this.game.popupWindowController.showWindow(this.connectionLostWindow);

            if (SHOW_DEBUG)
            {
                console.log("WebSocket connection closed.");
            }
        });

        websocket.addEventListener("message", (event) =>
        {
            this.messages.handleMessage(event.data);
        });

        this.websocket = websocket;
    }
}