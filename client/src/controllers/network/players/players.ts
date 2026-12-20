import { MessageId } from "../../../../../common/src/network/messages/message-id";
import { PlayerJoined } from "../../../../../common/src/network/messages/server-to-client/player-joined";
import { PlayerLeft } from "../../../../../common/src/network/messages/server-to-client/player-left";
import { Humanoid } from "../../../objects/humanoid";
import { NetworkController } from "../network-controller";
import { PlayerData } from "./player-data";

const SHOW_DEBUG = true;
//const SHOW_DEBUG = false;

/**
 * Tracks all players connected to the server.
 */
export class Players 
{
    /** A map of user-ids to their relative player data. */
    private playerMap = new Map<string, PlayerData>();

    /** Player data for the local player. */
    localPlayer: PlayerData;

    constructor(private networkController: NetworkController)
    {
        /** Player joined. */
        networkController.messages.on(MessageId.playerJoined, (playerJoinedMessage: PlayerJoined) => 
        {
            this.addPlayer(playerJoinedMessage.userId, playerJoinedMessage.displayName);

            if (SHOW_DEBUG)
            {
                console.log(`Player >>${playerJoinedMessage.displayName}<< (${playerJoinedMessage.userId}) joined the game.`);
            }
        });

        /** Player removed. */
        networkController.messages.on(MessageId.playerLeft, (playerLeftMessage: PlayerLeft) => 
        {
            const playerData = this.playerMap.get(playerLeftMessage.userId);

            if (playerData)
            {
                this.networkController.humanoids.removeHumanoid(playerData);
                this.playerMap.delete(playerLeftMessage.userId);

                if (SHOW_DEBUG)
                {
                    console.log(`Player >>${playerData.displayName}<< (${playerData.userId}) left the game.`);
                }
            }
        });

        /** Players data. This is the message that is sent to the player when it joins to inform which players are already in the server. */
        networkController.messages.on(MessageId.playersData, (playersDataMessage) => 
        {
            const players = playersDataMessage.getPlayersData();

            for (const player of players) 
            {
                /** The provided data is for the local player */
                if (player.localPlayer === true)
                {
                    const localPlayerData = 
                    {
                        userId: player.userId,
                        displayName: player.displayName,
                    }

                    this.localPlayer = localPlayerData;
                }
                /** The provided data is for another player. */
                else
                {
                    const playerData = this.addPlayer(player.userId, player.displayName);

                    if (player.hasHumanoid)
                    {
                        this.networkController.humanoids.createHumanoid(playerData);
                    }
                }
            }
        });
    }

    /**
     * Stores a new player's data.
     * 
     * @param userId 18 character unique identifier for the player.
     * @param displayName 20 character max display name.
     */
    private addPlayer(userId: string, displayName: string)
    {
        const playerData: PlayerData = 
        {
            userId: userId,
            displayName: displayName,
        }

        this.playerMap.set(playerData.userId, playerData);

        return playerData;
    }

    /**
     * @returns All players in the server (not including the localplayer).
     */
    getPlayers()
    {
        return Array.from(this.playerMap.values());
    }

    /**
     * @param userId Player's user-id.
     * 
     * @returns The player object assoitated with the specified user-id.
     */
    getPlayer(userId: string)
    {
        return this.playerMap.get(userId);
    }
}