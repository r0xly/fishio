import { BitStream } from "bit-buffer";
import { BaseMessage } from "../base-message";
import { Message } from "../message-decorator";
import { MessageId } from "../message-id";

/**
 * A message that indicates an agent was removed. Server to client.
 *
 * Structure:
 *  uint8       messageId
 *  uint16      agentId
 */
@Message(MessageId.agentRemoved)
export class AgentRemoved extends BaseMessage
{
    /**
     * @param agentId The id of the agent that was removed.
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

    static deserialize(buffer: ArrayBuffer): AgentRemoved
    {
        const bitStream = new BitStream(buffer);

        const messageId = bitStream.readUint8();
        const agentId = bitStream.readUint16();

        return new AgentRemoved(agentId);
    }
}
