import { HttpRequest, HttpResponse, TemplatedApp, us_socket_context_t, WebSocket } from "uWebSockets.js";
import { MessageController } from "./controllers/message-controller";
import { Player, PlayerController } from "./controllers/player-controller";
import { generateGuestUserData } from "./user/generate-user-data";
import { UserData } from "./user/user-data";
import EventEmitter from "events";
import { MessageId } from "../../common/src/network/messages/message-id";
import { setPlayerLocation } from "../../common/src/network/messages/client-to-server/set-player-location";
import { HumanoidController } from "./controllers/humanoid/humanoid-controller";
import { CollectableController } from "./controllers/collectable/collectable-controller";
import { ClaimCollectable } from "../../common/src/network/messages/client-to-server/claim-collectable";
import { EatAgent } from "../../common/src/network/messages/client-to-server/eat-agent";
import { RequestAgentData } from "../../common/src/network/messages/client-to-server/request-agent-data";
import { EatPlayer } from "../../common/src/network/messages/client-to-server/eat-player";
import { AgentController } from "./controllers/agents/agent-controller";
import { AgentSpawnController } from "./controllers/agents/agent-spawn-controller";
import { AgentSimulationController } from "./controllers/agents/agent-simulation-controller";

export declare interface Server 
{
    on(event: MessageId.setPlayerLocation, listener: (sender: Player, message: setPlayerLocation) => void): this
    on(event: MessageId.claimCollectable, listener: (sender: Player, message: ClaimCollectable) => void): this
    on(event: MessageId.eatAgent, listener: (sender: Player, message: EatAgent) => void): this
    on(event: MessageId.eatPlayer, listener: (sender: Player, message: EatPlayer) => void): this
    on(event: MessageId.requestAgentData, listener: (sender: Player, message: RequestAgentData) => void): this
    on(event: MessageId, listener: Function): this

    on(event: "open", listener: (webSocket: WebSocket<UserData>) => void);
    on(event: "close", listener: (webSocket: WebSocket<UserData>) => void);
    on(event: "message", listener: (webSocket: WebSocket<UserData>, message: ArrayBuffer) => void);
}

export class Server extends EventEmitter
{
    messageController = new MessageController(this);
    playerController = new PlayerController(this);
    humanoidController = new HumanoidController(this);
    collectablesController = new CollectableController(this);
    agentController = new AgentController(this);
    agentSpawnController = new AgentSpawnController(this, this.agentController);
    agentSimulationController = new AgentSimulationController(this, this.agentController);

    constructor(public app: TemplatedApp, port: number)
    {
        super();

        app.ws<UserData>("/*",
        {
            upgrade: (res, req, ctx) => 
            { 
                this.handleUpgrade(res, req, ctx);
            },
            message: (ws, msg) => 
            { 
                this.emit("message", ws, msg);
            },
            close: (ws) => 
            { 
                this.emit("close", ws);
            },
            open: (ws) => 
            { 
                this.emit("open", ws);
            },
        });

        app.listen(port, (token: any) =>
        {
            if (!token)
            {
                console.error(`Failed to listen to port ${port}.`);
            }
            else 
            {
                console.log(`Listenting to port ${port}...`)
            }
        });

    }

    private handleUpgrade(res: HttpResponse, req: HttpRequest, ctx: us_socket_context_t) 
    {
        const secWebSocketExtensions = req.getHeader("sec-websocket-extensions");
        const secWebSocketProtocol = req.getHeader("sec-websocket-protocol");
        const secWebSocketKey = req.getHeader("sec-websocket-key");
        let displayName = req.getQuery("display-name") || "undefined";
        let upgradeAborted = false;
        let userData: UserData;

        res.onAborted(() => 
        { 
            upgradeAborted = true;
        });

        try 
        {
            userData = generateGuestUserData(displayName)
            
            if (!upgradeAborted)
            {
                res.cork(() => 
                {
                    res.upgrade(userData, secWebSocketKey, secWebSocketProtocol, secWebSocketExtensions, ctx);
                });
            }
        }
        catch (error: any) 
        {
            res.writeStatus("400 Bad Request");
            res.end(error?.message);
        }
    }
}