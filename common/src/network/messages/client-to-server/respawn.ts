import { BitStream } from "bit-buffer";
import { BaseMessage } from "../base-message";
import { Message } from "../message-decorator";
import { MessageId } from "../message-id";

/**
 * Requests to respawn. Client to the server.
 * 
 * Structures:
 *  uint8       messageId  
 */
@Message(MessageId.respawn)
export class Respawn extends BaseMessage
{
    serialize(): ArrayBuffer 
    {
        const bufferSize = 1;
        const buffer = new ArrayBuffer(bufferSize);
        const bitStream = new BitStream(buffer);

        bitStream.writeUint8(this.messageId);
        
        return buffer;
    }

    static deserialize(buffer: ArrayBuffer): Respawn 
    {
        const bitStream = new BitStream(buffer);
        const messageId = bitStream.readUint8();
        
        const message = new Respawn();

        return message;
    }
}