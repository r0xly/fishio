import { Sprite, Texture } from "pixi.js";
import { BaseCollectable } from "../base-collectable";
import { CollectableType } from "../../../../../common/src/types/collectable-type";

/**
 * A collectable shrimp that can be collected by the player.
 */
export class Shrimp extends BaseCollectable
{
    public type = CollectableType.shrimp;

    /**
     * @param spawnX The X position where the shimp will be spawned.
     * @param spawnY The Y posistion where the shrimp will be spawned.
     * @param pointsMultiplier The point multiplier and size scaler of the shrimp.
     * @param id The shrimp's unique identifier.
     */
    constructor(spawnX: number, spawnY: number, pointsMultiplier: number, id: number)
    {
        const texture = Texture.from("shrimp");

        super(spawnX, spawnY, pointsMultiplier, id, texture);
    }
}