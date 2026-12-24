import { SpeciesId } from "../../../../common/src/data/species-id";
import { MessageId } from "../../../../common/src/network/messages/message-id";
import { RequestAgentData } from "../../../../common/src/network/messages/client-to-server/request-agent-data";
import { AgentAdded } from "../../../../common/src/network/messages/server-to-client/agent-added";
import { AgentRemoved } from "../../../../common/src/network/messages/server-to-client/agent-removed";
import { AgentsData } from "../../../../common/src/network/messages/server-to-client/agents-data";
import { AgentData } from "../../../../common/src/network/messages/server-to-client/agent-data";
import { Server } from "../../server";
import { Agent } from "./agent";

/**
 * Tracks all active agents and handles general agent data sync/messages.
 */
export class AgentController
{
    /** Active agents, keyed by their unique agent id. */
    private readonly agents = new Map<number, Agent>();

    /** Number of active agents for each species, keyed by species id. */
    private readonly speciesCounts = new Map<SpeciesId, number>();

    /**
     * @param server The game server instance.
     */
    constructor(private readonly server: Server)
    {
        this.server.playerController.on("PlayerJoined", (player) =>
        {
            const agents = this.getAgents().map((agent) =>
            {
                return {
                    agentId: agent.agentId,
                    speciesId: agent.agentData.boidConfiguation.speciesId,
                    x: agent.x,
                    y: agent.y,
                };
            });

            const agentsDataMessage = new AgentsData(agents);

            this.server.messageController.sendMessage(player, agentsDataMessage);
        });

        this.server.on(MessageId.requestAgentData, (player, message: RequestAgentData) =>
        {
            const agent = this.getAgent(message.agentId);

            if (!agent)
            {
                console.warn(`Player requested data for unknown agent id <${message.agentId}>.`);
                return;
            }

            const speciesId = agent.agentData.boidConfiguation.speciesId;
            const agentDataMessage = new AgentData(agent.agentId, speciesId, agent.x, agent.y);
            this.server.messageController.sendMessage(player, agentDataMessage);
        });
    }

    /**
     * Registers an agent in the AgentController.
     *
     * @param agent The agent to register.
     */
    addAgent(agent: Agent): void
    {
        if (this.agents.has(agent.agentId))
        {
            console.warn(`Agent id collision: an agent with ID <${agent.agentId}> is already registered. Agent was not added.`);
            return;
        }

        const speciesId = agent.agentData.boidConfiguation.speciesId;

        this.agents.set(agent.agentId, agent);
        this.speciesCounts.set(speciesId, this.getTotalSpeciesCount(speciesId) + 1);

        const agentAddedMessage = new AgentAdded(agent.agentId, speciesId, agent.x, agent.y);
        this.server.messageController.broadcastMessage(agentAddedMessage);
    }

    /**
     * Removes a registered agent by its id.
     *
     * @param agentId The id of the agent to remove.
     *
     * @returns The removed agent, or undefined if no agent had that id.
     */
    removeAgent(agentId: number): Agent | undefined
    {
        const agent = this.agents.get(agentId);

        if (!agent)
        {
            return undefined;
        }

        const speciesId = agent.agentData.boidConfiguation.speciesId;

        this.agents.delete(agentId);
        this.speciesCounts.set(speciesId, this.getTotalSpeciesCount(speciesId) - 1);

        const agentRemovedMessage = new AgentRemoved(agentId);
        this.server.messageController.broadcastMessage(agentRemovedMessage);

        return agent;
    }

    /**
     * Gets the number of active agents for a species.
     *
     * @param speciesId The species to count.
     *
     * @returns The number of active agents of the given species.
     */
    getTotalSpeciesCount(speciesId: SpeciesId): number
    {
        const speciesCount = this.speciesCounts.get(speciesId);

        if (speciesCount === undefined)
        {
            this.speciesCounts.set(speciesId, 0);
            return 0;
        }

        return speciesCount;
    }

    /**
     * Gets an active agent by its id.
     *
     * @param agentId The id of the agent to get.
     *
     * @returns The agent, or undefined if no agent has that id.
     */
    getAgent(agentId: number): Agent | undefined
    {
        return this.agents.get(agentId);
    }

    /**
     * Gets all active agents.
     *
     * @returns An array of all active agents.
     */
    getAgents(): Agent[]
    {
        return Array.from(this.agents.values());
    }


}
