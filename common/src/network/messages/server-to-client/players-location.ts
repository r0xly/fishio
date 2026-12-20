import { BitStream } from "bit-buffer";
import { Position } from "../../../util/position";
import { BaseMessage } from "../base-message";
import { Message } from "../message-decorator";
import { MessageId } from "../message-id";
import { USER_ID_LENGTH } from "../../../const";

/** Humanoid data to be replicated to the client. */
interface HumanoidData
{
    /** Player's position. */
    position: Position,

    /** Player's rotation is radians. */
    rotation: number,

    /** The player's current point score. */
    points: number,
}

/**
 * A message that contains the current humanoid data (position, rotation, points, etc.) of all players on the server. Server to client.
 * 
 * Data is stored in reference of a player's user-id.
 * 
 * Structures:
 *  unit8       messageId
 *  uint16      entries
 *  char[18]    userId
 *  int32       xPosition
 *  int32       yPosition
 *  float32     rotation
 *  uin16       points
 *  ... 
 */
@Message(MessageId.syncHumanoids)
export class SyncHumanoids extends BaseMessage
{
    /** A map of players' user-id to their respective humanoid data. */
    private locationMap: Record<string, HumanoidData> = {}; 

    serialize(): ArrayBuffer 
    {
        const entries = Object.entries(this.locationMap);

        const bufferSize = 1 + 2 + entries.length * (USER_ID_LENGTH + 4 + 4 + 4 + 2); 
        const buffer = new ArrayBuffer(bufferSize)

        const bitStream = new BitStream(buffer);

        bitStream.writeUint8(this.messageId);
        bitStream.writeUint16(entries.length)

        for (const [userId, humanoidData] of entries)
        {
            bitStream.writeASCIIString(userId, USER_ID_LENGTH);
            bitStream.writeInt32(humanoidData.position.x);
            bitStream.writeInt32(humanoidData.position.y);
            bitStream.writeFloat32(humanoidData.rotation);
            bitStream.writeUint16(humanoidData.points);
        }

        return buffer;
    }

    static override deserialize(buffer: ArrayBuffer): SyncHumanoids
    {
        const bitStream = new BitStream(buffer);
        const messageId = bitStream.readUint8();
        const totalPlayers = bitStream.readUint16();

        const message = new SyncHumanoids();
        
        for (let i = 0; i < totalPlayers; i++)
        {
            const userId = bitStream.readASCIIString(18);
            const xPosition = bitStream.readInt32();
            const yPosition = bitStream.readInt32();
            const rotation = bitStream.readFloat32();
            const points = bitStream.readUint16();

            message.addHumanoidData(userId, xPosition, yPosition, rotation, points);
        }

        return message;
    }

    /**
     * Adds a player's humanoid data to the message.
     * 
     * @param userId The player's user id.
     * @param xPosition The player's X position.
     * @param yPosition The player's Y position.
     * @param rotation The player's rotation (in radians).
     * @param points The player's current point score.
     */
    addHumanoidData(userId: string, xPosition: number, yPosition: number, rotation: number, points: number)
    {
        const humanoidData: HumanoidData = 
        {
            position: new Position(xPosition, yPosition),
            rotation: rotation,
            points: points,
        }

        this.locationMap[userId] = humanoidData;
    }

    /**
     * @returns A map of a player's user id to the player's respective humanoid data.
     */
    getHumanoidData()
    {
        return this.locationMap;
    }
}