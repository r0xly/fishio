import { Ticker } from "pixi.js";
import { Game } from "../../game";
import { MessageId } from "../../../../common/src/network/messages/message-id";
import { SyncAgentPositions } from "../../../../common/src/network/messages/server-to-client/sync-agent-positions";
import { RequestAgentData } from "../../../../common/src/network/messages/client-to-server/request-agent-data";

/** How long to wait before requesting the same missing agent again, in milliseconds. */
const MISSING_AGENT_REQUEST_COOLDOWN_MS = 1000;

/**
 * Syncs agent positions from the server and requests data for missing agents.
 */
export class AgentSyncController
{
    /** Timestamps of the last data request for missing agent ids. */
    private readonly missingAgentRequestTimes = new Map<number, number>();

    /**
     * @param game The game instance.
     */
    constructor(private readonly game: Game)
    {
        game.networkController.messages.on(MessageId.syncAgentPositions, (message: SyncAgentPositions) =>
        {
            this.handleSyncAgentPositions(message);
        });

        game.pixi.ticker.add((ticker: Ticker) =>
        {
            this.update(ticker.deltaTime);
        });
    }

    /**
     * Handles an agent position sync message.
     *
     * @param message The sync message.
     */
    private handleSyncAgentPositions(message: SyncAgentPositions): void
    {
        const now = Date.now();

        for (const agentPosition of message.getAgentPositions())
        {
            const agent = this.game.agentController.getAgent(agentPosition.agentId);

            if (!agent)
            {
                console.warn(`Received position update for unknown agent id <${agentPosition.agentId}>. Requesting agent data from server.`);
                this.requestMissingAgentData(agentPosition.agentId, now);
                continue;
            }

            agent.setTarget(agentPosition.x, agentPosition.y);
            this.missingAgentRequestTimes.delete(agentPosition.agentId);
        }
    }

    /**
     * Interpolates all agents toward their target positions.
     *
     * @param deltaTime Frame delta in frames.
     */
    private update(deltaTime: number): void
    {
        for (const agent of this.game.agentController.getAgents())
        {
            agent.updatePosition(deltaTime);
        }
    }

    /**
     * Requests agent data from the server if the missing-agent request is not on cooldown.
     *
     * @param agentId The missing agent id.
     * @param now The current timestamp in milliseconds.
     */
    private requestMissingAgentData(agentId: number, now: number): void
    {
        const lastRequestTime = this.missingAgentRequestTimes.get(agentId);

        if (lastRequestTime !== undefined && now - lastRequestTime < MISSING_AGENT_REQUEST_COOLDOWN_MS)
        {
            return;
        }

        this.missingAgentRequestTimes.set(agentId, now);
        this.game.networkController.messages.sendMessage(new RequestAgentData(agentId));
    }
}
