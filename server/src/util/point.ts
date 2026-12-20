/**
 * A 2D point with basic vector math operations.
 */
export class Point 
{
    constructor(public x = 0, public y = 0)
    {

    }

    /** Returns a Point at the origin (0, 0). */
    static get zero()
    {
        return new Point(0, 0);
    }

    /** Returns the magnitude (length) of the vector. */
    magnitude()
    {
        return Math.sqrt(this.x * this.x + this.y * this.y);
    }

    /** Returns the squared magnitude of the vector, avoiding the square root. */
    magnitudeSqaured()
    {
        return this.x * this.x + this.y * this.y;
    }

    /** Returns a new Point scaled by the given scalar value. */
    multiplyScalar(scalar: number)
    {
        return new Point(this.x * scalar, this.y * scalar)
    }

    /** Returns a new Point that is the sum of this point and the given value. */
    add(value: Point)
    {
        const sum = new Point(this.x, this.y);
        
        sum.x += value.x;
        sum.y += value.y;

        return sum;
    }

    /** Returns a new Point that is the difference of this point and the given value. */
    subtract(value: Point)
    {
        const sum = new Point(this.x, this.y);
        
        sum.x -= value.x;
        sum.y -= value.y;

        return sum;
    }

    /** Returns a normalized (unit length) copy of this vector. */
    normalize()
    {
        const magnitude = this.magnitude();
        const point = new Point(this.x, this.y);

        if (magnitude > 0)
        {
            point.x /= magnitude;
            point.y /= magnitude; 
        }

        return point;
    }

    /** Returns a copy of this vector clamped to the given maximum magnitude. */
    limit(magnitude: number)
    {
        let point = new Point(this.x, this.y);
        const magnitudeSqaured = this.magnitudeSqaured();

        if (magnitudeSqaured > magnitude ** 2)
        {
            point = point
                .normalize()
                .multiplyScalar(magnitude); 
        }

        return point;
    }
}