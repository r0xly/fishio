import { SpeciesId } from "../../../../common/src/data/species-id";
import { Agent } from "./agent";

/**
 * Tracks all active agents and species counts.
 */
export class AgentController
{
    /** Active agents, keyed by their unique agent id. */
    private readonly agents = new Map<number, Agent>();

    /** Number of active agents for each species, keyed by species id. */
    private readonly speciesCounts = new Map<SpeciesId, number>();

    /**
     * Registers an agent in the AgentController.
     *
     * @param agent The agent to register.
     */
    addAgent(agent: Agent): void
    {
        const speciesId = agent.agentData.boidConfiguation.speciesId;

        if (this.agents.has(agent.agentId))
        {
            console.warn(`Agent id collision: an agent with ID <${agent.agentId}> is already registered. Agent was not added.`);
        }
        else 
        {
            this.speciesCounts.set(speciesId, this.getTotalSpeciesCount(speciesId) + 1);
            this.agents.set(agent.agentId, agent);
        }
    }

    /**
     * Removes a registered agent by its id.
     *
     * @param agentId The id of the agent to remove.
     *
     * @returns The removed agent, or undefined if no agent had that id.
     */
    removeAgent(agentId: number)
    {
        const agent = this.agents.get(agentId);

        if (agent)
        {
            const speciesId = agent.agentData.boidConfiguation.speciesId;

            this.agents.delete(agentId);
            this.speciesCounts.set(speciesId, this.getTotalSpeciesCount(speciesId) - 1);
        }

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
        let speciesCount = this.speciesCounts.get(speciesId);

        if (speciesCount === undefined)
        {
            speciesCount = 0;
            this.speciesCounts.set(speciesId, speciesCount);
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
