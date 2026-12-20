import { Point } from "../../../shared/util/Point";
import { Rect } from "../../../shared/util/Rect";
import { Boid } from "./Boid";
import { BoidConfiguration, ResolvedBoidConfiguration } from "./BoidConfiguration";
import { BoidSimulationConfiguration } from "./BoidSimulationConfiguration";
import { Predator } from "./Predator";

/** Default maximum speed in units per second. */
const DEFAULT_MAX_SPEED = 200;

/** Default minimum speed in units per second. */
const DEFAULT_MIN_SPEED = 80;

/** Default maximum steering force per tick. */
const DEFAULT_MAX_FORCE = 100;

/** Default perception radius in world units. */
const DEFAULT_PERCEPTION_RADIUS = 150;

/** Default separation weight. */
const DEFAULT_SEPARATION_WEIGHT = 1.5;

/** Default alignment weight. */
const DEFAULT_ALIGNMENT_WEIGHT = 1;

/** Default cohesion weight. */
const DEFAULT_COHESION_WEIGHT = 0.8;

/** Default field of view in radians; a full circle means 360 degree vision. */
const DEFAULT_FIELD_OF_VIEW = Math.PI * 2;

/** Distance from an edge where boids start turning back. Ignored when wrapping. */
const BOUNDARY_MARGIN = 50;

/** Steering strength away from map edges. Ignored when wrapping. */
const BOUNDARY_TURN_FORCE = 1;

/**
 * Simulates a flock of boids using force-based steering.
 */
export class BoidSimulation
{
    /** The boids in the simulation, keyed by id. */
    private readonly boids = new Map<number, Boid>();

    /** The id that will be assigned to the next boid. */
    private nextBoidId = 0;

    /**
     * @param simulationConfiguration The simulation's configuration.
     * @param random A random number generator returning values between 0 and 1.
     */
    constructor(
        private readonly simulationConfiguration: BoidSimulationConfiguration,
        private readonly random: () => number = Math.random)
    {

    }

    /**
     * Creates and adds a boid to the simulation.
     *
     * @param boidConfiguration The boid's configuration.
     * @param position The position to place the boid at.
     *
     * @returns The newly created boid.
     */
    addBoid(boidConfiguration: BoidConfiguration, position: Point): Boid
    {
        const resolvedConfiguration: ResolvedBoidConfiguration =
        {
            maxSpeed: boidConfiguration.maxSpeed ?? DEFAULT_MAX_SPEED,
            minSpeed: boidConfiguration.minSpeed ?? DEFAULT_MIN_SPEED,
            maxForce: boidConfiguration.maxForce ?? DEFAULT_MAX_FORCE,
            perceptionRadius: boidConfiguration.perceptionRadius ?? DEFAULT_PERCEPTION_RADIUS,
            fieldOfView: boidConfiguration.fieldOfView ?? DEFAULT_FIELD_OF_VIEW,
            size: boidConfiguration.size,
            speciesId: boidConfiguration.speciesId,
            avoidDifferentSpecies: boidConfiguration.avoidDifferentSpecies,
            separationWeight: boidConfiguration.separationWeight ?? DEFAULT_SEPARATION_WEIGHT,
            alignmentWeight: boidConfiguration.alignmentWeight ?? DEFAULT_ALIGNMENT_WEIGHT,
            cohesionWeight: boidConfiguration.cohesionWeight ?? DEFAULT_COHESION_WEIGHT,
            avoidPredators: boidConfiguration.avoidPredators,
        };

        const initialAngle = this.random() * Math.PI * 2;
        const initialSpeed = resolvedConfiguration.minSpeed
            + this.random() * (resolvedConfiguration.maxSpeed - resolvedConfiguration.minSpeed);

        const boid = new Boid(
            this.nextBoidId++,
            resolvedConfiguration,
            new Point(position.x, position.y),
            new Point(Math.cos(initialAngle) * initialSpeed, Math.sin(initialAngle) * initialSpeed));

        this.boids.set(boid.id, boid);

        return boid;
    }

    /**
     * Removes a boid from the simulation.
     *
     * @param boid The boid to remove.
     */
    removeBoid(boid: Boid): void
    {
        this.boids.delete(boid.id);
    }

    /**
     * Advances the simulation.
     *
     * @param deltaTime The elapsed time in seconds.
     * @param obstacles Rectangles the boids should avoid.
     * @param predators Predators the boids may flee from.
     */
    tick(deltaTime: number, obstacles: Rect[], predators: Predator[]): void
    {
        for (const boid of this.boids.values())
        {
            this.updateBoid(boid, deltaTime, obstacles, predators);
        }
    }

    /**
     * Updates a single boid.
     */
    private updateBoid(boid: Boid, deltaTime: number, obstacles: Rect[], predators: Predator[]): void
    {
        const neighbors = this.findNeighbors(boid);
        const sameSpeciesNeighbors: Boid[] = [];
        const separationNeighbors: Boid[] = [];

        for (const neighbor of neighbors)
        {
            if (neighbor.config.speciesId === boid.config.speciesId)
            {
                sameSpeciesNeighbors.push(neighbor);
                separationNeighbors.push(neighbor);
            }
            else if (boid.config.avoidDifferentSpecies)
            {
                separationNeighbors.push(neighbor);
            }
        }

        const separationForce = this.calculateSeparationForce(boid, separationNeighbors);
        const alignmentForce = this.calculateAlignmentForce(boid, sameSpeciesNeighbors);
        const cohesionForce = this.calculateCohesionForce(boid, sameSpeciesNeighbors);

        this.addForce(boid, separationForce, boid.config.separationWeight);
        this.addForce(boid, alignmentForce, boid.config.alignmentWeight);
        this.addForce(boid, cohesionForce, boid.config.cohesionWeight);

        if (boid.config.avoidPredators)
        {
            const predatorFleeForce = this.calculatePredatorFleeForce(boid, predators);

            this.addForce(boid, predatorFleeForce, 1);
        }

        const obstacleAvoidanceForce = this.calculateObstacleAvoidanceForce(boid, obstacles);

        this.addForce(boid, obstacleAvoidanceForce, 1);

        if (!this.simulationConfiguration.wrapBoids)
        {
            this.applyBoundarySteering(boid);
        }

        this.limitAcceleration(boid);
        this.integrate(boid, deltaTime);

        if (this.simulationConfiguration.wrapBoids)
        {
            this.wrapPosition(boid);
        }

        boid.acceleration.x = 0;
        boid.acceleration.y = 0;
    }

    /**
     * Finds all boids within the given boid's perception radius and field of view.
     */
    private findNeighbors(boid: Boid): Boid[]
    {
        const neighbors: Boid[] = [];
        const perceptionRadiusSquared = boid.config.perceptionRadius * boid.config.perceptionRadius;

        for (const neighbor of this.boids.values())
        {
            if (neighbor.id === boid.id)
            {
                continue;
            }

            const displacement = this.getShortestDisplacement(boid.position, neighbor.position);
            const distanceSquared = displacement.x * displacement.x + displacement.y * displacement.y;

            if (distanceSquared > perceptionRadiusSquared)
            {
                continue;
            }

            if (!this.isInsideFieldOfView(boid, displacement))
            {
                continue;
            }

            neighbors.push(neighbor);
        }

        return neighbors;
    }

    /**
     * @returns Whether the displacement is inside the boid's vision cone.
     */
    private isInsideFieldOfView(boid: Boid, displacement: Point): boolean
    {
        if (boid.config.fieldOfView >= Math.PI * 2)
        {
            return true;
        }

        const velocityMagnitude = Math.sqrt(
            boid.velocity.x * boid.velocity.x + boid.velocity.y * boid.velocity.y);
        const distance = Math.sqrt(
            displacement.x * displacement.x + displacement.y * displacement.y);

        if (velocityMagnitude === 0 || distance === 0)
        {
            return true;
        }

        const dotProduct = displacement.x * boid.velocity.x + displacement.y * boid.velocity.y;
        const angle = Math.acos(
            Math.max(-1, Math.min(1, dotProduct / (distance * velocityMagnitude))));

        return angle <= boid.config.fieldOfView / 2;
    }

    /**
     * Calculates the shortest displacement between two points, wrapping around the map when enabled.
     */
    private getShortestDisplacement(from: Point, to: Point): Point
    {
        let x = to.x - from.x;
        let y = to.y - from.y;

        if (this.simulationConfiguration.wrapBoids)
        {
            const boundaries = this.simulationConfiguration.mapBoundaries;

            if (x > boundaries.width / 2)
            {
                x -= boundaries.width;
            }
            else if (x < -boundaries.width / 2)
            {
                x += boundaries.width;
            }

            if (y > boundaries.height / 2)
            {
                y -= boundaries.height;
            }
            else if (y < -boundaries.height / 2)
            {
                y += boundaries.height;
            }
        }

        return new Point(x, y);
    }

    /**
     * Calculates the separation steering force away from the given neighbors.
     */
    private calculateSeparationForce(boid: Boid, neighbors: Boid[]): Point
    {
        let separationX = 0;
        let separationY = 0;

        for (const neighbor of neighbors)
        {
            const awayFromNeighbor = this.getShortestDisplacement(neighbor.position, boid.position);
            const distance = Math.sqrt(
                awayFromNeighbor.x * awayFromNeighbor.x + awayFromNeighbor.y * awayFromNeighbor.y);

            if (distance === 0)
            {
                continue;
            }

            const surfaceDistance = distance - boid.config.size - neighbor.config.size;
            const distanceWeight = 1 / Math.max(surfaceDistance, 1);

            separationX += (awayFromNeighbor.x / distance) * distanceWeight;
            separationY += (awayFromNeighbor.y / distance) * distanceWeight;
        }

        return this.steerTowards(boid, separationX, separationY);
    }

    /**
     * Calculates the alignment steering force toward the average neighbor heading.
     */
    private calculateAlignmentForce(boid: Boid, neighbors: Boid[]): Point
    {
        if (neighbors.length === 0)
        {
            return new Point(0, 0);
        }

        let averageVelocityX = 0;
        let averageVelocityY = 0;

        for (const neighbor of neighbors)
        {
            averageVelocityX += neighbor.velocity.x;
            averageVelocityY += neighbor.velocity.y;
        }

        averageVelocityX /= neighbors.length;
        averageVelocityY /= neighbors.length;

        return this.steerTowards(boid, averageVelocityX, averageVelocityY);
    }

    /**
     * Calculates the cohesion steering force toward the neighbors' center of mass.
     */
    private calculateCohesionForce(boid: Boid, neighbors: Boid[]): Point
    {
        if (neighbors.length === 0)
        {
            return new Point(0, 0);
        }

        let centerX = 0;
        let centerY = 0;

        for (const neighbor of neighbors)
        {
            const displacement = this.getShortestDisplacement(boid.position, neighbor.position);

            centerX += displacement.x;
            centerY += displacement.y;
        }

        centerX /= neighbors.length;
        centerY /= neighbors.length;

        return this.steerTowards(boid, centerX, centerY);
    }

    /**
     * Calculates the flee steering force away from every predator that contains the boid.
     */
    private calculatePredatorFleeForce(boid: Boid, predators: Predator[]): Point
    {
        let fleeX = 0;
        let fleeY = 0;

        for (const predator of predators)
        {
            const awayFromPredator = this.getShortestDisplacement(predator.position, boid.position);
            const distance = Math.sqrt(
                awayFromPredator.x * awayFromPredator.x + awayFromPredator.y * awayFromPredator.y);

            if (distance > predator.radius)
            {
                continue;
            }

            if (distance === 0)
            {
                fleeX += boid.config.maxSpeed;

                continue;
            }

            const desiredVelocityX = (awayFromPredator.x / distance) * boid.config.maxSpeed;
            const desiredVelocityY = (awayFromPredator.y / distance) * boid.config.maxSpeed;

            fleeX += desiredVelocityX - boid.velocity.x;
            fleeY += desiredVelocityY - boid.velocity.y;
        }

        return new Point(fleeX, fleeY);
    }

    /**
     * Calculates the steering force away from nearby obstacles.
     */
    private calculateObstacleAvoidanceForce(boid: Boid, obstacles: Rect[]): Point
    {
        let avoidanceX = 0;
        let avoidanceY = 0;

        for (const obstacle of obstacles)
        {
            const left = obstacle.left;
            const top = obstacle.top;
            const right = obstacle.right;
            const bottom = obstacle.bottom;

            const closestX = Math.max(left, Math.min(boid.position.x, right));
            const closestY = Math.max(top, Math.min(boid.position.y, bottom));

            let awayX = boid.position.x - closestX;
            let awayY = boid.position.y - closestY;
            let distance = Math.sqrt(awayX * awayX + awayY * awayY);

            if (distance === 0)
            {
                const distanceToLeft = boid.position.x - left;
                const distanceToRight = right - boid.position.x;
                const distanceToTop = boid.position.y - top;
                const distanceToBottom = bottom - boid.position.y;
                const nearestEdgeDistance = Math.min(
                    distanceToLeft,
                    distanceToRight,
                    distanceToTop,
                    distanceToBottom);

                if (nearestEdgeDistance === distanceToLeft)
                {
                    awayX = -1;
                    awayY = 0;
                }
                else if (nearestEdgeDistance === distanceToRight)
                {
                    awayX = 1;
                    awayY = 0;
                }
                else if (nearestEdgeDistance === distanceToTop)
                {
                    awayX = 0;
                    awayY = -1;
                }
                else
                {
                    awayX = 0;
                    awayY = 1;
                }

                distance = 1;
            }

            const effectiveDistance = distance - boid.config.size;

            if (effectiveDistance > boid.config.perceptionRadius)
            {
                continue;
            }

            const desiredVelocityX = (awayX / distance) * boid.config.maxSpeed;
            const desiredVelocityY = (awayY / distance) * boid.config.maxSpeed;

            avoidanceX += desiredVelocityX - boid.velocity.x;
            avoidanceY += desiredVelocityY - boid.velocity.y;
        }

        return new Point(avoidanceX, avoidanceY);
    }

    /**
     * Adds a steering force to the boid's acceleration, scaled by the given weight.
     */
    private addForce(boid: Boid, force: Point, weight: number): void
    {
        boid.acceleration.x += force.x * weight;
        boid.acceleration.y += force.y * weight;
    }

    /**
     * Converts a direction into a steering force toward that direction.
     */
    private steerTowards(boid: Boid, directionX: number, directionY: number): Point
    {
        const magnitude = Math.sqrt(directionX * directionX + directionY * directionY);

        if (magnitude === 0)
        {
            return new Point(0, 0);
        }

        const desiredVelocityX = (directionX / magnitude) * boid.config.maxSpeed;
        const desiredVelocityY = (directionY / magnitude) * boid.config.maxSpeed;

        return new Point(
            desiredVelocityX - boid.velocity.x,
            desiredVelocityY - boid.velocity.y);
    }

    /**
     * Adds boundary steering when the boid is within the boundary margin.
     */
    private applyBoundarySteering(boid: Boid): void
    {
        const boundaries = this.simulationConfiguration.mapBoundaries;
        const left = boundaries.left;
        const top = boundaries.top;
        const right = boundaries.right;
        const bottom = boundaries.bottom;

        if (boid.position.x - left < BOUNDARY_MARGIN)
        {
            boid.acceleration.x += BOUNDARY_TURN_FORCE;
        }

        if (right - boid.position.x < BOUNDARY_MARGIN)
        {
            boid.acceleration.x -= BOUNDARY_TURN_FORCE;
        }

        if (boid.position.y - top < BOUNDARY_MARGIN)
        {
            boid.acceleration.y += BOUNDARY_TURN_FORCE;
        }

        if (bottom - boid.position.y < BOUNDARY_MARGIN)
        {
            boid.acceleration.y -= BOUNDARY_TURN_FORCE;
        }
    }

    /**
     * Clamps the boid's acceleration to its maximum steering force.
     */
    private limitAcceleration(boid: Boid): void
    {
        const magnitude = Math.sqrt(
            boid.acceleration.x * boid.acceleration.x + boid.acceleration.y * boid.acceleration.y);

        if (magnitude > boid.config.maxForce)
        {
            const scale = boid.config.maxForce / magnitude;

            boid.acceleration.x *= scale;
            boid.acceleration.y *= scale;
        }
    }

    /**
     * Integrates the boid's velocity and position.
     */
    private integrate(boid: Boid, deltaTime: number): void
    {
        boid.velocity.x += boid.acceleration.x * deltaTime;
        boid.velocity.y += boid.acceleration.y * deltaTime;

        const speed = Math.sqrt(
            boid.velocity.x * boid.velocity.x + boid.velocity.y * boid.velocity.y);

        if (speed > boid.config.maxSpeed)
        {
            const scale = boid.config.maxSpeed / speed;

            boid.velocity.x *= scale;
            boid.velocity.y *= scale;
        }
        else if (speed < boid.config.minSpeed)
        {
            if (speed > 0)
            {
                const scale = boid.config.minSpeed / speed;

                boid.velocity.x *= scale;
                boid.velocity.y *= scale;
            }
            else
            {
                boid.velocity.x = boid.config.minSpeed;
                boid.velocity.y = 0;
            }
        }

        boid.position.x += boid.velocity.x * deltaTime;
        boid.position.y += boid.velocity.y * deltaTime;
    }

    /**
     * Wraps the boid's position within the map boundaries.
     */
    private wrapPosition(boid: Boid): void
    {
        const boundaries = this.simulationConfiguration.mapBoundaries;

        boid.position.x = this.wrapCoordinate(
            boid.position.x,
            boundaries.left,
            boundaries.width);
        boid.position.y = this.wrapCoordinate(
            boid.position.y,
            boundaries.top,
            boundaries.height);
    }

    /**
     * Wraps a coordinate within a range starting at the given minimum.
     */
    private wrapCoordinate(value: number, minimum: number, size: number): number
    {
        if (size <= 0)
        {
            return value;
        }

        return minimum + (((value - minimum) % size) + size) % size;
    }
}
