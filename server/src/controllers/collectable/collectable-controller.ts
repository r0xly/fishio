import { MAP_MAX_X, MAP_MAX_Y, MAP_MIN_X, MAP_MIN_Y } from "../../../../common/src/const";
import { CollectableType } from "../../../../common/src/types/collectable-type";
import { randomFloat, randomInt } from "../../../../common/src/util/random";
import { Position } from "../../../../common/src/util/position";
import { ValueNoise } from "../../../../common/src/util/noise";
import { Server } from "../../server";
import { Orb } from "./collectables/orb";
import { CollectablesData } from "../../../../common/src/network/messages/server-to-client/collectables-data";
import { MessageId } from "../../../../common/src/network/messages/message-id";
import { Player } from "../player-controller";
import { ClaimCollectable } from "../../../../common/src/network/messages/client-to-server/claim-collectable";
import { CollectableRemoved } from "../../../../common/src/network/messages/server-to-client/collectable-removed";
import { CollectableAdded } from "../../../../common/src/network/messages/server-to-client/collectable-added";
import { BaseCollectable } from "./base-collectable";
import { Shrimp } from "./collectables/shrimp";

/** The maximum number of orbs that will spawn. */
const MAX_ORBS = 25000;

/** The maximum number of shrimps that will spawn. */
const MAX_SHRIMP = 0;

/** The number of collectables that respawn on each respawn tick. */
const COLLECTABLES_PER_RESPAWN_TICK = 3;

/** Target number of orbs per cluster, so density stays consistent as the map and orb count grow. */
const ORBS_PER_CLUSTER = 180;

/** The number of cluster rows and columns placed across the map. */
const ORB_CLUSTER_GRID = Math.max(1, Math.round(Math.sqrt(MAX_ORBS / ORBS_PER_CLUSTER)));

/** Size of one cluster grid cell in world units. */
const ORB_CLUSTER_CELL_SIZE = Math.min(MAP_MAX_X - MAP_MIN_X, MAP_MAX_Y - MAP_MIN_Y) / ORB_CLUSTER_GRID;

/** The base radius of each orb cluster before warping. Scales with cell size so clusters cover the map evenly. */
const ORB_CLUSTER_RADIUS = ORB_CLUSTER_CELL_SIZE * 0.52;

/** How far (in world units) a cluster center can drift from its grid position. Prevents a rigid grid look. */
const ORB_CLUSTER_JITTER = ORB_CLUSTER_CELL_SIZE * 0.12;

/** How strongly orbs are packed toward a cluster's center. Lower values spread them more evenly throughout a cluster. */
const CLUSTER_SCATTER_POWER = 1;

/** The chance (out of 1) that an orb spawns as a stray anywhere on the map instead of inside a cluster. */
const STRAY_ORB_CHANCE = 0.4;

/** How much (in world units) cluster shapes are warped by noise. Gives each cluster an irregular, organic outline. */
const ORB_CLUSTER_WARP = ORB_CLUSTER_CELL_SIZE * 0.2;

/** The number of cells in the noise grid used to warp cluster shapes. */
const WARP_NOISE_CELLS = 6;

/** The change percentage (out of 100%) that an orb with a point multiplier will spawn.  */
const RARE_ORB_CHANCE = 5;

/** The (ms) time interval between each collectable respawn tick. */
const COLLECTABLE_RESPAWN_INTERVAL = 1000;

//const SHOW_DEBUG = true;
const SHOW_DEBUG = false;

/**
 * Manages collectable spawning, claiming, and respawning for orbs and shrimps.
 */
export class CollectableController
{
    /** A map of orb-ids to their respective orb object. */
    private orbsMap = new Map<number, Orb>();

    /** A map of shrimp-ids to their respective shrimp object. */
    private shrimpMap = new Map<number, Shrimp>();

    /** The total numbers of orbs created (including ones that have been claimed). This is used for getting an orb's id. */
    private totalOrbsCreated = 0;

    /** The total numbers of shrimps created (including ones that have been claimed). This is used for getting a shrimp's id. */
    private totalShrimpCreated = 0;

    /** The fixed positions of the orb cluster centers, spread across the map on a jittered grid. */
    private clusterCenters: Position[] = [];

    /** The noise field used to warp cluster shapes along the X axis. */
    private warpNoiseX = new ValueNoise(WARP_NOISE_CELLS);

    /** The noise field used to warp cluster shapes along the Y axis. */
    private warpNoiseY = new ValueNoise(WARP_NOISE_CELLS);

    constructor(private server: Server)
    {
        this.clusterCenters = this.generateClusterCenters();

        while (this.orbsMap.size < MAX_ORBS)
        {
            this.spawnOrb();
        }

        for (let shrimpCounter = 0; shrimpCounter < MAX_SHRIMP; shrimpCounter++)
        {
            this.spawnShrimp(randomInt(MAP_MIN_X, MAP_MAX_X), randomInt(MAP_MIN_Y, MAP_MAX_Y), 1);
        }

        server.playerController.on("PlayerJoined", (player) => 
        {
            const collectablesData = new CollectablesData(Array.from(this.orbsMap.values()), Array.from(this.shrimpMap.values()));
            
            server.messageController.sendMessage(player, collectablesData);
        });

        server.messageController.on(MessageId.claimCollectable, (player: Player, claimCollectableMessage: ClaimCollectable) => 
        {
            const collectableType = claimCollectableMessage.collectableType;
            const collectableId = claimCollectableMessage.collectableId;

            let collectableMap: Map<number, BaseCollectable>;

            if (collectableType === CollectableType.orb)
            {
                collectableMap = this.orbsMap;
            }
            else if (collectableType === CollectableType.shrimp)
            {
                collectableMap = this.shrimpMap;
            }

            if (player.humanoidData && collectableMap && collectableMap.has(collectableId))
            {
                const collectable = collectableMap.get(collectableId);
                const collectableRemovedMessage = new CollectableRemoved(collectable, player.userData.userId);

                player.humanoidData.points += collectable.points * collectable.multiplier;

                this.server.messageController.broadcastMessage(collectableRemovedMessage);
                collectableMap.delete(collectableId);

                if (SHOW_DEBUG)
                {
                    console.log(`${player.userData.displayName} (${player.userData.userId}) collected collectable id >${collectableId}< type >${collectableType}<`);
                }
            }
        });


        /**
         * Collectable respawning
         */
        setInterval(() => 
        {
            if (this.orbsMap.size < MAX_ORBS)
            {
                const orbsToSpawn = Math.min(COLLECTABLES_PER_RESPAWN_TICK, MAX_ORBS - this.orbsMap.size);

                for (let orbCounter = 0; orbCounter < orbsToSpawn; orbCounter++)
                {
                    this.spawnOrb();

                    if (SHOW_DEBUG)
                    {
                        console.log("New orb spawned.")
                    }
                }
            }

            const shrimpsToSpawn = Math.min(COLLECTABLES_PER_RESPAWN_TICK, MAX_SHRIMP - this.shrimpMap.size);

            for (let shrimpCounter = 0; shrimpCounter < shrimpsToSpawn; shrimpCounter++)
            {
                this.spawnShrimp(randomInt(MAP_MIN_X, MAP_MAX_X), randomInt(MAP_MIN_Y, MAP_MAX_Y), 1);
            }

        }, COLLECTABLE_RESPAWN_INTERVAL)
    }

    /**
     * Spawns an orb in a dense cluster or, occasionally, as a stray anywhere on the map.
     * 
     * @returns The newly created orb
     */
    spawnOrb(): Orb
    {
        const position = this.pickOrbSpawnPosition();

        let pointsMultiplier = 1;

        if (randomInt(0, 100) <= RARE_ORB_CHANCE)
        {
            pointsMultiplier = 3;
        }

        const orb = new Orb(position.x, position.y, pointsMultiplier, this.totalOrbsCreated);

        const collectableAddedMessage = new CollectableAdded(orb);

        this.orbsMap.set(orb.id, orb); 
        this.server.messageController.broadcastMessage(collectableAddedMessage);

        this.totalOrbsCreated += 1;

        return orb;
    }

    /**
     * Generates the orb cluster centers on a jittered grid so the clusters are evenly
     * spread across the whole map but don't form a rigid grid pattern.
     * 
     * @returns The generated cluster center positions.
     */
    private generateClusterCenters(): Position[]
    {
        const cellWidth = (MAP_MAX_X - MAP_MIN_X) / ORB_CLUSTER_GRID;
        const cellHeight = (MAP_MAX_Y - MAP_MIN_Y) / ORB_CLUSTER_GRID;

        const centers: Position[] = [];

        for (let xCounter = 0; xCounter < ORB_CLUSTER_GRID; xCounter++)
        {
            for (let yCounter = 0; yCounter < ORB_CLUSTER_GRID; yCounter++)
            {
                const centerX = MAP_MIN_X + cellWidth * (xCounter + 0.5) + randomFloat(-ORB_CLUSTER_JITTER, ORB_CLUSTER_JITTER);
                const centerY = MAP_MIN_Y + cellHeight * (yCounter + 0.5) + randomFloat(-ORB_CLUSTER_JITTER, ORB_CLUSTER_JITTER);

                centers.push(new Position(centerX, centerY));
            }
        }

        return centers;
    }

    /**
     * Picks the spawn position of an orb. Most orbs spawn inside a cluster around a center,
     * with their positions warped by noise so clusters get irregular, organic shapes. A
     * fraction of orbs spawn as strays anywhere on the map so the space between clusters
     * isn't empty.
     * 
     * @returns The chosen spawn position.
     */
    private pickOrbSpawnPosition(): Position
    {
        if (randomFloat(0, 1) <= STRAY_ORB_CHANCE)
        {
            return new Position(randomInt(MAP_MIN_X, MAP_MAX_X), randomInt(MAP_MIN_Y, MAP_MAX_Y));
        }

        const cluster = this.clusterCenters[randomInt(0, this.clusterCenters.length - 1)];

        const angle = randomFloat(0, Math.PI * 2);
        const distance = ORB_CLUSTER_RADIUS * Math.pow(randomFloat(0, 1), CLUSTER_SCATTER_POWER);

        const basePosition = new Position(cluster.x + Math.cos(angle) * distance, cluster.y + Math.sin(angle) * distance);
        const warp = this.getClusterWarp(basePosition.x, basePosition.y);

        const x = Math.min(MAP_MAX_X, Math.max(MAP_MIN_X, basePosition.x + warp.x));
        const y = Math.min(MAP_MAX_Y, Math.max(MAP_MIN_Y, basePosition.y + warp.y));

        return new Position(x, y);
    }

    /**
     * Samples two noise fields at a position to get a warping offset. Warping the cluster
     * positions makes their shapes stretch and twist instead of forming clean circles.
     * 
     * @param x The world X coordinate of the point being warped.
     * @param y The world Y coordinate of the point being warped.
     * 
     * @returns The warping offset for the point.
     */
    private getClusterWarp(x: number, y: number): Position
    {
        const offsetX = (this.warpNoiseX.sample(x, y, MAP_MAX_X, MAP_MAX_Y) * 2 - 1) * ORB_CLUSTER_WARP;
        const offsetY = (this.warpNoiseY.sample(x, y, MAP_MAX_X, MAP_MAX_Y) * 2 - 1) * ORB_CLUSTER_WARP;

        return new Position(offsetX, offsetY);
    }

    /**
     * Spawns a shrimp at a specified position. 
     * 
     * @param x The X position of the Shrimp
     * @param y The Y position of the Shrimp
     * @param pointsMultiplier The points multiplier of the Shrimp
     * 
     * @returns The newly created shrimp.
     */
    spawnShrimp(x: number, y: number, pointsMultiplier: number): Shrimp
    {
        const shrimp = new Shrimp(x, y, pointsMultiplier, this.totalShrimpCreated);
        const collectableAddedMessage = new CollectableAdded(shrimp);

        this.shrimpMap.set(shrimp.id, shrimp);
        this.server.messageController.broadcastMessage(collectableAddedMessage);

        this.totalShrimpCreated += 1;

        return shrimp;
    }
}