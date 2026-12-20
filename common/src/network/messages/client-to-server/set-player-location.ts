import { BitStream } from "bit-buffer";
import { BaseMessage } from "../base-message";
import { MessageId } from "../message-id";
import { Message } from "../message-decorator";

/**
 * A message for updating a local player's position and rortation on the server. Client to server.
 * 
 * Structures:
 *  uint8       messageId
 *  int32       xPosition
 *  int32       yPosition
 *  int8        rotation
 */
@Message(MessageId.setPlayerLocation)
export class setPlayerLocation extends BaseMessage 
{
    /**
     * @param xPosition The X position of the local player.
     * @param yPosition The Y position of the local player.
     * @param rotation  The rotation (in radians) of the local player.
     */
    constructor(public xPosition: number, public yPosition: number, public rotation: number)
    {
        super();
    }

    serialize(): ArrayBuffer
    {
        const bufferSize = 1 + 4 + 4 + 4;
        const buffer = new ArrayBuffer(bufferSize);
        const bitStream = new BitStream(buffer);

        bitStream.writeUint8(this.messageId);
        bitStream.writeInt32(this.xPosition);
        bitStream.writeInt32(this.yPosition);
        bitStream.writeFloat32(this.rotation);
        
        return buffer;
    }

    static override deserialize(buffer: ArrayBuffer): setPlayerLocation
    {
        const bitStream = new BitStream(buffer);
        const messageId = bitStream.readUint8();
        const xPosition = bitStream.readInt32();
        const yPosition = bitStream.readInt32();
        const rotation = bitStream.readFloat32();

        const message = new setPlayerLocation(xPosition, yPosition, rotation);

        return message;
    }
}