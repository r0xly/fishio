import { BitStream } from "bit-buffer";
import { BaseMessage } from "../base-message";
import { Message } from "../message-decorator";
import { MessageId } from "../message-id";
import { CollectableData } from "./collectables-data";
import { Position } from "../../../util/position";

/**
 * Contains the data for the collectable just added. Server to the client.
 * 
 * Structure:
 *  uint8       messageId
 *  uint16      orbType
 *  uint16      orbId
 *  uint8       multiplier
 *  int16       orbPositionX
 *  int16       orbPositionY
 */
@Message(MessageId.collectableAdded)
export class CollectableAdded extends BaseMessage
{
    /**
     * @param collectableData The data of the collectable that was added.
     */
    constructor(public collectableData: CollectableData)
    {
        super();
    }

    serialize(): ArrayBuffer 
    {
        const bufferSize = 1 + 2 + 2 + 2 + 2 + 2;
        const buffer = new ArrayBuffer(bufferSize);
        const bitStream = new BitStream(buffer);

        bitStream.writeUint8(this.messageId);
        bitStream.writeUint16(this.collectableData.type);
        bitStream.writeUint16(this.collectableData.id);
        bitStream.writeUint8(this.collectableData.multiplier);
        bitStream.writeInt16(this.collectableData.position.x);
        bitStream.writeInt16(this.collectableData.position.y);

        return buffer;
    }

    static deserialize(buffer: ArrayBuffer): CollectableAdded 
    {
        const bitStream = new BitStream(buffer);
        const messageId = bitStream.readUint8();       
        const orbType = bitStream.readUint16(); 
        const orbId = bitStream.readUint16(); 
        const multiplier = bitStream.readUint8();
        const orbPositionX = bitStream.readInt16();
        const orbPositionY = bitStream.readInt16();

        const message = new CollectableAdded(
        {
            type: orbType,
            id: orbId,
            multiplier: multiplier,
            position: new Position(orbPositionX, orbPositionY),
        });
     
        return message;
    }
}