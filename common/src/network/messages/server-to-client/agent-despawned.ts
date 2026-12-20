import { BitStream } from "bit-buffer";
import { BaseMessage } from "../base-message";
import { Message } from "../message-decorator";
import { MessageId } from "../message-id";

/**
 * A message that indicates an agent was despawned. Server to client.
 *
 * Structure:
 *  uint8       messageId
 *  uint16      agentId
 */
@Message(MessageId.agentDespawned)
export class AgentDespawned extends BaseMessage
{
    /**
     * @param agentId The id of the agent that was despawned.
     */
    constructor(public agentId: number)
    {
        super();
    }

    serialize(): ArrayBuffer
    {
        const bufferSize = 1 + 2;
        const buffer = new ArrayBuffer(bufferSize);
        const bitStream = new BitStream(buffer);

        bitStream.writeUint8(this.messageId);
        bitStream.writeUint16(this.agentId);

        return buffer;
    }

    static deserialize(buffer: ArrayBuffer): AgentDespawned
    {
        const bitStream = new BitStream(buffer);

        const messageId = bitStream.readUint8();
        const agentId = bitStream.readUint16();

        return new AgentDespawned(agentId);
    }
}
