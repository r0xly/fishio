import { Point } from "pixi.js";

/**
 * Limits a point's magnitude to the given limit.
 * 
 * @param point The point to limit.
 * @param limit The maximum allowed magnitude.
 * 
 * @returns The limited point.
 */
export function limitPoint(point: Point, limit: number)
{
    const magnitudeSqaured = point.magnitudeSquared();

    if (magnitudeSqaured > limit ** 2)
    {
        point = point.normalize();
        point = point.multiplyScalar(limit);
    }

    return point;
}

/**
 * @returns A random point with a magnitude of 1.
 */
export function randomUnitPoint()
{
    const theta = Math.random() * 2 * Math.PI;

    return new Point(Math.cos(theta), Math.sin(theta));
}