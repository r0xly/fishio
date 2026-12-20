import { CollectableType } from "../../../../common/src/types/collectable-type";
import { Position } from "../../../../common/src/util/position";

/**
 * The base template for collectables.
 */
export abstract class BaseCollectable 
{
    /** The type of collectable an object is. */
    abstract type: CollectableType; 

    /** The number of points the collectable will give the player. */
    abstract points: number;

    /** The collectabe's position. */
    position: Position;

    /** The collectable's point multiplier. */
    multiplier: number;

    /** The collectable's unique identifier. */
    id: number;

    /**
     * @param x The X position of the collectable.
     * @param y The Y position of the collectable.
     * @param multiplier The point multiplier. 
     * @param id The collectable's unique identifier.
     */
    constructor(x: number, y: number, multiplier: number, id: number)
    {
        this.position = new Position(x, y);
        this.multiplier = multiplier;
        this.id = id;
    }
}