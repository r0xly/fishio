import { BitStream } from "bit-buffer";
import { MAX_DISPLAY_NAME_LENGTH, USER_ID_LENGTH } from "../../../const";
import { BaseMessage } from "../base-message";
import { Message } from "../message-decorator";
import { MessageId } from "../message-id";

/**
 * A message that contains the data of a player who just joined the server. Server to client.
 * 
 * Structure:
 *  uint8       messageId     
 *  char[18]    userId    
 *  char[20]    displayName  
 */
@Message(MessageId.playerJoined)
export class PlayerJoined extends BaseMessage 
{
    /**
     * @param userId        The user-id of the player that just joined.
     * @param displayname   The display name of the player that just joined.
     */
    constructor(public userId: string, public displayName: string)
    {
        super();
    }

    serialize(): ArrayBuffer 
    {
        const bufferSize = 1 + USER_ID_LENGTH + MAX_DISPLAY_NAME_LENGTH;
        const buffer = new ArrayBuffer(bufferSize);
        const bitStream = new BitStream(buffer);

        bitStream.writeUint8(this.messageId);
        bitStream.writeASCIIString(this.userId, USER_ID_LENGTH);
        bitStream.writeASCIIString(this.displayName, MAX_DISPLAY_NAME_LENGTH);

        return buffer;
    }

    static deserialize(buffer: ArrayBuffer): PlayerJoined 
    {
        const bitStream = new BitStream(buffer);

        const messageId = bitStream.readUint8();
        const userId = bitStream.readASCIIString(USER_ID_LENGTH);
        const displayName = bitStream.readASCIIString(MAX_DISPLAY_NAME_LENGTH);

        const message = new PlayerJoined(userId, displayName);

        return message;
    }
}