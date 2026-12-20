import { BitStream } from "bit-buffer";
import { BaseMessage } from "../base-message";
import { Message } from "../message-decorator";
import { MessageId } from "../message-id";

/** The data of a single spawned agent. */
export interface AgentNetworkData
{
    /** The agent's unique identifier. */
    agentId: number;

    /** The agent's species id. */
    speciesId: number;

    /** The agent's world X position. */
    x: number;

    /** The agent's world Y position. */
    y: number;
}

/**
 * A message that contains the data of all spawned agents. Server to client.
 *
 * Structure:
 *  uint8       messageId
 *  uint16      totalAgents
 *  uint16      agentId
 *  uint8       speciesId
 *  int16       x
 *  int16       y
 *  ...
 */
@Message(MessageId.agentsData)
export class AgentsData extends BaseMessage
{
    /**
     * @param agents The data for all spawned agents.
     */
    constructor(public agents: AgentNetworkData[])
    {
        super();
    }

    serialize(): ArrayBuffer
    {
        const bufferSize = 1 + 2 + this.agents.length * (2 + 1 + 2 + 2);
        const buffer = new ArrayBuffer(bufferSize);
        const bitStream = new BitStream(buffer);

        bitStream.writeUint8(this.messageId);
        bitStream.writeUint16(this.agents.length);

        for (const agent of this.agents)
        {
            bitStream.writeUint16(agent.agentId);
            bitStream.writeUint8(agent.speciesId);
            bitStream.writeInt16(agent.x);
            bitStream.writeInt16(agent.y);
        }

        return buffer;
    }

    static deserialize(buffer: ArrayBuffer): AgentsData
    {
        const bitStream = new BitStream(buffer);

        const messageId = bitStream.readUint8();
        const totalAgents = bitStream.readUint16();
        const agents: AgentNetworkData[] = [];

        for (let agentCounter = 0; agentCounter < totalAgents; agentCounter++)
        {
            const agentId = bitStream.readUint16();
            const speciesId = bitStream.readUint8();
            const x = bitStream.readInt16();
            const y = bitStream.readInt16();

            agents.push({ agentId, speciesId, x, y });
        }

        return new AgentsData(agents);
    }
}
