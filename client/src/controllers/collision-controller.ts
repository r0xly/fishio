import { BoundingBox, QuadTree } from "../util/quadTree";
import { boxCollides, pointCollides } from "../util/collision";
import { Container, ContextIds, Point } from "pixi.js";
import { Game } from "../game";
import { MAP_MAX_X, MAP_MAX_Y } from "../../../common/src/const";

// IMPORTANT NOTE: This controller should only be used for detecting collisons with UNMOVABLE objects. This only sets up the quad tree onces!! For dynamicly moving objects, use somehting else
/**
 * Handles collision detection with static, unmovable objects using a quad tree.
 */
export class CollisionController 
{
    /** The quad tree used for collision detection against static objects. */
    collisonTree = new QuadTree(new BoundingBox(0, 0, MAP_MAX_X, MAP_MAX_Y), 100);

    constructor(private game: Game)
    {

    }

    /**
     * Adds an unmovable container to the collision tree.
     * 
     * @param container The container to add.
     */
    addContainer(container: Container)
    {
        this.collisonTree.insert(container);
    }

    /**
     * Checks whether the given point collides with any container in the tree.
     * 
     * @param x The X position of the point.
     * @param y The Y position of the point.
     * 
     * @returns True if the point collides with a container.
     */
    pointCollides(x: number, y: number)
    {
        const nearbyContainers = this.collisonTree.query(new BoundingBox(x, y, 1, 1));

        for (const container of nearbyContainers)
        {
            if (pointCollides(x, y, container))
            {
                return true;
            }
        }

        return false;
    }

    /**
     * Finds all containers in the tree that collide with the given container.
     * 
     * @param container The container to check against.
     * 
     * @returns The containers that collide with the given container.
     */
    containerCollides(container: Container)
    {
        const containers: Container[] = [];
        const nearbyContainers = this.collisonTree.queryContainer(container);

        for (const possibleContainer of nearbyContainers)
        {
            if (boxCollides(container, possibleContainer))
            {
                containers.push(possibleContainer);
            }
        }
        
        return containers;
    }
}