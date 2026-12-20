import { Point } from "./Point";

/**
 * An axis-aligned rectangle defined by its left, top, right, and bottom edges.
 */
export class Rect
{
    /**
     * @param left The x coordinate of the left edge.
     * @param top The y coordinate of the top edge.
     * @param right The x coordinate of the right edge.
     * @param bottom The y coordinate of the bottom edge.
     */
    constructor(
        public left: number,
        public top: number,
        public right: number,
        public bottom: number)
    {

    }

    /** The top-left corner of the rectangle. */
    get position(): Point
    {
        return new Point(this.left, this.top);
    }

    /** The width of the rectangle. */
    get width(): number
    {
        return this.right - this.left;
    }

    /** The height of the rectangle. */
    get height(): number
    {
        return this.bottom - this.top;
    }
}
