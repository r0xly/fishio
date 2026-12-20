/**
 * Configuration used to create a boid.
 */
export interface BoidConfiguration
{
    /** If true, flees from predators within their radius. */
    avoidPredators?: boolean;

    /** Body radius in world units, used for separation and obstacle collision. */
    size: number;

    /** Which flock the boid belongs to. */
    speciesId: number;

    /** If true, steers away from boids of other species (separation only) instead of ignoring them. */
    avoidDifferentSpecies?: boolean;

    /** Maximum speed in units per second. */
    maxSpeed?: number;

    /** Minimum speed in units per second; prevents stalling. */
    minSpeed?: number;

    /** Maximum steering force per tick; lower values give wider, lazier turns. */
    maxForce?: number;

    /** How far the boid can see other boids, in world units. */
    perceptionRadius?: number;

    /** Total vision cone in radians. If omitted, the boid has 360 degree vision. */
    fieldOfView?: number;

    /** Weight of steering away from nearby neighbors. */
    separationWeight?: number;

    /** Weight of matching neighbors' heading. */
    alignmentWeight?: number;

    /** Weight of steering toward neighbors' center of mass. */
    cohesionWeight?: number;

}

/**
 * A boid configuration with every optional field resolved to a concrete value.
 */
export interface ResolvedBoidConfiguration
{
    /** Maximum speed in units per second. */
    maxSpeed: number;

    /** Minimum speed in units per second. */
    minSpeed: number;

    /** Maximum steering force per tick. */
    maxForce: number;

    /** How far the boid can see other boids, in world units. */
    perceptionRadius: number;

    /** Total vision cone in radians. */
    fieldOfView: number;

    /** Body radius in world units. */
    size: number;

    /** Which flock the boid belongs to. */
    speciesId: number;

    /** If true, steers away from boids of other species. */
    avoidDifferentSpecies: boolean;

    /** Weight of steering away from nearby neighbors. */
    separationWeight: number;

    /** Weight of matching neighbors' heading. */
    alignmentWeight: number;

    /** Weight of steering toward neighbors' center of mass. */
    cohesionWeight: number;

    /** If true, flees from predators within their radius. */
    avoidPredators: boolean;
}
