import { BitStream } from "bit-buffer";
import { USER_ID_LENGTH } from "../../../const";
import { BaseMessage } from "../base-message";
import { Message } from "../message-decorator";
import { MessageId } from "../message-id";

/**
 * Requests to eat a player. Client to the server. 
 * 
 * Structures:
 *  uin8        messageId
 *  char[20]    userId
 */
@Message(MessageId.eatPlayer)
export class EatPlayer extends BaseMessage
{
    /**
     * @param userId The user-id of the player to be eaten.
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

    static deserialize(buffer: ArrayBuffer): EatPlayer
    {
        const bitStream = new BitStream(buffer);
        const messageId = bitStream.readUint8();
        const userId = bitStream.readASCIIString(USER_ID_LENGTH);

        const message = new EatPlayer(userId);

        return message;
    }
}