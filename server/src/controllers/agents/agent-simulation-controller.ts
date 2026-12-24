import { Point } from "../../util/point";
import { Boid } from "../../../util/boids/Boid";
import { BoidSimulation } from "../../../util/boids/BoidSimulation";
import { Predator } from "../../../util/boids/Predator";
import { SyncAgentPositions } from "../../../../common/src/network/messages/server-to-client/sync-agent-positions";
import { Server } from "../../server";
import { Agent } from "./agent";
import { AgentController } from "./agent-controller";
import { GLOBAL_BOIDS_SIMULATION_CONFIGUATION } from "../../data/agents-data";

/** How many simulation ticks to run per second. */
const TICKS_PER_SECOND = 20;

/** Delay between simulation ticks, in milliseconds. */
const TICK_INTERVAL_MS = 1000 / TICKS_PER_SECOND;

/** Radius around a player that scares boids. */
const PLAYER_PREDATOR_RADIUS = 600;

/**
 * Runs the boid simulation for all active agents and syncs their positions to clients.
 */
export class AgentSimulationController
{
    /** The boid simulation used for all agents. */
    private readonly simulation: BoidSimulation;

    /** Boids keyed by agent id. */
    private readonly boidsByAgentId = new Map<number, Boid>();

    /** Timestamp of the last simulation tick. */
    private lastTickTime = Date.now();

    /**
     * @param server The game server instance.
     * @param agentController The controller that tracks active agents.
     */
    constructor(
        private readonly server: Server,
        private readonly agentController: AgentController)
    {
        this.simulation = new BoidSimulation(GLOBAL_BOIDS_SIMULATION_CONFIGUATION);

        setInterval(() =>
        {
            this.tick();
        }, TICK_INTERVAL_MS);
    }

    /**
     * Runs one simulation tick.
     */
    private tick(): void
    {
        const now = Date.now();
        const deltaTime = Math.min((now - this.lastTickTime) / 1000, 0.1);
        this.lastTickTime = now;

        this.syncSimulationAgents();

        const predators = this.getPredators();
        this.simulation.tick(deltaTime, [], predators);

        this.syncAgentPositions();
        this.broadcastAgentPositions();
    }

    /**
     * Gets predator points for the simulation (currently connected players).
     */
    private getPredators(): Predator[]
    {
        const predators: Predator[] = [];

        for (const player of this.server.playerController.getPlayers())
        {
            const humanoidData = player.humanoidData;

            if (!humanoidData)
            {
                continue;
            }

            predators.push({
                position: new Point(humanoidData.position.x, humanoidData.position.y),
                radius: PLAYER_PREDATOR_RADIUS,
            });
        }

        return predators;
    }

    /**
     * Adds/removes simulation boids so they match the active agents.
     */
    private syncSimulationAgents(): void
    {
        const agents = this.agentController.getAgents();

        for (const agent of agents)
        {
            if (this.boidsByAgentId.has(agent.agentId))
            {
                continue;
            }

            this.addBoidForAgent(agent);
        }

        for (const agentId of this.boidsByAgentId.keys())
        {
            const agent = this.agentController.getAgent(agentId);

            if (agent)
            {
                continue;
            }

            this.removeBoidForAgent(agentId);
        }
    }

    /**
     * Creates a simulation boid for an agent.
     *
     * @param agent The agent to create a boid for.
     */
    private addBoidForAgent(agent: Agent): void
    {
        const boid = this.simulation.addBoid(agent.agentData.boidConfiguation, new Point(agent.x, agent.y));
        this.boidsByAgentId.set(agent.agentId, boid);
    }

    /**
     * Removes the simulation boid for an agent.
     *
     * @param agentId The agent id.
     */
    private removeBoidForAgent(agentId: number): void
    {
        const boid = this.boidsByAgentId.get(agentId);

        if (!boid)
        {
            return;
        }

        this.simulation.removeBoid(boid);
        this.boidsByAgentId.delete(agentId);
    }

    /**
     * Copies simulated boid positions back to their agents.
     */
    private syncAgentPositions(): void
    {
        for (const agent of this.agentController.getAgents())
        {
            const boid = this.boidsByAgentId.get(agent.agentId);

            if (!boid)
            {
                continue;
            }

            agent.x = boid.position.x;
            agent.y = boid.position.y;
        }
    }

    /**
     * Broadcasts current agent positions to all clients.
     */
    private broadcastAgentPositions(): void
    {
        const agents = this.agentController.getAgents();

        if (agents.length === 0)
        {
            return;
        }

        const positions = agents.map((agent) =>
        {
            return {
                agentId: agent.agentId,
                x: Math.round(agent.x),
                y: Math.round(agent.y),
            };
        });

        const syncAgentPositionsMessage = new SyncAgentPositions(positions);
        this.server.messageController.broadcastMessage(syncAgentPositionsMessage);
    }
}
