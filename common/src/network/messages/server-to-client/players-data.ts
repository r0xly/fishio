import { BitStream } from "bit-buffer";
import { MAX_DISPLAY_NAME_LENGTH, USER_ID_LENGTH } from "../../../const";
import { BaseMessage } from "../base-message";
import { Message } from "../message-decorator";
import { MessageId } from "../message-id";

/** Player data for each player stored in the Players message.  */
interface PlayerData
{
    /** Player's 20 character max display name. */
    displayName: string,

    /** Player's 18 character unique identifier. */
    userId: string,

    /** True if this is the data of the player recieving this message. */
    localPlayer: boolean,

    /** True if the player has a humanoi currently spawned. */
    hasHumanoid: boolean,
}

/**
 * A messsage containting the data of all players in the server. This is usually send when the player first joins the server. Server to client.
 * 
 * Structure:
 *  uint8       messageId
 *  uint16      entries
 *  char[18]    userId
 *  char[20]    displayName
 *  bool        localPlayer
 *  bool        hasHumanoid
 *  ...
 */
@Message(MessageId.playersData)
export class PlayersData extends BaseMessage
{
    /** A map of user-ids to its assotiated player data. */
    private playerDataMap: Record<string, PlayerData> = {};

    constructor()
    {
        super();
    }

    serialize(): ArrayBuffer
    {
        const entries = Object.values(this.playerDataMap);

        const bufferSize = 1 + 2 + entries.length * (USER_ID_LENGTH + MAX_DISPLAY_NAME_LENGTH + 1 + 1);
        const buffer = new ArrayBuffer(bufferSize);
        const bitStream = new BitStream(buffer);

        bitStream.writeUint8(this.messageId);
        bitStream.writeUint16(entries.length);

        for (const playerData of entries)
        {
            bitStream.writeASCIIString(playerData.userId, USER_ID_LENGTH);
            bitStream.writeASCIIString(playerData.displayName, MAX_DISPLAY_NAME_LENGTH);
            bitStream.writeBoolean(playerData.localPlayer);
            bitStream.writeBoolean(playerData.hasHumanoid);
        }

        return buffer;
    }

    static deserialize(buffer: ArrayBuffer): PlayersData
    {
        const bitStream = new BitStream(buffer); 
        const messageId = bitStream.readUint8();
        const entries = bitStream.readUint16();

        const message = new PlayersData();

        for (let i = 0; i < entries; i++)
        {
            const userId = bitStream.readASCIIString(USER_ID_LENGTH);
            const displayName = bitStream.readASCIIString(MAX_DISPLAY_NAME_LENGTH);
            const localPlayer = bitStream.readBoolean();
            const hasHumanoid = bitStream.readBoolean();

            message.addPlayerData(userId, displayName, hasHumanoid, localPlayer);
        }

        return message;
    }

    /**
     * Adds a player's data to the message.
     * 
     * @param userId The player's user-id.
     * @param displayName The player's display name.
     * @param hasHumanoid True if the player has a humanoid currently spawned.
     * @param localPlayer True if this is the player the message is being sent to.
     */
    addPlayerData(userId: string, displayName: string, hasHumanoid: boolean, localPlayer: boolean = false)
    {
        const playerData: PlayerData = 
        {
            displayName: displayName,
            userId: userId,
            localPlayer: localPlayer,
            hasHumanoid: hasHumanoid,
        }

        this.playerDataMap[userId] = playerData;
    }

    /**
     * @returns A list of player data objects. 
     */
    getPlayersData()
    {
        return Object.values(this.playerDataMap);
    }
}