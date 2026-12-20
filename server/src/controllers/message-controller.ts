import { RecognizedString, WebSocket } from "uWebSockets.js";
import { Player } from "./player-controller";
import { Server } from "../server";
import EventEmitter from "events";
import { BaseMessage } from "../../../common/src/network/messages/base-message";
import { UserData } from "../user/user-data";
import { parseMessage } from "../../../common/src/network/messages/parse-message";
import { FilterType } from "../../../common/src/types/filter-type";

/**
 * Handles sending, broadcasting, and receiving messages between players and the server.
 */
export class MessageController extends EventEmitter
{
    constructor(public server: Server) 
    { 
        super(); 

        server.on("message", (ws, msg) => 
        {
            this.handleMessage(ws, msg);
        });
    }

    /**
     * Sends a message to a specific player.
     * 
     * @param player The player to send the message to.
     * @param message The message to send.
     */
    sendMessage(player: Player, message: BaseMessage)
    {
        try 
        {
            player.websocket.send(message.serialize(), true);
        }
        catch(error)
        {
            console.error(`Failed to send Player message. \n Message-id: \t ${message.messageId}  \n Error: \t ${error} \n User-id: \t ${player.userData.userId} \n Display-name: \t ${player.userData.displayName}`);
        }
    }

    /**
     * Broadcasts a message to all set players.
     * 
     * @param message The message to be broadcasted.
     * @param filterPlayers The players that will be affcected by the filter.
     * @param filterType If the filter is "include," only the filtered players will be sent the message; if the filter is "exclude," all players that are not on the list will be the sent the message. 
     */
    broadcastMessage(message: BaseMessage, filterPlayers: Player[] = [], filterType: FilterType = FilterType.none)
    {
        const serializedMessage = message.serialize();

        let players = this.server.playerController.getPlayers();

        if (filterType === FilterType.include)
        {
            players = filterPlayers;
        }
        else if (filterType === FilterType.exlude)
        {
            players = players.filter(player => !filterPlayers.includes(player));
        }

        for (const player of players)
        {
            player.websocket.send(serializedMessage, true);
        }
    }

    private handleMessage(sender: WebSocket<UserData>, messageBuffer: ArrayBuffer) 
    {
        const player = this.server.playerController.getPlayerFromWebSocket(sender);

        let message: BaseMessage;

        if (player)
        {
            try
            {
                message = parseMessage(messageBuffer);

                this.emit(message.messageId, player, message);
            }
            catch(err)
            {
                console.log(err)
            }
        }
        else 
        {
            // no player found error
        }
        
    }
}