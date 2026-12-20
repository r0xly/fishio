import { Container, Graphics, Point } from "pixi.js";

/**
 * Checks whether two containers' bounds overlap.
 * 
 * @param object1 The first container.
 * @param object2 The second container.
 * 
 * @returns True if the two containers collide.
 */
export function boxCollides(object1: Container, object2: Container)
{
    const bounds1 = object1.getBounds();
    const bounds2 = object2.getBounds();

     return (
        bounds1.x < bounds2.x + bounds2.width && 
        bounds1.x + bounds1.width > bounds2.x && 
        bounds1.y < bounds2.y + bounds2.height &&
        bounds1.y + bounds1.height > bounds2.y
    );
}

/**
 * Checks whether a point lies inside a container's bounds.
 * 
 * @param x The X position of the point.
 * @param y The Y position of the point.
 * @param object The container to check against.
 * 
 * @returns True if the point is inside the container.
 */
export function pointCollides(x: number, y: number, object: Container)
{

    const bounds = object.getLocalBounds();

    return (
        x > bounds.minX &&
        x < bounds.maxX &&
        y > bounds.minY &&
        y < bounds.maxY
    )
}
