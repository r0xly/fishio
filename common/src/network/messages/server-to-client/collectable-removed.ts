import { BitStream } from "bit-buffer";
import { USER_ID_LENGTH } from "../../../const";
import { BaseMessage } from "../base-message";
import { Message } from "../message-decorator";
import { MessageId } from "../message-id";
import { CollectableData } from "./collectables-data";
import { Position } from "../../../util/position";

/**
 * Contains the data for the collectable just removed, and the player who collected it.
 * Server to the client.
 * 
 * Structure:
 *  uint8       messageId
 *  uint16      orbType
 *  uint16      orbId
 *  uint8       multiplier
 *  int16       orbPositionX
 *  int16       orbPositionY
 *  Char[18]    userId
 */
@Message(MessageId.collectableRemoved)
export class CollectableRemoved extends BaseMessage
{
    /**
     * @param collectableData The data of the collectable that was removed.
     * @param userId The user-id of the player who collected the collectable.
     */
    constructor(public collectableData: CollectableData, public userId: string)
    {
        super();
    }

    serialize(): ArrayBuffer 
    {
        const bufferSize = 1 + 2 + 2 + 1 + 2 + 2 + USER_ID_LENGTH;
        const buffer = new ArrayBuffer(bufferSize);
        const bitStream = new BitStream(buffer);

        bitStream.writeUint8(this.messageId);
        bitStream.writeUint16(this.collectableData.type);
        bitStream.writeUint16(this.collectableData.id);
        bitStream.writeUint8(this.collectableData.multiplier);
        bitStream.writeInt16(this.collectableData.position.x);
        bitStream.writeInt16(this.collectableData.position.y);
        bitStream.writeASCIIString(this.userId, USER_ID_LENGTH);

        return buffer;
    }

    static deserialize(buffer: ArrayBuffer): CollectableRemoved 
    {
        const bitStream = new BitStream(buffer);
        const messageId = bitStream.readUint8();       
        const orbType = bitStream.readUint16(); 
        const orbId = bitStream.readUint16(); 
        const multiplier = bitStream.readUint8();
        const orbPositionX = bitStream.readInt16();
        const orbPositionY = bitStream.readInt16();
        const userId = bitStream.readASCIIString(USER_ID_LENGTH);

        const message = new CollectableRemoved(
        {
            type: orbType,
            id: orbId,
            multiplier: multiplier,
            position: new Position(orbPositionX, orbPositionY),
        },
        userId);
     
        return message;
    }
}
