import { BitStream } from "bit-buffer";
import { BaseMessage } from "../base-message";
import { Message } from "../message-decorator";
import { MessageId } from "../message-id";

/** A single agent position entry. */
export interface AgentPositionUpdate
{
    /** The agent's unique identifier. */
    agentId: number;

    /** The agent's world X position. */
    x: number;

    /** The agent's world Y position. */
    y: number;
}

/**
 * A message that contains updated positions for agents. Server to client.
 *
 * Structure:
 *  uint8       messageId
 *  uint16      numberOfAgents
 *  uint16      agentId
 *  int16       x
 *  int16       y
 *  ...
 */
@Message(MessageId.syncAgentPositions)
export class SyncAgentPositions extends BaseMessage
{
    /** Agent positions keyed by agent id. */
    private readonly agentPositions = new Map<number, AgentPositionUpdate>();

    /**
     * @param agentPositions An optional list of agent positions to initialize the message with.
     */
    constructor(agentPositions: AgentPositionUpdate[] = [])
    {
        super();

        for (const agentPosition of agentPositions)
        {
            this.addAgentPosition(agentPosition.agentId, agentPosition.x, agentPosition.y);
        }
    }

    serialize(): ArrayBuffer
    {
        const entries = Array.from(this.agentPositions.values());
        const bufferSize = 1 + 2 + entries.length * (2 + 2 + 2);
        const buffer = new ArrayBuffer(bufferSize);
        const bitStream = new BitStream(buffer);

        bitStream.writeUint8(this.messageId);
        bitStream.writeUint16(entries.length);

        for (const agentPosition of entries)
        {
            bitStream.writeUint16(agentPosition.agentId);
            bitStream.writeInt16(agentPosition.x);
            bitStream.writeInt16(agentPosition.y);
        }

        return buffer;
    }

    static deserialize(buffer: ArrayBuffer): SyncAgentPositions
    {
        const bitStream = new BitStream(buffer);

        const messageId = bitStream.readUint8();
        const numberOfAgents = bitStream.readUint16();

        const message = new SyncAgentPositions();

        for (let agentCounter = 0; agentCounter < numberOfAgents; agentCounter++)
        {
            const agentId = bitStream.readUint16();
            const x = bitStream.readInt16();
            const y = bitStream.readInt16();

            message.addAgentPosition(agentId, x, y);
        }

        return message;
    }

    /**
     * Adds an agent's position to the message.
     *
     * @param agentId The agent's unique identifier.
     * @param x The agent's world X position.
     * @param y The agent's world Y position.
     */
    addAgentPosition(agentId: number, x: number, y: number): void
    {
        this.agentPositions.set(agentId, { agentId, x, y });
    }

    /**
     * @returns All agent position entries.
     */
    getAgentPositions(): AgentPositionUpdate[]
    {
        return Array.from(this.agentPositions.values());
    }
}
