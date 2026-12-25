import { Container, Sprite, Ticker } from "pixi.js";
import { Game } from "../../game";
import { MessageId } from "../../../../common/src/network/messages/message-id";
import { CollectableRemoved } from "../../../../common/src/network/messages/server-to-client/collectable-removed";
import { CollectableType } from "../../../../common/src/types/collectable-type";
import { CollectableAdded } from "../../../../common/src/network/messages/server-to-client/collectable-added";
import { CollectablesData } from "../../../../common/src/network/messages/server-to-client/collectables-data";
import { Orb } from "./collectables/orb";
import { Shrimp } from "./collectables/shrimp";
import { BaseCollectable } from "./base-collectable";
import { CollectTrail } from "./collect-trail";

/** How far past the edge of the screen a collectable must move before it stops being rendered. */
const CULL_MARGIN = 200;

/**
 * Handles the spawning, tracking, and removal of all collectables.
 */
export class CollectableController
{
    /** A map of orb-ids to their respective orb object. */
    private orbsMap = new Map<number, Orb>();

    /** A map of shrimp-ids to their respective shrimp object. */
    private shrimpMap = new Map<number, Shrimp>();

    constructor(private game: Game)
    {
        game.pixi.ticker.add((ticker) => this.tickCollectables(ticker));

        game.networkController.messages.on(MessageId.collectablesData, (collectablesDataMessage: CollectablesData) => 
        {
            for (const orbData of collectablesDataMessage.orbs)
            {
                this.spawnOrb(orbData.position.x, orbData.position.y, orbData.multiplier, orbData.id);
            }

            for (const shrimpData of collectablesDataMessage.shrimps)
            {
                this.spawnShrimp(shrimpData.position.x, shrimpData.position.y, shrimpData.multiplier, shrimpData.id);
            }
        });

        game.networkController.messages.on(MessageId.collectableAdded, (collectableAddedMessage: CollectableAdded) => 
        {
            const collectableData = collectableAddedMessage.collectableData;

            if (collectableAddedMessage.collectableData.type === CollectableType.orb)
            {
                this.spawnOrb(collectableData.position.x, collectableData.position.y, collectableData.multiplier, collectableData.id);
            }
            else if (collectableAddedMessage.collectableData.type === CollectableType.shrimp)
            {
                this.spawnShrimp(collectableData.position.x, collectableData.position.y, collectableData.multiplier, collectableData.id);
            }
        });

        game.networkController.messages.on(MessageId.collectableRemoved, (collectableRemovedMessage: CollectableRemoved) => 
        {
            const collectableType = collectableRemovedMessage.collectableData.type;
            const collectableId = collectableRemovedMessage.collectableData.id;

            let collectableMap;

            if (collectableType === CollectableType.orb)
            {
                collectableMap = this.orbsMap;
            }
            else if (collectableType === CollectableType.shrimp)
            {
                collectableMap = this.shrimpMap;
            }

            if (collectableMap && collectableMap.has(collectableId))
            {
                const collectable = collectableMap.get(collectableId);
                const collectorUserId = collectableRemovedMessage.userId;
                const collectorHumanoid = this.getCollectorHumanoid(collectorUserId);

                if (collectableType === CollectableType.orb && collectorHumanoid &&
                    this.isInView(collectorHumanoid.x, collectorHumanoid.y) &&
                    this.isInView(collectable.x, collectable.y))
                {
                    new CollectTrail(
                        collectable,
                        () => this.getCollectorHumanoid(collectorUserId),
                        (x, y) => this.isInView(x, y),
                        this.game.pixi.ticker);
                }
                else
                {
                    collectable.destroy();
                }

                collectableMap.delete(collectableId);
            }
        });
    }

    /**
     * Looks up the humanoid of the player who collected a collectable.
     *
     * @param userId The user-id of the collecting player.
     *
     * @returns The player's humanoid, or undefined if not spawned.
     */
    private getCollectorHumanoid(userId: string)
    {
        const localPlayer = this.game.networkController.players.localPlayer;

        if (localPlayer && localPlayer.userId === userId)
        {
            return this.game.playerController.humanoid;
        }

        return this.game.networkController.players.getPlayer(userId)?.humanoid;
    }

    /**
     * Checks whether a world position is inside the camera's view, plus a small margin.
     *
     * @param x The world X position.
     * @param y The world Y position.
     */
    private isInView(x: number, y: number): boolean
    {
        const viewBounds = this.game.cameraController.getViewBounds();

        return x > viewBounds.left - CULL_MARGIN && x < viewBounds.right + CULL_MARGIN &&
            y > viewBounds.top - CULL_MARGIN && y < viewBounds.bottom + CULL_MARGIN;
    }

    /**
     * Spawns an orb at a specificed position
     * 
     * @param x The X position at which the orb will be spawned at
     * @param y The Y position at which the orb will be spawned at 
     * @param multiplier The point multiplier of the orb.
     * @param id The orb's unique identifier.
     * 
     * @returns The newly created Orb object.
     */
    private spawnOrb(x: number, y: number, multiplier: number, id: number)
    {
        const orb = new Orb(x, y, multiplier, id);

        this.game.workspace.addChild(orb);
        this.orbsMap.set(id, orb);

        return orb;
    }

    /**
     * Spawns a shrimp at a specificed position
     * 
     * @param x The X position at which the shrimp will be spawned at
     * @param y The Y position at which the shrimp will be spawned at 
     * @param multiplier The point multiplier of the shrimp.
     * @param id The shrimp's unique identifier.
     * 
     * @returns The newly created Shrimp object.
     */
    private spawnShrimp(x: number, y: number, multiplier: number, id: number)
    {
        const shrimp = new Shrimp(x, y, multiplier, id);

        this.game.workspace.addChild(shrimp);
        this.shrimpMap.set(id, shrimp);

        return shrimp;
    }

    /**
     * Ticks all collectables by delta time. Orbs get their hover animation advanced, and
     * collectables outside the view are hidden so the renderer skips drawing them.
     * 
     * @param ticker The ticker provided by the game loop.
     */
    private tickCollectables(ticker: Ticker)
    {
        const viewBounds = this.game.cameraController.getViewBounds();

        const leftBound = viewBounds.left - CULL_MARGIN;
        const topBound = viewBounds.top - CULL_MARGIN;
        const rightBound = viewBounds.right + CULL_MARGIN;
        const bottomBound = viewBounds.bottom + CULL_MARGIN;

        for (const orb of this.orbsMap.values())
        {
            const isOnScreen = orb.x > leftBound && orb.x < rightBound && orb.y > topBound && orb.y < bottomBound;

            orb.renderable = isOnScreen;

            if (isOnScreen)
            {
                orb.tickAnimation(ticker);
            }
        }

        for (const shrimp of this.shrimpMap.values())
        {
            shrimp.renderable = shrimp.x > leftBound && shrimp.x < rightBound && shrimp.y > topBound && shrimp.y < bottomBound;
        }
    }

    /**
     * @returns All currently spawned orbs.
     */
    getOrbs()
    {
        return Array.from(this.orbsMap.values());
    }

    /**
     * @returns All currenly spawned shrimps.
     */
    getShrimps()
    {
        return Array.from(this.shrimpMap.values());
    }

    /**
     * @returns All currently spawned collectables.
     */
    getCollectables()
    {
        return [...this.getOrbs(), ...this.getShrimps()];
    }

    /**
     * Calls a callback for every currently spawned collectable without allocating any arrays.
     * 
     * @param callback The callback to run for each collectable.
     */
    forEachCollectable(callback: (collectable: BaseCollectable) => void)
    {
        for (const orb of this.orbsMap.values())
        {
            callback(orb);
        }

        for (const shrimp of this.shrimpMap.values())
        {
            callback(shrimp);
        }
    }
}