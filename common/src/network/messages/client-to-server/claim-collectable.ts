import { BitStream } from "bit-buffer";
import { BaseMessage } from "../base-message";
import { Message } from "../message-decorator";
import { MessageId } from "../message-id";
import { CollectableType } from "../../../types/collectable-type";

/**
 * A message that requests to claim a collectable. If the collectable is not in range on the server, the collectable will not be claimed. Client to the server.
 * 
 * Structure:
 *  uint8       messageId
 *  uint8       collectableType
 *  uint16      collectableId
 */
@Message(MessageId.claimCollectable)
export class ClaimCollectable extends BaseMessage
{
    /**
     * @param collectableType The type of collectable that is being requested to be claimed (i.e., orb, etc.).
     * @param collectableId The id of that set collectable.
     */
    constructor(public collectableType: CollectableType, public collectableId: number)
    {
        super();   
    }
    serialize(): ArrayBuffer 
    {
        const bufferSize = 1 + 1 + 2;
        const buffer = new ArrayBuffer(bufferSize);
        const bitStream = new BitStream(buffer);

        bitStream.writeUint8(this.messageId);
        bitStream.writeUint8(this.collectableType);
        bitStream.writeUint16(this.collectableId);

        return buffer;
    }

    static deserialize(buffer: ArrayBuffer): ClaimCollectable
    {
        const bitStream = new BitStream(buffer);
        const messageId = bitStream.readUint8(); 
        const collectableType = bitStream.readUint8();
        const collectableId = bitStream.readUint16();

        const message = new ClaimCollectable(collectableType, collectableId);

        return message;
    }
}