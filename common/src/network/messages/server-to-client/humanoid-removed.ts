import { BitStream } from "bit-buffer";
import { USER_ID_LENGTH } from "../../../const";
import { BaseMessage } from "../base-message";
import { Message } from "../message-decorator";
import { MessageId } from "../message-id";

/**
 * A message that contains the data of a player's humanoid that just despawned. Server to client.
 * 
 * Structure:
 *  uint8       messageId     
 *  Char[18]    userId        
 */
@Message(MessageId.humanoidRemoved)
export class HumanoidRemoved extends BaseMessage 
{
    /**
     * @param userId The user-id of the player who's humanoid was just added.
     */
    constructor(public userId: string)
    {
        super();
    }

    serialize(): ArrayBuffer 
    {
        const bufferSize = 1 + USER_ID_LENGTH;
        const buffer = new ArrayBuffer(bufferSize);
        const bitStream = new BitStream(buffer);

        bitStream.writeUint8(this.messageId);
        bitStream.writeASCIIString(this.userId, USER_ID_LENGTH);

        return buffer;
    }

    static deserialize(buffer: ArrayBuffer): HumanoidRemoved
    {
        const bitStream = new BitStream(buffer);

        const messageId = bitStream.readUint8();
        const userId = bitStream.readASCIIString(USER_ID_LENGTH);

        const message = new HumanoidRemoved(userId);

        return message;
    }
}