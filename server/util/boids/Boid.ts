import { Point } from "../../../shared/util/Point";
import { ResolvedBoidConfiguration } from "./BoidConfiguration";

/**
 * A single simulated boid.
 */
export class Boid
{
    /**
     * @param id The boid's unique identifier within the simulation.
     * @param config The boid's resolved configuration.
     * @param position The boid's position.
     * @param velocity The boid's velocity in units per second.
     * @param acceleration The boid's acceleration for the current update.
     */
    /** Slowly drifting heading used for smooth wander steering. */
    wanderAngle: number;

    constructor(
        public readonly id: number,
        public readonly config: ResolvedBoidConfiguration,
        public position: Point,
        public velocity: Point,
        public acceleration: Point = new Point(0, 0))
    {
        this.wanderAngle = Math.atan2(velocity.y, velocity.x);
    }
}
