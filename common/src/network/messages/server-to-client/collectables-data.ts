import { BitStream } from "bit-buffer";
import { Position } from "../../../util/position";
import { BaseMessage } from "../base-message"
import { MessageId } from "../message-id";
import { Message } from "../message-decorator";
import { CollectableType } from "../../../types/collectable-type";

/** The data of a single collectable in the game. */
export interface CollectableData 
{
    /** The collectable's position. */
    position: Position,

    /** The collectables's point multiplier. */
    multiplier: number,

    /** The collectable's unique identifier */
    id: number,

    /** The collectable's type. */
    type: CollectableType,
}

/**
 * A message that contains the data of all collectables in the map. Server to client.
 * 
 * Structure:
 *  uint8       messageId     
 *  unit16      totalOrbs
 *  uint16      orbId
 *  int16       orbPositionX
 *  int16       orbPositionY
 *  uint8       pointMultiplier
 *  ...
 *  unit16      totalShrimps
 *  uint16      shrimpId
 *  int16       shrimpPositionX
 *  int16       shrimpPositionY
 *  uint8       pointMultiplier
 *  ...
 */
@Message(MessageId.collectablesData)
export class CollectablesData extends BaseMessage
{
    /**
     * @param orbs The data (position, multiplier, etc.) of all orbs.
     * @param orbs The data (position, multiplier, etc.) of all shrimps.
     */
    constructor(public orbs: CollectableData[], public shrimps: CollectableData[])
    {
        super();
    }

    serialize(): ArrayBuffer 
    {

        const bufferSize = 1 + 2 + 2 + (this.orbs.length + this.shrimps.length) * (2 + 2 + 2 + 1);
        const buffer = new ArrayBuffer(bufferSize);
        const bitStream = new BitStream(buffer);

        bitStream.writeUint8(this.messageId);

        CollectablesData.writeCollectablesData(bitStream, this.orbs);
        CollectablesData.writeCollectablesData(bitStream, this.shrimps);

        return buffer;
    }

    /**
     * Writes the length and all of entries of a CollectableData array into a BitStream.
     *
     * @param bitStream The bit stream to write to.
     * @param collectablesData The collectables data array. 
     */
    private static writeCollectablesData(bitStream: BitStream, collectablesData: CollectableData[])
    {
        bitStream.writeUint16(collectablesData.length);

        for (const collectable of collectablesData)
        {
            bitStream.writeUint16(collectable.id);
            bitStream.writeInt16(collectable.position.x);
            bitStream.writeInt16(collectable.position.y);
            bitStream.writeUint8(collectable.multiplier);
        }
    }

    /**
     * Reads a CollectableData array that was written into a BitStream.
     * 
     * @param bitStream The stream to read from.
     * @param entries The number of collectable to read.
     * @param collectableType The type of collectable being read.
     * 
     * @returns A list of collectables.
     */
    private static readCollectablesData(bitStream: BitStream, entries: number, collectableType: CollectableType): CollectableData[]
    {
        const collectablesData: CollectableData[] = [];

        for (let collectableCounter = 0; collectableCounter < entries; collectableCounter++)
        {
            const collectableId = bitStream.readUint16();
            const collectablePositionX = bitStream.readInt16();
            const collectablePositionY = bitStream.readInt16();
            const collectableMultiplier = bitStream.readUint8();

            const collectableData: CollectableData =
            {
                position: new Position(collectablePositionX, collectablePositionY),
                multiplier: collectableMultiplier,
                type: collectableType,
                id: collectableId,
            }

            collectablesData.push(collectableData);
        }
        
        return collectablesData;
    }

    static deserialize(buffer: ArrayBuffer): CollectablesData 
    {
        const bitStream = new BitStream(buffer);

        const messageId = bitStream.readUint8();
        const totalOrbs = bitStream.readUint16();
        const orbs = CollectablesData.readCollectablesData(bitStream, totalOrbs, CollectableType.orb);
        const totalShrimps = bitStream.readUint16();
        const shrimps = CollectablesData.readCollectablesData(bitStream, totalShrimps, CollectableType.shrimp);


        const message = new CollectablesData(orbs, shrimps);

        return message;
    }
}