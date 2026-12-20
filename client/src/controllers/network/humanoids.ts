import { MessageId } from "../../../../common/src/network/messages/message-id";
import { HumanoidAdded } from "../../../../common/src/network/messages/server-to-client/humanoid-added";
import { HumanoidRemoved } from "../../../../common/src/network/messages/server-to-client/humanoid-removed";
import { SyncHumanoids } from "../../../../common/src/network/messages/server-to-client/players-location";
import { Humanoid } from "../../objects/humanoid";
import { NetworkController } from "./network-controller";
import { PlayerData } from "./players/player-data";

/**
 * Manages the humanoid objects of all players in the server.
 */
export class Humanoids
{
    constructor(private networkController: NetworkController)
    {
        const playerController = networkController.game.playerController;
        const players = networkController.players;

        /** Humanoids sync. */
        networkController.messages.on(MessageId.syncHumanoids, (syncHumanoidsMessage: SyncHumanoids) => 
        {
            const humanoidDatas = syncHumanoidsMessage.getHumanoidData();

            for (const userId in humanoidDatas)
            {
                const playerData = networkController.players.getPlayer(userId);
                const humanoidData = humanoidDatas[userId];

                /** The updated data is for the local player. */
                if (players.localPlayer && players.localPlayer.userId == userId && playerController.humanoid)
                {
                    playerController.humanoid.setPoints(humanoidData.points);
                }
                /** The updated data is for another player in the server. */
                else if (playerData && playerData.humanoid)
                {
                    playerData.humanoid.position.x = humanoidData.position.x; 
                    playerData.humanoid.position.y = humanoidData.position.y;
                    playerData.humanoid.fish.rotation = humanoidData.rotation;
                    playerData.humanoid.setPoints(humanoidData.points);
                }
            }
        });

        /** Humanoid added. */
        networkController.messages.on(MessageId.humanoidAdded, (humanoidAddedMessage: HumanoidAdded) => 
        {
            const playerData = players.getPlayer(humanoidAddedMessage.userId);

            /** The humanoid being added is the local player's humanoid. */
            if (players.localPlayer && players.localPlayer.userId === humanoidAddedMessage.userId)
            {
                this.networkController.game.playerController.spawnPlayer();
            }
            /** The humanoid being added is another player's humanoid */
            else if (playerData)
            {
                this.createHumanoid(playerData);
            }
        });

        /** Humanoid removed. */
        networkController.messages.on(MessageId.humanoidRemoved, (humanoidRemovedMessage: HumanoidRemoved) => 
        {
            const playerData = players.getPlayer(humanoidRemovedMessage.userId);

            /** The humanoid being removed is the local player's humanoid. */
            if (players.localPlayer && players.localPlayer.userId === humanoidRemovedMessage.userId)
            {
                this.networkController.game.playerController.despawnPlayer(true);
            }
            /** The humanoid being removed is another player's humanoid. */
            else if (playerData && playerData.humanoid)
            {
                this.removeHumanoid(playerData);
            }

        });
    }

    /**
     * Creates a new humanoid object for a player.
     * 
     * @param playerData 
     */
    createHumanoid(playerData: PlayerData)
    {
        const humanoid = new Humanoid(playerData.displayName);

        // Prevents humanoid duplication.
        if (playerData.humanoid)
        {
            this.removeHumanoid(playerData);
        }

        playerData.humanoid = humanoid;
        this.networkController.game.workspace.addChild(humanoid);
    }

    /**
     * Removes a player's humanoid object.
     * 
     * @param playerData 
     */
    removeHumanoid(playerData: PlayerData)
    {
        const humanoid = playerData.humanoid;

        if (humanoid)
        {
            playerData.humanoid = undefined;
            humanoid.destroy();   
        }
    }
}