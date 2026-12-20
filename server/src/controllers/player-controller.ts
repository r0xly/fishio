import { Server } from "../server";
import { WebSocket } from "uWebSockets.js";
import EventEmitter from "events";
import { UserData } from "../user/user-data";
import { PlayerJoined } from "../../../common/src/network/messages/server-to-client/player-joined";
import { FilterType } from "../../../common/src/types/filter-type";
import { PlayerLeft } from "../../../common/src/network/messages/server-to-client/player-left";
import { PlayersData } from "../../../common/src/network/messages/server-to-client/players-data";
import { HumanoidData } from "./humanoid/humanoid-data";
import { Position } from "../../../common/src/util/position";
import { DEFAULT_POINTS } from "../../../common/src/const";

const SHOW_DEBUG = true;
//const SHOW_DEBUG = false;

/** Represents a connected player and their associated data. */
export interface Player
{
    websocket: WebSocket<UserData>,
    humanoidData?: HumanoidData,
    userData: UserData,
}

export declare interface PlayerController               
{
    on(event: "PlayerJoined", listener: (player: Player) => void);
    on(event: "PlayerLeft", listener: (player: Player) => void);

    on(event: string, listener: Function): this;
}

/**
 * Manages connected players, handling join and leave events.
 */
export class PlayerController extends EventEmitter
{
    /** A map of user ids to ther assoitated player object */
    private playersMap = new Map<string, Player>();

    constructor(private server: Server)
    {
        super();

        server.on("open", (websocket) => 
        {
            /** 
             * Player registration 
             */

            const userData = websocket.getUserData();
            const player: Player =
            {
                websocket: websocket,
                userData: userData,
                humanoidData: 
                {
                    points: DEFAULT_POINTS,
                    position: new Position(0,0),
                    rotation: 0,
                }
            }


            /** A message for notifying all other players this player has joined.  */
            const playerJoinedMessage = new PlayerJoined(userData.userId, userData.displayName);

            /** A message to give the new player information about all players who are currently in the server.  */
            const playersDataMessage = new PlayersData();

            for (const player of this.getPlayers())
            {
                const userData = player.websocket.getUserData();
                playersDataMessage.addPlayerData(userData.userId, userData.displayName, player.humanoidData !== undefined);
            }
            
            playersDataMessage.addPlayerData(player.userData.userId, player.userData.displayName, false, true);

            if (SHOW_DEBUG) 
            {
                console.log(`New player added. User-id: ${userData.userId}; Display-name: ${userData.displayName}`);
            } 

            this.server.messageController.broadcastMessage(playerJoinedMessage, [player], FilterType.exlude);
            this.server.messageController.sendMessage(player, playersDataMessage);
            this.playersMap.set(userData.userId, player);
            this.emit("PlayerJoined", player);
            this.server.humanoidController.spawnHumanoid(player);
        });

        server.on("close", (websocket) => 
        {
            const userData = websocket.getUserData();
            const player = this.playersMap.get(userData.userId);

            if (player) 
            {
                const playerLeft = new PlayerLeft(userData.userId);

                this.playersMap.delete(userData.userId);
                this.emit("PlayerLeft", player);
                this.server.messageController.broadcastMessage(playerLeft);

                if (SHOW_DEBUG) 
                {
                    console.log(`Player left. User-id: ${userData.userId}; Display-name: ${userData.displayName}`);
                }
            }
        });
    }


    /** Returns an array of all connected players. */
    getPlayers()
    {
        return [...this.playersMap.values()];
    }

    /** Returns the player with the given user id, or undefined if not found. */
    getPlayer(userId: string)
    {
        return this.playersMap.get(userId);
    }

    /** Returns the player associated with the given websocket, or undefined if not found. */
    getPlayerFromWebSocket(websocket: WebSocket<UserData>)
    {
        return this.playersMap.get(websocket.getUserData().userId);
    }
}