import { Point } from "../../../shared/util/Point";

/**
 * A predator that boids can flee from.
 */
export interface Predator
{
    /** The predator's position. */
    position: Point;

    /** The radius within which boids flee from the predator. */
    radius: number;
}
