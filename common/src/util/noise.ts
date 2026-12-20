import { randomFloat } from "./random";

/**
 * A simple 2D value noise generator. Random values are seeded across a coarse grid, and
 * smooth interpolation (with an ease curve) between neighboring cells produces a continuous,
 * organic field that can be sampled at any continuous world coordinate.
 */
export class ValueNoise
{
    /** The number of cells along each axis of the noise grid. */
    private readonly cells: number;

    /** The random cell corner values in row-major order, with an extra border column and row for wrapping. */
    private readonly gridValues: number[];

    /**
     *
     * @param cells The number of cells along each axis of the noise grid.
     */
    constructor(cells: number)
    {
        this.cells = cells;
        this.gridValues = new Array((cells + 1) * (cells + 1));

        for (let valueCounter = 0; valueCounter < this.gridValues.length; valueCounter++)
        {
            this.gridValues[valueCounter] = randomFloat(0, 1);
        }
    }

    /**
     * Samples the noise field at a continuous world position.
     *
     * @param x The world X coordinate of the sample point.
     * @param y The world Y coordinate of the sample point.
     * @param worldWidth The width of the sampled world in world units.
     * @param worldHeight The height of the sampled world in world units.
     *
     * @returns A value between 0 and 1.
     */
    sample(x: number, y: number, worldWidth: number, worldHeight: number): number
    {
        const gridX = (x / worldWidth) * this.cells;
        const gridY = (y / worldHeight) * this.cells;

        const x0 = Math.floor(gridX);
        const y0 = Math.floor(gridY);
        const x1 = Math.min(x0 + 1, this.cells);
        const y1 = Math.min(y0 + 1, this.cells);

        const interpolationX = ValueNoise.ease(gridX - x0);
        const interpolationY = ValueNoise.ease(gridY - y0);

        const bottomLeft = this.gridValues[y0 * (this.cells + 1) + x0];
        const bottomRight = this.gridValues[y0 * (this.cells + 1) + x1];
        const topLeft = this.gridValues[y1 * (this.cells + 1) + x0];
        const topRight = this.gridValues[y1 * (this.cells + 1) + x1];

        const bottom = ValueNoise.lerpValue(bottomLeft, bottomRight, interpolationX);
        const top = ValueNoise.lerpValue(topLeft, topRight, interpolationX);

        return ValueNoise.lerpValue(bottom, top, interpolationY);
    }

    /**
     * Linearly interpolates between two values.
     *
     * @param a The first value.
     * @param b The second value.
     * @param amount The interpolation amount between 0 and 1.
     *
     * @returns The interpolated value.
     */
    private static lerpValue(a: number, b: number, amount: number): number
    {
        return a + (b - a) * amount;
    }

    /**
     * Applies an ease curve to an interpolation value for smoother noise.
     *
     * @param value The raw interpolation amount between 0 and 1.
     *
     * @returns The eased interpolation amount between 0 and 1.
     */
    private static ease(value: number): number
    {
        return value * value * (3 - 2 * value);
    }
}