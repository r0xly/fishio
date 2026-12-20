
import { BitStream } from "bit-buffer";
import { BaseMessage } from "../base-message";
import { Message } from "../message-decorator";
import { MessageId } from "../message-id";

/**
 * Notifies the server the player is sprinting. Client to the server.
 * 
 * Structures:
 *  uint8       messageId  
 */
@Message(MessageId.sprintTick)
export class SprintTick extends BaseMessage
{
    serialize(): ArrayBuffer 
    {
        const bufferSize = 1;
        const buffer = new ArrayBuffer(bufferSize);
        const bitStream = new BitStream(buffer);

        bitStream.writeUint8(this.messageId);
        
        return buffer;
    }

    static deserialize(buffer: ArrayBuffer): SprintTick
    {
        const bitStream = new BitStream(buffer);
        const messageId = bitStream.readUint8();
        
        const message = new SprintTick();

        return message;
    }
}