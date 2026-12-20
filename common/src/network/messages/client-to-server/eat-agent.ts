import { BitStream } from "bit-buffer";
import { BaseMessage } from "../base-message";
import { Message } from "../message-decorator";
import { MessageId } from "../message-id";

/**
 * Requests to eat an agent. Client to the server.
 *
 * Structure:
 *  uint8       messageId
 *  uint16      agentId
 */
@Message(MessageId.eatAgent)
export class EatAgent extends BaseMessage
{
    /**
     * @param agentId The id of the agent to be eaten.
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

    static deserialize(buffer: ArrayBuffer): EatAgent
    {
        const bitStream = new BitStream(buffer);
        const messageId = bitStream.readUint8();
        const agentId = bitStream.readUint16();

        const message = new EatAgent(agentId);

        return message;
    }
}
