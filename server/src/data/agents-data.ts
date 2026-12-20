import { SpeciesId } from "../../../common/src/data/species-id";
import { BoidConfiguration } from "../../util/boids/BoidConfiguration";
import { BoidSimulationConfiguration } from "../../util/boids/BoidSimulationConfiguration";
import { Rect } from "../../../shared/util/Rect";
import { MAP_MAX_X, MAP_MAX_Y, MAP_MIN_X, MAP_MIN_Y } from "../../../common/src/const";

/**
 * Boid simulation settings shared by every agent species.
 */
const GLOBAL_BOIDS_SIMULATION_CONFIGUATION: BoidSimulationConfiguration = 
{
    /** Whether boids wrap around the map edges instead of turning away. */
    wrapBoids: true,

    /** The world bounds, covering the entire map. */
    mapBoundaries: new Rect(MAP_MIN_X, MAP_MIN_Y, MAP_MAX_X, MAP_MAX_Y),
}

/**
 * Describes how a single agent species is configured and spawned.
 */
export interface AgentData
{
    /** Display name of the agent species. */
    name: string;

    /** Whether this species should currently spawn new agents. */
    spawnEnabled: boolean;

    /** How often, in milliseconds, a spawn attempt runs for this species. */
    spawnTick: number;

    /** Maximum number of agents of this species that may ever be spawned. */
    maxTotalSpawns: number;

    /** Number of agents spawned when the simulation starts. */
    initialSpawnCount: number;

    /** Minimum number of agents spawned per spawn attempt. */
    minSpawnPerTick: number;

    /** Maximum number of agents spawned per spawn attempt. */
    maxSpawnPerTick: number;

    /** Per-species boid behavior settings. */
    boidConfiguation: BoidConfiguration;

    /** Boid simulation settings, such as world bounds and wrapping. */
    boidSimulationConfiguation: BoidSimulationConfiguration;
}

/**
 * Configuration for every agent species, keyed by agent name.
 */
export const Agents : { [agentName: string] : AgentData } = 
{
    krillion: 
    {
        name: "Krillion",
        spawnEnabled: true,
        spawnTick: 5000,
        initialSpawnCount: 100,
        maxTotalSpawns: 500,
        minSpawnPerTick: 1,
        maxSpawnPerTick: 2,

        boidSimulationConfiguation: GLOBAL_BOIDS_SIMULATION_CONFIGUATION,
        boidConfiguation: 
        {
            speciesId: SpeciesId.krillion,
            size: 10,
        },
    }
}