import { AgentData } from "../../data/agents-data";

/**
 * A spawned server-side agent, such as a krill or fish controlled by the simulation.
 */
export class Agent 
{
    /** The next unique id to assign to a created agent. */
    private static nextAgentId: number = 0;

    /** The agent's unique identifier. */
    readonly agentId: number;

    /** The configuration data for this agent's species. */
    agentData: AgentData;

    /** The agent's world X position. */
    x: number;

    /** The agent's world Y position. */
    y: number;

    /**
     * @param agentData The configuration data for this agent's species.
     * @param x The initial world X position.
     * @param y The initial world Y position.
     */
    constructor(agentData: AgentData, x: number = 0, y: number = 0)
    {
        this.agentId = Agent.nextAgentId++;
        this.agentData = agentData;
        this.x = x;
        this.y = y;
    }
}
