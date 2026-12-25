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

/** Default body radius in world units. */
const DEFAULT_SIZE = 50;

/** Default perception radius in world units. */
const DEFAULT_PERCEPTION_RADIUS = 260;

/** Default separation weight. */
const DEFAULT_SEPARATION_WEIGHT = 3.4;

/** Default alignment weight. */
const DEFAULT_ALIGNMENT_WEIGHT = 1.6;

/** Default cohesion weight. */
const DEFAULT_COHESION_WEIGHT = 3.4;

/** Default wander steering strength. */
const DEFAULT_WANDER_STRENGTH = 0.45;

/** Default predator flee steering strength. */
const DEFAULT_PREDATOR_FLEE_WEIGHT = 8;

/** How much acceleration is allowed while fleeing a predator. */
const FLEE_MAX_FORCE_MULTIPLIER = 3;

/** How much top speed is allowed while fleeing a predator. */
const FLEE_MAX_SPEED_MULTIPLIER = 1.5;

/** How much flocking forces are damped while fleeing a predator. */
const FLEE_FLOCK_DAMPING = 0.9;

/** Minimum update stride for chunks near a predator (every tick). */
const NEAR_CHUNK_STRIDE = 1;

/** Update stride for mid-distance chunks. */
const MID_CHUNK_STRIDE = 2;

/** Update stride for far chunks. */
const FAR_CHUNK_STRIDE = 3;

/** Update stride for very distant chunks. */
const DISTANT_CHUNK_STRIDE = 4;

/** Distance from a predator where chunks update every tick. */
const NEAR_CHUNK_DISTANCE = 1600;

/** Distance from a predator where chunks update at mid rate. */
const MID_CHUNK_DISTANCE = 2800;

/** Distance from a predator where chunks update at far rate. */
const FAR_CHUNK_DISTANCE = 4500;

/** Default neighbor count threshold for crowd separation boost. */
const DEFAULT_CROWD_COUNT_THRESHOLD = 10;

/** Default extra separation weight when crowded. */
const DEFAULT_CROWD_SEPARATION_BOOST = 2.0;

/** Default predator avoidance toggle. */
const DEFAULT_AVOID_PREDATORS = true;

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

    /** Spatial grid used for neighbor queries, keyed by numeric cell key. */
    private readonly grid = new Map<number, Boid[]>();

    /** Size of a single spatial grid cell in world units. */
    private readonly cellSize: number;

    /** Number of grid columns. */
    private readonly gridWidth: number;

    /** Number of grid rows. */
    private readonly gridHeight: number;

    /** Reusable neighbor buffer for same-species neighbors. */
    private readonly sameSpeciesNeighbors: Boid[] = [];

    /** Reusable neighbor buffer for separation neighbors. */
    private readonly separationNeighbors: Boid[] = [];

    /** Reusable predator flee force output. */
    private readonly fleeForce = new Point(0, 0);

    /** Tick counter used to schedule lower-frequency updates for far chunks. */
    private tickCount = 0;

    /** Cached per-cell update stride for the current tick. */
    private readonly cellStrideByKey = new Map<number, number>();

    /**
     * @param simulationConfiguration The simulation's configuration.
     * @param random A random number generator returning values between 0 and 1.
     */
    constructor(
        private readonly simulationConfiguration: BoidSimulationConfiguration,
        private readonly random: () => number = Math.random)
    {
        this.cellSize = DEFAULT_PERCEPTION_RADIUS;
        this.gridWidth = Math.max(1, Math.ceil(this.simulationConfiguration.mapBoundaries.width / this.cellSize));
        this.gridHeight = Math.max(1, Math.ceil(this.simulationConfiguration.mapBoundaries.height / this.cellSize));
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
            size: boidConfiguration.size ?? DEFAULT_SIZE,
            speciesId: boidConfiguration.speciesId,
            avoidDifferentSpecies: boidConfiguration.avoidDifferentSpecies,
            separationWeight: boidConfiguration.separationWeight ?? DEFAULT_SEPARATION_WEIGHT,
            alignmentWeight: boidConfiguration.alignmentWeight ?? DEFAULT_ALIGNMENT_WEIGHT,
            cohesionWeight: boidConfiguration.cohesionWeight ?? DEFAULT_COHESION_WEIGHT,
            avoidPredators: boidConfiguration.avoidPredators ?? DEFAULT_AVOID_PREDATORS,
            wanderStrength: boidConfiguration.wanderStrength ?? DEFAULT_WANDER_STRENGTH,
            predatorFleeWeight: boidConfiguration.predatorFleeWeight ?? DEFAULT_PREDATOR_FLEE_WEIGHT,
            crowdCountThreshold: boidConfiguration.crowdCountThreshold ?? DEFAULT_CROWD_COUNT_THRESHOLD,
            crowdSeparationBoost: boidConfiguration.crowdSeparationBoost ?? DEFAULT_CROWD_SEPARATION_BOOST,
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
     * Gets a boid by its simulation id.
     *
     * @param boidId The boid id.
     * @returns The boid, or undefined if not found.
     */
    getBoid(boidId: number): Boid | undefined
    {
        return this.boids.get(boidId);
    }

    /**
     * Gets all boids in the simulation.
     *
     * @returns An array of all boids.
     */
    getBoids(): Boid[]
    {
        return Array.from(this.boids.values());
    }

    /**
     * Advances the simulation.
     *
     * @param deltaTime The elapsed time in seconds.
     * @param obstacles Rectangles the boids should avoid.
     * @param predators Predators the boids may flee from.
     */
    tick(deltaTime: number, obstacles: Rect[] = [], predators: Predator[] = []): void
    {
        this.rebuildGrid();
        this.tickCount += 1;
        this.cellStrideByKey.clear();

        for (const boid of this.boids.values())
        {
            const cellX = this.getCellX(boid.position.x);
            const cellY = this.getCellY(boid.position.y);
            const cellKey = this.getCellKey(cellX, cellY);
            const stride = this.getCellStride(cellKey, cellX, cellY, predators);

            if (stride > 1 && (this.tickCount + (cellKey % stride)) % stride !== 0)
            {
                this.integrate(boid, deltaTime, 1);
                this.finishBoidUpdate(boid);
                continue;
            }

            this.updateBoid(boid, deltaTime, obstacles, predators);
        }
    }

    /**
     * Rebuilds the spatial grid for the current boid positions.
     */
    private rebuildGrid(): void
    {
        for (const cell of this.grid.values())
        {
            cell.length = 0;
        }

        for (const boid of this.boids.values())
        {
            const cellX = this.getCellX(boid.position.x);
            const cellY = this.getCellY(boid.position.y);
            const key = this.getCellKey(cellX, cellY);

            let cell = this.grid.get(key);

            if (!cell)
            {
                cell = [];
                this.grid.set(key, cell);
            }

            cell.push(boid);
        }
    }

    /**
     * Gets the grid cell X index for a world X coordinate.
     */
    private getCellX(x: number): number
    {
        const boundaries = this.simulationConfiguration.mapBoundaries;
        const normalized = (x - boundaries.left) / this.cellSize;
        let cellX = Math.floor(normalized);

        if (this.simulationConfiguration.wrapBoids)
        {
            cellX = ((cellX % this.gridWidth) + this.gridWidth) % this.gridWidth;
        }
        else
        {
            cellX = Math.max(0, Math.min(this.gridWidth - 1, cellX));
        }

        return cellX;
    }

    /**
     * Gets the grid cell Y index for a world Y coordinate.
     */
    private getCellY(y: number): number
    {
        const boundaries = this.simulationConfiguration.mapBoundaries;
        const normalized = (y - boundaries.top) / this.cellSize;
        let cellY = Math.floor(normalized);

        if (this.simulationConfiguration.wrapBoids)
        {
            cellY = ((cellY % this.gridHeight) + this.gridHeight) % this.gridHeight;
        }
        else
        {
            cellY = Math.max(0, Math.min(this.gridHeight - 1, cellY));
        }

        return cellY;
    }

    /**
     * Gets the numeric key for a grid cell.
     */
    private getCellKey(cellX: number, cellY: number): number
    {
        return cellY * this.gridWidth + cellX;
    }

    /**
     * Wraps a cell coordinate within the grid size.
     */
    private wrapCellIndex(value: number, size: number): number
    {
        return ((value % size) + size) % size;
    }

    /**
     * Gets how often a chunk should run full boid steering, based on predator distance.
     */
    private getCellStride(cellKey: number, cellX: number, cellY: number, predators: Predator[]): number
    {
        const cachedStride = this.cellStrideByKey.get(cellKey);

        if (cachedStride !== undefined)
        {
            return cachedStride;
        }

        if (predators.length === 0)
        {
            this.cellStrideByKey.set(cellKey, FAR_CHUNK_STRIDE);
            return FAR_CHUNK_STRIDE;
        }

        const boundaries = this.simulationConfiguration.mapBoundaries;
        const centerX = boundaries.left + (cellX + 0.5) * this.cellSize;
        const centerY = boundaries.top + (cellY + 0.5) * this.cellSize;

        let minDistanceSquared = Number.POSITIVE_INFINITY;

        for (const predator of predators)
        {
            let dx = predator.position.x - centerX;
            let dy = predator.position.y - centerY;

            if (this.simulationConfiguration.wrapBoids)
            {
                const halfWidth = boundaries.width / 2;
                const halfHeight = boundaries.height / 2;

                if (dx > halfWidth) dx -= boundaries.width;
                else if (dx < -halfWidth) dx += boundaries.width;

                if (dy > halfHeight) dy -= boundaries.height;
                else if (dy < -halfHeight) dy += boundaries.height;
            }

            const distanceSquared = dx * dx + dy * dy;

            if (distanceSquared < minDistanceSquared)
            {
                minDistanceSquared = distanceSquared;
            }
        }

        // Use nearest-point-of-cell distance so boids at a chunk edge near a player
        // are not downgraded due to cell-center distance.
        const cellRadius = this.cellSize * 0.70710678;
        const minDistance = Math.max(0, Math.sqrt(minDistanceSquared) - cellRadius);
        let stride = DISTANT_CHUNK_STRIDE;

        if (minDistance <= NEAR_CHUNK_DISTANCE)
        {
            stride = NEAR_CHUNK_STRIDE;
        }
        else if (minDistance <= MID_CHUNK_DISTANCE)
        {
            stride = MID_CHUNK_STRIDE;
        }
        else if (minDistance <= FAR_CHUNK_DISTANCE)
        {
            stride = FAR_CHUNK_STRIDE;
        }

        this.cellStrideByKey.set(cellKey, stride);
        return stride;
    }

    /**
     * Finishes a boid update after movement integration.
     */
    private finishBoidUpdate(boid: Boid): void
    {
        if (this.simulationConfiguration.wrapBoids)
        {
            this.wrapPosition(boid);
        }

        boid.acceleration.x = 0;
        boid.acceleration.y = 0;
    }

    /**
     * Updates a single boid.
     */
    private updateBoid(boid: Boid, deltaTime: number, obstacles: Rect[], predators: Predator[]): void
    {
        const sameSpeciesNeighbors = this.sameSpeciesNeighbors;
        const separationNeighbors = this.separationNeighbors;
        sameSpeciesNeighbors.length = 0;
        separationNeighbors.length = 0;

        this.collectNeighbors(boid, sameSpeciesNeighbors, separationNeighbors);

        const isFleeing = boid.config.avoidPredators
            && this.calculatePredatorFleeForce(boid, predators, FLEE_MAX_SPEED_MULTIPLIER);
        const flockScale = isFleeing ? FLEE_FLOCK_DAMPING : 1;
        const speedMultiplier = isFleeing ? FLEE_MAX_SPEED_MULTIPLIER : 1;

        const separationForce = this.calculateSeparationForce(boid, separationNeighbors);
        const alignmentForce = this.calculateAlignmentForce(boid, sameSpeciesNeighbors);
        const cohesionForce = this.calculateCohesionForce(boid, sameSpeciesNeighbors);

        this.addForce(boid, separationForce, boid.config.separationWeight);
        this.addForce(boid, alignmentForce, boid.config.alignmentWeight * flockScale);
        this.addForce(boid, cohesionForce, boid.config.cohesionWeight * flockScale);

        if (boid.config.crowdCountThreshold > 0 && sameSpeciesNeighbors.length > boid.config.crowdCountThreshold)
        {
            const crowdScale = Math.min(
                (sameSpeciesNeighbors.length - boid.config.crowdCountThreshold) / boid.config.crowdCountThreshold,
                1);
            this.addForce(boid, separationForce, boid.config.crowdSeparationBoost * crowdScale);
        }

        if (boid.config.wanderStrength > 0)
        {
            const wanderForce = this.calculateWanderForce(boid);
            this.addForce(boid, wanderForce, boid.config.wanderStrength * flockScale);
        }

        if (isFleeing)
        {
            this.addForce(boid, this.fleeForce, boid.config.predatorFleeWeight);
        }

        if (obstacles.length > 0)
        {
            const obstacleAvoidanceForce = this.calculateObstacleAvoidanceForce(boid, obstacles);
            this.addForce(boid, obstacleAvoidanceForce, 1);
        }

        if (!this.simulationConfiguration.wrapBoids)
        {
            this.applyBoundarySteering(boid);
        }

        this.limitAcceleration(boid, isFleeing ? FLEE_MAX_FORCE_MULTIPLIER : 1);
        this.integrate(boid, deltaTime, speedMultiplier);

        if (this.simulationConfiguration.wrapBoids)
        {
            this.wrapPosition(boid);
        }

        boid.acceleration.x = 0;
        boid.acceleration.y = 0;
    }

    /**
     * Collects nearby boids from the spatial grid into neighbor lists.
     */
    private collectNeighbors(boid: Boid, sameSpeciesNeighbors: Boid[], separationNeighbors: Boid[]): void
    {
        const perceptionRadius = boid.config.perceptionRadius;
        const perceptionRadiusSquared = perceptionRadius * perceptionRadius;
        const cellRange = Math.ceil(perceptionRadius / this.cellSize);

        const baseCellX = this.getCellX(boid.position.x);
        const baseCellY = this.getCellY(boid.position.y);

        for (let offsetY = -cellRange; offsetY <= cellRange; offsetY++)
        {
            let cellY = baseCellY + offsetY;

            if (this.simulationConfiguration.wrapBoids)
            {
                cellY = this.wrapCellIndex(cellY, this.gridHeight);
            }
            else if (cellY < 0 || cellY >= this.gridHeight)
            {
                continue;
            }

            for (let offsetX = -cellRange; offsetX <= cellRange; offsetX++)
            {
                let cellX = baseCellX + offsetX;

                if (this.simulationConfiguration.wrapBoids)
                {
                    cellX = this.wrapCellIndex(cellX, this.gridWidth);
                }
                else if (cellX < 0 || cellX >= this.gridWidth)
                {
                    continue;
                }

                const cell = this.grid.get(this.getCellKey(cellX, cellY));

                if (!cell)
                {
                    continue;
                }

                for (let i = 0; i < cell.length; i++)
                {
                    const neighbor = cell[i];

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

                    if (!this.isInsideFieldOfView(boid, displacement, distanceSquared))
                    {
                        continue;
                    }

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
            }
        }
    }

    /**
     * @returns Whether the displacement is inside the boid's vision cone.
     */
    private isInsideFieldOfView(boid: Boid, displacement: Point, distanceSquared: number): boolean
    {
        if (boid.config.fieldOfView >= Math.PI * 2)
        {
            return true;
        }

        const velocityMagnitudeSquared = boid.velocity.x * boid.velocity.x + boid.velocity.y * boid.velocity.y;

        if (velocityMagnitudeSquared === 0 || distanceSquared === 0)
        {
            return true;
        }

        const dotProduct = displacement.x * boid.velocity.x + displacement.y * boid.velocity.y;
        const distance = Math.sqrt(distanceSquared);
        const velocityMagnitude = Math.sqrt(velocityMagnitudeSquared);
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
            const halfWidth = boundaries.width / 2;
            const halfHeight = boundaries.height / 2;

            if (x > halfWidth)
            {
                x -= boundaries.width;
            }
            else if (x < -halfWidth)
            {
                x += boundaries.width;
            }

            if (y > halfHeight)
            {
                y -= boundaries.height;
            }
            else if (y < -halfHeight)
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
            const distanceSquared = awayFromNeighbor.x * awayFromNeighbor.x + awayFromNeighbor.y * awayFromNeighbor.y;

            if (distanceSquared === 0)
            {
                continue;
            }

            const distance = Math.sqrt(distanceSquared);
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
     * Calculates a small random steering force to reduce rigid clumping.
     */
    private calculateWanderForce(boid: Boid): Point
    {
        const angle = this.random() * Math.PI * 2;
        const desiredX = Math.cos(angle) * boid.config.maxSpeed;
        const desiredY = Math.sin(angle) * boid.config.maxSpeed;

        return new Point(desiredX - boid.velocity.x, desiredY - boid.velocity.y);
    }

    /**
     * Calculates the flee steering force away from predators within their radius.
     *
     * @param speedMultiplier Top speed boost applied while fleeing.
     *
     * @returns Whether any predator is threatening this boid.
     */
    private calculatePredatorFleeForce(boid: Boid, predators: Predator[], speedMultiplier: number): boolean
    {
        let fleeX = 0;
        let fleeY = 0;
        let isThreatened = false;

        for (const predator of predators)
        {
            const awayFromPredator = this.getShortestDisplacement(predator.position, boid.position);
            const distanceSquared = awayFromPredator.x * awayFromPredator.x + awayFromPredator.y * awayFromPredator.y;
            const radiusSquared = predator.radius * predator.radius;

            if (distanceSquared > radiusSquared)
            {
                continue;
            }

            isThreatened = true;

            if (distanceSquared === 0)
            {
                fleeX += boid.config.maxSpeed;
                continue;
            }

            const distance = Math.sqrt(distanceSquared);
            const proximity = 1 - distance / predator.radius;
            const desiredSpeed = boid.config.maxSpeed * speedMultiplier * (0.5 + proximity * 0.5);
            const desiredVelocityX = (awayFromPredator.x / distance) * desiredSpeed;
            const desiredVelocityY = (awayFromPredator.y / distance) * desiredSpeed;

            fleeX += (desiredVelocityX - boid.velocity.x) * (0.5 + proximity);
            fleeY += (desiredVelocityY - boid.velocity.y) * (0.5 + proximity);
        }

        this.fleeForce.x = fleeX;
        this.fleeForce.y = fleeY;

        return isThreatened;
    }

    /**
     * Calculates the steering force away from nearby obstacles.
     */
    private calculateObstacleAvoidanceForce(boid: Boid, obstacles: Rect[]): Point
    {
        let avoidanceX = 0;
        let avoidanceY = 0;
        const perceptionRadiusSquared = boid.config.perceptionRadius * boid.config.perceptionRadius;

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
            let distanceSquared = awayX * awayX + awayY * awayY;

            if (distanceSquared === 0)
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

                distanceSquared = 1;
            }

            const distance = Math.sqrt(distanceSquared);
            const effectiveDistance = distance - boid.config.size;

            if (effectiveDistance * effectiveDistance > perceptionRadiusSquared && effectiveDistance > 0)
            {
                continue;
            }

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
        const magnitudeSquared = directionX * directionX + directionY * directionY;

        if (magnitudeSquared === 0)
        {
            return new Point(0, 0);
        }

        const magnitude = Math.sqrt(magnitudeSquared);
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
     *
     * @param forceMultiplier Allows a stronger acceleration burst while fleeing.
     */
    private limitAcceleration(boid: Boid, forceMultiplier: number): void
    {
        const magnitudeSquared = boid.acceleration.x * boid.acceleration.x + boid.acceleration.y * boid.acceleration.y;
        const maxForce = boid.config.maxForce * forceMultiplier;
        const maxForceSquared = maxForce * maxForce;

        if (magnitudeSquared > maxForceSquared)
        {
            const scale = maxForce / Math.sqrt(magnitudeSquared);

            boid.acceleration.x *= scale;
            boid.acceleration.y *= scale;
        }
    }

    /**
     * Integrates the boid's velocity and position.
     *
     * @param speedMultiplier Allows a higher speed cap while fleeing.
     */
    private integrate(boid: Boid, deltaTime: number, speedMultiplier: number): void
    {
        boid.velocity.x += boid.acceleration.x * deltaTime;
        boid.velocity.y += boid.acceleration.y * deltaTime;

        const speedSquared = boid.velocity.x * boid.velocity.x + boid.velocity.y * boid.velocity.y;
        const maxSpeed = boid.config.maxSpeed * speedMultiplier;
        const minSpeed = boid.config.minSpeed;

        if (speedSquared > maxSpeed * maxSpeed)
        {
            const scale = maxSpeed / Math.sqrt(speedSquared);

            boid.velocity.x *= scale;
            boid.velocity.y *= scale;
        }
        else if (speedSquared < minSpeed * minSpeed)
        {
            if (speedSquared > 0)
            {
                const scale = minSpeed / Math.sqrt(speedSquared);

                boid.velocity.x *= scale;
                boid.velocity.y *= scale;
            }
            else
            {
                boid.velocity.x = minSpeed;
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
