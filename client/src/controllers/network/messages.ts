import { EventEmitter } from "pixi.js";
import { NetworkController } from "./network-controller";
import { MessageId } from "../../../../common/src/network/messages/message-id";
import { PlayerJoined } from "../../../../common/src/network/messages/server-to-client/player-joined";
import { parseMessage } from "../../../../common/src/network/messages/parse-message";
import { PlayerLeft } from "../../../../common/src/network/messages/server-to-client/player-left";
import { PlayersData } from "../../../../common/src/network/messages/server-to-client/players-data";
import { BaseMessage } from "../../../../common/src/network/messages/base-message";
import { CollectablesData } from "../../../../common/src/network/messages/server-to-client/collectables-data";
import { CollectableAdded } from "../../../../common/src/network/messages/server-to-client/collectable-added";
import { CollectableRemoved } from "../../../../common/src/network/messages/server-to-client/collectable-removed";
import { SyncHumanoids } from "../../../../common/src/network/messages/server-to-client/players-location";
import { AgentRemoved } from "../../../../common/src/network/messages/server-to-client/agent-removed";
import { SyncAgentPositions } from "../../../../common/src/network/messages/server-to-client/sync-agent-positions";
import { AgentAdded } from "../../../../common/src/network/messages/server-to-client/agent-added";
import { AgentData } from "../../../../common/src/network/messages/server-to-client/agent-data";
import { AgentsData } from "../../../../common/src/network/messages/server-to-client/agents-data";


/** The event listeners that are emitted for each server message type. */
export declare interface Messages
{
    on(event: MessageId.playerJoined, listener: (message: PlayerJoined) => void): this
    on(event: MessageId.playerLeft, listener: (message: PlayerLeft) => void): this
    on(event: MessageId.syncHumanoids, listener: (message: SyncHumanoids) => void): this
    on(event: MessageId.playersData, listener: (message: PlayersData) => void): this
    on(event: MessageId.collectablesData, listener: (message: CollectablesData) => void): this
    on(event: MessageId.collectableAdded, listener: (message: CollectableAdded) => void): this
    on(event: MessageId.collectableRemoved, listener: (message: CollectableRemoved) => void): this
    on(event: MessageId.agentsData, listener: (message: AgentsData) => void): this
    on(event: MessageId.agentData, listener: (message: AgentData) => void): this
    on(event: MessageId.agentAdded, listener: (message: AgentAdded) => void): this
    on(event: MessageId.agentRemoved, listener: (message: AgentRemoved) => void): this
    on(event: MessageId.syncAgentPositions, listener: (message: SyncAgentPositions) => void): this

    on(event: MessageId, listener: Function): this
}

/**
 * Handles sending and receiving messages to and from the server.
 */
export class Messages extends EventEmitter
{
    constructor(private networkController: NetworkController)
    {
        super();
    }

    /**
     * Parses and handles a message received from the server.
     * 
     * @param buffer The raw message buffer received from the server.
     */
    handleMessage(buffer: ArrayBuffer)
    {
        try 
        {
            const message = parseMessage(buffer);

            this.emit(message.messageId, message);
        }
        catch(err)
        {
            console.error(err);
        }
    }

    /**
     * Sends a message to the server.
     * 
     * @param message The message to send.
     */
    sendMessage(message: BaseMessage)
    {
        const websocket = this.networkController.websocket;

        if (websocket && websocket.readyState === websocket.OPEN)
        {
            this.networkController.websocket.send(message.serialize());
        }
    }
}