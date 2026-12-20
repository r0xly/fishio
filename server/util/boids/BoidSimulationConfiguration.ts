import { Rect } from "../../../shared/util/Rect";

/**
 * Configuration for a boid simulation.
 */
export interface BoidSimulationConfiguration
{
    /** The world bounds the boids live in. */
    mapBoundaries: Rect;

    /** If true, boids wrap around the boundaries; otherwise they steer away from them. */
    wrapBoids: boolean;
}
