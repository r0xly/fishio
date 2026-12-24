import { BitStream } from "bit-buffer";
import { BaseMessage } from "../base-message";
import { Message } from "../message-decorator";
import { MessageId } from "../message-id";

/**
 * Contains data for a single agent. Server to client.
 *
 * Sent in response to a RequestAgentData message.
 *
 * Structure:
 *  uint8       messageId
 *  uint16      agentId
 *  uint8       speciesId
 *  int16       x
 *  int16       y
 */
@Message(MessageId.agentData)
export class AgentData extends BaseMessage
{
    /**
     * @param agentId The agent's unique identifier.
     * @param speciesId The agent's species id.
     * @param x The agent's world X position.
     * @param y The agent's world Y position.
     */
    constructor(
        public agentId: number,
        public speciesId: number,
        public x: number,
        public y: number)
    {
        super();
    }

    serialize(): ArrayBuffer
    {
        const bufferSize = 1 + 2 + 1 + 2 + 2;
        const buffer = new ArrayBuffer(bufferSize);
        const bitStream = new BitStream(buffer);

        bitStream.writeUint8(this.messageId);
        bitStream.writeUint16(this.agentId);
        bitStream.writeUint8(this.speciesId);
        bitStream.writeInt16(this.x);
        bitStream.writeInt16(this.y);

        return buffer;
    }

    static deserialize(buffer: ArrayBuffer): AgentData
    {
        const bitStream = new BitStream(buffer);

        const messageId = bitStream.readUint8();
        const agentId = bitStream.readUint16();
        const speciesId = bitStream.readUint8();
        const x = bitStream.readInt16();
        const y = bitStream.readInt16();

        return new AgentData(agentId, speciesId, x, y);
    }
}
