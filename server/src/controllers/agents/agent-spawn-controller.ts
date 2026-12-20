import { setTimeout } from "timers/promises";
import { MAP_MAX_X, MAP_MAX_Y, MAP_MIN_X, MAP_MIN_Y } from "../../../../common/src/const";
import { AgentDespawned } from "../../../../common/src/network/messages/server-to-client/agent-despawned";
import { AgentSpawned } from "../../../../common/src/network/messages/server-to-client/agent-spawned";
import { AgentsData as AgentsDataMessage } from "../../../../common/src/network/messages/server-to-client/agents-data";
import { randomInt } from "../../../../common/src/util/random";
import { AgentData, Agents } from "../../data/agents-data";
import { Server } from "../../server";
import { Agent } from "./agent";
import { AgentController } from "./agent-controller";

/**
 * Handles spawning, despawning broadcasts, and agent sync for each configured species.
 */
export class AgentSpawnController 
{
    /**
     * @param server The game server instance.
     * @param agentController The controller used to track spawned agents.
     */
    constructor(
        private readonly server: Server,
        private readonly agentController: AgentController)
    {
        this.server.playerController.on("PlayerJoined", (player) =>
        {
            const agents = this.agentController.getAgents().map((agent) =>
            {
                return {
                    agentId: agent.agentId,
                    speciesId: agent.agentData.boidConfiguation.speciesId,
                    x: agent.x,
                    y: agent.y,
                };
            });

            this.server.messageController.sendMessage(player, new AgentsDataMessage(agents));
        });

        for (const agentData of Object.values(Agents))
        {
            this.startAgentSpawnLoop(agentData);
        }
    }

    /**
     * Spawns an agent, registers it, and broadcasts the spawn to clients.
     *
     * @param agentData The species configuration to spawn.
     * @param x The world X position to spawn the agent at.
     * @param y The world Y position to spawn the agent at.
     */
    spawnAgent(agentData: AgentData, x: number, y: number): void
    {
        const agent = new Agent(agentData, x, y);

        this.agentController.addAgent(agent);

        const speciesId = agent.agentData.boidConfiguation.speciesId;
        this.server.messageController.broadcastMessage(new AgentSpawned(agent.agentId, speciesId, agent.x, agent.y));
    }

    /**
     * Despawns an agent and broadcasts the despawn to clients.
     *
     * @param agentId The id of the agent to despawn.
     */
    despawnAgent(agentId: number): void
    {
        const agent = this.agentController.removeAgent(agentId);

        if (agent)
        {
            this.server.messageController.broadcastMessage(new AgentDespawned(agentId));
        }
    }

    /**
     * Starts the initial and periodic spawn loop for a single agent species.
     *
     * @param agentData The species configuration to spawn.
     */
    private async startAgentSpawnLoop(agentData: AgentData): Promise<void>
    {
        const speciesId = agentData.boidConfiguation.speciesId;

        // Spawn the initial population for this species.
        if (agentData.spawnEnabled)
        {
            for (let agentCount = 0; agentCount < agentData.initialSpawnCount; agentCount++)
            {
                if (this.agentController.getTotalSpeciesCount(speciesId) >= agentData.maxTotalSpawns)
                {
                    break;
                }

                this.spawnAgentAtRandomPosition(agentData);
            }
        }

        // Periodically spawn agents while spawning is enabled, topping the species up to its max.
        while (true)
        {
            await setTimeout(agentData.spawnTick);

            const currentSpeciesCount = this.agentController.getTotalSpeciesCount(speciesId);
            const remainingSpawnCount = agentData.maxTotalSpawns - currentSpeciesCount;

            if (!agentData.spawnEnabled || remainingSpawnCount <= 0)
            {
                continue;
            }

            const spawnCount = Math.min(
                remainingSpawnCount,
                randomInt(agentData.minSpawnPerTick, agentData.maxSpawnPerTick)
            );

            for (let spawnIndex = 0; spawnIndex < spawnCount; spawnIndex++)
            {
                this.spawnAgentAtRandomPosition(agentData);
            }
        }
    }

    /**
     * Spawns one agent at a random position within the map bounds.
     *
     * @param agentData The species configuration to spawn.
     */
    private spawnAgentAtRandomPosition(agentData: AgentData): void
    {
        const spawnPositionX = randomInt(MAP_MIN_X, MAP_MAX_X);
        const spawnPositionY = randomInt(MAP_MIN_Y, MAP_MAX_Y);

        this.spawnAgent(agentData, spawnPositionX, spawnPositionY);
    }
}
