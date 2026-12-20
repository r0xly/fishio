import { Sprite, Texture } from "pixi.js";
import { CollectableType } from "../../../../common/src/types/collectable-type";

/**
 * Base class for all collectables in the game.
 */
export abstract class BaseCollectable extends Sprite 
{
    /** The X position where the collectable was spawned at. */
    public spawnX: number;

    /** The Y posisiton where the collectable was spawned at. */
    public spawnY: number;

    /** The point multiplier of the collectable. This will scale the size of the collectable sprite. */
    public pointsMultiplier: number;

    /** The collectable's unique identifier */
    public id: number;

    /** The type of collectable this object is (i.e., orb, shrimp, etc.). */
    public abstract type: CollectableType;
    
    /**
     * @param spawnX The X position where the collectable will be spawned.
     * @param spawnY The Y position where the collectable will be spawned.
     * @param pointsMultiplier The point multiplier of the collectable. This scales the size of the sprite.
     * @param id The collectable's unique identifier.
     * @param texture The sprite texture of the collectable.
     */
    constructor(spawnX: number, spawnY: number, pointsMultiplier: number, id: number, texture: Texture)
    {
        super(texture);

        this.spawnX = spawnX;
        this.spawnY = spawnY;
        this.pointsMultiplier = pointsMultiplier;
        this.id = id;
    }
}