import { DEFAULT_POINTS } from "../../../../common/src/const";
import { EatPlayer } from "../../../../common/src/network/messages/client-to-server/eat-player";
import { Respawn } from "../../../../common/src/network/messages/client-to-server/respawn";
import { MessageId } from "../../../../common/src/network/messages/message-id";
import { HumanoidAdded } from "../../../../common/src/network/messages/server-to-client/humanoid-added";
import { HumanoidRemoved } from "../../../../common/src/network/messages/server-to-client/humanoid-removed";
import { SyncHumanoids } from "../../../../common/src/network/messages/server-to-client/players-location";
import { Position } from "../../../../common/src/util/position";
import { Server } from "../../server";
import { Player } from "../player-controller";
import { HumanoidData } from "./humanoid-data";

/** The interval (in ms) in which the humanoid sync message is sent out. */
const HUMANOID_MESSAGE_UPDATE_RATE = 10;

/**
 * Manages humanoid spawning, despawning, and position synchronization for all players.
 */
export class HumanoidController 
{
    constructor(private server: Server)
    {
        server.messageController

        server.messageController.on(MessageId.setPlayerLocation, (player, playerLocationMessage) => 
        {
            if (player.humanoidData)
            {
                player.humanoidData.position.x = playerLocationMessage.xPosition;
                player.humanoidData.position.y = playerLocationMessage.yPosition;
                player.humanoidData.rotation = playerLocationMessage.rotation;
            }
        });

        server.messageController.on(MessageId.eatPlayer, (player: Player, eatPlayerMessage: EatPlayer) => 
        {
            const targetPlayer = this.server.playerController.getPlayer(eatPlayerMessage.userId);

            if (player.humanoidData && targetPlayer && targetPlayer.humanoidData && targetPlayer.humanoidData.points < player.humanoidData.points)
            {
                player.humanoidData.points += targetPlayer.humanoidData.points;
                this.despawnHumanoid(targetPlayer);
            }
        });

        server.messageController.on(MessageId.respawn, (player: Player, respawnMessage: Respawn) => 
        {
            this.spawnHumanoid(player);
        });

        /** Player position replication tick. */
        setInterval(() => 
        {
            const syncHumanoids = new SyncHumanoids();

            for (const player of this.server.playerController.getPlayers())
            {
                if (player.humanoidData)
                {
                    syncHumanoids.addHumanoidData(player.userData.userId, player.humanoidData.position.x, player.humanoidData.position.y, player.humanoidData.rotation, player.humanoidData.points);
                }
            }

            this.server.messageController.broadcastMessage(syncHumanoids);
        }, HUMANOID_MESSAGE_UPDATE_RATE);
    }

    /**
     * Spawns a new humanoid for a player. 
     * 
     * @param player 
     */
    spawnHumanoid(player: Player)
    {
        const humanoidAddedMessage = new HumanoidAdded(player.userData.userId);
        const humanoidData: HumanoidData =
        {
            position: new Position(0, 0),
            points: DEFAULT_POINTS,
            rotation: 0,
        }

        // Prevent humanoid duplication.
        if (player.humanoidData)
        {
            this.despawnHumanoid(player);
        }

        player.humanoidData = humanoidData;

        this.server.messageController.broadcastMessage(humanoidAddedMessage);
    }

    /**
     * Despawns a player's humanoid.
     * 
     * @param player 
     */
    despawnHumanoid(player: Player)
    {
        if (player.humanoidData)
        {
            const humanoidRemovedMessage = new HumanoidRemoved(player.userData.userId);

            player.humanoidData = undefined;
            this.server.messageController.broadcastMessage(humanoidRemovedMessage);
        }
    }
}